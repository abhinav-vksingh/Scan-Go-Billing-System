"""
routers/orders.py — Orders and Checkout endpoints
"""
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.order import OrderCreate, OrderResponse
from app.schemas.qr import QRTokenResponse
from app.services import order_service, qr_service

router = APIRouter()

@router.post("/", response_model=OrderResponse, status_code=201)
def create_order(
    order_data: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Checkout: Convert cart into an Order."""
    return order_service.create_order_from_cart(db, current_user.id, order_data)

@router.get("/", response_model=List[OrderResponse])
def list_my_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all orders placed by the current user."""
    return order_service.get_user_orders(db, current_user.id)

@router.get("/{order_id}", response_model=OrderResponse)
def get_order_details(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get details of a specific order belonging to the current user."""
    return order_service.get_order_by_id(db, current_user.id, order_id)

@router.get("/{order_id}/qr", response_model=QRTokenResponse)
def get_order_qr(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Customer: Get the QR token for an order that is ready for pickup."""
    return qr_service.get_qr_for_order(db, current_user.id, order_id)
