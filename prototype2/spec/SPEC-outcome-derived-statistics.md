# Spec Delta: Outcome-Derived Baseball Statistics

Status: implemented

## Objective

Course-correct the ontology so a plate appearance records an outcome, and
baseball statistics are derived from those outcomes through explicit,
software-interpretable definitions. A learner inspecting the model and
focused explorer should be able to trace OPS back to the outcome facts without
relying on viewer-invented formulas or outcome flags.

This delta revises the outcome and metric requirements in
[`SPEC-outcome-semantics.md`](SPEC-outcome-semantics.md) and
[`SPEC-metric-foundation.md`](SPEC-metric-foundation.md), and the affected
presentation requirements in
[`SPEC-simplified-bronze-silver-view.md`](SPEC-simplified-bronze-silver-view.md).
Other applicable requirements remain in effect. The existing
[`capability-map.md`](capability-map.md) describes the affected model modules;
its references to flag-based semantics are superseded by this delta.

## Current Behavior

- `PlateAppearance` relates to a named `PlateAppearanceOutcome` through
  `hasOutcome`. The ontology permits at most one final outcome and separately
  describes completed appearances with exactly one.
- Outcomes carry properties such as `isHit` and `isAtBat`; existing inferred
  appearance classifications and some descriptive formulas depend on them.
- Formulas are descriptive text. Some dependencies are asserted, while the
  focused explorer additionally constructs illustrative expressions itself.
- `AtBats`, `TimesOnBase`, and `OBPDenominator` are existing named count
  definitions. The focused viewer hides the latter two, not the ontology.

## New Behavior

### Outcomes and derived statistics

- A completed plate appearance has an outcome fact chosen from a versioned,
  evolving set of distinct outcomes. Preserve distinctions such as strikeout
  versus fly out and ordinary versus intentional walk even where their OPS
  contributions match. A sacrifice bunt remains explicit despite contributing
  to neither OPS component. Do not introduce an Outs aggregate merely for
  consistency.
- Define the outcome alternatives precisely enough that one completed
  appearance has one applicable final value. Resolve overlapping descriptions
  such as foul out and fly out explicitly; do not silently count a single
  appearance twice. Document the supported alternatives and their treatment.
- `Singles`, `Doubles`, `Triples`, and `HomeRuns` count appearances with
  their respective outcomes. `Walks` counts both ordinary and intentional
  walks. Provide named counts for hit-by-pitch and sacrifice-fly outcomes.
- `Hits` sums those four hit counts. `TotalBases` is
  `Singles + 2 * Doubles + 3 * Triples + 4 * HomeRuns`.
- `AtBats` is a named derived baseball statistic, not a bronze fact. Count
  appearances with qualifying outcomes directly; do not calculate it by
  subtracting exclusions from all appearances. Qualifying examples include
  the four hits, strikeout, ordinary fly out, reached on error, and fielder's
  choice. Walks, hit by pitch, sacrifice flies, and sacrifice bunts do not
  qualify. Define all other supported outcomes deliberately rather than
  assuming unrecognized or missing outcomes qualify or contribute zero.
- Remove the existing outcome flags as a parallel source of classification.
  Statistic formulas must not depend on flags or on a per-outcome total-bases
  value. Preserve useful inference, including classifying an appearance with a
  single outcome as a hit, directly from outcome values.

### Metric definitions and lineage

- Preserve named gold metrics `OBP`, `SLG`, and `OPS`:

  ```text
  OBP = (Hits + Walks + HitByPitch) /
        (AtBats + Walks + HitByPitch + SacrificeFlies)
  SLG = TotalBases / AtBats
  OPS = OBP + SLG
  ```

- Express the OBP numerator and denominator directly in its definition; named
  `TimesOnBase` and `OBPDenominator` intermediaries are not required. A
  calculation with a zero denominator is undefined, not zero.
- Preserve OPS Against's shared outcome and statistic definitions: changing
  batter versus pitcher accountability must not change the event grain or
  duplicate the outcome logic.
- Represent each relevant formula in the ontology with structured operations,
  operands, outcome filters, and numeric weights sufficient for software to
  interpret the calculation later. The structure must distinguish sums,
  multiplication, division, and counts of appearances filtered by outcomes;
  dependencies alone or descriptive text alone are insufficient. Descriptive
  labels or formulas may accompany the structured representation but must not
  contradict it.
