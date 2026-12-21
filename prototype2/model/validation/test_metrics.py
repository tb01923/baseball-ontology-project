import unittest
from fractions import Fraction
from pathlib import Path

from rdflib import Graph, Literal, Namespace, RDF


MODEL = Path(__file__).resolve().parents[1]
BB = Namespace("https://baseball-ontology-project.com/ontology/v1/")
EX = Namespace("https://baseball-ontology-project.com/example/")


class PairedMetricsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph = Graph().parse(MODEL / "baseball.ttl", format="turtle")
        cls.graph.parse(MODEL / "examples" / "ops.ttl", format="turtle")

    def test_profiles_share_count_definitions(self):
        self.assertIn((BB.OPS, RDF.type, BB.Metric), self.graph)
        self.assertIn((BB.OPSAgainst, RDF.type, BB.Metric), self.graph)
        self.assertEqual(
            set(self.graph.objects(BB.OPS, BB.usesCountDefinition)),
            set(self.graph.objects(BB.OPSAgainst, BB.usesCountDefinition)),
        )
        self.assertEqual(len(set(self.graph.objects(BB.OPS, BB.usesCountDefinition))), 6)

    def test_same_appearances_reconcile_and_rates_use_defined_denominators(self):
        appearances = set(self.graph.subjects(RDF.type, BB.CompletedPlateAppearance))
        hitter = set(self.graph.subjects(BB.batter, EX.metricBatter)) & appearances
        p1 = set(self.graph.subjects(BB.pitcherOfRecord, EX.metricPitcherOne)) & appearances
        p2 = set(self.graph.subjects(BB.pitcherOfRecord, EX.metricPitcherTwo)) & appearances
        self.assertEqual(hitter, p1 | p2)
        self.assertFalse(p1 & p2)

        def contributions(events):
            outcomes = [self.graph.value(event, BB.hasOutcome) for event in events]
            def count(definition):
                eligible = set(self.graph.objects(definition, BB.countsOutcome))
                return sum(outcome in eligible for outcome in outcomes)
            singles, doubles, triples, home_runs = (
                count(item) for item in
                (BB.SinglesCount, BB.DoublesCount, BB.TriplesCount, BB.HomeRunsCount)
            )
            hits = singles + doubles + triples + home_runs
            bases = singles + 2 * doubles + 3 * triples + 4 * home_runs
            at_bats = count(BB.AtBats)
            on_base = hits + count(BB.WalksCount) + count(BB.HitByPitchCount)
            denominator = at_bats + count(BB.WalksCount) + count(BB.HitByPitchCount) + count(BB.SacrificeFliesCount)
            return hits, bases, at_bats, on_base, denominator

        self.assertEqual(contributions(hitter), (2, 5, 2, 3, 4))
        self.assertEqual(contributions(p1), (2, 5, 2, 2, 2))
        self.assertEqual(contributions(p2), (0, 0, 0, 1, 2))
        hits, bases, at_bats, on_base, denominator = contributions(hitter)
        self.assertEqual(Fraction(on_base, denominator) + Fraction(bases, at_bats), Fraction(13, 4))
        self.assertEqual(contributions(p2)[2], 0)

    def test_pitcher_of_record_can_differ_from_pitch_thrower(self):
        self.assertIn((EX.homeRunAppearance, BB.pitcherOfRecord, EX.metricPitcherOne), self.graph)
        self.assertIn((EX.lastPitch, BB.inPlateAppearance, EX.homeRunAppearance), self.graph)
        self.assertIn((EX.lastPitch, BB.thrownBy, EX.metricPitcherTwo), self.graph)

    def test_intermediate_counts_reference_the_correct_outcomes(self):
        counts = {
            BB.SinglesCount: {BB.single},
            BB.DoublesCount: {BB.double},
            BB.TriplesCount: {BB.triple},
            BB.HomeRunsCount: {BB.homeRun},
            BB.WalksCount: {BB.walk, BB.intentionalWalk},
            BB.HitByPitchCount: {BB.hitByPitch},
            BB.SacrificeFliesCount: {BB.sacrificeFly},
            BB.StrikeoutsCount: {BB.strikeout},
            BB.BattedBallOutsCount: {BB.battedBallOut},
            BB.ReachedOnErrorCount: {BB.reachedOnError},
            BB.FieldersChoiceCount: {BB.fieldersChoice},
            BB.OtherOutsCount: {BB.otherOut},
        }
        for count, outcomes in counts.items():
            with self.subTest(count=count):
                self.assertIn((count, RDF.type, BB.CountDefinition), self.graph)
                self.assertEqual(set(self.graph.objects(count, BB.countsOutcome)), outcomes)

    def test_lineage_connects_counts_to_the_correct_measures(self):
        hit_counts = {BB.SinglesCount, BB.DoublesCount, BB.TriplesCount, BB.HomeRunsCount}
        expected = {
            BB.Hits: hit_counts,
            BB.TotalBases: hit_counts,
        }
        for measure, inputs in expected.items():
            with self.subTest(measure=measure):
                self.assertEqual(set(self.graph.objects(measure, BB.hasCountInput)), inputs)
        self.assertIn(
            (BB.TotalBases, BB.formula,
             Literal("SinglesCount + 2 * DoublesCount + 3 * TriplesCount + 4 * HomeRunsCount")),
            self.graph,
        )

    def test_intermediate_counts_reconcile_with_at_bat_outcomes(self):
        outcomes = list(self.graph.subjects(RDF.type, BB.PlateAppearanceOutcome))

        def count(definition):
            eligible = set(self.graph.objects(definition, BB.countsOutcome))
            return sum(outcome in eligible for outcome in outcomes)

        singles, doubles, triples, home_runs = (
            count(definition) for definition in
            (BB.SinglesCount, BB.DoublesCount, BB.TriplesCount, BB.HomeRunsCount)
        )
        hits = singles + doubles + triples + home_runs
        total_bases = singles + 2 * doubles + 3 * triples + 4 * home_runs
        walks = count(BB.WalksCount)
        hit_by_pitch = count(BB.HitByPitchCount)
        sacrifice_flies = count(BB.SacrificeFliesCount)
        at_bats = count(BB.AtBats)
        self.assertEqual(
            hits + sum(count(definition) for definition in (
                BB.StrikeoutsCount, BB.BattedBallOutsCount, BB.ReachedOnErrorCount,
                BB.FieldersChoiceCount, BB.OtherOutsCount,
            )) + sum(outcome in {BB.flyOut, BB.foulOut} for outcome in outcomes),
            at_bats,
        )
        self.assertEqual(at_bats, 11)
        self.assertEqual((hits, total_bases, walks, hit_by_pitch, sacrifice_flies), (4, 10, 2, 1, 1))
        self.assertEqual(set(self.graph.objects(BB.OBPNumeratorExpression, BB.operand)),
                         {BB.Hits, BB.WalksCount, BB.HitByPitchCount})
        self.assertEqual(set(self.graph.objects(BB.OBPDenominatorExpression, BB.operand)),
                         {BB.AtBats, BB.WalksCount, BB.HitByPitchCount, BB.SacrificeFliesCount})

    def test_intermediate_counts_use_the_shared_example_appearances(self):
        appearances = set(self.graph.subjects(RDF.type, BB.CompletedPlateAppearance))

        def count(events, definition):
            eligible = set(self.graph.objects(definition, BB.countsOutcome))
            return sum(self.graph.value(event, BB.hasOutcome) in eligible for event in events)

        hitter = set(self.graph.subjects(BB.batter, EX.metricBatter)) & appearances
        pitcher = set(self.graph.subjects(BB.pitcherOfRecord, EX.metricPitcherOne)) & appearances
        for definition in (BB.SinglesCount, BB.HomeRunsCount):
            with self.subTest(definition=definition):
                self.assertEqual(count(hitter, definition), 1)
                self.assertEqual(count(pitcher, definition), 1)
        self.assertEqual(count(hitter, BB.WalksCount), 1)
        self.assertEqual(count(hitter, BB.HitByPitchCount), 0)
        self.assertEqual(count(hitter, BB.SacrificeFliesCount), 1)
