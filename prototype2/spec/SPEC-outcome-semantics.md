# Spec: Plate Appearance Outcome Semantics — V1

## Objective
Define `PlateAppearanceOutcome` as a rigorous controlled-vocabulary and semantic reference type whose individuals derive the additive components used by OPS.

The module must make outcome meanings inspectable, reusable, and non-duplicative.

## Tech Stack
- OWL 2 DL named individuals
- Functional and cardinality restrictions
- Boolean, integer, and code datatypes
- RDF/XML and Turtle serializations

## Commands
```sh
python3 -c "import rdflib; g=rdflib.Graph().parse('model/baseball.ttl', format='turtle'); assert any(g.triples((rdflib.URIRef('https://baseball-ontology-project.com/ontology/v1/PlateAppearanceOutcome'), rdflib.RDF.type, rdflib.OWL.Class)))"
```

## Project Structure
- Outcome classes and axioms in `model/generated/baseball.owl.rdf` and `model/baseball.ttl`
- `model/examples/outcomes.ttl`
- README table and diagrams in `model/README.md`

## Code Style
Use named outcome individuals and semantic datatypes:

```turtle
bo:Single a bo:PlateAppearanceOutcome ;
    bo:code "SINGLE" ;
    bo:isAtBat true ;
    bo:isHit true ;
    bo:isOnBase true ;
    bo:isInObpDenominator true ;
    bo:totalBases 1 .
```

## Testing Strategy
- Verify required outcome flags and `totalBases` are present.
- Verify named outcomes are explicitly different from one another.
- Verify derived `AtBat`, `Hit`, `OnBaseEvent`, and `OBPDemominatorEvent` classes classify the example individuals correctly in a reasoner.
- Verify no example outcome has conflicting hit/at-bat semantics.

## Boundaries
- Always: use one individual per outcome; distinguish at-bat, hit, on-base, OBP denominator, sacrifice, and total-base semantics.
- Ask first: changing standard baseball scoring definitions or introducing source-specific outcome overrides.
- Never: duplicate outcome semantics as booleans on `PlateAppearance`; infer outcome from the final pitch alone.

## Success Criteria
- Named individuals cover the outcomes in the [domain requirements](../docs/domain-requirements.md), originally listed in the root README, and any agreed omissions are documented.
- `PlateAppearance` can relate to at most one final outcome.
- Outcome semantics support unambiguous hits, at-bats, on-base events, OBP denominator events, sacrifices, and total bases.
- Equivalent source mappings may exist, but the original README's domain semantics take precedence over conflicting prototype examples.

## Out of Scope (Deferred)
- Source-system-specific outcome taxonomies beyond mappings
- Rules engines outside OWL 2
- SHACL constraints

## Open Questions
- Whether catcher-interference is included in V1 or deferred as a source-specific edge case
