import pytest

from app import reset_password
from tests.accounts.conftest import ERIN


@pytest.fixture
def reset(db, monkeypatch):
    """Runs the command on the test database, with these answers typed in."""
    def run(account, *typed):
        answers = iter(typed)
        monkeypatch.setattr(reset_password, "init_db", lambda: None)
        monkeypatch.setattr(reset_password, "SessionLocal", lambda: db)
        monkeypatch.setattr(reset_password, "getpass", lambda prompt: next(answers))
        reset_password.main([account])
    return run


def can_sign_in(client, password):
    return client.post("/api/auth/login", json={"login": "Erin", "password": password}).status_code == 200


@pytest.mark.parametrize("account", ["erin", "Erin@example.com"])
def test_reset_sets_the_password_and_signs_out_everywhere(erin, browser, reset, account):
    reset(account, "closed-strings", "closed-strings")

    assert erin.get("/api/auth/me").status_code == 401
    assert not can_sign_in(browser(), ERIN["password"])
    assert can_sign_in(browser(), "closed-strings")


@pytest.mark.parametrize(
    "account, typed, says",
    [
        ("nobody", [], "no account"),
        ("erin", ["short"], "at least 8"),
        ("erin", ["closed-strings", "closed-string"], "don't match"),
    ],
)
def test_a_reset_that_goes_wrong_changes_nothing(erin, browser, reset, account, typed, says):
    with pytest.raises(SystemExit, match=says):
        reset(account, *typed)

    assert erin.get("/api/auth/me").status_code == 200
    assert can_sign_in(browser(), ERIN["password"])
