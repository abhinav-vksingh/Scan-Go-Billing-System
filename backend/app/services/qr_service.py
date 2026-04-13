"""
services/qr_service.py — Business logic for QR Token generation and verification
"""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from datetime import datetime, timezone
import uuid

from app.models.qr_token import QRToken
from app.models.order import Order
from app.models.store import Store
from app.models.enums import OrderStatus
from app.schemas.qr import QRVerifyRequest

def generate_qr_for_order(db: Session, order_id: int) -> QRToken:
    """Generates a new QR token for a fully ready order."""
    # Check if a token already exists
    existing = db.query(QRToken).filter(QRToken.order_id == order_id).first()
    if existing:
        return existing

    new_token = QRToken(order_id=order_id)
    db.add(new_token)
    db.flush() # Flushed but intentionally not committing inside helper
    return new_token

def get_qr_for_order(db: Session, customer_id: int, order_id: int) -> QRToken:
    """Customers can get their QR code."""
    order = db.query(Order).filter(Order.id == order_id, Order.customer_id == customer_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
        
    token = db.query(QRToken).filter(QRToken.order_id == order_id).first()
    if not token:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="QR Code not generated yet. Order must be ready.")
        
    return token

def verify_qr_token(db: Session, worker_id: int, order_id: int, verification_data: QRVerifyRequest):
    """
    Worker verifies a QR token provided by a customer.
    If valid, marks it consumed and sets the Order to Picked.
    """
    token = db.query(QRToken).filter(QRToken.token == verification_data.token).first()
    if not token or token.order_id != order_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid QR token for this order")
        
    order = db.query(Order).filter(Order.id == token.order_id).first()
    store = db.query(Store).filter(Store.id == order.store_id).first()
    
    # 1. Ownership validation
    if store.manager_id != worker_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="This order belongs to a different store"
        )
        
    # 2. Re-use validation
    if token.is_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Token has already been used for pickup"
        )
        
    # 3. Expiration verification
    if token.is_expired:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="QR code has expired. A new one must be requested."
        )
        
    # Validated! Mark items
    token.is_verified = True
    token.verified_at = datetime.now(timezone.utc)
    
    order.status = OrderStatus.picked
    order.picked_at = datetime.now(timezone.utc)
    
    db.commit()
    db.refresh(order)
    
    return {
        "message": "Order successfully picked up",
        "order_id": order.id,
        "customer_id": order.customer_id
    }
