from pathlib import Path

from rdflib import Graph


MODEL = Path(__file__).resolve().parents[1]

if __name__ == "__main__":
    Graph().parse(MODEL / "baseball.ttl", format="turtle").serialize(
        destination=MODEL / "baseball.owl.rdf", format="xml"
    )
