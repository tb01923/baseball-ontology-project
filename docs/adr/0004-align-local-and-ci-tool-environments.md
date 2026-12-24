# Align local and CI tool environments

Date: 2026-12-24

Type: implementation

Status: Decided

Decided-by: tb01923

## Context

Local checks and CI need comparable tool environments. Different Python
minor versions can behave differently, while requiring the same Java
distribution would unnecessarily constrain local and hosted environments.
This implements the tool choice in
[ADR 0000](0000-successor-validation-tooling.md), which supports the
separate OWL and shapes decisions in MDRs
[0009](../mdr/0009-owl-dl-and-separate-shapes.md) and
[0010](../mdr/0010-enumeration-shapes-from-owl.md).

## Decision

Local checks and CI use the same Python minor version, currently 3.12.
Both use Java major version 21, but the distributions may differ: local
checks use Homebrew OpenJDK and CI uses Azul. Jena RIOT 6.4.0 and ROBOT
1.9.11 are pinned in both environments. This reduces version drift without
requiring identical Java distributions.

CI installs Azul Java through `actions/setup-java`, downloads Jena 6.4.0
from the Apache archive and verifies its SHA-512 before extraction, and
downloads ROBOT 1.9.11 from its pinned GitHub release and checks that the
JAR reports the expected version. Before the model checks, CI prints and
checks the Java, RIOT, and ROBOT versions. The workflow pins its Python
patch version and installs the pinned Python dependencies from
`core-model/requirements.txt`.

## Consequences

- Both environments depend on the specified tools being available; a
  missing or failing required tool must make the check command fail.
- Matching Python minor and Java major versions does not guarantee
  identical behavior across patch versions, distributions, or platforms.
  The local and CI versions actually observed are recorded in the
  [core-model README](../../core-model/README.md).
- The checks and controls cover the documented skeleton and fixtures; this
  decision does not establish full gate or model conformance.

## References

- [Successor validation tooling](0000-successor-validation-tooling.md)
- [One command for successor model checks](0003-single-core-model-check-command.md)
