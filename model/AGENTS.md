# Instructions for `model/`

## Sources and generated files

- Treat `baseball.ttl` as the editable ontology source. `baseball.owl.rdf` is generated; do not hand-edit it. After changing the ontology, regenerate the RDF/XML with the command in `model/README.md` and verify graph equivalence.
- The files in `examples/` and `README.md` are hand-maintained, not generated. Keep them consistent with the ontology; do not assume they update when the RDF/XML is generated.
- The prototype ontology is separate and uses a different namespace. Do not silently synchronize or change it when editing this model.

## Updating the local README

- When ontology terms, axioms, datatypes, outcome values, metric definitions, examples, files, or commands change, review and update `model/README.md` in the same change.
- Keep the class and property indexes, file/format guide, Protégé walkthrough, examples, and Mermaid diagrams accurate. Update the current-gaps section when limitations are added or resolved; distinguish implemented behavior from future requirements.
- Document known exceptions, unmodeled elements, and deferred behavior in `model/README.md` or a more appropriate project document linked from it. Explain their impact and whether they are deliberate exclusions or unfinished work; update the documentation when they are resolved.
- Explain OWL inference and open-world semantics accurately. Do not describe cardinality restrictions as closed-world record validation or formula annotations as executable arithmetic.
- Keep the short editable-versus-generated explanation for human readers. Link to the root README or domain requirements when useful rather than duplicating their full contents.

## Verification

- From the repository root, install `model/requirements.txt` in a Python environment, then run `python model/validation/serialize.py` after ontology edits and `python -m unittest discover -s model/validation -v`.
- The tests check serialization equivalence, documented class/property indexes and named individuals, local links, and named relationships in the structural diagram. They do not prove all prose or diagrams semantically correct, nor do they check OWL 2 DL profile compliance.
- For axiom or inference changes, also run an OWL 2 DL profile check and a compatible reasoner such as HermiT, and check affected examples. Report any unavailable checks explicitly.
- Preserve the ontology namespace and versioning unless a change is explicitly approved. Do not infer completion of planned SHACL, metric execution, or prototype integration from documentation alone.
