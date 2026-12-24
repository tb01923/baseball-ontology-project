# Rule editions and deferred data-source selection

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

The successor needs authoritative, season-appropriate rule definitions, but
its dataset data specification has not been chosen. Selecting a particular
dataset now would commit to a source before that choice is made.

## Decision

Rule definitions cite the edition of the Official Baseball Rules applicable
to each season in scope. The data specification for datasets is not yet
chosen. Expected values for statistics are decided with the statistics
slice. This retains the rule-edition requirement while leaving the dataset
source and statistical expected-value choice open.

This supersedes [0015](0015-sources-and-fixture-evidence.md), including its
choice of a Retrosheet event-file download as the fixture data source.

## Consequences

- The successor does not yet exist; this decision is not yet implemented.
  Implementation and verification: **issue: TBD**.
- The Retrosheet-specific download date, checksum, and usage-term provisions
  and the choice of independently published box scores or statistics for
  expected statistical values are no longer established by 0015. Source
  selection, source-specific provenance, usage terms, and statistical
  expected values remain to be decided; tracking is described in the
  [inventory](../migration/PROTOTYPE5-INVENTORY.md#4-proposed-vertical-slices),
  and issue creation is **TBD**.
- The [Model Standard](../MODEL-STANDARD.md) remains unchanged: its G4
  requirements for cited authoritative sources, applicable editions, and
  externally verified expected results for competency questions still apply.
  No rule edition or expected result is verified by this record. Check each
  applicable source and edition; if evidence is missing or fails review, do
  not claim that rule or result is verified.
- Existing records [0016](0016-first-slice-outcome-coverage.md),
  [0017](0017-appearance-grain-and-identity.md), and
  [0024](0024-first-slice-entities-and-identifiers.md) reference 0015;
  its superseded source choice must not be treated as current.

## References

- [Successor analytical scope](0014-successor-analytical-scope.md)
- [Sources and fixture evidence](0015-sources-and-fixture-evidence.md)

## Supersedes

- [Sources and fixture evidence](0015-sources-and-fixture-evidence.md)
