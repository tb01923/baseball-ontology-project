# Successor validation tooling

Date: 2026-12-24  
Type: implementation  
Status: Superseded  
Decided-by: tb01923

## Context

The successor needs identifiable tools for parsing, OWL profile checking,
reasoning, SHACL validation, and tests. An unspecified toolchain would make
the proposed checks harder to reproduce and review.

## Decision

Use Apache Jena RIOT for parsing; ROBOT for the OWL 2 DL profile check and
for reasoning with HermiT; pySHACL with no inference for validation; and
Python unittest for tests. Pin and record every tool version. These choices
provide a named, reproducible toolchain rather than leaving its components
unspecified.

## Consequences

- The successor does not yet exist; this decision is not yet implemented.
  Implementation and verification: **issue: TBD**.
- Exact versions, commands, checked graphs, and expected reasoner results
  remain open in the [inventory](../migration/PROTOTYPE5-INVENTORY.md#6-establish-graph-validation-and-gate-contracts).
  Verify tool capabilities and command behavior with valid, violating and
  checker-error controls before relying on them. If a selected tool or
  command cannot perform a required check, report the failure and revisit
  the decision rather than claim conformance.
- SHACL validation without inference and OWL reasoning are separate checks;
  neither substitutes for the other's declared contract.

## References

- [OWL 2 DL ontology with separate shapes](0009-owl-dl-and-separate-shapes.md)
- [Generate enumeration validation in the shapes graph](0010-enumeration-shapes-from-owl.md)

## Superseded-by

- [Successor validation tooling](../adr/0000-successor-validation-tooling.md)
