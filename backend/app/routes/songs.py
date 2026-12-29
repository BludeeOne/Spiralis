"""
songs.py — an account's saved songs

    GET    /api/songs        lists your songs, the last changed first
    POST   /api/songs        saves a new song
    PUT    /api/songs/{id}   saves over one of your songs
    DELETE /api/songs/{id}   deletes one of your songs

Another account's song answers 404, the same as one that doesn't exist.
"""

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.answers import MAX_SONG_CHORDS
from app.database.connection_to_db import get_db
from app.database.models import Song, User
from app.schemas import HistoryItem, PickedKey
from app.security import as_utc, current_user
from theory.fingerings import TUNINGS
from theory.styles import STYLES


router = APIRouter(prefix="/api/songs", tags=["songs"])


class SongIn(BaseModel):
    title: str = Field(default="", max_length=120)
    chords: list[HistoryItem] = Field(min_length=1, max_length=MAX_SONG_CHORDS)
    key_name: str | None = Field(default=None, max_length=32)
    style: str | None = None
    guitar: str | None = Field(default=None, max_length=16)
    capo: int = Field(default=0, ge=0, le=24)
    tuning: str = "standard"
    picked_key: PickedKey | None = None
    bpm: int | None = Field(default=None, ge=40, le=200)  # the same as in frontend/src/audio/songBeat.ts

    @field_validator("title")
    @classmethod
    def _title(cls, value: str) -> str:
        return value.strip() or "Untitled"

    @field_validator("style")
    @classmethod
    def _style(cls, value: str | None) -> str | None:
        if value is not None and value not in STYLES:
            raise ValueError(f"Invalid style: {value}")

        return value

    @field_validator("tuning")
    @classmethod
    def _tuning(cls, value: str) -> str:
        if value not in TUNINGS:
            raise ValueError(f"Invalid tuning: {value}")

        return value


class SongOut(BaseModel):
    id: int
    title: str
    chords: list[HistoryItem]
    key_name: str | None
    style: str | None
    guitar: str | None
    capo: int | None
    tuning: str
    picked_key: PickedKey | None
    bpm: int | None
    updated_at: datetime

    model_config = {"from_attributes": True}

    # a song from before there was a choice
    @field_validator("tuning", mode="before")
    @classmethod
    def _tuning(cls, value: str | None) -> str:
        return value or "standard"

    @field_validator("updated_at")
    @classmethod
    def _utc(cls, value: datetime) -> datetime:
        return as_utc(value)


def own_song(song_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)) -> Song:
    song = db.get(Song, song_id)

    if song is None or song.user_id != user.id:
        raise HTTPException(404, "That song is not in your songs")

    return song


@router.get("", response_model=list[SongOut])
def list_songs(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return db.scalars(select(Song).where(Song.user_id == user.id).order_by(Song.updated_at.desc(), Song.id.desc())).all()


@router.post("", response_model=SongOut, status_code=201)
def add_song(body: SongIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    song = Song(user_id=user.id, **body.model_dump())
    db.add(song)
    db.commit()

    return song


@router.put("/{song_id}", response_model=SongOut)
def save_song(body: SongIn, song: Song = Depends(own_song), db: Session = Depends(get_db)):
    for name, value in body.model_dump().items():
        setattr(song, name, value)
    db.commit()

    return song


@router.delete("/{song_id}", status_code=204)
def delete_song(song: Song = Depends(own_song), db: Session = Depends(get_db)):
    db.delete(song)
    db.commit()
