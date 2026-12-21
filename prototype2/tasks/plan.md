# Implementation Plan: Outcome-Derived Baseball Statistics

Source: [`spec/SPEC-outcome-derived-statistics.md`](../spec/SPEC-outcome-derived-statistics.md)

## Overview

Replace flag-driven outcome semantics and descriptive-only metric formulas
with outcome facts and structured, inspectable calculations. Carry those
definitions through inference, publications, validation, and both explorers.
This plan is a proposal against a proposed spec, not permission to implement
it. Existing worktree changes and unrelated tasks must be preserved.

## Decisions and prerequisites

- Obtain review of the proposed spec and this plan before implementation.
  Confirm the initial outcome list, mutually exclusive scoring descriptions,
  and treatment of catcher interference and other edge cases. Decide whether
  existing `AtBat`, `OnBaseEvent`, and `OBPDenominatorEvent` inference classes
  remain, are redefined, or are removed; the confirmed requirement is that
  useful hit inference survives without flags.
- Obtain explicit confirmation before changing `model/baseball.ttl`. Current
  `model/AGENTS.md` forbids modifying `model/generated/`; obtain an explicit
  exception or an instruction change before publication. Plan approval alone
  does not grant these permissions. Preserve the namespace and ontology
  version unless explicitly approved otherwise; document the outcome-set
  version without silently changing the ontology IRI.
- Design an OWL 2 DL-compatible expression representation that distinguishes
  outcome-filtered counts, references, addition, multiplication, and ordered
  division operands. It must preserve weights and lineage without inventing
  an execution engine. Compare named expression nodes against extending the
  projection to serialize blank nodes; choose based on verifiable semantics,
  projection fidelity, and compatibility with the full explorer.
- Treat incomplete or unsupported outcome data as unknown, not zero. Keep
  the OWL open-world/cardinality distinction separate from closed-record
  validation. Do not equate omission with a completed appearance.
- Use test-only interpretation or independently computed expectations to
  verify formulas; do not introduce a production calculator. Reconcile
  OPS Against by changing grouping/accountability, not the event grain.
- Several slices share `model/baseball.ttl` and the generated outputs. Stage
  and integrate sequentially; do not publish inconsistent intermediate
  versions. Where useful, generate candidate artifacts outside
  `model/generated/` using `--source` and `--output-dir`, and run non-writing
  checks against that staging area.

## Tasks

### 1. Resolve the outcome and formula contract

**Dependencies:** None. **Files:** source spec; a small design example if
needed.

- Establish supported outcomes, including how fly outs, foul outs, sacrifice
  flies, strikeouts with uncaught third strikes, and existing broad out
  categories relate without double counting. Record unknown and deferred
  cases rather than guessing baseball scoring.
- Specify expression operators, operand ordering, value types, references,
  required completeness, and projection requirements. Decide the migration
  of existing flags, classifications, and OBP intermediaries.
- **Acceptance:** The reviewed contract unambiguously represents the
  proposed counts and ratios and preserves existing role and open-world
  behavior. Required permissions are separately recorded before edits.
- **Verify:** Walk through the spec's 13-appearance example, undefined
  denominator, unknown outcome, and shared hitter/pitcher grouping against
  the contract; confirm the design can be projected and checked as OWL 2 DL.

### 2. Establish formula and inference regression tests

**Dependencies:** 1. **Files:** `model/validation/test_metrics.py`,
`model/validation/test_model.py`, and targeted fixtures if needed.

- Add focused failing tests for structured count filters, operands, weights,
  metric formulas, and direct outcome-based hit inference. Cover ordinary
  and intentional walks, qualifying and nonqualifying outcomes, an unknown
  outcome, and zero denominators without requiring runtime metric execution.
- **Acceptance:** Tests fail for the present flag-based/text-only model and
  independently assert the documented 13-appearance values and unchanged
  shared batter/pitcher lineage.
- **Verify:** Run the affected Python tests and record the expected failures;
  run a compatible reasoner against a targeted positive and incomplete
  appearance case once the inference representation exists.

### 3. Model outcome facts and classification

**Dependencies:** 1, 2, and explicit ontology-edit permission.
**Files:** `model/baseball.ttl`, `model/examples/outcomes.ttl`, focused
outcome tests, `model/README.md`.

- Implement the agreed outcome vocabulary, remove outcome flags, and replace
  affected flag-based axioms with agreed outcome-based classifications.
  Preserve distinct walk types, explicit sacrifice bunt, and existing
  completed/incomplete appearance semantics.
- **Acceptance:** A single is inferred as a hit without flags; supported
  outcomes have documented, non-overlapping meanings and unknown outcomes
  are not silently classified. Existing examples remain consistent.
- **Verify:** Run targeted model tests, RDF parsing, OWL 2 DL profile and
  reasoner checks, including positive hit and incomplete-appearance cases.
  Checkpoint: report any unavailable profile or reasoner tool.

