"""
models/product.py — Product model.

Central product catalog shared across all stores.
Store-specific pricing and stock are handled via the Inventory model.
"""

from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False, index=True)
    brand = Column(String(150), nullable=True)
    category = Column(String(100), nullable=False, index=True)

    # Unique product identifier (e.g., EAN/UPC barcode)
    barcode = Column(String(50), unique=True, nullable=True, index=True)

    description = Column(Text, nullable=True)
    image_url = Column(String(500), nullable=True)

    is_active = Column(Boolean, default=True, nullable=False)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # --- Relationships ---
    # Store-specific inventory entries for this product
    inventory_items = relationship("Inventory", back_populates="product")

    def __repr__(self):
        return f"<Product id={self.id} name={self.name} barcode={self.barcode}>"
