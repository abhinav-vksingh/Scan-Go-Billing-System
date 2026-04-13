"""
routers/products.py — Product catalog routing
"""
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import RoleChecker
from app.models.user import User
from app.models.enums import UserRole
from app.schemas.product import ProductCreate, ProductUpdate, ProductResponse
from app.services import product_service

router = APIRouter()

admin_only = RoleChecker([UserRole.admin])

@router.get("/", response_model=List[ProductResponse])
def list_products(db: Session = Depends(get_db)):
    """Public endpoint: List all products in the global catalog."""
    return product_service.get_all_products(db)

@router.get("/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    """Public endpoint: Get details for a specific product."""
    return product_service.get_product_by_id(db, product_id)

@router.post("/", response_model=ProductResponse, status_code=201, dependencies=[Depends(admin_only)])
def create_product(product: ProductCreate, db: Session = Depends(get_db)):
    """Admin only: Add a new global product."""
    return product_service.create_product(db, product)

@router.put("/{product_id}", response_model=ProductResponse, dependencies=[Depends(admin_only)])
def update_product(product_id: int, product_update: ProductUpdate, db: Session = Depends(get_db)):
    """Admin only: Update product details."""
    return product_service.update_product(db, product_id, product_update)

@router.delete("/{product_id}", dependencies=[Depends(admin_only)])
def delete_product(product_id: int, db: Session = Depends(get_db)):
    """Admin only: Delete a product."""
    return product_service.delete_product(db, product_id)
