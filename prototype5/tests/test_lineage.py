import unittest

from rdflib import Graph, Literal, Namespace, RDF
from rdflib.collection import Collection
from pyshacl import validate

from test_model import BB, ROOT


EX = Namespace("urn:example:")


class EventLineageTests(unittest.TestCase):
    def setUp(self):
        self.model = Graph().parse(ROOT / "core-model" / "baseball.ttl")
        self.data = Graph()

    def path_values(self, appearance, dimension):
        path = self.model.value(dimension, BB.path)
        steps = Collection(self.model, self.model.value(path, BB.steps))
        values = {appearance}
        for step in steps:
            values = {value for subject in values for value in self.data.objects(subject, step)}
        return values

    def add_event(self, appearance, event, pitcher=None, hand=None, decisive=False,
                  variant=BB.Pitch, sequence=1):
        self.data.add((appearance, BB.events, event))
        self.data.add((event, RDF.type, variant))
        self.data.add((event, BB.eventSequence, Literal(sequence)))
        if pitcher is not None:
            self.data.add((event, BB.pitcherId, pitcher))
        if hand is not None:
            self.data.add((event, BB.pitchingHand, hand))
        if decisive:
            self.data.add((appearance, BB.decisiveEvent, event))

    def test_decisive_event_and_event_collection_are_modeled(self):
        self.assertIn((BB.PlateAppearance, BB.attribute, BB.events), self.model)
        self.assertIn((BB.PlateAppearance, BB.attribute, BB.decisiveEvent), self.model)

    def test_pitch_and_pitcher_change_use_only_the_decisive_event(self):
        self.add_event(EX.pa, EX.first, EX.previous, BB.Left)
        self.add_event(EX.pa, EX.last, EX.current, BB.Right, decisive=True, sequence=2)
        self.data.add((EX.pa, BB.pitcherOfRecord, EX.previous))
        self.assertEqual(self.path_values(EX.pa, BB.MatchupPitcherDimension), {EX.current})
        self.assertEqual(self.path_values(EX.pa, BB.PitchingHandDimension), {BB.Right})
        shapes = Graph().parse(ROOT / "generated" / "baseball.owl.rdf", format="xml")
        conforms, _, report = validate(self.data, shacl_graph=shapes)
        self.assertTrue(conforms, report)
        self.assertEqual(len(set(self.data.subjects(BB.events, None))), 1)
        ordered = sorted(self.data.objects(EX.pa, BB.events), key=lambda event: int(self.data.value(event, BB.eventSequence)))
        self.assertEqual(ordered, [EX.first, EX.last])

    def test_zero_pitch_and_late_intentional_walk_use_ending_context(self):
        self.add_event(EX.zero_pitch, EX.signal, EX.mound, BB.Left, decisive=True,
                       variant=BB.IntentionalWalkSignal)
        self.add_event(EX.after_pitch, EX.earlier_pitch, EX.previous, BB.Right)
        self.add_event(EX.after_pitch, EX.late_signal, EX.mound, BB.Left, decisive=True,
                       variant=BB.IntentionalWalkSignal, sequence=2)
        for appearance in (EX.zero_pitch, EX.after_pitch):
            self.assertEqual(self.path_values(appearance, BB.MatchupPitcherDimension), {EX.mound})

    def test_automatic_call_uses_explicit_context_and_never_guesses_missing_hand(self):
        self.add_event(EX.pa, EX.previous_pitch, EX.previous, BB.Right)
        self.add_event(EX.pa, EX.automatic, EX.mound, decisive=True, variant=BB.AutomaticStrike, sequence=2)
        self.assertEqual(self.path_values(EX.pa, BB.MatchupPitcherDimension), {EX.mound})
        self.assertEqual(self.path_values(EX.pa, BB.PitchingHandDimension), set())


if __name__ == "__main__":
    unittest.main()
