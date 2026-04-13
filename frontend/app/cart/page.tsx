"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { Container } from "@/components/Container";
import { CartItemRow, CartItemData } from "@/components/CartItemRow";
import { useAuth } from "@/hooks/useAuth";

// ---------- Types ----------
interface CartGroup {
  id: number;
  store_id: number;
  total_value: number;
  items: CartItemData[];
}

// ---------- Toast ----------
interface Toast {
  id: number;
  message: string;
  type: "success" | "error";
}

let toastCounter = 0;

// ---------- Loading Skeleton ----------
function CartSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex gap-4 p-5 bg-white/60 rounded-2xl border border-gray-100 animate-pulse">
            <div className="w-24 h-24 bg-gray-200 rounded-xl shrink-0" />
            <div className="flex-1 space-y-3 py-1">
              <div className="w-16 h-3 bg-gray-200 rounded" />
              <div className="w-48 h-5 bg-gray-200 rounded" />
              <div className="w-24 h-3 bg-gray-200 rounded" />
              <div className="flex justify-between items-center mt-4">
                <div className="w-24 h-8 bg-gray-200 rounded-xl" />
                <div className="w-16 h-6 bg-gray-200 rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="h-64 bg-white/60 rounded-2xl border border-gray-100 animate-pulse" />
    </div>
  );
}

// ---------- Empty State ----------
function EmptyCart({ onShop }: { onShop: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-24 text-center"
    >
      <div className="w-28 h-28 mb-8 relative">
        <div className="absolute inset-0 bg-blue-100 rounded-full blur-xl opacity-60" />
        <div className="relative w-28 h-28 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-full flex items-center justify-center border border-blue-100">
          <svg className="w-12 h-12 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
        </div>
      </div>
      <h2 className="text-3xl font-black text-gray-900 mb-3">Your cart is empty</h2>
      <p className="text-gray-500 text-lg mb-8 max-w-sm">
        Looks like you haven't added anything yet. Browse stores and pick your favourites.
      </p>
      <motion.button
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.97 }}
        onClick={onShop}
        className="px-8 py-4 bg-gray-900 hover:bg-gray-800 text-white rounded-2xl font-bold text-lg shadow-[0_4px_20px_rgba(0,0,0,0.12)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.18)] transition-all"
      >
        Start Shopping →
      </motion.button>
    </motion.div>
  );
}

// ---------- Order Summary Card ----------
function OrderSummary({
  carts,
  onCheckout,
}: {
  carts: CartGroup[];
  onCheckout: () => void;
}) {
  const totalItems = carts.reduce((s, c) => s + c.items.reduce((i, item) => i + item.quantity, 0), 0);
  const totalValue = carts.reduce((s, c) => s + c.total_value, 0);
  // Recompute from current qty (optimistic) since total_value may be stale
  const computedTotal = carts.reduce(
    (sum, cart) =>
      sum + cart.items.reduce((s, item) => s + item.inventory.price * item.quantity, 0),
    0
  );

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.2 }}
      className="bg-white/80 backdrop-blur-xl border border-gray-100/80 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] sticky top-24"
    >
      <h2 className="text-xl font-black text-gray-900 mb-6">Order Summary</h2>

      <div className="space-y-3 mb-6">
        <div className="flex justify-between text-sm text-gray-600">
          <span>Items ({totalItems})</span>
          <span className="font-semibold text-gray-800">₹{computedTotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm text-gray-600">
          <span>Delivery</span>
          <span className="font-semibold text-green-600">Free</span>
        </div>
        <div className="flex justify-between text-sm">
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-4 bg-green-100 rounded-full flex items-center justify-center">
              <svg className="w-2.5 h-2.5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" />
              </svg>
            </span>
            <span className="text-green-700 font-semibold">Express Pickup</span>
          </div>
          <span className="text-green-600 font-semibold">Included</span>
        </div>
      </div>

      <div className="border-t border-gray-100 pt-4 mb-6">
        <div className="flex justify-between items-center">
          <span className="text-lg font-bold text-gray-900">Total</span>
          <span className="text-2xl font-black text-gray-900">₹{computedTotal.toFixed(2)}</span>
        </div>
      </div>

      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onCheckout}
        disabled={totalItems === 0}
        className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 text-white rounded-2xl font-bold text-base shadow-[0_4px_14px_rgba(37,99,235,0.3)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.4)] transition-all"
      >
        Proceed to Checkout
      </motion.button>

      <p className="text-xs text-gray-400 text-center mt-3">
        Secure checkout · No hidden charges
      </p>
    </motion.div>
  );
}

