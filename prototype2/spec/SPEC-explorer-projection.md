# Spec Delta: Ontology Explorer Projection — V1

Status: implemented

## Objective

Generate a JavaScript-friendly JSON model and model validator from `model/baseball.ttl`. The result supports an explorer that shows baseball entities, their relationships, and metric lineage. The projection preserves information for possible future node-detail and tracing features, like those in the prototype.

This extends the publication scope described in [`SPEC-model-publications.md`](SPEC-model-publications.md); it does not change the existing ontology namespace or make the prototype graph authoritative.

## Assumptions

- The Turtle ontology is the source of baseball terms and relationships. The JSON format may differ from the prototype's format.
- The validator checks the generated model, not individual game or plate-appearance records.
- Viewer layout and interactions are outside this projection change; see [`SPEC-graph-explorer.md`](SPEC-graph-explorer.md).
- A generic, hand-maintained projection format and validator runtime may be needed. Ontology-specific content and rules in generated artifacts must come from the Turtle source, not a second hand-maintained list of baseball terms.

## Current Behavior

- `model/baseball.ttl` is the editable OWL source; `model/generated/baseball.owl.rdf` is its generated RDF/XML serialization.
- `prototype/ontology/baseball_graph.json` uses a separate namespace and a specialized graph format. Its explorer and validator are prior art, not consumers of the main model.
- The ontology provides named classes, properties, individuals, outcome flags, descriptive formulas, and metric-input relationships. Some property domains and dimension paths are absent; formula strings are not executable rules.

## New Behavior

### Generated model

- Provide a reproducible script that reads the Turtle source and writes a JSON projection under `model/generated/`. The JSON can be consumed by JavaScript without editing it by hand.
- Include named ontology classes, object and data properties, and named individuals relevant to entity relationships and metric lineage. Preserve full IRIs, term types, available labels and comments, and relevant asserted values such as outcome flags and formula text.
- Represent declared property domains and ranges and the asserted relationships used for metric lineage, including `countsOutcome`, `hasCountInput`, `usesMeasure`, and `usesCountDefinition`. Preserve their RDF direction and identify relationship types; an explorer may display a separate reversed traversal direction without changing the source assertion.
- Where domains and ranges support a class-to-class display connection, identify it as a projection of those declarations, not as an asserted instance relationship or proof that an instance exists.
- Preserve enough detail for a future consumer to display node information and traverse connections in both directions. Use stable identifiers for named terms and deterministic output for unchanged input.
- Distinguish asserted information from derived presentation metadata. Do not invent missing domains, ranges, dimension paths, labels, formulas, or baseball facts. Preserve missing information as absent or explicitly unknown and document limitations.
- Do not claim a complete OWL serialization or a reasoned ontology. Document how anonymous restrictions and other unsupported axioms are represented or omitted; do not silently flatten them into stronger claims.

### Generated validation

- Generate a JSON Schema and any ontology-specific validation data needed to check the projection. A reusable JavaScript validator may combine the schema with generic graph checks and must be usable from Node.js and a future browser UI.
- Validate the JSON structure, supported node and edge types, identifiers, and references between nodes. Provide a regeneration or check workflow that compares generated artifacts with the current Turtle-derived output, rather than only checking whether JSON parses. The JavaScript validator alone does not establish that the model content matches the current Turtle, even if the schema is current.
- Detect cycles in the metric-input lineage where a directed acyclic lineage is required. Do not reject cycles in the general ontology relationship graph: inverse and other relationships can legitimately form cycles.
- Return actionable errors for invalid models and for stale artifacts in the source-comparison workflow; do not silently accept broken references or unsupported mappings.
- Describe what validation does and does not prove. JSON validation is not OWL 2 DL reasoning, closed-world event-record validation, or a guarantee of complete baseball scoring.

## Project Structure and Commands

