# Single authority for RDF lists

Date: 2026-12-24 (recorded; original decision date not independently verified)  
Type: pattern  
Status: Superseded  
Decided-by: tb01923

*Draft for review. This pattern does not establish that every list can be
shared across OWL and SHACL.*

## Context

Model facts should have one authoritative source, even when OWL definitions
and SHACL validation both use them. Independently authored copies of a list
can drift. A shared RDF list or a derived validation structure can avoid
maintaining the same membership twice, but OWL and SHACL do not necessarily
interpret the same members in the same way.

`rdf:first` identifies the current list item, like Lisp's `car`; `rdf:rest`
links to the remainder, like `cdr`. Turtle's `( ... )` shorthand represents
the same RDF list structure. An explicitly labeled head lets multiple
statements in the same graph reference that list.

Alternatives include independently authoring each OWL and SHACL list, which
risks drift, or deriving separate validation lists and shapes from one
authoritative definition. The latter preserves one membership authority but
requires explicit mapping and generation.

## Decision

Maintain each authoritative list definition once. When multiple consumers
need the same list members, reuse its head where their semantics and the
applicable OWL profile permit it; otherwise derive the necessary
representation-specific list or shapes from that authority. Derived
validation structures do not become new domain facts.

Use explicit `rdf:first` and `rdf:rest` links when a reusable head needs a
label in Turtle. A single-use `( ... )` collection is an equivalent shorthand
and does not create a second authority by itself. List syntax alone does not
establish ownership, validation, or OWL/SHACL interoperability.

The [model](../../prototype5/core-model/baseball.ttl) and
[generator](../../prototype5/scripts/generate.py) remain authoritative for
what they define; this record explains the pattern rather than replacing them.

## Consequences

- OWL `owl:oneOf` and SHACL `sh:in` have different equality and validation
  semantics, even when they use the same list. An enumeration alone does not
  establish that its named individuals are distinct or require a record to
  contain a value.
- SHACL `sh:xone` expects shapes, not merely a list of class names. Reusing
  a list requires checking what each consumer expects its members to mean.
- Blank-node labels are local to a serialization, not stable provenance
  identifiers. Source ownership and expression paths still need to be
  preserved, especially across files and generated representations.
- A review claimed that Prototype5's shared RDF lists violate OWL 2 DL. That
  claim remains **unverified**: independently check the declared OWL graph
  and mixed OWL/SHACL graph against the chosen profile and test
  interoperability.

## References

[]

## Sources

[Turtle collections](https://www.w3.org/TR/turtle/#collections),
[OWL individual enumerations](https://www.w3.org/TR/owl2-syntax/#Enumeration_of_Individuals),
[OWL disjoint unions](https://www.w3.org/TR/owl2-syntax/#Disjoint_Union_of_Class_Expressions),
[SHACL `sh:in`](https://www.w3.org/TR/shacl/#InConstraintComponent), and
[SHACL `sh:xone`](https://www.w3.org/TR/shacl/#XoneConstraintComponent).

## Superseded-by

- [Single authority for list membership across graphs](0004-single-authority-list-membership.md)
