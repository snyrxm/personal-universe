"""Check the static files referenced by the portfolio and Snowflake project."""
import json
from pathlib import Path
import re

PUBLIC = Path(__file__).resolve().parents[1] / "public"


def validate(root=PUBLIC):
    for name in ("apartment.png", "computers.jpg", "garden.jpg", "ruins.jpg"):
        if not (root / "scenes" / name).stat().st_size:
            raise ValueError(f"Empty scene: {name}")
    registry = (PUBLIC.parent / "src/laboratory/projects.ts").read_text()
    paths = re.findall(r'"(/laboratory/snowflake/[^"]+\.(?:webp|svg|json))"', registry)
    if not paths:
        raise ValueError("Missing Snowflake assets")
    for url in set(paths):
        path = (root / url.lstrip("/")).resolve()
        if not path.is_relative_to(root.resolve()) or not path.stat().st_size:
            raise ValueError(f"Invalid asset: {url}")
        if path.suffix == ".json":
            record = json.loads(path.read_text())
            if (record["schemaVersion"] != 1 or record["engine"] != "snowflake-browser-1"
                    or record["mode"] not in ("procedural", "growth")
                    or record["parameters"]["seed"] != record["seed"]):
                raise ValueError(f"Invalid specimen: {url}")
    return len(set(paths))


if __name__ == "__main__":
    print(f"Validated 4 scenes and {validate()} Snowflake assets")
