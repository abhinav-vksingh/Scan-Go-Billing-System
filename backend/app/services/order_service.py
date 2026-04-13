"""
services/order_service.py — Business logic for Checkout and Orders
"""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
import uuid

from app.models.order import Order, OrderItem
from app.models.cart import Cart, CartItem
from app.models.inventory import Inventory
from app.models.timeslot import TimeSlot
from app.models.qr_token import QRToken
from app.models.enums import OrderStatus
from app.schemas.order import OrderCreate

def create_order_from_cart(db: Session, customer_id: int, order_data: OrderCreate) -> Order:
    """
    Checkout process using DB Transaction:
    1. Fetch Cart
    2. Check TimeSlot capacity
    3. Check Inventory stock
    4. Create Order & OrderItems (copying prices)
    5. Deduct stock & increment slot count
    6. Empty Cart
    """
    # 1. Fetch Cart for this specific store
    cart = db.query(Cart).filter(
        Cart.customer_id == customer_id,
        Cart.store_id == order_data.store_id
    ).first()
    
    if not cart or not cart.items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Cannot checkout an empty cart for this store"
        )
        
    # 2. Check and lock TimeSlot
    # with_for_update() ensures no race conditions while checking capacity
    timeslot = db.query(TimeSlot).filter(
        TimeSlot.id == order_data.timeslot_id,
        TimeSlot.store_id == order_data.store_id
    ).with_for_update().first()
    
    if not timeslot:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Time slot not found or belongs to a different store")
        
    if timeslot.booked_count >= timeslot.capacity:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Selected time slot is fully booked")

    try:
        # 3. Create initial Order
        new_order = Order(
            customer_id=customer_id,
            store_id=order_data.store_id,
            status=OrderStatus.pending,
            timeslot_id=timeslot.id,
            total_price=0.0  # Will be calculated
        )
        db.add(new_order)
        db.flush()  # Get new_order.id without committing
        
        total_price = 0.0
        
        # 4. Copy CartItems to OrderItems and check/deduct Inventory
        for cart_item in cart.items:
            inventory = db.query(Inventory).filter(Inventory.id == cart_item.inventory_id).with_for_update().first()
            if not inventory:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Product no longer in inventory")
                
            if cart_item.quantity > inventory.stock_quantity:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST, 
                    detail=f"Insufficient stock for {cart_item.inventory.product.name}. Available: {inventory.stock_quantity}"
                )
                
            # Create OrderItem
            order_item = OrderItem(
                order_id=new_order.id,
                product_id=inventory.product_id,
                inventory_id=inventory.id,
                quantity=cart_item.quantity,
                price=inventory.price  # snapshot price
            )
            db.add(order_item)
            
            # Deduct stock
            inventory.stock_quantity -= cart_item.quantity
            
            # Accumulate price
            total_price += (cart_item.quantity * inventory.price)
            
        # Update Order total
        new_order.total_price = total_price
        
        # Increment slot booked count
        timeslot.booked_count += 1
        
        # Empty the cart
        for item in cart.items:
            db.delete(item)
            
        db.commit()
        db.refresh(new_order)
        return new_order
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Checkout failed: {str(e)}")

def get_user_orders(db: Session, customer_id: int):
    return db.query(Order).filter(Order.customer_id == customer_id).order_by(Order.created_at.desc()).all()

def get_order_by_id(db: Session, customer_id: int, order_id: int):
    order = db.query(Order).filter(Order.id == order_id, Order.customer_id == customer_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    return order
