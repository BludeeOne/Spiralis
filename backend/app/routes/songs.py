"""
songs.py — saves an account's songs

    POST /api/songs        saves a new song
    PUT  /api/songs/{id}   saves over one of your songs

Another account's song answers 404, the same as one that doesn't exist.
"""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from app.database.connection_to_db import get_db
from app.database.models import Song, User
from app.schemas import HistoryItem
from app.security import current_user
from theory.styles import STYLES


router = APIRouter(prefix="/api/songs", tags=["songs"])


class SongIn(BaseModel):
    title: str = Field(default="", max_length=120)
    chords: list[HistoryItem] = Field(min_length=1, max_length=1000)
    key_name: str | None = Field(default=None, max_length=32)
    style: str | None = None
    guitar: str | None = Field(default=None, max_length=16)
    capo: int = Field(default=0, ge=0, le=24)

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


class SongOut(BaseModel):
    id: int
    title: str

    model_config = {"from_attributes": True}


def own_song(song_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)) -> Song:
    song = db.get(Song, song_id)

    if song is None or song.user_id != user.id:
        raise HTTPException(404, "That song is not in your songs")

    return song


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
