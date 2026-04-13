"""
routers/cart.py — Cart endpoints
"""
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.cart import CartItemCreate, CartItemUpdate, CartResponse
from app.services import cart_service

router = APIRouter()

@router.get("/", response_model=List[CartResponse])
def get_carts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Gets all active carts for the logged-in user."""
    return cart_service.get_carts_for_user(db, current_user.id)

@router.post("/add-item", response_model=List[CartResponse])
def add_item(
    item: CartItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Adds an item to the cart, auto-creating a store cart if needed."""
    return cart_service.add_item_to_cart(db, current_user.id, item)

@router.put("/update-item", response_model=List[CartResponse])
def update_item(
    item: CartItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Updates the quantity of an item in the cart."""
    return cart_service.update_cart_item(db, current_user.id, item)

@router.delete("/remove-item/{item_id}")
def remove_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Removes an item from the cart."""
    return cart_service.remove_cart_item(db, current_user.id, item_id)
