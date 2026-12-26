"""the chord book has every chord, each with the shapes the Listen page shows"""
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routes.analyze import router
from theory.chords import CHORD_TYPES
from theory.fingerings import TUNINGS


@pytest.mark.parametrize("tuning", TUNINGS)
def test_every_chord_is_in_the_book_once(tuning):
    # not app.main, which would open the real database
    app = FastAPI()
    app.include_router(router)
    client = TestClient(app)

    book = client.get("/api/chord-book", params={"tuning": tuning}).json()["chords"]

    assert len(book) == 12 * len(CHORD_TYPES)
    assert {(chord["root"], chord["suffix"]) for chord in book} == {(r, s) for r in range(12) for s in CHORD_TYPES}

    g7 = next(chord for chord in book if (chord["root"], chord["suffix"]) == (7, "7"))
    assert g7["pcs"] == [2, 5, 7, 11]
    assert g7["shapes"] == client.get("/api/fingerings", params={"root": 7, "suffix": "7", "tuning": tuning}).json()["shapes"]
    assert g7["keys"] == client.get("/api/keyboards", params={"root": 7, "suffix": "7"}).json()["shapes"]
    assert client.get("/api/chord-book", params={"tuning": "drop_q"}).status_code == 422
