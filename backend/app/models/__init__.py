"""
models/__init__.py — Centralised model registry.

Import all models here so SQLAlchemy's metadata is fully populated
when `Base.metadata.create_all(engine)` is called (e.g., in migrations).
The import order respects foreign-key dependencies.
"""

from app.models.enums import UserRole, OrderStatus, PaymentStatus, PaymentMethod  # noqa: F401
from app.models.user import User          # noqa: F401
from app.models.store import Store        # noqa: F401
from app.models.store_worker import StoreWorker  # noqa: F401
from app.models.product import Product    # noqa: F401
from app.models.inventory import Inventory  # noqa: F401
from app.models.cart import Cart, CartItem  # noqa: F401
from app.models.timeslot import TimeSlot  # noqa: F401
from app.models.order import Order, OrderItem  # noqa: F401
from app.models.payment import Payment    # noqa: F401
from app.models.qr_token import QRToken   # noqa: F401