### 4. Model count and metric expressions

**Dependencies:** 2, 3. **Files:** `model/baseball.ttl`,
`model/examples/ops.ttl`, `model/validation/test_metrics.py`,
`model/README.md`.

- Define structured outcome counts, AtBats, Hits, TotalBases, OBP, SLG, and
  OPS according to the agreed contract. OBP has direct numerator and
  denominator expressions; OPS Against shares definitions.
- **Acceptance:** Structured terms encode all operands, filters, and weights,
  with no reliance on removed flags or per-outcome total-bases values.
  Documented example results and undefined-denominator behavior match the
  spec.
- **Verify:** Run targeted metric tests, reasoner/profile checks, and
  independent arithmetic over the example data. Checkpoint: ontology
  semantics and all touched examples agree before projection integration.

### 5. Preserve expressions in the projection

**Dependencies:** 1, 4. **Files:** `model/validation/baseball_projection.py`,
`model/validation/test_projection.py`, `model/validation/test_generate.py`,
and validator files only if the projection contract changes.

- Preserve the chosen expression structure, including ordered division
  operands, in generated projections and their schema. Keep asserted edges
  distinct from display-only domain/range edges.
- **Acceptance:** Round-trip or structural assertions show no lost
  operations, weights, outcome filters, or numerator/denominator roles;
  malformed references are surfaced without treating them as valid formulas.
- **Verify:** Run targeted projection, generator, and validator tests;
  generate into a task-specific temporary directory and inspect the schema
  and projection. Do not write to protected publications yet.

### 6. Reconcile the explorers

**Dependencies:** 4, 5. **Files:** `src/ui/bronze-silver-data.js`,
`src/ui/bronze-silver.js`, relevant focused and full explorer tests; styling
only if required.

- Display model-sourced silver formulas and lineage, replacing
  viewer-generated illustrative formulas. Preserve existing context,
  navigation, layout, error handling, and the full explorer's usability.
- **Acceptance:** Formula details and links reflect the projected structure,
  without asserting invented facts, showing gold metrics in the focused view,
  or misrepresenting missing formula data.
- **Verify:** Run the affected Node selection and browser tests and inspect
  both explorers in an isolated Chrome session against staged publications.
  Checkpoint: bronze-to-silver lineage matches the ontology end to end.

### 7. Publish the reconciled model

**Dependencies:** 3, 4, 5, 6, and explicit generated-file exception or
instruction change. **Files:** all five files in `model/generated/` as one
indivisible generated publication set; generation code only if necessary.

- Generate the complete synchronized publication set from the approved Turtle
  source. Preserve existing generated-output conventions and do not manually
  edit artifacts.
- **Acceptance:** RDF/XML is graph-isomorphic to Turtle and JSON, schema, and
  companions are mutually consistent; no partial publication is left behind.
- **Verify:** Run `.venv/bin/python model/validation/generate.py --check`,
  `.venv/bin/python -m unittest discover -s model/validation -p 'test_generate.py' -v`,
  and `node model/validation/validate_baseball.mjs`.

### 8. Complete documentation and end-to-end verification

**Dependencies:** 7. **Files:** `model/README.md`, relevant examples and
documentation tests, and existing spec/capability-map status only as approved.

- Reconcile diagrams, indexes, published examples, vocabulary evolution,
  OWL limitations, and the distinction between interpretable definitions and
  executing them. Keep historical delta specs as history.
- **Acceptance:** All spec success criteria are met, including the example
  values and unchanged shared OPS/OPS Against inputs; documented commands
  and explorer behavior match the published artifacts.
- **Verify:** Run the full Python and Node commands in the source spec,
  non-writing drift check, `git diff --check`, OWL 2 DL profile and reasoner
  checks, and both explorer browser checks. Report unavailable tools, manual
  checks, or remaining drift explicitly.

## Risks

| Risk | Mitigation |
|---|---|
| Overlapping baseball outcomes or incomplete data produce incorrect counts | Agree mutually exclusive scored alternatives; test unknowns and non-contributing outcomes explicitly. |
| Formula structure is lost in projection or operand order is ambiguous | Decide representation before editing; test filters, weights, references, and ordered division in both RDF and projection. |
| Removing flags breaks existing OWL inferences | Replace or deliberately retire each dependent class under the agreed contract; reasoner-test the affected examples. |
| Publications become stale or edits violate repository restrictions | Stage outside `model/generated/`; require explicit permission before changing the ontology and an exception before publishing all five outputs together. |
| Existing dirty work or prior tasks are overwritten | Integrate changes surgically; leave the existing worktree and unrelated session tasks intact. |

The task breakdown is also tracked in the current session's SQL todo list;
pre-existing todos belong to earlier work and are not changed by this plan.
