# Version-free model namespace and versioned ontology

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

Prototype5 currently embeds its prototype version in model term IRIs.
Keeping versions in term identities would require changing those identities
when the ontology evolves; a stable namespace with a separate version IRI
distinguishes identity from publication version. No existing pattern MDR
for namespace selection has been identified.

## Decision

Model terms use `https://baseball-ontology-project.com/ontology#`. The
ontology records its prototype or release using `owl:versionIRI`. Earlier
prototypes retain their existing namespaces. This separates stable term
identity from the version of a published ontology, rather than embedding a
version in every term IRI.

## Consequences

- This is not yet implemented: the
  [Prototype5 model](../../prototype5/core-model/baseball.ttl) currently uses
  `https://baseball-ontology-project.com/prototype5#`. Migration and
  versioning implementation: **issue: TBD**.
- Migration affects model references, generated representations, tests, and
  consumers; it must preserve the identity and lineage required by the
  [Model Standard](../MODEL-STANDARD.md).
- MDR identifiers and model-to-MDR links depend on the same domain. Their
  separate accepted choice has not yet been recorded in an MDR.
- The exact version IRI form and migration handling for existing term IRIs
  remain to be determined: **issue: TBD**.

## References

[]
