#!/usr/bin/env python3
"""Publish the explorer graph and RDF/XML from the Turtle model."""
import argparse
import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

from rdflib import BNode, Graph, Literal, Namespace, RDF, RDFS, URIRef
from rdflib.collection import Collection
from rdflib.compare import to_canonical_graph

ROOT = Path(__file__).resolve().parents[1]
BB = Namespace("https://baseball-ontology-project.com/prototype4#")
SH = Namespace("http://www.w3.org/ns/shacl#")
RDF_NS = str(RDF)
XML_NS = "http://www.w3.org/XML/1998/namespace"
ET.register_namespace("rdf", RDF_NS)
ET.register_namespace("rdfs", str(RDFS))
ET.register_namespace("bb", str(BB))
ET.register_namespace("sh", str(SH))


def one(graph, subject, predicate):
    values = list(graph.objects(subject, predicate))
    if len(values) != 1:
        raise ValueError(f"{subject}: expected one {predicate}, got {len(values)}")
    return values[0]


def label(graph, subject):
    return str(one(graph, subject, RDFS.label))


def identifier(term):
    if not isinstance(term, URIRef) or not str(term).startswith(str(BB)) or term == BB:
        raise ValueError(f"Expected a model IRI: {term}")
    return str(term)[len(str(BB)):]


def members(graph, subject, predicate):
    head = one(graph, subject, predicate)
    values = list(Collection(graph, head))
    if not values:
        raise ValueError(f"{subject}: empty {predicate}")
    return values


def formula(graph, expr, nodes):
    refs = list(graph.objects(expr, BB.ref))
    if refs:
        ref = one(graph, expr, BB.ref)
        if ref not in nodes:
            raise ValueError(f"Unknown formula reference: {ref}")
        weights = list(graph.objects(expr, BB.weight))
        if len(weights) > 1:
            raise ValueError(f"Multiple weights: {expr}")
        weight = int(weights[0]) if weights else 1
        if weight <= 0:
            raise ValueError(f"Invalid weight: {expr}")
        return {"op": "ref", "id": identifier(ref), "label": label(graph, ref), "weight": weight}
    kinds = set(graph.objects(expr, RDF.type))
    if kinds == {BB.Count}:
        grain = one(graph, expr, BB.grain)
        if grain != BB.PlateAppearance:
            raise ValueError("Counts must use the plate-appearance grain")
        if one(graph, BB.Count, BB.unknownOutcome) != BB.Unknown:
            raise ValueError("Counts must preserve unknown outcomes")
        outcomes = members(graph, expr, BB.outcomes)
        if any((outcome, RDF.type, BB.Outcome) not in graph for outcome in outcomes):
            raise ValueError(f"Unsupported outcome in formula: {expr}")
        return {"op": "count", "grain": identifier(grain), "unknownOutcome": "unknown",
                "outcomes": [{"id": identifier(outcome), "label": label(graph, outcome)}
                             for outcome in outcomes]}
    if kinds == {BB.Sum}:
        return {"op": "sum", "terms": [formula(graph, term, nodes)
                                         for term in members(graph, expr, BB.terms)]}
    if kinds == {BB.Divide}:
        if one(graph, expr, BB.zeroDenominator) != BB.Undefined:
            raise ValueError(f"Unsupported zero-denominator policy: {expr}")
        return {"op": "divide", "zeroDenominator": "undefined",
                "numerator": formula(graph, one(graph, expr, BB.numerator), nodes),
                "denominator": formula(graph, one(graph, expr, BB.denominator), nodes)}
    raise ValueError(f"Unsupported formula expression: {expr}")


def references(expr):
    if expr["op"] == "ref":
        return {expr["id"]}
    if expr["op"] == "sum":
        return set().union(*(references(term) for term in expr["terms"]))
    if expr["op"] == "divide":
        return references(expr["numerator"]) | references(expr["denominator"])
    return set()


