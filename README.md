# Baseball Ontology Project

This project explores modeling baseball concepts and statistics in RDF and
visualizing their relationships and lineage. Prototype5 is the
[frozen historical baseline](docs/mdr/0013-freeze-prototype5-and-successor.md)
and current explorer. A root `core-model/` is its planned successor;
earlier prototypes remain separate experiments.

## Run the explorer

From the repository root:

```sh
npm start
```

The server serves `http://127.0.0.1:8000/prototype5/ui/` and attempts to open
it in a browser. See the
[Prototype5 README](prototype5/README.md) for setup, an alternative port,
regeneration, validation, and test commands.

## Project map

- [`docs/migration/PROTOTYPE5-INVENTORY.md`](docs/migration/PROTOTYPE5-INVENTORY.md): working inventory and plan for the successor `core-model/`.
- [`core-model/`](core-model/README.md): successor model skeleton, publication, and check command.
- [`prototype5/core-model/`](prototype5/core-model/README.md): the current Prototype5 model, ownership, validation behavior, and known gaps.
- [`prototype5/scripts/`](prototype5/scripts/): model publication and serving.
- [`prototype5/generated/`](prototype5/generated/): derived RDF/XML and explorer data, not separate model authorities.
- [`prototype5/ui/`](prototype5/ui/): the explorer.
- [`prototype5/spec/`](prototype5/spec/): Prototype5 contracts and planned modules.
- [`prototype/`](prototype/), [`prototype2/`](prototype2/), [`prototype3/`](prototype3/), and [`prototype4/`](prototype4/): earlier prototypes.

## Applying the standards

The [Model Standard](docs/MODEL-STANDARD.md) sets out proposed principles and
acceptance gates for model meaning, integrity, validation, and lineage. The
[MDR Standard](docs/MDR-STANDARD.md) describes how to record significant
modeling decisions, and the [ADR Standard](docs/ADR-STANDARD.md) covers
architecture and engineering decisions. Their optional templates are in
[`docs/mdr/`](docs/mdr/TEMPLATE.md) and [`docs/adr/`](docs/adr/TEMPLATE.md).
All three standards are **drafts, not approved or enforced**. The scope of
their application is described in the [Model Standard](docs/MODEL-STANDARD.md).

See [AGENTS.md](AGENTS.md) for project-wide guidance for coding agents and the
[Prototype5 core-model README](prototype5/core-model/README.md) for the
current model's limitations and supported validation entry point.
