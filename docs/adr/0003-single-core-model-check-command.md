# One command for successor model checks

Date: 2026-12-24

Type: implementation

Status: Decided

Decided-by: tb01923

## Context

The successor checks cover parsing, OWL profile validation, reasoning, and
the control test suite. Requiring contributors or CI to compose separate
commands could omit a check or change their order.

## Decision

Use `python core-model/scripts/check.py` as the single entry point for all
checks. It builds published artifacts, then parses authored and generated
files with RIOT, checks the generated ontology with ROBOT's OWL 2 DL profile
validator, reasons over that ontology with HermiT, and runs the unittest
suite. GitHub Actions runs the same command on pushes and pull requests
affecting `core-model/`. This gives local and CI checks one documented
sequence while preserving the tool choices in
[ADR 0000](0000-successor-validation-tooling.md).

## Consequences

- Any failed command or test returns a nonzero result from the entry point.
- The command's successful controls cover only the stated fixtures and
  current empty model graphs; they do not establish model conformance.
- Reproducible execution depends on the pinned tools and Python requirements
  documented in `core-model/README.md`.

## References

- [Successor validation tooling](0000-successor-validation-tooling.md)
