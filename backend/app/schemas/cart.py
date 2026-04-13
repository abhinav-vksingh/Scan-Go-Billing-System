"""
schemas/cart.py — Pydantic schemas for Cart system
"""
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from app.schemas.inventory import InventoryDetailResponse

class CartItemBase(BaseModel):
    inventory_id: int
    quantity: int = Field(..., gt=0, description="Quantity must be at least 1")

class CartItemCreate(CartItemBase):
    store_id: int  # Required to ensure we're adding to the correct store's cart

class CartItemUpdate(BaseModel):
    id: int
    quantity: int = Field(..., gt=0, description="Quantity must be at least 1")

class CartItemResponse(BaseModel):
    id: int
    cart_id: int
    inventory_id: int
    quantity: int
    # Included from relationship
    inventory: InventoryDetailResponse
    subtotal: float

    class Config:
        from_attributes = True

class CartResponse(BaseModel):
    id: int
    customer_id: int
    store_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    items: List[CartItemResponse] = []
    total_value: float = 0.0

    class Config:
        from_attributes = True
