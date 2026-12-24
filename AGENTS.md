# Project guidance

## Standards and decisions

- For work that may affect the model, read [the Model Standard](docs/MODEL-STANDARD.md), including its gates and open questions, and [the MDR Standard](docs/MDR-STANDARD.md). Use them as working guidance for new work; both are drafts, not approved or enforced.
- Repository standards and this file take precedence over general-purpose skills. Where a skill's process or output format conflicts with them (for example, ADRs instead of MDRs, or deprecation instead of renaming), follow the standards and report the conflict.
- Check the relevant existing specification and prototype documentation. Surface conflicts with the drafts or existing contracts rather than silently choosing a weaker rule or changing meaning.
- Apply the [Model Standard's decision triggers](docs/MODEL-STANDARD.md#8-model-decision-records), and record model decisions as MDRs under the [MDR Standard](docs/MDR-STANDARD.md), not ADRs or another format.
- An agent may draft an MDR but must not record it as Decided unless the user made or confirmed the decision in the current task; unresolved questions and unconfirmed drafts are `model-question` issues, not MDRs, under the [Model Standard](docs/MODEL-STANDARD.md#8-model-decision-records).
- Before recording an MDR, apply the [MDR Standard's self-review checklist](docs/MDR-STANDARD.md#self-review-checklist).
- Do not claim a gate is enforced or the model is conformant without the specified evidence. Report unimplemented checks, unresolved questions, and known nonconformities; follow the Model Standard's tracking requirements when applicable.


## Model, generation, and lineage

- [Prototype5 is frozen](docs/mdr/0013-freeze-prototype5-and-successor.md); change only freeze documentation or fixes needed to keep it runnable as it was.
- [The successor's authoritative source](docs/mdr/0013-freeze-prototype5-and-successor.md) will be the root `core-model/` once created; Prototype5 is a historical reference, not its authority.
- [Issues 12–14](docs/migration/PROTOTYPE5-INVENTORY.md#6-proposed-model-question-issues-before-slice-1) are deferred and must not be decided before their slices.
- Build the [model first](docs/migration/PROTOTYPE5-INVENTORY.md#4-proposed-vertical-slices) and keep it source-neutral; do not implement dataset ingestion, source mappings, or statistic evaluation until their slice has started and dependent model slices are complete.
- Preserve model identity and meaning through generation and the UI. Do not invent domain entities or relationships in generators or presentation code, including inferred relationships not explicitly modeled. Structural view and validation elements are distinct from domain facts.
- Treat generated files as derived artifacts, not independent authorities. Follow the relevant prototype's regeneration and verification instructions and any more specific local restrictions.
- Do not guess missing domain facts, rules, or required information. Ask the user when a decision or authoritative source is missing; distinguish unknown, missing, incomplete, and zero where relevant.
- Keep OWL reasoning distinct from SHACL validation. For Prototype5's current record validation, use the generated shapes graph as documented in its core-model README; do not assume that the source Turtle alone is a complete shapes graph.

## Working in the repository

- [`npm start`](prototype5/README.md) targets Prototype5 until the successor has an explorer; earlier prototypes are unaffected. Follow more specific `AGENTS.md` instructions where they apply.
- Use the smallest relevant existing checks and report failures or unavailable checks. Prototype5 setup and verification commands are in its [README](prototype5/README.md); `npm test` is not a test suite.
- Do not use `npm run end`: it can terminate another process on port 8000. Stop only processes started for the current task.
- Preserve unrelated work and keep documentation consistent with changes.

