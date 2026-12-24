# Model Standard

**Status: Draft for review; not approved or enforced.**

This standard covers the authoritative model and its generated, validated,
and displayed representations. The model is the sole authority for decided
model facts. The core is one logical source of truth under `core-model/`; it
may contain multiple complementary files. A domain fact describes a domain
entity or relationship; a representation may also contain structural
elements that are not domain facts.

A specification or contract states requirements, including what consumers
may rely on and documented derivation rules; it does not define domain facts.
An MDR records a modeling choice and why it was made; an ADR records an
architecture or engineering choice. The model holds the resulting facts.

Prototype5 is a historical baseline frozen as of 2026-12-24 and a reference,
not an authority, for its successor. Its model, generators, generated files,
UI, specifications, and tests are unchanged except for freeze documentation
and fixes needed only to keep it runnable as it was. It remains runnable with
`npm start`. Its known
nonconformities are documented in the [inventory](migration/PROTOTYPE5-INVENTORY.md),
not tracked as issues, because Prototype5 will not be changed. This standard,
the [MDR Standard](MDR-STANDARD.md), and the [ADR Standard](ADR-STANDARD.md)
apply to the successor in the root `core-model/` once created. Earlier
prototypes are unaffected.

Each proposed requirement marked **MUST** or **MUST NOT** names its
acceptance gate. The gates below specify proposed checks, not existing
commands or claims of enforcement. A gate is not enforced until its method,
scope, and execution point are documented. An automated check also needs a
documented command and must pass valid controls, reject deliberate
violations, and fail on checker errors. Manual review provides evidence only
for the cases reviewed.

## 1. Standards and formal meaning

- [G1] The core **MUST** use RDF, authored primarily in Turtle, and be publishable as RDF/XML.
- [G1] The model **MUST** use OWL 2 for applicable domain semantics and SHACL for validation constraints; its OWL profile, checked graphs, required inference, and claimed reasoner behavior are declared and independently verified.
- [G1] The validation contract **MUST** specify OWL and SHACL expectations separately, including inference, equality, missing values, validation targets, and each supported executable shapes graph; generated shapes have documented and verified derivation and publication requirements.
- [G1] The model **MUST** state intended individual distinctness in enumerations and whether identified class equivalences are intended, and verify the resulting semantics; reused RDF lists and mixed graphs are checked against the declared profile and for interoperability without presuming an outcome.
- [G1] Each domain enumeration's membership **MUST** have one OWL authority; SHACL allowed values are derived using explicitly modeled property associations and validation policy.
- [G1] Extensible taxonomies and validated enumerations **MUST** have explicit identity, evolution, mapping, and validation policies.
- [G6] Before adopting custom vocabulary, representations, or model-specific generator logic, the decision evidence **MUST** document why applicable open standards do not meet the requirement and document the exception.

## 2. Identity, ownership, and integrity

- [G8] Model IRIs **MUST** be stable and version-free; the namespace and versioning choice is recorded in [an MDR](mdr/0005-version-free-model-namespace.md), not prescribed in this standard.
- [G8] Releases **MUST** use `owl:versionIRI`; from the successor's first release onward, terms removed from active use remain present and are marked `owl:deprecated` rather than deleted. Prototype5 is not renamed; the successor starts in the version-free namespace, as recorded in [an MDR](mdr/0013-freeze-prototype5-and-successor.md).
- [G2] References and augmentations **MUST** reuse the identity of the concept they address, without redefining it.
- [G2] Each declared, directly comparable authoritative fact **MUST** have one owner; duplicate assertions from independent authorities and conflicting values for facts declared unique are rejected before composition collapses them.
- [G2, G6] Single authority applies to one fact. Distinct concepts that happen to share members are separate facts; sharing one definition couples their evolution and **MUST** be recorded as intended in an MDR.
- [G2] Ownership and source location **MUST** remain identifiable through composition, including a named owner and expression path for blank nodes and lists rather than parser-assigned labels.
- [G2] References, expression forms, lists, and paths **MUST** be checked against their explicit contracts; unresolved, conflicting, unsupported, or ambiguous required information fails explicitly with the affected output, model item, and problem.
- [G2] For relevant properties, the contract **MUST** distinguish an unknown-policy marker from a permitted record value and specify permitted absence, explicit unknowns, and consumer handling; optional fields do not become mandatory merely because they exist.
- [G2] An interactive AI agent **MUST** ask the user to resolve missing required domain information; noninteractive tooling fails explicitly rather than guessing, waiting for input, or producing an apparently complete result.

## 3. Generators and derived values

