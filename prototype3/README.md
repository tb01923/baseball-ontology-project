# Plate Appearance to OPS Explorer

This prototype visualizes a Turtle model of game context, plate appearances,
outcomes, statistics, and OPS. Select a graph node to inspect its definition,
dimension paths, and downstream lineage. The first prototype inspired the
interaction; neither earlier prototype supplies this model.

## Run

From the repository root, start the explorer:

```sh
npm start
```

This serves and opens <http://127.0.0.1:8000/prototype3/ui/> in your default
browser. If port 8000 is occupied, choose another with
`npm start -- --port 8001`. Stop the server you started with Ctrl+C. The UI
requires HTTP; opening the HTML directly does not load the generated data.

To update the model publications, create a local Python environment and
regenerate them:

```sh
python3 -m venv prototype3/.venv
prototype3/.venv/bin/python -m pip install -r prototype3/requirements.txt
prototype3/.venv/bin/python prototype3/scripts/generate.py
```

## Verify

```sh
prototype3/.venv/bin/python prototype3/scripts/generate.py --check
prototype3/.venv/bin/python -m unittest discover -s prototype3/tests -v
node --test prototype3/tests/graph.test.mjs
CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node --test prototype3/tests/browser.test.mjs
```

The browser test needs Node.js 22 or later and Chrome; set `CHROME_BIN` to
the executable on your system. It starts an isolated temporary Chrome profile
and local server, then stops both. The RDF tests check that the generated
RDF/XML is graph-isomorphic to Turtle, including blank nodes.

## Model and lineage

- `model/baseball.ttl` is the only hand-maintained model.
- `generated/baseball.owl.rdf` is the RDF/XML publication; `generated/graph.json`
  is the explorer projection. Regenerate both after editing Turtle. `--check`
  fails when either publication is missing or stale.
- `scripts/generate.py` validates and publishes the model; `ui/` renders it.
  Graph connections marked **Dimension context** are explanatory; formula
  dependencies and entity connections come from the model.
- Bronze contains Game, Plate Appearance, and Plate Appearance Event.
  Events are ordered and primarily pitches; automatic balls, automatic
  strikes, and intentional-walk signals are distinct alternatives. A
  completed intentional walk may have no pitches or follow earlier pitches.
- Silver includes the four hit types, walks, hit by pitch, sacrifice flies,
  **sacrifice hits**, hits, total bases, and at-bats. A scored sacrifice hit
  is counted separately and does not contribute to at-bats or OPS.
- Gold contains OBP, SLG, and one OPS definition. OPS Against is a slicing
  perspective, not a second formula. A zero denominator is undefined.

```text
Hits = Singles + Doubles + Triples + Home Runs
Total Bases = Singles + 2 × Doubles + 3 × Triples + 4 × Home Runs
OBP = (Hits + Walks + Hit by Pitch) / (At Bats + Walks + Hit by Pitch + Sacrifice Flies)
SLG = Total Bases / At Bats
OPS = OBP + SLG
```

Counts are defined at plate-appearance grain, not pitch grain. Every
statistic shares paths for batter, batting side, opposing team, ballpark,
matchup pitcher, and pitching hand. A pitch-ending matchup uses the decisive
pitch's thrower and hand; an ending without a decisive pitch uses explicitly
recorded ending-event context. The pitcher of record is separate. Missing
context stays unknown, as does batting side when a change leaves the
decisive side unavailable. Multiple events must not multiply one appearance.

The initial supported outcome list is in the Turtle file. Unknown,
unsupported, or ambiguously classified outcomes do not imply zero
contribution. The model describes definitions and lineage; it does not
validate actual game records, generate games, calculate metrics, or implement
an OWL reasoner. RDF/XML is a serialization of these RDF definitions, not a
claim that OWL alone executes formulas or enforces complete records.
