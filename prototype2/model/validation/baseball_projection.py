import json

from rdflib import BNode, Literal, Namespace, OWL, RDF, RDFS, URIRef


FORMAT = "baseball-ontology-projection-v1"
BB = Namespace("https://baseball-ontology-project.com/ontology/v1/")
LINEAGE_PREDICATES = (
    BB.hasCountInput, BB.usesMeasure, BB.usesCountDefinition,
    BB.operand, BB.numerator, BB.denominator,
)


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + "\n").encode("utf-8")


def build_projection(graph):
    ontologies = sorted(str(s) for s in graph.subjects(RDF.type, OWL.Ontology) if isinstance(s, URIRef))
    if len(ontologies) != 1:
        raise ValueError(f"Expected one named ontology; found {len(ontologies)}")

    named_subjects = {s for s in graph.subjects() if isinstance(s, URIRef)}
    targets = {
        obj for subject, predicate, obj in graph
        if subject in named_subjects and predicate != RDF.type and isinstance(obj, URIRef)
    }
    nodes = []
    for subject in sorted(named_subjects | targets, key=str):
        types = sorted(str(obj) for obj in graph.objects(subject, RDF.type) if isinstance(obj, URIRef))
        literals = []
        for predicate, value in graph.predicate_objects(subject):
            if not isinstance(value, Literal):
                continue
            item = {"predicate": str(predicate), "value": str(value)}
            if value.datatype:
                item["datatype"] = str(value.datatype)
            if value.language:
                item["language"] = value.language
            literals.append(item)
        nodes.append({
            "id": str(subject),
            "types": types,
            "literals": sorted(literals, key=json_bytes),
        })

    edges = {
        (str(subject), str(predicate), str(obj), "asserted")
        for subject, predicate, obj in graph
        if subject in named_subjects and predicate != RDF.type and isinstance(obj, URIRef)
    }
    for prop in graph.subjects(RDF.type, OWL.ObjectProperty):
        if not isinstance(prop, URIRef):
            continue
        domains = (d for d in graph.objects(prop, RDFS.domain) if isinstance(d, URIRef))
        ranges = [r for r in graph.objects(prop, RDFS.range) if isinstance(r, URIRef)]
        for domain in domains:
            for range_ in ranges:
                edges.add((str(domain), str(prop), str(range_), "domainRange"))

    return {
        "format": FORMAT,
        "ontology": ontologies[0],
        "omittedBlankNodeStatements": sum(
            isinstance(subject, BNode) or isinstance(obj, BNode)
            for subject, _, obj in graph
        ),
        "nodes": nodes,
        "edges": [
            {"subject": subject, "predicate": predicate, "object": obj, "kind": kind}
            for subject, predicate, obj, kind in sorted(edges)
        ],
    }


def build_schema(projection):
    iris = sorted(node["id"] for node in projection["nodes"])
    types = sorted({type_ for node in projection["nodes"] for type_ in node["types"]})
    literal_predicates = sorted({
        literal["predicate"] for node in projection["nodes"] for literal in node["literals"]
    })
    edge_predicates = sorted({edge["predicate"] for edge in projection["edges"]})

    def vocabulary(values):
        return {"type": "string", "enum": values} if values else {
            "type": "string", "minLength": 1, "maxLength": 0,
        }

    iri = {"type": "string", "pattern": "^[A-Za-z][A-Za-z0-9+.-]*:"}
    literal = {
        "type": "object",
        "required": ["predicate", "value"],
        "additionalProperties": False,
        "properties": {
            "predicate": vocabulary(literal_predicates),
            "value": {"type": "string"},
            "datatype": iri,
            "language": {"type": "string", "minLength": 1},
        },
    }
    node = {
        "type": "object",
        "required": ["id", "types", "literals"],
        "additionalProperties": False,
        "properties": {
            "id": vocabulary(iris),
            "types": {"type": "array", "uniqueItems": True, "items": vocabulary(types)},
            "literals": {"type": "array", "uniqueItems": True, "items": literal},
        },
    }
    edge = {
        "type": "object",
        "required": ["subject", "predicate", "object", "kind"],
        "additionalProperties": False,
        "properties": {
            "subject": vocabulary(iris),
            "predicate": vocabulary(edge_predicates),
            "object": vocabulary(iris),
            "kind": {"type": "string", "enum": ["asserted", "domainRange"]},
        },
    }
    return {
        "$schema": "http://json-schema.org/draft-07/schema#",
        "title": "Baseball ontology explorer projection",
        "type": "object",
        "required": ["format", "ontology", "omittedBlankNodeStatements", "nodes", "edges"],
        "additionalProperties": False,
        "properties": {
            "format": {"const": FORMAT},
            "ontology": {"const": projection["ontology"]},
            "omittedBlankNodeStatements": {"type": "integer", "minimum": 0},
            "nodes": {"type": "array", "uniqueItems": True, "items": node},
            "edges": {"type": "array", "uniqueItems": True, "items": edge},
        },
        "x-lineagePredicates": [
            str(predicate) for predicate in LINEAGE_PREDICATES
            if str(predicate) in edge_predicates
        ],
    }


if __name__ == "__main__":
    from generate import main

    raise SystemExit(main())
