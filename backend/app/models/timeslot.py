"""
models/timeslot.py — TimeSlot model.

Stores predefined pickup windows that customers can choose from during checkout.
Tracks capacity and booked counts to avoid overloading store workers.
"""

from sqlalchemy import Column, Integer, Date, Time, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base

class TimeSlot(Base):
    __tablename__ = "timeslots"

    id = Column(Integer, primary_key=True, index=True)

    # Store that this slot belongs to
    store_id = Column(Integer, ForeignKey("stores.id", ondelete="CASCADE"), nullable=False, index=True)

    # Date of the slot (e.g., 2026-04-11)
    date = Column(Date, nullable=False, index=True)
    
    # Start and end time (e.g., 10:00 to 11:00)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    
    # Maximum orders allowed in this slot
    capacity = Column(Integer, nullable=False, default=10)
    
    # Current number of orders booked into this slot
    booked_count = Column(Integer, nullable=False, default=0)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # --- Relationships ---
    store = relationship("Store")
    
    def __repr__(self):
        return f"<TimeSlot id={self.id} store={self.store_id} date={self.date} {self.start_time}-{self.end_time}>"