- `model/baseball.ttl`: editable ontology source.
- `model/generated/`: generated JSON model, schema, and any ontology-derived validation artifacts.
- `model/validation/`: generator, reusable validation code, and focused tests, unless an implementation review identifies a better location.
- `model/README.md` and `model/AGENTS.md`: generation, use, maintenance, and known limitations.

Existing model checks run from the repository root:

```sh
python3 -m unittest discover -s model/validation -v
```

The implementation documents exact generation and JavaScript validation commands in `model/README.md`. The unified `model/validation/generate.py` command generates RDF/XML, the JSON projection, its schema, and their JavaScript companions together; its `--check` compares RDF graphs and generated bytes without writing. Use the existing pinned RDFLib dependency where suitable. Any new dependency must be justified and documented.

## Code and Data Conventions

- Follow the existing Python and JavaScript conventions and use descriptive, stable names.
- Keep ontology IRIs and RDF property direction available even if the viewer presents friendlier labels or reverses a display edge.
- Keep generated files separate from editable code. Never treat a JSON or JavaScript projection as an independent ontology.

For example, the asserted lineage `bb:Hits bb:hasCountInput bb:SinglesCount` must remain identifiable as that assertion even if an explorer displays the contribution in the opposite direction. This example does not prescribe a final JSON shape.

## Testing Strategy

- Test generation from the real Turtle graph and from small isolated ontology fixtures. Check supported term and relationship coverage, source direction, flags, and descriptive formulas.
- Check `PlateAppearance`/`batter`/`Player`, `SinglesCount`/`countsOutcome`/`single`, `Hits`/`hasCountInput`/`SinglesCount`, and `OPS`/`usesMeasure`/`SluggingPercentage` against the source graph.
- Change a fixture by adding or removing a supported term or relationship; verify regenerated model and ontology-specific validation artifacts follow the source without manual baseball-term updates.
- Verify invalid JSON structure, dangling references, stale ontology-derived content, and metric-lineage cycles fail with useful errors. Verify a legitimate cyclic ontology relationship does not fail merely because it is cyclic.
- Verify repeated JSON generation from unchanged input is deterministic and repeated RDF/XML generation produces an isomorphic graph; verify the JavaScript validator runs in Node without DOM access. Run the existing ontology and documentation checks.

## Boundaries

- **Always:** Keep Turtle authoritative; put generated assets under `model/generated/`; preserve OWL/open-world limitations; update the model README and agent instructions.
- **Ask first:** Changes to ontology meaning, new ontology terms or axioms, new dependencies, or decisions that require inventing unsupported baseball semantics.
- **Never:** Modify the prototype to make it authoritative, hand-edit generated files, claim validation performs OWL reasoning, or infer missing baseball facts.

## Success Criteria

1. Running the documented generator produces the JSON projection and ontology-derived validation artifacts from the current Turtle source.
2. The projection exposes entity relationships and metric lineage, preserves source IRIs and direction, and supports bidirectional traversal by a future viewer.
3. The generated model passes the JavaScript validator; the invalid cases in the testing strategy fail, while valid general relationship cycles remain allowed.
4. Supported source changes appear in the regenerated model and validator without manually editing a duplicate baseball vocabulary.
5. Documentation explains usage, regeneration, supported mappings, missing information, and the distinction between schema validation and OWL reasoning.

## Out of Scope (Deferred)

- Implementing the D3 explorer or changing the prototype viewer as part of this projection change; the explorer is specified separately in [`SPEC-graph-explorer.md`](SPEC-graph-explorer.md).
- Solver functionality, numeric metric calculation, and executable formula semantics.
- Validating individual baseball event records or adding SHACL shapes.
- Filling ontology gaps such as catcher interference or missing dimension paths.
- Automatic OWL inference or comprehensive OWL axiom visualization.

## Resolved Design Choices

- Anonymous-node statements are omitted and counted; their omission is documented.
- The generated schema uses Draft-07. The validator is a dependency-free ES module supporting the generated schema's keyword subset.
