"""Database engine, session factory, and FastAPI session dependency."""

from collections.abc import Generator
from functools import cache
from typing import Any

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings


class Base(DeclarativeBase):
    """Declarative base class for ORM models."""


@cache
def get_engine() -> Engine:
    """Create the engine on first use so importing this module never needs a live DB."""
    return create_engine(get_settings().database_url)


@cache
def get_session_factory() -> sessionmaker[Session]:
    """Build the session factory bound to the cached engine."""
    return sessionmaker(bind=get_engine(), autoflush=False)


def get_db() -> Generator[Session, None, None]:
    """Yield one session for the request and close it when the caller is done."""
    session = get_session_factory()()
    try:
        yield session
    finally:
        session.close()


def __getattr__(name: str) -> Any:
    """Expose lazy `engine` and `SessionLocal` module attributes (PEP 562)."""
    if name == "engine":
        return get_engine()
    if name == "SessionLocal":
        return get_session_factory()
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
