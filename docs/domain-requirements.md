# Baseball domain requirements and examples

These are the project's original domain examples and proposed requirements. They are not a complete or authoritative description of the current ontology, and some describe future behavior. See the [model README](../model/README.md) and [ontology source](../model/baseball.ttl) for what exists today.

## Immediate Considerations

These two decisions should be resolved before expanding the prototype into a production system.

### 1. Ontology Representation

Use OWL 2 and RDF as the canonical semantic representation, with a small executable metric profile layered on top.

- **OWL 2/RDF:** Author entity types, roles, relationships, reference values, dimensions, class restrictions, and ontology versions.
- **SHACL:** Validate bronze records, required relationships, controlled vocabularies, cardinalities, and record-level invariants.
- **JSON-LD:** Provide browser and API serialization for ontology-backed objects.
- **Protégé:** Use it for ontology authoring and review, not as an execution engine.
- **Executable metric profile:** Represent count filters, SUM expressions, RATIO expressions, units, dimensions, cache behavior, and lineage in a versioned graph or DSL. JSON can be a generated executable projection of this profile; it should not become a second hand-maintained ontology.
- **SPARQL:** Use for ontology and lineage queries when appropriate, but keep the metric engine responsible for pushdown, aggregation, and caching.

OWL is well suited to defining the meaning of classes and relationships. SHACL is better suited to validating whether a bronze record conforms. The metric graph should declare executable formulas that are generated from or validated against the OWL model, not maintained as an independent copy of the same definitions.

Do not start with generic natural-language querying or a complete enterprise ontology. Start with a versioned ontology package containing one domain and two paired metrics: OPS and OPS Against. Require every metric to prove lineage back to the same bronze event records.

### 2. Hydrate the Ontology for OPS and OPS Against

Model OPS and OPS Against simultaneously so hitter and pitcher views come from the same grain, identities, game context, and event outcomes. The primary bronze events should remain `PlateAppearance` and `Pitch`; `Player`, `Team`, `League`, `Location`, and `Game` are shared entities.

Use this naming convention for machine-readable ontology terms:

- OWL/RDF class names use `PascalCase`, such as `PlayerMembership`.
- Attributes and object properties use `camelCase`, such as `effectiveStart` and `pitcherOfRecord`.
- IDs use a stable, namespace-qualified value, such as `mlbam:123456` or an internal UUID.
- Display text and documentation headings use normal prose.

#### `Player`

Recommended attributes:

- `stablePlayerId`
- `displayName`
- `bats`: `{left | right | switch}`
- `throws`: `{left | right | switch}`
- `sourceSystemIds`: `[{ sourceSystem, id }]`
- `effectiveStart` and `effectiveEnd` for identity or role facts that change over time
- `provenanceMetadata`

A hitter and pitcher should be roles, not separate kinds of player. The ontology should derive them from participation in plate appearances or pitches.

#### `League`

Recommended attributes:

- `stableLeagueId`
- `name`: `{american, national, other}`
- `abbreviation`
- `leagueLevel`: `{major | minor | independent | international | ...}`
- `effectiveStart` and `effectiveEnd`
- `sourceSystemIds`: `[{ sourceSystem, id }]`
- `provenanceMetadata`

A league is a record because it has stable identity, names, provenance, relationships, and a historical validity interval. It should not be represented only as a string or an American/National-style enumeration.

#### `Location`

Recommended attributes:

- `stableLocationId`
- `name`
- `city`
- `region`
- `country`
- `postalCode`
- `latitude` and `longitude`
- `effectiveStart` and `effectiveEnd`
- `sourceSystemIds`: `[{ sourceSystem, id }]`
- `provenanceMetadata`

A location is a record because it can be reused by teams, ballparks, games, and future facilities. It has its own identity and may change names or boundaries over time. Do not encode a location as `{state, city, zip}` inside a team record.

#### `Team`

Recommended attributes:

- `stableTeamId`
- `name`
- `leagueId`
- `locationId`
- `players`: `[{ playerId, effectiveStart, effectiveEnd }]`
- `sourceSystemIds`: `[{ sourceSystem, id }]`
- `provenanceMetadata`

Model team membership as a relationship or `PlayerMembership` event rather than an embedded mutable list when source provenance or multiple overlapping memberships must be retained. A player may belong to a minor-league and major-league team, or move between teams over time. `effectiveStart` and `effectiveEnd` are the validity interval of the membership, not the time the platform observed a source record.

#### `Game`

Recommended attributes:

- `stableGameId`
- `gameDate`
- `scheduledSeason`
- `leagueId` and `level`
- `gameType`: `{regularSeason | postseason | exhibition | ...}`
- `homeTeamId`
- `awayTeamId`
- `homeLocationId`
- `status`: `{scheduled | inProgress | final | cacnelled | suspended}`
- `scheduledStartTime`, `effectiveStartTime`, and `effectiveEndTime`
- `sourceSystemIds`: `[{ sourceSystem, id }]`
- `provenanceMetadata`

#### `PlateAppearance`

