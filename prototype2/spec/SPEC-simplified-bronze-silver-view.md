# Spec Delta: Simplified Bronze-to-Silver View

Status: implemented

## Objective

Make the focused explorer easier to read for someone learning how plate appearances become reusable silver counts and aggregates. Show relevant properties and relationships in node details rather than displaying individual outcome values as graph nodes.

This changes the viewer described in [`SPEC-bronze-silver-explorer.md`](SPEC-bronze-silver-explorer.md); its other boundaries and validation requirements continue to apply.

## Current Behavior

- The focused graph displays plate-appearance outcomes as separate nodes between the outcome class and outcome-specific counts.
- It selects every `CountDefinition`, including `TimesOnBase` (labeled OBP numerator) and `OBPDenominator`.
- Node details show existing formula text and explicitly linked dimensions, but not a broader view of relevant properties and relationships.
- The ontology stores formulas as descriptive text. `countsOutcome` links an outcome-specific count to a reference outcome.

## New Behavior

### Graph

- Show plate appearances, supported game, team, and player context, reusable outcome-specific counts, and additive aggregates. Keep pitch, gold ratios, and OPS out of scope.
- Do not show the outcome class or individual outcome values as separate graph nodes. Present the outcome property and its available values in plate-appearance details instead.
- Exclude the OBP-specific `TimesOnBase` and `OBPDenominator` definitions from this view, even though the projection types them as `CountDefinition`. Do not remove other reusable silver counts or aggregates, including at-bats, hits, and total bases.
- Show explanatory plate-appearance-to-count connections where supported by the projected `hasOutcome` relationship and an asserted `countsOutcome` relationship. Clearly distinguish these connections from ontology assertions and domain/range projections; do not claim that a direct plate-appearance-to-count relationship is asserted.
- Preserve supported intermediate lineage, such as singles contributing to hits. Do not retain links to hidden nodes.

### Details

- For each selectable node, show relevant properties and relationships available in the existing projection, rather than a dump of technical RDF/OWL metadata. Distinguish declared property relationships and reference values from facts about actual game records.
- For plate appearances, show `hasOutcome` and the available outcome reference values, plus other relevant projected properties where supported. Do not suggest that one appearance has every listed outcome.
- For an outcome-specific count, show its existing formula text, linked outcome value or values, and visible downstream aggregate definitions when supported. For example, home runs link to `homeRun` and contribute to hits and total bases.
- For aggregates, show available formulas and count inputs. Display all existing formula literals when a definition has more than one.
- Continue to identify unspecified dimension paths and missing source classes as projection limitations. Do not infer missing dimensions or game/team relationships.
- Treat the existing formula as descriptive text. Do not present a rewritten expression as an ontology-stored formula, parse it as executable arithmetic, or calculate values.
- For recognized descriptions supported by projected relationships, show a viewer-generated, non-executable `PlateAppearance` expression alongside the source text. If the necessary support is absent, show only the original text.

## Success Criteria

1. The graph contains plate appearances, supported context, reusable counts and aggregates; it excludes outcome nodes, `TimesOnBase`, `OBPDenominator`, pitch, and gold metrics.
2. Explanatory links from plate appearances to outcome-specific counts are visually and textually distinguishable from asserted lineage and domain/range projections.
3. Plate-appearance details expose available outcome values without treating them as simultaneous outcomes of one record. Home-run details expose the existing formula, `homeRun` outcome, and supported visible downstream aggregates.
4. Aggregate details show supported inputs and formula literals; missing dimension information remains explicitly unknown.
5. The full graph explorer, home page, ontology source, generated files, and prototype remain unchanged. Existing loading, validation, selection, and navigation behavior remains available.

## Verification

- Add focused selection and browser tests for excluded nodes, explanatory-link provenance, outcome details, count and aggregate details, and missing-data behavior.
- Run:

  ```sh
  node --test model/validation/test_bronze_silver.mjs model/validation/test_bronze_silver_browser.mjs model/validation/test_graph_explorer.mjs model/validation/test_graph_explorer_browser.mjs model/validation/test_baseball_validator.mjs
  .venv/bin/python -m unittest discover -s model/validation -v
  .venv/bin/python model/validation/generate.py --check
  git diff --check
  ```

- Inspect the focused view in an isolated browser. Do not stop or interfere with an existing server. Report generated-file drift rather than regenerating files.

## Boundaries and Deferred Work

- **Always:** Use the existing projection as read-only input and distinguish presentation from asserted ontology facts.
- **Ask first:** Any change to `model/baseball.ttl`.
- **Never:** Modify, regenerate, create, delete, or rename files in `model/generated/`; change the prototype or full explorer; implement a calculation engine.
- **Future task:** Investigate and propose a formal, potentially executable ontology representation for sources, aggregations, and filters, including how it relates to existing descriptive formulas. Obtain explicit approval before changing the ontology. The illustrative `COUNT(PlateAppearance[hasOutcome = homeRun])` notation is not currently a formal ontology expression.
