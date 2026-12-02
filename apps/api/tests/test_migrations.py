"""Alembic migration replay against the disposable test database."""

import os
import subprocess
import sys
from pathlib import Path


def test_migration_replay(test_engine, monkeypatch):
    api_dir = Path(__file__).resolve().parents[1]
    py = sys.executable
    env = {
        "PP_DATABASE_URL": test_engine.url.render_as_string(hide_password=False),
        "PATH": os.environ["PATH"],
        "SYSTEMROOT": os.environ["SYSTEMROOT"],
        "SystemDrive": os.environ["SystemDrive"],
    }
    for args in (["upgrade", "head"], ["downgrade", "base"], ["upgrade", "head"]):
        r = subprocess.run(
            [py, "-m", "alembic", "-c", "alembic.ini", *args],
            check=False,
            cwd=api_dir,
            capture_output=True,
            text=True,
            env=env,
        )
        assert r.returncode == 0, r.stderr