def dimensions(graph, subject):
    dimension_sets = list(graph.objects(subject, BB.dimensionSet))
    if len(dimension_sets) > 1:
        raise ValueError(f"Multiple dimension sets: {subject}")
    if not dimension_sets:
        return []
    dimension_set = dimension_sets[0]
    if one(graph, dimension_set, BB.missingValue) != BB.Unknown:
        raise ValueError(f"Dimension set must preserve missing values: {dimension_set}")
    result = []
    for dimension in sorted(graph.objects(dimension_set, BB.dimension), key=lambda x: label(graph, x)):
        paths = [[{"id": identifier(step), "label": label(graph, step)}
                  for step in members(graph, path, BB.steps)]
                 for path in graph.objects(dimension, BB.path)]
        if not paths:
            raise ValueError(f"No source path for {dimension}")
        result.append({"label": label(graph, dimension), "paths": paths,
                       "description": str(graph.value(dimension, RDFS.comment) or "")})
    return result


def attribute(graph, item):
    result = {"label": label(graph, item),
              "description": str(graph.value(item, RDFS.comment) or "")}
    shapes = list(graph.objects(item, BB.valueShape))
    if len(shapes) > 1:
        raise ValueError(f"Multiple value shapes for attribute: {item}")
    if shapes:
        shape = shapes[0]
        if ((shape, RDF.type, SH.PropertyShape) not in graph or
                one(graph, shape, SH.path) != item or
                one(graph, shape, SH.targetSubjectsOf) != item):
            raise ValueError(f"Invalid value shape for attribute: {item}")
        values = members(graph, shape, SH["in"])
        if len(set(values)) != len(values):
            raise ValueError(f"Duplicate enumeration values: {item}")
        result["allowedValues"] = [{"id": identifier(value), "label": label(graph, value)}
                                   for value in values]
    return result


def metadata(graph, subject, layer, nodes):
    node_id = identifier(subject)
    name = one(graph, subject, RDFS.label)
    description = one(graph, subject, RDFS.comment)
    if not isinstance(name, Literal) or not str(name).strip():
        raise ValueError(f"Model name must be nonempty text: {subject}")
    if not isinstance(description, Literal) or not str(description).strip():
        raise ValueError(f"Model description must be nonempty text: {subject}")
    result = {
        "id": node_id, "iri": str(subject), "label": str(name), "layer": layer,
        "description": str(description),
        "attributes": sorted(
            (attribute(graph, item) for item in graph.objects(subject, BB.attribute)),
            key=lambda item: item["label"]),
        "dimensions": dimensions(graph, subject),
    }
    formulas = list(graph.objects(subject, BB.formula))
    if len(formulas) > 1:
        raise ValueError(f"Multiple formulas: {subject}")
    if formulas:
        result["formula"] = formula(graph, formulas[0], nodes)
    return result


def project(graph):
    layers = {BB.BronzeNode: "bronze", BB.SilverNode: "silver", BB.GoldNode: "gold"}
    declared = set(graph.subjects(RDF.type, BB.ModelNode))
    layered = {subject for kind in layers for subject in graph.subjects(RDF.type, kind)}
    variants = set(graph.objects(None, BB.variant))
    if not declared or not layered <= declared or not variants <= declared:
        raise ValueError("Layered nodes and variants must be declared model nodes")
    subjects = declared - variants
    if not subjects or any(not list(graph.subjects(RDF.type, kind)) for kind in layers):
        raise ValueError("Model must contain bronze, silver and gold nodes")
    parents = {}
    for parent, variant in graph.subject_objects(BB.variant):
        if parent not in subjects or variant in layered or variant in parents:
            raise ValueError(f"Variant must have one layered parent and inherit its layer: {variant}")
        identifier(variant)
        parents[variant] = parent
    result, edges = [], set()
    for subject in sorted(subjects, key=identifier):
        kinds = [kind for kind in layers if (subject, RDF.type, kind) in graph]
        if len(kinds) != 1:
            raise ValueError(f"Model node needs exactly one layer: {subject}")
        node_id = identifier(subject)
        node = metadata(graph, subject, layers[kinds[0]], subjects)
        variant_details = [metadata(graph, variant, node["layer"], subjects)
                           for variant, parent in parents.items() if parent == subject]
        node["variantDetails"] = sorted(variant_details, key=lambda variant: (variant["label"], variant["id"]))
        node["variants"] = [variant["label"] for variant in node["variantDetails"]]
        if subject == BB.PlateAppearance:
            node["outcomes"] = sorted(label(graph, item) for item in graph.subjects(RDF.type, BB.Outcome))
        for source in graph.objects(subject, BB.source):
            if source not in subjects:
                raise ValueError(f"Unknown source node: {source}")
            edges.add((identifier(source), node_id, "source"))
        if "formula" in node:
            for ref in references(node["formula"]):
                edges.add((ref, node_id, "formula"))
            if node["formula"]["op"] == "count":
                edges.add(("PlateAppearance", node_id, "formula"))
                edges.add(("PlateAppearanceEvent", node_id, "context"))
        result.append(node)
    outcomes = sorted(graph.subjects(RDF.type, BB.Outcome), key=identifier)
    if not outcomes:
        raise ValueError("Model has no supported outcomes")
    outcome_values = attribute(graph, BB.outcome).get("allowedValues")
    if outcome_values is None or {value["id"] for value in outcome_values} != {identifier(outcome) for outcome in outcomes}:
        raise ValueError("Plate-appearance outcome enumeration must match supported outcomes")
    return {"supportedOutcomes": [{"id": identifier(outcome), "label": label(graph, outcome)}
                                  for outcome in outcomes],
            "nodes": result, "edges": [{"source": a, "target": b, "kind": k}
                                       for a, b, k in sorted(edges)]}


