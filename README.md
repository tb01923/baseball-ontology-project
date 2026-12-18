# baseball-ontology-project

## Motivation

Exploring the ideas expressed in: https://akaphenom.medium.com/turning-data-lake-architecture-right-side-out-1c021e3f1004

## Prototype

The project includes a browser-only baseball ontology and metric prototype organized into UI, calculations, ontology data, and validation components.

See [prototype/README.md](prototype/README.md) for the referenced file graph, component details, running instructions, and typical data flow.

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

Model OPS and OPS Against simultaneously so hitter and pitcher views come from the same grain, identities, game context, and event outcomes. The primary bronze events should remain `PlateAppearance` and `Pitch`; `Player` and `Game` are shared entities.

#### `Player`

Recommended attributes:

- Stable player identifier
- Display name
- Bats: left, right, or switch
- Throws: left or right
- Source-system identities and crosswalk IDs
- Effective-start and effective-end time for identity or role changes
- Provenance metadata

A hitter and pitcher should be roles, not separate kinds of player. The ontology should derive them from participation in plate appearances or pitches.

#### `Game`

Recommended attributes:

- Stable game identifier
- Game date and scheduled or effective season
- League, level, and game type
- Home and away teams
- Home ballpark
- Status and finality
- Scheduled, start, and end timestamps
- Source-system provenance and correction provenance

#### `PlateAppearance`

Recommended attributes:

- Stable plate-appearance identifier
- Parent game and half-inning identifiers
- Batter and pitcher-of-record player identifiers
- Batting and fielding team identifiers
- Batter and pitcher handedness
- Plate-appearance number in the game
- Inning, top/bottom status, and outs before the plate appearance
- Outcome code
- Result flags: at-bat, hit, on-base, in-obp-denominator, sacrifice, total bases
- Counts for balls and strikes at completion
- Pitcher responsibility or appearance context only when it is an explicit ontology relationship
- Effective/corrected outcome, official-scorer source, and source event time
- Effective and observed timestamps for late corrections

The outcome should be a typed reference individual, not only a string. Its properties should define at-bat membership, hit membership, OBP membership, sacrifice type, and total bases. A plate appearance should have one final outcome even if the pitch sequence contains several pitches.

#### `Pitch`

Recommended attributes:

- Stable pitch identifier
- Parent plate-appearance identifier
- Game identifier
- Pitch sequence number
- Pitcher and batter player identifiers
- Pitcher role or stint at the time of the pitch
- Result code: ball, called strike, swinging strike, foul, in play, and so on
- Balls and strikes before and after the pitch
- Pitch type and release metrics when available
- Inning and out count context
- Whether the pitch is the final pitch of the plate appearance
- Effective and observed timestamps
- Source and correction provenance

### 3. Relationships

Connect the bronze entities and events with explicit relationships.

Recommended relationships:

- `Game -> playedAt -> Ballpark`
- `HalfInning -> inGame -> Game`
- `PlateAppearance -> inHalfInning -> HalfInning`
- `PlateAppearance -> batter -> Player`
- `PlateAppearance -> pitcherOfRecord -> Player`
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

This project is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE) for personal, educational, and non-commercial use. For commercial licensing inquiries, please contact the repository owner.
