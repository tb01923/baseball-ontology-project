# Spec: Plate Appearance to OPS Explorer - V1

Historical baseline copied from Prototype3. The current Prototype4 work is
specified by `capability-map.md` and its module specs in this directory.

Status: approved for implementation; unsupported scoring exceptions remain open.

## Objective

Create a new, focused model and browser explorer that make the lineage from
baseball facts through silver statistics to gold OPS easy to understand. The
user can inspect a compact graph, select its nodes, and see how their
attributes, dimensions, formulas, and downstream dependencies fit together.

The first prototype is the reference for interaction, visualization style,
and amount of detail; neither existing prototype is the source of truth for
this new model. V1 is an integrated model-and-explorer capability, not a
production analytics system.

## Scope and assumptions

- The new work lives under `prototype3/`; both existing prototype directories
  remain intact. The visual experience is browser-based.
- A human-readable Turtle model is the sole authoritative source for the
  model: entities, outcomes, statistics, formulas, dimensions, and lineage.
  Explorer data, RDF/XML, and other derived model artifacts are generated
  from it, not separately maintained. Each component has one authoritative source.
- V1 defines and displays the model. It does not generate actual game
  records, connect to a database, or calculate metric values.
- `PlateAppearanceEvent` is a proposed model name, not a claim about a
  standardized baseball term. The exact Turtle vocabulary and projection
  format are design decisions for the approved implementation plan.

## Model

### Bronze: game, plate appearance, and events

The graph includes these bronze nodes:

1. **Game** records a ballpark identifier.
2. **PlateAppearance** references a Game and records its batter identifier,
   batting side, opposing team identifier, outcome, and pitcher-of-record
   information. Batting side is the side used in the appearance, not an
   assumed fixed property of the batter.
3. **PlateAppearanceEvent** represents an ordered event within an appearance.
   The details emphasize pitch information, while also showing occasional
   non-pitch alternatives. Do not draw Pitch as a separate graph node.

An appearance has zero or more ordered events. A pitch is an actual thrown
pitch, with pitcher identifier, pitching hand, pitch type, and pitch outcome.
Pitch outcomes include intentional ball, ball, called strike, swinging
strike, in play, and foul. Events also include automatic ball, automatic
strike, and intentional-walk signal. A completed appearance can have no
thrown pitches; an intentional walk may also be signaled after pitches.

The plate-appearance outcome is a separate fact, not a pitch outcome. The
decisive event may be a pitch, automatic call, or intentional-walk signal;
do not assume that the last *pitch* necessarily ended the appearance.
Sequence information must establish event order rather than depend on
unordered RDF statements. Preserve unfinished or missing information as
unknown; do not treat it as a completed appearance or zero contribution.

Outcome values are an enumerated, evolvable set appropriate to this OPS
scope. Include the four hit types, ordinary and intentional walks,
hit-by-pitch, sacrifice fly, sacrifice hit (typically a sacrifice bunt),
and the qualifying out/error outcomes needed for At Bats. Keep distinct
outcomes such as strikeout and fly out; do not introduce a generic Outs
statistic merely for consistency. The initial qualifying at-bat outcomes
are the four hit types, strikeout, ground out, fly out, line out, pop out,
fielder's choice, and reached on error. When descriptions overlap, the
source must provide one scored classification; otherwise the result remains
unknown. Unsupported outcomes must not silently be counted as zero or
mapped to an arbitrary supported result.

### Silver: derived statistics

Show named nodes for **Singles, Doubles, Triples, Home Runs, Walks,
Hit by Pitch, Sacrifice Flies, Sacrifice Hits, Hits, Total Bases, and At Bats**.

```text
Singles = COUNT(PlateAppearance WHERE outcome = Single)
Doubles = COUNT(PlateAppearance WHERE outcome = Double)
Triples = COUNT(PlateAppearance WHERE outcome = Triple)
HomeRuns = COUNT(PlateAppearance WHERE outcome = HomeRun)
Walks = COUNT(PlateAppearance WHERE outcome IN (Walk, IntentionalWalk))
HitByPitch = COUNT(PlateAppearance WHERE outcome = HitByPitch)
SacrificeFlies = COUNT(PlateAppearance WHERE outcome = SacrificeFly)
SacrificeHits = COUNT(PlateAppearance WHERE outcome = SacrificeHit)
Hits = Singles + Doubles + Triples + HomeRuns
TotalBases = Singles + 2 * Doubles + 3 * Triples + 4 * HomeRuns
AtBats = COUNT(PlateAppearance WHERE outcome IN qualifying at-bat outcomes)
```

