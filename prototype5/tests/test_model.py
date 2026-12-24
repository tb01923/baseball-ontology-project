import json
import unittest
from pathlib import Path

from rdflib import Graph, Literal, Namespace, OWL, RDF, RDFS, URIRef
from rdflib.collection import Collection
from owlrl import DeductiveClosure, RDFS_Semantics
from pyshacl import validate


ROOT = Path(__file__).resolve().parents[1]
BB = Namespace("https://baseball-ontology-project.com/prototype5#")
SH = Namespace("http://www.w3.org/ns/shacl#")


class ModelTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph = Graph().parse(ROOT / "core-model" / "baseball.ttl", format="turtle")

    def test_model_resources_use_the_prototype5_namespace(self):
        prototype4 = "https://baseball-ontology-project.com/prototype4#"
        self.assertIn((BB.Game, RDF.type, BB.BronzeNode), self.graph)
        self.assertFalse(any(isinstance(term, URIRef) and str(term).startswith(prototype4)
                             for triple in self.graph for term in triple))

    def test_owl_enumerations_are_the_single_source_for_validation(self):
        publication = Graph().parse(ROOT / "generated" / "baseball.owl.rdf", format="xml")
        for attribute in (BB.battingSide, BB.pitchingHand, BB.outcome, BB.pitchOutcome, BB.pitchType):
            with self.subTest(attribute=attribute):
                shape = self.graph.value(attribute, BB.valueShape)
                value_class = self.graph.value(attribute, RDFS.range)
                self.assertIn((attribute, RDF.type, OWL.ObjectProperty), self.graph)
                self.assertIn((value_class, RDF.type, OWL.Class), self.graph)
                head = self.graph.value(value_class, OWL.oneOf)
                self.assertIsNotNone(head)
                expected = list(Collection(self.graph, head))
                self.assertTrue(expected)
                self.assertIsNone(self.graph.value(shape, SH["in"]))
                actual = list(Collection(publication, publication.value(shape, SH["in"])))
                self.assertEqual(actual, expected)

    def test_batting_side_and_pitching_hand_share_one_value_list(self):
        batting = self.graph.value(BB.BattingSide, OWL.oneOf)
        pitching = self.graph.value(BB.PitchingHand, OWL.oneOf)
        self.assertIsNotNone(batting)
        self.assertEqual(batting, pitching)

    def test_enumerations_validate_record_values(self):
        examples = {
            BB.battingSide: BB.Left,
            BB.pitchingHand: BB.Right,
            BB.outcome: BB.Single,
            BB.pitchOutcome: BB.CalledStrike,
            BB.pitchType: BB.Slider,
        }
        serializations = {"RDF/XML": Graph().parse(ROOT / "generated" / "baseball.owl.rdf", format="xml")}
        for serialization, shapes in serializations.items():
            for attribute, valid in examples.items():
                with self.subTest(serialization=serialization, attribute=attribute):
                    data = Graph()
                    data.add((BB.ExampleRecord, attribute, valid))
                    conforms, _, report = validate(data, shacl_graph=shapes)
                    self.assertTrue(conforms, report)
                    for invalid in (BB.UnsupportedValue, Literal("unsupported")):
                        data.set((BB.ExampleRecord, attribute, invalid))
                        conforms, results, report = validate(data, shacl_graph=shapes)
                        self.assertFalse(conforms, report)
                        self.assertIn((None, SH.resultPath, attribute), results)

    def test_every_declared_enumeration_value_is_accepted(self):
        shapes = Graph().parse(ROOT / "generated" / "baseball.owl.rdf", format="xml")
        for attribute in (BB.battingSide, BB.pitchingHand, BB.outcome, BB.pitchOutcome, BB.pitchType):
            shape = self.graph.value(attribute, BB.valueShape)
            self.assertIsNotNone(shape)
            values = list(Collection(shapes, shapes.value(shape, SH["in"])))
            self.assertTrue(values)
            for value in values:
                with self.subTest(attribute=attribute, value=value):
                    data = Graph()
                    data.add((BB.ExampleRecord, attribute, value))
                    conforms, _, report = validate(data, shacl_graph=shapes)
                    self.assertTrue(conforms, report)

    def test_enumerations_do_not_claim_record_completeness(self):
        data = Graph()
        data.add((BB.ExampleAppearance, RDF.type, BB.PlateAppearance))
        shapes = Graph().parse(ROOT / "generated" / "baseball.owl.rdf", format="xml")
        conforms, _, report = validate(data, shacl_graph=shapes)
        self.assertTrue(conforms, report)

    def test_event_variants_are_an_owl_disjoint_union(self):
        parent = BB.PlateAppearanceEvent
        self.assertIn((parent, RDF.type, OWL.Class), self.graph)
        head = self.graph.value(parent, OWL.disjointUnionOf)
        self.assertIsNotNone(head)
        variants = set(Collection(self.graph, head))
        self.assertEqual(variants, {BB.Pitch, BB.AutomaticBall, BB.AutomaticStrike,
                                    BB.IntentionalWalkSignal})
        for variant in variants:
            self.assertIn((variant, RDF.type, OWL.Class), self.graph)

    def test_explicit_context_links_support_standard_class_inference(self):
        data = Graph()
        for triple in self.graph:
            data.add(triple)
        data.add((BB.ExampleAppearance, BB.game, BB.ExampleGame))
        data.add((BB.ExampleAppearance, BB.events, BB.ExampleEvent))
        data.add((BB.ExampleAppearance, BB.decisiveEvent, BB.DecisiveEvent))
        DeductiveClosure(RDFS_Semantics).expand(data)
        self.assertIn((BB.ExampleAppearance, RDF.type, BB.PlateAppearance), data)
        self.assertIn((BB.ExampleGame, RDF.type, BB.Game), data)
        self.assertIn((BB.ExampleEvent, RDF.type, BB.PlateAppearanceEvent), data)
        self.assertIn((BB.DecisiveEvent, RDF.type, BB.PlateAppearanceEvent), data)

    def test_event_variant_validation_accepts_one_and_rejects_missing_or_multiple(self):
        shapes = Graph().parse(ROOT / "generated" / "baseball.owl.rdf", format="xml")
        for variant in (BB.Pitch, BB.AutomaticBall, BB.AutomaticStrike, BB.IntentionalWalkSignal):
            with self.subTest(variant=variant):
                data = Graph()
                data.add((BB.ExampleRecord, RDF.type, variant))
                conforms, _, report = validate(data, shacl_graph=shapes)
                self.assertTrue(conforms, report)

        data = Graph()
        data.add((BB.SpecialPitch, RDFS.subClassOf, BB.Pitch))
        data.add((BB.ExampleRecord, RDF.type, BB.SpecialPitch))
        data.add((BB.ExampleRecord, RDF.type, BB.UnrelatedType))
        conforms, _, report = validate(data, shacl_graph=shapes)
        self.assertTrue(conforms, report)

        invalid_records = (
            [(BB.ExampleRecord, RDF.type, BB.PlateAppearanceEvent)],
            [(BB.ExampleAppearance, BB.events, BB.ExampleRecord)],
            [(BB.ExampleAppearance, BB.decisiveEvent, BB.ExampleRecord),
             (BB.ExampleRecord, RDF.type, BB.UnsupportedVariant)],
            [(BB.ExampleRecord, RDF.type, BB.Pitch),
             (BB.ExampleRecord, RDF.type, BB.AutomaticBall)],
        )
        for triples in invalid_records:
            with self.subTest(triples=triples):
                data = Graph()
                for triple in triples:
                    data.add(triple)
                conforms, _, report = validate(data, shacl_graph=shapes)
                self.assertFalse(conforms, report)

    def test_plate_appearance_enumeration_matches_supported_outcomes(self):
        outcome_class = self.graph.value(BB.outcome, RDFS.range)
        allowed = set(Collection(self.graph, self.graph.value(outcome_class, OWL.oneOf)))
        published = json.loads((ROOT / "generated" / "graph.json").read_text())
        self.assertEqual(allowed, {BB[item["id"]] for item in published["supportedOutcomes"]})

    def test_nodes_and_event_variants_have_common_metadata(self):
        layers = (BB.BronzeNode, BB.SilverNode, BB.GoldNode)
        nodes = {node for layer in layers for node in self.graph.subjects(RDF.type, layer)}
        variants = set(Collection(self.graph, self.graph.value(BB.PlateAppearanceEvent, OWL.disjointUnionOf)))
        for node in nodes | variants:
            with self.subTest(node=node):
                self.assertIsInstance(node, URIRef)
                self.assertTrue(str(node).startswith(str(BB)))
                self.assertIn((node, RDF.type, BB.ModelNode), self.graph)
                self.assertEqual(len(list(self.graph.objects(node, RDFS.label))), 1)
                self.assertEqual(len(list(self.graph.objects(node, RDFS.comment))), 1)
                self.assertLessEqual(len(list(self.graph.objects(node, BB.formula))), 1)
        for variant in variants:
            self.assertFalse(any((variant, RDF.type, layer) in self.graph for layer in layers))

    def test_bronze_nodes_and_ordered_event_variants(self):
        for node in (BB.Game, BB.PlateAppearance, BB.PlateAppearanceEvent):
            self.assertIn((node, RDF.type, BB.BronzeNode), self.graph)
        variants = set(Collection(self.graph, self.graph.value(BB.PlateAppearanceEvent, OWL.disjointUnionOf)))
        self.assertEqual(variants, {BB.Pitch, BB.AutomaticBall, BB.AutomaticStrike, BB.IntentionalWalkSignal})
        self.assertIn((BB.PlateAppearanceEvent, BB.attribute, BB.eventSequence), self.graph)
        self.assertIn((BB.PlateAppearance, BB.attribute, BB.pitcherOfRecord), self.graph)

    def test_sacrifice_hit_is_a_distinct_supported_outcome(self):
        outcomes = Collection(self.graph, self.graph.value(BB.Outcome, OWL.oneOf))
        self.assertIn(BB.SacrificeHit, outcomes)
        self.assertNotEqual(BB.SacrificeHit, BB.SacrificeFly)

    def test_matchup_dimensions_have_explicit_ordered_paths(self):
        for dimension in (BB.BatterDimension, BB.BattingSideDimension, BB.OpposingTeamDimension,
                          BB.MatchupPitcherDimension, BB.PitchingHandDimension, BB.BallparkDimension):
            paths = list(self.graph.objects(dimension, BB.path))
            self.assertTrue(paths, dimension)
            for path in paths:
                head = self.graph.value(path, BB.steps)
                self.assertIsNotNone(head, path)
                self.assertTrue(list(Collection(self.graph, head)))

    def test_sacrifice_hit_is_a_silver_count_not_an_ops_operand(self):
        self.assertIn((BB.SacrificeHits, RDF.type, BB.SilverNode), self.graph)
        formula = self.graph.value(BB.SacrificeHits, BB.formula)
        self.assertIn((formula, RDF.type, BB.Count), self.graph)
        self.assertEqual(list(Collection(self.graph, self.graph.value(formula, BB.outcomes))), [BB.SacrificeHit])
        at_bats = self.graph.value(BB.AtBats, BB.formula)
        outcomes = list(Collection(self.graph, self.graph.value(at_bats, BB.outcomes)))
        self.assertNotIn(BB.SacrificeHit, outcomes)
        self.assertNotIn(BB.SacrificeFly, outcomes)
        self.assertNotIn(BB.SacrificeHits, self.graph.objects(None, BB.ref))

    def test_counts_are_per_plate_appearance_and_walks_include_intentional(self):
        counts = list(self.graph.subjects(RDF.type, BB.Count))
        self.assertGreaterEqual(len(counts), 9)
        self.assertIn((BB.Count, BB.unknownOutcome, BB.Unknown), self.graph)
        self.assertIn((BB.MatchupDimensions, BB.missingValue, BB.Unknown), self.graph)
        for count in counts:
            self.assertEqual(self.graph.value(count, BB.grain), BB.PlateAppearance)
        walks = self.graph.value(BB.Walks, BB.formula)
        self.assertEqual(set(Collection(self.graph, self.graph.value(walks, BB.outcomes))),
                         {BB.Walk, BB.IntentionalWalk})

    def test_total_bases_weights_and_ordered_ratio_operands(self):
        formula = self.graph.value(BB.TotalBases, BB.formula)
        terms = Collection(self.graph, self.graph.value(formula, BB.terms))
        self.assertEqual([(self.graph.value(t, BB.ref), int(self.graph.value(t, BB.weight))) for t in terms],
                         [(BB.Singles, 1), (BB.Doubles, 2), (BB.Triples, 3), (BB.HomeRuns, 4)])
        obp = self.graph.value(BB.OBP, BB.formula)
        self.assertIn((obp, RDF.type, BB.Divide), self.graph)
        slg = self.graph.value(BB.SLG, BB.formula)
        self.assertIn((obp, BB.zeroDenominator, BB.Undefined), self.graph)
        self.assertIn((slg, BB.zeroDenominator, BB.Undefined), self.graph)
        numerator = self.graph.value(obp, BB.numerator)
        denominator = self.graph.value(obp, BB.denominator)
        self.assertEqual([self.graph.value(t, BB.ref) for t in Collection(self.graph, self.graph.value(numerator, BB.terms))],
                         [BB.Hits, BB.Walks, BB.HitByPitch])
        self.assertEqual([self.graph.value(t, BB.ref) for t in Collection(self.graph, self.graph.value(denominator, BB.terms))],
                         [BB.AtBats, BB.Walks, BB.HitByPitch, BB.SacrificeFlies])


if __name__ == "__main__":
    unittest.main()
