"""the route that names a chord from the notes the browser heard"""
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routes.analyze import router

A_MINOR = {"chroma": [.9, 0, 0, 0, .8, 0, 0, 0, 0, 1, 0, .1], "pcs": [0, 4, 9], "bass": 9}
SILENCE = {"chroma": None, "pcs": [], "bass": None}


@pytest.fixture
def client():
    # not app.main, which would open the real database
    app = FastAPI()
    app.include_router(router)
    return TestClient(app)


def test_names_the_chord_and_adds_it_to_the_history(client):
    answer = client.post("/api/heard", json=A_MINOR).json()

    assert answer["chord"]["name"] == "Am"
    assert answer["notes"] == ["C", "E", "A"]
    assert [chord["name"] for chord in answer["history"]] == ["Am"]
    assert answer["key"] and answer["scales"]


def test_the_same_chord_again_is_not_added_twice(client):
    first = client.post("/api/heard", json=A_MINOR).json()
    again = client.post("/api/heard", json={**A_MINOR, "history": first["history"]}).json()

    assert len(again["history"]) == 1


def test_silence_keeps_the_history_but_names_nothing(client):
    song = client.post("/api/heard", json=A_MINOR).json()["history"]
    answer = client.post("/api/heard", json={**SILENCE, "history": song}).json()

    assert answer["chord"] is None
    assert answer["notes"] == []
    assert len(answer["history"]) == 1


@pytest.mark.parametrize("wrong", [
    {"chroma": [1, 0, 0]},
    {"chroma": [2] * 12},
    {"pcs": [12]},
    {"bass": -1},
    {"style": "polka"},
])
def test_refuses_what_cannot_be_notes(client, wrong):
    assert client.post("/api/heard", json={**A_MINOR, **wrong}).status_code == 422
