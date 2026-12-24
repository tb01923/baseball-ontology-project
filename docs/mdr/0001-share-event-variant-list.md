# Share the plate-appearance event variant list

Date: 2026-12-24 (recorded; original decision date not independently verified)  
Type: implementation  
Status: Superseded

*Draft for review. This describes current behavior, not proof of correctness.*

## Context

The [event-variant specification](../../prototype5/spec/SPEC-event-variants.md)
calls for one authoritative set of event alternatives used for both OWL
classification and SHACL validation. Separately authoring the two lists
could allow them to drift. A separate SHACL list could instead be derived
from the OWL list.

## Decision

In the [model](../../prototype5/core-model/baseball.ttl),
`bb:PlateAppearanceEvent`'s `owl:disjointUnionOf` and `bb:EventVariantShape`'s
`sh:xone` reference the same `_:eventVariants` list head. The head is
explicitly labeled using `rdf:first` and `rdf:rest`; the class IRIs are used
as shape nodes in the published graph.

The [generator](../../prototype5/scripts/generate.py) adds `sh:class`
constraints for those shapes and targets each variant class. The list
membership remains authored once.

## Consequences

- The list represents alternatives, not the chronological order of game
  events. Its blank-node label is local to the serialization.
- OWL disjoint union and SHACL `sh:xone` have different semantics. The
  source Turtle alone is not the complete executable shapes graph; see the
  [core-model README](../../prototype5/core-model/README.md) for validation
  targets, the published entry point, and limitations.
- A claim that these shared list nodes violate OWL 2 DL remains
  **unverified**. The checks described in the pattern record are needed.
- The [model tests](../../prototype5/tests/test_model.py) and
  [generator tests](../../prototype5/tests/test_generate.py) exercise this
  implementation but do not establish OWL profile compatibility or complete
  record validation.

## References

- [Single authority for list membership across graphs](0004-single-authority-list-membership.md)

## Superseded-by

- [Plate-appearance event variant validation](0011-plate-appearance-event-variants.md)
