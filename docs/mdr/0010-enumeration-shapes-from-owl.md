# Generate enumeration validation in the shapes graph

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

Enumerated properties need validation without a separately maintained
allowed-value authority. The model supplies property-to-shape associations;
guessing those associations or independently authoring memberships would
make validation harder to trace and keep consistent.

## Decision

Generate enumeration validation from each property's OWL range into the
shapes graph using its explicit model association. This applies the
[membership authority pattern](0004-single-authority-list-membership.md)
and the [separate-graph decision](0009-owl-dl-and-separate-shapes.md), so
validation follows the OWL authority rather than a second authored list.

## Consequences

- The separate shapes graph is not yet implemented. The
  [current generator](../../prototype5/scripts/generate.py) adds `sh:in`
  to a mixed publication using the OWL list head. Implementation and
  verification: **issue: TBD**.
- OWL equality and SHACL RDF-term matching differ; matching membership does
  not imply identical semantics or require a value to be present.
- A property association and the OWL range must remain aligned. Missing or
  ambiguous associations must not be guessed; verify their validation and
  failure behavior under the
  [core-model contract](../../prototype5/spec/SPEC-core-model-contract.md).

## References

- [Single authority for list membership across graphs](0004-single-authority-list-membership.md)
- [OWL 2 DL ontology with separate shapes](0009-owl-dl-and-separate-shapes.md)

## Supersedes

- [Derive enumeration validation from OWL lists](0003-derive-enumeration-validation.md)
