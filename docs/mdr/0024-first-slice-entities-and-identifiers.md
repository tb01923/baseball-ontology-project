# First-slice entities and source identifiers

Date: 2026-12-24  
Type: implementation  
Status: Decided  
Decided-by: tb01923

## Context

Games and players can be represented as entities or only by identifier
literals. Entities expose relationships explicitly but require a source
identifier mapping and identity policy.

## Decision

In slice 1, model games and players as entities, each with an
external-identifier property linking to its source identifier. Defer teams
and ballparks. The entity choice makes these first-slice relationships
explicit instead of relying only on unconnected identifier literals.

## Consequences

- The successor does not yet exist; this decision is not yet implemented.
  Implementation and verification: **issue: TBD**.
- Identifier property representation, authority, mapping, uniqueness and
  conflicting identifiers remain open in the
  [inventory](../migration/PROTOTYPE5-INVENTORY.md#10-distinguish-entities-from-identifiers).
  Verify mappings against the selected source; if they cannot be verified,
  do not claim entity identity is established.
- Teams and ballparks are deferred; their eventual representation is not
  decided here.

## References

- [Sources and fixture evidence](0015-sources-and-fixture-evidence.md)
- [Sample and time context](0023-sample-and-time-context.md)
