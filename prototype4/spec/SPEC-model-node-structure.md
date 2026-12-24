# Spec Delta: Model Node Structure — Prototype4 V1

Status: implemented

Module: `model-node-structure` in [capability-map.md](capability-map.md).
This delta builds on the [Prototype3 explorer spec](../../prototype3/spec/SPEC-plate-appearance-explorer.md);
the baseline spec is not rewritten. Later modules have their own spec and
approval gates.

## Objective

Start Prototype4 from Prototype3 and establish one consistent, readable
Turtle structure for model nodes and event variants. Model authors, loader
authors, and explorer users need a shared source-independent description
instead of different conventions for bronze, silver, gold, and variant
definitions.

## Current behavior

Prototype3 uses its Turtle file as the authoritative model and generates
RDF/XML and explorer JSON. Layered graph nodes have labels, but descriptions
are inconsistent; the generator flattens variant definitions to labels.
Attributes and dimensions are not handled uniformly across layers.
Prototype3's model IRIs use a `/prototype3#` namespace.

## New behavior

- Copy Prototype3 into `prototype4/` as the starting baseline, excluding
  local virtual environments and other transient files. Preserve the
  Prototype4 specs already present when copying. Leave Prototype3 unchanged.
- Give Prototype4 model resources their own
  `https://baseball-ontology-project.com/prototype4#` namespace. The RDF IRI
  is the authoritative model ID; a derived short ID may be used for display.
- Every layered graph node and each independently declared
  PlateAppearanceEvent variant has a name, description, ID, layer, and
  optional formula. Event variants inherit their layer from their parent.
  Formula absence is valid; retain the existing definitions of derived
  statistics.
- Describe attributes and dimensions as distinct collections accessible
  consistently for these model items. A collection can be empty; do not
  fabricate attributes, dimensions, formulas, or descriptions of facts.
- Retain the parent-to-variant relationship and each variant's own
  definition. Metadata about a variant is distinct from data carried by an
  event instance.
- Adapt the copied generator, publications, tests, and startup paths as
  needed for the new namespace and consistent model structure. Regenerate
  RDF/XML and explorer JSON from the Prototype4 Turtle source. Existing
  explorer behavior must continue to work; full variant presentation is
  addressed by `explorer-alignment`.
- Make root `npm start` open Prototype4. Prototype3 remains independently
  runnable through its existing server script.

## Commands and structure

Prototype4 follows the existing `model/`, `generated/`, `scripts/`, `ui/`,
`tests/`, and `spec/` layout. After the baseline and its paths are adapted,
run from the repository root:

```sh
python3 -m venv prototype4/.venv
prototype4/.venv/bin/python -m pip install -r prototype4/requirements.txt
prototype4/.venv/bin/python prototype4/scripts/generate.py --check
prototype4/.venv/bin/python -m unittest discover -s prototype4/tests -v
node --test prototype4/tests/graph.test.mjs
CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node --test prototype4/tests/browser.test.mjs
npm start
```

The browser check requires Node.js 22 or later and Chrome; use the local
Chrome executable path. Do not use `npm run end`.

## Style and testing

Follow the Prototype3 Turtle and Python conventions: readable domain names,
explicit relationships, and focused `unittest` cases. The following is
conceptual, not a required vocabulary or formula syntax:

```text
Pitch: id=<model IRI>, name="Pitch", description=<description>,
       layer=<inherited from PlateAppearanceEvent>, formula=<optional>
Pitch.attributes = <pitch-specific fields>
Pitch.dimensions = <explicitly designated dimensions, possibly empty>
```

Test every layered node and event variant, including missing or duplicate
required metadata, optional formulas, inherited variant layers, and empty
attribute or dimension collections. Verify Prototype4 namespace consistency,
generated-publication freshness and RDF graph equivalence, and the copied
explorer's existing model, graph, browser, and startup behavior. Check that
the Prototype3 files remain unchanged.

## Success criteria

1. Prototype4 is independently runnable from its copied baseline, and
   `npm start` opens it. Prototype3 remains independently runnable and its
   files are unchanged.
2. Each layered graph node and PlateAppearanceEvent variant is identified by
   a distinct Prototype4 IRI and has exactly one name and description. Each
   layered node has one layer; each variant resolves its layer from its
   parent. A formula is optional but is not ambiguous when present.
3. Attributes and dimensions are separately and consistently discoverable on
   nodes and variants, including items with neither. No fabricated data or
   dimension is needed to satisfy the shared structure.
4. Existing supported baseball outcomes, formulas, lineage, and explorer
   interactions remain intact. The generator produces current RDF/XML and
   JSON from the Prototype4 Turtle; the RDF/XML is graph-isomorphic to it.
5. Focused negative tests detect missing or ambiguous required metadata, and
   the applicable copied verification commands pass.

## Boundaries

- **Always:** Keep Turtle authoritative; derive publications; preserve
  Prototype3 and prior prototypes; make IDs, descriptions, and layers
  unambiguous.
- **Ask first:** Changes outside `prototype4/` other than the approved root
  `npm start` change; new dependencies; changes to baseball semantics.
- **Never:** Modify `prototype/`, `prototype2/`, or `prototype3/`; infer
  missing facts; silently replace existing formulas with different metrics.

## Out of scope (deferred)

- Bronze record completeness, conditional event payload requirements, and
  rejection of incomplete records: `bronze-data-contract`.
- Formula representation or syntax, transformation formalization, and
  formula execution: `transformation-definitions` or later work.
- New dimension designation, attribution rules, and automatic downstream
  propagation: `dimension-propagation`.
- Full presentation of event variants and new model details in the explorer:
  `explorer-alignment`; whether variants become graph nodes is undecided.
- A source-specific loader, real game dataset, or live statistics calculator.
- All OPS slicing by pitch type, including decisive-pitch slicing: research
  pitch-level versus plate-appearance denominators first.

## Open questions

- How should the shared metadata and inherited layer be represented in RDF
  while remaining straightforward to validate and publish?
- How should the copied baseline be adapted without preempting decisions
  reserved for later module specs?
