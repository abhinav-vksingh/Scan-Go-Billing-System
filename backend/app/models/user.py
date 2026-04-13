"""
models/user.py — User model.

Represents all actors in the system: customers, store workers, and admins.
Role is stored as an enum column for type safety.
"""

from sqlalchemy import Column, Integer, String, Boolean, DateTime, Enum as SAEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base
from app.models.enums import UserRole


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)

    # Role-based access control
    role = Column(
        SAEnum(UserRole, name="userrole"),
        nullable=False,
        default=UserRole.customer,
    )

    is_active = Column(Boolean, default=True, nullable=False)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # --- Relationships ---
    # Stores this user manages (only relevant when role=manager)
    managed_stores = relationship("Store", back_populates="manager", foreign_keys="Store.manager_id")

    # Store assignments for workers (only relevant when role=worker)
    work_assignments = relationship("StoreWorker", back_populates="worker")

    # Orders placed by this customer
    orders = relationship("Order", back_populates="customer")

    # Cart belonging to this customer
    carts = relationship("Cart", back_populates="customer")

    def __repr__(self):
        return f"<User id={self.id} email={self.email} role={self.role}>"