At Bats is a named statistic, not a bronze fact. Its filter explicitly lists
qualifying outcomes; it is not obtained by subtracting exclusions from all
appearances. Sacrifice Hits is a visible silver count but is not an operand
of At Bats, OBP, SLG, or OPS; a scored sacrifice hit contributes neither an
at-bat nor an OBP numerator or denominator contribution. Pitch events
provide context and dimensional lineage, not pitch-derived operands for
these OPS calculations.

### Gold: metrics

Show **OBP, SLG, and OPS** as named nodes:

```text
OBP = (Hits + Walks + HitByPitch) /
      (AtBats + Walks + HitByPitch + SacrificeFlies)
SLG = TotalBases / AtBats
OPS = OBP + SLG
```

There is one OPS definition. The distinction between a hitter view and an
opposing-pitcher matchup is a matter of slicing its inputs, not a second
OPS Against formula or graph node. A zero denominator is undefined, not
zero. Do not create mandatory named OBP numerator or denominator statistic
nodes merely to express the formula.

### Dimension lineage and attribution

Support model-level lineage for slicing by batter, batting side, opposing
team, matchup pitcher, pitching hand, and ballpark. Each dimension on a
derived node must trace through explicit model relationships and source
attributes; nothing is invented by the viewer.

- Batter, batting side, and opposing team trace to the appearance.
- If batting side changes during an appearance and the decisive side is
  unavailable, batting side is unknown.
- Ballpark traces `PlateAppearance -> Game -> ballpark ID`.
- For a result caused by a pitch, the matchup pitcher and pitching hand
  trace to the decisive pitch, not automatically to the pitcher of record or
  every pitcher who participated.
- For an ending without a decisive pitch, record
  the pitcher on the mound and the relevant hand as explicit context of the
  ending event. Do not infer either from an earlier pitch. Missing context is
  unknown. Retain pitcher of record separately; official statistical
  attribution and matchup attribution are not interchangeable.

The model must state how all operands of a sliced statistic share compatible
dimension values and grouping. A plate appearance contributes at most once
to a given group; joins to multiple events must not multiply it. If required
source context or a dimension path is missing or ambiguous, expose that
limitation rather than fabricating a value.

### Formula representation

Turtle must represent calculations and dependencies in a structured form a
future solver can interpret: filtered appearance counts, references, sums,
weighted terms, and ordered numerator and denominator roles. Record outcome
filters and weights explicitly. A descriptive formula may accompany this
structure but must agree with it; the viewer must not invent a formula from
labels or maintain an independent copy of the baseball logic.

The model describes definitions, not computed observations. If OWL is used,
document open-world behavior and distinguish inference from closed-record
validation and arithmetic execution.

## Explorer experience

- Present a readable bronze-to-silver-to-gold graph, informed by the first
  prototype's style, interaction, and detail density. Show Game,
  PlateAppearance, PlateAppearanceEvent, and the statistics listed above;
  outcome values and pitch variants belong in details, not separate nodes.
- Color nodes by layer: bronze/brown, silver/gray, and gold. Include a
  labeled legend so color is not the only layer distinction.
- Show supported lineage from source entities through the silver counts and
  aggregates to OBP, SLG, and OPS. Distinguish model assertions from any
  display-only or explanatory connections.
- Selecting a node shows its relevant attributes, slicing dimensions,
  formula when applicable, downstream nodes, and the source of dimension
  paths. Show missing or unsupported information explicitly.
- Provide keyboard-accessible node selection and navigation, plus pan and
  zoom. Clearly report unavailable or invalid generated data rather than
  rendering a success-shaped empty graph. Do not calculate results.

## Technology and project structure

Assume a browser-based HTML/CSS/JavaScript explorer and Turtle/RDF tooling;
choose specific dependencies during planning, reusing existing tooling where
appropriate without making either prior prototype authoritative.

```text
prototype3/
  spec/       This specification
  model/      Hand-maintained Turtle source
  generated/  Publications derived from the Turtle source
  scripts/    Generation and verification entry points
  tests/      Model, generation, and explorer tests
  ui/         Browser explorer
  README.md   Setup, commands, model semantics, and limitations
```

