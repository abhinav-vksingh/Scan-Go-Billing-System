"""
services/timeslot_service.py — Business logic for TimeSlots
"""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List

from app.models.timeslot import TimeSlot
from app.models.store import Store
from app.schemas.timeslot import TimeSlotCreate

def get_timeslots_for_store(db: Session, store_id: int) -> List[TimeSlot]:
    """Get all timeslots for a specific store."""
    store = db.query(Store).filter(Store.id == store_id).first()
    if not store:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Store not found")
        
    # We might want to filter only future dates, but returning all for now
    return db.query(TimeSlot).filter(TimeSlot.store_id == store_id).all()

def create_timeslot(db: Session, timeslot: TimeSlotCreate) -> TimeSlot:
    """Admin/Worker: Create a new timeslot for a store."""
    db_timeslot = TimeSlot(**timeslot.model_dump())
    db.add(db_timeslot)
    db.commit()
    db.refresh(db_timeslot)
    return db_timeslot
