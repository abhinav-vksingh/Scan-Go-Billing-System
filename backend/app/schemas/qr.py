"""
schemas/qr.py — QR Token input and output schemas
"""
from pydantic import BaseModel
from datetime import datetime

class QRTokenResponse(BaseBase := BaseModel):
    order_id: int
    token: str
    expires_at: datetime
    is_verified: bool

    class Config:
        from_attributes = True

class QRVerifyRequest(BaseModel):
    token: str

class QRVerifyResponse(BaseModel):
    message: str
    order_id: int
    customer_id: int
