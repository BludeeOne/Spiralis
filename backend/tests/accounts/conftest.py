import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.database.connection_to_db import Base, get_db
from app.routes.auth import router as auth_router
from app.routes.settings import router as settings_router
from app.routes.songs import router as songs_router

ERIN = {"username": "Erin", "email": "Erin@example.com", "password": "open-strings"}


@pytest.fixture
def db():
    # in memory, so a test never touches the real spiralis.db
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield session
    engine.dispose()


@pytest.fixture
def browser(db):
    """Makes browsers, each with its own cookies. Not app.main, which would open the real database."""
    app = FastAPI()
    app.include_router(auth_router)
    app.include_router(settings_router)
    app.include_router(songs_router)
    app.dependency_overrides[get_db] = lambda: db
    return lambda: TestClient(app)


@pytest.fixture
def erin(browser):
    client = browser()
    assert client.post("/api/auth/signup", json=ERIN).status_code == 201
    return client
