"""
reset_password.py — sets a new password for an account that forgot its own

Run it on the computer that has the database, from backend/ with the venv
active. It takes a username or an email:

    python -m app.reset_password erin

It asks for the new password without showing it, then signs the account
out everywhere. Songs and settings stay as they are.
"""

import argparse
import sys
from getpass import getpass

from app.database.connection_to_db import SessionLocal, init_db
from app.security import check_password, find_user, set_password


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(prog="python -m app.reset_password", description="Set a new password for an account.")
    parser.add_argument("account", help="a username or an email")
    account = parser.parse_args(argv).account

    init_db()

    with SessionLocal() as db:
        user = find_user(db, account)
        if user is None:
            sys.exit(f"There is no account for {account}.")

        try:
            password = check_password(getpass(f"New password for {user.username}, at least 8 characters: "))
        except ValueError as err:
            sys.exit(f"{err}. Nothing changed.")

        if getpass("The same password again: ") != password:
            sys.exit("Those two don't match. Nothing changed.")

        set_password(db, user, password)
        print(f"Done. {user.username} can sign in with the new password.")


if __name__ == "__main__":
    main()
