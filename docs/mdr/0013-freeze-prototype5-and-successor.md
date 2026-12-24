# Freeze Prototype5 and scope its successor

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

Prototype5 is a runnable model and explorer. Renaming and updating it to
implement later decisions would change the historical baseline. Freezing it
instead preserves that reference while allowing the successor to apply those
decisions independently.

## Decision

Freeze Prototype5 as a historical baseline as of 2026-12-24. Its model,
generators, generated files, UI, specifications, and tests are not changed,
except for documentation stating that it is frozen and fixes needed only to
keep it runnable as it was. It remains runnable with `npm start`. It is a
reference for the successor, not an authority for it. Earlier prototypes
are unaffected.

The standards apply to the successor model in the root `core-model/` once
created. The designs in [0004](0004-single-authority-list-membership.md)
and [0006](0006-model-to-mdr-links.md) through
[0011](0011-plate-appearance-event-variants.md) apply to the successor,
not Prototype5.

Prototype5 keeps its existing `https://baseball-ontology-project.com/prototype5#`
namespace and is not renamed. The successor starts in the version-free
`https://baseball-ontology-project.com/ontology#` namespace selected in
[0005](0005-version-free-model-namespace.md). Its `owl:versionIRI` uses
`https://baseball-ontology-project.com/ontology/<version>`, the pattern
retained from [0012](0012-prototype-version-and-migration.md). Deprecation
under G8 applies from the successor's first release onward.

## Consequences

- Prototype5's mixed publication, current validation entry point, namespace
  and other known nonconformities remain historical behavior, not successor
  requirements. They are documented in the
  [inventory](../migration/PROTOTYPE5-INVENTORY.md), not tracked as
  Prototype5 change issues.
- The successor does not yet exist. Its implementation and verification of
  the referenced designs, versioning, and draft standards remain outstanding;
  its domain scope, version identifier, and lineage policy remain open.
  The inventory contains proposed `model-question` issue text; issue
  creation and tracking locations are **TBD**.
- Historical consequences in 0004 and 0006–0011 describe missing work
  against Prototype5; their designs now apply to the successor instead.
  The old direct-rename decision in 0012 is superseded, while its version-IRI
  pattern is retained. The Prototype5 contracts continue to describe the
  frozen baseline rather than governing the successor.

## References

- [Single authority for list membership across graphs](0004-single-authority-list-membership.md)
- [Version-free model namespace and versioned ontology](0005-version-free-model-namespace.md)
- [Link model elements to decision records](0006-model-to-mdr-links.md)
- [Disjoint variants with explicit validation](0007-exclusive-variant-pattern.md)
- [One laterality concept for batting and pitching](0008-shared-laterality-concept.md)
- [OWL 2 DL ontology with separate shapes](0009-owl-dl-and-separate-shapes.md)
- [Generate enumeration validation in the shapes graph](0010-enumeration-shapes-from-owl.md)
- [Plate-appearance event variant validation](0011-plate-appearance-event-variants.md)
- [Prototype version IRI and pre-release namespace migration](0012-prototype-version-and-migration.md)

## Supersedes

- [Prototype version IRI and pre-release namespace migration](0012-prototype-version-and-migration.md)
