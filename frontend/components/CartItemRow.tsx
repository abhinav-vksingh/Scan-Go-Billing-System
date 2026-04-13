"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import api from "@/lib/api";

// ---------- Types (mirrors backend CartItemResponse) ----------
export interface CartProduct {
  id: number;
  name: string;
  brand?: string;
  category: string;
  description?: string;
  image_url?: string;
}

export interface CartInventory {
  id: number;
  price: number;
  stock_quantity: number;
  product: CartProduct;
}

export interface CartItemData {
  id: number;
  cart_id: number;
  inventory_id: number;
  quantity: number;
  subtotal: number;
  inventory: CartInventory;
}

interface CartItemRowProps {
  item: CartItemData;
  onUpdate: (itemId: number, newQty: number) => void;
  onRemove: (itemId: number) => void;
  onToast: (msg: string, type: "success" | "error") => void;
}

export function CartItemRow({ item, onUpdate, onRemove, onToast }: CartItemRowProps) {
  const [qty, setQty] = useState(item.quantity);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  const handleQtyChange = async (newQty: number) => {
    if (newQty < 1 || isUpdating) return;
    const prev = qty;
    setQty(newQty); // optimistic
    setIsUpdating(true);
    try {
      await api.put("/cart/update-item", { id: item.id, quantity: newQty });
      onUpdate(item.id, newQty);
      onToast("Quantity updated", "success");
    } catch (err: any) {
      setQty(prev); // rollback
      onToast(err.response?.data?.detail || "Failed to update quantity", "error");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRemove = async () => {
    if (isRemoving) return;
    setIsRemoving(true);
    try {
      await api.delete(`/cart/remove-item/${item.id}`);
      onRemove(item.id);
      onToast("Item removed from cart", "success");
    } catch (err: any) {
      setIsRemoving(false);
      onToast(err.response?.data?.detail || "Failed to remove item", "error");
    }
  };

  const product = item.inventory.product;
  const unitPrice = item.inventory.price;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40, height: 0, marginBottom: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className={`flex gap-4 sm:gap-5 p-4 sm:p-5 bg-white/80 backdrop-blur-sm border border-gray-100/80 rounded-2xl shadow-[0_2px_16px_rgb(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgb(0,0,0,0.06)] transition-all duration-300 ${isRemoving ? "opacity-50 pointer-events-none" : ""}`}
    >
      {/* Product image / placeholder */}
      <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-xl overflow-hidden bg-gradient-to-br from-indigo-50 to-blue-50 flex items-center justify-center border border-gray-100">
        {product.image_url ? (
          <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-1 opacity-50">
            <svg className="w-8 h-8 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            <span className="text-[9px] font-semibold text-blue-300 uppercase tracking-wide">{product.category}</span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {product.brand && (
              <span className="text-xs font-semibold text-blue-500 uppercase tracking-wide">{product.brand}</span>
            )}
            <h3 className="font-bold text-gray-900 text-base leading-snug truncate">{product.name}</h3>
            <p className="text-sm text-gray-400 mt-0.5">₹{unitPrice.toFixed(2)} each</p>
          </div>

          {/* Remove button */}
          <button
            onClick={handleRemove}
            disabled={isRemoving}
            className="shrink-0 p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
            aria-label="Remove item"
          >
            {isRemoving ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            )}
          </button>
        </div>

        {/* Qty controls + subtotal */}
        <div className="flex items-center justify-between mt-3">
          <div className={`flex items-center gap-0 rounded-xl border border-gray-200 overflow-hidden bg-white shadow-sm ${isUpdating ? "opacity-60" : ""}`}>
            <button
              onClick={() => handleQtyChange(qty - 1)}
              disabled={qty <= 1 || isUpdating}
              className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-gray-50 hover:text-blue-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-bold text-lg"
            >
              −
            </button>
            <span className="w-9 text-center text-sm font-bold text-gray-800 tabular-nums">
              {isUpdating ? (
                <span className="inline-block w-3 h-3 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
              ) : qty}
            </span>
            <button
              onClick={() => handleQtyChange(qty + 1)}
              disabled={isUpdating || qty >= item.inventory.stock_quantity}
              className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-gray-50 hover:text-blue-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-bold text-lg"
            >
              +
            </button>
          </div>

          <span className="text-base font-black text-gray-900">
            ₹{(unitPrice * qty).toFixed(2)}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
