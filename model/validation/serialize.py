from pathlib import Path

from rdflib import Graph


MODEL = Path(__file__).resolve().parents[1]

if __name__ == "__main__":
    generated = MODEL / "generated"
    generated.mkdir(parents=True, exist_ok=True)
    Graph().parse(MODEL / "baseball.ttl", format="turtle").serialize(
        destination=generated / "baseball.owl.rdf", format="xml"
    )
