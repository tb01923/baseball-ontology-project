import argparse
import sys
from pathlib import Path
from xml.sax import SAXException

from rdflib import Graph
from rdflib.compare import isomorphic
from rdflib.exceptions import ParserError

from explorer_projection import build_projection, build_schema, json_bytes


MODEL = Path(__file__).resolve().parents[1]


def build_artifacts(graph):
    projection = build_projection(graph)
    return {
        "baseball.owl.rdf": graph.serialize(format="xml", encoding="utf-8"),
        "explorer-model.json": json_bytes(projection),
        "explorer-schema.json": json_bytes(build_schema(projection)),
    }


def stale_artifacts(graph, output_dir, artifacts):
    stale = []
    for name, content in artifacts.items():
        path = output_dir / name
        if not path.is_file():
            stale.append(f"{path}: missing")
        elif name == "baseball.owl.rdf":
            try:
                published = Graph().parse(path, format="xml")
            except (SAXException, ParserError, ValueError) as error:
                stale.append(f"{path}: invalid RDF/XML ({error})")
            else:
                if not isomorphic(graph, published):
                    stale.append(f"{path}: RDF graph differs from Turtle")
        elif path.read_bytes() != content:
            stale.append(f"{path}: differs from generated output")
    return stale


def main():
    parser = argparse.ArgumentParser(description="Generate all model publications from Turtle.")
    parser.add_argument("--source", type=Path, default=MODEL / "baseball.ttl")
    parser.add_argument("--output-dir", type=Path, default=MODEL / "generated")
    parser.add_argument("--check", action="store_true", help="Report missing or stale outputs without writing.")
    args = parser.parse_args()
    graph = Graph().parse(args.source, format="turtle")
    artifacts = build_artifacts(graph)
    if args.check:
        stale = stale_artifacts(graph, args.output_dir, artifacts)
        if stale:
            print("Missing, invalid, or stale generated artifacts:\n" + "\n".join(stale), file=sys.stderr)
            return 1
        print("Generated model artifacts match the Turtle source.")
        return 0
    args.output_dir.mkdir(parents=True, exist_ok=True)
    for name, content in artifacts.items():
        (args.output_dir / name).write_bytes(content)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
