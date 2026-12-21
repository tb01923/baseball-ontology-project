# Spec: OWL 2 Model Publications — V1

## Objective
Publish a browsable, Protege-ready model package that explains the ontology and shows its structure and example lineage.

## Tech Stack
- RDF/XML
- Turtle
- Generated explorer JSON and Draft-07 JSON Schema
- Browser-compatible JavaScript model validator
- Mermaid in Markdown
- Protege-compatible OWL 2 annotations

## Commands
```sh
python3 -m unittest discover -s model/validation -v
```

No browser server or build tool is required.

## Project Structure
- `model/README.md`
- `model/generated/baseball.owl.rdf`
- `model/generated/baseball-model.json` and `model/generated/baseball-schema.json`
- `model/baseball.ttl`
- `model/examples/`
- `model/diagrams/`
- `model/validation/`

## Code Style
Use concise documentation sections for each class and property:

```markdown
## PlateAppearance

**Purpose:** The bronze grain for one batter turn and its single final outcome.

**Protégé view:** `PlateAppearance` is a class restricted to one batter and at most one outcome.
```

## Testing Strategy
- Verify README links resolve within `model/`.
- Verify Mermaid syntax in rendered Markdown or a Mermaid parser.
- Verify every documented class/property exists in both RDF serializations.
- Verify RDF/XML and Turtle contain identical ontology axioms.
- Verify examples open and produce the expected inferences in Protege.
- Check explorer artifacts against freshly generated Turtle-derived output and run their JavaScript validator and tests; see `model/README.md` for commands.

## Boundaries
- Always: include namespace, ontology version, imports, class/property indexes, diagrams, and common OWL 2 pitfalls.
- Ask first: generated visual assets or external documentation hosting.
- Never: maintain separate conceptual diagrams or RDF terms disconnected from the ontology.

## Success Criteria
- `model/README.md` describes loading, reasoning, serializations, core classes, relationships, outcome semantics, and OPS/OPS Against lineage.
- Mermaid diagrams cover ontology structure, plate-appearance grain, and metric lineage.
- A new learner can open each example in Protege and execute the documented reasoning checks.
- Every public RDF term is discoverable from the README.
- A generated JSON projection exposes entity relationships and metric lineage for a viewer; its documented validator checks the projection without claiming OWL reasoning or event-record validation. See [`SPEC-explorer-projection.md`](SPEC-explorer-projection.md) and [`SPEC-graph-explorer.md`](SPEC-graph-explorer.md).

## Out of Scope (Deferred)
- SVG/PDF generated assets
- Automated ontology website deployment
- Interactive browser visualization in this publication scope; see the separate [`SPEC-graph-explorer.md`](SPEC-graph-explorer.md) delta.

## Open Questions
- Whether Protege screenshots are acceptable in V1 or should remain text-first
