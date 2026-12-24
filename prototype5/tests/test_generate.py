import importlib.util
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from rdflib import BNode, Graph, Literal, OWL, RDF, RDFS
from rdflib.collection import Collection
from rdflib.compare import isomorphic
from pyshacl import validate

from test_model import BB, ROOT, SH


SCRIPT = ROOT / "scripts" / "generate.py"


class GenerationTests(unittest.TestCase):
    def run_generator(self, *args):
        return subprocess.run([sys.executable, str(SCRIPT), *map(str, args)],
                              text=True, capture_output=True)

    def generate_modified(self, change):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            graph = Graph().parse(ROOT / "core-model" / "baseball.ttl")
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

    def test_count_lineage_contains_no_unmodeled_context_relationship(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder)
            result = self.run_generator("--output-dir", output)
            self.assertEqual(result.returncode, 0, result.stderr)
            graph = json.loads((output / "graph.json").read_text())
            self.assertIn({"source": "PlateAppearance", "target": "Singles", "kind": "formula"}, graph["edges"])
            self.assertNotIn({"source": "PlateAppearanceEvent", "target": "Singles", "kind": "context"}, graph["edges"])

    def test_count_property_must_be_explicit_in_the_model(self):
        def missing_count_property(graph):
            graph.remove((BB.Count, BB.outcomeProperty, None))

        result, output = self.generate_modified(missing_count_property)
        self.assertNotEqual(result.returncode, 0)
        self.assertIsNone(output)
        self.assertIn("graph.json", result.stderr)
        self.assertIn("Count", result.stderr)
        self.assertIn("outcomeProperty", result.stderr)

    def test_invalid_enumeration_definitions_fail_publication(self):
        def missing_values(graph):
            graph.remove((BB.PitchType, OWL.oneOf, None))

        def missing_target(graph):
            graph.remove((BB.PitchingHandValues, SH.targetSubjectsOf, None))

        def duplicate_source_list(graph):
            graph.add((BB.PlateAppearanceOutcomeValues, SH["in"], RDF.nil))

        def missing_shape_link(graph):
            graph.remove((BB.pitchType, BB.valueShape, BB.PitchTypeValues))

        for change in (missing_values, missing_target, duplicate_source_list, missing_shape_link):
            with self.subTest(change=change.__name__):
                result, output = self.generate_modified(change)
                self.assertNotEqual(result.returncode, 0)
                self.assertIsNone(output)

    def test_invalid_variant_definitions_fail_publication(self):
        def missing_validation_policy(graph):
            graph.remove((BB.EventVariantShape, SH.xone, None))

        def duplicate_variant(graph):
            head = graph.value(BB.PlateAppearanceEvent, OWL.disjointUnionOf)
            Collection(graph, head).append(BB.Pitch)

        def variant_not_a_class(graph):
            graph.remove((BB.Pitch, RDF.type, OWL.Class))

        def legacy_custom_variant(graph):
            graph.add((BB.PlateAppearanceEvent, BB.variant, BB.Pitch))

        for change in (missing_validation_policy, duplicate_variant,
                       variant_not_a_class, legacy_custom_variant):
            with self.subTest(change=change.__name__):
                result, output = self.generate_modified(change)
                self.assertNotEqual(result.returncode, 0)
                self.assertIsNone(output)
                self.assertIn("graph.json", result.stderr)

    def test_orphaned_variant_shape_does_not_publish_without_its_owl_union(self):
        def remove_union_and_variant_metadata(graph):
            head = graph.value(BB.PlateAppearanceEvent, OWL.disjointUnionOf)
            for variant in Collection(graph, head):
                graph.remove((variant, RDF.type, BB.ModelNode))
            graph.remove((BB.PlateAppearanceEvent, OWL.disjointUnionOf, head))

        result, output = self.generate_modified(remove_union_and_variant_metadata)
        self.assertNotEqual(result.returncode, 0)
        self.assertIsNone(output)

    def test_variant_publication_tracks_the_authoritative_union(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            graph = Graph().parse(ROOT / "core-model" / "baseball.ttl")
            Collection(graph, graph.value(BB.PlateAppearanceEvent, OWL.disjointUnionOf)).append(BB.NewVariant)
            graph.add((BB.NewVariant, RDF.type, OWL.Class))
            graph.add((BB.NewVariant, RDF.type, BB.ModelNode))
            graph.add((BB.NewVariant, RDFS.label, Literal("New variant")))
            graph.add((BB.NewVariant, RDFS.comment, Literal("A test-only alternative.")))
            model = root / "model.ttl"
            graph.serialize(destination=model, format="turtle")
            result = self.run_generator("--model", model, "--output-dir", root / "out")
            self.assertEqual(result.returncode, 0, result.stderr)
            shapes = Graph().parse(root / "out" / "baseball.owl.rdf", format="xml")
            data = Graph()
            data.add((BB.ExampleRecord, RDF.type, BB.NewVariant))
            conforms, _, report = validate(data, shacl_graph=shapes)
            self.assertTrue(conforms, report)
            data.add((BB.ExampleRecord, RDF.type, BB.Pitch))
            conforms, _, report = validate(data, shacl_graph=shapes)
            self.assertFalse(conforms, report)

    def test_missing_and_ambiguous_metadata_is_rejected(self):
        def without_description(graph):
            graph.remove((BB.Game, RDFS.comment, None))

        def duplicate_label(graph):
            graph.add((BB.Pitch, RDFS.label, Literal("Another pitch name")))

        def duplicate_formula(graph):
            graph.add((BB.Singles, BB.formula, BNode()))

        def ambiguous_parent(graph):
            head = BNode()
            Collection(graph, head, [BB.Pitch, BB.AutomaticBall])
            graph.add((BB.Game, RDF.type, OWL.Class))
            graph.add((BB.Game, OWL.disjointUnionOf, head))
            graph.add((BB.Game, SH.xone, head))
            graph.add((BB.Game, RDF.type, SH.NodeShape))
            graph.add((BB.Game, SH.targetClass, BB.Game))

        def conflicting_layer(graph):
            graph.add((BB.Pitch, RDF.type, BB.GoldNode))

        def missing_layer(graph):
            graph.remove((BB.SacrificeHits, RDF.type, BB.SilverNode))

        def missing_variant_parent(graph):
            head = graph.value(BB.PlateAppearanceEvent, OWL.disjointUnionOf)
            variants = Collection(graph, head)
            remaining = [variant for variant in variants if variant != BB.Pitch]
            variants.clear()
            Collection(graph, head, remaining)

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

    def test_existing_attribute_reference_and_distinct_augmentation_are_preserved(self):
        def augment(graph):
            graph.add((BB.Pitch, BB.attribute, BB.batterId))
            graph.add((BB.batterId, RDFS.comment, Literal("Test-only description")))

        result, graph = self.generate_modified(augment)
        self.assertEqual(result.returncode, 0, result.stderr)
        appearance = next(node for node in graph["nodes"] if node["id"] == "PlateAppearance")
        event = next(node for node in graph["nodes"] if node["id"] == "PlateAppearanceEvent")
        pitch = next(variant for variant in event["variantDetails"] if variant["id"] == "Pitch")
        for node in (appearance, pitch):
            batter = next(item for item in node["attributes"] if item["label"] == "Batter ID")
            self.assertEqual(batter["description"], "Test-only description")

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
        graph = Graph().parse(ROOT / "core-model" / "baseball.ttl")
        variants = Collection(graph, graph.value(BB.PlateAppearanceEvent, OWL.disjointUnionOf))
        for variant in variants:
            graph.set((variant, RDFS.label, Literal("Event")))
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
            turtle = Graph().parse(ROOT / "core-model" / "baseball.ttl")
            rdfxml = Graph().parse(output / "baseball.owl.rdf", format="xml")
            rdfxml.remove((None, SH["in"], None))
            for variant in Collection(turtle, turtle.value(BB.PlateAppearanceEvent, OWL.disjointUnionOf)):
                rdfxml.remove((variant, SH["class"], variant))
                rdfxml.remove((BB.EventVariantShape, SH.targetClass, variant))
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
            model.write_text("@prefix bb: <https://baseball-ontology-project.com/prototype5#> .")
            result = self.run_generator("--model", model, "--output-dir", Path(folder) / "out")
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("model", result.stderr.lower())


if __name__ == "__main__":
    unittest.main()
