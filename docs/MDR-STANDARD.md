# Model Decision Record Standard

**Status: Draft for review; not approved or enforced.**

A model decision record (MDR) preserves a significant modeling decision and
why it was made: a choice about the model's meaning, semantics, identity,
validation policy, or representation. Architecture and engineering decisions
are recorded under the [ADR Standard](ADR-STANDARD.md).

An MDR has one of two types:

- **pattern:** a reusable approach to a modeling decision.
- **implementation:** a decision applying an approach to a specific modeling
  case or set of related cases.

Store one Markdown file per decision in `docs/mdr/`, named
`0000-short-title.md`, `0001-short-title.md`, and so on. Assign the next
number in recording order. Filenames are permanent, including when a
decision is superseded. The sequence reflects recording order, which may
differ from the date of an earlier decision documented later. The
[template](mdr/TEMPLATE.md) is optional.

Each MDR's permanent identifier is
`https://baseball-ontology-project.com/mdr/NNNN`, where `NNNN` is its
four-digit record number.

Each record contains:

- The decision's title, date, type, status (**Decided** or **Superseded**),
  and **Decided-by**.
- **Context:** the problem and meaningful alternatives.
- **Decision:** what was chosen and why.
- **Consequences:** the main trade-offs and limitations.
- **References:** a list of MDRs that informed the decision, or an empty list
  if there are none. An implementation record can reference its pattern.
- **Sources:** optional external sources, specifications, and standards.
- **Supersedes:** optional paths of MDRs superseded by this one.
- **Superseded-by:** optional path of the MDR that applies instead, or an
  ADR when the decision is reclassified as engineering.

An approved exception MDR states that it is an approved exception, the
requirement it departs from, its scope, and its review date. It records
approval as specified by the [Model Standard](MODEL-STANDARD.md#8-model-decision-records).

## Record quality

- An MDR records a decision a person has made. Current behavior that nobody
  has decided is an open question, not an MDR. A Decided record has no draft
  or review marker; **Decided-by** names who made the decision.
- **Date** is the decision date. If it is unknown, use the recording date and
  say that it is the recording date.
- A pattern states the approach in model terms, independent of serialization.
  An implementation states how a pattern or choice is applied. A record
  describing only a mechanism references the MDR stating the modeling
  decision it serves, or says no such MDR exists yet.
- The title accurately names the decision and matches what the model and
  generator actually do.
- The Decision section explains why the choice was made against the
  alternatives in Context.
- If a decision depends on an unverified condition, state the condition, how
  it will be verified, and what changes if it fails. An implementation that
  does not yet meet a condition of its pattern says so.
- Consequences identify conflicts or tensions with the
  [Model Standard](MODEL-STANDARD.md), existing specifications, or other
  MDRs, and any coupling the decision creates.
- Undecided points link to where they are tracked, or state that the tracking
  location is itself undecided.
- Keep records concise: include what readers need to understand the decision;
  put background tutorials in documentation.

### Self-review checklist

This is a manual aid, not an enforced check.

1. Is this a person's decision with Decided-by, and if Decided, no draft or review marker?
2. Is the decision date clear, or identified as the recording date?
3. Is the decision at the right level, with its modeling decision identified?
4. Does the title accurately describe the actual choice?
5. Does Decision explain the choice against the alternatives?
6. Are unverified conditions, checks, failure responses, and unmet pattern
   conditions explicit?
7. Are tensions and couplings identified?
8. Are undecided points linked or their tracking location acknowledged as
   undecided?
9. Is the record concise, without a background tutorial?

Link to relevant model elements, sources, or tests when useful. Identify
unverified claims instead of treating them as established facts. The model
and relevant code or configuration remain authoritative for what they
define; an MDR explains a decision rather than replacing those artifacts.

Any contributor can record a decision; recording an MDR alone requires no
approver. Exceptions require approval under the Model Standard. Fix typos and
other non-substantive errors directly. When a decision changes, write a new
MDR, or an ADR if the decision is reclassified as engineering; mark the old
record **Superseded**, and link the two records in both directions using
Supersedes and Superseded-by. Git retains the history once the records are
committed.

There is no required schema, profile, index, or MDR-specific CI
check. This does not remove the model validation and evidence requirements
in the [Model Standard](MODEL-STANDARD.md).
