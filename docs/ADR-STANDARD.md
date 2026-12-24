# Architecture Decision Record Standard

**Status: Draft for review; not approved or enforced.**

An architecture decision record (ADR) preserves a significant architecture
or engineering decision and why it was made. Tool choices, repository layout,
build and test organization, CI, and runtime environments are ADR topics;
modeling decisions follow the [MDR Standard](MDR-STANDARD.md).

Store one Markdown file per decision in `docs/adr/`, named
`0000-short-title.md`, `0001-short-title.md`, and so on. Assign the next
number in recording order. Filenames are permanent, including after a
decision is superseded. The [template](adr/TEMPLATE.md) is optional.

ADRs use the same fields, pattern and implementation types, Decided and
Superseded statuses, date and Decided-by rules, record-quality rules, and
[self-review checklist](MDR-STANDARD.md#self-review-checklist) as MDRs.
Apply the modeling-specific wording of those rules to the corresponding
architecture or engineering decision: a pattern describes a reusable
engineering approach independent of a particular implementation, while an
implementation applies an approach to a specific case. A mechanism identifies
the modeling decision it serves, or states that none exists yet. References
may include ADRs and MDRs. The MDR-specific identifier and exception-approval
rules continue to apply to MDRs; an ADR identifier policy is not yet decided.

An agent may draft an ADR but must not record it as Decided unless the user
made or confirmed the decision in the current task. Any contributor can
record a decision; recording alone requires no approver. Fix typos and other
non-substantive errors directly. When a decision changes, write a new record,
mark the old one Superseded, and link both directions using Supersedes and
Superseded-by. Either field may link an MDR when a decision is reclassified.

The requirements addressed by engineering choices remain in the
[Model Standard](MODEL-STANDARD.md); an ADR records the choice, not proof
that a gate passes.
