# Spec: OPS and OPS Against Foundation — V1

## Objective
Create a versioned semantic foundation for OPS and OPS Against that derives all counts from the same `PlateAppearance` grain and outcome semantics.

OPS is grouped by batter; OPS Against is grouped by pitcher-of-record or another explicitly modeled pitcher role. Both must preserve the same dimensions and reconcile to the same bronze events.

## Tech Stack
- OWL 2 DL classes and restrictions
- RDF individuals for count definitions and metric profiles
- RDF/XML and Turtle publication

## Commands
No executable metric engine is required in V1. SPARQL examples may be run with a SPARQL-capable RDF environment:

```sh
python3 -c "import rdflib; g=rdflib.Graph().parse('model/baseball.ttl', format='turtle'); print(sum(1 for _ in g.query('SELECT ?m WHERE { ?m a <https://baseball-ontology-project.com/ontology/v1/Metric> }'))) "
```

## Project Structure
- `model/generated/baseball.owl.rdf`
- `model/baseball.ttl`
- `model/examples/ops.ttl`
- `model/README.md`

## Code Style
Declare a metric profile separately from executable values:

```turtle
bo:OPS a bo:DerivedRatio ;
    bo:groupingPath "batter" ;
    bo:usesMeasure bo:OBP, bo:SLG ;
    bo:formula "OBP + SLG" .
```

## Testing Strategy
- Reasoner-check class restrictions for derived hitter and pitcher classes.
- Confirm OPS and OPS Against reference the same count definitions.
- Provide one example plate-appearance dataset with a known expected hitter and pitcher result.
- Trace every example metric input to plate-appearance outcomes.
- Verify pitcher grouping never changes the plate-appearance grain.

## Boundaries
- Always: preserve one bronze event as one additive outcome; support explicit role/group dimensions; distinguish metric definitions from computed observations.
- Ask first: changing count formulas or grouped accountability roles.
- Never: calculate a metric from pitch count unless a separate metric explicitly defines that grain; duplicate hitter/pitcher outcome logic.

## Success Criteria
- Hits, total bases, at-bats, times on base, OBP denominator, OBP, SLG, and OPS are traceable to outcome semantics.
- OPS Against uses the same count definitions and only changes grouping/accountability.
- One shared plate appearance produces consistent hitter and pitcher contributions.
- Corrections and lineage concepts are represented or clearly defined for downstream bronze-to-gold use.

## Out of Scope (Deferred)
- A production metric engine
- Cache invalidation implementation
- Revenue, betting, or fantasy-specific metrics

## Open Questions
- Whether corrections belong as reified event relationships or named graph metadata
