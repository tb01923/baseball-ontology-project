# baseball-ontology-project

Explores the ideas expressed in [Turning Data Lake Architecture Right Side Out](https://akaphenom.medium.com/turning-data-lake-architecture-right-side-out-1c021e3f1004) using baseball events and metrics.

## OWL 2 model

The work-in-progress model describes players, teams, games, plate appearances, pitches, and shared outcome semantics for OPS and OPS Against. Start with the [model README](model/README.md) for the ontology, diagrams, examples, Protégé instructions, and current limitations.

The [domain requirements and examples](docs/domain-requirements.md) retain the original entity descriptions and longer-term goals. They are illustrative and may describe capabilities that are not implemented. See the [specifications](spec/capability-map.md) for the planned model scope.

Run `npm start` from the repository root to open `http://localhost:8000/src/ui/index.html`, which links to the focused bronze-to-silver explorer and the full graph explorer. Press `Ctrl+C` in the terminal to stop the server. See the [model README](model/README.md#open-the-graph-explorer) for details.

## Prototype

The browser-only prototype explores baseball data, metrics, and lineage. See its [README](prototype/README.md) for components and running instructions. It is separate from the work-in-progress OWL model.

## License

This project is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE) for personal, educational, and non-commercial use. For commercial licensing inquiries, please contact the repository owner.
