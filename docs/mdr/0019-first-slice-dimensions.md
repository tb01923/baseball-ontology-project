# First-slice dimensions

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

The first slice needs bounded sample dimensions. Including further matchup
dimensions would expand its source, identity, and attribution requirements.

## Decision

Use batter and season as the only dimensions in slice 1. Defer other
dimensions to later slices. This keeps the initial breakdown bounded rather
than treating the broader Prototype5 matchup dimensions as first-slice scope.

## Consequences

- The successor does not yet exist; this decision is not yet implemented.
  Implementation and verification: **issue: TBD**.
- This does not decide later dimensions, their paths, missing-value policies,
  or attribution. Those questions remain in the
  [inventory](../migration/PROTOTYPE5-INVENTORY.md#5-decide-first-slice-dimensions-and-attribution).
- The selected dimensions depend on the sample and source-identity contracts;
  their mappings still need source-backed verification. If verification
  fails, do not claim the resulting samples are established.

## References

- [Successor analytical scope](0014-successor-analytical-scope.md)
- [Appearance grain and identity](0017-appearance-grain-and-identity.md)
