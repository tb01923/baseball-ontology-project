# Derive enumeration validation from OWL lists

Date: 2026-12-24 (recorded; original decision date not independently verified)  
Type: implementation  
Status: Superseded

*Draft for review. This describes current behavior, not proof of correctness.*

## Context

Five properties have OWL enumeration ranges and associated SHACL property
shapes. Authoring separate allowed-value lists for validation would duplicate
membership; deriving them from OWL preserves one authority. The
[core-model contract](../../prototype5/spec/SPEC-core-model-contract.md)
requires explicit associations rather than guessing which properties to
validate.

## Decision

For `bb:battingSide`, `bb:pitchingHand`, `bb:outcome`, `bb:pitchOutcome`, and
`bb:pitchType`, the [model](../../prototype5/core-model/baseball.ttl) provides
an OWL range and a `bb:valueShape` association. The
[generator](../../prototype5/scripts/generate.py) adds `sh:in` to each
associated shape in the published graph, referring to its range's `owl:oneOf`
list. This records the shared implementation choice, not separate decisions
about the membership of each enumeration.

## Consequences

- The source shape does not itself contain the derived `sh:in`; record
  validation uses the generated RDF/XML as documented in the
  [core-model README](../../prototype5/core-model/README.md).
- SHACL compares RDF terms for allowed values, while OWL has different
  equality and open-world semantics. The current shapes validate values
  when present and do not establish general record completeness.
- The [model tests](../../prototype5/tests/test_model.py) and
  [generator tests](../../prototype5/tests/test_generate.py) exercise
  derivation and validation but do not establish OWL profile compatibility
  or complete validation of records.

## References

- [Single authority for list membership across graphs](0004-single-authority-list-membership.md)

## Superseded-by

- [Generate enumeration validation in the shapes graph](0010-enumeration-shapes-from-owl.md)
