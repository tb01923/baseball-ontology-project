import unittest
from pathlib import Path

from rdflib import Graph, Literal, Namespace, RDF, RDFS, URIRef
from rdflib.collection import Collection
from pyshacl import validate


ROOT = Path(__file__).resolve().parents[1]
BB = Namespace("https://baseball-ontology-project.com/prototype4#")
SH = Namespace("http://www.w3.org/ns/shacl#")


class ModelTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph = Graph().parse(ROOT / "model" / "baseball.ttl", format="turtle")

    def test_model_resources_use_the_prototype4_namespace(self):
        prototype3 = "https://baseball-ontology-project.com/prototype3#"
        prototype4 = Namespace("https://baseball-ontology-project.com/prototype4#")
        self.assertIn((prototype4.Game, RDF.type, prototype4.BronzeNode), self.graph)
        self.assertFalse(any(isinstance(term, URIRef) and str(term).startswith(prototype3)
                             for triple in self.graph for term in triple))

    def test_enumerations_validate_record_values(self):
        examples = {
            BB.battingSide: BB.Left,
            BB.pitchingHand: BB.Right,
            BB.outcome: BB.Single,
            BB.pitchOutcome: BB.CalledStrike,
            BB.pitchType: BB.Slider,
        }
        serializations = {
            "Turtle": self.graph,
            "RDF/XML": Graph().parse(ROOT / "generated" / "baseball.owl.rdf", format="xml"),
        }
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
        for attribute in (BB.battingSide, BB.pitchingHand, BB.outcome, BB.pitchOutcome, BB.pitchType):
            shape = self.graph.value(attribute, BB.valueShape)
            self.assertIsNotNone(shape)
            values = list(Collection(self.graph, self.graph.value(shape, SH["in"])))
            self.assertTrue(values)
            for value in values:
                with self.subTest(attribute=attribute, value=value):
                    data = Graph()
                    data.add((BB.ExampleRecord, attribute, value))
                    conforms, _, report = validate(data, shacl_graph=self.graph)
                    self.assertTrue(conforms, report)

    def test_enumerations_do_not_claim_record_completeness(self):
        data = Graph()
        data.add((BB.ExampleAppearance, RDF.type, BB.PlateAppearance))
        conforms, _, report = validate(data, shacl_graph=self.graph)
        self.assertTrue(conforms, report)

    def test_plate_appearance_enumeration_matches_supported_outcomes(self):
        shape = self.graph.value(predicate=SH.path, object=BB.outcome)
        self.assertIsNotNone(shape)
        allowed = set(Collection(self.graph, self.graph.value(shape, SH["in"])))
        self.assertEqual(allowed, set(self.graph.subjects(RDF.type, BB.Outcome)))

    def test_nodes_and_event_variants_have_common_metadata(self):
        layers = (BB.BronzeNode, BB.SilverNode, BB.GoldNode)
        nodes = {node for layer in layers for node in self.graph.subjects(RDF.type, layer)}
        variants = set(self.graph.objects(BB.PlateAppearanceEvent, BB.variant))
        for node in nodes | variants:
            with self.subTest(node=node):
                self.assertIsInstance(node, URIRef)
                self.assertTrue(str(node).startswith(str(BB)))
                self.assertIn((node, RDF.type, BB.ModelNode), self.graph)
                self.assertEqual(len(list(self.graph.objects(node, RDFS.label))), 1)
                self.assertEqual(len(list(self.graph.objects(node, RDFS.comment))), 1)
                self.assertLessEqual(len(list(self.graph.objects(node, BB.formula))), 1)
        for variant in variants:
            self.assertEqual(list(self.graph.subjects(BB.variant, variant)), [BB.PlateAppearanceEvent])
            self.assertFalse(any((variant, RDF.type, layer) in self.graph for layer in layers))

    def test_bronze_nodes_and_ordered_event_variants(self):
        for node in (BB.Game, BB.PlateAppearance, BB.PlateAppearanceEvent):
            self.assertIn((node, RDF.type, BB.BronzeNode), self.graph)
        variants = set(self.graph.objects(BB.PlateAppearanceEvent, BB.variant))
        self.assertEqual(variants, {BB.Pitch, BB.AutomaticBall, BB.AutomaticStrike, BB.IntentionalWalkSignal})
        self.assertIn((BB.PlateAppearanceEvent, BB.attribute, BB.eventSequence), self.graph)
        self.assertIn((BB.PlateAppearance, BB.attribute, BB.pitcherOfRecord), self.graph)

    def test_sacrifice_hit_is_a_distinct_supported_outcome(self):
        self.assertIn((BB.SacrificeHit, RDF.type, BB.Outcome), self.graph)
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
