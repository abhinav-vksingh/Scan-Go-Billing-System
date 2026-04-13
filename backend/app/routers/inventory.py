"""
routers/inventory.py — Store inventory routing
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import RoleChecker, get_current_user
from app.models.user import User
from app.models.enums import UserRole
from app.schemas.inventory import InventoryCreate, InventoryUpdate, InventoryResponse, InventoryDetailResponse
from app.services import inventory_service
from app.models.store import Store

router = APIRouter()

# Allow workers and admins to manage inventory
inventory_manager = RoleChecker([UserRole.worker, UserRole.admin])

@router.get("/store/{store_id}", response_model=List[InventoryDetailResponse])
def get_inventory_for_store(store_id: int, db: Session = Depends(get_db)):
    """Public endpoint: Get all inventory items available in a specific store."""
    return inventory_service.get_store_inventory(db, store_id)

@router.post("/", response_model=InventoryResponse, status_code=201)
def add_inventory(
    inventory: InventoryCreate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(inventory_manager)
):
    """Worker/Admin: Add a product to a store's inventory."""
    # Workers should only manage their own store
    if current_user.role == UserRole.worker:
        store = db.query(Store).filter(Store.id == inventory.store_id).first()
        if not store or store.manager_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only manage inventory for your assigned store")
            
    return inventory_service.add_inventory_item(db, inventory)

@router.put("/{inventory_id}", response_model=InventoryResponse)
def update_inventory(
    inventory_id: int, 
    inventory_update: InventoryUpdate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(inventory_manager)
):
    """Worker/Admin: Update price or stock of an inventory item."""
    return inventory_service.update_inventory_item(db, inventory_id, inventory_update)

@router.delete("/{inventory_id}")
def delete_inventory(
    inventory_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(inventory_manager)
):
    """Worker/Admin: Remove an item from inventory."""
    return inventory_service.delete_inventory_item(db, inventory_id)
