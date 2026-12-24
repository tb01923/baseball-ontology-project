# Published shapes graph as validation entry point

Date: 2026-12-24

Type: implementation

Status: Decided

Decided-by: tb01923

## Context

The successor needs one reproducible validation entry point while ontology
and shapes are separate graphs under
[0009](0009-owl-dl-and-separate-shapes.md). Until shapes are derived under
[0010](0010-enumeration-shapes-from-owl.md), using a different authored graph
as the entry point could validate something other than the published
artifact.

## Decision

Use `core-model/generated/shapes.ttl` as the validation entry point. The
build publishes it by copying `core-model/shapes.ttl` unchanged until shape
derivation begins. This keeps validation tied to the published graph without
claiming that authored and published shapes are independent authorities.

## Consequences

- The current shapes graph is empty; it defines no model constraints and
  validates no domain data.
- Once shapes are derived, the build and controls must verify the derived
  publication and continue using the generated graph as the entry point.
- OWL reasoning and SHACL validation remain separate checks.

## References

- [OWL 2 DL ontology with separate shapes](0009-owl-dl-and-separate-shapes.md)
- [Generate enumeration validation in the shapes graph](0010-enumeration-shapes-from-owl.md)
