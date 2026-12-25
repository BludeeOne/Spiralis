"""
security.py — handles passwords and login sessions for Spiralis

This file is gonna be the way to maintin passwords and protections for users

Passwords are hashed with bcrypt before being stored in the database.
Bcrypt also adds a salt to each hash, so two accounts with the same
password will still have different stored values muhaha

Login sessions use random tokens stored in browser cookies. The database
only keeps a SHA-256 hash of each token, so the original token is never
stored alongside the user information.

The main pieces are:

    hash_password()     hashes a password before saving it
    verify_password()   checks a password against its stored hash
    try_password()      the same for a person signing in, who gets three guesses
    check_password()    refuses a new password that is too short or too long
    set_password()      changes a password and ends the user's sessions
    find_user()         finds an account by username or email
    create_session()    creates a new login session
    end_session()       removes a single login session
    end_all_sessions()  removes all sessions belonging to a user
    optional_user()     checks for a logged-in user, if one exists
    current_user()      requires a logged-in user

Sessions last 30 days and are stored in an httpOnly cookie. This feels long but google said im good

I use database-backed sessions instead of JWTs because removing a
session from the database immediately logs that browser out. It also
means we don't have to manage a separate signing key.

Bcrypt only processes the first 72 bytes of a password, so signup
rejects longer passwords rather than silently ignoring the extra bytes.
"""

import hashlib
import math
import os
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
from fastapi import Cookie, Depends, HTTPException
from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session

from app.database.connection_to_db import get_db
from app.database.models import AuthToken, Guesses, User

COOKIE_NAME = "spiralis_session"
SESSION_DAYS = 30

# Send the session cookie only over https when this is set. It stays off by
# default so local dev over plain http, and `npm run phone` (an https page that
# proxies to the backend over http), keep working. Set SPIRALIS_SECURE_COOKIES=1
# in production, where the site is served over https, so the login cookie is
# never sent in the clear.
SECURE_COOKIES = os.getenv("SPIRALIS_SECURE_COOKIES", "").strip().lower() in {"1", "true", "yes", "on"}
MAX_PASSWORD_BYTES = 72
MAX_GUESSES = 3
GUESS_WAIT = timedelta(minutes=15)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:
        # passwords over 72 bytes or invalid hashes are not a match
        return False


# A hash that no password matches, so a login for a name without an account can
# still run bcrypt and take the same time as one for a real account. Without it,
# a wrong name returned much faster than a wrong password, which let an attacker
# tell which usernames and emails are registered just by timing the response.
_DUMMY_HASH = bcrypt.hashpw(b"no-account-placeholder", bcrypt.gensalt()).decode()


def check_password(password: str) -> str:
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters")

    if len(password.encode()) > MAX_PASSWORD_BYTES:
        raise ValueError(f"Password must be at most {MAX_PASSWORD_BYTES} bytes")

    return password


def find_user(db: Session, login: str) -> User | None:
    who = login.strip().lower()

    return db.scalar(
        select(User).where(or_(func.lower(User.username) == who, User.email == who))
    )


def _too_many(guesses: Guesses) -> HTTPException:
    left = as_utc(guesses.last_at) + GUESS_WAIT - datetime.now(timezone.utc)
    minutes = max(1, math.ceil(left.total_seconds() / 60))

    return HTTPException(429, f"Too many wrong passwords. Try again in {minutes} minute{'' if minutes == 1 else 's'}.")


def try_password(db: Session, user: User | None, login: str, password: str) -> bool:
    """
    Checks a password, and after three wrong ones refuses even the right one
    for 15 minutes. A name without an account (user is None) gets the same
    answers, so they don't tell who has one.
    """
    name = user.username.lower() if user else login.strip().lower()
    now = datetime.now(timezone.utc)

    # sqlite lets one request write at a time, so from here to the commit no other one can count.
    # counting before checking means guesses sent all at once don't slip past the limit
    db.execute(delete(Guesses).where(Guesses.last_at < now - GUESS_WAIT), execution_options={"synchronize_session": False})
    guesses = db.get(Guesses, name, populate_existing=True) or Guesses(name=name, count=0)

    if guesses.count >= MAX_GUESSES:
        db.commit()
        raise _too_many(guesses)

    guesses.count += 1
    guesses.last_at = now
    db.add(guesses)
    db.commit()

    # always run bcrypt, against a dummy hash when there is no such account, so
    # a wrong name and a wrong password take the same time to answer
    ok = verify_password(password, user.password_hash if user else _DUMMY_HASH)

    if user and ok:
        forget_guesses(db, user)
        return True

    if guesses.count >= MAX_GUESSES:
        raise _too_many(guesses)

    return False


def forget_guesses(db: Session, user: User) -> None:
    db.execute(delete(Guesses).where(Guesses.name == user.username.lower()))
    db.commit()


def _digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def as_utc(dt: datetime) -> datetime:
    # sqlite returns datetimes without timezone information
    # the values were stored in utc, so we add it back here
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def create_session(db: Session, user: User) -> tuple[str, datetime]:
    token = secrets.token_urlsafe(32)
    expires = datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS)

    db.add(AuthToken(
        token_hash=_digest(token),
        user_id=user.id,
        expires_at=expires
    ))
    db.commit()

    return token, expires


def end_session(db: Session, token: str | None) -> None:
    if not token:
        return

    row = db.scalar(
        select(AuthToken).where(AuthToken.token_hash == _digest(token))
    )

    if row:
        db.delete(row)
        db.commit()


def end_all_sessions(db: Session, user: User, keep: str | None = None) -> None:
    # remove every session except the current browser, if requested
    keep_hash = _digest(keep) if keep else None

    for row in list(user.tokens):
        if row.token_hash != keep_hash:
            db.delete(row)

    db.commit()


def set_password(db: Session, user: User, password: str, keep: str | None = None) -> None:
    user.password_hash = hash_password(password)
    end_all_sessions(db, user, keep)  # commits the new password too
    forget_guesses(db, user)


def optional_user(
    token: str | None = Cookie(default=None, alias=COOKIE_NAME),
    db: Session = Depends(get_db),
) -> User | None:
    # check whether the browser has a valid login session
    if not token:
        return None

    row = db.scalar(
        select(AuthToken).where(AuthToken.token_hash == _digest(token))
    )

    if row is None:
        return None

    if as_utc(row.expires_at) < datetime.now(timezone.utc):
        db.delete(row)
        db.commit()
        return None

    return row.user


def current_user(user: User | None = Depends(optional_user)) -> User:
    # some routes require an account before they can continue
    if user is None:
        raise HTTPException(401, "Not logged in")

    return user
