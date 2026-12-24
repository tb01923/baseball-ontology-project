# Prototype version IRI and pre-release namespace migration

Date: 2026-12-24  
Type: implementation  
Status: Superseded  
Decided-by: tb01923

## Context

[0005](0005-version-free-model-namespace.md) chooses a version-free term
namespace but leaves the version IRI form and migration handling open.
Keeping prototype identifiers embedded in terms would delay that choice;
retaining deprecated copies for an unreleased prototype would add duplicate
terms without a released vocabulary to preserve.

## Decision

Use `https://baseball-ontology-project.com/ontology/<version>` as the
ontology's `owl:versionIRI`, with the prototype or release identifier as
`<version>`; Prototype5 uses `prototype5`.

Treat Prototype5 as not yet published as a release and rename its existing
term IRIs directly to the version-free namespace, without retaining
deprecated copies. Deprecation under G8 applies from the first release
onward; earlier prototypes keep their namespaces.

## Consequences

- This is not yet implemented: the
  [current model](../../prototype5/core-model/baseball.ttl) uses the
  `prototype5#` namespace and has no `owl:versionIRI`. Namespace migration,
  publication, and verification: **issue: TBD**.
- The decision relies on the user's statement that Prototype5 has not been
  published as a release; release history has not been independently
  verified. Confirm that condition before migration; if it is false, do not
  apply the direct rename without revisiting the decision: **issue: TBD**.
- Renaming affects model references, generated artifacts, and consumers.
  Preserve the intended domain meaning and lineage through the transition.
- The previously open version-IRI and migration questions in 0005 are
  resolved by this record; 0005 remains unchanged.

## References

- [Version-free model namespace and versioned ontology](0005-version-free-model-namespace.md)

## Superseded-by

- [Freeze Prototype5 and scope its successor](0013-freeze-prototype5-and-successor.md)