// ---------- Main Cart Page ----------
export default function CartPage() {
  const { user } = useAuth();
  const router = useRouter();

  const [carts, setCarts] = useState<CartGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: "success" | "error") => {
    const id = ++toastCounter;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000);
  }, []);

  const fetchCart = useCallback(async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await api.get("/cart");
      // Filter out empty carts
      setCarts((res.data as CartGroup[]).filter((c) => c.items.length > 0));
    } catch (err: any) {
      setError("Failed to load your cart. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [user, router]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  // Optimistic update handlers
  const handleItemUpdate = useCallback((itemId: number, newQty: number) => {
    setCarts((prev) =>
      prev.map((cart) => ({
        ...cart,
        items: cart.items.map((item) =>
          item.id === itemId ? { ...item, quantity: newQty, subtotal: item.inventory.price * newQty } : item
        ),
        total_value: cart.items.reduce(
          (s, item) =>
            s + item.inventory.price * (item.id === itemId ? newQty : item.quantity),
          0
        ),
      }))
    );
  }, []);

  const handleItemRemove = useCallback((itemId: number) => {
    setCarts((prev) =>
      prev
        .map((cart) => ({
          ...cart,
          items: cart.items.filter((item) => item.id !== itemId),
        }))
        .filter((cart) => cart.items.length > 0)
    );
  }, []);

  const totalItems = carts.reduce((s, c) => s + c.items.reduce((i, item) => i + item.quantity, 0), 0);

  return (
    <div className="flex-1 w-full min-h-screen bg-[#FAFAFC] relative overflow-hidden">
      {/* Background */}
      <div className="absolute top-0 left-0 w-full h-[350px] bg-gradient-to-b from-blue-50/70 to-transparent pointer-events-none" />
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-indigo-100/30 rounded-full blur-[80px] pointer-events-none" />

      {/* Toast stack */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.9 }}
              className={`px-4 py-3 rounded-xl shadow-lg text-sm font-semibold flex items-center gap-2 pointer-events-auto ${
                toast.type === "success"
                  ? "bg-gray-900 text-white"
                  : "bg-red-600 text-white"
              }`}
            >
              {toast.type === "success" ? (
                <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
              {toast.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <Container className="relative z-10 py-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <button
            onClick={() => router.push("/")}
            className="mb-6 flex items-center gap-2 text-gray-500 hover:text-blue-600 text-sm font-medium transition-colors group"
          >
            <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Stores
          </button>
          <div className="flex items-end gap-4">
            <h1 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tight">
              Your Cart
            </h1>
            {!loading && totalItems > 0 && (
              <span className="mb-1.5 px-3 py-1 bg-blue-600 text-white text-sm font-bold rounded-full">
                {totalItems} {totalItems === 1 ? "item" : "items"}
              </span>
            )}
          </div>
        </motion.div>

        {/* States */}
        <AnimatePresence mode="wait">
          {loading && (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <CartSkeleton />
            </motion.div>
          )}

          {!loading && error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center py-24 text-center"
            >
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center text-red-500 mb-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Couldn't load your cart</h3>
              <p className="text-gray-500 mb-6">{error}</p>
              <button
                onClick={fetchCart}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition-colors shadow-sm"
              >
                Try Again
              </button>
            </motion.div>
          )}

          {!loading && !error && carts.length === 0 && (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <EmptyCart onShop={() => router.push("/")} />
            </motion.div>
          )}

          {!loading && !error && carts.length > 0 && (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start"
            >
              {/* Cart Items — left 2/3 */}
              <div className="lg:col-span-2 space-y-8">
                {carts.map((cart) => (
                  <motion.div key={cart.id} layout>
                    {/* Store group header (shown only if multiple carts) */}
                    {carts.length > 1 && (
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-7 h-7 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center text-white">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                          </svg>
                        </div>
                        <span className="font-bold text-gray-700 text-sm">Store #{cart.store_id}</span>
                      </div>
                    )}

                    <div className="bg-white/40 backdrop-blur-sm border border-gray-100/60 rounded-3xl p-4 shadow-[0_4px_20px_rgb(0,0,0,0.02)] space-y-3">
                      <AnimatePresence>
                        {cart.items.map((item) => (
                          <CartItemRow
                            key={item.id}
                            item={item}
                            onUpdate={handleItemUpdate}
                            onRemove={handleItemRemove}
                            onToast={showToast}
                          />
                        ))}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Order Summary — right 1/3, sticky */}
              <div className="lg:col-span-1">
                <OrderSummary
                  carts={carts}
                  onCheckout={() => router.push("/checkout")}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Container>
    </div>
  );
}
