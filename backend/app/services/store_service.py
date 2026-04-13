"""
services/store_service.py — Business logic for Store CRUD
"""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.store import Store
from app.schemas.store import StoreCreate, StoreUpdate
from typing import Optional

def get_all_stores(db: Session, pincode: Optional[str] = None):
    query = db.query(Store)
    if pincode:
        query = query.filter(Store.pincode == pincode)
    return query.all()

def get_store_by_id(db: Session, store_id: int):
    store = db.query(Store).filter(Store.id == store_id).first()
    if not store:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Store not found")
    return store

def create_store(db: Session, store: StoreCreate):
    db_store = Store(**store.model_dump())
    db.add(db_store)
    db.commit()
    db.refresh(db_store)
    return db_store

def update_store(db: Session, store_id: int, store_update: StoreUpdate):
    db_store = get_store_by_id(db, store_id)
    
    update_data = store_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_store, key, value)
        
    db.commit()
    db.refresh(db_store)
    return db_store

def delete_store(db: Session, store_id: int):
    db_store = get_store_by_id(db, store_id)
    db.delete(db_store)
    db.commit()
    return {"message": "Store deleted successfully"}
