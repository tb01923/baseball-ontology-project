# Capability Map: Prototype5 Core Model

Status: approved

Prototype5 will build from Prototype4 while preserving Prototype4. Its source
of truth may consist of complementary files in `core-model/`, using standard
representations wherever they meet the requirements. Custom representations
or model-specific generator logic are a last resort when open standards fall
short. Integrity, consistency, and lineage are coequal goals.

| Module ID | Responsibility | Depends on |
|---|---|---|
| `core-model-contract` | Define concepts, identities, fact ownership, and how files augment one another | — |
| `model-composition` | Combine core-model files into one logical model | `core-model-contract` |
| `model-validation` | Detect conflicting or missing required information and report actionable errors | `model-composition` |
| `lineage` | Record traceable sources and representation transformations | `model-composition`, `model-validation` |
| `artifact-generation` | Generate consistent outputs without inventing concepts | `model-validation`, `lineage` |

Build order: `core-model-contract` → `model-composition` →
`model-validation` → `lineage` → `artifact-generation`.

The Prototype4 copy is the starting baseline, not a separate capability.
Each module requires its own specification and approval.
