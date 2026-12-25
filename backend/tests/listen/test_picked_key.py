"""a key the user picked is used instead of the one the chords point to"""
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routes.analyze import router

G_MAJOR = {"tonic": 7, "mode": "major"}
SONG = "Cadd9 D Gsus4 Em7"   # in G, but found as C
E_MAJOR = {"chroma": [0, 0, 0, 0, 1, 0, 0, 0, .8, 0, 0, .9], "pcs": [4, 8, 11], "bass": 4}
SILENCE = {"chroma": None, "pcs": []}


@pytest.fixture
def client():
    # not app.main, which would open the real database
    app = FastAPI()
    app.include_router(router)
    return TestClient(app)


def numerals(answer):
    return [chord["simple"] for chord in answer["progression"]]


def test_a_picked_key_corrects_a_wrong_one(client):
    answer = client.post("/api/chords", json={"text": SONG, "key": G_MAJOR}).json()

    assert answer["key"] == {"name": "G major", "relative": "E minor", "tonic": 7, "mode": "major"}
    assert numerals(answer) == ["IV", "V", "I", "vi"]
    assert {chord["name"] for chord in answer["suggestions"]} <= {"G", "Am", "Bm", "C", "D", "F#dim"}


def test_no_picked_key_finds_it_from_the_chords(client):
    song = {"text": "G C D G"}
    found = client.post("/api/chords", json=song).json()

    assert found["key"]["name"] == "G major"
    assert client.post("/api/chords", json={**song, "key": None}).json() == found


@pytest.mark.parametrize(("path", "nothing"), [("/api/chords", {"text": ""}), ("/api/heard", SILENCE)])
def test_a_picked_key_needs_no_chords(client, path, nothing):
    answer = client.post(path, json={**nothing, "key": {"tonic": 9, "mode": "minor"}}).json()

    assert answer["key"]["name"] == "A minor"
    assert answer["scales"]
    assert answer["history"] == answer["suggestions"] == []
    assert answer["chord"] is None


def test_a_picked_key_stays_when_a_chord_from_another_is_played(client):
    song = client.post("/api/chords", json={"text": SONG, "key": G_MAJOR}).json()["history"]
    answer = client.post("/api/heard", json={**E_MAJOR, "history": song, "key": G_MAJOR}).json()

    assert answer["chord"]["name"] == "E"
    assert answer["key"]["name"] == "G major"


def test_chords_are_spelled_in_the_picked_key(client):
    def name(tonic):
        return client.post("/api/chords", json={"text": "A#", "key": {"tonic": tonic, "mode": "major"}}).json()["history"][0]["name"]

    assert name(5) == "Bb"
    assert name(11) == "A#"


@pytest.mark.parametrize("key", [{"tonic": 12, "mode": "major"}, {"tonic": -1, "mode": "minor"}, {"tonic": 0, "mode": "dorian"}, {"tonic": 0}])
def test_a_key_that_does_not_exist_is_refused(client, key):
    assert client.post("/api/chords", json={"text": "C", "key": key}).status_code == 422
