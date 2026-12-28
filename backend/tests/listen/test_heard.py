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


def test_a_heard_chord_keeps_what_it_could_have_been(client):
    song = client.post("/api/heard", json=A_MINOR).json()["history"]
    guesses = [guess["name"] for guess in song[0]["guesses"]]

    assert len(guesses) == 3
    assert "Am" not in guesses
    assert "Am6" in guesses

    # they stay with it when the next chord comes, and are spelled in the key like the rest
    typed = client.post("/api/chords", json={"text": "F", "history": song, "key": {"tonic": 5, "mode": "major"}}).json()
    assert [guess["pcs"] for guess in typed["history"][0]["guesses"]] == [guess["pcs"] for guess in song[0]["guesses"]]


def test_guesses_are_spelled_in_the_key(client):
    b_flat = {"name": "A#", "pcs": [2, 5, 10], "root": 10, "suffix": ""}
    song = [{"name": "Gm", "pcs": [2, 7, 10], "root": 7, "suffix": "m", "guesses": [b_flat]}]
    answer = client.post("/api/chords", json={"text": "", "history": song, "key": {"tonic": 5, "mode": "major"}}).json()

    assert answer["history"][0]["guesses"][0]["name"] == "Bb"


# keys held on a MIDI keyboard: nothing to work out from a sound, so no chroma
KEYS = {"chroma": None, "pcs": [4, 7, 0], "bass": 4}


def test_names_the_exact_keys_of_a_keyboard(client):
    answer = client.post("/api/heard", json=KEYS).json()

    assert answer["chord"]["name"] == "C"
    assert answer["notes"] == ["E", "G", "C"]
    assert answer["history"] == [{"name": "C", "pcs": [0, 4, 7], "root": 0, "suffix": "", "guesses": [], "root_name": "C"}]


def test_keys_that_make_no_chord_add_nothing(client):
    song = client.post("/api/heard", json=KEYS).json()["history"]
    answer = client.post("/api/heard", json={"chroma": None, "pcs": [0, 1, 2], "bass": 0, "history": song}).json()

    assert answer["chord"] is None
    assert len(answer["history"]) == 1
