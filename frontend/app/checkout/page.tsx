"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { Container } from "@/components/Container";
import { useAuth } from "@/hooks/useAuth";

// ─── Types ────────────────────────────────────────────────────────────────────

interface CartProduct {
  id: number;
  name: string;
  brand?: string;
  image_url?: string;
}

interface CartInventory {
  id: number;
  price: number;
  product: CartProduct;
}

interface CartItem {
  id: number;
  quantity: number;
  subtotal: number;
  inventory: CartInventory;
}

interface CartGroup {
  id: number;
  store_id: number;
  total_value: number;
  items: CartItem[];
}

interface TimeSlot {
  id: number;
  store_id: number;
  date: string;
  start_time: string;
  end_time: string;
  capacity: number;
  booked_count: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt12h(t: string) {
  const [h, m] = t.split(":").map(Number);
  const meridiem = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${meridiem}`;
}

function fmtDate(d: string) {
  const date = new Date(d + "T00:00:00");
  return date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function TrustBadge({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-gray-600 font-medium">
      <span className="w-8 h-8 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 shrink-0">
        {icon}
      </span>
      {label}
    </div>
  );
}

function SlotCard({
  slot,
  selected,
  onSelect,
}: {
  slot: TimeSlot;
  selected: boolean;
  onSelect: () => void;
}) {
  const available = slot.booked_count < slot.capacity;
  const remaining = slot.capacity - slot.booked_count;

  return (
    <motion.button
      whileHover={available ? { scale: 1.02 } : {}}
      whileTap={available ? { scale: 0.98 } : {}}
      onClick={available ? onSelect : undefined}
      disabled={!available}
      className={`w-full text-left p-4 rounded-2xl border-2 transition-all duration-200 relative overflow-hidden ${
        !available
          ? "border-gray-100 bg-gray-50/50 opacity-50 cursor-not-allowed"
          : selected
          ? "border-blue-500 bg-blue-50/50 shadow-[0_0_0_4px_rgba(59,130,246,0.1)]"
          : "border-gray-200/80 bg-white/70 hover:border-blue-300 hover:bg-blue-50/20 cursor-pointer"
      }`}
    >
      {selected && (
        <div className="absolute top-0 right-0 w-0 h-0 border-t-[32px] border-r-[32px] border-t-blue-500 border-r-transparent" />
      )}
      {selected && (
        <div className="absolute top-1 right-1">
          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" />
          </svg>
        </div>
      )}
      <div className="flex items-center justify-between">
        <div>
          <p className="font-bold text-gray-900 text-sm">
            {fmt12h(slot.start_time)} – {fmt12h(slot.end_time)}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">{fmtDate(slot.date)}</p>
        </div>
        <div className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
          !available
            ? "bg-gray-100 text-gray-400"
            : remaining <= 3
            ? "bg-orange-50 text-orange-600"
            : "bg-green-50 text-green-600"
        }`}>
          {!available ? "Full" : `${remaining} left`}
        </div>
      </div>
    </motion.button>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
      <div className="lg:col-span-3 space-y-6">
        <div className="h-10 w-48 bg-gray-200 rounded-xl animate-pulse" />
        <div className="bg-white/60 rounded-3xl border border-gray-100 p-6 space-y-4 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex gap-4">
              <div className="w-12 h-12 bg-gray-200 rounded-xl" />
              <div className="flex-1 space-y-2 py-1">
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
              </div>
              <div className="h-5 w-16 bg-gray-200 rounded" />
            </div>
          ))}
        </div>
        <div className="bg-white/60 rounded-3xl border border-gray-100 p-6 space-y-3 animate-pulse">
          <div className="h-6 w-40 bg-gray-200 rounded-lg" />
          <div className="grid grid-cols-2 gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 rounded-2xl" />
            ))}
          </div>
        </div>
      </div>
      <div className="lg:col-span-2">
        <div className="h-72 bg-white/60 rounded-3xl border border-gray-100 animate-pulse" />
      </div>
    </div>
  );
}

// ─── Main Checkout Page ───────────────────────────────────────────────────────

