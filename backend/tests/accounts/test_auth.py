from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import select

from app.database.models import AuthToken, User
from app.security import COOKIE_NAME
from tests.accounts.conftest import ERIN


def login(client, name="Erin", password=ERIN["password"]):
    return client.post("/api/auth/login", json={"login": name, "password": password})


def test_signup_signs_you_in(erin):
    me = erin.get("/api/auth/me").json()
    assert (me["username"], me["email"]) == ("Erin", "erin@example.com")
    assert "password" not in str(me)


def test_password_and_token_are_not_stored_as_they_are(erin, db):
    assert ERIN["password"] not in db.scalar(select(User)).password_hash
    assert db.scalar(select(AuthToken)).token_hash != erin.cookies[COOKIE_NAME]


def test_scripts_cannot_read_the_cookie(browser):
    cookie = browser().post("/api/auth/signup", json=ERIN).headers["set-cookie"].lower()
    assert "httponly" in cookie
    assert "samesite=lax" in cookie


def test_the_cookie_is_not_secure_by_default_so_local_http_still_works(browser):
    # local dev and `npm run phone` reach the backend over plain http
    cookie = browser().post("/api/auth/signup", json=ERIN).headers["set-cookie"].lower()
    assert "secure" not in cookie


def test_the_cookie_is_marked_secure_in_production(browser, monkeypatch):
    import app.routes.auth as auth

    monkeypatch.setattr(auth, "SECURE_COOKIES", True)
    cookie = browser().post("/api/auth/signup", json=ERIN).headers["set-cookie"].lower()
    assert "secure" in cookie


@pytest.mark.parametrize(
    "change",
    [
        {"username": "er"},
        {"username": "erin smith"},
        {"email": "erin"},
        {"password": "short"},
        {"password": "é" * 37},  # 74 bytes, and bcrypt reads only 72
    ],
)
def test_signup_refuses_bad_details(browser, change):
    assert browser().post("/api/auth/signup", json=ERIN | change).status_code == 422


@pytest.mark.parametrize(
    "change, taken",
    [({"username": "erin", "email": "other@example.com"}, "username"), ({"username": "other"}, "email")],
)
def test_signup_refuses_a_taken_name_or_email(erin, browser, change, taken):
    res = browser().post("/api/auth/signup", json=ERIN | change)
    assert res.status_code == 409
    assert taken in res.json()["detail"]


def test_login_for_an_unknown_name_still_checks_a_password(erin, browser, monkeypatch):
    # a wrong name runs bcrypt against a dummy hash too, so the response time
    # can't reveal whether an account exists (user enumeration)
    import app.security as security

    checked = []
    real = security.verify_password
    monkeypatch.setattr(security, "verify_password", lambda pw, h: checked.append(h) or real(pw, h))

    assert browser().post("/api/auth/login", json={"login": "ghost", "password": "no-such-pass"}).status_code == 401
    assert checked == [security._DUMMY_HASH]


@pytest.mark.parametrize("name", ["Erin", "erin", " ERIN@example.com "])
def test_login_takes_a_username_or_an_email(erin, browser, name):
    client = browser()
    assert login(client, name).status_code == 200
    assert client.get("/api/auth/me").json()["username"] == "Erin"


def test_login_does_not_tell_who_has_an_account(erin, browser):
    wrong_password = login(browser(), password="wrong-strings")
    no_account = login(browser(), name="nobody")
    assert wrong_password.status_code == no_account.status_code == 401
    assert wrong_password.json() == no_account.json()


def test_logout_ends_the_session_itself(erin):
    token = erin.cookies[COOKIE_NAME]
    assert erin.post("/api/auth/logout").status_code == 204
    assert COOKIE_NAME not in erin.cookies

    erin.cookies.set(COOKIE_NAME, token)  # a copy of the old cookie is no use
    assert erin.get("/api/auth/me").status_code == 401


def test_logout_leaves_other_browsers_signed_in(erin, browser):
    phone = browser()
    login(phone)
    erin.post("/api/auth/logout")
    assert phone.get("/api/auth/me").status_code == 200


def test_an_old_session_runs_out(erin, db):
    db.scalar(select(AuthToken)).expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
    db.commit()
    assert erin.get("/api/auth/me").status_code == 401


def test_a_new_password_signs_out_every_other_browser(erin, browser):
    phone = browser()
    login(phone)
    change = {"current_password": ERIN["password"], "new_password": "closed-strings"}
    assert erin.post("/api/auth/password", json=change).status_code == 204

    assert erin.get("/api/auth/me").status_code == 200
    assert phone.get("/api/auth/me").status_code == 401
    assert login(phone).status_code == 401
    assert login(phone, password="closed-strings").status_code == 200


def test_a_new_password_needs_the_current_one(erin, browser):
    change = {"current_password": "wrong-strings", "new_password": "closed-strings"}
    assert erin.post("/api/auth/password", json=change).status_code == 400
    assert login(browser()).status_code == 200
