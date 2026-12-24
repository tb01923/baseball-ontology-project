# First-slice outcome coverage

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

The first slice needs a declared outcome coverage boundary. Limiting it to
the existing Prototype5 values would leave catcher's interference and an
incomplete appearance unsupported; expanding coverage requires evidence for
each case without assuming how it affects a statistic.

## Decision

Include the existing Prototype5 outcome values, catcher's interference, and
an explicit incomplete-appearance outcome in slice 1, so that neither added
case is treated as unsupported. This expands the stated coverage rather than
leaving those two cases outside it.

This decision does not decide how any outcome counts in any statistic.
Each such treatment requires a cited rule and a verified fixture.

## Consequences

- The successor does not yet exist; this decision is not yet implemented.
  Implementation and verification: **issue: TBD**.
- Outcome definitions, mappings, and statistical treatments need the
  applicable cited source and verified fixture. If evidence is missing or
  fails verification, do not assert the treatment; the remaining questions
  are in the [inventory](../migration/PROTOTYPE5-INVENTORY.md#2-select-sources-and-outcome-coverage-for-the-obp-path).
- How incomplete appearances, missing data, and unknown outcomes are
  represented and related remains open. G4 requires distinguishing
  incomplete cases from missing data.

## References

- [Successor analytical scope](0014-successor-analytical-scope.md)
- [Sources and fixture evidence](0015-sources-and-fixture-evidence.md)
