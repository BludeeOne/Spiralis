"""
analyze.py — the routes for chords, scales and fingerings

Each one checks what it was sent (schemas.py) and passes it on to app/answers.py,
which works out the answer. What can't be answered comes back as a 422 with a
sentence for the user.

The sound itself never leaves the browser: `/api/heard` gets the notes that
frontend/src/audio/chroma.ts found in it.
"""
from fastapi import APIRouter, HTTPException

from app import answers
from app.schemas import HeardNotes, TypedChords

router = APIRouter(prefix="/api")


def _answer(work_out, **asked):
    try:
        return work_out(**asked)
    except answers.Refused as e:
        raise HTTPException(422, str(e)) from e


@router.post("/heard")
def heard(body: HeardNotes):
    return _answer(answers.heard, **body.model_dump())


@router.post("/chords")
def typed_chords(body: TypedChords):
    return _answer(answers.typed_chords, **body.model_dump())


@router.get("/scale")
def scale(root: int, mode: str):
    return _answer(answers.scale, root=root, mode=mode)


@router.get("/fingerings")
def chord_fingerings(root: int, suffix: str = "", tuning: str = "standard"):
    return _answer(answers.chord_fingerings, root=root, suffix=suffix, tuning=tuning)


@router.get("/chord-book")
def chord_book(tuning: str = "standard"):
    return _answer(answers.chord_book, tuning=tuning)


@router.get("/keyboards")
def chord_keyboards(root: int, suffix: str = ""):
    return _answer(answers.chord_keyboards, root=root, suffix=suffix)


@router.get("/progressions")
def style_progressions(style: str, tonic: int, mode: str):
    return _answer(answers.style_progressions, style=style, tonic=tonic, mode=mode)
