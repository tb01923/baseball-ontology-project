# Former laterality terms in the successor

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

[0008](0008-shared-laterality-concept.md) chooses one laterality concept but
leaves handling of the former batting-side and pitching-hand class terms
open. Creating those former terms in the successor would preserve additional
identities alongside the chosen concept.

## Decision

In this record, successor `bb:` denotes the version-free namespace selected
in [0005](0005-version-free-model-namespace.md). The successor does not
create `bb:BattingSide` or `bb:PitchingHand`.
Prototype5 keeps them under [0013](0013-freeze-prototype5-and-successor.md);
nothing is migrated. This resolves the former-term choice without changing
the frozen baseline or creating those former successor terms.

## Consequences

- The successor does not yet exist; this decision is not yet implemented.
  Implementation and verification: **issue: TBD**.
- The [0008](0008-shared-laterality-concept.md) Laterality decision remains
  applicable to the successor; side context and missing-value handling
  remain open in the
  [inventory](../migration/PROTOTYPE5-INVENTORY.md#11-resolve-former-laterality-terms-and-side-context).
- Verify the successor does not create the former terms and Prototype5 is
  unchanged. If either check fails, the implementation does not meet this
  decision.

## References

- [Version-free model namespace and versioned ontology](0005-version-free-model-namespace.md)
- [One laterality concept for batting and pitching](0008-shared-laterality-concept.md)
- [Freeze Prototype5 and scope its successor](0013-freeze-prototype5-and-successor.md)
