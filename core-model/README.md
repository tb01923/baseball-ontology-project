# Successor core model

The root `core-model/` is the authoritative successor model source. It is
currently a skeleton with **no domain content**: the ontology has only its
header, the authored shapes and explorer graphs are empty, and there are no
classes, properties, individuals, shapes, or rules. This is not a
conformance claim.

## Files and authority

- `ontology.ttl` is the authored OWL ontology source. Its term namespace is
  `https://baseball-ontology-project.com/ontology#`; its version IRI is
  `https://baseball-ontology-project.com/ontology/0.1.0`.
- `shapes.ttl` is the authored shapes graph.
- `explorer.ttl` is the separate explorer and presentation metadata graph.
- `generated/ontology.ttl` and `generated/shapes.ttl` are published copies
  produced by `scripts/build.py`, not independent authorities.
- `generated/shapes.ttl` is the validation entry point. Until shapes are
  derived under [MDR 0010](../docs/mdr/0010-enumeration-shapes-from-owl.md),
  the build copies `shapes.ttl` unchanged.
- `tests/` contains test-only controls, fixtures, and unittest tests. Their
  namespace, `https://baseball-ontology-project.com/test/core-model/`, is
  separate from the model namespace; these are not domain facts.
- `scripts/build.py` publishes the generated copies; `scripts/check.py`
  runs the complete check sequence.
- `requirements.txt` pins pySHACL and RDFLib for this model's Python checks.

## Run

Use Python 3.12 and Java 21 locally, with Jena RIOT 6.4.0 and ROBOT 1.9.11
available on `PATH`. Create a Python 3.12 virtual environment if needed,
install the pinned dependencies, activate it, then run the single check
command from the repository root:

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r core-model/requirements.txt
source .venv/bin/activate
python core-model/scripts/check.py
```

The check command builds outputs and runs, in order:

1. RIOT parses every authored and generated Turtle file.
2. ROBOT checks `generated/ontology.ttl` against OWL 2 DL.
3. ROBOT reasons over `generated/ontology.ttl` with HermiT; inconsistency
   fails the command.
4. Python unittest runs the tool and SHACL control suite.

The GitHub Actions workflow at
[`../.github/workflows/core-model-checks.yml`](../.github/workflows/core-model-checks.yml)
runs the same command for pushes and pull requests that change `core-model/`.
The workflow running does not imply a required branch-protection check.

## Observed tool versions

These are versions observed by running the tools in the current development
environment on 2026-12-24:

| Tool | Observed version |
|---|---|
| Java runtime | Homebrew OpenJDK 21.0.13.1 (2026-11-17) |
| Apache Jena RIOT | 6.4.0 |
| ROBOT | 1.9.11 |
| Python in `.venv` | 3.12.16 |
| pySHACL | 0.30.1 |
| RDFLib | 7.1.4 |

CI uses Azul Java 21.0.13.1, Jena 6.4.0, ROBOT 1.9.11, Python 3.12.16,
and the pinned Python package versions in `requirements.txt`. Local and CI
share the Python 3.12 minor and Java 21 major versions; Java distributions
may differ. CI verifies the Jena archive's SHA-512 and the ROBOT JAR
version and checks all three tool versions before running the checks; see
[ADR 0004](../docs/adr/0004-align-local-and-ci-tool-environments.md).

## Check scope and limits

- **G1:** RIOT checks Turtle syntax for the authored and generated files.
  ROBOT checks the generated ontology against OWL 2 DL and runs HermiT for
  consistency. Test fixtures cover a valid profile, a profile violation,
  a consistent ontology, an inconsistent ontology, parse errors, and
  checker errors. This does not test domain entailment policies, publishing
  RDF/XML, or full OWL semantics.
- **G3:** Test-only SHACL shapes and graphs run through pySHACL with no
  inference. Negative tests assert the expected source shape,
  constraint component, focus node, and result path where applicable; an
  unrelated violation is not accepted as the expected result. The tests
  also exercise the generated shapes graph as the entry point. Because the
  generated graph is empty, this verifies wiring only, not domain
  validation.
- **G9:** Parse, profile, reasoning, and SHACL controls include a passing
  case, a deliberate violation that fails validation, and a checker-error
  case. An isolated control also checks that the check command fails when
  ROBOT exits with an error. These controls cover only the commands and
  fixtures described here; they do not establish that changes cannot
  weaken the checks.

No datasets, source mappings, or statistic evaluation are implemented;
they are deferred as described in the
[Prototype5 inventory](../docs/migration/PROTOTYPE5-INVENTORY.md#4-proposed-vertical-slices).
