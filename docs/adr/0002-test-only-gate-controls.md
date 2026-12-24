# Keep gate controls in a separate test namespace

Date: 2026-12-24

Type: implementation

Status: Decided

Decided-by: tb01923

## Context

Gate controls need valid inputs, deliberate violations, and checker-error
cases. Placing these examples in the model namespace or authored graphs
could make controls look like model facts and risk publishing them.

## Decision

Keep all control fixtures and tests under `core-model/tests/` and use a
test-only namespace distinct from the model namespace. These examples are
test data, not domain facts. Assert each SHACL negative result by source
shape, constraint component, focus node, and result path when applicable,
as required by [G3](../MODEL-STANDARD.md#6-acceptance-gates). Exercise
checker-error controls as required by [G9](../MODEL-STANDARD.md#6-acceptance-gates).
This makes the tests explicit about both their isolation and the violations
they intend to detect.

## Consequences

- Test-only SHACL controls do not establish that the empty model shapes
  graph validates domain records.
- `core-model/tests/` remains the only location for test fixtures and
  controls; the authored and generated model graphs contain no control
  individuals, shapes, or rules.
- The selected control tools follow
  [ADR 0000](0000-successor-validation-tooling.md).

## References

- [Successor validation tooling](0000-successor-validation-tooling.md)
- [Model Standard: acceptance gates](../MODEL-STANDARD.md#6-acceptance-gates)
