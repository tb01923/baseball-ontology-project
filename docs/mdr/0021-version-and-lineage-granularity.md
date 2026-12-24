# Successor version and lineage granularity

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

The successor needs an initial version identifier and a trace boundary.
Coarser lineage can require less metadata but may not identify the inputs to
each output field and displayed claim.

## Decision

Use `0.1.0` as the successor's first version identifier with the
`owl:versionIRI` pattern from [0012](0012-prototype-version-and-migration.md)
as retained by [0013](0013-freeze-prototype5-and-successor.md). Trace
lineage at the level of each output field and displayed claim. This selects
a specific version identifier and a field-and-claim boundary rather than a
coarser trace.

## Consequences

- The successor does not yet exist; this decision is not yet implemented.
  Implementation and verification: **issue: TBD**.
- Trace representation, the publication boundary, compatibility and mapping
  policies, and verification of all required contributions remain open in
  the [inventory](../migration/PROTOTYPE5-INVENTORY.md#7-specify-successor-identity-version-and-lineage).
  If a required input or transformation cannot be traced, do not present
  that lineage as complete.
- The version identifier follows the existing version-free model namespace
  and retained version-IRI pattern; it does not rename Prototype5.

## References

- [Version-free model namespace and versioned ontology](0005-version-free-model-namespace.md)
- [Prototype version IRI and pre-release namespace migration](0012-prototype-version-and-migration.md)
- [Freeze Prototype5 and scope its successor](0013-freeze-prototype5-and-successor.md)
