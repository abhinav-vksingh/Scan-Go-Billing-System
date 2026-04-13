"""
services/inventory_service.py — Business logic for Store Inventory
"""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.inventory import Inventory
from app.models.store import Store
from app.models.product import Product
from app.schemas.inventory import InventoryCreate, InventoryUpdate

def get_store_inventory(db: Session, store_id: int):
    # Check if store exists
    store = db.query(Store).filter(Store.id == store_id).first()
    if not store:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Store not found")
        
    return (
        db.query(Inventory)
        .filter(
            Inventory.store_id == store_id,
            Inventory.is_active != False,
            Inventory.stock_quantity > 0
        )
        .all()
    )

def add_inventory_item(db: Session, inventory: InventoryCreate):
    # Validate store exists
    store = db.query(Store).filter(Store.id == inventory.store_id).first()
    if not store:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Store not found")
        
    # Validate product exists
    product = db.query(Product).filter(Product.id == inventory.product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    # Check for existing inventory entry
    existing = db.query(Inventory).filter(
        Inventory.store_id == inventory.store_id, 
        Inventory.product_id == inventory.product_id
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Product already in store inventory. Use update instead."
        )

    db_inventory = Inventory(**inventory.model_dump())
    db.add(db_inventory)
    db.commit()
    db.refresh(db_inventory)
    return db_inventory

def update_inventory_item(db: Session, inventory_id: int, inventory_update: InventoryUpdate):
    db_inventory = db.query(Inventory).filter(Inventory.id == inventory_id).first()
    if not db_inventory:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory item not found")

    update_data = inventory_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_inventory, key, value)
        
    db.commit()
    db.refresh(db_inventory)
    return db_inventory

def delete_inventory_item(db: Session, inventory_id: int):
    db_inventory = db.query(Inventory).filter(Inventory.id == inventory_id).first()
    if not db_inventory:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory item not found")
        
    db.delete(db_inventory)
    db.commit()
    return {"message": "Inventory item deleted successfully"}
