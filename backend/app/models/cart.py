"""
models/cart.py — Cart and CartItem models.

A Cart belongs to one customer and is scoped to one store
(so item prices/inventory are consistent within a single store).
CartItem links a specific Inventory entry (store+product) to the cart.
"""

from sqlalchemy import Column, Integer, ForeignKey, DateTime, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Cart(Base):
    __tablename__ = "carts"

    # A customer can have at most one active cart per store
    __table_args__ = (
        UniqueConstraint("customer_id", "store_id", name="uq_customer_store_cart"),
    )

    id = Column(Integer, primary_key=True, index=True)

    # The customer who owns this cart
    customer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    # Cart is tied to a specific store — keeps pricing/inventory consistent
    store_id = Column(Integer, ForeignKey("stores.id", ondelete="CASCADE"), nullable=False, index=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # --- Relationships ---
    customer = relationship("User", back_populates="carts")
    store = relationship("Store")
    items = relationship("CartItem", back_populates="cart", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Cart id={self.id} customer={self.customer_id} store={self.store_id}>"


class CartItem(Base):
    __tablename__ = "cart_items"

    # Each (cart, inventory) pair must be unique — prevents duplicate rows
    __table_args__ = (
        UniqueConstraint("cart_id", "inventory_id", name="uq_cart_inventory"),
    )

    id = Column(Integer, primary_key=True, index=True)

    cart_id = Column(Integer, ForeignKey("carts.id", ondelete="CASCADE"), nullable=False, index=True)

    # Points to Inventory (store+product) — not directly to Product
    inventory_id = Column(Integer, ForeignKey("inventory.id", ondelete="CASCADE"), nullable=False)

    quantity = Column(Integer, default=1, nullable=False)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # --- Relationships ---
    cart = relationship("Cart", back_populates="items")
    inventory = relationship("Inventory", back_populates="cart_items")

    def __repr__(self):
        return f"<CartItem id={self.id} cart={self.cart_id} qty={self.quantity}>"
