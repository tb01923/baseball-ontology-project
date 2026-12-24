# Successor validation tooling

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

The successor needs identifiable tools for parsing, OWL profile checking,
reasoning, SHACL validation, and tests. An unspecified toolchain would make
the proposed checks harder to reproduce and review. This reclassifies the
tool choice recorded in [MDR 0020](../mdr/0020-successor-validation-tooling.md)
without changing it.

## Decision

Use Apache Jena RIOT for parsing; ROBOT for the OWL 2 DL profile check and
for reasoning with HermiT; pySHACL with no inference for validation; and
Python unittest for tests. Pin and record every tool version. These choices
provide a named, reproducible toolchain rather than leaving its components
unspecified. They support the OWL and shapes decisions in
[MDR 0009](../mdr/0009-owl-dl-and-separate-shapes.md) and
[MDR 0010](../mdr/0010-enumeration-shapes-from-owl.md).

## Consequences

- The successor skeleton implements these tool choices. The current versions,
  commands, checked graphs, and scope are documented in the
  [core-model README](../../core-model/README.md); environment alignment is
  recorded in [ADR 0004](0004-align-local-and-ci-tool-environments.md).
- Domain-specific expected reasoner results and broader graph contracts
  remain open in the [inventory](../migration/PROTOTYPE5-INVENTORY.md#6-establish-graph-validation-and-gate-contracts).
  Verify tool capabilities and command behavior with valid, violating and
  checker-error controls before relying on them. If a selected tool or
  command cannot perform a required check, report the failure and revisit
  the decision rather than claim conformance.
- SHACL validation without inference and OWL reasoning are separate checks;
  neither substitutes for the other's declared contract.

## References

- [OWL 2 DL ontology with separate shapes](../mdr/0009-owl-dl-and-separate-shapes.md)
- [Generate enumeration validation in the shapes graph](../mdr/0010-enumeration-shapes-from-owl.md)
- [Successor validation tooling](../mdr/0020-successor-validation-tooling.md)

## Supersedes

- [Successor validation tooling](../mdr/0020-successor-validation-tooling.md)
