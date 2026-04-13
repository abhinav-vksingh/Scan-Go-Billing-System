"""
services/manager_service.py — Business logic for Store Managers.

A manager is identified by Store.manager_id == current_user.id.
All operations are scoped to that single assigned store.
"""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List, Optional

from app.models.store import Store
from app.models.store_worker import StoreWorker
from app.models.inventory import Inventory
from app.models.order import Order
from app.models.user import User
from app.models.enums import OrderStatus, UserRole
from app.schemas.inventory import InventoryUpdate
from app.schemas.manager import (
    WorkerAssignRequest, 
    StoreStatsResponse, 
    StoreWorkerResponse,
    ManagerProductCreate,
    ManagerProductUpdate,
    ManagerTimeSlotCreate,
    ManagerTimeSlotUpdate
)
from app.models.product import Product
from app.models.timeslot import TimeSlot
import datetime


# ─── Internal helper ──────────────────────────────────────────────────────────

def _get_manager_store(db: Session, manager_id: int) -> Store:
    """Find the store managed by this user, or raise 403."""
    store = db.query(Store).filter(Store.manager_id == manager_id).first()
    if not store:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned as manager of any store. Ask an admin to assign you.",
        )
    return store


# ─── Store ─────────────────────────────────────────────────────────────────────

def get_manager_store(db: Session, manager_id: int) -> Store:
    return _get_manager_store(db, manager_id)


# ─── Orders ────────────────────────────────────────────────────────────────────

def get_store_orders(
    db: Session,
    manager_id: int,
    status_filter: Optional[OrderStatus] = None,
) -> List[Order]:
    store = _get_manager_store(db, manager_id)
    query = db.query(Order).filter(Order.store_id == store.id)
    if status_filter:
        query = query.filter(Order.status == status_filter)
    return query.order_by(Order.created_at.desc()).all()


# ─── Inventory ─────────────────────────────────────────────────────────────────

def get_store_inventory(db: Session, manager_id: int) -> List[Inventory]:
    store = _get_manager_store(db, manager_id)
    return (
        db.query(Inventory)
        .filter(Inventory.store_id == store.id, Inventory.is_active == True)
        .all()
    )

def create_product_for_store(db: Session, manager_id: int, product_data: ManagerProductCreate) -> Inventory:
    store = _get_manager_store(db, manager_id)
    
    # 1. Look for existing product globally by barcode, or name
    product = None
    if product_data.barcode:
        product = db.query(Product).filter(Product.barcode == product_data.barcode).first()
    if not product:
        product = db.query(Product).filter(Product.name == product_data.name).first()
    
    # 2. Create global product if it does not exist
    if not product:
        product = Product(
            name=product_data.name,
            category=product_data.category,
            description=product_data.description,
            barcode=product_data.barcode,
            image_url=product_data.image_url,
            is_active=True
        )
        db.add(product)
        db.commit()
        db.refresh(product)
    
    # 3. Check if inventory entry already exists
    existing_inventory = db.query(Inventory).filter(
        Inventory.store_id == store.id,
        Inventory.product_id == product.id
    ).first()

    if existing_inventory:
        if existing_inventory.is_active:
            raise HTTPException(status_code=400, detail="Product already exists in your store inventory.")
        else:
            # Reactivate soft-deleted entry
            existing_inventory.is_active = True
            existing_inventory.price = product_data.price
            existing_inventory.stock_quantity = product_data.stock_quantity
            db.commit()
            db.refresh(existing_inventory)
            return existing_inventory

    # 4. Create new inventory entry
    new_inventory = Inventory(
        store_id=store.id,
        product_id=product.id,
        price=product_data.price,
        stock_quantity=product_data.stock_quantity,
        is_active=True
    )
    db.add(new_inventory)
    db.commit()
    db.refresh(new_inventory)
    return new_inventory


