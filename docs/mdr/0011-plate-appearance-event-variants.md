# Plate-appearance event variant validation

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

Plate-appearance events have existing variant classes. Their modeled
alternatives need disjoint OWL meaning and validation of recorded events.
Using the domain class IRIs themselves as shapes in a mixed graph is the
current alternative to separate validation nodes.

## Decision

Apply the [disjoint-variant pattern](0007-exclusive-variant-pattern.md) and
the [separate-shapes decision](0009-owl-dl-and-separate-shapes.md) to
`bb:PlateAppearanceEvent` and its modeled variants. Separate shape nodes
validate the variant classes rather than making the domain class IRIs serve
as shape nodes. This preserves the distinction between domain meaning and
validation representation while checking the same modeled alternatives.

## Consequences

- This is not yet implemented: the [current model](../../prototype5/core-model/baseball.ttl)
  shares the event-variant list between OWL and SHACL, and the current
  [generator](../../prototype5/scripts/generate.py) adds `sh:class` to the
  variant class IRIs in a mixed graph. Shape-node implementation and
  verification: **issue: TBD**.
- The existing [event-variant specification](../../prototype5/spec/SPEC-event-variants.md)
  requires validating parent-, variant-, and event-link-targeted records.
  Preserve those targets and the existing valid and invalid cases when
  transitioning to the separate graph.
- Variant membership and derived shapes must remain aligned under
  [0004](0004-single-authority-list-membership.md). OWL profile checking
  and separate graph publication remain outstanding: **issue: TBD**.

## References

- [Single authority for list membership across graphs](0004-single-authority-list-membership.md)
- [Disjoint variants with explicit validation](0007-exclusive-variant-pattern.md)
- [OWL 2 DL ontology with separate shapes](0009-owl-dl-and-separate-shapes.md)

## Supersedes

- [Share the plate-appearance event variant list](0001-share-event-variant-list.md)
