"""
schemas.py The tal between front and backend

Pydantic models for everything that crosses the wire. The frontend panels read
these field names directly, so renaming a field here is a breaking change for
the components in frontend/src/components/ (and types.ts mirrors them).

Conventions
  - Pitch classes are ints 0–11 with C = 0
  - `pending` lists theory functions that raised NotImplementedError, so the UI
    can say "waiting on chords.identify" instead of showing blank boxes.
"""
from typing import Annotated, Literal

from pydantic import BaseModel, Field

MAX_SONG_CHORDS = 1000   # playing, typing and saving all stop here


class Chord(BaseModel):
    name: str
    pcs: list[int]
    root: int
    suffix: str


class HistoryItem(Chord):
    #what a heard chord could have been instead, the likeliest first. Empty for a typed one
    guesses: list[Chord] = Field(default_factory=list, max_length=3)


class PickedKey(BaseModel):
    #a key the user picked, instead of the one the chords point to
    tonic: int = Field(ge=0, le=11)
    mode: Literal["major", "minor"]


class HeardNotes(BaseModel):
    #what frontend/src/audio/chroma.ts found in a piece of sound. Without a chroma, pcs are the exact keys held on a keyboard, or empty for silence
    chroma: list[Annotated[float, Field(ge=0, le=1)]] | None = Field(min_length=12, max_length=12)
    pcs: list[Annotated[int, Field(ge=0, le=11)]] = Field(max_length=12)
    bass: int | None = Field(default=None, ge=0, le=11)
    history: list[HistoryItem] = Field(default_factory=list)   # the chords so far
    style: str | None = None
    key: PickedKey | None = None


class TypedChords(BaseModel):
    #incase theyd rather just write intheir song without having to play it
    text: str = Field(max_length=2000)   # e.g. "C G7 Am F"
    history: list[HistoryItem] = Field(default_factory=list)   # the chords so far
    replace: int | None = Field(default=None, ge=0)   # the place of the chord the text corrects, or None to add at the end
    style: str | None = None              # "pop", or None for any style
    key: PickedKey | None = None         # None finds the key from the chords
