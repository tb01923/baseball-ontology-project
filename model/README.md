# Baseball OWL 2 model

This directory contains a work-in-progress OWL 2 DL model of baseball events and the shared semantics behind OPS and OPS Against. It is intended for learning and inspection in [Protégé](https://protege.stanford.edu/), not as a production scoring engine.

The ontology IRI and term namespace are `https://baseball-ontology-project.com/ontology/v1/`; examples below use the prefix `bb:` for that namespace. The ontology declares version `1.0` and currently has no imports. The example namespace is `https://baseball-ontology-project.com/example/` (`ex:`).

## Files and formats

| File | Format | Purpose |
|---|---|---|
| [`baseball.ttl`](baseball.ttl) | Turtle / RDF | Editable source of the OWL ontology: classes, properties, axioms, and reference individuals. Open this file in Protégé. |
| [`generated/baseball.owl.rdf`](generated/baseball.owl.rdf) | RDF/XML | Generated serialization of the same ontology. Do not edit it independently. |
| [`generated/baseball-model.json`](generated/baseball-model.json) | JSON | Generated node-and-edge projection for the explorer. |
| [`generated/baseball-schema.json`](generated/baseball-schema.json) | JSON Schema | Generated Draft-07 schema and lineage-predicate metadata for the projection. |
| [`generated/baseball-model-json-companion.js`](generated/baseball-model-json-companion.js), [`generated/baseball-schema-json-companion.js`](generated/baseball-schema-json-companion.js) | JavaScript | Generated copies for opening the explorer directly from disk. |
| [`../src/ui/graph-explorer.html`](../src/ui/graph-explorer.html) | HTML | D3 viewer for the generated projection. |
| [`examples/events.ttl`](examples/events.ttl) | Turtle / RDF | Players, memberships, pitches, and an unfinished batter turn for exploring roles. |
| [`examples/outcomes.ttl`](examples/outcomes.ttl) | Turtle / RDF | Completed appearances illustrating hits, non-at-bats, and additional at-bat outcomes. |
| [`examples/ops.ttl`](examples/ops.ttl) | Turtle / RDF | Four completed appearances used to compare batter and pitcher contributions. |
| [`validation/generate.py`](validation/generate.py) | Python | Generates or checks all five publications from Turtle. |
| [`validation/serialize.py`](validation/serialize.py), [`validation/baseball_projection.py`](validation/baseball_projection.py) | Python | Compatibility entry points for the unified generator; the latter also contains projection logic. |
| [`validation/baseball_validator.mjs`](validation/baseball_validator.mjs) | JavaScript module | Validates the projection against its generated schema and graph rules. |
| [`validation/validate_baseball.mjs`](validation/validate_baseball.mjs) | Node.js | Command-line wrapper for the JavaScript validator. |
| [`validation/test_model.py`](validation/test_model.py) | Python | Checks ontology declarations, example outcome values, and serialization equivalence. |
| [`validation/test_metrics.py`](validation/test_metrics.py) | Python | Checks shared metric definitions and the example contributions. |
| [`validation/test_documentation.py`](validation/test_documentation.py) | Python | Checks local links, term and individual indexes, and structural-diagram relationships. |
| [`validation/test_generate.py`](validation/test_generate.py), [`validation/test_projection.py`](validation/test_projection.py), [`validation/test_baseball_validator.mjs`](validation/test_baseball_validator.mjs) | Python and JavaScript | Check unified generation, drift, schema, graph rules, and module portability. |
| [`validation/test_graph_explorer.mjs`](validation/test_graph_explorer.mjs), [`validation/test_graph_explorer_browser.mjs`](validation/test_graph_explorer_browser.mjs) | JavaScript | Check graph behavior and direct-open Chrome rendering and failure states. |
| [`requirements.txt`](requirements.txt) | pip requirements | Pins RDFLib for serialization and the Python checks. |
| [`AGENTS.md`](AGENTS.md) | Markdown | Instructions for agents maintaining the model and this README. |

Turtle and RDF/XML are different syntaxes for RDF, not different models. Edit `baseball.ttl`; generated model assets belong in `generated/`. The examples are separate, hand-maintained RDF graphs, not imports of the ontology. The older [`prototype/ontology/baseball_ontology.ttl`](../prototype/ontology/baseball_ontology.ttl) uses a different namespace and is not synchronized with this model.

## Open in Protégé

1. In Protégé, choose **File → Open** and select `model/baseball.ttl` or the equivalent generated `model/generated/baseball.owl.rdf` from the project directory.
2. Explore **Entities → Classes**, **Object properties**, **Data properties**, and **Individuals**. Select `PlateAppearance` to inspect its outcome restriction, or `Hitter` to inspect its equivalent-class definition.
3. Select an OWL 2 DL reasoner such as HermiT from the **Reasoner** menu and start it. The ontology alone contains the outcome individuals; load the combined example graph below to explore inferred example classifications.

### Include the examples

From the project root, create a local Python environment and a combined Turtle file:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r model/requirements.txt
.venv/bin/python - <<'PY'
from pathlib import Path

from rdflib import Graph

graph = Graph()
for path in (
    "model/baseball.ttl",
    "model/examples/events.ttl",
    "model/examples/outcomes.ttl",
    "model/examples/ops.ttl",
):
    graph.parse(path, format="turtle")
Path("model/generated").mkdir(parents=True, exist_ok=True)
graph.serialize(destination="model/generated/baseball-with-examples.ttl", format="turtle")
PY
```

Open `model/generated/baseball-with-examples.ttl` in Protégé and start HermiT. This optional combined file is generated from the ontology and hand-maintained examples and is ignored by Git. In the inferred individual types, `ex:twoWayPlayer` should be both a `Hitter` and a `Pitcher`; `ex:singleAppearance` should be a `Hit`, `AtBat`, `OnBaseEvent`, and `OBPDenominatorEvent`. `ex:errorAppearance` and `ex:fieldersChoiceAppearance` should be inferred as `AtBat` and `OBPDenominatorEvent`. The example data is illustrative; it is not a complete historical game.

## Model visualization

Arrows show the direction of named object properties. This is a structural overview, not a declaration that all links are required or that a direct membership link is inferred from a membership record.

```mermaid
flowchart LR
    League["League"]
    Team["Team"]
    Location["Location"]
    Game["Game"]
    HalfInning["HalfInning"]
    Membership["PlayerMembership"]
    Player["Player"]
    PA["PlateAppearance"]
    Pitch["Pitch"]
    Outcome["PlateAppearanceOutcome"]

    Team -->|memberOf| League
    Team -->|locatedAt| Location
    Game -->|playedAt| Location
    Game -->|homeTeam / awayTeam| Team
    HalfInning -->|inGame| Game
    Membership -->|membershipTeam| Team
    Membership -->|membershipPlayer| Player
    Team -->|hasPlayer| Player
    PA -->|inHalfInning| HalfInning
    PA -->|batter / pitcherOfRecord| Player
    PA -->|hasOutcome| Outcome
    Pitch -->|inPlateAppearance| PA
    Pitch -->|thrownBy / batterFaced| Player
```

### Event grain and roles

```mermaid
flowchart TD
    Player["Player"]
    Hitter["Hitter"]
    Pitcher["Pitcher"]
    PA["PlateAppearance"]
    Completed["CompletedPlateAppearance"]
    Outcome["PlateAppearanceOutcome"]
    Pitch["Pitch"]

    Hitter -. "inferred from batter participation" .-> Player
    Pitcher -. "inferred from throwing a pitch" .-> Player
    Completed -->|subClassOf| PA
    PA -->|"hasOutcome: at most 1"| Outcome
    Completed -->|"hasOutcome: exactly 1"| Outcome
    Pitch -->|"inPlateAppearance: exactly 1"| PA
    PA -->|batter / pitcherOfRecord| Player
    Pitch -->|thrownBy| Player
```

These are OWL restrictions, not database constraints: an absent value does not by itself cause a validation error. An unfinished turn can have no asserted outcome, and an appearance does not need to have a pitch asserted. The pitcher of record and the player who throws a particular pitch are separate concepts.

### OPS lineage

```mermaid
flowchart LR
    PA["PlateAppearance"] -->|hasOutcome| Outcome["Outcome"]
    Outcome --> Singles["SinglesCount"]
    Outcome --> Doubles["DoublesCount"]
    Outcome --> Triples["TriplesCount"]
    Outcome --> HomeRuns["HomeRunsCount"]
    Outcome --> Walks["WalksCount"]
    Outcome --> HBP["HitByPitchCount"]
    Outcome --> SF["SacrificeFliesCount"]
    Outcome --> Strikeouts["StrikeoutsCount"]
    Outcome --> BattedOuts["BattedBallOutsCount"]
    Outcome --> Errors["ReachedOnErrorCount"]
    Outcome --> Choice["FieldersChoiceCount"]
    Outcome --> OtherOuts["OtherOutsCount"]
    Singles --> Hits["Hits"]
    Doubles --> Hits
    Triples --> Hits
    HomeRuns --> Hits
    Singles -->|1x| Bases["TotalBases"]
    Doubles -->|2x| Bases
    Triples -->|3x| Bases
    HomeRuns -->|4x| Bases
    Hits --> AtBats["AtBats"]
    Strikeouts --> AtBats
    BattedOuts --> AtBats
    Errors --> AtBats
    Choice --> AtBats
    OtherOuts --> AtBats
    Hits --> OnBase["TimesOnBase"]
    Walks --> OnBase
    HBP --> OnBase
    AtBats --> Denom["OBPDenominator"]
    Walks --> Denom
    HBP --> Denom
    SF --> Denom
    OnBase --> OBP["OnBasePercentage"]
    Denom --> OBP
    Bases --> SLG["SluggingPercentage"]
    AtBats --> SLG
    OBP --> OPS["OPS / OPSAgainst"]
    SLG --> OPS
```

Arrows show conceptual contribution flowing toward the result. In RDF, `countsOutcome` points from a count definition to its outcome, and `hasCountInput` points from an aggregate definition to its inputs. These are definitions, not computed count values; OWL does not calculate the arrows or enforce the formula strings. OPS groups appearances by `batter`; OPS Against groups the **same** appearances by `pitcherOfRecord`.

## Classes

| Class | Meaning |
|---|---|
| `Player` | A person with a stable player identity. |
| `Hitter`, `Pitcher` | Inferred player classifications based on participation; a player can be both. `Pitcher` here means a player who threw a `Pitch`. |
| `League`, `Team`, `Location`, `Game` | Shared baseball context and identities. |
| `HalfInning` | A half inning associated with a game. |
| `PlayerMembership` | A player/team association whose effective interval can be recorded. |
| `PlateAppearance` | A batter turn and the event grain for the two metric views. |
| `CompletedPlateAppearance` | A `PlateAppearance` with an exactly-one-outcome restriction. |
| `Pitch` | A pitch associated with exactly one plate appearance by an OWL restriction. |
| `PlateAppearanceOutcome` | A reference value describing an outcome's contribution to counts. |
| `AtBat`, `Hit`, `OnBaseEvent`, `OBPDenominatorEvent` | Defined classes of appearances inferred from the associated outcome's flags. |
| `CountDefinition` | A description of an additive measure, not a computed observation. |
| `Metric`, `DerivedRatio` | Metric definitions; `DerivedRatio` includes a ratio or a sum of ratios. |
| `Dimension` | A named analytical dimension. |

## Properties and values

### Object properties

| Property | Meaning |
|---|---|
| `memberOf`, `locatedAt`, `playedAt` | Team-to-league, team-to-location, and game-to-location relationships. |
| `homeTeam`, `awayTeam`, `battingTeam`, `fieldingTeam` | Relationships to teams in game or event context. |
| `inGame`, `inHalfInning` | Link context or an appearance to a game or half inning. |
| `batter` / `batterIn` | Appearance-to-player relationship and its declared inverse. |
| `pitcherOfRecord` | Player charged with an appearance's outcome. |
| `hasOutcome` | Final outcome reference for an appearance. |
| `inPlateAppearance` / `hasPitch` | Pitch-to-appearance relationship and its declared inverse. |
| `thrownBy` / `threw` | Pitch-to-player relationship and its declared inverse. |
| `batterFaced` | Player facing a pitch. |
| `membershipPlayer`, `membershipTeam`, `hasPlayer` | Membership record links and a separate direct team-to-player relationship. The model does not currently infer `hasPlayer` from a membership. |
| `usesCountDefinition`, `usesMeasure`, `hasDimension` | Metric-to-definition, metric-to-input, and metric-to-dimension relationships. |
| `countsOutcome`, `hasCountInput` | An outcome counted by a count definition, and an input count used by an aggregate definition. |

### Data properties

Data-property ranges are declared in the ontology. They describe value types, not mandatory fields.

| Purpose | Properties | Range |
|---|---|---|
| Stable identifiers | `stablePlayerId`, `stableLeagueId`, `stableLocationId`, `stableTeamId`, `stableGameId`, `stablePlateAppearanceId`, `stablePitchId`, `stableOutcomeId` | `xsd:string` |
| Labels and context | `displayName`, `name`, `abbreviation`, `bats`, `throws`, `leagueLevel`, `city`, `region`, `country`, `postalCode`, `gameType`, `status`, `batterSide`, `pitcherSide`, `pitcherRole`, `pitchResultCode`, `pitchType` | `xsd:string` |
| Source and lineage | `sourceSystemIds`, `sourceSystemMappings`, `provenanceMetadata`, `correctionMetadata` | `xsd:string` |
| Timing | `effectiveStart`, `effectiveEnd`, `gameDate`, `scheduledStartTime`, `effectiveStartTime`, `effectiveEndTime`, `sourceEventTime`, `observedAt`, `correctedAt` | `xsd:dateTime` |
| Season and sequence | `scheduledSeason` | `xsd:integer` |
| Position in game | `plateAppearanceNumberInGame`, `pitchNumberInPlateAppearance`, `inning` | `xsd:positiveInteger` |
| Count state | `outsBefore`, `ballsBefore`, `strikesBefore`, `ballsAfter`, `strikesAfter`, `totalBases` | `xsd:nonNegativeInteger` |
| Coordinates | `latitude`, `longitude` | `xsd:decimal` |
| Flags | `isTop`, `isFinalPitchInPlateAppearance`, `isAtBat`, `isHit`, `isOnBase`, `isInObpDenominator`, `isSacrifice` | `xsd:boolean` |
| Codes and metric descriptions | `code`, `groupingPath`, `formula` | `xsd:string` |

`gameDate` is represented as a date-time at midnight because `xsd:date` is not in the OWL 2 datatype map. A timezone and calendar interpretation should be agreed by data producers.

### Outcome individuals

The model names `single`, `double`, `triple`, `homeRun`, `strikeout`, `battedBallOut`, `reachedOnError`, `fieldersChoice`, `otherOut`, `walk`, `intentionalWalk`, `hitByPitch`, `sacrificeFly`, and `sacrificeBunt`. They are explicitly declared different with `owl:AllDifferent`; the list is not declared exhaustive.

For official at-bats, the named categories cover hits, strikeouts, other batted-ball outs, reaching on an error, reaching on a fielder's choice, and other non-sacrifice batter outs. `otherOut` covers outs not represented by the preceding categories, such as a proper batter called out after a timely appeal for [batting out of turn](https://www.mlb.com/glossary/rules/batting-out-of-turn). These are broad scored-result categories, not an exhaustive taxonomy of every play or source code. Apply the official scoring decision rather than classifying solely from physical events.

Outcome flags describe **metric contribution**. `isOnBase` means *counts in the OBP numerator*, not every way a batter physically reaches a base: `reachedOnError` and `fieldersChoice` each count as an at-bat and in the OBP denominator, but not as a hit, in the OBP numerator, or for total bases. A batter who reaches on an uncaught third strike still has a `strikeout`; an associated error does not turn the strikeout into a second appearance. This model records one final scored outcome, not all simultaneous events or errors. A sacrifice fly contributes to the OBP denominator but not the numerator or at-bats.

An at-bat is not the same as a plate appearance. Walks, hit-by-pitch and sacrifices are not at-bats; [catcher interference](https://www.mlb.com/glossary/rules/catcher-interference) is also not an at-bat and is not the `reachedOnError` outcome. **Catcher interference is not yet implemented as an outcome**; non-at-bat outcomes are not yet comprehensively modeled. See MLB's [at-bat](https://www.mlb.com/glossary/standard-stats/at-bat), [reached on error](https://www.mlb.com/glossary/standard-stats/reached-on-error), [on-base percentage](https://www.mlb.com/glossary/standard-stats/on-base-percentage), and [strikeout](https://www.mlb.com/glossary/standard-stats/strikeout) definitions.

### Metric and dimension individuals

The intermediate count definitions are `SinglesCount`, `DoublesCount`, `TriplesCount`, `HomeRunsCount`, `WalksCount`, `HitByPitchCount`, `SacrificeFliesCount`, `StrikeoutsCount`, `BattedBallOutsCount`, `ReachedOnErrorCount`, `FieldersChoiceCount`, and `OtherOutsCount`. Each links to its included outcome individuals; `WalksCount` includes both `walk` and `intentionalWalk`.

The shared aggregate definitions are `Hits`, `TotalBases`, `AtBats`, `TimesOnBase`, and `OBPDenominator`:

```text
Hits = SinglesCount + DoublesCount + TriplesCount + HomeRunsCount
TotalBases = SinglesCount + 2 * DoublesCount + 3 * TriplesCount + 4 * HomeRunsCount
AtBats = Hits + StrikeoutsCount + BattedBallOutsCount + ReachedOnErrorCount
         + FieldersChoiceCount + OtherOutsCount
TimesOnBase = Hits + WalksCount + HitByPitchCount
OBPDenominator = AtBats + WalksCount + HitByPitchCount + SacrificeFliesCount
OnBasePercentage = TimesOnBase / OBPDenominator
SluggingPercentage = TotalBases / AtBats
OPS = OnBasePercentage + SluggingPercentage
```

The ratio definitions `OnBasePercentage` and `SluggingPercentage` feed `OPS`; `OPSAgainst` uses the same definitions grouped by pitcher of record. Walks and hit-by-pitches contribute to OBP, not total bases. Weights are recorded in the human-readable `TotalBases` formula, not as executable graph arithmetic.

The outcome vocabulary is open: if new outcome individuals are introduced, their count mappings and flags must be reviewed together. The `AtBats` decomposition above reconciles the currently named outcomes, but OWL does not guarantee that the named counts exhaust every possible outcome with `isAtBat`, `isHit`, `isOnBase`, or `isInObpDenominator` set to true.

The formulas follow MLB's descriptions of [slugging percentage](https://www.mlb.com/glossary/standard-stats/slugging-percentage), [on-base percentage](https://www.mlb.com/glossary/standard-stats/on-base-percentage), and [walks](https://www.mlb.com/glossary/standard-stats/walk).

The named dimensions are `PlayerDimension`, `GameDimension`, `SeasonDimension`, `TeamDimension`, `ParkDimension`, `HandednessDimension`, and `TimeDimension`. They are attached to both metrics, but their event-to-value paths are not yet modeled; their names alone do not enable filtering or grouping.

In [`examples/ops.ttl`](examples/ops.ttl), the batter has one single, one home run, one walk, and one sacrifice fly: 2 hits, 5 total bases, 2 at-bats, 3 OBP-numerator events, and 4 OBP-denominator events. OBP = 3/4, SLG = 5/2, and OPS = 13/4. The two pitcher groups partition those same four appearances. One pitcher has zero at-bats against, so SLG and OPS Against are undefined for that group rather than zero.

## OWL 2 semantics and limitations

The [W3C OWL 2 Primer](https://www.w3.org/TR/owl2-primer/) explains classes, individuals, properties, and reasoning in OWL 2.

- **Open world:** a missing fact is unknown, not false. An exactly-one restriction can be satisfied by an unnamed value; it does not check whether a record explicitly supplies one.
- **Identity:** OWL does not assume different names identify different things. A maximum-cardinality axiom may cause a reasoner to infer that two values are the same; it is not equivalent to a database uniqueness error.
- **Domains and ranges:** these axioms support type inference; they are not input-validation rules. SHACL validation is not included in this package.
- **Derived roles and outcomes:** equivalence axioms allow a reasoner to classify examples; they do not execute aggregation or arithmetic. Formula strings are explanatory, not executable rules.
- **Current gaps:** the two serializations must be kept synchronized; non-at-bat outcomes such as catcher interference, event-to-dimension paths, and a one-batter restriction are not yet present. The examples do not implement correction handling, cache invalidation, or production metric computation.

## Explorer projection and validation

The generated JSON is a view for the JavaScript explorer, not an alternative ontology or the prototype's graph format. `nodes` contain full IRI `id`s, asserted `types`, and `literals` with a predicate, lexical value, and optional datatype or language. Named URI targets, including external datatypes, have nodes even if their type is unknown. RDFLib may normalize literal lexical forms when parsing. `edges` have `subject`, `predicate`, `object`, and `kind`; their source direction is preserved.

- `asserted` edges represent named-subject, named-object RDF triples. Named `rdf:type` values appear in node `types` instead of as edges.
- `domainRange` edges are display projections derived from an object property's declared domain and range. They are **not** asserted instance relationships and do not imply that any instance exists. Other named classes and properties remain available even where a domain or range is missing.
- Anonymous-node statements, including OWL restrictions and lists, are omitted; `omittedBlankNodeStatements` reports how many source triples involve a blank node. The projection is not a complete RDF serialization and contains no reasoner-derived facts. Formula strings remain descriptive, and missing dimension paths are not invented.

The generated Draft-07 schema describes the JSON structure and ontology-derived IRI vocabularies. `baseball_validator.mjs` supports the subset of Draft-07 keywords emitted by this generator, not arbitrary schemas; unsupported keywords are reported as errors. It also checks duplicate identities, dangling edges, supported `domainRange` projections, and cycles in metric-input lineage. Cycles in general ontology relationships are allowed. The module has no Node or browser dependencies and can be imported by either environment:

```js
import { validateProjection } from './model/validation/baseball_validator.mjs';

// model and schema are parsed JSON objects.
const result = validateProjection(model, schema); // { valid, errors }
```

Validation does not perform OWL reasoning, validate baseball event records, or prove that model content matches Turtle, even if the schema is current. Use the source comparison command below to check all generated artifacts. No metric computation is implemented here.

### Open the graph explorer

From the repository root, run:

```sh
npm start
```

This starts a local server on `127.0.0.1:8000` and opens [the graph explorer](http://localhost:8000/src/ui/graph-explorer.html) in Google Chrome on macOS, or the default browser on other platforms. Press `Ctrl+C` in the terminal to stop it. Node.js, npm, and Python 3 are required; an internet connection is needed to load D3 and AJV from cdnjs.

The page shows all projected nodes and directed edges; drag to pan, scroll to zoom, or use the labeled navigation buttons. Dashed edges are display-only domain/range projections, not asserted instance relationships.

Opening the HTML directly via `file://` may work, but Chrome can report `ERR_ACCESS_DENIED` for its local resources; use the local server above in that case.

The page automatically loads the generated JavaScript companions and validates their contents against the generated schema. It also checks for duplicate node IDs and dangling edges. If validation fails, it displays `validation failed` and draws no graph. Unlike `baseball_validator.mjs`, the page does not check lineage cycles or whether domain/range projections have supporting assertions.

The browser validates the companions, **not** the original JSON files. Run the generation command after changing Turtle and use `--check` to detect missing or stale JSON or companions. The viewer omits the same anonymous OWL restrictions as the projection and does not display calculations or node-detail panels.

Earlier `explorer-*` artifact names and explorer-named validation scripts have been renamed; update external references to the baseball names listed above.

The implementation uses [D3 zoom](https://d3js.org/d3-zoom), [D3 link forces](https://d3js.org/d3-force/link), and an [AJV custom keyword](https://ajv.js.org/guide/user-keywords.html) for the schema's lineage metadata.

## Regenerate and check

After installing the Python requirements as shown above, run these commands from the project root. Node.js 18 or later is needed for the JavaScript command and tests.

```sh
.venv/bin/python model/validation/generate.py
.venv/bin/python model/validation/generate.py --check
.venv/bin/python -m unittest discover -s model/validation -v
node model/validation/validate_baseball.mjs
node --test model/validation/test_baseball_validator.mjs
node --test model/validation/test_graph_explorer.mjs
node --test model/validation/test_graph_explorer_browser.mjs
```

The first command creates `model/generated/` if necessary and replaces the RDF/XML, JSON model, JSON schema, and both JavaScript companions from `model/baseball.ttl`. The non-writing `--check` reports missing, invalid, or stale files; it compares RDF graphs including blank nodes and compares the JSON and JavaScript artifacts byte-for-byte. The `serialize.py` and `baseball_projection.py` entry points also generate or check all five files. All three entry points accept `--source` and `--output-dir` to use alternate paths. The Node validator defaults to the generated model and schema; pass a model path and schema path as two arguments to validate other files.

The browser test requires Chrome and internet access. On macOS it uses the standard Chrome application path; elsewhere set `CHROME_BIN` to the Chrome executable.

The tests compare the RDF graphs, including blank nodes, check selected definitions and examples, and verify local documentation links, term and individual indexes, and named relationships in the structural diagram. They do not verify every prose statement or diagram. They do **not** replace an OWL 2 DL profile check or a HermiT consistency and inference check in Protégé.
