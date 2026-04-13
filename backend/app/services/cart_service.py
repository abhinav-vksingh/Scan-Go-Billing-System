"""
services/cart_service.py — Business logic for Cart Operations
"""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List

from app.models.cart import Cart, CartItem
from app.models.inventory import Inventory
from app.schemas.cart import CartItemCreate, CartItemUpdate

def get_or_create_cart(db: Session, customer_id: int, store_id: int) -> Cart:
    """Helper to find the active cart for a store, or create one."""
    cart = db.query(Cart).filter(
        Cart.customer_id == customer_id, 
        Cart.store_id == store_id
    ).first()
    
    if not cart:
        cart = Cart(customer_id=customer_id, store_id=store_id)
        db.add(cart)
        db.commit()
        db.refresh(cart)
        
    return cart

def get_carts_for_user(db: Session, customer_id: int) -> List[dict]:
    """Retrieves all carts for the user across different stores, with computed totals."""
    carts = db.query(Cart).filter(Cart.customer_id == customer_id).all()
    results = []
    
    for cart in carts:
        items = []
        total_value = 0.0
        
        for item in cart.items:
            subtotal = item.quantity * item.inventory.price
            total_value += subtotal
            items.append({
                "id": item.id,
                "cart_id": item.cart_id,
                "inventory_id": item.inventory_id,
                "quantity": item.quantity,
                "inventory": item.inventory,
                "subtotal": subtotal
            })
            
        results.append({
            "id": cart.id,
            "customer_id": cart.customer_id,
            "store_id": cart.store_id,
            "created_at": cart.created_at,
            "updated_at": cart.updated_at,
            "items": items,
            "total_value": total_value
        })
        
    return results

def add_item_to_cart(db: Session, customer_id: int, item_data: CartItemCreate):
    """Adds an item to the specified store's cart."""
    # Verify inventory exists and check stock
    inventory = db.query(Inventory).filter(Inventory.id == item_data.inventory_id).first()
    if not inventory:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inventory item not found")
        
    # Security: Ensure inventory actually belongs to the requested store
    if inventory.store_id != item_data.store_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Inventory item does not belong to this store")

    cart = get_or_create_cart(db, customer_id, item_data.store_id)
    
    # Check if item already in cart
    existing_item = db.query(CartItem).filter(
        CartItem.cart_id == cart.id,
        CartItem.inventory_id == item_data.inventory_id
    ).first()
    
    new_quantity = (existing_item.quantity if existing_item else 0) + item_data.quantity
    
    # Check stock limit
    if new_quantity > inventory.stock_quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail=f"Insufficient stock. Available: {inventory.stock_quantity}"
        )
        
    if existing_item:
        existing_item.quantity = new_quantity
        cart_item = existing_item
    else:
        cart_item = CartItem(cart_id=cart.id, inventory_id=item_data.inventory_id, quantity=item_data.quantity)
        db.add(cart_item)
        
    db.commit()
    db.refresh(cart_item)
    return get_carts_for_user(db, customer_id)  # Return full updated state

def update_cart_item(db: Session, customer_id: int, update_data: CartItemUpdate):
    """Updates the quantity of an existing cart item."""
    cart_item = db.query(CartItem).join(Cart).filter(
        CartItem.id == update_data.id,
        Cart.customer_id == customer_id
    ).first()
    
    if not cart_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found in your cart")
        
    # Check stock limit
    if update_data.quantity > cart_item.inventory.stock_quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail=f"Insufficient stock. Available: {cart_item.inventory.stock_quantity}"
        )
        
    cart_item.quantity = update_data.quantity
    db.commit()
    return get_carts_for_user(db, customer_id)

def remove_cart_item(db: Session, customer_id: int, item_id: int):
    """Removes an item from the cart."""
    cart_item = db.query(CartItem).join(Cart).filter(
        CartItem.id == item_id,
        Cart.customer_id == customer_id
    ).first()
    
    if not cart_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found")
        
    db.delete(cart_item)
    db.commit()
    return {"message": "Item removed from cart"}
