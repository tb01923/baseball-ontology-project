# Spec: Baseball Graph Comparison — V1

Status: proposed

## Objective

Compare the main baseball model and the prototype graph to understand their differences and assess the hypothesis that the main graph contains too much detail for explaining how baseball records lead to OPS. The comparison is for the project owner and must inform a later decision, not make changes on their behalf.

## Sources and Assumptions

- The main ontology is authored in `model/baseball.ttl`. Its generated projection is `model/generated/baseball-model.json`, displayed by `src/ui/graph-explorer.html`. See [`SPEC-explorer-projection.md`](SPEC-explorer-projection.md) and [`SPEC-graph-explorer.md`](SPEC-graph-explorer.md).
- The prototype's purpose-built graph is `prototype/ontology/baseball_graph.json`, displayed by `prototype/ui/explorer.html`. It is not assumed to be a projection derived from Turtle or a filtered version of the main model.
- The main projection is not the complete OWL graph. It includes named ontology terms and relationships, and it omits anonymous-node statements; its display-only domain/range edges are not asserted instance relationships.
- A detail may be useful for other purposes even if it does not help explain records through OPS. Presence in one representation and absence from the other does not by itself establish equivalence or redundancy.

## Comparison

Provide a readable report to the user that:

1. Explains the purpose, source, structure, and scope of each graph, distinguishing ontology content from what each viewer displays.
2. Traces the available path from baseball records and outcomes through counts and measures to OPS in each representation. Identify corresponding concepts by meaning, not merely by name; note missing, differently represented, or uncertain mappings.
3. Identifies main-model details outside that path and details represented differently in the prototype. Give concrete examples and source locations.
4. Separates baseball concepts, ontology or schema metadata, and visualization choices where supported by the sources. Explain whether each example helps explain the records-to-OPS path or serves another identifiable purpose; mark uncertainty rather than inventing intent.
5. Summarizes evidence for and against the excess-detail hypothesis, including any limitations in the comparison. If suggesting possible follow-up directions, distinguish display simplification from changes to the underlying ontology and describe trade-offs without implementing either.

Counts may support the comparison, but report what they count and do not treat different node or edge formats as directly equivalent. Distinguish asserted RDF relationships from display-only projections, and descriptive formulas from executable calculations.

## Verification

- Cite the relevant files and representative concepts or relationships for each substantive finding.
- Check that the generated main projection matches its Turtle source using the non-writing command below when the documented environment is available; report failures or unavailable dependencies rather than assuming it is current.
- Check that each claimed comparison or difference is supported by the respective source and that uncertain equivalences remain labeled as uncertain.

```sh
.venv/bin/python model/validation/generate.py --check
```

## Boundaries

- **Always:** Keep the two models' purposes and namespaces distinct; preserve uncertainty and existing model semantics.
- **Ask first:** Save the comparison as a repository document, or make changes in response to its findings.
- **Never:** Modify the prototype, ontology, generated artifacts, viewers, or calculations as part of this comparison; infer that unused details are wrong solely because they are absent from the prototype.

## Success Criteria

1. The report traces and compares the records-to-OPS paths with concrete examples from both sources.
2. It identifies representative additional main-model details and explains their relevance or uncertainty against that purpose.
3. It distinguishes underlying modeling differences from projection and visualization differences, without treating dissimilar graph counts as a like-for-like measure.
4. It assesses the hypothesis using evidence and states any gaps or uncertainties.
5. No model or application changes are made as part of the comparison.

## Out of Scope

- Editing or deleting ontology terms, changing generated projections, or implementing viewer filters.
- Establishing the prototype as the authoritative ontology or synchronizing the two models.
- Implementing calculations, new metrics, or additional validation.

## Open Questions

None identified for the comparison. Any proposed model or viewer changes require a separate decision.
