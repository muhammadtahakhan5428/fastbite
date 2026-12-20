from sqlalchemy.orm import DeclarativeBase


class PostgresBase(DeclarativeBase):
    """Declarative base for Neon Postgres models."""


class MysqlBase(DeclarativeBase):
    """Declarative base for the MySQL contact database."""
