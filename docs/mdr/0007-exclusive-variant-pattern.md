# Disjoint variants with explicit validation

Date: 2026-12-24  
Type: pattern  
Status: Decided  
Decided-by: tb01923

## Context

Mutually exclusive variants need both formal meaning and validation of
available data. OWL reasoning alone and SHACL validation alone answer
different questions; relying on only one would leave the other need unmet.

## Decision

Represent mutually exclusive variants as disjoint subclasses of their parent:
OWL states the disjointness, and SHACL requires each parent instance to
belong to exactly one variant. This combines formal disjointness with a check
that the available data identifies exactly one alternative.

OWL's open-world semantics do not require a data record to explicitly
identify which variant applies, even where an OWL disjoint union logically
covers the parent. SHACL checks the available data rather than treating an
unknown alternative as an explicit classification.

## Consequences

- OWL reasoning and SHACL validation need separately documented targets and
  inference expectations; their results are not interchangeable.
- Prototype5 currently applies an OWL disjoint union and SHACL validation
  to event variants, but the separate shape nodes and graphs needed by the
  accepted publication design are not yet implemented: **issue: TBD**.
- Variant membership and its validation representation must remain aligned
  with [0004](0004-single-authority-list-membership.md); changes to the
  alternatives affect both. Check valid, missing, and multiple classifications.

## References

- [Single authority for list membership across graphs](0004-single-authority-list-membership.md)

## Sources

- [Event-variant specification](../../prototype5/spec/SPEC-event-variants.md)
- [OWL disjoint unions](https://www.w3.org/TR/owl2-syntax/#Disjoint_Union_of_Class_Expressions)
- [SHACL exclusive-or](https://www.w3.org/TR/shacl/#XoneConstraintComponent)