- [G5] Generated artifacts and application views **MUST** remain derived representations, not additional authorities for domain meaning.
- [G5] Generators **MUST NOT** create domain entities or relationships, including inferred relationships not explicitly modeled; representation and validation structures remain distinguishable from domain facts.
- [G5] Meaning-affecting defaults, operation semantics, grain, unknown handling, validation policies, and transformation rules **MUST** be documented and tested, not introduced by implementation without that evidence. Documented, tested contract rules may specify behavior, including derivations, but not domain facts, which remain in the authoritative model.
- [G5] Formula operators, operands, grain, default weights, unknown propagation, and undefined results **MUST** have explicit semantics that agree with their implementation, including nested expressions and partial inputs.
- [G6] Before a custom formula vocabulary is accepted, the decision evidence **MUST** show why neither SPARQL nor SHACL-AF meets the requirement.
- [G5] Representations **MUST** preserve the identity and meaning required by their consumers; an omission is not presented as complete, unsupported cases fail visibly, and a hard-coded assumption is not presented as a model fact.

## 4. Domain scope and correctness

- [G4] The supported domain and each included rule **MUST** be scoped and cite an authoritative source and its applicable edition or version; existing code or an unverified review claim alone is not the authority.
- [G4] Applicable property kinds, value types, cardinalities, variant applicability, ordering, uniqueness, and relationships **MUST** be specified with their validation policy; a listed attribute alone does not establish a prohibition elsewhere.
- [G4] Where relevant to the declared scope, the model and validation policy **MUST** distinguish incomplete cases from missing data and preserve distinct aspects and attribution without silently conflating them.
- [G4] Official and analytical views **MUST** be distinguished where relevant, with their grain, dimensions, inclusion and exclusion rules, and treatment of unknown and undefined inputs specified.
- [G4] Unsupported cases **MUST NOT** be silently represented as supported zeroes or as official results.
- [G4] Each documented competency question **MUST** have a query, fixture dataset, and expected result verified against a cited external source; the query result is compared with that expectation.

## 5. Lineage and provenance

- [G5] Factual claims in representations **MUST** trace in both directions to their authoritative inputs and transformations through generators and consuming applications at the granularity documented in an MDR.
- [G5] Each trace **MUST** retain distinct identities, ownership, source location or expression path, relevant model and transformation versions, and all required input contributions.
- [G5] Lineage **MUST** distinguish source facts, formula dependencies, dimension paths, transformations, and presentation structures; it does not invent a domain relationship or present an incomplete dependency graph as complete.

## 6. Acceptance gates

All gates are **proposed and not enforced**. The checks describe how
conformance can be evaluated once their tools, fixtures, and entry points are
decided and implemented; they do not assert that those checks exist today.
Automated checks include a valid control, deliberate violations, and
checker-error handling. Review is required where a check depends on meaning
or sources.

