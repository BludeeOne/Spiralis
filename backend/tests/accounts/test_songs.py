import pytest
from sqlalchemy import create_engine, inspect, text

from app.database.connection_to_db import Base, add_new_columns
from app.database.models import Song

C = {"name": "C", "pcs": [0, 4, 7], "root": 0, "suffix": "", "guesses": []}
AM = {"name": "Am", "pcs": [9, 0, 4], "root": 9, "suffix": "m", "guesses": [{"name": "C6", "pcs": [0, 4, 7, 9], "root": 0, "suffix": "6"}]}
PORCH = {"title": " Porch song ", "chords": [C, AM], "key_name": "C major", "style": "pop", "guitar": "acoustic", "capo": 3, "tuning": "drop_d", "picked_key": {"tonic": 7, "mode": "major"}, "bpm": 75}


def test_songs_need_an_account(browser):
    assert browser().post("/api/songs", json=PORCH).status_code == 401
    assert browser().put("/api/songs/1", json=PORCH).status_code == 401
    assert browser().get("/api/songs").status_code == 401
    assert browser().delete("/api/songs/1").status_code == 401


def test_a_saved_song_keeps_everything(erin, db):
    res = erin.post("/api/songs", json=PORCH)
    assert res.status_code == 201

    song = db.get(Song, res.json()["id"])
    assert (song.title, song.key_name, song.style, song.guitar, song.capo, song.tuning) == ("Porch song", "C major", "pop", "acoustic", 3, "drop_d")
    assert song.chords == [C, AM]
    assert song.bpm == 75
    assert song.picked_key == PORCH["picked_key"]


def test_a_song_can_let_go_of_its_picked_key(erin):
    song_id = erin.post("/api/songs", json=PORCH).json()["id"]
    assert erin.put(f"/api/songs/{song_id}", json=PORCH | {"picked_key": None}).json()["picked_key"] is None
    assert erin.get("/api/songs").json()[0]["picked_key"] is None


def test_a_song_from_before_tunings_is_in_standard(erin, db):
    song = db.get(Song, erin.post("/api/songs", json=PORCH).json()["id"])
    song.tuning = None
    db.commit()
    assert erin.get("/api/songs").json()[0]["tuning"] == "standard"


def test_a_song_without_a_name_is_untitled(erin):
    assert erin.post("/api/songs", json=PORCH | {"title": "  "}).json()["title"] == "Untitled"


def test_saving_again_changes_the_same_song(erin, db):
    song_id = erin.post("/api/songs", json=PORCH).json()["id"]
    res = erin.put(f"/api/songs/{song_id}", json=PORCH | {"title": "Porch song 2", "chords": [AM]})
    assert (res.json()["id"], res.json()["title"]) == (song_id, "Porch song 2")
    assert db.query(Song).one().chords == [AM]


def test_the_last_changed_song_is_listed_first(erin):
    first = erin.post("/api/songs", json=PORCH | {"title": "First"}).json()["id"]
    erin.post("/api/songs", json=PORCH | {"title": "Second"})
    assert [song["title"] for song in erin.get("/api/songs").json()] == ["Second", "First"]

    erin.put(f"/api/songs/{first}", json=PORCH | {"title": "First again"})
    song = erin.get("/api/songs").json()[0]
    assert song | PORCH == song | {"title": " Porch song "}  # all of the song comes along
    assert song["title"] == "First again"
    assert song["updated_at"].endswith("Z")


def test_a_deleted_song_is_gone(erin):
    song_id = erin.post("/api/songs", json=PORCH).json()["id"]
    erin.post("/api/songs", json=PORCH | {"title": "Stays"})
    assert erin.delete(f"/api/songs/{song_id}").status_code == 204
    assert [song["title"] for song in erin.get("/api/songs").json()] == ["Stays"]
    assert erin.delete(f"/api/songs/{song_id}").status_code == 404


def test_another_accounts_song_is_out_of_reach(erin, browser, db):
    song_id = erin.post("/api/songs", json=PORCH).json()["id"]

    other = browser()
    other.post("/api/auth/signup", json={"username": "other", "email": "other@example.com", "password": "open-strings"})
    assert other.get("/api/songs").json() == []
    assert other.put(f"/api/songs/{song_id}", json=PORCH | {"title": "Mine now"}).status_code == 404
    assert other.delete(f"/api/songs/{song_id}").status_code == 404
    assert db.get(Song, song_id).title == "Porch song"


@pytest.mark.parametrize("change", [{"chords": []}, {"title": "a" * 121}, {"style": "polka"}, {"capo": -1}, {"tuning": "drop_q"}, {"picked_key": {"tonic": 12, "mode": "major"}}, {"bpm": 500}])
def test_refuses_what_is_not_a_song(erin, change):
    assert erin.post("/api/songs", json=PORCH | change).status_code == 422


def test_an_older_database_gets_the_new_columns():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with engine.begin() as connection:
        connection.execute(text("ALTER TABLE songs DROP COLUMN capo"))
        connection.execute(text("INSERT INTO users VALUES (1, 'Erin', 'erin@example.com', 'hash', '2026-01-01')"))

    add_new_columns(engine)
    add_new_columns(engine)  # once they are there it changes nothing

    assert "capo" in {column["name"] for column in inspect(engine).get_columns("songs")}
    with engine.connect() as connection:
        assert connection.scalar(text("SELECT username FROM users")) == "Erin"
