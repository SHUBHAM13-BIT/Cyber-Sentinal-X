"""Authentication and user profile routes."""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.models.models import User
from app.schemas.schemas import TokenOut, UserLogin, UserOut, UserRegister
from app.services.audit import record_audit_event

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, request: Request, db: Session = Depends(get_db)):
    """Register a new analyst account and return a JWT token."""
    existing = (
        db.query(User)
        .filter((User.email == payload.email) | (User.username == payload.username))
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Username or email already registered",
        )

    # First registered account on an empty DB bootstraps initial admin access;
    # all subsequent self-registrations receive the standard 'analyst' role.
    assigned_role = "admin" if db.query(User).count() == 0 else "analyst"

    user = User(
        email=payload.email,
        username=payload.username,
        hashed_password=hash_password(payload.password),
        role=assigned_role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=user.username,
        action="user.register",
        resource_type="user",
        resource_id=str(user.id),
        details=f"New {assigned_role} account registered",
        ip_address=ip_addr,
    )

    token = create_access_token({"sub": user.username, "role": user.role})
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenOut)
def login(payload: UserLogin, request: Request, db: Session = Depends(get_db)):
    """Authenticate user credentials and issue a JWT token."""
    user = db.query(User).filter(User.username == payload.username).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled",
        )

    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=user.username,
        action="user.login",
        resource_type="user",
        resource_id=str(user.id),
        details="Successful login",
        ip_address=ip_addr,
    )

    token = create_access_token({"sub": user.username, "role": user.role})
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    """Return the currently authenticated user's profile."""
    return UserOut.model_validate(current_user)
