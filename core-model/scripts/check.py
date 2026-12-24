import subprocess
import sys
import tempfile
from pathlib import Path

from pyshacl import validate


CORE_MODEL = Path(__file__).resolve().parents[1]
REPOSITORY = CORE_MODEL.parent
SCRIPTS = CORE_MODEL / "scripts"
GENERATED = CORE_MODEL / "generated"
AUTHORED_AND_GENERATED = (
    CORE_MODEL / "ontology.ttl",
    CORE_MODEL / "shapes.ttl",
    CORE_MODEL / "explorer.ttl",
    GENERATED / "ontology.ttl",
    GENERATED / "shapes.ttl",
)


def validate_generated_shapes(data_graph):
    return validate(
        data_graph,
        shacl_graph=str(GENERATED / "shapes.ttl"),
        inference="none",
    )


def run(command):
    subprocess.run(command, cwd=REPOSITORY, check=True)


def main():
    run([sys.executable, str(SCRIPTS / "build.py")])

    print("== Parse authored and generated Turtle with RIOT ==", flush=True)
    for path in AUTHORED_AND_GENERATED:
        run(["riot", "--validate", str(path)])

    print("== Validate generated ontology against OWL 2 DL ==", flush=True)
    with tempfile.TemporaryDirectory() as temp_dir:
        run(
            [
                "robot",
                "validate-profile",
                "--profile",
                "DL",
                "--input",
                str(GENERATED / "ontology.ttl"),
                "--output",
                str(Path(temp_dir) / "profile-report.txt"),
            ]
        )

        print("== Reason over generated ontology with HermiT ==", flush=True)
        run(
            [
                "robot",
                "reason",
                "--reasoner",
                "HermiT",
                "--input",
                str(GENERATED / "ontology.ttl"),
                "--output",
                str(Path(temp_dir) / "reasoned-ontology.ttl"),
            ]
        )

    print("== Run core-model unittest suite ==", flush=True)
    run(
        [
            sys.executable,
            "-m",
            "unittest",
            "discover",
            "-s",
            "core-model/tests",
            "-v",
        ]
    )


if __name__ == "__main__":
    main()
