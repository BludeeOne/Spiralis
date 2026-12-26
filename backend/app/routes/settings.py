"""
settings.py — the choices an account remembers for the page

    GET /api/settings   the saved choices, or null before the first save
    PUT /api/settings   replaces them

Null tells the browser to save the choices it already has, so a new
account starts with those.
"""

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.connection_to_db import get_db
from app.database.models import Settings, User
from app.security import current_user


router = APIRouter(prefix="/api/settings", tags=["settings"])


class Choices(BaseModel):
    # the defaults fill in for a setting that is newer than the last save
    chord_shapes: bool = False
    left_handed: bool = False
    simple_guitar: bool = False
    simple_songs: bool = False


@router.get("", response_model=Choices | None)
def read_settings(user: User = Depends(current_user)):
    return user.settings and user.settings.choices


@router.put("", response_model=Choices)
def save_settings(
    body: Choices,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    db.merge(Settings(user_id=user.id, choices=body.model_dump()))
    db.commit()

    return body
