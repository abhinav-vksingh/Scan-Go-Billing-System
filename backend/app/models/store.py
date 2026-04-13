"""
models/store.py — Store model.

Represents a physical retail store with geolocation coordinates
for distance-based discovery and a designated manager (worker user).
"""

from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Store(Base):
    __tablename__ = "stores"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    address = Column(String(500), nullable=False)
    pincode = Column(String(10), nullable=False, index=True)

    # Geolocation — used for Haversine distance calculation
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)

    # The worker/manager responsible for this store
    manager_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    is_active = Column(Boolean, default=True, nullable=False)
    image_url = Column(String(500), nullable=True)  # Optional store hero image

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # --- Relationships ---
    manager = relationship("User", back_populates="managed_stores", foreign_keys=[manager_id])
    inventory_items = relationship("Inventory", back_populates="store", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="store")
    store_workers = relationship("StoreWorker", back_populates="store", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Store id={self.id} name={self.name} pincode={self.pincode}>"
