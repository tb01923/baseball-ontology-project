import unittest
from pathlib import Path

from pyshacl import validate
from pyshacl.errors import ConstraintLoadError
from rdflib import Graph, Namespace
from rdflib.namespace import RDF, SH


ROOT = Path(__file__).resolve().parents[1]
FIXTURES = ROOT / "tests" / "fixtures" / "shacl"
TEST = Namespace("https://baseball-ontology-project.com/test/core-model/")


def load_graph(filename):
    return Graph().parse(FIXTURES / filename, format="turtle")


def check(data_graph, shapes_graph):
    return validate(data_graph, shacl_graph=shapes_graph, inference="none")


class ShaclControlTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.shapes = load_graph("shapes.ttl")

    def assert_expected_result(
        self, report, source_shape, component, focus_node, result_path=None
    ):
        for result in report.subjects(RDF.type, SH.ValidationResult):
            expected = (
                (result, SH.sourceShape, source_shape),
                (result, SH.sourceConstraintComponent, component),
                (result, SH.focusNode, focus_node),
            )
            if all(triple in report for triple in expected):
                if result_path is not None:
                    self.assertIn((result, SH.resultPath, result_path), report)
                return result
        self.fail(
            "No validation result matched source shape, constraint component, "
            "and focus node"
        )

    def test_valid_data_conforms(self):
        conforms, _, _ = check(load_graph("valid-data.ttl"), self.shapes)
        self.assertTrue(conforms)

    def test_missing_name_reports_specific_violation(self):
        conforms, report, _ = check(load_graph("violation-data.ttl"), self.shapes)
        self.assertFalse(conforms)
        self.assert_expected_result(
            report,
            TEST.NamePropertyShape,
            SH.MinCountConstraintComponent,
            TEST.player1,
            TEST.name,
        )

    def test_unrelated_violation_does_not_match_expected_name_failure(self):
        conforms, report, _ = check(
            load_graph("unrelated-violation-data.ttl"), self.shapes
        )
        self.assertFalse(conforms)
        self.assert_expected_result(
            report,
            TEST.AgePropertyShape,
            SH.DatatypeConstraintComponent,
            TEST.player2,
            TEST.age,
        )
        with self.assertRaises(AssertionError):
            self.assert_expected_result(
                report,
                TEST.NamePropertyShape,
                SH.MinCountConstraintComponent,
                TEST.player1,
                TEST.name,
            )

    def test_malformed_shapes_raise_checker_error(self):
        with self.assertRaises(ConstraintLoadError):
            check(load_graph("valid-data.ttl"), load_graph("checker-error-shapes.ttl"))
