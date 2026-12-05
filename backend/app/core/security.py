"""Public operator resolution with optional ADMIN_API_KEY guard for sensitive routes."""

import hmac
import secrets
import bcrypt
from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.models.models import User


def _hash_unusable_password() -> str:
    """Generate a non-empty bcrypt hash for system operator records."""
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(secrets.token_bytes(32), salt).decode("utf-8")


def get_current_user(db: Session = Depends(get_db)) -> User:
    """Return an active public SOC operator without requiring login credentials.

    Preserves existing User database records while allowing public access to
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
    """Enforce optional X-Admin-Key when ADMIN_API_KEY is configured in environment."""

    def _admin_or_public(
        request: Request,
        current_user: User = Depends(get_current_user),
    ) -> User:
        configured_key = get_settings().ADMIN_API_KEY
        if configured_key:
            provided = request.headers.get("X-Admin-Key", "")
            if not hmac.compare_digest(provided.encode("utf-8"), configured_key.encode("utf-8")):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Valid X-Admin-Key header required for this operation.",
                )
        return current_user

    return _admin_or_public
