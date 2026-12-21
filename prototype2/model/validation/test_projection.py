import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from rdflib import Graph, Namespace

from baseball_projection import build_projection, build_schema, json_bytes


MODEL = Path(__file__).resolve().parents[1]
BB = Namespace("https://baseball-ontology-project.com/ontology/v1/")


def edge(subject, predicate, obj, kind="asserted"):
    return {
        "subject": str(subject), "predicate": str(predicate),
        "object": str(obj), "kind": kind,
    }


class ProjectionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph = Graph().parse(MODEL / "baseball.ttl", format="turtle")
        cls.projection = build_projection(cls.graph)

    def test_entity_relationships_and_metric_lineage_preserve_direction(self):
        edges = self.projection["edges"]
        for expected in (
            edge(BB.PlateAppearance, BB.batter, BB.Player, "domainRange"),
            edge(BB.SinglesCount, BB.countsOutcome, BB.single),
            edge(BB.Hits, BB.hasCountInput, BB.SinglesCount),
            edge(BB.OPS, BB.usesMeasure, BB.SluggingPercentage),
        ):
            with self.subTest(edge=expected):
                self.assertIn(expected, edges)
        self.assertNotIn(edge(BB.PlateAppearance, BB.batter, BB.Player), edges)

    def test_literal_types_and_unknown_property_domains_are_preserved(self):
        nodes = {node["id"]: node for node in self.projection["nodes"]}
        double_bases = nodes[str(BB.DoubleBasesTerm)]
        self.assertIn({
            "predicate": str(BB.weight), "value": "2",
            "datatype": "http://www.w3.org/2001/XMLSchema#integer",
        }, double_bases["literals"])
        for expected in (
            edge(BB.TotalBases, BB.operand, BB.DoubleBasesTerm),
            edge(BB.DoubleBasesTerm, BB.operand, BB.DoublesCount),
            edge(BB.SluggingPercentage, BB.numerator, BB.TotalBases),
            edge(BB.SluggingPercentage, BB.denominator, BB.AtBats),
        ):
            self.assertIn(expected, self.projection["edges"])
        self.assertIn({
            "predicate": str(BB.formula), "value": "TotalBases / AtBats",
        }, nodes[str(BB.SluggingPercentage)]["literals"])
        self.assertFalse(any(
            item["subject"] == str(BB.gameType)
            and item["predicate"] == "http://www.w3.org/2000/01/rdf-schema#domain"
            for item in self.projection["edges"]
        ))
        self.assertGreater(self.projection["omittedBlankNodeStatements"], 0)

    def test_schema_and_projection_follow_added_terms_and_are_deterministic(self):
        graph = Graph().parse(data="""
            @prefix ex: <https://example.test/> .
            @prefix owl: <http://www.w3.org/2002/07/owl#> .
            @prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
            ex: a owl:Ontology .
            ex:A a owl:Class ; rdfs:label "One"@en .
        """, format="turtle")
        before = build_projection(graph)
        graph.parse(data="""
            @prefix ex: <https://example.test/> .
            @prefix owl: <http://www.w3.org/2002/07/owl#> .
            ex:B a owl:Class .
        """, format="turtle")
        after = build_projection(graph)
        self.assertNotEqual(json_bytes(before), json_bytes(after))
        self.assertEqual(json_bytes(after), json_bytes(build_projection(graph)))
        self.assertIn("https://example.test/B", json_bytes(build_schema(after)).decode())
        self.assertNotIn("https://example.test/B", json_bytes(build_schema(before)).decode())
        node = next(n for n in after["nodes"] if n["id"] == "https://example.test/A")
        self.assertIn({
            "predicate": "http://www.w3.org/2000/01/rdf-schema#label",
            "value": "One", "language": "en",
        }, node["literals"])

    def test_metric_predicates_do_not_depend_on_ontology_iri_as_namespace(self):
        graph = Graph().parse(data=f"""
            @prefix bb: <{BB}> .
            @prefix owl: <http://www.w3.org/2002/07/owl#> .
            <https://example.test/ontology> a owl:Ontology .
            bb:hasCountInput a owl:ObjectProperty .
            bb:A a owl:NamedIndividual ; bb:hasCountInput bb:B .
            bb:B a owl:NamedIndividual .
        """, format="turtle")
        schema = build_schema(build_projection(graph))
        self.assertIn(str(BB.hasCountInput), schema["x-lineagePredicates"])

    def test_check_reports_each_stale_or_missing_artifact_without_overwriting(self):
        script = MODEL / "validation" / "baseball_projection.py"
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "generated"
            command = [sys.executable, str(script), "--output-dir", str(output)]
            missing = subprocess.run(command + ["--check"], capture_output=True, text=True)
            self.assertNotEqual(missing.returncode, 0)
            self.assertFalse(output.exists())
            subprocess.run(command, check=True)
            self.assertEqual(subprocess.run(command + ["--check"]).returncode, 0)
            original = {path: path.read_bytes() for path in output.glob("*.json")}
            for path, content in original.items():
                with self.subTest(path=path.name):
                    path.write_bytes(content + b" ")
                    result = subprocess.run(command + ["--check"], capture_output=True, text=True)
                    self.assertNotEqual(result.returncode, 0)
                    self.assertIn(path.name, result.stderr)
                    self.assertEqual(path.read_bytes(), content + b" ")
                    path.write_bytes(content)
            subprocess.run(command, check=True)
            self.assertEqual(original, {path: path.read_bytes() for path in output.glob("*.json")})

    def test_source_changes_update_model_and_schema(self):
        script = MODEL / "validation" / "baseball_projection.py"
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "ontology.ttl"
            output = Path(directory) / "generated"
            source.write_bytes((MODEL / "baseball.ttl").read_bytes())
            command = [sys.executable, str(script), "--source", str(source), "--output-dir", str(output)]
            subprocess.run(command, check=True)
            original = {path.name: path.read_bytes() for path in output.glob("*.json")}
            with source.open("a", encoding="utf-8") as file:
                file.write("\nbb:AddedProjectionTerm a owl:Class .\n")
            stale = subprocess.run(command + ["--check"], capture_output=True, text=True)
            self.assertNotEqual(stale.returncode, 0)
            self.assertIn("baseball-model.json", stale.stderr)
            self.assertIn("baseball-schema.json", stale.stderr)
            self.assertEqual(original, {path.name: path.read_bytes() for path in output.glob("*.json")})
            subprocess.run(command, check=True)
            for name in original:
                self.assertIn(b"AddedProjectionTerm", (output / name).read_bytes())
            source.write_bytes((MODEL / "baseball.ttl").read_bytes())
            self.assertNotEqual(
                subprocess.run(command + ["--check"], capture_output=True).returncode, 0,
            )
            subprocess.run(command, check=True)
            self.assertEqual(original, {path.name: path.read_bytes() for path in output.glob("*.json")})


if __name__ == "__main__":
    unittest.main()
