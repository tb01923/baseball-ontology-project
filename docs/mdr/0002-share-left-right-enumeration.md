# Share the left/right enumeration list

Date: 2026-12-24 (recorded; original decision date not independently verified)  
Type: implementation  
Status: Superseded

*Draft for review. This describes current behavior, not proof of correctness.*

## Context

The [model](../../prototype5/core-model/baseball.ttl) uses left/right values
for both batting side and pitching hand. Independently authored lists could
drift; separate lists with the same members would still give the two OWL
enumerations the same extension.

## Decision

`bb:BattingSide` and `bb:PitchingHand` refer through `owl:oneOf` to the same
`_:leftRight` list. Its explicitly labeled head uses `rdf:first` and
`rdf:rest`, so the membership is authored once. The model remains
authoritative for its actual members and definitions.

## Consequences

- Both classes have the same enumerated extension whether or not the list
  head is shared. Whether that equivalence is intended is not decided here.
- `owl:oneOf` alone does not establish that differently named individuals
  are distinct. SHACL allowed-value checking has different equality
  semantics.
- The [model tests](../../prototype5/tests/test_model.py) check that the
  classes share a list; they do not establish intended class equivalence or
  individual distinctness. The profile and interoperability checks described
  in the pattern record remain outstanding.

## References

- [Single authority for list membership across graphs](0004-single-authority-list-membership.md)

## Superseded-by

- [One laterality concept for batting and pitching](0008-shared-laterality-concept.md)
