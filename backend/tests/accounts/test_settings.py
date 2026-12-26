from app.database.models import Settings, User

LEFTY = {"chord_shapes": True, "left_handed": True, "simple_guitar": True, "simple_songs": True}


def test_settings_need_an_account(browser):
    assert browser().get("/api/settings").status_code == 401
    assert browser().put("/api/settings", json=LEFTY).status_code == 401


def test_a_new_account_has_no_settings_yet(erin):
    assert erin.get("/api/settings").json() is None


def test_settings_follow_you_to_another_browser(erin, browser):
    erin.put("/api/settings", json=LEFTY)

    phone = browser()
    phone.post("/api/auth/login", json={"login": "Erin", "password": "open-strings"})
    assert phone.get("/api/settings").json() == LEFTY

    phone.put("/api/settings", json=LEFTY | {"left_handed": False})
    assert erin.get("/api/settings").json()["left_handed"] is False


def test_settings_belong_to_one_account(erin, browser):
    erin.put("/api/settings", json=LEFTY)

    other = browser()
    other.post("/api/auth/signup", json={"username": "other", "email": "other@example.com", "password": "open-strings"})
    assert other.get("/api/settings").json() is None


def test_a_setting_newer_than_the_last_save_is_off(erin, db):
    db.add(Settings(user_id=erin.get("/api/auth/me").json()["id"], choices={"left_handed": True}))
    db.commit()
    assert erin.get("/api/settings").json() == {"chord_shapes": False, "left_handed": True, "simple_guitar": False, "simple_songs": False}


def test_a_setting_that_is_gone_is_left_out(erin, db):
    db.add(Settings(user_id=erin.get("/api/auth/me").json()["id"], choices={"simple_theory": True, "left_handed": True}))
    db.commit()
    assert erin.get("/api/settings").json() == {"chord_shapes": False, "left_handed": True, "simple_guitar": False, "simple_songs": False}


def test_settings_go_when_the_account_does(erin, db):
    erin.put("/api/settings", json=LEFTY)
    db.delete(db.query(User).one())
    db.commit()
    assert db.query(Settings).count() == 0
