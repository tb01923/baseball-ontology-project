# Sample and time context

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

Counts need a reproducible sample and time context. Unspecified sample
boundaries cannot reliably support comparison or lineage.

## Decision

Each plate appearance belongs to exactly one game; each game has a date and
a season. Select a sample by season and batter. This supplies the chosen
time and entity context rather than leaving the first-slice sample
definition implicit.

## Consequences

- The successor does not yet exist; this decision is not yet implemented.
  Implementation and verification: **issue: TBD**.
- Source mapping, date and season representations, data completeness, and
  validation policies remain open in the
  [inventory](../migration/PROTOTYPE5-INVENTORY.md#9-define-sample-and-time-context).
  Verify the game relationship, date and season against the selected source;
  if a required fact is absent or conflicting, do not claim the sample is
  verified.
- The sample uses only the first-slice dimensions; other filters and
  dimensions are not decided by this record.

## References

- [Appearance grain and identity](0017-appearance-grain-and-identity.md)
- [First-slice dimensions](0019-first-slice-dimensions.md)
