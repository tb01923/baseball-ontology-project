from pathlib import Path
import shutil


CORE_MODEL = Path(__file__).resolve().parents[1]
GENERATED = CORE_MODEL / "generated"


def main():
    GENERATED.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(CORE_MODEL / "ontology.ttl", GENERATED / "ontology.ttl")
    shutil.copyfile(CORE_MODEL / "shapes.ttl", GENERATED / "shapes.ttl")


if __name__ == "__main__":
    main()
