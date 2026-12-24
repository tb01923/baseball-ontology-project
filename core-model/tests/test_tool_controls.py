import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


CORE_MODEL = Path(__file__).resolve().parents[1]
FIXTURES = CORE_MODEL / "tests" / "fixtures"


class ToolControlTests(unittest.TestCase):
    def test_check_command_fails_when_robot_exits_with_error(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            model = root / "core-model"
            shutil.copytree(CORE_MODEL / "scripts", model / "scripts")
            for name in ("ontology.ttl", "shapes.ttl", "explorer.ttl"):
                shutil.copyfile(CORE_MODEL / name, model / name)

            tools = root / "bin"
            tools.mkdir()
            for name, body in (
                ("riot", "exit 0"),
                ("robot", 'echo "intentional robot failure" >&2\nexit 73'),
            ):
                executable = tools / name
                executable.write_text(f"#!/bin/sh\n{body}\n")
                executable.chmod(0o755)

            result = subprocess.run(
                [sys.executable, str(model / "scripts" / "check.py")],
                cwd=root,
                env={**os.environ, "PATH": str(tools)},
                capture_output=True,
                text=True,
                check=False,
            )

        self.assertNotEqual(result.returncode, 0)
        self.assertIn("== Validate generated ontology against OWL 2 DL ==", result.stdout)
        self.assertIn("intentional robot failure", result.stderr)
        self.assertNotIn("== Run core-model unittest suite ==", result.stdout)

    def run_riot(self, path):
        return subprocess.run(
            ["riot", "--validate", str(path)],
            capture_output=True,
            text=True,
            check=False,
        )

    def run_profile(self, path):
        with tempfile.TemporaryDirectory() as temp_dir:
            return subprocess.run(
                [
                    "robot",
                    "validate-profile",
                    "--profile",
                    "DL",
                    "--input",
                    str(path),
                    "--output",
                    str(Path(temp_dir) / "report.txt"),
                ],
                capture_output=True,
                text=True,
                check=False,
            )

    def run_reasoner(self, path):
        with tempfile.TemporaryDirectory() as temp_dir:
            return subprocess.run(
                [
                    "robot",
                    "reason",
                    "--reasoner",
                    "HermiT",
                    "--input",
                    str(path),
                    "--output",
                    str(Path(temp_dir) / "reasoned.owl"),
                ],
                capture_output=True,
                text=True,
                check=False,
            )

    def test_riot_accepts_well_formed_turtle(self):
        result = self.run_riot(FIXTURES / "parse" / "valid.ttl")
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_riot_rejects_malformed_turtle(self):
        result = self.run_riot(FIXTURES / "parse" / "malformed.ttl")
        self.assertNotEqual(result.returncode, 0)

    def test_riot_reports_missing_input_as_checker_error(self):
        result = self.run_riot(FIXTURES / "parse" / "missing.ttl")
        self.assertNotEqual(result.returncode, 0)

    def test_robot_accepts_owl_2_dl_profile_control(self):
        result = self.run_profile(FIXTURES / "profile" / "valid.ttl")
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_robot_rejects_owl_2_dl_profile_violation(self):
        result = self.run_profile(FIXTURES / "profile" / "violation.ttl")
        self.assertNotEqual(result.returncode, 0)

    def test_robot_reports_missing_profile_input_as_checker_error(self):
        result = self.run_profile(FIXTURES / "profile" / "missing.ttl")
        self.assertNotEqual(result.returncode, 0)

    def test_hermit_accepts_consistent_control(self):
        result = self.run_reasoner(FIXTURES / "reasoning" / "consistent.ttl")
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_hermit_rejects_inconsistent_ontology(self):
        result = self.run_reasoner(FIXTURES / "reasoning" / "inconsistent.ttl")
        self.assertNotEqual(result.returncode, 0)

    def test_hermit_reports_missing_input_as_checker_error(self):
        result = self.run_reasoner(FIXTURES / "reasoning" / "missing.ttl")
        self.assertNotEqual(result.returncode, 0)
