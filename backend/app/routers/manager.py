"""
routers/manager.py — Manager Dashboard Endpoints

All routes scoped to the manager's single assigned store (Store.manager_id == current_user.id).
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import RoleChecker
from app.models.user import User
from app.models.enums import UserRole, OrderStatus
from app.schemas.store import StoreResponse
from app.schemas.order import OrderResponse
from app.schemas.inventory import InventoryDetailResponse, InventoryUpdate
from app.schemas.manager import (
    WorkerAssignRequest, 
    StoreWorkerResponse, 
    StoreStatsResponse,
    ManagerProductCreate,
    ManagerProductUpdate,
    ManagerTimeSlotCreate,
    ManagerTimeSlotUpdate
)
from app.schemas.user import UserResponse
from app.schemas.timeslot import TimeSlotResponse
from app.services import manager_service

router = APIRouter()

manager_only = RoleChecker([UserRole.manager])


@router.get("/store", response_model=StoreResponse)
def get_my_store(
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only),
):
    """Manager: Get details of their assigned store."""
    return manager_service.get_manager_store(db, current_user.id)


@router.get("/stats", response_model=StoreStatsResponse)
def get_store_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only),
):
    """Manager: Get aggregate stats for their store."""
    return manager_service.get_store_stats(db, current_user.id)


@router.get("/orders", response_model=List[OrderResponse])
def get_store_orders(
    status: Optional[OrderStatus] = Query(None, description="Filter by order status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only),
):
    """Manager: List all orders for their store, optionally filtered by status."""
    return manager_service.get_store_orders(db, current_user.id, status_filter=status)


@router.get("/inventory", response_model=List[InventoryDetailResponse])
def get_store_inventory(
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only),
):
    """Manager: Get full inventory (with product details) for their store."""
    return manager_service.get_store_inventory(db, current_user.id)


@router.patch("/inventory/{inventory_id}", response_model=InventoryDetailResponse)
def update_inventory(
    inventory_id: int,
    update_data: InventoryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only),
):
    """Manager: Update stock quantity and/or price for an inventory item."""
    return manager_service.update_inventory_item(db, current_user.id, inventory_id, update_data)


@router.get("/workers", response_model=List[StoreWorkerResponse])
def get_store_workers(
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only),
):
    """Manager: List all workers assigned to their store."""
    return manager_service.get_store_workers(db, current_user.id)


@router.get("/workers/available", response_model=List[UserResponse])
def get_available_workers(
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only),
):
    """Manager: List all workers (role=worker) not yet assigned to any store."""
    return manager_service.get_available_workers(db, current_user.id)


@router.post("/workers/assign", response_model=StoreWorkerResponse, status_code=201)
def assign_worker(
    request: WorkerAssignRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only),
):
    """Manager: Assign a worker (by user ID) to their store."""
    return manager_service.assign_worker(db, current_user.id, request)


@router.delete("/workers/{worker_id}")
def remove_worker(
    worker_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only),
):
    """Manager: Remove a worker from their store."""
    return manager_service.remove_worker(db, current_user.id, worker_id)

# ─── Products ──────────────────────────────────────────────────────────────────

@router.post("/products", response_model=InventoryDetailResponse)
def create_store_product(
    request: ManagerProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only)
):
    """Manager: Create a new product and add it to store inventory."""
    return manager_service.create_product_for_store(db, current_user.id, request)

@router.patch("/products/{inventory_id}", response_model=InventoryDetailResponse)
def update_store_product(
    inventory_id: int,
    request: ManagerProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only)
):
    """Manager: Update product inventory stock, price, and image."""
    return manager_service.update_inventory_item(db, current_user.id, inventory_id, request)

@router.delete("/products/{inventory_id}")
def delete_store_product(
    inventory_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only)
):
    """Manager: Remove a product from the store (soft delete)."""
    return manager_service.remove_product_from_store(db, current_user.id, inventory_id)


# ─── Time Slots ────────────────────────────────────────────────────────────────

@router.get("/timeslots", response_model=List[TimeSlotResponse])
def get_store_timeslots(
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only)
):
    """Manager: Get all time slots for their store."""
    return manager_service.get_store_timeslots(db, current_user.id)

@router.post("/timeslots", response_model=TimeSlotResponse)
def create_store_timeslot(
    request: ManagerTimeSlotCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only)
):
    """Manager: Create a new time slot for their store."""
    return manager_service.create_store_timeslot(db, current_user.id, request)

@router.patch("/timeslots/{slot_id}", response_model=TimeSlotResponse)
def update_store_timeslot(
    slot_id: int,
    request: ManagerTimeSlotUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only)
):
    """Manager: Update a time slot."""
    return manager_service.update_store_timeslot(db, current_user.id, slot_id, request)

@router.delete("/timeslots/{slot_id}")
def delete_store_timeslot(
    slot_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only)
):
    """Manager: Delete a time slot if no active bookings."""
    return manager_service.delete_store_timeslot(db, current_user.id, slot_id)

