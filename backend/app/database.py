from neo4j import GraphDatabase
from contextlib import contextmanager
from .config import get_settings

settings = get_settings()


class Neo4jDriver:
    _driver = None

    @classmethod
    def get_driver(cls):
        if cls._driver is None:
            cls._driver = GraphDatabase.driver(
                settings.neo4j_uri,
                auth=(settings.neo4j_user, settings.neo4j_password)
            )
        return cls._driver

    @classmethod
    def close(cls):
        if cls._driver is not None:
            cls._driver.close()
            cls._driver = None


@contextmanager
def get_db_session():
    """Context manager for Neo4j database sessions."""
    driver = Neo4jDriver.get_driver()
    session = driver.session()
    try:
        yield session
    finally:
        session.close()


def get_db():
    """Dependency for FastAPI routes."""
    driver = Neo4jDriver.get_driver()
    session = driver.session()
    try:
        yield session
    finally:
        session.close()
