"""
schemas/token.py — Token schemas
"""
from pydantic import BaseModel
from typing import Optional   # ✅ important


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    user_id: Optional[int] = None   # ✅ fixed
    role: Optional[str] = None      # ✅ fixed
