# Spec Delta: Formal Plate-Appearance Event Variants

Status: implemented

Module: `core-model-contract`, extending
[the Prototype5 core model contract](SPEC-core-model-contract.md).

## Objective

Represent the existing plate-appearance event alternatives as a formal,
disjoint OWL class union and validate recorded alternatives with SHACL,
without introducing new baseball concepts or changing earlier prototypes.

## Current behavior

The core model lists four alternatives through `bb:variant`; the explorer
generator interprets that custom relationship. No OWL class union or SHACL
constraint establishes exclusive event alternatives for data records.

## New behavior

- Own the four existing event alternatives once in an OWL 2 disjoint union;
  retain their model-node metadata and the explorer's existing projection.
- Express the validation policy in the core model using SHACL: an event
  identified by its parent class, an alternative class, or the existing
  event relationships must match exactly one declared alternative. Derive
  the structural SHACL representation from the OWL union, without inventing
  domain entities or relationships.
- Validate event alternatives independently of optional event attributes.
  Do not invent required attributes, prohibit properties, or infer missing
  baseball rules.
- Formalize the existing game, event, and decisive-event context links with
  OWL object-property domains and ranges.
- Inventory remaining formalization gaps and distinguish formal semantics
  from descriptive comments and custom generator interpretations.

## Success criteria

1. OWL identifies the parent and alternatives as classes and defines a
   disjoint union with a single authoritative list.
2. The generated SHACL graph accepts each existing alternative and rejects
   parent-only, linked-untyped, unsupported, and multiply typed events.
   Standalone alternative-typed events are validated as well.
3. The explorer retains its variant details and deterministic publications;
   changed or invalid source definitions fail explicitly.
4. Existing enumeration, formula, lineage, and startup behavior is preserved.
5. The remaining model gaps and validation boundaries are documented without
   claiming that all baseball rules have been formalized.

## Boundaries

Inherit the original contract's boundaries, including preserving Prototype4,
using standards where possible, and not guessing ambiguous baseball facts.
Other model-wide formalization decisions and record completeness are deferred
until their semantics are established.

## References

- [OWL 2 disjoint union](https://www.w3.org/TR/owl2-syntax/#Disjoint_Union_of_Class_Expressions)
- [SHACL exclusive-or](https://www.w3.org/TR/shacl/#XoneConstraintComponent)
- [SHACL class constraints](https://www.w3.org/TR/shacl/#ClassConstraintComponent)
