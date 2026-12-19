import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from rdflib import Graph, Literal, Namespace, RDF, OWL, RDFS, XSD
from rdflib.compare import isomorphic


MODEL = Path(__file__).resolve().parents[1]
BB = Namespace("https://baseball-ontology-project.com/ontology/v1/")


class OntologyPublicationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.turtle = Graph().parse(MODEL / "baseball.ttl", format="turtle")
        cls.rdfxml = Graph().parse(MODEL / "generated" / "baseball.owl.rdf", format="xml")

    def test_serializations_describe_the_same_graph(self):
        self.assertTrue(isomorphic(self.turtle, self.rdfxml))

    def test_serializer_creates_publication_in_generated_directory(self):
        with tempfile.TemporaryDirectory() as directory:
            model = Path(directory) / "model"
            validation = model / "validation"
            validation.mkdir(parents=True)
            shutil.copy2(MODEL / "baseball.ttl", model / "baseball.ttl")
            shutil.copy2(MODEL / "validation" / "serialize.py", validation / "serialize.py")
            subprocess.run([sys.executable, str(validation / "serialize.py")], check=True)
            publication = model / "generated" / "baseball.owl.rdf"
            self.assertTrue(publication.is_file())
            self.assertFalse((model / "baseball.owl.rdf").exists())
            self.assertTrue(isomorphic(
                Graph().parse(model / "baseball.ttl", format="turtle"),
                Graph().parse(publication, format="xml"),
            ))

    def test_domain_entities_are_declared(self):
        for name in (
            "Player", "League", "Location", "Team", "Game", "HalfInning",
            "PlateAppearance", "Pitch", "PlateAppearanceOutcome", "PlayerMembership",
        ):
            with self.subTest(name=name):
                self.assertIn((BB[name], RDF.type, OWL.Class), self.turtle)

    def test_calendar_datatypes_are_supported_by_owl2_dl(self):
        self.assertIn((BB.gameDate, RDFS.range, XSD.dateTime), self.turtle)
        self.assertIn((BB.scheduledSeason, RDFS.range, XSD.integer), self.turtle)

    def test_outcome_contributions_cover_hits_walks_and_sacrifices(self):
        expected = {
            "single": (True, True, True, True, False, 1),
            "homeRun": (True, True, True, True, False, 4),
            "strikeout": (True, False, False, True, False, 0),
            "reachedOnError": (True, False, False, True, False, 0),
            "fieldersChoice": (True, False, False, True, False, 0),
            "otherOut": (True, False, False, True, False, 0),
            "walk": (False, False, True, True, False, 0),
            "sacrificeFly": (False, False, False, True, True, 0),
            "sacrificeBunt": (False, False, False, False, True, 0),
        }
        fields = (BB.isAtBat, BB.isHit, BB.isOnBase, BB.isInObpDenominator,
                  BB.isSacrifice, BB.totalBases)
        for outcome, values in expected.items():
            with self.subTest(outcome=outcome):
                self.assertIn((BB[outcome], RDF.type, BB.PlateAppearanceOutcome), self.turtle)
                for field, value in zip(fields, values):
                    self.assertIn((BB[outcome], field, Literal(value)), self.turtle)

    def test_new_at_bat_outcomes_are_distinct_from_other_named_outcomes(self):
        groups = self.turtle.subjects(RDF.type, OWL.AllDifferent)
        distinct_sets = [
            set(self.turtle.items(self.turtle.value(group, OWL.distinctMembers)))
            for group in groups
        ]
        outcomes = set(self.turtle.subjects(RDF.type, BB.PlateAppearanceOutcome))
        self.assertTrue(any(outcomes <= members for members in distinct_sets))

    def test_examples_select_the_scored_at_bat_outcome(self):
        examples = Graph().parse(MODEL / "examples" / "outcomes.ttl", format="turtle")
        ex = Namespace("https://baseball-ontology-project.com/example/")
        for appearance, outcome in (
            (ex.errorAppearance, BB.reachedOnError),
            (ex.fieldersChoiceAppearance, BB.fieldersChoice),
            (ex.otherOutAppearance, BB.otherOut),
            (ex.uncaughtThirdStrikeAppearance, BB.strikeout),
        ):
            with self.subTest(appearance=appearance):
                self.assertEqual(list(examples.objects(appearance, BB.hasOutcome)), [outcome])


if __name__ == "__main__":
    unittest.main()
