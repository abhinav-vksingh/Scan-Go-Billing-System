"""
schemas/inventory.py — Schemas for Inventory system
"""
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from app.schemas.product import ProductResponse

class InventoryBase(BaseModel):
    price: float = Field(..., gt=0, description="Price must be greater than 0")
    stock_quantity: int = Field(..., ge=0, description="Stock cannot be negative")

class InventoryCreate(InventoryBase):
    store_id: int
    product_id: int

class InventoryUpdate(BaseModel):
    price: Optional[float] = Field(None, gt=0)
    stock_quantity: Optional[int] = Field(None, ge=0)

class InventoryResponse(InventoryBase):
    id: int
    store_id: int
    product_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class InventoryDetailResponse(InventoryResponse):
    product: ProductResponse  # Includes full product details when fetching store inventory