| Gate | Proposed pass condition |
|---|---|
| G1: Standards and semantics | Parse source and publication; check the declared OWL profile and required inferences with independent tools and fixtures. Check equality, equivalence, shared lists, taxonomy and enumeration policies, and every supported executable SHACL graph against its declared contract. |
| G2: Integrity and ownership | Inspect source assertions before composition; exercise unique ownership, identity reuse, blank-node paths, references, expressions, lists, paths, optional and required information, and actionable failures with controls and violations. Review declared property and value policies and intended coupling where distinct concepts share one definition. |
| G3: Validation and test specificity | For each supported shapes graph, check valid and invalid fixtures, required targets, validation policies, and each applicable structural constraint. Verify each negative test identifies the expected violation, not just failure. |
| G4: Domain correctness | Review scope and cited source editions, policy definitions, official versus analytical distinctions, and unsupported and incomplete cases. Execute each competency query over its fixture and compare with its externally verified expected result; include relevant positive and negative cases. |
| G5: Publication and lineage | Reproduce outputs for the same inputs and tool versions; compare published RDF with its source and authorized derived validation structures. Exercise nested formulas and partial inputs, consumer behavior, and traces across all declared representation boundaries; reject unmodeled generated domain entities or relationships and missing or ambiguous required lineage. |
| G6: Model decision evidence | Review whether each decision requiring an MDR or ADR has one and whether each record meets the applicable [MDR](MDR-STANDARD.md#record-quality) or [ADR](ADR-STANDARD.md) quality rules. Review supporting evidence, including required standards comparisons. |
| G7: Conformance and exceptions | Check that known nonconformities have tracked issues linked to tests and, when a decision exists, the relevant decision record; regenerate status from issues and test results and compare it with the published status. Unresolved applicable issues block a conformance claim unless handled by the approved exception process. Check that open model questions are tracked as `model-question` issues. |
| G8: Identity and versioning | Compare releases and the declared namespace policy: validate stable, version-free term IRIs and `owl:versionIRI`, and verify removed terms remain present and deprecated. |
| G9: Gate controls | Run a valid control, an intentional violation, and a checker-error case for each automated gate; review any weakening of a gate or its tests. |

- [G3] A negative test **MUST** assert the specific expected violation; for SHACL, it asserts `sh:sourceShape`, `sh:sourceConstraintComponent`, and `sh:focusNode`, and also `sh:resultPath` when the expected result has one.
- [G9] Each enforced automated gate **MUST** pass the controls described above, and changes that weaken a gate or its tests require review.

## 7. Nonconformities and conformance status

- [G7] Known nonconformities **MUST** be tracked as issues linked to tests and, when a decision exists, the relevant decision record; an applicable unresolved issue prevents a conformance claim unless handled by the approved exception process.
- [G7] Conformance status **MUST** be generated from tracked issues and test results, not maintained by hand.
- [G7] Conflicts between this standard and applicable existing contracts **MUST** be surfaced for resolution rather than silently choosing a weaker requirement.

## 8. Model decision records

- [G6] Significant modeling decisions **MUST** be recorded as MDRs following the [MDR Standard](MDR-STANDARD.md), including choices about model meaning, semantics, identity, integrity, validation policy, representation, publication, and lineage.
- [G6] Significant architecture and engineering choices **MUST** be recorded as ADRs following the [ADR Standard](ADR-STANDARD.md), including choices about tools, repository layout, build and test organization, CI, and runtime environments. The requirements these choices satisfy remain in this standard.
- [G6] A design choice with real alternatives embedded in a specification or contract **MUST** have a decision record, an MDR for a modeling choice or an ADR for an engineering choice, and that specification or contract links to it.

The following model-impacting decisions require an MDR:

- Interpreting an external rule or data specification.
- Adding or changing a domain concept or relationship when meaningful
  alternatives exist.
- Changing enumeration or taxonomy policy, unknown or undefined semantics,
  formula semantics, cardinality, identity, or IRI policy.
- Choosing the OWL profile or validation entry point.
- Choosing lineage granularity, exception handling, or versioning when the
  choice affects the model.
- Recording an exception to this standard.
- Deprecating a term.

An MDR is not required solely for labels and comments, adding a value under
an already-recorded taxonomy policy, or refactoring shown by tests to leave
semantics unchanged.

An MDR records a decision once made. Until then, an open model question is
tracked outside `docs/mdr/` as an issue labeled `model-question`.

Model requirements for authoritative sources and their editions or versions,
tests, positive and negative examples, and verification remain in force. An
MDR or ADR may link to that evidence, but a decision record alone does not
satisfy those requirements. The model and relevant code or configuration remain
authoritative for what they define; a decision record explains a decision and
does not replace them.

- [G7] An exception **MUST NOT** be treated as in effect until approved by the model owner, tb01923. Recording it in an MDR does not by itself approve it; the owner's approval is shown in the exception MDR.
- [G2] Model elements MAY link to MDRs; such links **MUST** follow the [recorded link decision](mdr/0006-model-to-mdr-links.md), and unresolved links are subject to the existing reference requirement.
- [G6] Tooling, validation entry points, lineage granularity, exception handling, and namespace and versioning choices **MUST** be decided before their related gates are enforced; modeling choices require an MDR and engineering choices require an ADR before enforcement.

Only minor choices that are neither significant modeling nor engineering
decisions are recorded in the issue or pull request that makes them, rather
than in a decision record.

## 9. Requirements pending a gate

These remain proposed expectations rather than testable universal guarantees:

- The model SHOULD express all known, relevant meaning as formally and
  unambiguously as applicable standards permit; labels and comments should
  not substitute for an available formal representation. A gate for
  completeness and suitability of formalization remains to be defined.
- Every semantic fact SHOULD have one owner even when equivalent statements
  use different representations. Detection beyond declared and directly
  comparable assertions needs a defined gate; a merged graph alone cannot
  establish prior ownership.
- Tests and review SHOULD expose all material domain and lineage gaps, not
  only the cases in the current inventory. A gate establishing completeness
  across unenumerated cases remains to be defined.

## 10. Open questions

Open model questions are tracked as described in section 8.

## Appendix: Rationale

OWL reasoning and SHACL validation answer different questions; serialization
alone does not establish either complete OWL semantics or an executable
validation policy. Sharing lists or combining graphs is not assumed to be
valid or invalid without a check against the actual graphs and profile.

Preserving ownership before merging prevents graph deduplication from hiding
multiple authorities. Structural publication details are not domain facts,
and a trace of a representation is not permission to invent a relationship.
The appropriate lineage granularity, including whether it reaches individual
fields, displayed claims, records, or computed values, remains an MDR choice.

Competency fixtures provide reproducible evidence for reviewed cases, not a
proof that all domain rules or semantic duplicates have been discovered.
Sources, examples, and expected values need independent review; code cannot
establish its own domain correctness merely by agreeing with its tests.

## References

- [RDF 1.1 Concepts](https://www.w3.org/TR/rdf11-concepts/)
- [RDF 1.1 Turtle](https://www.w3.org/TR/turtle/)
- [RDF 1.1 XML Syntax](https://www.w3.org/TR/rdf-syntax-grammar/)
- [OWL 2 Structural Specification](https://www.w3.org/TR/owl2-syntax/)
- [OWL 2 Mapping to RDF Graphs](https://www.w3.org/TR/owl2-mapping-to-rdf/)
- [SHACL](https://www.w3.org/TR/shacl/)
- [SPARQL 1.1 Query](https://www.w3.org/TR/sparql11-query/)
- [SHACL Advanced Features](https://www.w3.org/TR/shacl-af/)
- [SKOS Reference](https://www.w3.org/TR/skos-reference/)
