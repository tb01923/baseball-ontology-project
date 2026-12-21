# Spec Delta: Bronze-to-Silver Explorer — V1

Status: implemented

## Objective

Provide a focused graph for exploring how plate-appearance outcomes contribute to silver counts and additive aggregates. Bridge toward the prototype's entity-level formulas and dimensions without executing calculations or replacing the existing full graph explorer.

This is a separate view of the existing projection described in [`SPEC-explorer-projection.md`](SPEC-explorer-projection.md); the existing [`SPEC-graph-explorer.md`](SPEC-graph-explorer.md) viewer remains unchanged.

## Current Behavior

- `npm start` serves the repository and opens `src/ui/graph-explorer.html` through `scripts/serve-ui.py`.
- The existing viewer displays the full generated projection. The prototype uses a separate, purpose-built graph with formulas, dimensions, and node details.
- The main projection contains ontology terms, their types and literals, asserted relationships, and display-only domain/range projections. It omits anonymous-node statements; it is not the complete OWL graph or a set of game records.
- `CountDefinition` includes both outcome-specific counts and additive aggregates. Some formulas are descriptive text rather than machine-readable arithmetic.
- The main ontology specifies ranges for `inGame`, `battingTeam`, and `fieldingTeam` without specifying their source classes. Existing dimension individuals and metric links do not by themselves establish every entity-level dimension path.

## New Behavior

### Home page

- Add `src/ui/index.html` as the page opened by `npm start`. It links to `graph-explore-silver-bronze.html` and the existing `graph-explorer.html`.
- Keep the existing full explorer and its behavior unchanged. The home page and new viewer use the existing local-server workflow.

### Bronze-to-silver view

- Add `src/ui/graph-explore-silver-bronze.html`, using the existing generated model and schema companions as read-only inputs. Select and arrange the focused view in the viewer; do not generate or maintain a second model.
- Show plate appearances alongside game and team context, with player context where supported by the model. Present available outcome values in plate-appearance details rather than as graph nodes. Defer pitch. Do not draw unsupported game, team, or player connections as ontology assertions.
- Show outcome-specific counts and additive aggregates, including singles, walks, hits, and total bases. Prefer their intermediate count inputs when available: for example, show singles contributing to hits. Exclude OBP numerator and denominator definitions, gold ratios, and OPS from this view.
- Present the graph as a readable bronze-to-silver flow. Source relationships that point from definitions to inputs may be reversed for display; distinguish the presentation direction from the original assertion. Mark explanatory or derived connections separately from asserted relationships and do not invent facts.
- Allow users to select a node and inspect relevant properties, relationships, existing formulas, and supported dimension information in a details panel. Formulas are descriptive; do not calculate numeric values. Identify missing or unsupported dimension paths as unknown, not as evidence that a dimension cannot exist.
- Provide pan and zoom and an accessible way to select nodes and operate navigation controls. Keep the node details legible without requiring all information to be displayed on the graph at once.

### Validation and limitations

- Validate the loaded model and schema before rendering. Invalid data must produce `validation failed` without drawing a graph; unavailable inputs or libraries must produce an explicit loading error.
- Preserve the distinction between asserted relationships, display projections, and any explanatory connections. Do not equate omitted projection data with facts absent from the ontology.
- Document that formulas and dimensions reflect only information available in the existing model, that no calculations run, and that schema validation is not OWL reasoning or proof of synchronization with Turtle.

## Project Structure and Commands

- `src/ui/index.html`: home page linking to the two explorers.
- `src/ui/graph-explore-silver-bronze.html` and supporting UI files: focused viewer and selection logic.
- `src/ui/graph-explorer.html` and its existing supporting files: unchanged full viewer.
- `scripts/serve-ui.py`: opens the new home page when started.
- `model/generated/`: existing read-only model and schema companions.
- `model/README.md` and the root README: update usage instructions and limitations.
- `model/validation/`: focused tests for the new selection and viewer behavior.

From the repository root:

```sh
npm start
.venv/bin/python model/validation/generate.py --check
.venv/bin/python -m unittest discover -s model/validation -v
node --test model/validation/test_baseball_validator.mjs model/validation/test_graph_explorer.mjs model/validation/test_graph_explorer_browser.mjs model/validation/test_bronze_silver.mjs model/validation/test_bronze_silver_browser.mjs
```

Document and run the focused tests added for the new viewer. The drift check is non-writing; report stale or unavailable artifacts rather than regenerating them. Browser verification must use an isolated profile and must not stop or interfere with an existing server.

## Code and Data Conventions

- Preserve the existing viewer's application JavaScript convention: small `const` arrow functions of at most 15 physical lines each.
- Derive visible content from existing model types, relationships, and literals rather than maintaining a second baseball vocabulary.
- Treat formula strings as text. Do not infer executable weights, numerator/denominator roles, or dimension paths that the model does not explicitly provide.
- For recognized descriptive formulas corroborated by the projection, the details panel may show an illustrative `PlateAppearance` expression. Label it as viewer-generated and non-executable, and retain the original formula text.

## Testing Strategy

- Verify selection includes outcome counts and additive aggregates, preserves intermediate inputs, excludes pitch and gold metrics, and handles missing relationships without inventing assertions.
- Verify node selection exposes existing formulas and supported dimension information, and identifies unavailable paths without claiming they are impossible.
- Verify invalid and missing inputs produce the specified errors; exercise keyboard navigation, pan, and zoom.
- Verify `npm start` points to the home page and both links lead to the intended viewers. Check the new and existing viewers in an isolated browser.
- Run the existing relevant tests and non-writing drift check; ensure the ontology, generated files, prototype, and original explorer remain unchanged.

## Boundaries

- **Always:** Keep the existing full explorer intact; use generated artifacts only as read-only inputs; report missing model support and validation limits.
- **Ask first:** Any change to `model/baseball.ttl`, including changes to fill relationship or dimension gaps.
- **Never:** Modify, regenerate, create, delete, or rename files in `model/generated/`; change the prototype; execute metric calculations; invent ontology facts.

## Success Criteria

1. `npm start` opens a home page linking to both the bronze-to-silver view and unchanged full explorer.
2. The focused view shows supported bronze context, outcome counts, and additive aggregates with intermediate lineage, without pitch or gold metrics.
3. Selecting a node reveals its available formulas and supported dimension information; unsupported paths are clearly identified.
4. The view separates source assertions from display or explanatory connections and does not imply numeric calculations are performed.
5. No generated model file, ontology source, prototype file, or existing full-viewer file is changed.

## Out of Scope

- Pitch information, game-record input, and executable calculations, deferred for later work.
- Gold measures and metrics, including OPS and OPS Against, in the new view.
- A general-purpose ontology-to-graph framework or new generated publication.

## Open Questions

- When the main ontology lacks a source class or dimension path needed for game or team context, should the initial view only report the gap, or should specific ontology changes be proposed separately for explicit confirmation?