export default function CheckoutPage() {
  const { user } = useAuth();
  const router = useRouter();

  const [carts, setCarts] = useState<CartGroup[]>([]);
  const [activeCart, setActiveCart] = useState<CartGroup | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);

  // Fetch cart on mount
  const loadData = useCallback(async () => {
    if (!user) { router.push("/login"); return; }
    try {
      setLoading(true);
      setError(null);
      const res = await api.get("/cart");
      const filled = (res.data as CartGroup[]).filter((c) => c.items.length > 0);
      if (filled.length === 0) { router.push("/cart"); return; }
      setCarts(filled);
      setActiveCart(filled[0]);
    } catch {
      setError("Unable to load your cart. Please go back and try again.");
    } finally {
      setLoading(false);
    }
  }, [user, router]);

  useEffect(() => { loadData(); }, [loadData]);

  // Fetch time slots when we know the active store
  useEffect(() => {
    if (!activeCart) return;
    const fetchSlots = async () => {
      setSlotsLoading(true);
      setSlotError(null);
      setSelectedSlotId(null);
      try {
        const res = await api.get(`/stores/${activeCart.store_id}/timeslots`);
        setSlots(res.data as TimeSlot[]);
      } catch {
        setSlotError("Could not load pickup slots for this store.");
      } finally {
        setSlotsLoading(false);
      }
    };
    fetchSlots();
  }, [activeCart]);

  const handlePlaceOrder = async () => {
    if (!activeCart || !selectedSlotId) return;
    try {
      setPlacing(true);
      setOrderError(null);
      const res = await api.post("/orders/", {
        store_id: activeCart.store_id,
        timeslot_id: selectedSlotId,
      });
      router.push(`/orders/${res.data.id}`);
    } catch (err: any) {
      setOrderError(err.response?.data?.detail || "Failed to place order. Please try again.");
      setPlacing(false);
    }
  };

  const totalItems = activeCart?.items.reduce((s, i) => s + i.quantity, 0) ?? 0;
  const computedTotal =
    activeCart?.items.reduce((s, i) => s + i.inventory.price * i.quantity, 0) ?? 0;

  // Group slots by date
  const slotsByDate = slots.reduce<Record<string, TimeSlot[]>>((acc, s) => {
    acc[s.date] = acc[s.date] ? [...acc[s.date], s] : [s];
    return acc;
  }, {});

  return (
    <div className="flex-1 w-full min-h-screen bg-[#FAFAFC] relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-0 left-0 w-full h-[400px] bg-gradient-to-b from-blue-50/70 to-transparent pointer-events-none" />
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-indigo-100/30 rounded-full blur-[80px] pointer-events-none" />
      <div className="absolute top-40 -left-32 w-72 h-72 bg-blue-100/20 rounded-full blur-[80px] pointer-events-none" />

      <Container className="relative z-10 py-10">
        {/* Page header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <button
            onClick={() => router.push("/cart")}
            className="mb-5 flex items-center gap-2 text-gray-500 hover:text-blue-600 text-sm font-medium transition-colors group"
          >
            <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Cart
          </button>
          <h1 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tight">Checkout</h1>
          <p className="text-gray-500 mt-2">Choose your pickup slot and confirm your order</p>
        </motion.div>

        <AnimatePresence mode="wait">
          {loading && (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <CheckoutSkeleton />
            </motion.div>
          )}

          {!loading && error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center py-24 text-center"
            >
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center text-red-500 mb-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Something went wrong</h3>
              <p className="text-gray-500 mb-6">{error}</p>
              <button onClick={loadData} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition-colors">
                Try Again
              </button>
            </motion.div>
          )}

          {!loading && !error && activeCart && (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start"
            >
              {/* ── Left: Items + Slot picker ── */}
              <div className="lg:col-span-3 space-y-6">

                {/* Multi-cart switcher (if user has items in multiple stores) */}
                {carts.length > 1 && (
                  <div className="flex gap-2 flex-wrap">
                    {carts.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setActiveCart(c)}
                        className={`px-4 py-2 rounded-xl text-sm font-bold border transition-all ${
                          activeCart?.id === c.id
                            ? "bg-blue-600 text-white border-blue-600 shadow-md"
                            : "bg-white text-gray-600 border-gray-200 hover:border-blue-300"
                        }`}
                      >
                        Store #{c.store_id}
                      </button>
                    ))}
                  </div>
                )}

                {/* Order items recap */}
                <div className="bg-white/80 backdrop-blur-xl border border-gray-100/70 rounded-3xl p-6 shadow-[0_4px_20px_rgb(0,0,0,0.03)]">
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-lg font-black text-gray-900">Order Review</h2>
                    <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-lg">
                      {totalItems} items
                    </span>
                  </div>
                  <div className="space-y-4">
                    {activeCart.items.map((item) => (
                      <div key={item.id} className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-50 to-blue-50 border border-gray-100 flex items-center justify-center shrink-0">
                          {item.inventory.product.image_url ? (
                            <img src={item.inventory.product.image_url} alt="" className="w-full h-full object-cover rounded-xl" />
                          ) : (
                            <svg className="w-5 h-5 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                            </svg>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-800 text-sm truncate">{item.inventory.product.name}</p>
                          <p className="text-xs text-gray-400">Qty: {item.quantity}</p>
                        </div>
                        <span className="text-sm font-black text-gray-900 shrink-0">
                          ₹{(item.inventory.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Time Slot Picker */}
                <div className="bg-white/80 backdrop-blur-xl border border-gray-100/70 rounded-3xl p-6 shadow-[0_4px_20px_rgb(0,0,0,0.03)]">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shrink-0">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h2 className="text-lg font-black text-gray-900">Select Pickup Slot</h2>
                      <p className="text-xs text-gray-500">Pick a time that works for you</p>
                    </div>
                  </div>

                  {slotsLoading && (
                    <div className="grid grid-cols-2 gap-3">
                      {[...Array(4)].map((_, i) => (
                        <div key={i} className="h-20 bg-gray-100 animate-pulse rounded-2xl" />
                      ))}
                    </div>
                  )}

                  {!slotsLoading && slotError && (
                    <div className="bg-red-50 border border-red-100 rounded-2xl p-4 text-sm text-red-700 font-medium flex items-center gap-2">
                      <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {slotError}
                    </div>
                  )}

                  {!slotsLoading && !slotError && slots.length === 0 && (
                    <div className="py-8 text-center">
                      <p className="text-gray-400 text-sm font-medium">No pickup slots available for this store right now.</p>
                    </div>
                  )}

                  {!slotsLoading && !slotError && slots.length > 0 && (
                    <div className="space-y-5">
                      {Object.entries(slotsByDate).map(([date, daySlots]) => (
                        <div key={date}>
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                            {fmtDate(date)}
                          </p>
                          <div className="grid grid-cols-2 gap-3">
                            {daySlots.map((slot) => (
                              <SlotCard
                                key={slot.id}
                                slot={slot}
                                selected={selectedSlotId === slot.id}
                                onSelect={() => setSelectedSlotId(slot.id)}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ── Right: Sticky Order Summary ── */}
              <div className="lg:col-span-2">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 }}
                  className="bg-white/80 backdrop-blur-xl border border-gray-100/70 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] sticky top-24 space-y-6"
                >
                  <h2 className="text-xl font-black text-gray-900">Order Summary</h2>

                  {/* Price breakdown */}
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Subtotal ({totalItems} items)</span>
                      <span className="font-semibold text-gray-800">₹{computedTotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Express Pickup</span>
                      <span className="font-semibold text-green-600">Free</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Platform fee</span>
                      <span className="font-semibold text-green-600">₹0</span>
                    </div>
                  </div>

                  <div className="border-t border-gray-100 pt-4 flex justify-between items-center">
                    <span className="font-bold text-gray-900">Total</span>
                    <span className="text-2xl font-black text-gray-900">₹{computedTotal.toFixed(2)}</span>
                  </div>

                  {/* Selected slot preview */}
                  {selectedSlotId && (() => {
                    const slot = slots.find((s) => s.id === selectedSlotId);
                    if (!slot) return null;
                    return (
                      <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-3.5 flex items-center gap-3">
                        <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center text-white shrink-0">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-blue-500 uppercase tracking-wide">Pickup Slot</p>
                          <p className="text-sm font-bold text-gray-900">
                            {fmt12h(slot.start_time)} – {fmt12h(slot.end_time)}
                          </p>
                          <p className="text-xs text-gray-500">{fmtDate(slot.date)}</p>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Error */}
                  <AnimatePresence>
                    {orderError && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="bg-red-50 border border-red-100 text-red-700 text-xs font-semibold rounded-xl px-4 py-3"
                      >
                        {orderError}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* CTA */}
                  <motion.button
                    whileHover={selectedSlotId && !placing ? { scale: 1.02 } : {}}
                    whileTap={selectedSlotId && !placing ? { scale: 0.98 } : {}}
                    onClick={handlePlaceOrder}
                    disabled={!selectedSlotId || placing}
                    className={`w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2 transition-all ${
                      !selectedSlotId
                        ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                        : placing
                        ? "bg-blue-400 text-white cursor-wait"
                        : "bg-blue-600 hover:bg-blue-700 text-white shadow-[0_4px_14px_rgba(37,99,235,0.35)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.45)]"
                    }`}
                  >
                    {placing ? (
                      <>
                        <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Placing Order...
                      </>
                    ) : !selectedSlotId ? (
                      "Select a Pickup Slot"
                    ) : (
                      "Confirm & Place Order →"
                    )}
                  </motion.button>

                  {/* Trust badges */}
                  <div className="space-y-2.5 pt-2 border-t border-gray-100">
                    <TrustBadge
                      icon={
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      }
                      label="Express Pickup — Skip the queue"
                    />
                    <TrustBadge
                      icon={
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                      }
                      label="Zero wait time at pickup"
                    />
                    <TrustBadge
                      icon={
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                      }
                      label="Secure QR verification at exit"
                    />
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Container>
    </div>
  );
}
