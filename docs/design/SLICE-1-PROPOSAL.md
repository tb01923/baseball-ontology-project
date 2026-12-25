# Slice 1 successor model: working proposal

**Working proposal only; not an authority for model facts or decisions.**
Nothing here is approved, implemented, or a claim that a check would pass
or that the model conforms to the draft standards. Candidate terms,
cardinalities, constraints, and query sketches below are a concrete basis for
review, not decisions. Alternatives and evidence requests are in section 9.

The [Model Standard](../MODEL-STANDARD.md), [MDR Standard](../MDR-STANDARD.md),
and [ADR Standard](../ADR-STANDARD.md) are drafts. The
[inventory](../migration/PROTOTYPE5-INVENTORY.md#4-proposed-vertical-slices)
sets out the slice boundary; the current
[successor](../../core-model/README.md) contains only a skeleton. Frozen
Prototype5 is a historical reference, not an authority
([MDR 0013](../mdr/0013-freeze-prototype5-and-successor.md)).

In scope are games, players, seasons, plate appearances, outcomes, and
the identity structure needed to describe them. Statistics, evaluation,
datasets, source mappings, events, and pitches are out of scope. Batter and
season are the first-slice dimensions under
[MDR 0019](../mdr/0019-first-slice-dimensions.md); no other dimension is
proposed here. Small synthetic fixtures below are not datasets or
source mappings. The first-slice scope is the 2024 MLB regular season
under [MDR 0014](../mdr/0014-successor-analytical-scope.md); that scope
does not by itself establish the definitions or evidence below.

## 1. Concept overview

An illustrative design has five domain classes: `Game`, `Player`, `Season`,
`PlateAppearance`, and `PlateAppearanceOutcome`. An appearance refers to a
game, a batter, and, when represented, an outcome; a game refers to a season
and a date. An appearance has a source-relative identity consisting of a
qualified external game identifier and appearance sequence. Games and
players may have qualified external identifiers. `ExternalIdentifier` and
`IdentifierScheme` below are candidate identity-support classes, not
baseball domain entities or a chosen source specification.

This is one possible design, not a recommendation to settle the alternatives.
In particular, the appearance identity details, outcome representation,
season representation, and cardinalities need the decisions in section 9.

```mermaid
classDiagram
    PlateAppearance --> Game : game
    PlateAppearance --> Player : batter
    PlateAppearance --> PlateAppearanceOutcome : appearanceOutcome (0..1)
    PlateAppearance --> ExternalIdentifier : identityGameIdentifier
    Game --> Season : season
    Game --> ExternalIdentifier : externalIdentifier
    Player --> ExternalIdentifier : externalIdentifier
    ExternalIdentifier --> IdentifierScheme : identifierScheme
```

The diagram omits literal-valued properties: a game date, a season year,
an appearance sequence, and an external identifier value. It is not a
lineage or source mapping diagram.

## 2. Candidate terms

In this document `bb:` expands to
`https://baseball-ontology-project.com/ontology#` as selected in
[MDR 0005](../mdr/0005-version-free-model-namespace.md); consequently every
`bb:LocalName` in the tables is the complete proposed IRI formed by
appending `LocalName` to that namespace. Prefixes `owl:`, `rdf:`, `rdfs:`,
`sh:`, and `xsd:` have their standard meanings. Links in the **MDRs** column
are the decisions each candidate applies or would refine, not evidence that
the candidate itself has been decided.

**NEEDS SOURCE** means the domain definition and applicable edition still
need evidence, not that the wording below is an authoritative definition.
No rule text or numbers are asserted. Candidate cardinalities describe
validation of submitted records, not OWL existential or uniqueness
entailments. `1` means one value in a complete submitted record; `0..1`
means at most one; `1..*` means one or more. Their validation policies,
including whether partial records should instead be accepted, remain
unresolved under Q7. For Q7, MDR 0023's exactly-one game relationship and
game date and season are existing model decisions, not optional alternatives.

### Classes

Every row proposes `rdf:type owl:Class`; classes do not themselves have
property domains, ranges, or occurrence cardinalities. Their candidate
applicable properties and cardinalities are in the next table and section 3.

| IRI | Label | Candidate definition | Applies or refines |
|---|---|---|---|
| `bb:Game` | Game | A game within the declared scope. **NEEDS SOURCE.** | [0014](../mdr/0014-successor-analytical-scope.md), [0023](../mdr/0023-sample-and-time-context.md), [0024](../mdr/0024-first-slice-entities-and-identifiers.md), [0026](../mdr/0026-rule-editions-and-deferred-data-source.md) |
| `bb:Player` | Player | A player who may be referenced in the batter role. **NEEDS SOURCE.** | [0019](../mdr/0019-first-slice-dimensions.md), [0023](../mdr/0023-sample-and-time-context.md), [0024](../mdr/0024-first-slice-entities-and-identifiers.md), [0026](../mdr/0026-rule-editions-and-deferred-data-source.md) |
| `bb:Season` | Season | A season associated with games in the declared scope. **NEEDS SOURCE.** Entity representation is one candidate under Q2. | [0014](../mdr/0014-successor-analytical-scope.md), [0023](../mdr/0023-sample-and-time-context.md), [0026](../mdr/0026-rule-editions-and-deferred-data-source.md) |
| `bb:PlateAppearance` | Plate appearance | An appearance associated with a batter and a game. **NEEDS SOURCE**, including boundaries and incomplete cases. | [0016](../mdr/0016-first-slice-outcome-coverage.md), [0017](../mdr/0017-appearance-grain-and-identity.md), [0019](../mdr/0019-first-slice-dimensions.md), [0023](../mdr/0023-sample-and-time-context.md), [0026](../mdr/0026-rule-editions-and-deferred-data-source.md) |
| `bb:PlateAppearanceOutcome` | Plate appearance outcome | A category classifying how a plate appearance ended, drawn from a fixed list of values. Overlapping descriptions are resolved by precedence rules applied outside the model. **NEEDS SOURCE** for the categories, their distinctions, and the meaning of incomplete. | [0004](../mdr/0004-single-authority-list-membership.md), [0010](../mdr/0010-enumeration-shapes-from-owl.md), [0016](../mdr/0016-first-slice-outcome-coverage.md), [0026](../mdr/0026-rule-editions-and-deferred-data-source.md) |
| `bb:ExternalIdentifier` | External identifier | A source-neutral pairing of an identifier value with its issuing scheme. This is an identity-support structure, not a source mapping. | [0017](../mdr/0017-appearance-grain-and-identity.md), [0024](../mdr/0024-first-slice-entities-and-identifiers.md) |
| `bb:IdentifierScheme` | Identifier scheme | A resource identifying the scheme in which an external identifier value is issued. Its authority and representation are open under Q4. | [0017](../mdr/0017-appearance-grain-and-identity.md), [0024](../mdr/0024-first-slice-entities-and-identifiers.md) |

### Properties

All domains and ranges are **proposed OWL declarations**, not a claim that
they constrain records. In particular, declaring multiple `rdfs:domain`
values would mean an intersection, not an alternative. The candidate
`externalIdentifier` therefore has **no global domain declaration**;
class-targeted shapes state applicability separately. All domain definitions
and applicability involving baseball require the relevant source evidence.

| Proposed IRI; label | Candidate definition | OWL declaration; proposed domain -> range | Candidate record cardinality | Applies or refines |
|---|---|---|---|---|
| `bb:game`; Game | Game associated with an appearance. **NEEDS SOURCE.** | `owl:ObjectProperty`; `PlateAppearance` -> `Game` | Appearance: `1`; Q7 decides how incomplete submitted records are handled without changing MDR 0023's model relationship | [0017](../mdr/0017-appearance-grain-and-identity.md), [0023](../mdr/0023-sample-and-time-context.md), [0026](../mdr/0026-rule-editions-and-deferred-data-source.md) |
| `bb:batter`; Batter | Player referenced in the batter role for the appearance. **NEEDS SOURCE.** | `owl:ObjectProperty`; `PlateAppearance` -> `Player` | Appearance: candidate `1`; Q7 | [0019](../mdr/0019-first-slice-dimensions.md), [0023](../mdr/0023-sample-and-time-context.md), [0024](../mdr/0024-first-slice-entities-and-identifiers.md) |
| `bb:appearanceOutcome`; Appearance outcome | The outcome category that classified how the appearance ended. **NEEDS SOURCE.** | `owl:ObjectProperty`; `PlateAppearance` -> `PlateAppearanceOutcome` | Appearance: candidate `0..1`; Q1 and Q7 | [0004](../mdr/0004-single-authority-list-membership.md), [0010](../mdr/0010-enumeration-shapes-from-owl.md), [0016](../mdr/0016-first-slice-outcome-coverage.md), [0026](../mdr/0026-rule-editions-and-deferred-data-source.md) |
| `bb:gameDate`; Game date | Date associated with a game. **NEEDS SOURCE**, including postponed, resumed, and multi-day cases. | `owl:DatatypeProperty`; `Game` -> `xsd:date` | Game: candidate `1`; Q7 and Q8 | [0023](../mdr/0023-sample-and-time-context.md), [0026](../mdr/0026-rule-editions-and-deferred-data-source.md) |
| `bb:season`; Season | Season associated with a game. **NEEDS SOURCE.** | `owl:ObjectProperty`; `Game` -> `Season` | Game: candidate `1`; Q2, Q7, Q8 | [0014](../mdr/0014-successor-analytical-scope.md), [0023](../mdr/0023-sample-and-time-context.md) |
| `bb:seasonYear`; Season year | Year identifying a season for the candidate representation. **NEEDS SOURCE** for its relation to the season and scope. | `owl:DatatypeProperty`; `Season` -> `xsd:gYear` | Season: candidate `1`; Q2 and Q8 | [0014](../mdr/0014-successor-analytical-scope.md), [0023](../mdr/0023-sample-and-time-context.md) |
| `bb:externalIdentifier`; External identifier | Qualified external identifier attached to a game or player. | `owl:ObjectProperty`; no global domain -> `ExternalIdentifier` | Game and Player: candidate `1..*` each; Q4 and Q7 | [0017](../mdr/0017-appearance-grain-and-identity.md), [0024](../mdr/0024-first-slice-entities-and-identifiers.md) |
| `bb:identifierScheme`; Identifier scheme | Issuing scheme of a qualified external identifier. | `owl:ObjectProperty`; `ExternalIdentifier` -> `IdentifierScheme` | ExternalIdentifier: candidate `1`; Q4 | [0017](../mdr/0017-appearance-grain-and-identity.md), [0024](../mdr/0024-first-slice-entities-and-identifiers.md) |
| `bb:identifierValue`; Identifier value | Identifier value interpreted only together with its scheme. | `owl:DatatypeProperty`; `ExternalIdentifier` -> `xsd:string` | ExternalIdentifier: candidate `1`; Q4 | [0017](../mdr/0017-appearance-grain-and-identity.md), [0024](../mdr/0024-first-slice-entities-and-identifiers.md) |
| `bb:identityGameIdentifier`; Identity game identifier | The qualified external game identifier used in an appearance's source-relative identity. | `owl:ObjectProperty`; `PlateAppearance` -> `ExternalIdentifier` | Appearance: candidate `1`; Q3 and Q7 | [0017](../mdr/0017-appearance-grain-and-identity.md), [0024](../mdr/0024-first-slice-entities-and-identifiers.md) |
| `bb:appearanceSequence`; Appearance sequence | The appearance's sequence within the game for that identity. **NEEDS SOURCE** for sequence meaning, availability, and stability. | `owl:DatatypeProperty`; `PlateAppearance` -> `xsd:positiveInteger` | Appearance: candidate `1`; Q3 and Q7 | [0017](../mdr/0017-appearance-grain-and-identity.md), [0026](../mdr/0026-rule-editions-and-deferred-data-source.md) |

The datatype, lexical normalization, and uniqueness policy for identifier
values are not decided by MDR 0024. A string here is an illustrative
candidate, not a source format. No property above maps a data specification.
The identifier and sequence choices are coupled: the single identifier and
single sequence shown above would not represent multiple source-specific
identity pairs without further structure.

## 3. Candidate shapes and publication

The following are proposed SHACL structures, not current shapes. Each named
node shape targets its class with `sh:targetClass` and owns the listed
property shapes through `sh:property`, per
[MDR 0022](../mdr/0022-explorer-metadata-and-applicability.md). The names
in the table are proposed `bb:` IRIs, separate from domain class and
property IRIs. The authored shapes and generated shapes remain separate
from the OWL ontology under [MDR 0009](../mdr/0009-owl-dl-and-separate-shapes.md).
The executable entry point would be
`core-model/generated/shapes.ttl` under
[MDR 0027](../mdr/0027-generated-shapes-validation-entry-point.md).

For the candidate complete-record policy, `min` and `max` below mean
`sh:minCount` and `sh:maxCount`; `class C` means `sh:class C`; and
`datatype T` means `sh:datatype T`. An omitted `min` is zero, an omitted
`max` is unbounded. Candidate entity references use `sh:nodeKind sh:IRI`;
this and the mandatory counts are unresolved policy choices. No closed
shape is proposed: an applicability list does not prohibit other properties.

| Node shape and target | Property shape; `sh:path` | Candidate constraints |
|---|---|---|
| `bb:GameShape` -> `bb:Game` | `bb:GameDateShape`; `bb:gameDate` | min 1, max 1, datatype `xsd:date` |
| | `bb:GameSeasonShape`; `bb:season` | min 1, max 1, class `bb:Season`, IRI |
| | `bb:GameExternalIdentifierShape`; `bb:externalIdentifier` | min 1, class `bb:ExternalIdentifier`, IRI |
| `bb:PlayerShape` -> `bb:Player` | `bb:PlayerExternalIdentifierShape`; `bb:externalIdentifier` | min 1, class `bb:ExternalIdentifier`, IRI |
| `bb:SeasonShape` -> `bb:Season` | `bb:SeasonYearShape`; `bb:seasonYear` | min 1, max 1, datatype `xsd:gYear` |
| `bb:PlateAppearanceShape` -> `bb:PlateAppearance` | `bb:AppearanceGameShape`; `bb:game` | min 1, max 1, class `bb:Game`, IRI |
| | `bb:AppearanceBatterShape`; `bb:batter` | min 1, max 1, class `bb:Player`, IRI |
| | `bb:AppearanceOutcomeShape`; `bb:appearanceOutcome` | max 1, class `bb:PlateAppearanceOutcome`, IRI; generated `sh:in` as in section 4 |
| | `bb:AppearanceIdentityGameIdentifierShape`; `bb:identityGameIdentifier` | min 1, max 1, class `bb:ExternalIdentifier`, IRI |
| | `bb:AppearanceSequenceShape`; `bb:appearanceSequence` | min 1, max 1, datatype `xsd:positiveInteger` |
| `bb:PlateAppearanceOutcomeShape` -> `bb:PlateAppearanceOutcome` | None | No property applicability proposed; enumeration membership and targeting require Q1 and Q9. |
| `bb:ExternalIdentifierShape` -> `bb:ExternalIdentifier` | `bb:IdentifierSchemeShape`; `bb:identifierScheme` | min 1, max 1, class `bb:IdentifierScheme`, IRI |
| | `bb:IdentifierValueShape`; `bb:identifierValue` | min 1, max 1, datatype `xsd:string` |
| `bb:IdentifierSchemeShape` -> `bb:IdentifierScheme` | None | No scheme metadata, discovery, or dereference requirement is decided. |

If Q3 chooses the candidate identity contract, an additional
`bb:AppearanceIdentityConsistencyShape` on `PlateAppearance` would check
that `identityGameIdentifier` is one of its `game`'s
`externalIdentifier` values, and a distinct identity-uniqueness constraint
would compare `(scheme, identifier value, sequence)` across submitted
appearances. SHACL-SPARQL or a separate integrity check are alternatives,
not selected machinery; see Q3 and Q9. These checks must not silently merge
records, and their scope and equality policy need explicit decisions.

Shapes are class-targeted; with pySHACL inference set to `none`, a record
without a type may not become a target merely because it looks like a game
or appearance. `sh:class` checks also need the relevant type/subclass
assertions available to validation. Targeting untyped linked nodes or
rejecting unsupported entry nodes is an open contract question (Q9), not
an inference from these tables. OWL domain/range inference and SHACL
validation are distinct; an OWL range is not a missing-value check.

## 4. Outcome coverage and generated validation

[MDR 0016](../mdr/0016-first-slice-outcome-coverage.md) includes the
sixteen Prototype5 outcome values plus catcher's interference and an
explicit incomplete-appearance outcome in slice 1. The proposed names below
use the successor namespace, not Prototype5 IRIs. Labels merely identify
the candidates; **every definition needs an applicable authoritative source
and edition** under [MDR 0026](../mdr/0026-rule-editions-and-deferred-data-source.md).
No statistical treatment follows from inclusion.

| Candidate IRI | Label | Definition |
|---|---|---|
| `bb:Single` | Single | NEEDS SOURCE |
| `bb:Double` | Double | NEEDS SOURCE |
| `bb:Triple` | Triple | NEEDS SOURCE |
| `bb:HomeRun` | Home run | NEEDS SOURCE |
| `bb:Walk` | Walk | NEEDS SOURCE |
| `bb:IntentionalWalk` | Intentional walk | NEEDS SOURCE |
| `bb:HitByPitch` | Hit by pitch | NEEDS SOURCE |
| `bb:SacrificeFly` | Sacrifice fly | NEEDS SOURCE |
| `bb:SacrificeHit` | Sacrifice hit | NEEDS SOURCE |
| `bb:Strikeout` | Strikeout | NEEDS SOURCE |
| `bb:GroundOut` | Ground out | NEEDS SOURCE |
| `bb:FlyOut` | Fly out | NEEDS SOURCE |
| `bb:LineOut` | Line out | NEEDS SOURCE |
| `bb:PopOut` | Pop out | NEEDS SOURCE |
| `bb:FieldersChoice` | Fielder's choice | NEEDS SOURCE |
| `bb:ReachedOnError` | Reached on error | NEEDS SOURCE |
| `bb:CatchersInterference` | Catcher's interference | NEEDS SOURCE |
| `bb:IncompleteAppearance` | Incomplete appearance | NEEDS SOURCE; an outcome value, not a subtype of bb:PlateAppearance, and not automatically the same as a missing or unknown outcome |

**Illustrative individuals alternative:** declare `bb:PlateAppearanceOutcome a owl:Class`
with an `owl:oneOf` list of these 18 named individuals; declare the values
`owl:NamedIndividual` and explicitly state any intended `owl:AllDifferent`
only if Q1 establishes that distinctness. Under
[MDR 0004](../mdr/0004-single-authority-list-membership.md) the OWL list is
the single membership authority. Under
[MDR 0010](../mdr/0010-enumeration-shapes-from-owl.md), a future build would
read `bb:appearanceOutcome`'s explicit OWL range and an **explicit, yet-to-be-decided**
property-to-`bb:AppearanceOutcomeShape` association and validation policy,
then generate an `sh:in` list in the published shapes graph. It must not
guess a missing or ambiguous association, range, or policy, nor author a
second list as authority. The current build copies shapes and does **not**
do this derivation.

**Precedence (proposed, not in the model):** Where more than one value could
describe an appearance, the more specific value takes precedence. The loading
tool applies precedence; it is not represented in the model. The proposed
pairs, each **NEEDS SOURCE** under MDR 0026, are: `bb:FieldersChoice` over
`bb:GroundOut`; `bb:ReachedOnError` over `bb:FieldersChoice` and the out
values; `bb:IntentionalWalk` over `bb:Walk`; `bb:SacrificeFly` over
`bb:FlyOut`; and `bb:SacrificeHit` over `bb:GroundOut`. The loader belongs
to the future mapping slice. The shapes check structure and membership (class,
cardinality, datatype, and the allowed outcome values), but the model cannot
detect a loader that applies precedence incorrectly.

OWL's open-world reasoning and equality are not SHACL's exact RDF-term
membership test. A generated `sh:in` checks only values that are present;
it does not require an outcome, decide unknown handling, or prove that
different IRIs denote different individuals. Q1 and Q7 remain open.
Choosing disjoint subclasses instead would need an explicit way to satisfy
or revise MDR 0010's range-enumeration derivation; it is not assumed to be
a drop-in equivalent.

## 5. Identity and uniqueness

**Illustrative source-neutral contract, contingent on Q3 and Q4:**

1. A game or player is a modeled entity with its own IRI, separate from
   any external identifier. A qualified identifier is a pair
   `(identifierScheme, identifierValue)`, attached by
   `bb:externalIdentifier`. The scheme is a resource; no particular
   issuer, IRI format, identifier syntax, or normalization is chosen.
2. Within the declared comparison scope and after scheme-specific equality
   is decided, two distinct game records claiming the same qualified game
   identifier are reported as a conflict; similarly for player records
   and player identifiers. This is a proposed record-integrity check, not
   an OWL unique-name assumption and not a rule that a game and a player
   necessarily share an identifier namespace. Whether the scheme guarantees
   uniqueness across entity kinds needs evidence.
3. In the candidate appearance representation, the identity tuple is
   `(game identifier scheme, game identifier value, appearance sequence)`.
   A reproducible derivation would use that tuple to assign a stable
   appearance identifier, as MDR 0017 requires; the owner direction under
   Q3 proposes that the appearance's IRI be built from this tuple; that
   direction is not approved, and the exact encoding remains open. The
   identifier referenced by the appearance must be attached to
   its linked game. Within the declared comparison scope, two distinct
   appearance records with the same tuple are reported, not silently
   merged. Missing identity components and conflicting assertions fail
   the complete-record candidate rather than being fabricated. A separate
   partial-record policy remains open.
4. An external game identifier and appearance sequence may identify the
   same real appearance in one source-relative scheme without establishing
   equivalence to a tuple in another scheme. The single-pair candidate
   cannot yet express several source-specific tuples on one appearance:
   Q3 must resolve whether to introduce a separately qualified identity
   assignment or another representation before claiming cross-source
   identity. Never deduplicate across schemes just because literal values
   or sequence numbers match.

[MDR 0017](../mdr/0017-appearance-grain-and-identity.md) decides the
source game identifier plus appearance sequence derivation; the candidate
tuple makes the issuer visible rather than replacing that decision with
an unrelated internal key. The exact derivation, whether sequences are
positive integers, their stability, collision behavior, equality and
normalization are unverified. An OWL `HasKey` may infer equality rather
than reject a duplicate, and an RDF merge may erase duplicate assertions;
neither alone proves source ownership or detects pre-merge conflicts.
Q3 and Q9 must select explicit pre-composition integrity checks and their
scope. Identifier construction, extraction, source-specific fields,
cross-source reconciliation, and provenance of mappings belong to a future
mapping, after that slice starts and its dependencies are complete; no
such mapping is designed or implemented here.

## 6. Time and samples

For the illustrative entity alternative, a `Game` has one `gameDate`
(`xsd:date`) and one `season` link to a `Season` with a `seasonYear`
(`xsd:gYear`). MDR 0023 decides that a game has a date and a season and
that each appearance belongs to exactly one game. The literal datatypes,
the season entity, exact cardinality of date/season assertions in a
complete record, and boundary handling are proposals, not decisions.
No assertion is made that the calendar year of `gameDate` determines the
season, that a date is unique to a game, or that a date fixes a timezone.
**NEEDS SOURCE:** the applicable 2024 rules edition and authoritative
evidence for game date, season membership, and exceptional cases.

At the structural level, a future sample can refer to a batter via
`PlateAppearance -> batter -> Player` and a season via
`PlateAppearance -> game -> Game -> season -> Season`, consistent with
MDRs 0019 and 0023. This proposal does not construct samples, ingest
records, calculate statistics, or define any other dimensions. A season
literal alternative would change the second path and needs Q2.

## 7. Structural competency question sketches

These are **unexecuted sketches** for proposed model structure, not
retrieval of actual game records. Each future test must load synthetic
ontology and shapes fixtures into separate named graphs
`<urn:fixture:ontology>` and `<urn:fixture:shapes>`, respectively. Each
sketch uses this common prefix block:

```sparql
PREFIX bb:   <https://baseball-ontology-project.com/ontology#>
PREFIX rdf:  <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX sh:   <http://www.w3.org/ns/shacl#>
```

Expected results for these structural fixtures must be independently
reviewed against the accepted design and cited external evidence where
required by G4. All seven are **NEEDS SOURCE** for external verification
of the relevant domain or structural claim; a fabricated fixture proves
neither a baseball rule nor G4 conformance.

1. **Which candidate domain classes are declared?** Fixture: an ontology
   graph declaring the five proposed domain classes and an unrelated
   class; compare the five selected declarations with reviewed
   expectations. **NEEDS SOURCE.**

   ```sparql
   SELECT ?class WHERE {
     VALUES ?class { bb:Game bb:Player bb:Season bb:PlateAppearance bb:PlateAppearanceOutcome }
     GRAPH <urn:fixture:ontology> { ?class a owl:Class }
   }
   ```

2. **Which properties connect appearances to game, batter, and outcome,
   and what ranges are declared?** Fixture: those three property
   declarations plus an unrelated property. **NEEDS SOURCE.**

   ```sparql
   SELECT ?property ?range WHERE {
     GRAPH <urn:fixture:ontology> {
       ?property a owl:ObjectProperty ;
                 rdfs:domain bb:PlateAppearance ; rdfs:range ?range .
     }
   }
   ```

3. **Which property paths are applicable to each candidate class?**
   Fixture: the seven class-targeted node shapes and their property
   shapes, including shapes with no properties. **NEEDS SOURCE.**

   ```sparql
   SELECT ?class ?shape ?path WHERE {
     GRAPH <urn:fixture:shapes> {
       ?shape a sh:NodeShape ; sh:targetClass ?class .
       OPTIONAL { ?shape sh:property/sh:path ?path }
     }
   }
   ```

4. **Which outcome individuals belong to the OWL enumeration?** Conditional
   on Q1 selecting individuals. Fixture: an `owl:oneOf` list including
   the 18 candidates and an unrelated individual outside the list.
   **NEEDS SOURCE.**

   ```sparql
   SELECT ?value WHERE {
     GRAPH <urn:fixture:ontology> {
       bb:PlateAppearanceOutcome owl:oneOf/rdf:rest*/rdf:first ?value .
     }
   }
   ```

5. **What are the proposed appearance property counts?** Fixture: the
   appearance node shape and its five property shapes, including optional
   `appearanceOutcome`. **NEEDS SOURCE** for the validation policy and its evidence.

   ```sparql
   SELECT ?path ?min ?max WHERE {
     GRAPH <urn:fixture:shapes> {
       bb:PlateAppearanceShape sh:property ?propertyShape .
       ?propertyShape sh:path ?path .
       OPTIONAL { ?propertyShape sh:minCount ?min }
       OPTIONAL { ?propertyShape sh:maxCount ?max }
     }
   }
   ```

6. **How is a game or player's identifier qualified by scheme?** Fixture:
   the proposed identity-support class/property declarations and the two
   separate applicability shapes for `externalIdentifier`.
   **NEEDS SOURCE** for any external identity claim.

   ```sparql
   SELECT ?ownerClass ?path ?range WHERE {
     GRAPH <urn:fixture:shapes> {
       ?ownerShape sh:targetClass ?ownerClass ;
                   sh:property/sh:path ?path .
       FILTER(?path = bb:externalIdentifier)
     }
     GRAPH <urn:fixture:ontology> { ?path rdfs:range ?range }
   }
   ```

7. **Does the proposed structure distinguish the incomplete category
   from absence of an outcome?** Conditional on Q1/Q7 and their approved
   missing-value policy. Fixture: an ontology enumeration containing the
   incomplete candidate and an outcome property shape with its proposed
   count; no real appearance records. The query exposes structure only,
   not a decision about the meaning of absence. **NEEDS SOURCE.**

   ```sparql
   SELECT ?incomplete ?min ?max WHERE {
     GRAPH <urn:fixture:ontology> {
       bb:PlateAppearanceOutcome owl:oneOf/rdf:rest*/rdf:first ?incomplete .
       FILTER(?incomplete = bb:IncompleteAppearance)
     }
     GRAPH <urn:fixture:shapes> {
       bb:AppearanceOutcomeShape sh:path bb:appearanceOutcome .
       OPTIONAL { bb:AppearanceOutcomeShape sh:minCount ?min }
       OPTIONAL { bb:AppearanceOutcomeShape sh:maxCount ?max }
     }
   }
   ```

## 8. Proposed shape fixture plan

All fixtures below would live under `core-model/tests/`, use a test
namespace distinct from `bb:`, and be hand-written and synthetic. Each
valid fixture explicitly types target nodes and linked values, supplies all
other required properties, and is validated with the **generated** shapes
graph and no inference. Each negative fixture changes one intended
condition while preserving other requirements, unless explicitly testing a
cross-node identity constraint. For each negative, assert in the same
validation result the **source shape**, **constraint component**, and
**focus node**, plus **result path when that result has one** (G3).
`MinCount`, `MaxCount`, `Class`, `NodeKind`, `Datatype`, and `In` below
mean the corresponding `sh:*ConstraintComponent`. Specific constraints
and expected results are conditional on the choices in section 9.

| Candidate shape | Valid control | Isolated invalid fixture and expected specific result |
|---|---|---|
| `GameShape` / `GameDateShape` | Typed game with one valid date and all other required values | Missing date: source `GameDateShape`, `MinCount`, focus game, path `gameDate`; two dates: `MaxCount`; wrong datatype: `Datatype` on same shape/focus/path. |
| `GameShape` / `GameSeasonShape` | One IRI typed `Season` | Missing/two season values: `MinCount`/`MaxCount`; untyped IRI: `Class`; literal: `NodeKind`; source `GameSeasonShape`, focus game, path `season`. |
| `GameShape` / `GameExternalIdentifierShape` | One typed identifier IRI | Missing identifier: `MinCount`; untyped IRI: `Class`; literal: `NodeKind`; source `GameExternalIdentifierShape`, focus game, path `externalIdentifier`. Include two distinct valid identifiers as a separate positive control. |
| `PlayerShape` / `PlayerExternalIdentifierShape` | Typed player with a typed identifier IRI | Missing identifier: `MinCount`; untyped IRI: `Class`; literal: `NodeKind`; source `PlayerExternalIdentifierShape`, focus player, path `externalIdentifier`. Include multiple valid identifiers as a positive control. |
| `SeasonShape` / `SeasonYearShape` | One `xsd:gYear` | Missing/two years: `MinCount`/`MaxCount`; wrong datatype: `Datatype`; source `SeasonYearShape`, focus season, path `seasonYear`. |
| `PlateAppearanceShape` / `AppearanceGameShape` | One typed game IRI | Missing/two games: `MinCount`/`MaxCount`; untyped IRI: `Class`; literal: `NodeKind`; source `AppearanceGameShape`, focus appearance, path `game`. |
| `PlateAppearanceShape` / `AppearanceBatterShape` | One typed player IRI | Missing/two batters: `MinCount`/`MaxCount`; untyped IRI: `Class`; literal: `NodeKind`; source `AppearanceBatterShape`, focus appearance, path `batter`. |
| `PlateAppearanceShape` / `AppearanceOutcomeShape` | One explicitly typed allowed individual, and separately an absent outcome if Q7 permits it | Two outcomes: `MaxCount`; untyped IRI: `Class`; literal: `NodeKind`; a typed but unlisted IRI: generated `In`; source `AppearanceOutcomeShape`, focus appearance, path `appearanceOutcome`. Separately exercise `IncompleteAppearance` and absence without treating them as synonymous. |
| `PlateAppearanceShape` / `AppearanceIdentityGameIdentifierShape` | One typed external-identifier IRI attached to the linked game | Missing/two identifiers: `MinCount`/`MaxCount`; untyped IRI: `Class`; literal: `NodeKind`; source `AppearanceIdentityGameIdentifierShape`, focus appearance, path `identityGameIdentifier`. |
| `PlateAppearanceShape` / `AppearanceSequenceShape` | One `xsd:positiveInteger` sequence | Missing/two sequences: `MinCount`/`MaxCount`; wrong datatype or invalid lexical form: `Datatype`; source `AppearanceSequenceShape`, focus appearance, path `appearanceSequence`. |
| `ExternalIdentifierShape` / `IdentifierSchemeShape` | One typed scheme IRI | Missing/two schemes: `MinCount`/`MaxCount`; untyped IRI: `Class`; literal: `NodeKind`; source `IdentifierSchemeShape`, focus identifier, path `identifierScheme`. |
| `ExternalIdentifierShape` / `IdentifierValueShape` | One `xsd:string` value | Missing/two values: `MinCount`/`MaxCount`; wrong datatype: `Datatype`; source `IdentifierValueShape`, focus identifier, path `identifierValue`. |
| `PlateAppearanceOutcomeShape`, `IdentifierSchemeShape` | Typed outcome or scheme nodes | No property constraint is currently proposed for these shapes, so there is no invented invalid property fixture. If Q1/Q4 adds constraints, add their valid, violating, and checker-error controls and assert exact reports before relying on them. |

If the identity consistency and uniqueness checks are approved, use a
separate valid matching pair and invalid mismatched-game-identifier and
duplicate-tuple fixtures. Assert the selected identity constraint's own
source shape, component, focus node, and result path **if provided by its
chosen report contract**; these cannot be named accurately until the
constraint mechanism is chosen. Test separate schemes with the same value
as distinct unless a decided mapping establishes otherwise. Test a valid
and invalid target that lacks explicit type to expose whether it is
selected; a non-target must not be reported as a validated record.

For each applicable checker, also include a checker-error case. Include an
unrelated SHACL violation in a separate control and prove that it does not
satisfy the expected-result assertion. Check generation from the one OWL
authority, missing and ambiguous associations, generated-versus-authored
shapes, and valid/invalid published graph execution. Run independent OWL 2
DL/profile and reasoner controls, including distinctness/equality if
chosen; no such tests or resulting gate claims are made by this proposal.

## 9. Decisions and evidence needed

Each numbered item is an **open question**, not an MDR or a choice made by
this proposal. `Evidence from you` identifies where the model owner must
provide or confirm authoritative material or decisions; no data
specification is selected here. The inventory's proposed issue text is a
working tracking reference, not proof that an issue exists. Applicable
open model questions must eventually be tracked as `model-question` issues
under the draft Model Standard; this proposal creates none.

1. **Outcome representation and equality.** Should outcomes be individuals
   in an OWL enumeration, disjoint subclasses, or another representation?
   Individuals support MDR 0010's range-to-`sh:in` pattern and exact-term
   validation, but need an explicit distinctness/evolution policy;
   subclasses can express class-level disjointness under
   [0007](../mdr/0007-exclusive-variant-pattern.md), but need a different
   or explicitly bridged enumeration and validation contract. Are all 18
   terms mutually distinct and exclusively assigned? **Requirements:** G1,
   G2, G3, G4, G6. **MDRs:** 0004, 0007, 0009, 0010, 0016, 0026.
   **Evidence from you:** applicable rule edition and verified definitions,
   distinctions, and overlap/coverage evidence. If subclass selection
   cannot satisfy MDR 0010, a user-confirmed new decision superseding or
   revising the affected MDR is needed; do not silently bypass it.
   **Rename note:** `bb:PlateAppearanceOutcome` is a proposed rename.
   MDR 0016 uses "outcome" descriptively; MDRs 0004 and 0010 do not use
   the word. None names `bb:Outcome` or `bb:outcome`, so no text in these
   MDRs needs a textual rename of either IRI. bb:appearanceOutcome is also
   a proposed rename of the property bb:outcome. MDR 0003 names bb:outcome,
   but its status is Superseded (by MDR 0010) and it describes Prototype5,
   so it does not constrain the successor. The inventory's references to
   bb:outcome describe Prototype5 and are not changed. A
   Prototype5-to-successor mapping would need to record this rename.
   Overlaps among the values are resolved by loader precedence (see section 4),
   not by disjoint classes.
   **Owner direction (review; not an MDR or an approved decision):** keep
   one flat list of the 18 values, with bb:HitByPitch replacing
   bb:HitByPitchOutcome and the value IRIs kept in the bb: namespace (see
   the accepted risk in section 10).
2. **Season entity or value.** Should a season be an entity with a year
   property, or a literal value on a game? An entity supports future
   metadata and identity but adds structure; a value is simpler but needs
   an explicit uniqueness and scope contract. **Requirements:** G1, G2,
   G3, G4, G6. **MDRs:** 0014, 0023. **Evidence from you:** authoritative
   season scope, edition, and whether year alone identifies the intended
   season; neither option removes the decided game-to-season meaning.
3. **Appearance identity and uniqueness.** How should the source-game
   identifier plus appearance sequence in MDR 0017 be expressed and
   validated: the single qualified pair in section 5, multiple qualified
   identity-assignment nodes, or another source-neutral mechanism? How is
   the stable appearance identifier reproducibly derived from that
   identity, represented, and kept stable across corrections without
   collisions? Single pairs are simpler but cannot represent multiple
   source-specific tuples; assignments preserve provenance but add
   identity structure. What is the conflict-check scope and when are two
   claims compared?
   A purely internal key *instead of* the decided source-derived identity
   would require a user-confirmed change to MDR 0017, not a mere
   implementation refinement. **Requirements:** G1, G2, G3, G5, G6, G8.
   **MDRs:** 0017, 0021, 0024. **Evidence from you:** authoritative
   guarantees for game identifiers, appearance sequencing, stability,
   collision and corrections when a data specification is selected; do
   not select one in this slice.
   **Owner direction (review; not an MDR):** one source-relative identity
   per appearance is sufficient for slice 1, so the single qualified pair is
   retained and multiple identity-assignment nodes are deferred. The
   appearance IRI is proposed to be built deterministically from the
   identity tuple (scheme, game identifier value, sequence); the encoding
   rule needs specification and tests. Because equal tuples yield the same
   IRI, duplicate records would merge, so the duplicate check must run
   before composition (see Q9). Corrections to a game identifier or
   sequence after release are out of scope for slice 1 and are a known
   limit: a corrected tuple would produce a different IRI, and G8 applies
   from the first release. This direction is not an approved decision. The
   scheme component of the tuple depends on how Q4 represents schemes. If a
   scheme becomes the datatype of skos:notation, the derivation must encode
   that datatype's IRI, and a later change to a scheme IRI would change every
   appearance IRI built from it.
4. **External identifier representation and scheme.** Should a qualified
   identifier use an identity node plus scheme and value, a standard
   external identifier vocabulary, or another representation? Nodes
   preserve qualifiers but add joins; a standard may improve
   interoperability but must support scheme and ownership needs. How are
   issuers identified, and are identifier values equal by RDF term,
   scheme-defined normalization, or another rule? **Requirements:** G2,
   G4, G5, G6. **MDRs:** 0017, 0024. **Evidence from you:** issuer
   authority, identity guarantees, applicable standards and their
   suitability. Game and player entities with external-identifier
   properties remain required by MDR 0024; an alternative that removes
   that choice needs a confirmed new decision.
   **Owner direction (review; not an MDR):** the owner leans toward reusing
   the ADMS identifier pattern (adms:Identifier, adms:identifier,
   skos:notation, dcterms:creator) instead of bb:ExternalIdentifier,
   bb:externalIdentifier and bb:identifierValue. This is not adopted; no
   table, shape, or query has changed. Findings: MDR 0024 names none of the
   current identifier terms and states that identifier property
   representation remains open, so adopting a standard pattern would refine,
   not supersede, it. MDR 0017 is unaffected. G6 requires evidence that
   applicable open standards do not meet a requirement before custom
   representations are adopted. In ADMS the scheme is expressed as the
   datatype of skos:notation; skos:inScheme was suggested in a contributor
   comment on the W3C DXWG mailing list
   (https://lists.w3.org/Archives/Public/public-dxwg-wg/2018Nov/0523.html),
   which is not part of the specification. ADMS treats the scheme as
   optional, while the candidate shapes require exactly one; shapes may
   tighten what a standard leaves optional. The proposal does not yet name
   which ADMS publication (the W3C ADMS Working Group Note or the SEMIC 2.00 release) it
   would follow. How IdentifierScheme and identifierScheme would be
   represented, and whether the ADMS, SKOS and DC terms pass the OWL 2 DL
   check, are unresolved.
5. **Batting side in this slice.** Should the model include a batting-side
   property now or defer it to the later laterality slice? Including it
   exposes recorded context sooner but requires evidence and missing-value
   policy; deferring avoids expanding first-slice scope. It must not be
   introduced as an additional first-slice *dimension*: MDR 0019 selects
   batter and season only. If eventually included, apply
   [0008](../mdr/0008-shared-laterality-concept.md)'s shared `Laterality`,
   `Left`/`Right` and distinctness, and do not create the former successor
   classes prohibited by [0025](../mdr/0025-former-laterality-terms.md).
   **Requirements:** G1, G2, G3, G4, G6. **MDRs:** 0008, 0019, 0025.
   **Evidence from you:** authoritative side-context and change/missing
   cases if inclusion is proposed.
6. **Incomplete, unknown, missing, and unsupported outcomes.** Should
   incomplete appearance be a distinct permitted outcome value as shown,
   a separately modeled state associated with the appearance, or another
   representation preserving MDR 0016's explicit incomplete outcome
   coverage? How are missing, explicitly unknown, and unsupported outcomes
   represented and distinguished? A dedicated state can preserve a
   distinction but adds structure; absence is simple but ambiguous without
   a contract. None implies zero. **Requirements:** G1, G2, G3, G4, G6.
   **MDRs:** 0016, 0017, 0026. **Evidence from you:** applicable rule
   edition and verified examples for incomplete cases; source-specific
   missing-value conventions remain deferred to the mapping slice.
   **Owner direction (review; not an MDR or an approved decision):** keep
   bb:IncompleteAppearance as a value in the outcome list, since MDR 0016
   requires an explicit incomplete-appearance outcome. How missing,
   explicitly unknown, and unsupported outcomes are represented and
   distinguished remains unresolved.
7. **Required versus optional properties and validation modes.** Which
   candidate counts and types in section 3 are required for a complete
   record, optional when absent, or enforced only in a distinct
   partial-record validation mode? Strict shapes reject incomplete
   submissions; partial shapes retain them but require consumers to
   recognize their status. MDR 0023's exactly-one game relationship and
   each game's date and season are already decided at the model level;
   allowing a partial record to omit them must not be described as
   reversing that model decision. **Requirements:** G1, G2, G3, G4, G6.
   **MDRs:** 0016, 0017, 0023, 0024. **Evidence from you:** authoritative
   completeness and absence policies, including how unknown differs from
   omitted and unsupported.
8. **Date and season semantics.** Are `xsd:date` and `xsd:gYear` suitable,
   and how are date, timezone, season membership, resumed or multi-day
   games, and possible corrections represented? Simple literals are
   interoperable but may not express all context; richer time structures
   carry more context but introduce additional choices. Do not equate
   calendar year with season without evidence. **Requirements:** G1, G2,
   G3, G4, G6. **MDRs:** 0014, 0023, 0026. **Evidence from you:**
   authoritative 2024 season and applicable rules edition, plus verified
   edge-case evidence.
9. **Targets, derivation, and integrity mechanisms.** How are class
   targets, linked untyped nodes, explicit property-to-shape associations,
   enumeration derivation, and cross-node uniqueness checked? Class
   targeting is straightforward but misses untyped nodes; additional
   targets improve coverage but need an explicit contract. SHACL-SPARQL
   may express comparisons but needs precise report paths and scopes; a
   separate pre-composition checker can preserve source ownership but adds
   an execution boundary. **Requirements:** G1, G2, G3, G5, G6, G9.
   **MDRs:** 0004, 0009, 0010, 0022, 0027. **Evidence from you:**
   confirmation of validation targets, comparison scope, and how
   multi-source conflicts should be handled; externally verified structural
   expectations are also needed for G4.
10. **Which existing decisions would need superseding?** If the owner
    chooses alternatives inconsistent with an existing decision, should
    a new MDR supersede or refine the affected record? Examples are
    replacing MDR 0017's source-derived appearance identity, discarding
    MDR 0024's game/player external-identifier property, replacing
    MDR 0010's range-derived enumeration contract without a compatible
    bridge, or changing the exactly-one game relationship in MDR 0023.
    Retaining those decisions needs refinements, not automatic
    supersession; no supersession is asserted here. **Requirements:** G1,
    G2, G4, G6, G8 and the MDR Standard. **MDRs:** 0004, 0010, 0017,
    0023, 0024, and whichever others a selected alternative affects.
    **Evidence from you:** the actual decision and confirmation before
    recording any changed decision.
11. **External vocabulary reuse policy.** If terms from an external
    vocabulary (for example ADMS or SKOS) are reused, how do they enter the
    model: imported with owl:imports, referenced and declared locally in the
    ontology, or referenced without declaration? MDR 0009 requires an OWL 2
    DL check and says compatibility was not established. MDR 0006 reuses the
    standard rdfs:seeAlso property, but no MDR or ADR sets a policy for
    importing or reusing third-party vocabularies such as SKOS or ADMS.
    Importing inherits the vocabulary's own OWL DL status; local declaration
    adds maintenance; undeclared references may fail the profile check.
    **Requirements:** G6.
    **MDRs:** 0009, 0024. **Evidence from you:** the policy decision, and a
    profile-check result on a scratch fixture; whether this belongs in an MDR
    or an ADR. **Review note; not an MDR or an approved decision.**

## 10. Conflicts, risks, and unresolved work

- **Existing decisions versus candidates:** the tables deliberately
  illustrate only one side of Q1-Q9. No candidate can override a Decided
  MDR; changes to one need a user-confirmed successor record. In
  particular MDR 0010's enumeration derivation and MDR 0017's
  source-derived appearance identity must not be silently replaced.
- **Coverage versus definition:** MDR 0016 requires the 18 categories, but
  the historical Prototype5 labels are not authoritative definitions.
  MDR 0026 requires the applicable official rules edition; no edition,
  rule text, source-specific mapping, or verified example has been
  supplied here. Outcome overlap and incomplete/unknown meanings remain
  unresolved.
- MDR 0016 requires an explicit incomplete-appearance outcome but does not
  fix the name bb:IncompleteAppearance. The name is this proposal's
  candidate.
- Accepted risk: the outcome value IRIs share the top-level bb: namespace
  and may later clash with other concepts. G8 requires model IRIs to be
  stable and version-free, and from the successor's first release onward,
  terms removed from active use remain present and are marked owl:deprecated
  rather than deleted. G8 does not explicitly address pre-release renames, so
  any rename is best made before the first release.
- **Identity and missing data:** a game can have multiple external
  identifiers. A single appearance identity pair cannot account for
  multiple independent source sequences or automatically establish
  equivalence across schemes. Requiring identifiers, types, and positive
  sequences in every submitted record may exclude partial records; Q3,
  Q4, Q7, and Q9 must resolve the policy without weakening decided
  semantics.
- Known limit: appearance IRIs are proposed to be derived from the
  identity tuple, so a source correction after release would change an
  appearance's IRI. Handling corrections is deferred and out of scope for
  slice 1. **Owner direction (review; not an MDR or an approved decision).**
- **Open-world versus validation:** OWL domain/range and cardinalities do
  not enforce a closed record; different IRIs do not automatically mean
  different individuals. SHACL without inference can miss untyped
  targets, and a merged graph can conceal duplicate source ownership.
  Targeting, equality, pre-composition checks, and actionable reports need
  explicit contracts.
- **Publication and implementation gaps:** the current build only copies
  authored shapes; it does not derive `sh:in`, enforce identity, publish
  RDF/XML, or validate domain data. It has no slice-1 terms or shapes.
  Proposed fixtures and query sketches have not been implemented or
  verified; generated-shapes use and source associations must be tested
  when the model work is authorized.
- **Decisions and tracking:** the eleven questions remain unresolved. The
  [inventory's proposed questions](../migration/PROTOTYPE5-INVENTORY.md#6-proposed-model-question-issues-before-slice-1)
  are not evidence of existing tracking; issue creation is outside this
  task. Deferred issues 12-14 remain deferred and are not decided here.
  No gate enforcement or conformance is claimed.
