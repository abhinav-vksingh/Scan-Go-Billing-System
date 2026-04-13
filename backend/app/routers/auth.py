"""
routers/auth.py — Authentication endpoints
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, RoleChecker
from app.models.user import User
from app.models.enums import UserRole
from app.schemas.user import UserCreate, UserResponse
from app.schemas.token import Token
from app.services import auth_service

router = APIRouter()

admin_only = RoleChecker([UserRole.admin])


@router.post("/register", response_model=UserResponse, status_code=201)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """Creates a new user account."""
    return auth_service.register_user(db, user_data)


@router.post("/login", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """OAuth2 compatible token login, getting an access token for future requests."""
    access_token = auth_service.authenticate_user(db, form_data.username, form_data.password)
    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=UserResponse)
def read_current_user(current_user: User = Depends(get_current_user)):
    """Returns the currently logged in user's profile information."""
    return current_user


@router.get("/users", response_model=List[UserResponse])
def list_users(
    role: Optional[UserRole] = Query(None, description="Filter by role"),
    db: Session = Depends(get_db),
    _: User = Depends(admin_only),
):
    """Admin only: List all users, optionally filtered by role."""
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    return query.order_by(User.name).all()

