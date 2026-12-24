import sys
import unittest
from pathlib import Path
from unittest.mock import patch

from rdflib import Graph


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import check


class GeneratedShapesEntryPointTests(unittest.TestCase):
    def test_validation_helper_passes_published_shapes_graph_to_pyshacl(self):
        with patch.object(check, "validate", return_value=(True, Graph(), "")) as spy:
            check.validate_generated_shapes(Graph())

        self.assertEqual(
            spy.call_args.kwargs["shacl_graph"],
            str(ROOT / "generated" / "shapes.ttl"),
        )
        self.assertEqual(spy.call_args.kwargs["inference"], "none")

    def test_published_empty_shapes_graph_is_valid_entry_point(self):
        conforms, _, _ = check.validate_generated_shapes(Graph())
        self.assertTrue(conforms)
