# Link model elements to decision records

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

Readers need to connect model elements with the decisions that explain them.
Using an RDF property and stable record identifiers makes those references
usable in the model; an unlinked record or an ad hoc identifier makes the
connection harder to follow. No existing pattern MDR for these links has
been identified.

## Decision

Model-to-MDR links use `rdfs:seeAlso` and the permanent MDR identifiers
`https://baseball-ontology-project.com/mdr/NNNN`, where `NNNN` is the
four-digit record number. This uses a standard reference property and a
consistent identifier instead of a separate custom link convention.

## Consequences

- This is not yet implemented: the
  [Prototype5 model](../../prototype5/core-model/baseball.ttl) does not
  currently contain these model-to-MDR links. Implementation and reference
  verification: **issue: TBD**.
- The links and MDR identifiers depend on the same domain as the model
  namespace chosen in [0005](0005-version-free-model-namespace.md); domain
  changes therefore affect both.
- These links identify explanatory records, not an additional authority for
  domain facts. Identifier dereferencing behavior remains unspecified:
  **issue: TBD**.

## References

[]
