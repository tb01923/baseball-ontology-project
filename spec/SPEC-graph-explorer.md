# Spec Delta: Ontology Graph Explorer — V1

Status: implemented

## Objective

Let a learner visualize and explore the complete generated ontology projection as a labeled graph. The viewer opens directly in Chrome without a server and uses D3 for visualization.

This adds a viewer to the implemented [`SPEC-explorer-projection.md`](SPEC-explorer-projection.md). It does not change the ontology, projection format, or the prototype's authority.

## Assumptions

- The user has an internet connection to load D3 and any browser validation library.
- The displayed graph is the generated projection, not the complete OWL graph: anonymous-node statements and other information omitted by the projection remain omitted.
- A short name derived from an existing IRI is a presentation of that IRI, not a new ontology label.

## Current Behavior

- `model/baseball.ttl` is the authoritative ontology source. `model/validation/generate.py` generates the RDF/XML publication, `baseball-model.json`, and `baseball-schema.json` under `model/generated/`.
- The JSON contains named nodes and directed edges, including asserted relationships and display-only `domainRange` projections. The latter are not asserted instance relationships.
- `model/validation/baseball_validator.mjs` validates the projection against the generated schema and additional graph rules. No viewer for the main model exists.
- A directly opened Chrome page cannot generally fetch adjacent local JSON files. The prototype uses script-loadable copies, but its graph format and ontology are separate.

## New Behavior

### Generated companions

- Extend the existing generation command to create `model/generated/baseball-model-json-companion.js` and `model/generated/baseball-schema-json-companion.js` alongside the original JSON files. Both companions contain the corresponding generated JSON data in a form loadable by ordinary browser scripts from `file://`.
- Generate the original RDF/XML, JSON files, and both companions together from the Turtle source. Preserve existing source and output-directory options and the legacy generator entry points.
- Extend the non-writing `--check` to report missing or stale companions as well as the existing artifacts. A companion must contain the same data as its corresponding JSON file.
- Do not move or hand-edit the JSON or schema. The companions are copies: the page validates those copies, not the original JSON files. Regeneration and `--check` keep the publications synchronized with Turtle.

### Viewer

- Place the page at `src/ui/graph-explorer.html`. Opening it directly in Chrome loads the companions automatically and loads D3 over the internet; no server or manual file selection is needed.
- Validate the companion model against the companion schema before drawing. If validation fails, display exactly `validation failed` and do not draw a graph. Missing files or unavailable network resources must produce an explicit loading error instead of a success state.
- Display every node and edge in the generated projection, including disconnected nodes and both asserted and display-only edges. Preserve edge direction and distinguish display-only `domainRange` edges from assertions. Handle parallel edges and self-loops without silently omitting them.
- Show readable node and edge labels using existing JSON label values where available or short names derived from existing IRIs. Do not invent ontology terms, labels, relationships, or baseball facts.
- Allow the user to pan and zoom the whole graph. Provide an accessible way to operate these controls.
- Do not display calculations or open a details panel when a node is clicked.

### Validation boundary

- Use the generated Draft-07 schema, including its `x-lineagePredicates` metadata, without silently ignoring unsupported schema validation requirements.
- Schema validation is not OWL reasoning, event-record validation, or proof that the companions match Turtle. Document whether the viewer also performs the additional graph checks provided by the existing ES-module validator; do not claim checks it does not perform.

## Project Structure and Commands

- `src/ui/graph-explorer.html`: directly opened viewer and its supporting UI code.
- `model/baseball.ttl`: editable ontology source.
- `model/generated/`: existing publications and generated script companions.
- `model/validation/`: generator, existing validator, and focused generation tests.
- `model/README.md` and `model/AGENTS.md`: usage and maintenance instructions.

From the project root, after installing the documented Python requirements:

```sh
.venv/bin/python model/validation/generate.py
.venv/bin/python model/validation/generate.py --check
.venv/bin/python -m unittest discover -s model/validation -v
node model/validation/validate_baseball.mjs
node --test model/validation/test_baseball_validator.mjs
open -a "Google Chrome" "$PWD/src/ui/graph-explorer.html"
```

The last command is a macOS example; opening the HTML directly in Chrome is the requirement, not use of that command. Document commands for any added viewer tests.

## Code and Data Conventions

- Write new application JavaScript as small, readable arrow functions using `const`. Each function is at most 15 physical lines, including its declaration and closing brace.
- Reuse existing schema and projection semantics; do not introduce a second hand-maintained baseball vocabulary.
- Use a browser-compatible validation approach that works for a directly opened page. Preserve the existing ES-module validator's public interface and its existing Node and browser consumers.

```js
const shortName = (iri) => {
  const parts = iri.split(/[/#]/);
  return parts[parts.length - 1] || iri;
};
```

## Testing Strategy

- Test that generation produces both companions whose parsed data equals the corresponding JSON, remains deterministic, supports alternate output directories, and detects missing or stale companions without writing.
- Test that valid data renders every node and edge, while schema-invalid data displays `validation failed` and renders no graph. Cover readable labels, relationship direction, disconnected nodes, parallel edges, and self-loops.
- Run the existing Python and JavaScript suites and non-destructive drift check. Confirm unavailable scripts and missing companions yield explicit errors.
- In real Chrome, open the page using `file://` without a server; verify automatic loading, the full graph, labels, pan and zoom, and the invalid-data behavior. If browser verification is unavailable, report it rather than substituting a unit test.

## Boundaries

- **Always:** Keep Turtle authoritative; keep generated files in `model/generated/`; preserve the meaning and direction of projection edges; update the model README and agent instructions.
- **Ask first:** Changes to ontology meaning, projection format, new ontology terms or axioms, or dependencies beyond those needed for the approved D3 viewer and schema validation.
- **Never:** Edit generated files by hand as a maintained source, make the prototype authoritative, invent ontology facts, or claim schema validation performs OWL reasoning.

## Success Criteria

1. One generation command produces the existing publications and the two matching companions; `--check` reports missing or stale artifacts without writing.
2. Opening `src/ui/graph-explorer.html` directly in Chrome with internet access automatically loads and validates the companions without a server.
3. A valid projection displays all its nodes and directed edges with readable labels and pan/zoom; display-only relationships remain distinguishable from assertions.
4. An invalid projection displays `validation failed` and no graph. Missing dependencies produce an explicit loading error.
5. Documentation explains regeneration, direct opening, external network requirements, and the difference between validating copies and checking the originals against Turtle.

## Out of Scope (Deferred)

- Node detail panels, graph search or filtering, and solver features.
- Calculations, numeric metric execution, and event-record validation.
- OWL reasoning or visualization of anonymous restrictions omitted by the JSON projection.
- Offline operation or a hosted deployment.

## Open Questions

None identified.
