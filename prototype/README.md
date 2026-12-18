# Baseball Ontology Prototype

The prototype is a browser-only application with no back end. It turns generated baseball event records into counts, derives AVG, OBP, SLG and OPS, and explains the resulting metrics. Data flows through three layers:

- **Bronze:** entity and event records
- **Silver:** counts of events
- **Gold:** base measures and derived ratios

## Referenced File Graph

```mermaid
flowchart TB
    index["index.html"]

    subgraph Pages[UI Pages]
        data["baseball_data.html"]
        explorer["explorer.html"]
        solver["solver.html"]
    end

    subgraph Calculations[Calculation Modules]
        calc["generator + aggregate + core"]
        solvers["composition + sensitivity<br/>comparison + trend"]
    end

    subgraph Data[Ontology and Data]
        ontology["baseball_graph.json"]
        examples["baseball.examples.json"]
        schema["metric_graph.schema.json"]
    end

    subgraph Validation[Validation]
        validate["metric_validation.js"]
    end

    subgraph Tools[Generated or Supporting Files]
        wrappers["3 .json.js wrappers"]
        ttl["baseball_ontology.ttl"]
        sync["sync_data_files.py"]
    end

    index --> data
    index --> explorer
    index --> solver

    data --> calc
    data --> validate
    data --> ontology
    data --> schema
    data -. snapshots .-> solver

    explorer --> validate
    explorer --> ontology
    explorer --> examples
    explorer --> schema
    explorer -. opens .-> solver

    solver --> solvers
    solver --> validate
    solver --> ontology
    solver --> examples
    solver --> schema

    calc --> ontology
    sync -. generates .-> wrappers
    ontology -. wraps for file:// .-> wrappers
    examples -. wraps for file:// .-> wrappers
    schema -. wraps for file:// .-> wrappers
```

Solid lines show direct references. Dotted lines show runtime navigation, snapshot transfer, or generated-file relationships.

## Components

### `ui/`

User-facing HTML pages.

| File | Role |
|---|---|
| `ui/index.html` | Landing page and navigation |
| `ui/baseball_data.html` | Generate bronze records, select a player, and create or download season snapshots |
| `ui/explorer.html` | Visualize the graph and follow solvable nodes to the solver |
| `ui/solver.html` | Run composition, sensitivity, comparison and trend analyses |

### `calculations/`

Data generation and metric calculation.

| File | Role |
|---|---|
| `calculations/baseball_generator.js` | Seeded bronze-data generator and optional Node CLI |
| `calculations/metric_aggregate.js` | Count bronze event records into silver values |
| `calculations/metric_core.js` | Prepare and evaluate the upstream metric graph |
| `calculations/composition.js` | Attribute a metric value to its count inputs |
| `calculations/sensitivity.js` | Calculate node elasticities |
| `calculations/comparison.js` | Attribute changes between snapshots |
| `calculations/trend.js` | Fit trends and compare projections with actual values |

### `ontology/`

Ontology definitions and data artifacts.

| File | Role |
|---|---|
| `ontology/baseball_graph.json` | Metric graph with 5 entities, 2 events, 12 counts, 6 base measures, 4 ratios and 54 edges |
| `ontology/baseball_ontology.ttl` | OWL/RDF Turtle representation of the ontology |
| `ontology/metric_graph.schema.json` | Draft-07 JSON Schema for graph documents |
| `ontology/baseball.examples.json` | Example season snapshots used by the solver |
| `ontology/baseball_graph.json.js`, `ontology/metric_graph.schema.json.js`, `ontology/baseball.examples.json.js` | Generated `file://`-compatible wrappers for the JSON files |

After changing a source JSON file, regenerate the wrappers:

```sh
python3 validation/sync_data_files.py
```

Run this command from the `prototype/` directory.

### `validation/`

Ontology and graph validation support.

| File | Role |
|---|---|
| `validation/metric_validation.js` | AJV schema validation plus graph rules that the JSON Schema cannot express |
| `validation/sync_data_files.py` | Generate the `.json.js` wrappers in `ontology/` |

## Running the Prototype

From the project root:

```sh
cd prototype
python3 -m http.server 8000
```

Open `http://localhost:8000/ui/index.html`.

The pages can also be opened directly with `file://` if the JSON wrapper scripts have been generated. D3 and AJV are loaded from CDNs, so an internet connection is required for the explorer and solver pages.

## Typical Flow

The UI loads the graph and ontology data from `ontology/`, uses modules in `calculations/` to generate and calculate values, and uses `validation/metric_validation.js` to validate the graph before rendering.
