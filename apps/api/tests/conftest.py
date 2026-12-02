"""Shared pytest fixtures for the API test suite."""

from collections.abc import Generator

import pytest
import sqlalchemy as sa
from sqlalchemy import Engine, create_engine

from app.config import get_settings

TEST_DATABASE = "plantpulse_test"


def _test_database_url(database: str) -> sa.engine.URL:
    """Derive a URL for the same server/credentials with a different database."""
    return sa.make_url(get_settings().database_url).set(database=database)


@pytest.fixture
def test_engine() -> Generator[Engine, None, None]:
    """Yield an engine against a disposable `plantpulse_test` database.

    The database is dropped and recreated on setup and dropped on teardown, so
    each test gets a clean instance and leaves no state behind. If the database
    server is unreachable this fails loudly (no skips) — the suite requires a
    real PostgreSQL server.
    """
    admin_engine = create_engine(
        _test_database_url("postgres"),
        isolation_level="AUTOCOMMIT",
        connect_args={"connect_timeout": 5},
    )
    with admin_engine.connect() as conn:
        conn.execute(sa.text(f'DROP DATABASE IF EXISTS "{TEST_DATABASE}"'))
        conn.execute(sa.text(f'CREATE DATABASE "{TEST_DATABASE}"'))

    engine = create_engine(
        _test_database_url(TEST_DATABASE), connect_args={"connect_timeout": 5}
    )
    try:
        yield engine
    finally:
        engine.dispose()
        with admin_engine.connect() as conn:
            conn.execute(sa.text(f'DROP DATABASE IF EXISTS "{TEST_DATABASE}"'))
        admin_engine.dispose()
