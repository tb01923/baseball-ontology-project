import unittest
from pathlib import Path

from rdflib import Graph, URIRef
from rdflib.namespace import OWL, RDF, RDFS


CORE_MODEL = Path(__file__).resolve().parents[1]
ONTOLOGY_IRI = URIRef("https://baseball-ontology-project.com/ontology")


class ModelSkeletonTests(unittest.TestCase):
    def test_authored_ontology_has_header_only(self):
        graph = Graph().parse(CORE_MODEL / "ontology.ttl", format="turtle")
        allowed_predicates = {
            RDF.type,
            OWL.versionIRI,
            RDFS.label,
            RDFS.seeAlso,
        }

        self.assertIn((ONTOLOGY_IRI, RDF.type, OWL.Ontology), graph)
        self.assertTrue(
            all(
                subject == ONTOLOGY_IRI and predicate in allowed_predicates
                for subject, predicate, _ in graph
            )
        )
        self.assertIn(
            (
                ONTOLOGY_IRI,
                OWL.versionIRI,
                URIRef("https://baseball-ontology-project.com/ontology/0.1.0"),
            ),
            graph,
        )
        self.assertEqual(
            set(graph.objects(ONTOLOGY_IRI, RDFS.seeAlso)),
            {
                URIRef(f"https://baseball-ontology-project.com/mdr/{number}")
                for number in ("0005", "0006", "0009", "0010", "0013", "0021", "0027")
            },
        )
        self.assertFalse(any(graph.triples((None, RDF.type, OWL.Class))))
        self.assertFalse(any(graph.triples((None, RDF.type, OWL.ObjectProperty))))
        self.assertFalse(any(graph.triples((None, RDF.type, OWL.DatatypeProperty))))
        self.assertFalse(any(graph.triples((None, RDF.type, OWL.NamedIndividual))))

    def test_authored_shapes_and_explorer_graphs_are_empty(self):
        for filename in ("shapes.ttl", "explorer.ttl"):
            with self.subTest(filename=filename):
                graph = Graph().parse(CORE_MODEL / filename, format="turtle")
                self.assertEqual(len(graph), 0)

    def test_build_publishes_authored_graphs_unchanged(self):
        for filename in ("ontology.ttl", "shapes.ttl"):
            with self.subTest(filename=filename):
                authored = (CORE_MODEL / filename).read_bytes()
                published = (CORE_MODEL / "generated" / filename).read_bytes()
                self.assertEqual(authored, published)
