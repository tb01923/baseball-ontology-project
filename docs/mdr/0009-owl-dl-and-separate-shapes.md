# OWL 2 DL ontology with separate shapes

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

An ontology and validation shapes have different purposes. Publishing them
in a mixed graph makes their boundaries and profile checking harder to
evaluate. The alternative is to publish separate graphs with explicit
validation nodes and check the ontology against its chosen OWL profile.

## Decision

Check the ontology against OWL 2 DL and publish the ontology and SHACL
shapes as separate graphs. Shapes are separate nodes, not domain class IRIs;
for example, a shape may use `sh:class bb:Pitch`. Apply the membership
authority pattern in [0004](0004-single-authority-list-membership.md).

This makes the ontology's profile boundary and the validation structures
explicit instead of relying on one mixed publication.

## Consequences

- This is not yet implemented: the
  [current publication](../../prototype5/core-model/README.md) is a mixed
  RDF/XML graph and uses class IRIs as event shape nodes. Separate graph
  publication and shape-node implementation: **issue: TBD**.
- OWL 2 DL compatibility has not been established. Independently check the
  actual ontology graph and exercise valid and invalid controls; if it fails,
  correct the ontology or representation and rerun the check rather than
  claiming compliance. Profile verification: **issue: TBD**.
- The current validation entry point remains the generated RDF/XML until a
  replacement is implemented. Its eventual transition and consumer
  compatibility require verification: **issue: TBD**.

## References

- [Single authority for list membership across graphs](0004-single-authority-list-membership.md)
