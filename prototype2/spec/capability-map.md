# Capability Map: OWL 2 Baseball Model V1

Status: approved

| Module id | Responsibility | Depends on |
|---|---|---|
| event-core | Define `Player`, `PlateAppearance`, `Pitch`, shared relationships, restrictions, and examples | — |
| outcome-semantics | Define `PlateAppearanceOutcome` individuals and the semantic flags used by OPS | event-core |
| metric-foundation | Define OPS/OPS Against class restrictions and common grouping semantics | event-core, outcome-semantics |
| model-publications | Publish RDF/XML, Turtle, Mermaid documentation, and Protege guidance | event-core, outcome-semantics, metric-foundation |

Build order: event-core → outcome-semantics → metric-foundation → model-publications

The modules share one ontology namespace and version. SHACL and executable metric logic may be documented, but are not implementation dependencies of V1.
