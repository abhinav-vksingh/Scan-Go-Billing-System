"""
schemas/timeslot.py — Schemas for TimeSlot operations
"""
from pydantic import BaseModel, Field
from typing import Optional
from datetime import date, time, datetime

class TimeSlotBase(BaseModel):
    store_id: int
    date: date
    start_time: time
    end_time: time
    capacity: int = Field(10, ge=1)

class TimeSlotCreate(TimeSlotBase):
    pass

class TimeSlotResponse(TimeSlotBase):
    id: int
    booked_count: int
    created_at: datetime
    
    @property
    def is_available(self) -> bool:
        return self.booked_count < self.capacity

    class Config:
        from_attributes = True
