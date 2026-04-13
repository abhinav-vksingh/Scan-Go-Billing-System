"""
routers/worker.py — Worker Dashboard Endpoints
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import RoleChecker
from app.models.user import User
from app.models.enums import UserRole, OrderStatus
from app.schemas.order import OrderResponse, OrderStatusUpdate, OrderEtaUpdate
from app.schemas.qr import QRVerifyRequest, QRVerifyResponse
from app.services import worker_service, qr_service

router = APIRouter()

# Workers only — managers have their own /manager router
worker_only = RoleChecker([UserRole.worker])

@router.get("/orders", response_model=List[OrderResponse], dependencies=[Depends(worker_only)])
def get_store_orders(
    status: Optional[OrderStatus] = Query(None, description="Filter orders by specific status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(worker_only)
):
    """Worker: Get all orders belonging to the store managed by the current worker."""
    return worker_service.get_store_orders(db, current_user.id, status_filter=status)

@router.patch("/orders/{order_id}/status", response_model=OrderResponse, dependencies=[Depends(worker_only)])
def update_order_status(
    order_id: int,
    update_data: OrderStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(worker_only)
):
    """Worker: Update the workflow status of an order."""
    return worker_service.update_order_status(db, current_user.id, order_id, update_data)

@router.patch("/orders/{order_id}/eta", response_model=OrderResponse, dependencies=[Depends(worker_only)])
def update_order_eta(
    order_id: int,
    update_data: OrderEtaUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(worker_only)
):
    """Worker: Inform the customer of the ETA for their order."""
    return worker_service.update_order_eta(db, current_user.id, order_id, update_data)

@router.post("/orders/{order_id}/verify-qr", response_model=QRVerifyResponse, dependencies=[Depends(worker_only)])
def verify_order_qr(
    order_id: int,
    verification_data: QRVerifyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(worker_only)
):
    """Worker: Verify the QR token displayed by the customer. Marks the order as Picked."""
    # We pass worker validation to ensure they match the store owner, and verify token logic
    return qr_service.verify_qr_token(db, current_user.id, order_id, verification_data)
