"""
schemas/order.py — Schemas for Orders and OrderItems
"""
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from app.models.enums import OrderStatus
from app.schemas.product import ProductResponse
from app.schemas.timeslot import TimeSlotResponse

class OrderCreate(BaseModel):
    store_id: int
    timeslot_id: int

class OrderStatusUpdate(BaseModel):
    status: OrderStatus

class OrderEtaUpdate(BaseModel):
    eta_minutes: int

class OrderItemResponse(BaseModel):
    id: int
    order_id: int
    product_id: Optional[int]
    inventory_id: Optional[int]
    quantity: int
    price: float  # Snapshot price
    product: Optional[ProductResponse] = None

    class Config:
        from_attributes = True

class OrderResponse(BaseModel):
    id: int
    customer_id: int
    store_id: int
    status: OrderStatus
    timeslot_id: Optional[int]
    total_price: float
    eta_minutes: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    ready_at: Optional[datetime] = None
    picked_at: Optional[datetime] = None
    
    timeslot: Optional[TimeSlotResponse] = None
    items: List[OrderItemResponse] = []

    class Config:
        from_attributes = True
