"""Public operator resolution (authentication & login gates removed)."""

import secrets
from fastapi import Depends
from sqlalchemy.orm import Session

import bcrypt
from app.core.database import get_db
from app.models.models import User


def _hash_unusable_password() -> str:
    """Generate a non-empty bcrypt hash for system operator records."""
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(secrets.token_bytes(32), salt).decode("utf-8")


def get_current_user(db: Session = Depends(get_db)) -> User:
    """Return an active public SOC operator without requiring authentication.

    Preserves existing User database records while allowing public access to all
    platform routes and audit logs.
    """
    user = (
        db.query(User)
        .filter(User.is_active == True, User.role == "admin")  # noqa: E712
        .first()
    )
    if user is None:
        user = db.query(User).filter(User.is_active == True).first()  # noqa: E712
    if user is None:
        user = User(
            email="public@cybersentinel.local",
            username="public-analyst",
            hashed_password=_hash_unusable_password(),
            role="admin",
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


def require_role(*_allowed_roles: str):
    """Pass-through dependency for public access mode."""

    def _public_operator(current_user: User = Depends(get_current_user)) -> User:
        return current_user

    return _public_operator
