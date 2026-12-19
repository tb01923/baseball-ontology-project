# Spec: OWL 2 Event Core — V1

## Objective
Create the canonical OWL 2 DL event core for `Player`, `PlateAppearance`, `Pitch`, `Game`, `Team`, `League`, `Location`, `HalfInning`, and `PlayerMembership`.

The primary user is a learner studying rigorous OWL 2 modeling in Protege. The core must demonstrate stable identities, roles derived from event participation, temporal memberships, and explicit bronze event relationships.

## Tech Stack
- OWL 2 DL
- RDF 1.1
- RDF/XML and Turtle serializations
- Namespace: `https://baseball-ontology-project.com/ontology/v1/`
- RDF annotations: `rdfs:`, `skos:`, and `owl:`

## Commands
Expected V1 validation commands:

```sh
python3 -c "import rdflib; g=rdflib.Graph().parse('model/generated/baseball.owl.rdf', format='xml'); print(len(g))"
python3 -c "import rdflib; g=rdflib.Graph().parse('model/baseball.ttl', format='turtle'); print(len(g))"
```

No runtime application command is required in V1.

## Project Structure
- `model/baseball.ttl` — canonical editable ontology source
- `model/generated/baseball.owl.rdf` — generated equivalent RDF/XML publication
- `model/README.md` — model documentation and diagrams
- `model/examples/*.ttl` — Protege-ready demonstration individuals
- `model/validation/` — local ontology and documentation checks

## Code Style
Use PascalCase OWL classes, camelCase properties, and stable namespace-qualified identifiers:

```turtle
bo:PlateAppearance a owl:Class ;
    rdfs:subClassOf bo:Event ,
        [ a owl:Restriction ;
          owl:onProperty bo:batter ;
          owl:qualifiedCardinality "1"^^xsd:nonNegativeInteger ;
          owl:onClass bo:Player ] .
```

Avoid duplicate datatypes, anonymous `xsd:string` flags, and implementation-only fields that can be expressed by classes or relationships.

## Testing Strategy
- Parse both serializations with an RDF parser.
- Import the ontology in a Protege-compatible OWL 2 DL reasoner.
- Confirm every modeled class and property resolves to the declared namespace.
- Verify no OWL 2 DL construct produces consistency or punning errors.
- Add at least two example graphs: one hitter/pitcher plate appearance and one plate appearance containing several pitches.

## Boundaries
- Always: preserve the vocabulary in [domain requirements](../docs/domain-requirements.md), originally listed in the root README, over conflicting prototype examples; distinguish event roles from player kinds; define inverse relationships explicitly; document axioms in Protege annotations.
- Ask first: adding classes absent from the domain requirements; changing the namespace or ontology IRI; adding data sources or external imports.
- Never: use a pitch as the plate-appearance grain; embed mutable membership lists; model hitter or pitcher as separate person kinds.

## Success Criteria
- Every core entity in the domain requirements is declared or justified as represented through a relationship.
- `Hitter` and `Pitcher` are derived roles, not subclasses that replace `Player`.
- `PlateAppearance` has explicit batter, pitcher-of-record, inning, and outcome relationships. An incomplete appearance may have no outcome; a completed appearance has exactly one.
- `Pitch` belongs to exactly one plate appearance and does not redefine that appearance's outcome.
- Temporal `PlayerMembership` records support validity intervals.
- The ontology is OWL 2 DL-consistent and synchronized across RDF/XML and Turtle.

## Out of Scope (Deferred)
- SHACL record validation
- Stadium, scouting, and external tracking-system data
- Browser and JSON-LD projections
- Generic natural-language querying

## Open Questions
- Preferred Protégé reasoner for the learning package
- Whether RDF-star or named graphs are needed for provenance in V1
