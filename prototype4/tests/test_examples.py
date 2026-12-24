import json
import unittest

from test_model import ROOT


class FormulaExampleTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        graph = json.loads((ROOT / "generated" / "graph.json").read_text())
        cls.nodes = {node["id"]: node for node in graph["nodes"]}
        cls.supported_outcomes = {outcome["id"] for outcome in graph["supportedOutcomes"]}

    def calculate(self, name, appearances):
        def expression(formula):
            operation = formula["op"]
            if operation == "count":
                if any(outcome not in self.supported_outcomes for outcome in appearances.values()):
                    return None
                allowed = {outcome["id"] for outcome in formula["outcomes"]}
                return sum(outcome in allowed for outcome in appearances.values())
            if operation == "ref":
                value = self.calculate(formula["id"], appearances)
                return None if value is None else value * formula["weight"]
            if operation == "sum":
                values = [expression(term) for term in formula["terms"]]
                return None if None in values else sum(values)
            numerator = expression(formula["numerator"])
            denominator = expression(formula["denominator"])
            return None if numerator is None or not denominator else numerator / denominator
        return expression(self.nodes[name]["formula"])

    def test_components_and_ratios_use_unique_appearances(self):
        # Joined event rows can repeat the same appearance; its decisive event owns the matchup.
        rows = [
            ("pa1", "Single", "pitcher-a"), ("pa1", "Single", "pitcher-a"),
            ("pa2", "IntentionalWalk", "pitcher-a"),
            ("pa3", "SacrificeFly", "pitcher-a"), ("pa4", "Strikeout", "pitcher-a"),
            ("pa5", "SacrificeHit", "pitcher-a"),
        ]
        appearances = {pa: outcome for pa, outcome, pitcher in rows if pitcher == "pitcher-a"}
        self.assertEqual(self.calculate("Hits", appearances), 1)
        self.assertEqual(self.calculate("Walks", appearances), 1)
        self.assertEqual(self.calculate("AtBats", appearances), 2)
        self.assertEqual(self.calculate("SacrificeHits", appearances), 1)
        self.assertEqual(self.calculate("OBP", appearances), 0.5)
        self.assertEqual(self.calculate("SLG", appearances), 0.5)
        self.assertEqual(self.calculate("OPS", appearances), 1.0)

    def test_zero_denominators_are_undefined(self):
        self.assertIsNone(self.calculate("OBP", {}))
        self.assertIsNone(self.calculate("SLG", {}))
        self.assertIsNone(self.calculate("OPS", {}))

    def test_unsupported_outcome_is_unknown_not_zero(self):
        self.assertIsNone(self.calculate("Singles", {"pa": "Unsupported"}))
        self.assertIsNone(self.calculate("OPS", {"pa": "Unsupported"}))


if __name__ == "__main__":
    unittest.main()
