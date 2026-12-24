# Spec: Core Model Contract — Prototype5 V1

Status: implemented

The [event-variant delta](SPEC-event-variants.md) formalizes the existing
alternatives and their SHACL validation policy.

Module: `core-model-contract` in [capability-map.md](capability-map.md).
This specification builds on the implemented
[Prototype4 model-node structure](../../prototype4/spec/SPEC-model-node-structure.md)
without changing it. It defines the source contract, not the implementations
of the later modules.

## Objective

Establish a single logical source of truth for baseball concepts and their
relationships. Model authors, generator authors, and users of generated
artifacts need integrity, consistency, and lineage without maintaining the
same source fact in multiple places.

The authoritative core can contain one or more complementary files under
`prototype5/core-model/`. Use open standards wherever they meet the
requirements; custom representations and model-specific generator logic are
a last resort when standards fall short. The number of files must serve the
model rather than impose unnecessary duplication. Existing Prototype4
definitions are the starting point, not permission to invent or silently
change baseball facts.

## Standards and representations

- Use RDF as the core information model, Turtle as the primary source-file
  syntax, and OWL 2 to express formal concepts and relationships where it
  fits. Use SHACL for validation constraints. The core model must be usable
  by independent standards-based ontology tools.
- Use `https://baseball-ontology-project.com/prototype5#` as Prototype5's
  namespace. Prototype4 and its existing identifiers remain unchanged.
  Any mappings to other namespaces must not assert unapproved equivalences.
- Define each domain enumeration once in OWL. Derive SHACL allowed-value
  constraints from that authority rather than maintaining a second
  authoritative list. The model must provide the property association and
  validation policy needed for the derivation; a generator must not guess
  them. Other distinct SHACL constraints may be authored where needed.
- OWL enumeration semantics and SHACL term validation are not identical.
  Specify the intended handling of RDF-term equality, missing properties,
  and any additional constraints explicitly rather than assuming an OWL
  enumeration automatically defines the complete validation policy.
- Generators may publish application-specific representations, including
  JSON model views and JSON Schemas that validate those views. These outputs
  are derived artifacts, not sources of new domain facts.

## Current behavior

Prototype4 maintains one Turtle model and generates an explorer projection
and RDF/XML. Its formulas, dimensions, and enumerations capture useful
information, but some count and context behavior is embedded in the
generator. The outcome membership is stated both through outcome types and
an enumeration. A lineage example uses pitching-hand literals that do not
conform to the model's IRI-valued SHACL enumeration.

Prototype4's documented completeness, transformation, and dimension
propagation work remains deferred. RDF/XML is a serialization; its filename
alone does not establish an OWL 2 ontology.

## New behavior

### Baseline and boundaries

- When implementation is approved, copy the Prototype4 baseline into
  `prototype5/`, preserving the Prototype5 specs and excluding virtual
  environments, caches, and other transient files. Do not modify Prototype4
  or earlier prototypes.
- Define the core-model contract and locate its authoritative source under
  `prototype5/core-model/`. Inventory the existing Prototype4 concepts,
  relationships, and facts to identify their authoritative ownership and
  any unresolved duplication or gaps.
- Preserve existing baseball meanings, supported outcomes, formulas,
  dimensions, and intentional unknowns. A representation change must not
  silently introduce or remove baseball concepts or change their meaning.
- Existing generated RDF/XML and explorer JSON remain derived artifacts, not
  additional authorities. Repetition in a generated artifact is acceptable
  when it is traceable to authoritative source information.

### Identity, ownership, and augmentation

- Each authoritative concept has a stable, unambiguous identity. References
  from other facts or files reuse that identity; a reference is not a second
  definition. An augmentation can add a distinct fact about an existing
  concept without redefining that concept.
- Each authoritative semantic fact has one owner. Two files must not
  independently assert the same fact as separate authorities, even if they
  use different representations. Referencing an owned fact or publishing its
  derived representation is not duplication.
- Define how a model author identifies a fact's owner and how source
  locations and identities remain available for later provenance. If
  representations are composed, their original ownership must remain
  distinguishable, including where a merged representation would collapse
  identical statements.
- Define how conflicts, duplicate authoritative facts, and unresolved
  references are represented as contract violations. The later
  `model-validation` module implements comprehensive detection; no automatic
  detector is assumed to recognize every semantically equivalent statement.

### Generated representations and missing information

- Generators may transform and present explicitly modeled facts and
  relationships, but must not create domain entities or relationships,
  including relationships inferred but not explicitly modeled. Structural
  elements needed to represent a view or validation schema are not new
  domain entities or relationships. A later lineage implementation must be
  able to identify the inputs and transformation behind each representation.
- Distinguish an explicitly permitted absence or unknown value from missing
  information required for a requested output. Do not make every optional
  field mandatory merely because an output or node can contain it.
