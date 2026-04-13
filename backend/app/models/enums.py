"""
models/enums.py — Shared enumerations used across models.
Centralising enums avoids circular imports and keeps them reusable.
"""

import enum


class UserRole(str, enum.Enum):
    """Defines the four roles in the system."""
    customer = "customer"
    worker = "worker"       # Store fulfillment / picker
    manager = "manager"     # Store manager: owns one store
    admin = "admin"         # Super Admin: platform-wide


class OrderStatus(str, enum.Enum):
    """Lifecycle of a pickup order."""
    pending = "pending"         # Order placed, not yet started
    preparing = "preparing"     # Worker is picking/packing items
    ready = "ready"             # Order ready for pickup
    picked = "picked"           # Customer collected the order
    cancelled = "cancelled"     # Order was cancelled


class PaymentStatus(str, enum.Enum):
    """Payment lifecycle."""
    pending = "pending"
    completed = "completed"
    failed = "failed"
    refunded = "refunded"


class PaymentMethod(str, enum.Enum):
    """Supported payment methods."""
    upi = "upi"
    card = "card"
    cash = "cash"
    wallet = "wallet"
