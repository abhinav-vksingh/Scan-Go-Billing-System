"""
schemas/user.py — User schemas for request and response validation
"""
from pydantic import BaseModel, EmailStr
from datetime import datetime
from app.models.enums import UserRole

class UserBase(BaseModel):
    name: str
    email: EmailStr

class UserCreate(UserBase):
    password: str
    role: UserRole = UserRole.customer

class UserResponse(UserBase):
    id: int
    role: UserRole
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True
