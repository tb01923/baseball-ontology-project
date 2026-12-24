import importlib.util
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from rdflib import BNode, Graph, Literal, RDF, RDFS
from rdflib.collection import Collection
from rdflib.compare import isomorphic

from test_model import BB, ROOT, SH


SCRIPT = ROOT / "scripts" / "generate.py"


class GenerationTests(unittest.TestCase):
    def run_generator(self, *args):
        return subprocess.run([sys.executable, str(SCRIPT), *map(str, args)],
                              text=True, capture_output=True)

    def generate_modified(self, change):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            graph = Graph().parse(ROOT / "model" / "baseball.ttl")
            change(graph)
            model = root / "model.ttl"
            graph.serialize(destination=model, format="turtle")
            result = self.run_generator("--model", model, "--output-dir", root / "out")
            output = root / "out" / "graph.json"
            return result, json.loads(output.read_text()) if output.exists() else None

    def test_metadata_projection_includes_independent_variants(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder)
            result = self.run_generator("--output-dir", output)
            self.assertEqual(result.returncode, 0, result.stderr)
            graph = json.loads((output / "graph.json").read_text())
            event = next(node for node in graph["nodes"] if node["id"] == "PlateAppearanceEvent")
            self.assertEqual({variant["id"] for variant in event["variantDetails"]},
                             {"Pitch", "AutomaticBall", "AutomaticStrike", "IntentionalWalkSignal"})
            self.assertTrue(all(variant["layer"] == event["layer"] and variant["description"]
                                for variant in event["variantDetails"]))
            pitch = next(variant for variant in event["variantDetails"] if variant["id"] == "Pitch")
            self.assertEqual(pitch["iri"], str(BB.Pitch))
            self.assertEqual(pitch["layer"], event["layer"])
            self.assertTrue(pitch["description"])
            self.assertTrue(any(attribute["label"] == "Pitch type" for attribute in pitch["attributes"]))
            self.assertEqual(pitch["dimensions"], [])
            self.assertEqual(event["iri"], str(BB.PlateAppearanceEvent))

    def test_enumerations_are_published_with_their_attributes(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder)
            result = self.run_generator("--output-dir", output)
            self.assertEqual(result.returncode, 0, result.stderr)
            graph = json.loads((output / "graph.json").read_text())
            expected = {
                ("PlateAppearance", "Batting side"): {"Left", "Right"},
                ("PlateAppearance", "Final outcome"): {"Single", "Walk", "IntentionalWalk"},
                ("PlateAppearanceEvent", "Pitching hand"): {"Left", "Right"},
                ("PlateAppearanceEvent", "Pitch type"): {"Curveball", "Slider", "FourSeamFastball"},
                ("PlateAppearanceEvent", "Pitch outcome"): {"Ball", "CalledStrike", "InPlay"},
            }
            for (node_id, attribute_name), values in expected.items():
                with self.subTest(attribute=attribute_name):
                    node = next(node for node in graph["nodes"] if node["id"] == node_id)
                    attribute = next(item for item in node["attributes"] if item["label"] == attribute_name)
                    self.assertTrue(values <= {item["id"] for item in attribute["allowedValues"]})
            event = next(node for node in graph["nodes"] if node["id"] == "PlateAppearanceEvent")
            pitch = next(variant for variant in event["variantDetails"] if variant["id"] == "Pitch")
            pitch_type = next(item for item in pitch["attributes"] if item["label"] == "Pitch type")
            self.assertIn("Slider", {item["id"] for item in pitch_type["allowedValues"]})

    def test_invalid_enumeration_definitions_fail_publication(self):
        def missing_values(graph):
            graph.remove((BB.PitchTypeValues, SH["in"], None))

        def missing_target(graph):
            graph.remove((BB.PitchingHandValues, SH.targetSubjectsOf, None))

        def outcome_mismatch(graph):
            head = graph.value(BB.PlateAppearanceOutcomeValues, SH["in"])
            Collection(graph, head).append(BB.Slider)

        for change in (missing_values, missing_target, outcome_mismatch):
            with self.subTest(change=change.__name__):
                result, output = self.generate_modified(change)
                self.assertNotEqual(result.returncode, 0)
                self.assertIsNone(output)

    def test_missing_and_ambiguous_metadata_is_rejected(self):
        def without_description(graph):
            graph.remove((BB.Game, RDFS.comment, None))

        def duplicate_label(graph):
            graph.add((BB.Pitch, RDFS.label, Literal("Another pitch name")))

        def duplicate_formula(graph):
            graph.add((BB.Singles, BB.formula, BNode()))

        def ambiguous_parent(graph):
            graph.add((BB.Game, BB.variant, BB.Pitch))

        def conflicting_layer(graph):
            graph.add((BB.Pitch, RDF.type, BB.GoldNode))

        def missing_layer(graph):
            graph.remove((BB.SacrificeHits, RDF.type, BB.SilverNode))

        def missing_variant_parent(graph):
            graph.remove((BB.PlateAppearanceEvent, BB.variant, BB.Pitch))

        def undeclared_variant(graph):
            graph.remove((BB.Pitch, RDF.type, BB.ModelNode))

        def duplicate_layer(graph):
            graph.add((BB.Game, RDF.type, BB.SilverNode))

        for change in (without_description, duplicate_label, duplicate_formula,
                       ambiguous_parent, conflicting_layer, missing_layer,
                       missing_variant_parent, undeclared_variant, duplicate_layer):
            with self.subTest(change=change.__name__):
                result, output = self.generate_modified(change)
                self.assertNotEqual(result.returncode, 0)
                self.assertIsNone(output)

    def test_formula_and_dimension_collections_can_be_absent(self):
        def without_formula_or_dimensions(graph):
            graph.remove((BB.Singles, BB.formula, None))
            graph.remove((BB.Singles, BB.dimensionSet, None))

        result, graph = self.generate_modified(without_formula_or_dimensions)
        self.assertEqual(result.returncode, 0, result.stderr)
        singles = next(node for node in graph["nodes"] if node["id"] == "Singles")
        self.assertNotIn("formula", singles)
        self.assertEqual(singles["dimensions"], [])

    def test_variant_can_have_empty_attribute_and_dimension_collections(self):
        def without_attributes(graph):
            graph.remove((BB.AutomaticStrike, BB.attribute, None))

        result, graph = self.generate_modified(without_attributes)
        self.assertEqual(result.returncode, 0, result.stderr)
        event = next(node for node in graph["nodes"] if node["id"] == "PlateAppearanceEvent")
        strike = next(variant for variant in event["variantDetails"] if variant["id"] == "AutomaticStrike")
        self.assertEqual(strike["attributes"], [])
        self.assertEqual(strike["dimensions"], [])

    def test_variant_projection_has_stable_order_when_names_match(self):
        graph = Graph().parse(ROOT / "model" / "baseball.ttl")
        variants = sorted(graph.objects(BB.PlateAppearanceEvent, BB.variant), reverse=True)
        graph.remove((BB.PlateAppearanceEvent, BB.variant, None))
        for variant in variants:
            graph.set((variant, RDFS.label, Literal("Event")))
            graph.add((BB.PlateAppearanceEvent, BB.variant, variant))
        spec = importlib.util.spec_from_file_location("generator", SCRIPT)
        generator = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(generator)
        projected = generator.project(graph)
        event = next(node for node in projected["nodes"] if node["id"] == "PlateAppearanceEvent")
        ids = [variant["id"] for variant in event["variantDetails"]]
        self.assertEqual(ids, sorted(ids))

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
            model.write_text("@prefix bb: <https://baseball-ontology-project.com/prototype4#> .")
            result = self.run_generator("--model", model, "--output-dir", Path(folder) / "out")
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("model", result.stderr.lower())


if __name__ == "__main__":
    unittest.main()
