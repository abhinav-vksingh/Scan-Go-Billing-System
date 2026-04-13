"""
schemas/store.py — Schemas for Store model
"""
from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class StoreBase(BaseModel):
    name: str
    address: str
    pincode: str
    latitude: float
    longitude: float
    manager_id: Optional[int] = None
    is_active: bool = True
    image_url: Optional[str] = None

class StoreCreate(StoreBase):
    pass

class StoreUpdate(BaseModel):
    name: Optional[str] = None
    address: Optional[str] = None
    pincode: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    manager_id: Optional[int] = None
    is_active: Optional[bool] = None
    image_url: Optional[str] = None

class StoreResponse(StoreBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
