"""
services/worker_service.py — Business logic for Store Workers
"""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List, Optional
from datetime import datetime
from datetime import timezone

from app.models.order import Order
from app.models.store import Store
from app.models.store_worker import StoreWorker
from app.models.enums import OrderStatus
from app.schemas.order import OrderStatusUpdate, OrderEtaUpdate
from app.services.qr_service import generate_qr_for_order

def _get_worker_store(db: Session, worker_id: int) -> Store:
    """Find the store this worker is assigned to via the store_workers table."""
    assignment = db.query(StoreWorker).filter(StoreWorker.worker_id == worker_id).first()
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned to any store. Ask your manager to assign you.",
        )
    store = db.query(Store).filter(Store.id == assignment.store_id).first()
    if not store:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Assigned store not found.")
    return store


def get_store_orders(
    db: Session, 
    worker_id: int, 
    status_filter: Optional[OrderStatus] = None
) -> List[Order]:
    store = _get_worker_store(db, worker_id)
    
    query = db.query(Order).filter(Order.store_id == store.id)
    if status_filter:
        query = query.filter(Order.status == status_filter)
        
    return query.order_by(Order.created_at.desc()).all()

def update_order_status(db: Session, worker_id: int, order_id: int, update_data: OrderStatusUpdate) -> Order:
    store = _get_worker_store(db, worker_id)
    
    order = db.query(Order).filter(Order.id == order_id, Order.store_id == store.id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found in your store")
        
    # Validate transitions
    current = order.status
    target = update_data.status
    
    valid_transitions = {
        OrderStatus.pending: [OrderStatus.preparing],       # Support for pending to preparing if order starts as pending
        OrderStatus.preparing: [OrderStatus.ready],
        OrderStatus.ready: [OrderStatus.picked],
    }
    
    if current == target:
        return order
        
    if target not in valid_transitions.get(current, []):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail=f"Invalid state transition from {current} to {target}"
        )
        
    order.status = target
    if target == OrderStatus.ready:
        order.ready_at = datetime.now(timezone.utc)
        generate_qr_for_order(db, order.id)  # Generate QR when Ready
    elif target == OrderStatus.picked:
        order.picked_at = datetime.now(timezone.utc)
        
    db.commit()
    db.refresh(order)
    return order

def update_order_eta(db: Session, worker_id: int, order_id: int, update_data: OrderEtaUpdate) -> Order:
    store = _get_worker_store(db, worker_id)
    
    order = db.query(Order).filter(Order.id == order_id, Order.store_id == store.id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found in your store")
        
    if order.status in [OrderStatus.ready, OrderStatus.picked, OrderStatus.cancelled]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail=f"Cannot set ETA for an order that is {order.status}"
        )
        
    order.eta_minutes = update_data.eta_minutes
    db.commit()
    db.refresh(order)
    return order
