from datetime import timedelta

import pytest
from sqlalchemy import select

from app.database.models import Guesses, User
from app.security import set_password
from tests.accounts.conftest import ERIN


def login(client, name="erin", password="wrong-strings"):
    return client.post("/api/auth/login", json={"login": name, "password": password})


def pass_time(db, **time):
    db.scalar(select(Guesses)).last_at -= timedelta(**time)
    db.commit()


def test_the_third_wrong_guess_starts_a_wait_even_for_the_right_password(erin, browser, db):
    client = browser()
    # a username and an email count as one account
    assert [login(client, name).status_code for name in ("erin", "erin@example.com", "ERIN")] == [401, 401, 429]

    res = login(client, password=ERIN["password"])
    assert res.status_code == 429
    assert "15 minutes" in res.json()["detail"]
    assert erin.get("/api/auth/me").status_code == 200  # who is signed in stays signed in

    pass_time(db, minutes=14, seconds=30)
    assert "1 minute." in login(client, password=ERIN["password"]).json()["detail"]
    pass_time(db, minutes=1)
    assert login(client, password=ERIN["password"]).status_code == 200


def test_signing_in_gives_all_three_guesses_back(erin, browser):
    client = browser()
    for _ in range(2):
        assert [login(client).status_code for _ in range(2)] == [401, 401]
        assert login(client, password=ERIN["password"]).status_code == 200


def test_the_wait_does_not_tell_who_has_an_account(erin, browser):
    def answers(name):
        return [(res.status_code, res.json()) for res in (login(browser(), name) for _ in range(4))]

    assert answers("erin") == answers("nobody")


def test_changing_the_password_has_the_same_limit(erin):
    change = {"current_password": "wrong-strings", "new_password": "closed-strings"}
    assert [erin.post("/api/auth/password", json=change).status_code for _ in range(3)] == [400, 400, 429]
    assert erin.post("/api/auth/password", json=change | {"current_password": ERIN["password"]}).status_code == 429


def test_a_reset_password_ends_the_wait(erin, browser, db):
    for _ in range(3):
        login(browser())
    set_password(db, db.scalar(select(User)), "closed-strings")
    assert login(browser(), password="closed-strings").status_code == 200


@pytest.mark.parametrize("name", ["' OR 1=1 --", "erin' --", "'; DROP TABLE users; --"])
def test_sql_in_a_name_is_only_text(erin, browser, name):
    assert login(browser(), name, ERIN["password"]).status_code == 401
    assert login(browser(), password=ERIN["password"]).status_code == 200
