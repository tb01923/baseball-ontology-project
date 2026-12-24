# Appearance grain and identity

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

Counting source rows can duplicate an appearance when records are repeated
or joined. A stable appearance identity allows distinct-appearance counts,
but depends on the source game identifier and appearance sequence.

## Decision

Identify a plate appearance by a stable identifier derived from its source:
the source game identifier and the appearance's sequence within the game.
Counts count distinct appearance identifiers rather than source rows.
This fixes the counting grain while requiring a reproducible source mapping.

## Consequences

- The successor does not yet exist; this decision is not yet implemented.
  Implementation and verification: **issue: TBD**.
- Verify the identifier derivation, source sequence, uniqueness and
  stability against the selected data and fixtures. If these conditions fail,
  do not claim stable distinct counts; conflicting or missing source data
  and their handling remain open in the
  [inventory](../migration/PROTOTYPE5-INVENTORY.md#3-specify-grain-completeness-and-record-identity).
- An appearance sequence within a game does not decide the deferred ordering
  or attribution of events within an appearance.

## References

- [Successor analytical scope](0014-successor-analytical-scope.md)
- [Sources and fixture evidence](0015-sources-and-fixture-evidence.md)
