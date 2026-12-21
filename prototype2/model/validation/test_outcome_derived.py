import unittest
from fractions import Fraction
from pathlib import Path

from rdflib import Graph, Namespace, OWL, RDF


MODEL = Path(__file__).resolve().parents[1]
BB = Namespace("https://baseball-ontology-project.com/ontology/v1/")


class OutcomeDerivedStatisticsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph = Graph().parse(MODEL / "baseball.ttl", format="turtle")

    def evaluate(self, definition, outcomes):
        graph = self.graph
        supported = set(graph.subjects(RDF.type, BB.PlateAppearanceOutcome))
        if any(outcome not in supported for outcome in outcomes):
            raise ValueError("Unknown or missing plate appearance outcome")

        def expression(node, active):
            if node in active:
                raise ValueError("Cyclic expression")
            active = active | {node}
            if (node, RDF.type, BB.PlateAppearanceCount) in graph:
                selected = set(graph.objects(node, BB.countsOutcome))
                if not selected:
                    raise ValueError("Count has no outcome filter")
                return sum(outcome in selected for outcome in outcomes)
            if (node, RDF.type, BB.SumExpression) in graph:
                operands = list(graph.objects(node, BB.operand))
                if not operands:
                    raise ValueError("Sum has no operands")
                return sum(expression(operand, active) for operand in operands)
            if (node, RDF.type, BB.WeightedExpression) in graph:
                operands = list(graph.objects(node, BB.operand))
                weights = list(graph.objects(node, BB.weight))
                if len(operands) != 1 or len(weights) != 1:
                    raise ValueError("Invalid weighted expression")
                return int(weights[0]) * expression(operands[0], active)
            if (node, RDF.type, BB.RatioExpression) in graph:
                numerators = list(graph.objects(node, BB.numerator))
                denominators = list(graph.objects(node, BB.denominator))
                if len(numerators) != 1 or len(denominators) != 1:
                    raise ValueError("Invalid ratio")
                return Fraction(expression(numerators[0], active),
                                expression(denominators[0], active))
            raise ValueError(f"Unknown expression: {node}")

        return expression(definition, set())

    def test_outcomes_are_distinct_values_without_duplicated_flags(self):
        for outcome in (BB.single, BB.strikeout, BB.flyOut, BB.foulOut,
                        BB.walk, BB.intentionalWalk, BB.sacrificeBunt):
            self.assertIn((outcome, RDF.type, BB.PlateAppearanceOutcome), self.graph)
        for flag in (BB.isHit, BB.isAtBat, BB.isOnBase, BB.isInObpDenominator,
                     BB.isSacrifice):
            self.assertNotIn((flag, RDF.type, OWL.DatatypeProperty), self.graph)

    def test_structured_formulas_reconcile_the_specification_example(self):
        outcomes = [BB.single, BB.double, BB.triple, BB.homeRun, BB.walk,
                    BB.intentionalWalk, BB.hitByPitch, BB.sacrificeFly,
                    BB.sacrificeBunt, BB.strikeout, BB.flyOut,
                    BB.reachedOnError, BB.fieldersChoice]
        expected = {
            BB.SinglesCount: 1, BB.WalksCount: 2, BB.Hits: 4, BB.TotalBases: 10,
            BB.AtBats: 8, BB.OnBasePercentage: Fraction(7, 12),
            BB.SluggingPercentage: Fraction(10, 8), BB.OPS: Fraction(11, 6),
            BB.OPSAgainst: Fraction(11, 6),
        }
        for definition, value in expected.items():
            with self.subTest(definition=definition):
                self.assertEqual(self.evaluate(definition, outcomes), value)
                self.assertEqual(self.evaluate(definition, [
                    outcome for outcome in outcomes if outcome != BB.sacrificeBunt
                ]), value)

    def test_unknown_outcomes_and_zero_denominators_are_not_zero(self):
        for outcome in (BB.unrecognizedOutcome, None):
            with self.subTest(outcome=outcome), self.assertRaises(ValueError):
                self.evaluate(BB.AtBats, [outcome])
        for metric in (BB.OnBasePercentage, BB.SluggingPercentage, BB.OPS):
            with self.subTest(metric=metric), self.assertRaises(ZeroDivisionError):
                self.evaluate(metric, [BB.sacrificeBunt])

    def test_hit_class_references_outcomes_instead_of_hit_flag(self):
        hit_axiom = self.graph.value(BB.Hit, OWL.equivalentClass)
        classes = self.graph.value(hit_axiom, OWL.intersectionOf)
        restrictions = list(self.graph.items(classes))
        outcome_restriction = next(item for item in restrictions
                                   if (item, OWL.onProperty, BB.hasOutcome) in self.graph)
        outcome_class = self.graph.value(outcome_restriction, OWL.someValuesFrom)
        self.assertIn(BB.single, set(self.graph.items(self.graph.value(outcome_class, OWL.oneOf))))


if __name__ == "__main__":
    unittest.main()
