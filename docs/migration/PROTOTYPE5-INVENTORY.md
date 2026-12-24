# Prototype5 inventory and migration working plan

**Working plan only:** this is not an authority for model facts or decisions.
[Prototype5 is frozen](../mdr/0013-freeze-prototype5-and-successor.md) as a
historical reference for the successor. This inventory neither decides the
successor's scope nor claims conformance. Both standards are drafts, not
approved or enforced.

## Key findings

- The generator projects formulas and the UI displays them; neither evaluates
  statistics. The only statistics evaluator in the reviewed Prototype5 code is
  a test helper, including unknown and zero-denominator behavior:
  [`generate.py`](../../prototype5/scripts/generate.py#L50-L100),
  [`graph.mjs`](../../prototype5/ui/graph.mjs#L1-L18), and
  [`test_examples.py`](../../prototype5/tests/test_examples.py#L12-L27).
- The generator supplies a default weight of 1 and hardcodes `PlateAppearance`,
  `Outcome`, and `outcome`:
  [`generate.py`](../../prototype5/scripts/generate.py#L50-L80),
  [`generate.py`](../../prototype5/scripts/generate.py#L204-L257).
- The UI's downstream lineage excludes context edges:
  [`graph.mjs`](../../prototype5/ui/graph.mjs#L49-L62).
- `bb:attribute` is undeclared explorer vocabulary, not a formal model
  construct; it is the only current construct listing properties applicable
  to classes. `rdfs:domain` on three
  properties and SHACL property shapes overlap in their property references
  but serve different roles: domain supports inference, not applicability,
  while those shapes target property subjects rather than classes. The lists
  do not establish prohibitions elsewhere. Which construct owns applicability
  and how these representations relate remains open:
  [`baseball.ttl`](../../prototype5/core-model/baseball.ttl#L12-L23),
  [`baseball.ttl`](../../prototype5/core-model/baseball.ttl#L47-L72),
  [`generate.py`](../../prototype5/scripts/generate.py#L124-L170).

## 1. Element inventory

### Reading the inventory

`bb:` below means the current IRI prefix
`https://baseball-ontology-project.com/prototype5#`. Thus each `bb:Name` is
the complete IRI formed by appending `Name` to that prefix. Locations `Lx`
refer to [`prototype5/core-model/baseball.ttl`](../../prototype5/core-model/baseball.ttl);
the source, not this table, owns its assertions. `G1` through `G9` refer to
the [draft Model Standard](../MODEL-STANDARD.md#6-acceptance-gates).

The inventory includes all 120 distinct local IRIs appearing in the Turtle,
including local predicates and types without declarations. The five
enumerations are counted once each as their named OWL classes. It also
identifies 35 anonymous formula expressions and six anonymous dimension-path
nodes, for **161 inventory items**: 0 CARRY, 13 CARRY-WITH-CHANGE,
148 NEEDS-DECISION, and 0 DROP. RDF list cells are serialization and
expression structure, not additional domain elements; their membership and
ordered paths are identified through their named owners below. Standard
RDF, RDFS, OWL and SHACL vocabulary is externally defined, not counted as
local model elements.

Each row has exactly one disposition: **CWC** = CARRY-WITH-CHANGE;
**ND** = NEEDS-DECISION. There are no CARRY or DROP items. CWC records the
specific change already decided in the cited MDR, conditional on inclusion
in the successor; it does not assert source verification, complete
conformance, or resolution of every related domain question. ND identifies a
question without deciding retention, removal, or a substitute. The proposed
new root model's scope itself remains open. Prototype5 keeps its existing
namespace; the successor starts in the version-free namespace under
[0013](../mdr/0013-freeze-prototype5-and-successor.md). This does not settle
each term's meaning or inclusion. The successor's version identifier remains
to be decided.

**Common requirements and consumers:** G2 identity, ownership and explicit
references, G5 faithful derivation and lineage, G6 decision evidence and G8
identity/versioning apply to all applicable local terms. G4 source and scope
apply to domain meaning; G1 and G3 apply where OWL or SHACL semantics or
validation are involved. Formula and dimension rows also require G2, G4,
G5 and G6; G7 and G9 govern tracked nonconformities and gate controls.
`generate.py` and the explorer are abbreviated **gen** and **UI** below:
gen projects model nodes and their listed attributes, dimensions, formulas
and variants into `generated/graph.json`; UI displays that projection.
Gen also publishes RDF/XML. A listed dependency is an observed reference or
consumer, not proof of complete lineage.

### Domain nodes and enumeration classes

All rows additionally require G1, G3 where validated, and G4. For CWC rows
the accepted successor event change is [0007](../mdr/0007-exclusive-variant-pattern.md),
[0009](../mdr/0009-owl-dl-and-separate-shapes.md) and
[0011](../mdr/0011-plate-appearance-event-variants.md): separate validation
nodes, preserving the existing targeted cases. Sources and scope still need
review.

| IRI | Kind and current meaning | Source | Dependents and unresolved issue | Disposition | Issue |
|---|---|---|---|---|---|
| `bb:Game` | Class/model node; supplies appearance ballpark | L7–10 | `game`, `PlateAppearance`, ballpark path; gen/UI. Scope and identity policy | ND | [1](#1-define-successor-scope-and-status), [7](#7-specify-successor-identity-version-and-lineage), [9](#9-define-sample-and-time-context), [10](#10-distinguish-entities-from-identifiers) |
| `bb:PlateAppearance` | Class/model node; batter's turn with outcome when known | L12–17 | `game`, `events`, `decisiveEvent`, counts; gen/UI. Grain and incomplete cases | ND | [1](#1-define-successor-scope-and-status), [3](#3-specify-grain-completeness-and-record-identity), [7](#7-specify-successor-identity-version-and-lineage), [9](#9-define-sample-and-time-context) |
| `bb:PlateAppearanceEvent` | Class/model node; ordered event in an appearance | L19–28 | event links, four variants, event shape; gen/UI. Apply 0007/0009/0011 in successor; event policies remain open | CWC | — |
| `bb:Pitch` | Class/variant; actual thrown pitch | L35–36 | event union, pitch attributes; gen/UI. Apply 0011 in successor | CWC | — |
| `bb:AutomaticBall` | Class/variant; automatic ball event | L37–39 | event union and context; gen/UI. Apply 0011 in successor | CWC | — |
| `bb:AutomaticStrike` | Class/variant; automatic strike event | L40–42 | event union and context; gen/UI. Apply 0011 in successor | CWC | — |
| `bb:IntentionalWalkSignal` | Class/variant; signal ending an appearance | L43–45 | event union and context; gen/UI. Apply 0011 in successor | CWC | — |
| `bb:BattingSide` | OWL enumeration class; left/right batting side | L118–119 | `battingSide`, `BattingSideValues`, gen/UI. 0008 replaces the concept with Laterality in the successor but leaves former-term handling open | ND | [7](#7-specify-successor-identity-version-and-lineage), [11](#11-resolve-former-laterality-terms-and-side-context) |
| `bb:PitchingHand` | OWL enumeration class; left/right pitching hand | L118,120 | `pitchingHand`, `PitchingHandValues`, gen/UI. Former-term handling remains open under 0008 | ND | [7](#7-specify-successor-identity-version-and-lineage), [11](#11-resolve-former-laterality-terms-and-side-context) |
| `bb:Outcome` | OWL enumeration class; listed final outcomes | L121–124 | `outcome`, count formulas, outcome shape, gen/UI. Coverage/evolution and source | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path), [6](#6-establish-graph-validation-and-gate-contracts) |
| `bb:PitchOutcome` | OWL enumeration class; six listed pitch outcomes | L125–126 | `pitchOutcome`, its shape, gen/UI. Coverage/evolution and source | ND | [6](#6-establish-graph-validation-and-gate-contracts), [12](#12-scope-pitch-classifications-and-sources) |
| `bb:PitchType` | OWL enumeration class; fourteen listed pitch types | L127–130 | `pitchType`, its shape, gen/UI. Taxonomy, mappings and source | ND | [6](#6-establish-graph-validation-and-gate-contracts), [12](#12-scope-pitch-classifications-and-sources) |

### Shapes

G1 and G3 apply to every row. Each existing property shape targets subjects
of its property and uses that property as `sh:path`; source Turtle does not
assert `sh:in`. Under [0004](../mdr/0004-single-authority-list-membership.md),
[0009](../mdr/0009-owl-dl-and-separate-shapes.md) and
[0010](../mdr/0010-enumeration-shapes-from-owl.md), the successor's generator
must derive membership into a separate shapes graph. These are representation changes,
not claims of record completeness.

| IRI | Kind and current meaning | Source | Dependents and decided change | Disposition | Issue |
|---|---|---|---|---|---|
| `bb:EventVariantShape` | Node shape; targets event class and event-link objects with `sh:xone` | L30–33 | gen publication, record validation; 0007/0009/0011 require separate variant shape nodes in successor | CWC | — |
| `bb:BattingSideValues` | Property shape for batting-side values | L132–133 | `battingSide`, gen and validation; apply 0004/0009/0010 in successor | CWC | — |
| `bb:PitchingHandValues` | Property shape for pitching-hand values | L134–135 | `pitchingHand`, gen and validation; apply 0004/0009/0010 in successor | CWC | — |
| `bb:PlateAppearanceOutcomeValues` | Property shape for final outcomes | L136–137 | `outcome`, gen and validation; apply 0004/0009/0010 in successor | CWC | — |
| `bb:PitchOutcomeValues` | Property shape for pitch outcomes | L138–139 | `pitchOutcome`, gen and validation; apply 0004/0009/0010 in successor | CWC | — |
| `bb:PitchTypeValues` | Property shape for pitch types | L140–141 | `pitchType`, gen and validation; apply 0004/0009/0010 in successor | CWC | — |

### Enumeration individuals

All rows require G1 enumeration/equality policy, G3 validation and G4
external evidence. Labels are the current source's meanings, not externally
verified definitions. Each outcome is used by its named OWL enumeration,
its generated allowed-value shape and UI; count dependencies are noted.
Each pitch value likewise feeds its OWL enumeration, shape and UI. Decisions
about coverage, identity, mappings and external sources remain open.

| IRI | Kind and current meaning | Source | Additional dependents | Disposition | Issue |
|---|---|---|---|---|---|
| `bb:Single` | Outcome individual; single | L75 | `Singles`, `AtBats`, downstream `Hits`/`OBP`/`OPS` | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:Double` | Outcome individual; double | L76 | `Doubles`, `AtBats`, downstream statistics | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:Triple` | Outcome individual; triple | L77 | `Triples`, `AtBats`, downstream statistics | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:HomeRun` | Outcome individual; home run | L78 | `HomeRuns`, `AtBats`, downstream statistics | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:Walk` | Outcome individual; walk | L79 | `Walks`, downstream `OBP`/`OPS` | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:IntentionalWalk` | Outcome individual; intentional walk | L80 | `Walks`, downstream `OBP`/`OPS` | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:HitByPitchOutcome` | Outcome individual; hit by pitch | L81 | `HitByPitch`, downstream `OBP`/`OPS` | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:SacrificeFly` | Outcome individual; sacrifice fly | L82 | `SacrificeFlies`, downstream `OBP`/`OPS` | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:SacrificeHit` | Outcome individual; sacrifice hit | L83–84 | `SacrificeHits`; exclusion claims require a source | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:Strikeout` | Outcome individual; strikeout | L85 | `AtBats`, downstream `OBP`/`SLG`/`OPS` | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:GroundOut` | Outcome individual; ground out | L86 | `AtBats`, downstream ratios | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:FlyOut` | Outcome individual; fly out | L87 | `AtBats`, downstream ratios | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:LineOut` | Outcome individual; line out | L88 | `AtBats`, downstream ratios | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:PopOut` | Outcome individual; pop out | L89 | `AtBats`, downstream ratios | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:FieldersChoice` | Outcome individual; fielder's choice | L90 | `AtBats`, downstream ratios | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:ReachedOnError` | Outcome individual; reached on error | L91 | `AtBats`, downstream ratios | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path) |
| `bb:Left` | Laterality individual; left | L93,118 | both current side classes and shapes; [0008](../mdr/0008-shared-laterality-concept.md) makes it a distinct Laterality member in successor | CWC | — |
| `bb:Right` | Laterality individual; right | L94,118 | both current side classes and shapes; 0008 makes it a distinct Laterality member in successor | CWC | — |
| `bb:IntentionalBall` | Pitch-outcome individual; intentional ball | L96 | `PitchOutcome`, `pitchOutcome`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:Ball` | Pitch-outcome individual; ball | L97 | `PitchOutcome`, `pitchOutcome`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:CalledStrike` | Pitch-outcome individual; called strike | L98 | `PitchOutcome`, `pitchOutcome`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:SwingingStrike` | Pitch-outcome individual; swinging strike | L99 | `PitchOutcome`, `pitchOutcome`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:InPlay` | Pitch-outcome individual; in play | L100 | `PitchOutcome`, `pitchOutcome`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:Foul` | Pitch-outcome individual; foul | L101 | `PitchOutcome`, `pitchOutcome`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:Changeup` | Pitch-type individual; changeup | L103 | `PitchType`, `pitchType`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:Curveball` | Pitch-type individual; curveball | L104 | `PitchType`, `pitchType`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:Cutter` | Pitch-type individual; cutter | L105 | `PitchType`, `pitchType`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:Eephus` | Pitch-type individual; eephus | L106 | `PitchType`, `pitchType`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:Forkball` | Pitch-type individual; forkball | L107 | `PitchType`, `pitchType`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:FourSeamFastball` | Pitch-type individual; four-seam fastball | L108 | `PitchType`, `pitchType`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:Knuckleball` | Pitch-type individual; knuckleball | L109 | `PitchType`, `pitchType`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:KnuckleCurve` | Pitch-type individual; knuckle-curve | L110 | `PitchType`, `pitchType`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:Screwball` | Pitch-type individual; screwball | L111 | `PitchType`, `pitchType`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:Sinker` | Pitch-type individual; sinker | L112 | `PitchType`, `pitchType`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:Slider` | Pitch-type individual; slider | L113 | `PitchType`, `pitchType`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:Slurve` | Pitch-type individual; slurve | L114 | `PitchType`, `pitchType`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:Splitter` | Pitch-type individual; splitter | L115 | `PitchType`, `pitchType`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |
| `bb:Sweeper` | Pitch-type individual; sweeper | L116 | `PitchType`, `pitchType`, shape, gen/UI | ND | [12](#12-scope-pitch-classifications-and-sources) |

### Attributes and relationships

Every row requires G4 property kind, values, cardinality, applicability and
validation policy as relevant, in addition to the common gates. Unless
otherwise noted the attribute is displayed where attached by gen/UI;
attachment alone is not a prohibition on any other variant. The five
enumerated properties additionally require G1/G3. Missing declarations are
not inferred from a label.

| IRI | Kind and current meaning | Source | Dependents and unresolved issue | Disposition | Issue |
|---|---|---|---|---|---|
| `bb:game` | Object property; appearance's game | L47–48 | `PlateAppearance`, `Game`, ballpark path, gen/UI; cardinality | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [10](#10-distinguish-entities-from-identifiers) |
| `bb:ballparkId` | Attribute; ballpark identifier | L49 | `Game`, ballpark path; datatype and identity | ND | [10](#10-distinguish-entities-from-identifiers) |
| `bb:batterId` | Attribute; batter identifier | L50 | `PlateAppearance`, batter path; datatype and identity | ND | [10](#10-distinguish-entities-from-identifiers) |
| `bb:battingSide` | Object property; recorded batting side | L51–52 | `PlateAppearance`, side shape/path; 0008 decides Laterality range, absence policy still open | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [11](#11-resolve-former-laterality-terms-and-side-context) |
| `bb:opposingTeamId` | Attribute; opposing team identifier | L53 | `PlateAppearance`, team path; relationship and identity | ND | [10](#10-distinguish-entities-from-identifiers) |
| `bb:outcome` | Object property; final outcome | L54–55 | `PlateAppearance`, `Outcome`, shape, all count formulas; missing/incomplete policy | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path), [3](#3-specify-grain-completeness-and-record-identity), [6](#6-establish-graph-validation-and-gate-contracts) |
| `bb:pitcherOfRecord` | Attribute; pitcher of record | L56 | `PlateAppearance`, gen/UI; distinguish from matchup pitcher and source attribution | ND | [10](#10-distinguish-entities-from-identifiers), [13](#13-define-event-ordering-links-and-attribution) |
| `bb:events` | Object property; zero or more appearance events | L57–59 | `PlateAppearanceEvent`, event shape, gen/UI; ordering and completeness | ND | [13](#13-define-event-ordering-links-and-attribution) |
| `bb:eventSequence` | Attribute; event order within appearance | L60–61 | `PlateAppearanceEvent`, gen/UI; datatype, uniqueness and ordering policy | ND | [13](#13-define-event-ordering-links-and-attribution) |
| `bb:decisiveEvent` | Object property; ending event when known | L62–64 | event shape, matchup pitcher/hand paths; cardinality and membership in `events` | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [13](#13-define-event-ordering-links-and-attribution) |
| `bb:pitcherId` | Attribute; pitcher identifier | L65 | event variants, matchup pitcher path; identity and missing context | ND | [10](#10-distinguish-entities-from-identifiers), [13](#13-define-event-ordering-links-and-attribution) |
| `bb:pitchingHand` | Object property; recorded pitching hand | L66–67 | event variants, hand shape/path; 0008 decides Laterality range, absence policy still open | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [11](#11-resolve-former-laterality-terms-and-side-context), [13](#13-define-event-ordering-links-and-attribution) |
| `bb:pitchType` | Object property; pitch-type value | L68–69 | event/Pitch, `PitchType`, shape; applicability and taxonomy | ND | [6](#6-establish-graph-validation-and-gate-contracts), [12](#12-scope-pitch-classifications-and-sources) |
| `bb:pitchOutcome` | Object property; pitch outcome | L70–73 | event/Pitch, `PitchOutcome`, shape; applicability and taxonomy | ND | [6](#6-establish-graph-validation-and-gate-contracts), [12](#12-scope-pitch-classifications-and-sources) |

### Dimensions and statistics

Every row requires G4 sourcing, G5 transformation/lineage and G6 decisions
on representation and scope. Gen projects these nodes and UI displays
them; every statistic is linked to `MatchupDimensions` in the source.
Dependencies of formula expressions are expanded in the next section.

| IRI | Kind and current meaning | Source | Dependents and unresolved issue | Disposition | Issue |
|---|---|---|---|---|---|
| `bb:BatterDimension` | Dimension; batter | L143–144 | `MatchupDimensions`, all statistics; path and identity policy | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [10](#10-distinguish-entities-from-identifiers) |
| `bb:BattingSideDimension` | Dimension; decisive batting side when known | L145–147 | `MatchupDimensions`, all statistics; side changes and unknown | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [11](#11-resolve-former-laterality-terms-and-side-context) |
| `bb:OpposingTeamDimension` | Dimension; opposing team | L148–149 | `MatchupDimensions`, all statistics; source relationship | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [10](#10-distinguish-entities-from-identifiers) |
| `bb:BallparkDimension` | Dimension; game ballpark | L150–151 | `MatchupDimensions`, all statistics; game/ballpark identity | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [10](#10-distinguish-entities-from-identifiers) |
| `bb:MatchupPitcherDimension` | Dimension; pitcher at decisive context, not necessarily pitcher of record | L152–154 | `MatchupDimensions`, all statistics; attribution and missing context | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [10](#10-distinguish-entities-from-identifiers), [13](#13-define-event-ordering-links-and-attribution) |
| `bb:PitchingHandDimension` | Dimension; hand at decisive context | L155–157 | `MatchupDimensions`, all statistics; attribution and missing context | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [11](#11-resolve-former-laterality-terms-and-side-context), [13](#13-define-event-ordering-links-and-attribution) |
| `bb:Singles` | Silver statistic; count of listed single outcomes | L166–169 | `Hits`, `TotalBases`, `OBP`, `SLG`, `OPS`; source and grain | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path), [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:Doubles` | Silver statistic; count of listed double outcomes | L170–173 | `Hits`, `TotalBases`, downstream ratios; source and grain | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path), [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:Triples` | Silver statistic; count of listed triple outcomes | L174–177 | `Hits`, `TotalBases`, downstream ratios; source and grain | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path), [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:HomeRuns` | Silver statistic; count of listed home-run outcomes | L178–181 | `Hits`, `TotalBases`, downstream ratios; source and grain | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path), [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:Walks` | Silver statistic; count of walk and intentional-walk outcomes | L182–185 | `OBP`, `OPS`; inclusion and source | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path), [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:HitByPitch` | Silver statistic; count of hit-by-pitch outcomes | L186–189 | `OBP`, `OPS`; source and cases | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path), [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:SacrificeFlies` | Silver statistic; count of sacrifice-fly outcomes | L190–193 | `OBP`, `OPS`; source and cases | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path), [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:SacrificeHits` | Silver statistic; count of sacrifice-hit outcomes | L194–197 | no downstream formula in current model; source and scope | ND | [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context), [14](#14-define-statistics-beyond-the-first-obp-path) |
| `bb:AtBats` | Silver statistic; count of the listed qualifying outcomes | L198–203 | `OBP`, `SLG`, `OPS`; completeness and source | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path), [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:Hits` | Silver statistic; sum of four hit counts | L204–208 | `OBP`, `OPS`; inclusion and source | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:TotalBases` | Silver statistic; weighted sum of hit counts | L209–214 | `SLG`, `OPS`; weights and source | ND | [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context), [14](#14-define-statistics-beyond-the-first-obp-path) |
| `bb:OBP` | Gold statistic; current on-base percentage expression | L216–223 | `OPS`; formula, unknown/undefined behavior and source | ND | [2](#2-select-sources-and-outcome-coverage-for-the-obp-path), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:SLG` | Gold statistic; current slugging expression | L224–228 | `OPS`; formula, unknown/undefined behavior and source | ND | [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context), [14](#14-define-statistics-beyond-the-first-obp-path) |
| `bb:OPS` | Gold statistic; sum of OBP and SLG | L229–232 | UI; meaning of matchup slice and source | ND | [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context), [14](#14-define-statistics-beyond-the-first-obp-path) |

### Local structural vocabulary and policy markers

These are local IRIs, including terms used without an explicit class or
property declaration. Their meanings below describe current usage, not
established formal semantics. G2/G5/G6 apply throughout; G1 applies where
formal OWL semantics are claimed, and G4 where policy affects domain
results. The open standards comparison required by G6 is not supplied by
their presence. All require a decision about representation and contracts.

| IRI | Kind and current meaning | Source | Dependents and unresolved issue | Disposition | Issue |
|---|---|---|---|---|---|
| `bb:ModelNode` | Undeclared type; marks explorer model nodes | L7 | all 21 named model nodes, gen/UI; formal role | ND | [8](#8-separate-explorer-metadata-from-the-domain-ontology) |
| `bb:BronzeNode` | Undeclared type; bronze layer | L7 | `Game`, `PlateAppearance`, `PlateAppearanceEvent`, gen/UI; layer semantics | ND | [8](#8-separate-explorer-metadata-from-the-domain-ontology) |
| `bb:SilverNode` | Undeclared type; silver layer | L166 | eleven silver statistics, gen/UI; layer semantics | ND | [8](#8-separate-explorer-metadata-from-the-domain-ontology) |
| `bb:GoldNode` | Undeclared type; gold layer | L216 | `OBP`, `SLG`, `OPS`, gen/UI; layer semantics | ND | [8](#8-separate-explorer-metadata-from-the-domain-ontology) |
| `bb:Dimension` | Undeclared type; marks dimensions | L143 | six dimension nodes, gen/UI; formal role | ND | [8](#8-separate-explorer-metadata-from-the-domain-ontology) |
| `bb:Count` | Undeclared expression type; count with outcome/unknown policy | L159,169 | nine count formulas, gen/UI; operation and unknown semantics | ND | [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:Sum` | Undeclared expression type; combines terms | L207 | five sum expressions, gen/UI; partial-input behavior | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:Divide` | Undeclared expression type; numerator/denominator | L219 | `OBP`, `SLG`, gen/UI; undefined and partial inputs | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:MatchupDimensions` | Dimension-set resource; six dimensions and missing marker | L161–164 | all fourteen statistics, gen/UI; propagation and scope | ND | [5](#5-decide-first-slice-dimensions-and-attribution) |
| `bb:Unknown` | Policy marker; unknown outcome/dimension | L159,161 | `Count`, `MatchupDimensions`, gen; absence versus record value and propagation | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:Undefined` | Policy marker; undefined zero denominator | L219,227 | `OBP`, `SLG`, gen/UI; result representation and propagation | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:attribute` | Undeclared predicate; attaches attribute metadata to node | L10 | bronze nodes and variants, gen/UI; relationship to domain properties | ND | [8](#8-separate-explorer-metadata-from-the-domain-ontology) |
| `bb:source` | Undeclared predicate; records node source | L17 | `PlateAppearance`, `PlateAppearanceEvent`, gen/UI edges; lineage contract | ND | [7](#7-specify-successor-identity-version-and-lineage), [8](#8-separate-explorer-metadata-from-the-domain-ontology) |
| `bb:valueShape` | Undeclared predicate; associates property and shape | L52 | five enumerated properties, gen/publication; association contract under 0010 | ND | [6](#6-establish-graph-validation-and-gate-contracts), [8](#8-separate-explorer-metadata-from-the-domain-ontology) |
| `bb:dimension` | Undeclared predicate; associates dimension with set | L162 | `MatchupDimensions`, gen/UI; set semantics | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [8](#8-separate-explorer-metadata-from-the-domain-ontology) |
| `bb:dimensionSet` | Undeclared predicate; associates node and dimensions | L168 | fourteen statistics, gen/UI; propagation/absence policy | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [8](#8-separate-explorer-metadata-from-the-domain-ontology) |
| `bb:path` | Undeclared predicate; associates dimension with path | L144 | six dimensions, gen/UI; path interpretation | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [8](#8-separate-explorer-metadata-from-the-domain-ontology) |
| `bb:steps` | Undeclared predicate; ordered path steps | L144 | six path nodes, gen/UI; path contract | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [7](#7-specify-successor-identity-version-and-lineage), [8](#8-separate-explorer-metadata-from-the-domain-ontology) |
| `bb:missingValue` | Undeclared predicate; missing-dimension policy | L161 | `MatchupDimensions`, gen; consumer behavior | ND | [5](#5-decide-first-slice-dimensions-and-attribution) |
| `bb:formula` | Undeclared predicate; associates statistic and expression | L169 | fourteen statistics, gen/UI; expression contract | ND | [4](#4-define-formula-and-unknownundefined-semantics), [8](#8-separate-explorer-metadata-from-the-domain-ontology) |
| `bb:grain` | Undeclared predicate; count grain | L169 | nine count formulas, gen/UI; identity and deduplication semantics | ND | [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:outcomeProperty` | Undeclared predicate; count's outcome property | L159 | `Count`, gen; explicit association contract | ND | [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:unknownOutcome` | Undeclared predicate; unknown-outcome policy | L159 | `Count`, gen; propagation/partial input | ND | [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:outcomes` | Undeclared predicate; ordered listed count outcomes | L169 | nine count formulas, gen/UI; supported-outcome policy | ND | [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:terms` | Undeclared predicate; ordered sum operands | L207 | `Hits`, `TotalBases`, `OBP`, `OPS`, gen/UI; expression semantics | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:ref` | Undeclared predicate; statistic reference operand | L207 | nineteen expression nodes, gen/UI edges; reference/partial input | ND | [4](#4-define-formula-and-unknownundefined-semantics), [7](#7-specify-successor-identity-version-and-lineage) |
| `bb:weight` | Undeclared predicate; reference multiplier | L212 | `TotalBases`, gen/UI; missing/default weight | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:numerator` | Undeclared predicate; divide numerator | L220 | `OBP`, `SLG`, gen/UI; operand semantics | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:denominator` | Undeclared predicate; divide denominator | L222 | `OBP`, `SLG`, gen/UI; zero and partial inputs | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:zeroDenominator` | Undeclared predicate; zero-denominator policy | L219 | `OBP`, `SLG`, gen/UI; result representation | ND | [4](#4-define-formula-and-unknownundefined-semantics) |

### Anonymous formulas and paths

These items have **no IRI**. The stable inventory identifier is the named
owner IRI plus the predicate and ordered expression path shown; it is not
a fabricated RDF IRI or parser blank-node ID. Every path below is an
individual **ND** item: preserving the current formula or traversal,
choosing a standard representation, or changing it needs evidence and a
decision. All formula entries are defined in the source lines of their owner
above, used by that statistic and gen/UI; nested refs additionally feed the
named target's downstream dependency. G2/G4/G5/G6 apply to each.

| Owner IRI and path | Kind and current meaning; dependencies | Disposition | Issue |
|---|---|---|---|
| `bb:Singles / formula` | Count `Single` at `PlateAppearance` grain | ND | [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:Doubles / formula` | Count `Double` at `PlateAppearance` grain | ND | [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:Triples / formula` | Count `Triple` at `PlateAppearance` grain | ND | [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:HomeRuns / formula` | Count `HomeRun` at `PlateAppearance` grain | ND | [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:Walks / formula` | Count `Walk`, `IntentionalWalk` at `PlateAppearance` grain | ND | [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:HitByPitch / formula` | Count `HitByPitchOutcome` at `PlateAppearance` grain | ND | [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:SacrificeFlies / formula` | Count `SacrificeFly` at `PlateAppearance` grain | ND | [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:SacrificeHits / formula` | Count `SacrificeHit` at `PlateAppearance` grain | ND | [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context), [14](#14-define-statistics-beyond-the-first-obp-path) |
| `bb:AtBats / formula` | Count the eleven listed outcomes at `PlateAppearance` grain; see L201–203 | ND | [3](#3-specify-grain-completeness-and-record-identity), [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:Hits / formula` | Sum four reference expressions | ND | [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:Hits / formula / terms[1]` | Reference `Singles`; implicit weight | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:Hits / formula / terms[2]` | Reference `Doubles`; implicit weight | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:Hits / formula / terms[3]` | Reference `Triples`; implicit weight | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:Hits / formula / terms[4]` | Reference `HomeRuns`; implicit weight | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:TotalBases / formula` | Sum four weighted reference expressions | ND | [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context), [14](#14-define-statistics-beyond-the-first-obp-path) |
| `bb:TotalBases / formula / terms[1]` | Reference `Singles`; explicit weight 1 | ND | [4](#4-define-formula-and-unknownundefined-semantics), [14](#14-define-statistics-beyond-the-first-obp-path) |
| `bb:TotalBases / formula / terms[2]` | Reference `Doubles`; explicit weight 2 | ND | [4](#4-define-formula-and-unknownundefined-semantics), [14](#14-define-statistics-beyond-the-first-obp-path) |
| `bb:TotalBases / formula / terms[3]` | Reference `Triples`; explicit weight 3 | ND | [4](#4-define-formula-and-unknownundefined-semantics), [14](#14-define-statistics-beyond-the-first-obp-path) |
| `bb:TotalBases / formula / terms[4]` | Reference `HomeRuns`; explicit weight 4 | ND | [4](#4-define-formula-and-unknownundefined-semantics), [14](#14-define-statistics-beyond-the-first-obp-path) |
| `bb:OBP / formula` | Divide numerator by denominator; zero policy `Undefined` | ND | [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context) |
| `bb:OBP / formula / numerator` | Sum three reference expressions | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:OBP / formula / numerator / terms[1]` | Reference `Hits`; implicit weight | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:OBP / formula / numerator / terms[2]` | Reference `Walks`; implicit weight | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:OBP / formula / numerator / terms[3]` | Reference `HitByPitch`; implicit weight | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:OBP / formula / denominator` | Sum four reference expressions | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:OBP / formula / denominator / terms[1]` | Reference `AtBats`; implicit weight | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:OBP / formula / denominator / terms[2]` | Reference `Walks`; implicit weight | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:OBP / formula / denominator / terms[3]` | Reference `HitByPitch`; implicit weight | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:OBP / formula / denominator / terms[4]` | Reference `SacrificeFlies`; implicit weight | ND | [4](#4-define-formula-and-unknownundefined-semantics) |
| `bb:SLG / formula` | Divide numerator by denominator; zero policy `Undefined` | ND | [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context), [14](#14-define-statistics-beyond-the-first-obp-path) |
| `bb:SLG / formula / numerator` | Reference `TotalBases`; implicit weight | ND | [4](#4-define-formula-and-unknownundefined-semantics), [14](#14-define-statistics-beyond-the-first-obp-path) |
| `bb:SLG / formula / denominator` | Reference `AtBats`; implicit weight | ND | [4](#4-define-formula-and-unknownundefined-semantics), [14](#14-define-statistics-beyond-the-first-obp-path) |
| `bb:OPS / formula` | Sum OBP and SLG references | ND | [4](#4-define-formula-and-unknownundefined-semantics), [9](#9-define-sample-and-time-context), [14](#14-define-statistics-beyond-the-first-obp-path) |
| `bb:OPS / formula / terms[1]` | Reference `OBP`; implicit weight | ND | [4](#4-define-formula-and-unknownundefined-semantics), [14](#14-define-statistics-beyond-the-first-obp-path) |
| `bb:OPS / formula / terms[2]` | Reference `SLG`; implicit weight | ND | [4](#4-define-formula-and-unknownundefined-semantics), [14](#14-define-statistics-beyond-the-first-obp-path) |
| `bb:BatterDimension / path` | Ordered steps `batterId`; used by `MatchupDimensions`, statistics and gen/UI | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [10](#10-distinguish-entities-from-identifiers) |
| `bb:BattingSideDimension / path` | Ordered steps `battingSide`; same consumers | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [11](#11-resolve-former-laterality-terms-and-side-context) |
| `bb:OpposingTeamDimension / path` | Ordered steps `opposingTeamId`; same consumers | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [10](#10-distinguish-entities-from-identifiers) |
| `bb:BallparkDimension / path` | Ordered steps `game`, `ballparkId`; same consumers | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [10](#10-distinguish-entities-from-identifiers) |
| `bb:MatchupPitcherDimension / path` | Ordered steps `decisiveEvent`, `pitcherId`; same consumers | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [10](#10-distinguish-entities-from-identifiers), [13](#13-define-event-ordering-links-and-attribution) |
| `bb:PitchingHandDimension / path` | Ordered steps `decisiveEvent`, `pitchingHand`; same consumers | ND | [5](#5-decide-first-slice-dimensions-and-attribution), [11](#11-resolve-former-laterality-terms-and-side-context), [13](#13-define-event-ordering-links-and-attribution) |


## Decision groups

Counts are ND inventory rows linked to each proposed issue. Groups overlap: a
row linked to multiple issues may need more than one decision or evidence.
These counts preserve the original ND row mappings. **Decided** means the
accepted decisions linked here, not every subquestion or implementation
detail in the original issue text. Unchanged pre-decision descriptions,
including the proposed slices, tooling, risks, and issue options, retain
their earlier wording and do not override the linked records. Outstanding
items are listed below.

| Section 6 issue | ND rows | Element groups involved | Status and records |
|---|---:|---|---|
| [1. Define successor scope and status](#1-define-successor-scope-and-status) | 2 | Game, PlateAppearance | Decided: [0014](../mdr/0014-successor-analytical-scope.md) |
| [2. Select sources and outcome coverage for the OBP path](#2-select-sources-and-outcome-coverage-for-the-obp-path) | 28 | Outcome, outcome individuals, OBP-path counts and hits | Rule editions and coverage decided: [0026](../mdr/0026-rule-editions-and-deferred-data-source.md), [0016](../mdr/0016-first-slice-outcome-coverage.md); data specification and statistical expected values open |
| [3. Specify grain, completeness and record identity](#3-specify-grain-completeness-and-record-identity) | 25 | PlateAppearance, outcome, counts and grain | Decided: [0017](../mdr/0017-appearance-grain-and-identity.md) |
| [4. Define formula and unknown/undefined semantics](#4-define-formula-and-unknownundefined-semantics) | 65 | Formula vocabulary, statistics and expressions | Decided: [0018](../mdr/0018-sparql-statistic-semantics.md) |
| [5. Decide first-slice dimensions and attribution](#5-decide-first-slice-dimensions-and-attribution) | 22 | Dimensions, paths, side and event context | Decided: [0019](../mdr/0019-first-slice-dimensions.md) |
| [6. Establish graph, validation and gate contracts](#6-establish-graph-validation-and-gate-contracts) | 7 | Enumerations, shapes associations and validation | Tooling: [ADR 0000](../adr/0000-successor-validation-tooling.md); layout: [ADR 0001](../adr/0001-successor-core-model-layout.md); published-shapes entry point: [MDR 0027](../mdr/0027-generated-shapes-validation-entry-point.md); controls: [ADR 0002](../adr/0002-test-only-gate-controls.md); command and CI: [ADR 0003](../adr/0003-single-core-model-check-command.md) |
| [7. Specify successor identity, version and lineage](#7-specify-successor-identity-version-and-lineage) | 7 | Core identity, paths and lineage vocabulary | Decided: [0021](../mdr/0021-version-and-lineage-granularity.md) |
| [8. Separate explorer metadata from the domain ontology](#8-separate-explorer-metadata-from-the-domain-ontology) | 13 | Explorer nodes, layers, attributes, sources and structural metadata | Decided: [0022](../mdr/0022-explorer-metadata-and-applicability.md) |
| [9. Define sample and time context](#9-define-sample-and-time-context) | 30 | Game, PlateAppearance, statistics and formula roots | Decided: [0023](../mdr/0023-sample-and-time-context.md) |
| [10. Distinguish entities from identifiers](#10-distinguish-entities-from-identifiers) | 15 | Game, identifiers and entity-related dimensions/paths | Decided: [0024](../mdr/0024-first-slice-entities-and-identifiers.md) |
| [11. Resolve former laterality terms and side context](#11-resolve-former-laterality-terms-and-side-context) | 8 | Former side classes, side properties and dimensions | Decided: [0025](../mdr/0025-former-laterality-terms.md) |
| [12. Scope pitch classifications and sources](#12-scope-pitch-classifications-and-sources) | 24 | Pitch-type and pitch-outcome classes, properties and values | Deferred; no MDR |
| [13. Define event ordering, links and attribution](#13-define-event-ordering-links-and-attribution) | 10 | Event properties, pitcher context and event paths | Deferred; no MDR |
| [14. Define statistics beyond the first OBP path](#14-define-statistics-beyond-the-first-obp-path) | 16 | SacrificeHits, TotalBases, SLG, OPS and expressions | Deferred; no MDR |

### ND rows with outstanding questions or evidence

Of the 148 original ND rows, 146 still have outstanding questions or
evidence. The former class-term treatment for `bb:BattingSide` and
`bb:PitchingHand` is resolved by [0025](../mdr/0025-former-laterality-terms.md);
the historical ND labels above are not reclassified here. The following
groups retain the original issue mappings, overlap, and include deferred work.
For paths, `terms[1–4]` denotes each of the four separately inventoried rows,
and similarly for other index ranges.

1. **Scope/status:** `bb:Game`, `bb:PlateAppearance`.
2. **Sources/outcomes:** `bb:Outcome`, `bb:Single`, `bb:Double`, `bb:Triple`,
   `bb:HomeRun`, `bb:Walk`, `bb:IntentionalWalk`, `bb:HitByPitchOutcome`,
   `bb:SacrificeFly`, `bb:SacrificeHit`, `bb:Strikeout`, `bb:GroundOut`,
   `bb:FlyOut`, `bb:LineOut`, `bb:PopOut`, `bb:FieldersChoice`,
   `bb:ReachedOnError`, `bb:outcome`, `bb:Singles`, `bb:Doubles`,
   `bb:Triples`, `bb:HomeRuns`, `bb:Walks`, `bb:HitByPitch`,
   `bb:SacrificeFlies`, `bb:AtBats`, `bb:Hits`, `bb:OBP`.
3. **Grain/completeness:** `bb:PlateAppearance`, `bb:outcome`, `bb:Singles`,
   `bb:Doubles`, `bb:Triples`, `bb:HomeRuns`, `bb:Walks`, `bb:HitByPitch`,
   `bb:SacrificeFlies`, `bb:SacrificeHits`, `bb:AtBats`, `bb:Count`,
   `bb:grain`, `bb:outcomeProperty`, `bb:unknownOutcome`, `bb:outcomes`,
   `bb:Singles / formula`, `bb:Doubles / formula`, `bb:Triples / formula`,
   `bb:HomeRuns / formula`, `bb:Walks / formula`, `bb:HitByPitch / formula`,
   `bb:SacrificeFlies / formula`, `bb:SacrificeHits / formula`,
   `bb:AtBats / formula`.
4. **Formulas/unknowns:** `bb:Singles`, `bb:Doubles`, `bb:Triples`,
   `bb:HomeRuns`, `bb:Walks`, `bb:HitByPitch`, `bb:SacrificeFlies`,
   `bb:SacrificeHits`, `bb:AtBats`, `bb:Hits`, `bb:TotalBases`, `bb:OBP`,
   `bb:SLG`, `bb:OPS`, `bb:Count`, `bb:Sum`, `bb:Divide`, `bb:Unknown`,
   `bb:Undefined`, `bb:formula`, `bb:grain`, `bb:outcomeProperty`,
   `bb:unknownOutcome`, `bb:outcomes`, `bb:terms`, `bb:ref`, `bb:weight`,
   `bb:numerator`, `bb:denominator`, `bb:zeroDenominator`;
   `bb:Singles / formula`, `bb:Doubles / formula`, `bb:Triples / formula`,
   `bb:HomeRuns / formula`, `bb:Walks / formula`, `bb:HitByPitch / formula`,
   `bb:SacrificeFlies / formula`, `bb:SacrificeHits / formula`,
   `bb:AtBats / formula`, `bb:Hits / formula`,
   `bb:Hits / formula / terms[1–4]`, `bb:TotalBases / formula`,
   `bb:TotalBases / formula / terms[1–4]`, `bb:OBP / formula`,
   `bb:OBP / formula / numerator`, `bb:OBP / formula / numerator / terms[1–3]`,
   `bb:OBP / formula / denominator`,
   `bb:OBP / formula / denominator / terms[1–4]`, `bb:SLG / formula`,
   `bb:SLG / formula / numerator`, `bb:SLG / formula / denominator`,
   `bb:OPS / formula`, `bb:OPS / formula / terms[1–2]`.
5. **Dimensions/attribution:** `bb:game`, `bb:battingSide`, `bb:decisiveEvent`,
   `bb:pitchingHand`, `bb:BatterDimension`, `bb:BattingSideDimension`,
   `bb:OpposingTeamDimension`, `bb:BallparkDimension`,
   `bb:MatchupPitcherDimension`, `bb:PitchingHandDimension`,
   `bb:MatchupDimensions`, `bb:dimension`, `bb:dimensionSet`, `bb:path`,
   `bb:steps`, `bb:missingValue`, `bb:BatterDimension / path`,
   `bb:BattingSideDimension / path`, `bb:OpposingTeamDimension / path`,
   `bb:BallparkDimension / path`, `bb:MatchupPitcherDimension / path`,
   `bb:PitchingHandDimension / path`.
6. **Validation/gates:** `bb:Outcome`, `bb:PitchOutcome`, `bb:PitchType`,
   `bb:outcome`, `bb:pitchType`, `bb:pitchOutcome`, `bb:valueShape`.
7. **Identity/version/lineage:** `bb:Game`, `bb:PlateAppearance`,
   `bb:source`, `bb:steps`, `bb:ref`.
8. **Explorer/applicability:** `bb:ModelNode`, `bb:BronzeNode`,
   `bb:SilverNode`, `bb:GoldNode`, `bb:Dimension`, `bb:attribute`,
   `bb:source`, `bb:valueShape`, `bb:dimension`, `bb:dimensionSet`, `bb:path`,
   `bb:steps`, `bb:formula`.
9. **Sample/time:** `bb:Game`, `bb:PlateAppearance`, `bb:Singles`,
   `bb:Doubles`, `bb:Triples`, `bb:HomeRuns`, `bb:Walks`, `bb:HitByPitch`,
   `bb:SacrificeFlies`, `bb:SacrificeHits`, `bb:AtBats`, `bb:Hits`,
   `bb:TotalBases`, `bb:OBP`, `bb:SLG`, `bb:OPS`, `bb:Singles / formula`,
   `bb:Doubles / formula`, `bb:Triples / formula`, `bb:HomeRuns / formula`,
   `bb:Walks / formula`, `bb:HitByPitch / formula`,
   `bb:SacrificeFlies / formula`, `bb:SacrificeHits / formula`,
   `bb:AtBats / formula`, `bb:Hits / formula`, `bb:TotalBases / formula`,
   `bb:OBP / formula`, `bb:SLG / formula`, `bb:OPS / formula`.
10. **Entities/identifiers:** `bb:Game`, `bb:game`, `bb:ballparkId`,
    `bb:batterId`, `bb:opposingTeamId`, `bb:pitcherOfRecord`, `bb:pitcherId`,
    `bb:BatterDimension`, `bb:OpposingTeamDimension`, `bb:BallparkDimension`,
    `bb:MatchupPitcherDimension`, `bb:BatterDimension / path`,
    `bb:OpposingTeamDimension / path`, `bb:BallparkDimension / path`,
    `bb:MatchupPitcherDimension / path`.
11. **Side context:** `bb:battingSide`, `bb:pitchingHand`,
    `bb:BattingSideDimension`, `bb:PitchingHandDimension`,
    `bb:BattingSideDimension / path`, `bb:PitchingHandDimension / path`.
12. **Pitch classifications:** `bb:PitchOutcome`, `bb:PitchType`,
    `bb:IntentionalBall`, `bb:Ball`, `bb:CalledStrike`, `bb:SwingingStrike`,
    `bb:InPlay`, `bb:Foul`, `bb:Changeup`, `bb:Curveball`, `bb:Cutter`,
    `bb:Eephus`, `bb:Forkball`, `bb:FourSeamFastball`, `bb:Knuckleball`,
    `bb:KnuckleCurve`, `bb:Screwball`, `bb:Sinker`, `bb:Slider`, `bb:Slurve`,
    `bb:Splitter`, `bb:Sweeper`, `bb:pitchType`, `bb:pitchOutcome`.
13. **Event ordering/attribution:** `bb:pitcherOfRecord`, `bb:events`,
    `bb:eventSequence`, `bb:decisiveEvent`, `bb:pitcherId`, `bb:pitchingHand`,
    `bb:MatchupPitcherDimension`, `bb:PitchingHandDimension`,
    `bb:MatchupPitcherDimension / path`, `bb:PitchingHandDimension / path`.
14. **Later statistics:** `bb:SacrificeHits`, `bb:TotalBases`, `bb:SLG`,
    `bb:OPS`, `bb:SacrificeHits / formula`, `bb:TotalBases / formula`,
    `bb:TotalBases / formula / terms[1–4]`, `bb:SLG / formula`,
    `bb:SLG / formula / numerator`, `bb:SLG / formula / denominator`,
    `bb:OPS / formula`, `bb:OPS / formula / terms[1–2]`.

## 2. Hidden or implementation-specific rules

These are observable behaviors, not automatically new model facts. “No MDR”
means no Decided MDR reviewed records that specific behavior; it does not
assert that every behavior is undocumented. The core-model README and specs
document some expectations, but not all semantics or edge cases.

| Location | Behavior and effect | Decided MDR coverage |
|---|---|---|
| [`generate.py` L25–46](../../prototype5/scripts/generate.py#L25-L46) | Exactly-one retrieval, nonempty lists, and local Prototype5 namespace required for projected identifiers. | 0005/0013 decide the successor's namespace; these helper restrictions are not independently decided. |
| [`generate.py` L50–80](../../prototype5/scripts/generate.py#L50-L80) | Missing ref weight becomes 1; weights are converted to positive integers; count grain is restricted to `PlateAppearance`; checks `Unknown`, the explicit outcome property and listed range membership. | No MDR for formula vocabulary, default weight, integer conversion or grain restriction. Unknown marker and outcome association are in the model, not full propagation semantics. |
| [`generate.py` L81–100](../../prototype5/scripts/generate.py#L81-L100) | Projects recursive sum/divide and accepts only `Undefined` zero policy; collects formula references for edges. It does not evaluate statistics. | No MDR for operation or propagation semantics. |
| [`generate.py` L103–121](../../prototype5/scripts/generate.py#L103-L121) | Missing dimension set projects `[]`; rejects multiple sets, missing `Unknown` marker or paths; absent comments become empty text. | No MDR for cardinality, absent-set meaning or propagation. |
| [`generate.py` L124–146](../../prototype5/scripts/generate.py#L124-L146) | At most one value shape; requires matching target/path, nonempty OWL enumeration, distinct RDF list entries, and rejects authored `sh:in`. Missing comments display as empty text. | 0004/0009/0010 cover authority and separate derived shapes, not all helper constraints. |
| [`generate.py` L149–170](../../prototype5/scripts/generate.py#L149-L170) | Requires exactly one nonempty name/description and at most one formula; projects attribute/dimension collections. | No MDR for this metadata contract. |
| [`generate.py` L173–201](../../prototype5/scripts/generate.py#L173-L201) | Requires one shared `owl:disjointUnionOf`/`sh:xone` head, at least two unique declared class/model-node variants, and one matching target shape; rejects legacy `bb:variant`. | 0007/0011 cover exclusive variants, but 0009/0011 require a different separate-node representation in the successor. |
| [`generate.py` L204–257](../../prototype5/scripts/generate.py#L204-L257) | Requires all three layers, one layer per nonvariant, and one parent/inherited layer per variant. Hardcodes `PlateAppearance`, `Outcome` and `outcome` for supported-outcome projection; emits source, reference and count-grain edges. | No MDR for layers, supported-outcome projection or edge completeness. 0010 requires explicit enumeration association. |
| [`generate.py` L261–301](../../prototype5/scripts/generate.py#L261-L301) | RDF/XML accepts predicates only in selected namespaces; publication copies the source into a mixed graph, adds `sh:in` using OWL list heads and adds `sh:class` on variant class IRIs plus variant targets. | 0004/0009/0010/0011 decide different graph/shape boundaries. Allowed predicate namespaces are not separately decided. |
| [`graph.mjs` L1–46](../../prototype5/ui/graph.mjs#L1-L46) | Displays every count as “Plate Appearance”, formats weighted sums and division, requires the `undefined` zero policy, and validates a restricted graph schema. It displays formulas; it is not a live calculator. | No MDR for these presentation assumptions. |
| [`graph.mjs` L49–82](../../prototype5/ui/graph.mjs#L49-L82) | Downstream traversal excludes `context` edges; upstream includes them. | No MDR for displayed-lineage scope or completeness. |
| [`app.mjs` L39–50, L62–98](../../prototype5/ui/app.mjs#L39-L98) | Layout assumes specific bronze IDs/layers and OPS; displays “Plate Appearance” as every dimension-path origin and states the zero-denominator policy. | No MDR for hardcoded layout or path origin; zero policy is asserted for the two current divide expressions. |
| [`test_examples.py` L12–27](../../prototype5/tests/test_examples.py#L12-L27) | A **test helper**, not the generator/UI, evaluates counts once per appearance key, treats an unsupported outcome as unknown, propagates unknown through sums and division, and treats a zero denominator as undefined. | No MDR establishes this helper as the production evaluation contract. Missing outcome versus unsupported input and partial data need explicit cases. |

## 3. External rules and data specifications

**NEEDS SOURCE** applies to every domain row below. No repository citation
reviewed identifies and verifies an authoritative baseball rule or data
specification and its applicable edition for these meanings. W3C links in
the standards/specifications support representation syntax, not baseball
rules. Candidate sources below are leads, not verified evidence; do not
infer rule text, numbers, expected values, or that a candidate covers a
particular case. Each future claim needs a source, edition, applicability,
and independently reviewed fixture.

| Affected elements | External dependency to verify | Status / candidate source |
|---|---|---|
| `Game`, `PlateAppearance`, `events`, `decisiveEvent`, `eventSequence` | Event boundaries, ordering, incomplete appearances and links | NEEDS SOURCE; applicable official baseball rules and a dated event-data specification |
| `Pitch`, `AutomaticBall`, `AutomaticStrike`, `IntentionalWalkSignal` | Variant definitions, applicable seasons and pitchless endings | NEEDS SOURCE; applicable official rules and event-data documentation |
| `Outcome`, `outcome`, all sixteen outcome individuals listed in section 1 | Scoring meanings, coverage, distinctions, exclusions, evolution and mappings | NEEDS SOURCE; applicable official scoring rules and source-data dictionary |
| `Singles`, `Doubles`, `Triples`, `HomeRuns`, `Walks`, `HitByPitch`, `SacrificeFlies`, `SacrificeHits`, `AtBats`, `Hits` and their formulas | Statistical definitions, inclusion/exclusion, counting grain and official versus analytical use | NEEDS SOURCE; applicable official scoring/statistics definitions and independently sourced scorecards |
| `TotalBases`, `OBP`, `SLG`, `OPS` and their formulas | Operand selection, weights, ratio policy and relevant analytical attribution | NEEDS SOURCE; authoritative statistical definitions and independent published statistics |
| `pitcherOfRecord`, `pitcherId`, `MatchupPitcherDimension`, `PitchingHandDimension`, `decisiveEvent` and paths | Official attribution versus matchup context, substitutions and unavailable data | NEEDS SOURCE; scoring rules plus a versioned event-data specification |
| `battingSide`, `pitchingHand`, `BattingSide`, `PitchingHand`, `Left`, `Right`, their shapes and side dimensions | Recorded side, switch-batting distinction, context and unknown handling | NEEDS SOURCE for data semantics; 0008 decides the shared model concept, not a source-data mapping |
| `PitchOutcome`, `pitchOutcome`, its six individuals and shape | Dataset outcome categories, coverage and mappings | NEEDS SOURCE; versioned pitch/event-data dictionary |
| `PitchType`, `pitchType`, its fourteen individuals and shape | Classification taxonomy, category changes and mappings | NEEDS SOURCE; versioned pitch-tracking/data dictionary |
| `ballparkId`, `batterId`, `opposingTeamId`, `game`, `BatterDimension`, `OpposingTeamDimension`, `BallparkDimension`, `MatchupDimensions` and their paths | Identifier authority, historical identity, joins and dimension attribution | NEEDS SOURCE; versioned source-data schemas and identifier documentation |
| `Unknown`, `Undefined`, `Count`, all formulas and dimension paths | Source representation of missing, unsupported and undefined inputs versus analytical policy | NEEDS SOURCE for source-data conventions; analytical behavior also needs a model decision |

## 4. Proposed vertical slices

These are review boundaries, not decisions to adopt the current semantics.
Each includes source evidence, model assertions, an appropriate executable
validation/consumer path, positive and negative controls, and traceability
once the relevant decisions are made. A slice cannot claim conformance
solely because its listed checks pass; all applicable draft gates remain.

**D37 — model-first sequencing:** Build the successor model first: classes,
properties, individuals, shapes, and explorer metadata. Building datasets and
evaluating statistics, including the SPARQL evaluation decided in
[0018](../mdr/0018-sparql-statistic-semantics.md), are deferred; those
decisions stand but are not implemented until the model slices on which they
depend are complete. Small hand-written fixtures testing model shapes and
structure are part of building the model, not datasets. Keep the model
source-neutral: it contains no codes, identifier formats, or field names
specific to a data specification. Connect each data specification by a
separate mapping, decided when that specification is chosen.

**D38 — data source:** The dataset data specification is not chosen.
[0026](../mdr/0026-rule-editions-and-deferred-data-source.md) supersedes
0015's data-source choice, retains the applicable Official Baseball Rules
edition requirement, and defers statistical expected-value decisions to the
statistics slice. The Model Standard's source and competency-question
requirements remain unchanged.

No slice has started. Before implementing dataset ingestion, source mappings,
or statistic evaluation, the inventory must record that their slice has
started and the model slices they depend on must be complete.

1. **Games, players, seasons, appearances, and outcomes model.** Model the
   classes, properties, individuals, shapes, and explorer metadata for
   games, players, seasons, plate appearances, and outcomes. Apply the
   accepted outcome coverage in [0016](../mdr/0016-first-slice-outcome-coverage.md)
   and game and player decisions in
   [0023](../mdr/0023-sample-and-time-context.md) and
   [0024](../mdr/0024-first-slice-entities-and-identifiers.md), without
   introducing a data-specification-specific representation. The first
   slice's 2024 regular-season scope remains as decided in
   [0014](../mdr/0014-successor-analytical-scope.md). Use small
   hand-written fixtures for model shapes and structure. Dependencies: no
   earlier successor slice; applicable rule sources, namespace/version,
   graph, and validation decisions remain necessary. Counts, `Hits`, `OBP`,
   their formulas, dataset construction, and statistical evaluation are
   not part of this slice.
2. **Appearance event alternatives.** Parent, four variants, `events`,
   `decisiveEvent`, `eventSequence`, separate shapes and targeted cases.
   Depends on slice 1's appearance identity and graph contract; apply
   0007/0009/0011. Decide event completeness, ordering, links, source
   editions and context.
3. **Matchup and laterality.** Both side properties, 0008's Laterality,
   `Left`/`Right`, pitcher identifiers and the six dimensions/paths
   selected for this slice. Depends on slices 1–2 where paths traverse
   events. Decide former class-term handling, attribution, identity,
   missing values, propagation and sources.
4. **Pitch detail.** `pitchType`, `pitchOutcome`, their classes, values and
   shapes. Depends on slice 2's Pitch; decide taxonomy, applicable variants,
   source editions and evolution policy. Data-specification mappings are
   deferred under D37.
5. **Cross-cutting model publication and lineage.** Complete model
   publication and bidirectional model-claim traces through inputs and
   consumers, with field-and-claim granularity and controls; independent OWL
   inference and profile fixtures; and applicable conformance-status work.
   Builds on the preceding model slices; each still needs its own minimum
   trace and applicable controls. Statistical lineage is addressed in the
   statistics slices.
6. **Statistics definitions and evaluation: OBP path.** After the model
   slices on which this work depends are complete, address `Singles`,
   `Doubles`, `Triples`, `HomeRuns`, `Walks`, `HitByPitch`,
   `SacrificeFlies`, `AtBats`, `Hits`, `OBP`, their formulas, and the
   accepted evaluation semantics. The data specification remains unchosen;
   when it is chosen, decide its separate mapping. Decide statistical
   expected values in this slice. Dataset construction and evaluation
   require the slice to have started and their model dependencies to be
   complete; source-backed evidence and all applicable draft gates remain
   necessary.
7. **Other statistics.** `SacrificeHits`, `TotalBases`, `SLG`, `OPS` and
   their expressions. Depends on slice 6's counts and slice 3 only if a
   chosen dimension uses it. Decide sourced operands, weights, undefined
   behavior and official versus analytical views.

## 5. First-slice competency questions

Structure questions can be used in slice 1 against the model; small
hand-written shape and structure fixtures are permitted. Recorded-appearance
retrieval needs a dataset and is deferred; statistical evaluation is also
deferred. Future samples are selected by batter and the 2024 regular season
under [0019](../mdr/0019-first-slice-dimensions.md) and
[0023](../mdr/0023-sample-and-time-context.md).

G4 still requires a query, fixture and expected result verified against a
cited external source for each documented competency question. Appropriate
external evidence for the structural questions remains to be identified;
hand-written fixtures alone do not establish G4 conformance. Statistical
expected values are decided in the statistics slice. No source-specific
data specification or expected values are selected here.

| Question | Stage | External evidence to identify |
|---|---|---|
| Which model classes and relationships represent games, players, seasons, plate appearances and outcomes? | Model structure; slice 1 | Applicable rule edition for domain meaning; evidence for the structural result remains open |
| Which class-targeted shapes list the applicable properties of those classes? | Model structure; slice 1 | Evidence for the structural result remains open |
| Which outcome individuals are included in the model? | Model structure; slice 1 | Applicable rule edition; evidence for the structural result remains open |
| How are incomplete appearances and unknown outcomes represented in the model and its shapes? | Model structure; slice 1 | Applicable rule edition and evidence for the structural result remain open |
| Which recorded appearances and final outcomes belong to the batter's season sample? | Dataset retrieval; deferred | Source and expected result remain to be decided |
| Which appearances in the sample contribute to each of the four hit-type counts? | Statistic evaluation; deferred | Applicable rule edition and expected result remain to be identified |
| Which recorded walks in the sample are included in the walks count, including intentional walks? | Statistic evaluation; deferred | Applicable rule edition and expected result remain to be identified |
| Which sample appearances contribute to at-bats, including non-hit outcomes? | Statistic evaluation; deferred | Applicable rule edition and expected result remain to be identified |
| Which recorded hit-by-pitch and sacrifice-fly cases in the sample contribute to their counts? | Statistic evaluation; deferred | Applicable rule edition and expected result remain to be identified |
| How are the sample's selected hit counts combined into hits? | Statistic evaluation; deferred | Applicable rule edition and expected result remain to be identified |
| Can the sample's OBP be derived from its component counts? | Statistic evaluation; deferred | Applicable rule edition and expected result remain to be identified |
| How do unknown outcomes in the sample affect dependent statistics? | Statistic evaluation; deferred | External evidence and expected result remain to be identified |
| What result is reported when the sample's OBP denominator is zero? | Statistic evaluation; deferred | External evidence and expected result remain to be identified |

## 6. Proposed `model-question` issues before slice 1

These are draft issue text only; no issues have been created. For issues
1–11, the status lines identify accepted decisions; the original questions
and options retain their earlier wording and may include points now decided.
Other subquestions and evidence remain open. Issues 12–14 are deferred and
must not be decided before their slices. Record any new model-impacting choice
in an MDR after user confirmation.

### 1. Define successor scope and status

**Status: Decided** for the accepted scope: [0014](../mdr/0014-successor-analytical-scope.md). Other status and consumer questions remain open.

**Question:** What domain, consumers and production/research status does
root `core-model/` cover? Prototype5's frozen reference status is decided by
[0013](../mdr/0013-freeze-prototype5-and-successor.md).

**Options and trade-offs:** Choose a narrowly scoped or broader successor
domain: narrow scope is easier to source, broader scope needs more evidence.
Choose research or production status to match its intended consumers and
evidence; production use can require broader operational commitments.
**Affected:** every listed element, generated representation and consumer.
**Requirements:** G4 scope/source, G5 lineage, G7 applicability, G8 identity.

### 2. Select sources and outcome coverage for the OBP path

**Status:** Rule editions and outcome coverage are decided by [0026](../mdr/0026-rule-editions-and-deferred-data-source.md) and [0016](../mdr/0016-first-slice-outcome-coverage.md). The dataset data specification is not chosen; statistical expected values are decided with the statistics slice. Outcome treatments and evidence remain open.

**Question:** Which authoritative editions, source datasets and supported
appearance outcomes define the first slice, including incomplete and
unsupported cases?

**Options and trade-offs:** Adopt a specifically versioned official scope
(strong comparability, may exclude other competitions); or define a
separately labeled analytical/source-specific scope with explicit mappings
(more adaptable, not automatically official). Retain only source-supported
outcomes or extend coverage with individually sourced cases; incomplete
coverage must be visible in either case. **Affected:** `PlateAppearance`,
`Outcome`, `outcome`, all outcome individuals, counts, `Hits`, `OBP`.
**Requirements:** G1 taxonomy policy; G2 unknown/absence; G3 validation;
G4 sources, inclusion/exclusion and competency fixtures.

### 3. Specify grain, completeness and record identity

**Status: Decided** for grain and identity: [0017](../mdr/0017-appearance-grain-and-identity.md). Completeness and conflict handling remain open.

**Question:** What identifies one counted appearance, which records are
complete, and how are repeated or conflicting source rows handled?

**Options and trade-offs:** Count distinct stable appearance identifiers
(avoids duplicate joined rows, needs an identifier authority); or count
source records under a documented uniqueness contract (simpler ingestion,
requires verified source guarantees). Define required fields separately
from optional or unknown fields. **Affected:** `PlateAppearance`, `outcome`,
all count expressions and derived values. **Requirements:** G2 ownership,
conflicts and absence; G3 validation; G4 grain and incomplete cases; G5
lineage.

### 4. Define formula and unknown/undefined semantics

**Status: Decided** for evaluation semantics: [0018](../mdr/0018-sparql-statistic-semantics.md). Specific queries and result representations remain open.

**Question:** How should counts, refs, default weights, sums and division
behave for missing, unsupported, partial and zero-denominator inputs, and
how is this represented?

**Options and trade-offs:** Use applicable SPARQL or SHACL-AF expressions
(standard tooling, expression and consumer constraints need evaluation);
or propose a custom vocabulary only with the G6 comparison and exception
evidence (potentially tailored, adds implementation and maintenance).
Explicitly decide unknown propagation and default weights rather than
assuming either current behavior or zero. **Affected:** eight count
formulas, `Hits`, `OBP`, their nested expressions, `Unknown`, `Undefined`
and relevant local predicates. **Requirements:** G2 absence; G4 official
versus analytical; G5 expression semantics and partial inputs; G6 standards
comparison.

### 5. Decide first-slice dimensions and attribution

**Status: Decided** for first-slice dimensions: [0019](../mdr/0019-first-slice-dimensions.md). Other dimensions and event attribution are deferred.

**Question:** Which, if any, of the existing matchup dimensions are required
for the first result, and how are paths and unavailable context handled?

**Options and trade-offs:** Start with an explicitly unpartitioned result
(smaller slice, no matchup claims); include selected sourced dimensions
(supports chosen breakdowns, introduces identifiers and possibly event
dependencies); or include all six only with their evidence and policies
(broader coverage, larger review). Do not interpret omission as a decision
to remove them from the eventual model. **Affected:** `MatchupDimensions`,
six dimensions/paths, `game`, side and event context, all statistics.
**Requirements:** G2 path/unknown policy; G4 dimensions and attribution;
G5 lineage/propagation; G6 representation evidence.

### 6. Establish graph, validation and gate contracts

**Status:** Tool selection is [ADR 0000](../adr/0000-successor-validation-tooling.md). The successor layout, published-shapes entry point, test-only controls, and check/CI command are recorded in [ADR 0001](../adr/0001-successor-core-model-layout.md), [MDR 0027](../mdr/0027-generated-shapes-validation-entry-point.md), [ADR 0002](../adr/0002-test-only-gate-controls.md), and [ADR 0003](../adr/0003-single-core-model-check-command.md). The implemented scope and its limits are in the [core-model README](../../core-model/README.md); domain validation and broader graph contracts remain open.

**Question:** Which exact source and publication files, tools, inference,
targets, equality and absence expectations make the accepted OWL 2 DL and
separate-shapes design executable for the successor?

**Options and trade-offs:** Check source and publication with independent
profile and SHACL tools plus explicit fixtures (stronger cross-check,
additional tooling); or choose another independently verifiable toolchain
with the same controls. Both must apply 0004/0009/0010 and the G1/G3/G9
requirements; neither assumes the current mixed graph is sufficient.
**Affected:** ontology, shapes, `Outcome`, `outcome`,
`PlateAppearanceOutcomeValues`, publication and tests. **Requirements:**
G1, G3, G6 and G9.

### 7. Specify successor identity, version and lineage

**Status: Decided** for version and lineage granularity: [0021](../mdr/0021-version-and-lineage-granularity.md). Publication and mapping details remain open.

**Question:** What is the successor's version identifier and publication
boundary, and what trace granularity and compatibility/mapping policy
connect it to Prototype5?

**Options and trade-offs:** Trace to model expression paths and each
published assertion (more precise, more metadata); or a coarser documented
boundary if it retains every required contribution and identity (simpler,
less detailed). Select the successor version without changing the
decided version-IRI pattern. **Affected:** all included terms, expressions,
publication, gen/UI and consumers. **Requirements:** G2 ownership and
identity, G5 trace granularity, G6 decision evidence, G8 versioning.

### 8. Separate explorer metadata from the domain ontology

**Status: Decided** for metadata separation and applicability: [0022](../mdr/0022-explorer-metadata-and-applicability.md). Representation details remain open.

**Question:** Which construct owns property applicability, and how do
`bb:attribute`, `rdfs:domain`, and SHACL property shapes relate to it? Which
explorer metadata belongs outside the domain ontology?

**Options and trade-offs:** Retain explorer metadata with a documented
relationship to an explicit domain/validation authority (compatible with the
current explorer, requires traceable alignment); express applicability through
OWL and SHACL where appropriate (standard constructs, their differing semantics
need explicit contracts); or use another explicit construct with documented
standards comparison (potentially tailored, requires additional evidence).
The choice and any derivations remain open. **Affected:** `ModelNode`,
`BronzeNode`, `SilverNode`, `GoldNode`, `Dimension`, `attribute`, `source`,
and related structural vocabulary. **Requirements:** G2 single owner and G5
separation of representation from domain facts.

### 9. Define sample and time context

**Status: Decided** for the sample and game context: [0023](../mdr/0023-sample-and-time-context.md). Source mappings remain open.

**Question:** How is a sample of appearances defined by season, date, game,
team, or other relevant context?

**Options and trade-offs:** Use an explicitly bounded sample with recorded
filters and time context (reproducible, requires source context); or support
several documented sample definitions (more flexible, needs unambiguous
comparison and lineage). **Affected:** `Game`, `PlateAppearance`, outcome
counts, statistics and competency questions. **Requirements:** G2 identity
and references; G4 scope, grain and fixtures; G5 lineage.

### 10. Distinguish entities from identifiers

**Status: Decided** for slice 1 entities: [0024](../mdr/0024-first-slice-entities-and-identifiers.md). Identifier mappings remain open; teams and ballparks are deferred.

**Question:** Are players, teams, games and ballparks modeled as entities or
represented by identifier literals, and how are identifiers mapped to an
external authority?

**Options and trade-offs:** Model entities with links to external identifiers
(explicit relationships, requires identity and mapping policy); retain
identifier literals with documented authority and joins (simpler, fewer
explicit entity relationships); or combine them with a defined mapping
(supports both, requires consistency checks). **Affected:** `Game`,
`game`, `batterId`, `pitcherId`, `pitcherOfRecord`, `opposingTeamId`,
`ballparkId`, and related dimensions and paths. **Requirements:** G2 identity
and ownership; G4 source and relationships; G5 traceability.

### 11. Resolve former laterality terms and side context

**Status: Decided** for the former terms: [0025](../mdr/0025-former-laterality-terms.md). Side context remains open.

**Question:** How should the former `BattingSide` and `PitchingHand` class
terms be handled in the successor, and how are unavailable or changing sides
represented around the Laterality decision?

**Options and trade-offs:** Introduce only the decided Laterality concept
(avoids retaining former classes, requires migration/mapping evidence); or
retain distinct former terms with explicitly justified relationships (can
support mappings, requires avoiding conflicting authorities). Unknown remains
subject to the unknown policy, not a third member under 0008. **Affected:**
`BattingSide`, `PitchingHand`, `battingSide`, `pitchingHand` and side
dimensions. **Requirements:** G1 equality and enumeration policy; G2
identity/unknown; G4 attribution; G8 identity/versioning.

### 12. Scope pitch classifications and sources

**Status: Deferred** until its slice; no MDR.

**Question:** Which pitch-type and pitch-outcome categories, external
definitions, mappings and evolution policies belong in the successor?

**Options and trade-offs:** Adopt a versioned source taxonomy with explicit
mappings (traceable, coupled to that source); or define a separately
documented cross-source taxonomy (broader coverage, requires mapping and
evolution evidence). **Affected:** `PitchType`, `PitchOutcome`,
`pitchType`, `pitchOutcome`, and their individuals and shapes.
**Requirements:** G1 taxonomy and validation; G2 identity; G4 sources and
scope; G6 decisions.

### 13. Define event ordering, links and attribution

**Status: Deferred** until its slice; no MDR.

**Question:** What are the event ordering, completeness, decisive-event
membership and pitcher-attribution rules for the successor?

**Options and trade-offs:** Require explicitly sourced sequence and
decisive-event links (supports validation and lineage, may exclude incomplete
records); or permit incomplete links with an explicit unknown policy
(preserves partial inputs, consumers must handle uncertainty). Apply the
already-decided event variants and separate shapes in either case.
**Affected:** `events`, `eventSequence`, `decisiveEvent`, `pitcherId`,
`pitcherOfRecord`, `pitchingHand` and event-dependent paths.
**Requirements:** G2 absence and references; G3 validation; G4 ordering and
attribution; G5 lineage.

### 14. Define statistics beyond the first OBP path

**Status: Deferred** until its slice; no MDR.

**Question:** Which sourced definitions, operands and policies should apply to
`SacrificeHits`, `TotalBases`, `SLG` and `OPS` in the successor?

**Options and trade-offs:** Adopt applicable official definitions for a
declared scope (more directly comparable, needs versioned evidence); or
define explicitly labeled analytical views and mappings (flexible, not
automatically official). **Affected:** those statistics and their formula
expressions. **Requirements:** G4 scope and sources; G5 formulas and
undefined/partial-input semantics; G6 decision evidence.

## 7. Successor skeleton G1 and G3 checks

The root successor skeleton now runs the checks below through the single
`python core-model/scripts/check.py` entry point, described in the
[core-model README](../../core-model/README.md). These are checks of the
empty skeleton and test-only controls, not evidence of full gate conformance.

| Purpose | Current check | Scope and remaining work |
|---|---|---|
| G1 parsing | RIOT `--validate` parses all authored and generated Turtle files; unittest controls cover valid Turtle, malformed Turtle, and a missing input. | Turtle syntax only; RDF/XML publication is not implemented. |
| G1 OWL profile | ROBOT `validate-profile --profile DL` checks `generated/ontology.ttl`; controls cover an OWL 2 DL fixture, a profile violation, and checker error. | Covers the empty generated ontology and fixtures, not a future domain ontology. |
| G1 reasoning | ROBOT reasons over `generated/ontology.ttl` using HermiT; controls cover consistent and inconsistent ontologies and checker error. | Checks consistency, not domain entailment, equality, or intended inference policies. |
| G3 SHACL | pySHACL runs test-only shapes and data with `inference="none"`; negative tests assert source shape, constraint component, focus node, and result path when present. | The published generated shapes graph is the validation entry point but is empty; tests do not establish domain validation. An unrelated violation is not accepted as the expected result. |
| G9 controls | The unittest suite includes a passing control, deliberate violation, and checker-error case for parsing, profile, reasoning, and SHACL. | Controls establish only the listed behaviors; they do not detect every way a future change could weaken a gate. |

## 8. Risks, conflicts and unresolved classifications

- **Namespace and release:** Prototype5 retains `prototype5#` and has no
  `owl:versionIRI`; it is not renamed. The successor starts in the
  version-free namespace under 0005/0013; its version identifier remains
  open. Deprecation under G8 applies from the successor's first release.
- **Graph and shapes:** current publication is a mixed graph. Source
  `sh:xone` reuses the event OWL list head; gen adds constraints to class
  IRIs and adds `sh:in` using OWL list heads. This does not implement
  the successor's 0004/0009/0010/0011 separate shapes graph and separate variant nodes.
  Whether Prototype5's actual ontology meets OWL 2 DL is **unverified**, not assumed
  to fail because of list sharing or punning.
- **Laterality:** the two existing OWL classes share a list and do not assert
  individual distinctness. 0008 decides one Laterality concept and
  `owl:AllDifferent`, but leaves former class-term treatment open. The
  batting profile is outside 0008; unknown is not a third member.
- **Incomplete validation:** Prototype5's value shapes apply when values
  are present; neither they nor the event shape establish general record
  completeness. The successor skeleton's test-only suite now asserts the
  required G3 fields for its SHACL negative controls, but the generated
  shapes graph is empty and no domain validation or G3 conformance claim
  follows. OWL equality/open-world semantics and SHACL term matching differ.
- **Meaning and custom vocabulary:** current labels, formulas, enum
  membership and tests do not establish external correctness. Required
  standard comparisons, unknown propagation, dimension propagation, source
  mappings, complete constraints and lineage granularity remain open.
  Current `bb:source`/formula edges are not complete field-level lineage.
- **Scope and disposition:** every ND row has an unresolved scope,
  semantics, source, or representation issue; it is not a recommendation to
  drop the item. CWC rows describe only the already-decided representation
  change, not a claim that external correctness or all gates are satisfied.
  No new model elements, MDRs or issues are created by this plan.
