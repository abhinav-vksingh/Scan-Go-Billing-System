"""
schemas/manager.py — Request/response schemas for the Manager dashboard.
"""
from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class WorkerAssignRequest(BaseModel):
    """Request body for assigning a worker to the manager's store."""
    worker_id: int


class StoreWorkerResponse(BaseModel):
    """Info about a worker assigned to a store."""
    id: int
    worker_id: int
    store_id: int
    assigned_at: datetime
    worker_name: Optional[str] = None
    worker_email: Optional[str] = None

    class Config:
        from_attributes = True


class StoreStatsResponse(BaseModel):
    """Aggregate stats for the manager's store."""
    total_orders: int
    pending: int
    preparing: int
    ready: int
    picked: int
    cancelled: int
    total_revenue: float
    low_stock_count: int
    active_workers: int

class ManagerProductCreate(BaseModel):
    """Schema for a manager creating a product that binds to their store."""
    name: str
    category: str
    price: float
    stock_quantity: int
    description: Optional[str] = None
    barcode: Optional[str] = None
    image_url: Optional[str] = None

class ManagerProductUpdate(BaseModel):
    """Schema for a manager updating pricing, stock, and potentially the global product image."""
    price: Optional[float] = None
    stock_quantity: Optional[int] = None
    image_url: Optional[str] = None

class ManagerTimeSlotCreate(BaseModel):
    """Manager schema to create a timeslot without specifying store_id (inferred from manager auth)"""
    date: str # ISO date string
    start_time: str # HH:MM string
    end_time: str # HH:MM string
    capacity: int

class ManagerTimeSlotUpdate(BaseModel):
    """Manager schema to update an existing timeslot"""
    date: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    capacity: Optional[int] = None