Exact filenames and any required runtime dependencies are to be settled in
the plan, without introducing a second hand-maintained model.

## Commands

From the repository root:

```sh
prototype3/.venv/bin/python prototype3/scripts/generate.py --check
prototype3/.venv/bin/python -m unittest discover -s prototype3/tests -v
node --test prototype3/tests/graph.test.mjs
CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node --test prototype3/tests/browser.test.mjs
npm start
```

See `prototype3/README.md` for dependency setup and the browser path.
Do not use the root `npm test` placeholder or `npm run end`; the latter can
terminate an unrelated process. Use a free port when 8000 is occupied and
stop only processes started for verification.

## Style and source-of-truth example

Use readable domain names and explicit relationships; this example is
conceptual notation, not a prescribed Turtle grammar:

```text
Singles = COUNT(PlateAppearance WHERE outcome = Single)
Singles.dimensions.ballpark = PlateAppearance.game.ballparkId
```

The actual Turtle representation must make both the filter and the
dimension path machine-readable, and the generated explorer data must
preserve them. Render source-derived content as text, not executable markup.

## Testing strategy

- Test the Turtle model, supported outcome alternatives, event ordering, and
  every displayed dimension path. Include a normal pitch-driven result, a
  mid-appearance pitcher change, a zero-pitch IBB, an IBB after a pitch, and
  an automatic call ending an appearance. Verify a sacrifice hit is counted
  in Sacrifice Hits but does not contribute to At Bats or OBP. Test missing
  and unsupported context without inventing contributions.
- Test that formula structures preserve operation, filter, weight, and
  division roles, and that generation is deterministic and detects drift.
  Confirm derived artifacts agree with Turtle.
- Independently verify the documented formulas and grouping semantics,
  including no double counting when a PA has multiple events and undefined
  zero-denominator behavior. Tests may use small fixtures; V1 does not
  provide a data generator or metric solver.
- Test graph selection, layer legend, details and downstream lineage,
  keyboard interaction, pan/zoom, and invalid/missing artifact handling.
  Verify the explorer in an isolated real browser and review its visual
  density against the first prototype.
- Where OWL axioms are used, verify applicable profile and reasoner behavior
  separately from record validation; report unavailable checks explicitly.

## Success criteria

1. A user can follow a visible path from Game and PlateAppearanceEvent
   context through a PlateAppearance outcome to silver statistics and OPS.
   No separate Pitch or OPS Against node is required.
2. Selecting Singles shows its outcome-count formula, dimensions and source
   paths, and downstream dependencies; selecting OPS shows its OBP and SLG
   dependencies. All requested bronze, silver, and gold nodes have readable
   details and layer identification.
3. The four hits form Hits; Total Bases uses weights 1, 2, 3, 4; Walks
   includes ordinary and intentional walks; Sacrifice Hits counts scored
   sacrifice hits without feeding OPS; At Bats counts qualifying outcomes;
   OBP, SLG, and OPS have the expressions above.
4. Pitcher and pitching-hand matchup lineage follows the decisive event,
   with explicit no-pitch context. A multi-pitch or multi-pitcher appearance
   does not become multiple plate appearances in any group.
5. Turtle is sufficient to regenerate the explorer's model data, including
   formulas and dimension paths; changes are not silently lost. Unknown data,
   missing artifacts, invalid structure, and undefined ratios are not
   represented as successful zero values.
6. Both earlier prototypes remain unchanged, and no generated game data,
   database integration, or solver is introduced.

## Boundaries

- **Always:** Keep one source of truth per component; preserve source and
  display-lineage distinctions; keep the model simple to read and document
  its limitations.
- **Ask first:** Changes outside `prototype3/`, new external services, or a
  change to the agreed baseball scoring or matchup semantics.
- **Never:** Modify `prototype/` or `prototype2/` as part of V1; maintain a
  second manual copy of the model; infer missing facts as asserted data.

## Out of scope (deferred)

- Generated game datasets and database integration: revisit after the model
  and visualization are trusted.
- A solver or metric execution: a separate asset may be built later.
- ERA and official pitcher-responsibility calculations: distinct from the
  matchup attribution being explored here.
- A comprehensive baseball event taxonomy, runner-event model, and every
  historical scoring rule: V1 focuses on the OPS lineage.

## Open questions for review

- Extend the initial outcome enumeration and resolve scoring exceptions
  when supported by explicit scoring rules; unsupported outcomes remain unknown.