- Retain the distinction between an ontology definition and a computed
  observation. OWL reasoning does not itself execute these calculations.

### Publications and exploration

- After the necessary permissions are obtained, reconcile the source,
  publications, validators, examples, documentation, and affected explorer
  views with the same definitions. Update projection handling as needed:
  the current projection omits blank-node statements, so formula structure
  must not be silently lost or presented as if it were present.
- The focused explorer continues to show bronze-to-silver lineage, not gold
  ratios or an execution interface. Display formulas and dependencies sourced
  from the model, clearly distinguishing asserted structure from any
  presentation-only links. Do not substitute viewer-authored formulas for
  missing model data. Keep the full explorer usable.
- Preserve the ontology's existing distinction between an unfinished turn and
  a completed appearance. The outcome vocabulary's versioning must be
  explicit; do not imply that OWL's open-world reasoning validates a closed
  record or that a missing outcome proves incompleteness.

## Success Criteria

1. Model inspection exposes distinct, documented outcome alternatives,
   including intentional walk and sacrifice bunt. No outcome flag is needed
   for an outcome-derived statistic or the supported hit inference.
2. The model exposes each named count and a structured, traceable definition
   of Hits, TotalBases, AtBats, OBP, SLG, and OPS with the operations and
   inputs above. An individual plate appearance is never treated as multiple
   outcomes, and unsupported or missing outcomes are not silently treated as
   zero.
3. Given one appearance each with single, double, triple, home run, ordinary
   walk, intentional walk, hit by pitch, sacrifice fly, sacrifice bunt,
   strikeout, fly out, reached on error, and fielder's choice, the documented
   expected values are Hits = 4, TotalBases = 10, AtBats = 8, Walks = 2,
   OBP = 7/12, SLG = 10/8, and OPS = 11/6. Removing the sacrifice bunt
   changes none of those values. These expectations do not require a
   production metric engine.
4. A compatible reasoner infers the expected hit classification for a single
   without the removed flags, while incomplete appearances remain compatible
   with the open-world model. The ontology remains in OWL 2 DL.
5. Publications, validators, examples, documentation, and both explorers
   agree on the changed definitions. The focused view shows model-sourced
   lineage without presenting illustrative text as an asserted formula.
6. OPS Against uses the same component definitions; grouping changes
   accountability rather than duplicating outcomes or changing event grain.

## Verification

Add focused tests for the structured expressions, qualifying and
non-qualifying outcomes, the example above, retained inference, projection
preservation, and viewer presentation. Check the OWL 2 DL profile and
reasoner behavior separately; report unavailable checks explicitly.

From the repository root, run the existing non-writing checks:

```sh
.venv/bin/python model/validation/generate.py --check
.venv/bin/python -m unittest discover -s model/validation -v
node model/validation/validate_baseball.mjs
node --test model/validation/test_baseball_validator.mjs model/validation/test_graph_explorer.mjs model/validation/test_graph_explorer_browser.mjs model/validation/test_bronze_silver.mjs model/validation/test_bronze_silver_browser.mjs
git diff --check
```

Inspect both explorers in Chrome after viewer changes, using only a server
started for that verification. Do not use `npm run end`, which can stop an
unrelated process. The repository's `npm test` is a placeholder, not a
validation command.

## Boundaries and Open Decisions

- **Always:** Preserve existing work and the ontology namespace and version
  unless separately approved. Document OWL open-world semantics, the
  supported scoring rules, and the difference between structured definitions
  and executing them.
- **Ask first:** Obtain explicit confirmation before changing
  `model/baseball.ttl`. The current `model/AGENTS.md` prohibits any changes
  to `model/generated/`; obtain an explicit exception or instruction change
  before generating or modifying publications. Approval of this spec alone
  does not grant either permission.
- **Never:** Modify the separate prototype as part of this delta or use
  inferred missing facts as asserted data.
- **Out of scope:** Production or live metric execution, materialization,
  performance optimization, and runner-event modeling.
- **Implementation assumptions:** The initial outcome list is documented in
  `model/README.md`. A caught foul fly uses `foulOut` rather than `flyOut`;
  sacrifice flies remain distinct. Catcher interference and any other
  unsupported scoring outcome remain unknown, not zero. The expression
  vocabulary uses named RDF nodes so the current projection preserves it.
