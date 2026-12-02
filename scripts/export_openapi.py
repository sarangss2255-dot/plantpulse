"""Export the FastAPI app's OpenAPI document without starting a server.

Reads the ASGI app defined in ``apps/api/app/main.py`` via
``create_app()`` and writes the JSON document to
``packages/types/openapi.json``. No network calls and no database
connections are made.

Usage (from the repository root, via the api venv interpreter):
    apps\\api\\.venv\\Scripts\\python scripts\\export_openapi.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API_DIR = ROOT / "apps" / "api"
OUTPUT_PATH = ROOT / "packages" / "types" / "openapi.json"


def main() -> int:
    # Allow ``import app.main`` when running from the repo root.
    sys.path.insert(0, str(API_DIR))

    from app.main import create_app  # noqa: E402  (path set up above)

    document = create_app().openapi()

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(
        json.dumps(document, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    print(f"wrote {OUTPUT_PATH.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
