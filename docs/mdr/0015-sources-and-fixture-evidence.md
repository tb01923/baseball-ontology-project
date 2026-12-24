# Sources and fixture evidence

Date: 2026-12-24  
Type: implementation  
Status: Superseded  
Decided-by: tb01923

## Context

The scoped model needs reproducible rule, fixture, and expected-result
evidence. Unversioned sources or results derived only from the implementation
would not establish the same provenance or independent comparison.

## Decision

Use the edition of the Official Baseball Rules applicable to each season in
scope for rule definitions, citing the edition. Use a dated Retrosheet
event-file download for fixture data, recording its download date and file
checksums and using it under Retrosheet's stated terms. Expected values come
from independently published box scores or statistics for the same scope.
These choices identify source versions and independent comparison evidence
rather than relying on an unversioned or self-derived result.

## Consequences

- The successor does not yet exist; this decision is not yet implemented.
  Implementation and verification: **issue: TBD**.
- No edition, download, checksum, usage terms, or expected result has been
  verified by this record. Obtain and check them against the applicable
  sources; if the evidence or terms do not support a case, do not claim it
  verified. Outstanding source work is tracked in the
  [inventory](../migration/PROTOTYPE5-INVENTORY.md#2-select-sources-and-outcome-coverage-for-the-obp-path);
  issue creation is **TBD**.
- The source and independent comparison requirements couple a fixture to its
  season and scope; they do not themselves decide outcome counting rules.

## References

- [Successor analytical scope](0014-successor-analytical-scope.md)

## Superseded-by

- [Rule editions and deferred data-source selection](0026-rule-editions-and-deferred-data-source.md)
