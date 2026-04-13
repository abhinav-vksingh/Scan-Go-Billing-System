"""
models/payment.py — Payment model.

One-to-one relationship with an Order.
Tracks payment method, status, and an optional gateway transaction ID
for reconciliation with external payment providers.
"""

from sqlalchemy import Column, Integer, Float, String, ForeignKey, DateTime, Enum as SAEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base
from app.models.enums import PaymentStatus, PaymentMethod


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)

    # One payment per order (1:1)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)

    # Payment lifecycle status
    status = Column(
        SAEnum(PaymentStatus, name="paymentstatus"),
        nullable=False,
        default=PaymentStatus.pending,
    )

    # How the customer paid
    payment_method = Column(
        SAEnum(PaymentMethod, name="paymentmethod"),
        nullable=False,
        default=PaymentMethod.upi,
    )

    # Amount paid (should match order.total_price)
    amount = Column(Float, nullable=False)

    # Optional: transaction reference from payment gateway (Razorpay, Stripe, etc.)
    transaction_id = Column(String(255), nullable=True, index=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # --- Relationships ---
    order = relationship("Order", back_populates="payment")

    def __repr__(self):
        return f"<Payment id={self.id} order={self.order_id} status={self.status} method={self.payment_method}>"