- If required information is absent or ambiguous, the responsible operation
  must raise an exception and identify the affected output, model item, and
  missing or conflicting information. An AI agent handling the exception
  must ask the user how to resolve it rather than invent a domain fact.
  Noninteractive tooling must fail explicitly rather than wait for a prompt
  or produce an apparently complete result.
- Define output-specific requirements as part of the contract; implement
  broader enforcement and agent integration in the modules that own them.

## Commands and structure

The files in `prototype5/spec/` are planning artifacts and must survive the
baseline copy. The initial implementation is expected to retain the copied
`generated/`, `scripts/`, `ui/`, and `tests/` layout while introducing
`core-model/`. Exact file names and the placement of OWL and SHACL content
within `core-model/` remain design decisions subject to the contract above.

After the baseline and its paths have been adapted, the existing verification
workflow can be run from the repository root:

```sh
python3 -m venv prototype5/.venv
prototype5/.venv/bin/python -m pip install -r prototype5/requirements.txt
prototype5/.venv/bin/python prototype5/scripts/generate.py --check
prototype5/.venv/bin/python -m unittest discover -s prototype5/tests -v
node --test prototype5/tests/graph.test.mjs
CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node --test prototype5/tests/browser.test.mjs
```

These are baseline commands to adapt and verify during implementation; they
do not currently exist in Prototype5. The browser test requires Node.js 22 or
later and Chrome. Do not use `npm run end`.

## Style and testing

Follow existing project conventions: meaningful domain names, explicit
relationships, and focused regression tests. This is a conceptual example,
not a required file format:

```text
Concept: Pitch; identity: <stable model identifier>
Fact owned by source A: Pitch is a variant of Plate Appearance Event
Fact owned by source B: Pitch has an additional property
Source B refers to Pitch's identity; it does not redefine Pitch.
```

Test contract examples that distinguish a reference and an augmentation from
a duplicate definition; distinguish unknown or optional information from a
missing requirement; identify conflicting facts and unresolved references;
and describe the provenance needed for a generated representation. Include
the Prototype4 outcome-membership duplication and pitching-hand example
mismatch in the inventory. Demonstrate a single OWL enumeration authority and
the corresponding derived SHACL list, including an explicit property and
validation policy. Preserve existing baseline behavior while later modules
are unimplemented; do not claim those modules are complete based on contract
examples alone.

## Success criteria

1. Prototype5 contains a copied baseline and a documented core-model contract;
   Prototype4 and earlier prototypes are unchanged.
2. The contract defines stable identity, authoritative fact ownership,
   references, augmentation, conflicts, and source-location provenance. It
   permits multiple complementary files, uses RDF, Turtle, OWL 2, and SHACL
   as specified above, and does not require multiple files.
3. The Prototype4 inventory identifies ownership and records missing or
   duplicated source facts without inventing new baseball semantics. The
   outcome-membership and pitching-hand findings are explicitly addressed or
   recorded as unresolved for their owning modules.
4. The contract distinguishes model facts from generated representations and
   prohibits generators from creating domain entities or relationships. OWL
   owns each enumeration; SHACL allowed values are derived using explicitly
   modeled property associations and validation policies.
5. The contract states how output-specific missing requirements, intentional
   absence, exceptions, and AI-agent user prompts differ. It does not claim
   full validation, prompting, or lineage execution before their modules
   implement them.
6. Focused examples demonstrate the ownership and missing-information
   distinctions, and the applicable copied baseline checks pass.

## Boundaries

- **Always:** Preserve prior prototypes and baseball semantics; prefer open
  standards; distinguish source facts from derived outputs; retain the
  approved Prototype5 specs.
- **Ask first:** Changes to baseball meaning or identifier policy; introducing
  dependencies; switching root startup; resolving ambiguous model facts.
- **Never:** Guess missing domain facts, create domain entities or
  relationships in generators, treat generated files as independent
  authorities, or silently duplicate authoritative facts.

## Out of scope (deferred)

- Implementing the multi-file composer: `model-composition`.
- Comprehensive enforcement, automated duplicate/conflict detection, and
  agent exception handling: `model-validation`.
- Full transformation provenance and dimension propagation: `lineage`.
- Replacing or extending generated publications and explorer behavior:
  `artifact-generation`.
- A source-specific loader, live statistics calculator, or pitch-type OPS
  slicing.

## Open questions

- Are mappings to Prototype4 or other namespaces needed? Do not infer
  equivalence.
- Beyond the existing present-values-only enumeration policy, which
  output-specific completeness requirements should be formalized first? Do
  not infer them from optional fields alone.
- Which fact-ownership and source-location representation is appropriate
  across standard and any necessary custom files? Prefer an open standard
  where it meets the requirements.

## References

- [RDF 1.1 Turtle](https://www.w3.org/TR/turtle/)
- [OWL 2 enumeration of individuals](https://www.w3.org/TR/owl2-syntax/#Enumeration_of_Individuals)
- [SHACL allowed values](https://www.w3.org/TR/shacl/#InConstraintComponent)