A plate appearance is one batter turn with a single final outcome. It is the bronze grain used by OPS and OPS Against.

Recommended record attributes:

- `stablePlateAppearanceId`
- `gameId`
- `halfInningId`
- `batterId`
- `pitcherOfRecordId`
- `battingTeamId`
- `fieldingTeamId`
- `plateAppearanceNumberInGame`
- `inning`
- `isTop`
- `outsBefore`
- `batterSide`
- `pitcherSide`
- `plateAppearanceOutcomeId`
- `sourceEventTime`
- `observedAt`
- `correctedAt`
- `sourceSystemIds`: `[{ sourceSystem, id }]`
- `provenanceMetadata` and `correctionMetadata`

The `plateAppearanceOutcomeId` is a reference to `PlateAppearanceOutcome`, not a duplicate set of boolean fields. `PlateAppearanceOutcome` is a typed reference-value type whose individuals define the outcome semantics:

- `stableOutcomeId`
- `code`
- `displayName`
- `isAtBat`
- `isHit`
- `isOnBase`
- `isInObpDenominator`
- `isSacrifice`
- `totalBases`
- `sourceSystemMappings`

Example outcome individuals include `single`, `double`, `triple`, `homeRun`, `strikeout`, `battedBallOut`, `walk`, `intentionalWalk`, `hitByPitch`, `sacrificeFly`, and `sacrificeBunt`. The pitcher and hitter metrics derive from this outcome semantics; they do not duplicate or override them.

Pitch data is separate: one `PlateAppearance` has many `Pitch` records, and the last pitch is not used to redefine the plate-appearance outcome. Pitcher responsibility, when needed, should be an explicit role or relationship rather than an implicit field on `Pitch` or `PlateAppearance`.

#### `Pitch`

Recommended attributes:

- `stablePitchId`
- `plateAppearanceId` and `gameId`
- `pitchNumberInPlateAppearance`
- `pitcherId` and `batterId`
- `pitcherRole` or stint at the time of the pitch
- `pitchResultCode`: `{ball | calledStrike | swingingStrike | foul | inPlay | ...}`
- `ballsBefore`, `strikesBefore`, `ballsAfter`, and `strikesAfter`
- `pitchType` and pitch-tracking metrics when available
- `inning`, `isTop`, and `outsBefore`
- `isFinalPitchInPlateAppearance`
- `effectiveStartTime`, `effectiveEndTime`, `observedAt`, and `correctedAt`
- `sourceSystemIds`: `[{ sourceSystem, id }]`
- `provenanceMetadata` and `correctionMetadata`

### 3. Relationships

Connect the bronze entities and events with explicit relationships.

Recommended relationships:

- `Team -> memberOf -> League`
- `Team -> locatedAt -> Location`
- `Game -> playedAt -> Location`
- `HalfInning -> inGame -> Game`
- `PlateAppearance -> inHalfInning -> HalfInning`
- `PlateAppearance -> batter -> Player`
- `PlateAppearance -> pitcherOfRecord -> Player`
- `Team -> hasPlayer -> Player`, with `effectiveStart` and `effectiveEnd` on `PlayerMembership`
- `Pitch -> inPlateAppearance -> PlateAppearance`
- `Pitch -> thrownBy -> Player`
- `Pitch -> batterFaced -> Player`

### 4. Derivatives: Silver and Gold

#### OPS and OPS Against as a paired metric slice

OPS should derive from additive plate-appearance counts grouped by batter:

- Hits
- Total bases
- At-bats
- Times on base
- OBP denominator
- On-base percentage
- Slugging percentage
- OPS

OPS Against should use exactly the same count definitions, but group those counts by the pitcher-of-record or another explicitly modeled pitcher role:

- Opponent hits
- Opponent total bases
- Opponent at-bats
- Opponent times on base
- Opponent OBP denominator
- Opponent on-base percentage
- Opponent slugging percentage
- OPS Against

OPS Against should not redefine the hitter outcome logic. It changes the grouping and accountability relationship while preserving the underlying plate-appearance meanings. The pitch records provide sequence and pitch-level context, but the plate appearance remains the grain for the metric counts.

#### Dimensions shared by OPS and OPS Against

Both views should support the same player, game, season, team, ballpark, handedness, and time dimensions. OPS is grouped by batter or team at bat. OPS Against is grouped by pitcher or team in the field. The grain remains the same: plate appearances and pitches connected to players and games.

#### Acceptance criteria

The first hydrated ontology slice should prove:

- One plate appearance is not counted differently as hitter and pitcher data.
- One pitch may belong to one plate appearance and supplies pitch-level context without changing the OPS grain.
- OPS and OPS Against use the same player, game, season, team, and park dimensions.
- Hitter and pitcher totals reconcile to the same underlying plate-appearance records.
- Official corrections invalidate and refresh only affected additive counts and derived caches.
- Every OPS and OPS Against result can trace to the bronze events and ontology version that produced it.

## License

This project is licensed under the [PolyForm Noncommercial License 1.0.0](../LICENSE) for personal, educational, and non-commercial use. For commercial licensing inquiries, please contact the repository owner.
