"""
models/store_worker.py — Association table: store ↔ worker assignments.

A manager assigns workers to their store. Workers can only be assigned
to one store at a time (enforced by unique constraint on worker_id).
"""

from sqlalchemy import Column, Integer, ForeignKey, DateTime, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class StoreWorker(Base):
    __tablename__ = "store_workers"

    __table_args__ = (
        # A worker can only be assigned to ONE store at a time
        UniqueConstraint("worker_id", name="uq_one_store_per_worker"),
    )

    id = Column(Integer, primary_key=True, index=True)
    store_id = Column(Integer, ForeignKey("stores.id", ondelete="CASCADE"), nullable=False, index=True)
    worker_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    assigned_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    store = relationship("Store", back_populates="store_workers")
    worker = relationship("User", back_populates="work_assignments")

    def __repr__(self):
        return f"<StoreWorker store={self.store_id} worker={self.worker_id}>"
