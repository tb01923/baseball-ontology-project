# Explorer metadata and property applicability

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

Prototype5's explorer metadata lists class properties, while OWL domains and
SHACL property shapes have different purposes. Keeping presentation
metadata in the domain ontology or assigning applicability to an
unspecified construct would obscure these boundaries.

## Decision

Publish explorer and presentation metadata in a separate graph, not in the
domain ontology. Property applicability is owned by SHACL node shapes that
target a class and list its property shapes; the explorer reads applicability
from them. This gives applicability an explicit validation-structure owner
while separating presentation metadata from domain facts.

## Consequences

- The successor does not yet exist; this decision is not yet implemented.
  Implementation and verification: **issue: TBD**.
- The precise graphs, relationships to OWL domains, enumeration-shape
  associations, metadata representations, and validation policies remain
  open in the [inventory](../migration/PROTOTYPE5-INVENTORY.md#8-separate-explorer-metadata-from-the-domain-ontology).
  Verify that the explorer reads the intended class-targeted shapes; if it
  cannot, do not claim the displayed applicability is complete.
- This separates explorer metadata from the domain ontology in addition to
  the ontology/shapes separation in [0009](0009-owl-dl-and-separate-shapes.md).
  OWL domain inference and SHACL validation retain their distinct roles.

## References

- [OWL 2 DL ontology with separate shapes](0009-owl-dl-and-separate-shapes.md)
- [Generate enumeration validation in the shapes graph](0010-enumeration-shapes-from-owl.md)
