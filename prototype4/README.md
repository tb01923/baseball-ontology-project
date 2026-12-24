# Prototype4: Plate Appearance to OPS Explorer

This prototype builds on Prototype3 and visualizes a Turtle model of game
context, plate appearances, outcomes, statistics, and OPS. Select a graph node
to inspect its definition, dimension paths, and downstream lineage. Prototype3
remains separate and unchanged.

## Run

From the repository root, start the explorer:

```sh
npm start
```

This serves and opens <http://127.0.0.1:8000/prototype4/ui/> in your default
browser. If port 8000 is occupied, choose another with
`npm start -- --port 8001`. Stop the server you started with Ctrl+C. The UI
requires HTTP; opening the HTML directly does not load the generated data.

To update the model publications, create a local Python environment and
regenerate them:

```sh
python3 -m venv prototype4/.venv
prototype4/.venv/bin/python -m pip install -r prototype4/requirements.txt
prototype4/.venv/bin/python prototype4/scripts/generate.py
```

## Verify

```sh
prototype4/.venv/bin/python prototype4/scripts/generate.py --check
prototype4/.venv/bin/python -m unittest discover -s prototype4/tests -v
node --test prototype4/tests/graph.test.mjs
CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node --test prototype4/tests/browser.test.mjs
```

The browser test needs Node.js 22 or later and Chrome; set `CHROME_BIN` to
the executable on your system. It starts an isolated temporary Chrome profile
and local server, then stops both. The RDF tests check that the generated
RDF/XML is graph-isomorphic to Turtle, including blank nodes.

## Enumerated values

The Turtle model defines SHACL allowed-value lists for batting side, pitching
hand, plate-appearance outcome, pitch outcome, and pitch type. Values are
model IRIs, not string literals; the explorer displays their labels in
expandable lists. The generated RDF/XML contains the same shapes.

After installing the requirements above, validate an RDF data file explicitly:

```sh
prototype4/.venv/bin/pyshacl -s prototype4/model/baseball.ttl path/to/data.ttl
```

The shapes check values where these properties occur; they do not require
missing properties or validate record completeness. A loader does not run
this validation automatically. The pitch-type list is an initial, extensible
vocabulary based on [MLB's pitch-type glossary](https://www.mlb.com/glossary/pitch-types);
additional classifications and source mappings may be needed. Values outside
the current lists fail validation until the model is updated.

## Model and lineage

- `model/baseball.ttl` is the only hand-maintained model.
- Model identifiers use the `https://baseball-ontology-project.com/prototype4#`
  namespace. Each layered node and event variant is declared a `bb:ModelNode`
  and has a name and description; its IRI is its authoritative ID.
  Variants inherit their parent's layer.
  Attributes and dimensions are separate collections, and formulas are
  optional. Missing collection relationships represent empty collections.
- `generated/baseball.owl.rdf` is the RDF/XML publication; `generated/graph.json`
  is the explorer projection. Regenerate both after editing Turtle. `--check`
  fails when either publication is missing or stale.
- The JSON retains event variant labels for the current explorer and also
  publishes their individual metadata, attributes, and dimensions as
  `variantDetails`. Dedicated variant presentation is deferred.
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
automatically validate actual game records, generate games, calculate metrics,
or implement an OWL reasoner. RDF/XML is a serialization of these RDF
definitions, not a claim that OWL alone executes formulas or enforces complete
records.

Automatic dimension propagation, source-independent record completeness,
formal transformation representation, and richer variant presentation are
later modules in `spec/capability-map.md`. All OPS slicing by pitch type is
deferred pending research; no pitch-level OPS definition is implied here.
