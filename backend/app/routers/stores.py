"""
routers/stores.py — Store management and public endpoint routing
"""
from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import RoleChecker
from app.models.user import User
from app.models.enums import UserRole
from app.schemas.store import StoreCreate, StoreUpdate, StoreResponse
from app.schemas.timeslot import TimeSlotCreate, TimeSlotResponse
from app.services import store_service, timeslot_service

router = APIRouter()

# Admin access dependency
admin_only = RoleChecker([UserRole.admin])

@router.get("/", response_model=List[StoreResponse])
def list_stores(pincode: Optional[str] = None, db: Session = Depends(get_db)):
    """Public endpoint: List all stores, optionally filter by pincode."""
    return store_service.get_all_stores(db, pincode=pincode)

@router.get("/{store_id}", response_model=StoreResponse)
def get_store(store_id: int, db: Session = Depends(get_db)):
    """Public endpoint: Get details for a specific store."""
    return store_service.get_store_by_id(db, store_id)

@router.get("/{store_id}/timeslots", response_model=List[TimeSlotResponse])
def get_store_timeslots(store_id: int, db: Session = Depends(get_db)):
    """Public endpoint: Get available timeslots for a store."""
    return timeslot_service.get_timeslots_for_store(db, store_id)

@router.post("/{store_id}/timeslots", response_model=TimeSlotResponse, status_code=201, dependencies=[Depends(admin_only)])
def create_timeslot(store_id: int, timeslot: TimeSlotCreate, db: Session = Depends(get_db)):
    """Admin only: Create a new timeslot for the store."""
    if store_id != timeslot.store_id:
        timeslot.store_id = store_id
    return timeslot_service.create_timeslot(db, timeslot)

@router.post("/", response_model=StoreResponse, status_code=201, dependencies=[Depends(admin_only)])
def create_store(store: StoreCreate, db: Session = Depends(get_db)):
    """Admin only: Create a new store."""
    return store_service.create_store(db, store)

@router.put("/{store_id}", response_model=StoreResponse, dependencies=[Depends(admin_only)])
def update_store(store_id: int, store_update: StoreUpdate, db: Session = Depends(get_db)):
    """Admin only: Update store details."""
    return store_service.update_store(db, store_id, store_update)

@router.delete("/{store_id}", dependencies=[Depends(admin_only)])
def delete_store(store_id: int, db: Session = Depends(get_db)):
    """Admin only: Delete a store."""
    return store_service.delete_store(db, store_id)
