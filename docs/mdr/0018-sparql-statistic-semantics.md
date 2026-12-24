# SPARQL statistic evaluation semantics

Date: 2026-12-24  
Type: pattern  
Status: Decided  
Decided-by: tb01923

## Context

Statistics need an executable evaluation contract and explicit handling of
weights and incomplete inputs. A custom formula vocabulary would require
its own evaluation semantics; standard queries instead provide the chosen
contract while still needing tested model-specific policies.

## Decision

SPARQL queries are the evaluation contract for statistics. Weights are
always explicit; there are no default weights. If any appearance in a
sample has an unknown outcome, every statistic that depends on it is
unknown. A zero denominator gives an undefined result, distinct from
unknown. Custom formula vocabulary is not used for evaluation.

The choice uses standard queries for evaluation rather than assigning that
role to a custom formula vocabulary, and makes the stated policies explicit.
It does not decide how any outcome counts in any statistic.

## Consequences

- The successor does not yet exist; this decision is not yet implemented.
  Implementation and verification: **issue: TBD**.
- The concrete queries, representations of unknown and undefined, partial
  inputs, display metadata, and outcome treatments remain open in the
  [inventory](../migration/PROTOTYPE5-INVENTORY.md#4-define-formula-and-unknownundefined-semantics).
  Check each query and its inputs against sourced, independently verified
  fixtures; if verification fails, do not claim the result is established.
- Query and consumer behavior must agree on distinct unknown and undefined
  results, explicit weights, and dependency-sensitive unknown propagation.

## References

- [Appearance grain and identity](0017-appearance-grain-and-identity.md)