def update_inventory_item(
    db: Session, manager_id: int, inventory_id: int, update_data: ManagerProductUpdate
) -> dict:
    store = _get_manager_store(db, manager_id)
    item = db.query(Inventory).filter(
        Inventory.id == inventory_id,
        Inventory.store_id == store.id,
        Inventory.is_active == True
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found in your store")

    if update_data.price is not None:
        item.price = update_data.price
    if update_data.stock_quantity is not None:
        item.stock_quantity = update_data.stock_quantity

    # Safely update global product image if requested
    if update_data.image_url is not None:
        if item.product:
            item.product.image_url = update_data.image_url

    db.commit()
    db.refresh(item)
    return item

def remove_product_from_store(db: Session, manager_id: int, inventory_id: int) -> dict:
    store = _get_manager_store(db, manager_id)
    item = db.query(Inventory).filter(
        Inventory.id == inventory_id,
        Inventory.store_id == store.id,
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    
    # Soft delete
    item.is_active = False
    item.stock_quantity = 0
    db.commit()
    return {"message": "Product removed from store inventory"}


# ─── Workers ───────────────────────────────────────────────────────────────────

def get_store_workers(db: Session, manager_id: int) -> List[StoreWorkerResponse]:
    store = _get_manager_store(db, manager_id)
    assignments = (
        db.query(StoreWorker)
        .filter(StoreWorker.store_id == store.id)
        .all()
    )
    results = []
    for a in assignments:
        worker = db.query(User).filter(User.id == a.worker_id).first()
        results.append(StoreWorkerResponse(
            id=a.id,
            worker_id=a.worker_id,
            store_id=a.store_id,
            assigned_at=a.assigned_at,
            worker_name=worker.name if worker else None,
            worker_email=worker.email if worker else None,
        ))
    return results


def assign_worker(
    db: Session, manager_id: int, request: WorkerAssignRequest
) -> StoreWorkerResponse:
    store = _get_manager_store(db, manager_id)

    # Validate the target user exists and has worker role
    worker = db.query(User).filter(User.id == request.worker_id).first()
    if not worker:
        raise HTTPException(status_code=404, detail="User not found")
    if worker.role != UserRole.worker:
        raise HTTPException(
            status_code=400,
            detail=f"User '{worker.email}' has role '{worker.role}'. Only users with role 'worker' can be assigned.",
        )

    # Check if already assigned somewhere
    existing = db.query(StoreWorker).filter(StoreWorker.worker_id == request.worker_id).first()
    if existing:
        if existing.store_id == store.id:
            raise HTTPException(status_code=400, detail="Worker is already assigned to your store")
        raise HTTPException(
            status_code=400,
            detail=f"Worker is already assigned to store #{existing.store_id}. Remove them first.",
        )

    assignment = StoreWorker(store_id=store.id, worker_id=request.worker_id)
    db.add(assignment)
    db.commit()
    db.refresh(assignment)

    return StoreWorkerResponse(
        id=assignment.id,
        worker_id=assignment.worker_id,
        store_id=assignment.store_id,
        assigned_at=assignment.assigned_at,
        worker_name=worker.name,
        worker_email=worker.email,
    )


def remove_worker(db: Session, manager_id: int, worker_id: int) -> dict:
    store = _get_manager_store(db, manager_id)
    assignment = db.query(StoreWorker).filter(
        StoreWorker.store_id == store.id,
        StoreWorker.worker_id == worker_id,
    ).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Worker not assigned to your store")
    db.delete(assignment)
    db.commit()
    return {"message": f"Worker #{worker_id} removed from store #{store.id}"}


def get_available_workers(db: Session, manager_id: int) -> List[User]:
    """Return all users with role=worker who are NOT yet assigned to any store."""
    # Ensure the caller is actually a manager of a store (raises 403 if not)
    _get_manager_store(db, manager_id)

    # IDs of workers already assigned somewhere
    assigned_ids = {row.worker_id for row in db.query(StoreWorker.worker_id).all()}

    return (
        db.query(User)
        .filter(User.role == UserRole.worker, User.is_active == True)
        .filter(~User.id.in_(assigned_ids) if assigned_ids else True)
        .order_by(User.name)
        .all()
    )


# ─── Stats ─────────────────────────────────────────────────────────────────────

def get_store_stats(db: Session, manager_id: int) -> StoreStatsResponse:
    store = _get_manager_store(db, manager_id)
    orders = db.query(Order).filter(Order.store_id == store.id).all()

    def count(s): return sum(1 for o in orders if o.status == s)

    low_stock = db.query(Inventory).filter(
        Inventory.store_id == store.id,
        Inventory.is_active == True,
        Inventory.stock_quantity < 5,
    ).count()

    active_workers = db.query(StoreWorker).filter(
        StoreWorker.store_id == store.id
    ).count()

    total_revenue = sum(
        o.total_price for o in orders if o.status == OrderStatus.picked
    )

    return StoreStatsResponse(
        total_orders=len(orders),
        pending=count(OrderStatus.pending),
        preparing=count(OrderStatus.preparing),
        ready=count(OrderStatus.ready),
        picked=count(OrderStatus.picked),
        cancelled=count(OrderStatus.cancelled),
        total_revenue=total_revenue,
        low_stock_count=low_stock,
        active_workers=active_workers,
    )

# ─── Time Slots ───────────────────────────────────────────────────────────────────

def get_store_timeslots(db: Session, manager_id: int) -> List[TimeSlot]:
    store = _get_manager_store(db, manager_id)
    return (
        db.query(TimeSlot)
        .filter(TimeSlot.store_id == store.id)
        .order_by(TimeSlot.date.desc(), TimeSlot.start_time.asc())
        .all()
    )

def create_store_timeslot(db: Session, manager_id: int, request: ManagerTimeSlotCreate) -> TimeSlot:
    store = _get_manager_store(db, manager_id)
    
    date_val = datetime.datetime.strptime(request.date, "%Y-%m-%d").date()
    start_val = datetime.datetime.strptime(request.start_time, "%H:%M").time()
    end_val = datetime.datetime.strptime(request.end_time, "%H:%M").time()

    slot = TimeSlot(
        store_id=store.id,
        date=date_val,
        start_time=start_val,
        end_time=end_val,
        capacity=request.capacity,
        booked_count=0
    )
    db.add(slot)
    db.commit()
    db.refresh(slot)
    return slot

def update_store_timeslot(db: Session, manager_id: int, slot_id: int, request: ManagerTimeSlotUpdate) -> TimeSlot:
    store = _get_manager_store(db, manager_id)
    slot = db.query(TimeSlot).filter(TimeSlot.id == slot_id, TimeSlot.store_id == store.id).first()
    if not slot:
        raise HTTPException(status_code=404, detail="Time slot not found")

    if request.date:
        slot.date = datetime.datetime.strptime(request.date, "%Y-%m-%d").date()
    if request.start_time:
        slot.start_time = datetime.datetime.strptime(request.start_time, "%H:%M").time()
    if request.end_time:
        slot.end_time = datetime.datetime.strptime(request.end_time, "%H:%M").time()
    if request.capacity is not None:
        if request.capacity < slot.booked_count:
            raise HTTPException(status_code=400, detail="Cannot reduce capacity below current bookings")
        slot.capacity = request.capacity

    db.commit()
    db.refresh(slot)
    return slot

def delete_store_timeslot(db: Session, manager_id: int, slot_id: int) -> dict:
    store = _get_manager_store(db, manager_id)
    slot = db.query(TimeSlot).filter(TimeSlot.id == slot_id, TimeSlot.store_id == store.id).first()
    if not slot:
        raise HTTPException(status_code=404, detail="Time slot not found")
        
    if slot.booked_count > 0:
        raise HTTPException(status_code=400, detail="Cannot delete timeslot with active bookings")
        
    db.delete(slot)
    db.commit()
    return {"message": "Time slot deleted"}
