"""
models/qr_token.py — QRToken model.

Each order gets a unique QR token when its status becomes "ready".
The worker scans or manually enters the token to mark the order as "picked".
Tokens are single-use and expire after a configured duration.
"""

import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


def _default_expiry() -> datetime:
    """QR token is valid for 2 hours from creation."""
    return datetime.now(timezone.utc) + timedelta(hours=2)


class QRToken(Base):
    __tablename__ = "qr_tokens"

    id = Column(Integer, primary_key=True, index=True)

    # One QR token per order (1:1)
    order_id = Column(
        Integer,
        ForeignKey("orders.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )

    # Cryptographically random UUID token
    token = Column(
        String(36),
        default=lambda: str(uuid.uuid4()),
        unique=True,
        nullable=False,
        index=True,
    )

    # Prevents replay attacks — token is consumed on first valid scan
    is_verified = Column(Boolean, default=False, nullable=False)

    # Expiry — tokens expire after 2 hours to prevent stale QR abuse
    expires_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=_default_expiry,
    )

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    verified_at = Column(DateTime(timezone=True), nullable=True)

    # --- Relationships ---
    order = relationship("Order", back_populates="qr_token")

    @property
    def is_expired(self) -> bool:
        """Check if this token has passed its expiry time."""
        return datetime.now(timezone.utc) > self.expires_at

    @property
    def is_valid(self) -> bool:
        """A token is valid if it has not been used and has not expired."""
        return not self.is_verified and not self.is_expired

    def __repr__(self):
        return f"<QRToken id={self.id} order={self.order_id} verified={self.is_verified}>"
