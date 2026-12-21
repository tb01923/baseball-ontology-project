import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from rdflib import Graph
from rdflib.compare import isomorphic


MODEL = Path(__file__).resolve().parents[1]
SCRIPTS = MODEL / "validation"
ARTIFACTS = (
    "baseball.owl.rdf", "baseball-model.json", "baseball-schema.json",
    "baseball-model-json-companion.js", "baseball-schema-json-companion.js",
)


class GenerationTests(unittest.TestCase):
    def command(self, output, script="generate.py"):
        return [
            sys.executable, str(SCRIPTS / script),
            "--source", str(MODEL / "baseball.ttl"), "--output-dir", str(output),
        ]

    def test_generate_and_check_all_artifacts(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "generated"
            command = self.command(output)
            missing = subprocess.run(command + ["--check"], capture_output=True, text=True)
            self.assertNotEqual(missing.returncode, 0)
            for name in ARTIFACTS:
                self.assertIn(name, missing.stderr)
            self.assertFalse(output.exists())

            subprocess.run(command, check=True)
            self.assertEqual({path.name for path in output.iterdir()}, set(ARTIFACTS))
            self.assertTrue(isomorphic(
                Graph().parse(MODEL / "baseball.ttl", format="turtle"),
                Graph().parse(output / "baseball.owl.rdf", format="xml"),
            ))
            result = subprocess.run(command + ["--check"], capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)

    def test_check_accepts_equivalent_rdf_and_reports_stale_artifacts_without_writing(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "generated"
            command = self.command(output)
            subprocess.run(command, check=True)
            rdf = output / "baseball.owl.rdf"
            graph = Graph().parse(rdf, format="xml")
            graph.serialize(destination=rdf, format="xml")
            equivalent = subprocess.run(command + ["--check"], capture_output=True, text=True)
            self.assertEqual(equivalent.returncode, 0, equivalent.stderr)

            content = rdf.read_bytes()
            graph.remove(next(iter(graph)))
            graph.serialize(destination=rdf, format="xml")
            different = rdf.read_bytes()
            result = subprocess.run(command + ["--check"], capture_output=True, text=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("RDF graph differs", result.stderr)
            self.assertEqual(rdf.read_bytes(), different)
            rdf.write_bytes(content)

            for name in ARTIFACTS:
                with self.subTest(name=name):
                    path = output / name
                    content = path.read_bytes()
                    path.write_bytes(b"not valid RDF/XML" if name.endswith(".rdf") else content + b" ")
                    stale = path.read_bytes()
                    result = subprocess.run(command + ["--check"], capture_output=True, text=True)
                    self.assertNotEqual(result.returncode, 0)
                    self.assertIn(name, result.stderr)
                    self.assertEqual(path.read_bytes(), stale)
                    path.write_bytes(content)

    def test_previous_entry_points_also_generate_every_artifact(self):
        for script in ("serialize.py", "baseball_projection.py"):
            with self.subTest(script=script), tempfile.TemporaryDirectory() as directory:
                output = Path(directory) / "generated"
                command = self.command(output, script)
                subprocess.run(command, check=True)
                self.assertEqual({path.name for path in output.iterdir()}, set(ARTIFACTS))
                (output / "baseball.owl.rdf").unlink()
                result = subprocess.run(command + ["--check"], capture_output=True, text=True)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn("baseball.owl.rdf", result.stderr)
                self.assertFalse((output / "baseball.owl.rdf").exists())

    def test_companions_are_executable_data_matching_json(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "generated"
            source = Path(directory) / "source.ttl"
            source.write_bytes((MODEL / "baseball.ttl").read_bytes())
            with source.open("a", encoding="utf-8") as file:
                file.write('\nbb:Player rdfs:label "quote \\"; window.injected = true; // \\u2028" .\n')
            command = self.command(output)
            command[command.index("--source") + 1] = str(source)
            subprocess.run(command, check=True)
            script = """
                const fs = require('node:fs');
                const vm = require('node:vm');
                const context = vm.createContext({window: {}});
                for (const path of process.argv.slice(1)) vm.runInContext(fs.readFileSync(path, 'utf8'), context);
                process.stdout.write(JSON.stringify(context.window));
            """
            result = subprocess.run([
                "node", "-e", script, str(output / "baseball-model-json-companion.js"),
                str(output / "baseball-schema-json-companion.js"),
            ], check=True, capture_output=True, text=True)
            loaded = json.loads(result.stdout)
            self.assertEqual(loaded, {
                "EXPLORER_MODEL": json.loads((output / "baseball-model.json").read_text()),
                "EXPLORER_SCHEMA": json.loads((output / "baseball-schema.json").read_text()),
            })
            before = {name: (output / name).read_bytes() for name in ARTIFACTS if name.endswith(".js")}
            subprocess.run(command, check=True)
            self.assertEqual(before, {name: (output / name).read_bytes() for name in before})

    def test_invalid_source_does_not_replace_existing_artifacts(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "generated"
            command = self.command(output)
            subprocess.run(command, check=True)
            original = {path.name: path.read_bytes() for path in output.iterdir()}
            source = Path(directory) / "invalid.ttl"
            source.write_text("invalid Turtle [", encoding="utf-8")
            command[command.index("--source") + 1] = str(source)
            result = subprocess.run(command, capture_output=True, text=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(original, {path.name: path.read_bytes() for path in output.iterdir()})


if __name__ == "__main__":
    unittest.main()
