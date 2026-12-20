from collections.abc import Generator
from functools import lru_cache

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings


class DatabaseNotConfiguredError(RuntimeError):
    """Raised when an endpoint needs a database that has no URL configured."""


@lru_cache
def get_postgres_engine() -> Engine:
    url = get_settings().database_url
    if not url:
        raise DatabaseNotConfiguredError("DATABASE_URL is not configured.")
    return create_engine(url, pool_pre_ping=True, pool_recycle=300)


@lru_cache
def get_postgres_session_factory() -> sessionmaker[Session]:
    return sessionmaker(
        bind=get_postgres_engine(),
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
    )


def get_postgres_session() -> Generator[Session, None, None]:
    session = get_postgres_session_factory()()
    try:
        yield session
    finally:
        session.close()


@lru_cache
def get_mysql_engine() -> Engine:
    url = get_settings().contact_database_url
    if not url:
        raise DatabaseNotConfiguredError("CONTACT_DATABASE_URL is not configured.")
    return create_engine(url, pool_pre_ping=True, pool_recycle=300)


@lru_cache
def get_mysql_session_factory() -> sessionmaker[Session]:
    return sessionmaker(
        bind=get_mysql_engine(),
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
    )


def get_mysql_session() -> Generator[Session, None, None]:
    session = get_mysql_session_factory()()
    try:
        yield session
    finally:
        session.close()
