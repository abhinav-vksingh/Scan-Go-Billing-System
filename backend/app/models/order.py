"""
models/order.py — Order and OrderItem models.

An Order is created when a customer checks out their cart.
OrderItem captures the price at the time of order (snapshot pricing),
so future inventory price changes don't affect historical orders.
"""

from sqlalchemy import Column, Integer, Float, String, ForeignKey, DateTime, Enum as SAEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from sqlalchemy.dialects.postgresql import ENUM

from app.database import Base
from app.models.enums import OrderStatus


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)

    # The customer who placed this order
    customer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    # The store fulfilling this order
    store_id = Column(Integer, ForeignKey("stores.id", ondelete="CASCADE"), nullable=False, index=True)

    # Order lifecycle status
    status = Column(
    ENUM(OrderStatus, name="orderstatus", create_type=False),
    nullable=False,
    default=OrderStatus.pending,
)

    # Total amount charged (sum of all OrderItems)
    total_price = Column(Float, nullable=False, default=0.0)

    # Customer-selected pickup time window via TimeSlot model
    timeslot_id = Column(Integer, ForeignKey("timeslots.id", ondelete="RESTRICT"), nullable=True, index=True)

    # Estimated minutes until the order is ready (set by worker)
    eta_minutes = Column(Integer, nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # When the order status changed to "ready"
    ready_at = Column(DateTime(timezone=True), nullable=True)

    # When the customer actually picked up the order
    picked_at = Column(DateTime(timezone=True), nullable=True)

    # --- Relationships ---
    customer = relationship("User", back_populates="orders")
    store = relationship("Store", back_populates="orders")
    timeslot = relationship("TimeSlot")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payment = relationship("Payment", back_populates="order", uselist=False)
    qr_token = relationship("QRToken", back_populates="order", uselist=False)

    def __repr__(self):
        return f"<Order id={self.id} status={self.status} total={self.total_price}>"


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)

    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)

    # Reference to product (snapshot of which product was ordered)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="SET NULL"), nullable=True)

    # Reference to inventory for stock deduction
    inventory_id = Column(Integer, ForeignKey("inventory.id", ondelete="SET NULL"), nullable=True)

    quantity = Column(Integer, nullable=False)

    # Snapshot price at time of order — immutable after creation
    price = Column(Float, nullable=False)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # --- Relationships ---
    order = relationship("Order", back_populates="items")
    product = relationship("Product")
    inventory = relationship("Inventory", back_populates="order_items")

    @property
    def subtotal(self) -> float:
        """Convenience property to calculate line-item total."""
        return self.quantity * self.price

    def __repr__(self):
        return f"<OrderItem id={self.id} order={self.order_id} qty={self.quantity} price={self.price}>"
