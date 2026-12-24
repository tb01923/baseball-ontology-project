# One laterality concept for batting and pitching

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

The current model has separate batting-side and pitching-hand classes with
the same left/right membership. Treating them as separate enumerations with
coincidentally identical members couples their evolution and leaves their
intended equivalence unclear.

## Decision

Use one concept, `bb:Laterality`, with members `bb:Left` and `bb:Right`,
declared distinct with `owl:AllDifferent`. It is the range of both
`bb:battingSide` and `bb:pitchingHand`. This represents the shared concept
once rather than coupling two separately defined concepts.

A player's batting profile, including switch batting, is a different concept
and is outside this decision. An unknown side follows the unknown policy; it
is not a third laterality member.

## Consequences

- This is not yet implemented: the [current model](../../prototype5/core-model/baseball.ttl)
  uses `bb:BattingSide` and `bb:PitchingHand` as separate classes and does
  not declare their values distinct. Implementation and verification:
  **issue: TBD**.
- Both properties now intentionally depend on the same concept; changing
  its membership affects both. Verify the distinctness and the separate
  handling of unknown values without assuming a complete-record policy.
- The handling of the former class terms during this concept change remains
  to be decided: **issue: TBD**. The pre-release namespace migration is
  recorded separately in [0012](0012-prototype-version-and-migration.md).

## References

- [Single authority for list membership across graphs](0004-single-authority-list-membership.md)

## Supersedes

- [Share the left/right enumeration list](0002-share-left-right-enumeration.md)
