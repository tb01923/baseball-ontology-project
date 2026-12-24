# Prototype5 core model contract and inventory

**Frozen historical baseline:** see [MDR 0013](../../docs/mdr/0013-freeze-prototype5-and-successor.md).

`baseball.ttl` is the current authoritative source. Its model IRIs use
`https://baseball-ontology-project.com/prototype5#`; Prototype4's IRIs are
unchanged and no equivalence between the namespaces is asserted.

## Ownership and provenance

An authoritative fact has one owner. A reference to an existing IRI is not
a second definition; another source may add a distinct fact about that IRI.
For example, one source may own a node's label while another adds a distinct
relationship. Reasserting the same label as another authority duplicates the
fact; asserting a different label where exactly one is required conflicts.

Currently every asserted domain fact is owned by `baseball.ttl`. Identify a
named subject and predicate by its IRI and source file. For a blank-node
expression or RDF list, identify its owner through the named subject,
predicate, and ordered path to it; parser-assigned blank-node identifiers are
not stable provenance. Future composition must retain original source
locations before merging: RDF graphs collapse identical triples and cannot
alone reveal that multiple files asserted the same fact.

| Inventory | Authoritative source |
|---|---|
| Node names, descriptions, layers, attributes, and explicit source relationships | `baseball.ttl`, identified by node IRI |
| Plate-appearance event alternatives | `baseball.ttl`, OWL disjoint union and its shared RDF list |
| Dimensions and their ordered source paths | `baseball.ttl`, identified by dimension IRI |
| Formulas, grain, count outcome property, and unknown-value policies | `baseball.ttl`, identified by node or operation IRI and expression path |
| Five enumerations and their property ranges | `baseball.ttl`, OWL classes and `owl:oneOf` lists |
| Enumeration shape targets and paths | `baseball.ttl`, named SHACL property shapes |

Batting side and pitching hand use the same authored left/right RDF list.
Plate-appearance outcome membership appears once in its OWL enumeration;
there is no independently maintained SHACL list or set of member type
assertions. The generated RDF/XML adds `sh:in` constraints that reference the
OWL lists; generated JSON and RDF/XML are not additional authorities.

## Validation and missing information

The enumeration properties explicitly identify their OWL ranges and SHACL
shape targets. Generated `sh:in` constraints compare RDF terms exactly and
apply when a property is present; missing properties are not rejected. OWL
reasoning has different equality and open-world semantics. Other completeness
requirements are not yet specified.

The event union uses the same class IRIs as the existing model-node metadata.
OWL 2 treats those as distinct class and individual uses of the same IRI.
The source's `sh:xone` references the union's list; publication adds a
`sh:class` constraint for each member and targets each member class. These
are validation structures, not new baseball facts. The source also targets
the parent class and objects of `bb:events` and `bb:decisiveEvent`.

The event list's head is labeled `_:eventVariants` and written with
`rdf:first` and `rdf:rest` so both `owl:disjointUnionOf` and `sh:xone` can
reference the same blank node. Turtle's `( ... )` shorthand creates an
anonymous list without providing a label for its head. These RDF list links
do not describe the order of events in a game.

Validate records against the generated RDF/XML: the authoritative Turtle
alone does not contain all derived validation triples. Each targeted event
must match exactly one alternative, including through `rdfs:subClassOf` in
the data graph. A standalone resource that has neither an event type nor an
event link is not targeted. This checks event classification, not attribute
presence or correctness beyond the existing enumeration shapes. OWL disjoint
union semantics do not require an incomplete record to explicitly identify
an alternative; SHACL validates the available data instead.
OWL 2 RL tooling may not implement `owl:disjointUnionOf`: the installed
`owlrl` reasoner does not derive the parent type from a variant in this
model. Consumers needing that inference require a reasoner supporting the
relevant OWL 2 semantics; the SHACL targets do not depend on that inference.

Missing required metadata, invalid enumeration associations, and missing
count outcome properties fail publication. A deliberately absent optional
formula or dimension collection is not treated as missing required data.
Full output-specific requirements, conflict and duplicate detection across
files, structured diagnostics, and AI-agent prompting belong to later
modules; the current CLI reports errors and exits nonzero.

## Baseline findings and deferred work

- The copied lineage example now uses the modeled `bb:Left` and `bb:Right`
  IRIs and is checked against the generated SHACL constraints.
- Prototype4's implicit count outcome property is explicit in the core
  model. Its unmodeled event-to-count context edges are not generated.
- The inherited formula vocabulary is custom and remains a baseline, not a
  claim that a standard transformation representation has been selected.
  Formal transformation definitions and automatic dimension propagation
  require later specifications.
- Game, plate appearance, event alternatives, enumeration classes, and the
  existing game/event context links now have OWL declarations. Most other
  model-node metadata remains in the inherited vocabulary; this is not a
  complete OWL 2 ontology.
- No multi-file composer, record-completeness validator, live calculator,
  source-specific loader, JSON Schema generator, or provenance engine is
  implemented in this slice.

## Remaining formalization gaps

- Most attributes have labels but no formal property kind, domain, range,
  cardinality, or datatype. Optionality, valid values, and whether event
  attributes apply to particular variants must not be inferred from lists.
- Event sequence ordering, uniqueness, the relationship between the decisive
  event and the event collection, and required context remain descriptive
  rather than enforced. The model does not yet specify enough to impose
  complete-record validation without additional decisions.
- `bb:source`, `bb:attribute`, layers, dimensions, and paths use custom
  metadata. Their relationship to domain-level OWL properties and standard
  lineage or transformation vocabularies is not fully formalized.
- Formulas use custom expression vocabulary, and the generator interprets
  operations and policies. Definitions, unknown propagation, dimension
  propagation, and grain need a standards-first formalization in their
  owning modules; comments and application behavior are not an independent
  semantic contract.
- OWL enumerations constrain membership but do not assert that their named
  values are all different; SHACL's allowed-value check instead compares RDF
  terms. Neither enumeration validation nor the event shape supplies general
  record completeness, conflict detection, or source-specific mappings.
