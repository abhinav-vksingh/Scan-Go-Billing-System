"""
models/inventory.py — Inventory model.

Links a Product to a specific Store with store-level pricing and stock.
This is the "joining" table that lets each store own its own price + quantity.
"""

from sqlalchemy import Column, Integer, Float, ForeignKey, DateTime, UniqueConstraint, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Inventory(Base):
    __tablename__ = "inventory"

    # Each (store, product) pair must be unique
    __table_args__ = (
        UniqueConstraint("store_id", "product_id", name="uq_store_product"),
    )

    id = Column(Integer, primary_key=True, index=True)

    store_id = Column(Integer, ForeignKey("stores.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)

    # Store-specific price (may differ from a base price in the product catalog)
    price = Column(Float, nullable=False)

    # Current stock quantity at this store
    stock_quantity = Column(Integer, default=0, nullable=False)

    # Soft delete field
    is_active = Column(Boolean, default=True, nullable=False)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # --- Relationships ---
    store = relationship("Store", back_populates="inventory_items")
    product = relationship("Product", back_populates="inventory_items")

    # Cart items that reference this inventory entry
    cart_items = relationship("CartItem", back_populates="inventory")

    # Order items that reference this inventory entry
    order_items = relationship("OrderItem", back_populates="inventory")

    def __repr__(self):
        return f"<Inventory store={self.store_id} product={self.product_id} qty={self.stock_quantity}>"
