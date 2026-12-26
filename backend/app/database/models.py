"""
models.py — defines the database tables for Spiralis

This file contains the five tables used by the application:

    User       stores account information, including the hashed password
    AuthToken  keeps track of logged-in browsers and when their sessions expire
    Song       stores saved songs, including chords, key, style, guitar and capo
    Settings   stores a user's choices for the page, like left-handed
    Guesses    counts wrong passwords, so nobody can keep guessing

Each user can have multiple login tokens and saved songs. Both are
connected back to the user through a foreign key.

When a user is deleted, their tokens, saved songs and settings are deleted
with them as well.
"""

from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection_to_db import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    username: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    email: Mapped[str] = mapped_column(String(254), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(100))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    tokens: Mapped[list["AuthToken"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan"
    )

    songs: Mapped[list["Song"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan"
    )

    settings: Mapped["Settings | None"] = relationship(cascade="all, delete-orphan")


class AuthToken(Base):
    __tablename__ = "auth_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    user: Mapped[User] = relationship(back_populates="tokens")


class Song(Base):
    __tablename__ = "songs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(120))
    source: Mapped[str] = mapped_column(String(16), default="live")
    key_name: Mapped[str | None] = mapped_column(String(32), nullable=True)
    bpm: Mapped[float | None] = mapped_column(Float, nullable=True)
    chords: Mapped[list] = mapped_column(JSON, default=list)
    notes: Mapped[str] = mapped_column(Text, default="")
    style: Mapped[str | None] = mapped_column(String(16), nullable=True)
    guitar: Mapped[str | None] = mapped_column(String(16), nullable=True)
    capo: Mapped[int | None] = mapped_column(Integer, nullable=True)
    tuning: Mapped[str | None] = mapped_column(String(16), nullable=True)
    # only if the user picked the key, key_name is there either way
    picked_key: Mapped[dict | None] = mapped_column(JSON(none_as_null=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utcnow,
        onupdate=utcnow
    )

    user: Mapped[User] = relationship(back_populates="songs")


class Settings(Base):
    __tablename__ = "settings"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    # json, so a new setting doesn't need a new column
    choices: Mapped[dict] = mapped_column(JSON)


class Guesses(Base):
    __tablename__ = "guesses"

    # a username, or what was typed when there is no such account, so both are treated the same
    name: Mapped[str] = mapped_column(String(254), primary_key=True)
    count: Mapped[int] = mapped_column(Integer, default=0)
    last_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
