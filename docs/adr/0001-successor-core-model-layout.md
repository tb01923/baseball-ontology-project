# Successor core-model layout

Date: 2026-12-24

Type: implementation

Status: Decided

Decided-by: tb01923

## Context

The successor needs clear boundaries between authored domain ontology,
authored validation shapes, explorer metadata, published artifacts, and
tests. Mixing these roles in one file would obscure the separate graph
decisions and make generated outputs difficult to identify.

## Decision

Use `core-model/ontology.ttl` for the authored ontology,
`core-model/shapes.ttl` for authored shapes, and
`core-model/explorer.ttl` for explorer and presentation metadata. Place
published build outputs in `core-model/generated/`, fixtures and tests in
`core-model/tests/`, build and check scripts in `core-model/scripts/`, and
the model description and checks in `core-model/README.md`. This layout
separates the sources, generated artifacts, and test-only controls.

## Consequences

- The ontology, shapes, and explorer graphs remain distinct; the layout
  does not decide any open domain or metadata representation questions.
- Generated artifacts are derived from authored files and are not separate
  authorities.
- Validation tooling follows
  [ADR 0000](0000-successor-validation-tooling.md); this record does not
  revise that tool choice.

## References

- [Successor validation tooling](0000-successor-validation-tooling.md)
