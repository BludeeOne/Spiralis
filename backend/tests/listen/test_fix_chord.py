"""typing the right chord in the place of one that was heard wrong"""
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routes.analyze import router

SONG = [
    {"name": "C", "pcs": [0, 4, 7], "root": 0, "suffix": ""},
    {"name": "C6", "pcs": [0, 4, 7, 9], "root": 0, "suffix": "6"},
    {"name": "G", "pcs": [2, 7, 11], "root": 7, "suffix": ""},
]


@pytest.fixture
def fix():
    # not app.main, which would open the real database
    app = FastAPI()
    app.include_router(router)
    client = TestClient(app)
    return lambda text, place: client.post("/api/chords", json={"text": text, "history": SONG, "replace": place})


def names(answer):
    return [chord["name"] for chord in answer.json()["history"]]


@pytest.mark.parametrize(("text", "place", "song"), [
    ("Am", 1, ["C", "Am", "G"]),
    ("Am", 0, ["Am", "C6", "G"]),
    ("Am", 2, ["C", "C6", "Am"]),
    ("Am F", 1, ["C", "Am", "F", "G"]),
    ("", 1, ["C", "C6", "G"]),
])
def test_the_typed_chord_takes_its_place(fix, text, place, song):
    assert names(fix(text, place)) == song


def test_the_last_chord_is_still_the_one_playing(fix):
    assert fix("Am", 1).json()["chord"]["name"] == "G"


@pytest.mark.parametrize(("text", "place"), [("Am", 3), ("Am", -1), ("H", 1)])
def test_what_cannot_be_fixed(fix, text, place):
    assert fix(text, place).status_code == 422
