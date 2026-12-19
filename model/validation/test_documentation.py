import re
import unittest
from pathlib import Path
from urllib.parse import unquote, urlsplit

from rdflib import Graph, Namespace, OWL, RDF, RDFS, URIRef


ROOT = Path(__file__).resolve().parents[2]
MODEL = ROOT / "model"
BB = Namespace("https://baseball-ontology-project.com/ontology/v1/")


def table_terms(section):
    rows = (line for line in section.splitlines() if line.startswith("|"))
    return set(re.findall(r"`([A-Za-z][A-Za-z0-9]*)`", "\n".join(rows)))


class DocumentationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.readme = (MODEL / "README.md").read_text(encoding="utf-8")
        cls.graph = Graph().parse(MODEL / "baseball.ttl", format="turtle")

    def test_root_readme_links_to_model_and_domain_requirements(self):
        root_readme = (ROOT / "README.md").read_text(encoding="utf-8")
        self.assertIn("](model/README.md)", root_readme)
        self.assertIn("](docs/domain-requirements.md)", root_readme)

    def test_local_readme_links_resolve(self):
        for document in (ROOT / "README.md", MODEL / "README.md", ROOT / "docs" / "domain-requirements.md"):
            for link in re.findall(r"\]\(([^)]+)\)", document.read_text(encoding="utf-8")):
                url = urlsplit(link)
                if url.scheme or url.netloc or not url.path:
                    continue
                with self.subTest(document=document, link=link):
                    self.assertTrue((document.parent / unquote(url.path)).exists())

    def test_class_and_property_indexes_match_the_ontology(self):
        sections = (
            ("## Classes\n", "## Properties and values\n", (OWL.Class,)),
            ("### Object properties\n", "### Data properties\n", (OWL.ObjectProperty,)),
            ("### Data properties\n", "### Outcome individuals\n", (OWL.DatatypeProperty,)),
        )
        for start, end, types in sections:
            with self.subTest(section=start.strip()):
                section = self.readme.split(start, 1)[1].split(end, 1)[0]
                documented = table_terms(section)
                declared = {
                    str(term)[len(str(BB)):]
                    for kind in types
                    for term in self.graph.subjects(RDF.type, kind)
                    if isinstance(term, URIRef) and str(term).startswith(str(BB))
                }
                self.assertEqual(documented, declared)

    def test_named_individuals_and_outcome_list_match_the_ontology(self):
        names = {
            str(term)[len(str(BB)):]
            for term in self.graph.subjects(RDF.type, OWL.NamedIndividual)
            if isinstance(term, URIRef) and str(term).startswith(str(BB))
        }
        for name in sorted(names):
            with self.subTest(individual=name):
                self.assertTrue(f"`{name}`" in self.readme, f"Undocumented named individual: {name}")

        outcome_section = self.readme.split("### Outcome individuals\n", 1)[1]
        outcome_list = outcome_section.strip().split("\n\n", 1)[0]
        documented = set(re.findall(r"`([A-Za-z][A-Za-z0-9]*)`", outcome_list))
        declared = {
            str(term)[len(str(BB)):]
            for term in self.graph.subjects(RDF.type, BB.PlateAppearanceOutcome)
            if isinstance(term, URIRef) and str(term).startswith(str(BB))
        }
        self.assertEqual(documented, declared)

    def test_structural_diagram_uses_declared_relationships(self):
        diagram = self.readme.split("## Model visualization\n", 1)[1].split("```mermaid\n", 1)[1].split("```", 1)[0]
        nodes = dict(re.findall(r'^\s*(\w+)\["(\w+)"\]\s*$', diagram, re.MULTILINE))
        edges = re.findall(r"^\s*(\w+)\s+-->\|([^|]+)\|\s+(\w+)\s*$", diagram, re.MULTILINE)
        self.assertTrue(nodes, "Structural diagram has no recognized class nodes")
        self.assertTrue(edges, "Structural diagram has no recognized relationship edges")
        self.assertEqual(len(edges), sum("-->" in line for line in diagram.splitlines()),
                         "Structural diagram contains an unrecognized relationship edge")
        for name in nodes.values():
            with self.subTest(node=name):
                self.assertIn((BB[name], RDF.type, OWL.Class), self.graph)
        for source, labels, target in edges:
            for label in labels.split(" / "):
                with self.subTest(source=source, property=label, target=target):
                    self.assertIn((BB[label], RDF.type, OWL.ObjectProperty), self.graph)
                    for predicate, node in ((RDFS.domain, source), (RDFS.range, target)):
                        constraints = set(self.graph.objects(BB[label], predicate))
                        if constraints:
                            self.assertIn(BB[nodes[node]], constraints)
