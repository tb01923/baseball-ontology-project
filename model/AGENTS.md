# Instructions for `model/`

## Sources and generated files

- Treat `baseball.ttl` as the editable ontology source. Keep generated model assets in `generated/` and do not hand-edit them; `generated/baseball.owl.rdf` is the RDF/XML publication, and the baseball model JSON, schema, and their JavaScript companions are projections. After ontology edits, regenerate all five with `model/validation/generate.py` and run its non-writing `--check`, as documented in `model/README.md`.
- The files in `examples/` and `README.md` are hand-maintained, not generated. Keep them consistent with the ontology; do not assume they update when the RDF/XML is generated.
- The prototype ontology is separate and uses a different namespace. Do not silently synchronize or change it when editing this model.

## Updating the local README

- When ontology terms, axioms, datatypes, outcome values, metric definitions, examples, files, or commands change, review and update `model/README.md` in the same change.
- Keep the class and property indexes, file/format guide, Protégé walkthrough, examples, and Mermaid diagrams accurate. Update the current-gaps section when limitations are added or resolved; distinguish implemented behavior from future requirements.
- Document known exceptions, unmodeled elements, and deferred behavior in `model/README.md` or a more appropriate project document linked from it. Explain their impact and whether they are deliberate exclusions or unfinished work; update the documentation when they are resolved.
- Explain OWL inference and open-world semantics accurately. Do not describe cardinality restrictions as closed-world record validation or formula annotations as executable arithmetic.
- Keep the short editable-versus-generated explanation for human readers. Link to the root README or domain requirements when useful rather than duplicating their full contents.

## Verification

- Follow the regeneration and check commands in `model/README.md` from the repository root. After ontology or generator edits, regenerate all five artifacts together. After changes to the ontology, generator, or validator, run the Python and JavaScript validation suites and the non-destructive drift check. After viewer changes, also run the viewer tests and verify the explorer in Chrome using `npm start` and `http://localhost:8000/src/ui/graph-explorer.html`; stop the server with `Ctrl+C`.
- The tests check serialization equivalence, documented class/property indexes and named individuals, local links, and named relationships in the structural diagram. They do not prove all prose or diagrams semantically correct, nor do they check OWL 2 DL profile compliance.
- For axiom or inference changes, also run an OWL 2 DL profile check and a compatible reasoner such as HermiT, and check affected examples. Report any unavailable checks explicitly.
- Keep projection documentation explicit about omitted blank-node axioms, display-only domain/range edges, descriptive formulas, and validation versus OWL reasoning. Do not invent missing ontology facts or treat the JSON as a second source of truth.
- Preserve the ontology namespace and versioning unless a change is explicitly approved. Do not infer completion of planned SHACL, metric execution, or prototype integration from documentation alone.
