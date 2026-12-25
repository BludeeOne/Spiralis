"""a long song keeps every chord, up to the most a saved song can hold"""
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routes.analyze import KEY_CHORDS, router
from app.schemas import MAX_SONG_CHORDS

E_MAJOR = {"chroma": [0, 0, 0, 0, 1, 0, 0, 0, .8, 0, 0, .9], "pcs": [4, 8, 11], "bass": 4}
C = {"name": "C", "pcs": [0, 4, 7], "root": 0, "suffix": ""}
G = {"name": "G", "pcs": [2, 7, 11], "root": 7, "suffix": ""}


@pytest.fixture
def client():
    # not app.main, which would open the real database
    app = FastAPI()
    app.include_router(router)
    return TestClient(app)


def names(answer):
    return [chord["name"] for chord in answer.json()["history"]]


def test_typing_the_33rd_chord_keeps_the_first(client):
    answer = client.post("/api/chords", json={"text": "Em " + "C G " * 20})

    assert names(answer) == ["Em"] + ["C", "G"] * 20
    assert len(answer.json()["progression"]) == 41


def test_playing_the_33rd_chord_keeps_the_first(client):
    song = [G, C] * 20
    answer = client.post("/api/heard", json={**E_MAJOR, "history": song})

    assert names(answer) == ["G", "C"] * 20 + ["E"]


def test_the_key_follows_the_latest_chords(client):
    answer = client.post("/api/chords", json={"text": "C F G C " * 20 + "E A B E " * (KEY_CHORDS // 4)})

    assert answer.json()["key"]["name"] == "E major"


def test_a_full_song_says_so_instead_of_dropping_a_chord(client):
    song = [G, C] * (MAX_SONG_CHORDS // 2)

    assert len(names(client.post("/api/chords", json={"text": "", "history": song}))) == MAX_SONG_CHORDS
    for path, more in (("/api/chords", {"text": "E"}), ("/api/heard", E_MAJOR)):
        answer = client.post(path, json={**more, "history": song})
        assert answer.status_code == 422
        assert "full" in answer.json()["detail"]
