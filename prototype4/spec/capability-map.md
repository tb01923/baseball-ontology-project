# Capability Map: Prototype4 Consistent Ontology

Status: approved

Prototype4 starts from Prototype3 while preserving Prototype3 unchanged.
Turtle remains the authoritative, source-independent model. A loader and a
live statistics calculator are outside this initiative.

| Module ID | Responsibility | Depends on |
|---|---|---|
| `model-node-structure` | Common node and variant metadata; consistent attributes and dimensions | — |
| `bronze-data-contract` | Bronze event cases and machine-readable completeness requirements | `model-node-structure` |
| `transformation-definitions` | Consistent, machine-interpretable bronze-to-gold transformations | `bronze-data-contract` |
| `dimension-propagation` | Explicit dimension sources, attribution rules, and downstream propagation | `transformation-definitions` |
| `explorer-alignment` | Show the resulting model consistently in the existing explorer | `dimension-propagation` |

Build order: `model-node-structure` → `bronze-data-contract` →
`transformation-definitions` → `dimension-propagation` → `explorer-alignment`.

The Prototype3 copy is the starting baseline, not a separate capability.
Formula representation and event-variant display are undecided. All
pitch-type slicing of OPS is deferred pending research, including the
proposed comparison of pitch-level and plate-appearance denominators.
