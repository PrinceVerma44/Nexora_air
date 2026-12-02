"""Secure administrator bootstrap command.

Usage:
    python -m app.scripts.create_admin
    python -m app.scripts.create_admin --email admin@example.com --name "Prince Verma"
"""

import argparse
import getpass
import sys

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.schemas.auth import UserCreate
from app.services.auth_service import create_user, get_user_by_email


def bootstrap_admin(email: str, password: str, full_name: str) -> None:
    if not email or not password:
        print(
            "Error: Admin email and password are required. "
            "Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD in .env "
            "or pass --email and enter password interactively.",
            file=sys.stderr,
        )
        sys.exit(1)

    if len(password) < 10:
        print("Error: Admin password must be at least 10 characters.", file=sys.stderr)
        sys.exit(1)

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing = get_user_by_email(db, email)
        if existing is not None:
            print(f"Administrator '{existing.email}' already exists (role={existing.role}).")
            return

        user = create_user(
            db,
            UserCreate(
                full_name=full_name,
                email=email,
                password=password,
                role="admin",
            ),
        )
        print(f"Created administrator account: id={user.id}, email={user.email}")
    finally:
        db.close()


def main() -> None:
    settings = get_settings()
    parser = argparse.ArgumentParser(description="Bootstrap initial NEXORA administrator.")
    parser.add_argument("--email", default=settings.BOOTSTRAP_ADMIN_EMAIL)
    parser.add_argument("--name", default=settings.BOOTSTRAP_ADMIN_NAME)
    parser.add_argument("--password", default=settings.BOOTSTRAP_ADMIN_PASSWORD)
    args = parser.parse_args()

    email = (args.email or "").strip()
    if not email:
        email = input("Admin email: ").strip()

    password = args.password or ""
    if not password:
        password = getpass.getpass("Admin password (min 10 chars): ")

    bootstrap_admin(email=email, password=password, full_name=args.name)


if __name__ == "__main__":
    main()
