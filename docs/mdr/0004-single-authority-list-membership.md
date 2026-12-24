# Single authority for list membership across graphs

Date: 2026-12-24  
Type: pattern  
Status: Decided  
Decided-by: tb01923

## Context

OWL and SHACL may use the same modeled membership for different purposes.
Independently maintained memberships can drift. Sharing an RDF list across
the ontology and validation representations would couple their graphs.

## Decision

Each list's membership has one authority. Within the OWL graph, a list head
may be reused where the declared OWL profile permits it. Between the OWL
graph and the SHACL shapes graph, the generator derives the membership the
shapes need into the shapes graph instead of sharing the list.

This preserves one authority without requiring the ontology and shapes
graphs to share a list; independently authored memberships would risk drift.

## Consequences

- Derived shape membership must retain the intended validation meaning;
  OWL and SHACL do not have identical equality or validation semantics.
- Shared membership couples the consumers to changes in that authority.
  Distinct facts must not be conflated solely because their members coincide.
- Whether a particular OWL head can be reused depends on the declared
  profile. Check the actual ontology graph with an independent profile
  checker; if reuse fails, do not reuse that head and recheck a representation
  that preserves one membership authority.
- Prototype5 does not yet publish separate ontology and shapes graphs:
  its [current model and publication](../../prototype5/core-model/README.md)
  share the event list and publish derived validation in the mixed graph.
  Implementation and verification: **issue: TBD**.
- The [core-model contract](../../prototype5/spec/SPEC-core-model-contract.md)
  requires deriving enumeration validation from OWL; the separate-graph
  publication and its verification remain to be implemented.

## References

[]

## Supersedes

- [Single authority for RDF lists](0000-single-authority-rdf-lists.md)