def rdf_xml(graph):
    root = ET.Element(f"{{{RDF_NS}}}RDF")
    canonical = to_canonical_graph(graph)
    for subject in sorted(set(canonical.subjects()), key=lambda x: x.n3()):
        attr = "nodeID" if isinstance(subject, BNode) else "about"
        element = ET.SubElement(root, f"{{{RDF_NS}}}Description", {f"{{{RDF_NS}}}{attr}": str(subject)})
        for predicate, value in sorted(canonical.predicate_objects(subject), key=lambda pair: (pair[0].n3(), pair[1].n3())):
            uri = str(predicate)
            for namespace in (str(BB), RDF_NS, str(RDFS), str(SH)):
                if uri.startswith(namespace):
                    child = ET.SubElement(element, f"{{{namespace}}}{uri[len(namespace):]}")
                    break
            else:
                raise ValueError(f"Unsupported RDF predicate namespace: {uri}")
            if isinstance(value, Literal):
                child.text = str(value)
                if value.language:
                    child.set(f"{{{XML_NS}}}lang", value.language)
                if value.datatype:
                    child.set(f"{{{RDF_NS}}}datatype", str(value.datatype))
            elif isinstance(value, BNode):
                child.set(f"{{{RDF_NS}}}nodeID", str(value))
            else:
                child.set(f"{{{RDF_NS}}}resource", str(value))
    ET.indent(root, space="  ")
    return ET.tostring(root, encoding="utf-8", xml_declaration=True) + b"\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", type=Path, default=ROOT / "model" / "baseball.ttl")
    parser.add_argument("--output-dir", type=Path, default=ROOT / "generated")
    parser.add_argument("--check", action="store_true", help="fail if publications are missing or stale")
    args = parser.parse_args()
    try:
        graph = Graph().parse(args.model, format="turtle")
        data = project(graph)
        outputs = {"graph.json": (json.dumps(data, indent=2, ensure_ascii=False) + "\n").encode(),
                   "baseball.owl.rdf": rdf_xml(graph)}
        if args.check:
            stale = [name for name, content in outputs.items()
                     if not (args.output_dir / name).is_file() or (args.output_dir / name).read_bytes() != content]
            if stale:
                raise ValueError("Missing or stale publications: " + ", ".join(stale))
            print("Publications are current.")
        else:
            args.output_dir.mkdir(parents=True, exist_ok=True)
            for name, content in outputs.items():
                (args.output_dir / name).write_bytes(content)
            print(f"Published {len(outputs)} files to {args.output_dir}")
    except (OSError, ValueError, TypeError) as error:
        print(f"Model publication failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
