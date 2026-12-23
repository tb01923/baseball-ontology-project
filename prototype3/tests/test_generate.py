import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from rdflib import Graph
from rdflib.compare import isomorphic

from test_model import ROOT


SCRIPT = ROOT / "scripts" / "generate.py"


class GenerationTests(unittest.TestCase):
    def run_generator(self, *args):
        return subprocess.run([sys.executable, str(SCRIPT), *map(str, args)],
                              text=True, capture_output=True)

    def test_publications_are_repeatable_and_equivalent(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder)
            first = self.run_generator("--output-dir", output)
            self.assertEqual(first.returncode, 0, first.stderr)
            before = {p.name: p.read_bytes() for p in output.iterdir()}
            second = self.run_generator("--output-dir", output)
            self.assertEqual(second.returncode, 0, second.stderr)
            self.assertEqual(before, {p.name: p.read_bytes() for p in output.iterdir()})
            turtle = Graph().parse(ROOT / "model" / "baseball.ttl")
            rdfxml = Graph().parse(output / "baseball.owl.rdf", format="xml")
            self.assertTrue(isomorphic(turtle, rdfxml))
            graph = json.loads((output / "graph.json").read_text())
            sacrifice = next(node for node in graph["nodes"] if node["id"] == "SacrificeHits")
            self.assertEqual(sacrifice["formula"]["outcomes"],
                             [{"id": "SacrificeHit", "label": "Sacrifice hit"}])
            ballpark = next(d for d in sacrifice["dimensions"] if d["label"] == "Ballpark")
            self.assertEqual([step["id"] for step in ballpark["paths"][0]], ["game", "ballparkId"])
            self.assertFalse(any(edge["source"] == "SacrificeHits" for edge in graph["edges"]))

    def test_check_reports_missing_and_stale_outputs(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder)
            self.assertNotEqual(self.run_generator("--output-dir", output, "--check").returncode, 0)
            self.assertEqual(self.run_generator("--output-dir", output).returncode, 0)
            (output / "graph.json").write_text("{}")
            result = self.run_generator("--output-dir", output, "--check")
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("graph.json", result.stderr)

    def test_invalid_model_fails_instead_of_emitting_an_empty_graph(self):
        with tempfile.TemporaryDirectory() as folder:
            model = Path(folder) / "invalid.ttl"
            model.write_text("@prefix bb: <https://baseball-ontology-project.com/prototype3#> .")
            result = self.run_generator("--model", model, "--output-dir", Path(folder) / "out")
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("model", result.stderr.lower())


if __name__ == "__main__":
    unittest.main()
