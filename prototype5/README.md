# Prototype5: Plate Appearance to OPS Explorer

**Frozen historical baseline:** see [MDR 0013](../docs/mdr/0013-freeze-prototype5-and-successor.md).

This prototype builds on Prototype4 and visualizes a Turtle model of game
context, plate appearances, outcomes, statistics, and OPS. Select a graph node
to inspect its definition, dimension paths, and downstream lineage. Earlier
prototypes remain separate and unchanged.

## Run

From the repository root, start the explorer:

```sh
npm start
```

This serves and opens <http://127.0.0.1:8000/prototype5/ui/> in your default
browser. If port 8000 is occupied, choose another with
`npm start -- --port 8001`. Stop the server you started with Ctrl+C.
Prototype4 remains available with `python3 prototype4/scripts/serve.py`.
The UI requires HTTP; opening the HTML directly does not load the generated data.

To update the model publications, create a local Python environment and
regenerate them:

```sh
python3 -m venv prototype5/.venv
prototype5/.venv/bin/python -m pip install -r prototype5/requirements.txt
prototype5/.venv/bin/python prototype5/scripts/generate.py
```

## Verify

```sh
prototype5/.venv/bin/python prototype5/scripts/generate.py --check
prototype5/.venv/bin/python -m unittest discover -s prototype5/tests -v
node --test prototype5/tests/graph.test.mjs
CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node --test prototype5/tests/browser.test.mjs
```

The browser test needs Node.js 22 or later and Chrome; set `CHROME_BIN` to
the executable on your system. It starts an isolated temporary Chrome profile
and local server, then stops both. The RDF tests check that the generated
RDF/XML contains the Turtle model plus derived SHACL enumeration and
event-variant constraints.

## Enumerated values

The Turtle model defines OWL enumerations for batting side, pitching hand,
plate-appearance outcome, pitch outcome, and pitch type. The publication
derives SHACL allowed-value constraints from those lists. Values are model IRIs,
not string literals; the explorer displays their labels in expandable lists.

After installing the requirements above, validate an RDF data file explicitly:

```sh
prototype5/.venv/bin/pyshacl -s prototype5/generated/baseball.owl.rdf path/to/data.ttl
```

Use the generated RDF/XML as the shapes graph: the authoritative Turtle
contains the OWL lists and shape definitions, but not all derived constraints.
The enumeration shapes check present values using exact RDF-term membership;
they do not require missing properties or validate record completeness.
OWL's open-world semantics and individual equality differ from that SHACL
policy. A loader does not run validation automatically. The pitch-type list is an initial, extensible
vocabulary based on [MLB's pitch-type glossary](https://www.mlb.com/glossary/pitch-types);
additional classifications and source mappings may be needed. Values outside
the current lists fail validation until the model is updated.

## Model and lineage

- `core-model/baseball.ttl` is the only hand-maintained model. See
  `core-model/README.md` for ownership, provenance, and known gaps.
- Model identifiers use the `https://baseball-ontology-project.com/prototype5#`
  namespace. Each layered node and event variant is declared a `bb:ModelNode`
  and has a name and description; its IRI is its authoritative ID.
  Variants inherit their parent's layer.
  Attributes and dimensions are separate collections, and formulas are
  optional. Missing collection relationships represent empty collections.
- Event alternatives form an OWL disjoint union. The generated SHACL graph
  requires each targeted event to match exactly one alternative; event links
  also target their objects, so untyped linked events fail validation.
  This does not require or restrict variant-specific attributes.
- `generated/baseball.owl.rdf` is the RDF/XML publication with derived SHACL
  constraints; `generated/graph.json` is the explorer projection. Regenerate both
  after editing Turtle. `--check` fails when either is missing or stale.
- The JSON retains event variant labels for the current explorer and also
  publishes their individual metadata, attributes, and dimensions as
  `variantDetails`. Dedicated variant presentation is deferred.
- `scripts/generate.py` validates and publishes the model; `ui/` renders it.
  Formula dependencies and entity connections come from explicit model facts.
  Prototype4's unmodeled event-to-count context edges are not published.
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
