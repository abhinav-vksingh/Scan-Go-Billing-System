"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import { Container } from "@/components/Container";
import { useAuth } from "@/hooks/useAuth";

// ─── Types ────────────────────────────────────────────────────────────────────

type OrderStatus = "pending" | "preparing" | "ready" | "picked" | "cancelled";

interface OrderProduct {
  id: number;
  name: string;
  brand?: string;
  image_url?: string;
}

interface OrderItem {
  id: number;
  quantity: number;
  price: number;
  product?: OrderProduct;
}

interface TimeSlot {
  date: string;
  start_time: string;
  end_time: string;
}

interface Order {
  id: number;
  store_id: number;
  status: OrderStatus;
  total_price: number;
  eta_minutes?: number;
  created_at: string;
  ready_at?: string;
  picked_at?: string;
  timeslot?: TimeSlot;
  items: OrderItem[];
}

interface QRToken {
  order_id: number;
  token: string;
  expires_at: string;
  is_verified: boolean;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_STEPS: { key: OrderStatus; label: string; desc: string }[] = [
  { key: "pending",   label: "Order Placed",  desc: "We've received your order" },
  { key: "preparing", label: "Preparing",     desc: "Worker is packing your items" },
  { key: "ready",     label: "Ready!",        desc: "Your order is ready for pickup" },
  { key: "picked",    label: "Picked Up",     desc: "Order collected — enjoy!" },
];

const STATUS_ORDER: Record<OrderStatus, number> = {
  pending: 0, preparing: 1, ready: 2, picked: 3, cancelled: -1,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
function fmt12h(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusStep({
  step,
  index,
  currentIndex,
  isCancelled,
}: {
  step: { key: OrderStatus; label: string; desc: string };
  index: number;
  currentIndex: number;
  isCancelled: boolean;
}) {
  const isDone    = !isCancelled && index < currentIndex;
  const isActive  = !isCancelled && index === currentIndex;
  const isPending = isCancelled || index > currentIndex;

  return (
    <div className="flex items-start gap-4">
      {/* Circle + connector */}
      <div className="flex flex-col items-center">
        <motion.div
          initial={false}
          animate={{
            scale: isActive ? 1.15 : 1,
            backgroundColor: isCancelled ? "#ef4444" : isDone ? "#2563eb" : isActive ? "#2563eb" : "#e5e7eb",
          }}
          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-sm"
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          {isCancelled ? (
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : isDone ? (
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          ) : isActive ? (
            <motion.div
              animate={{ scale: [1, 1.3, 1] }}
              transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
              className="w-3.5 h-3.5 bg-white rounded-full"
            />
          ) : (
            <div className="w-3.5 h-3.5 bg-gray-300 rounded-full" />
          )}
        </motion.div>
        {index < STATUS_STEPS.length - 1 && (
          <motion.div
            initial={false}
            animate={{ backgroundColor: isDone ? "#2563eb" : "#e5e7eb" }}
            className="w-0.5 h-10 mt-1"
            transition={{ duration: 0.5 }}
          />
        )}
      </div>

      {/* Text */}
      <div className={`pb-8 ${index === STATUS_STEPS.length - 1 ? "pb-0" : ""}`}>
        <p className={`font-bold text-sm ${isActive ? "text-blue-600" : isDone ? "text-gray-800" : "text-gray-400"}`}>
          {step.label}
          {isActive && (
            <motion.span
              animate={{ opacity: [1, 0.4, 1] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="ml-2 text-xs font-semibold text-blue-400"
            >
              ← current
            </motion.span>
          )}
        </p>
        <p className={`text-xs mt-0.5 ${isActive ? "text-blue-500" : isDone ? "text-gray-500" : "text-gray-300"}`}>
          {step.desc}
        </p>
      </div>
    </div>
  );
}

function SkeletonLoader() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-6">
        <div className="h-12 w-64 bg-gray-200 rounded-xl animate-pulse" />
        <div className="bg-white/60 rounded-3xl border border-gray-100 p-8 space-y-6 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex gap-4 items-center">
              <div className="w-10 h-10 bg-gray-200 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-1/3" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
        <div className="bg-white/60 rounded-3xl border border-gray-100 p-6 space-y-3 animate-pulse">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="flex gap-3 items-center">
              <div className="w-10 h-10 bg-gray-200 rounded-xl" />
              <div className="flex-1 h-4 bg-gray-200 rounded" />
              <div className="w-16 h-4 bg-gray-200 rounded" />
            </div>
          ))}
        </div>
      </div>
      <div className="h-80 bg-white/60 rounded-3xl border border-gray-100 animate-pulse" />
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function OrderTrackingPage() {
  const { user } = useAuth();
  const router   = useRouter();
  const params   = useParams();
  const orderId  = params.id as string;

  const [order,       setOrder]       = useState<Order | null>(null);
  const [qrToken,     setQrToken]     = useState<QRToken | null>(null);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | null>(null);
  const [prevStatus,  setPrevStatus]  = useState<OrderStatus | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fetch QR token when ready
  const fetchQR = useCallback(async (id: string) => {
    try {
      const res = await api.get(`/orders/${id}/qr`);
      setQrToken(res.data as QRToken);
    } catch {
      // QR might not be available yet — silently ignore
    }
  }, []);

  const fetchOrder = useCallback(async (silent = false) => {
    if (!user) { router.push("/login"); return; }
    try {
      if (!silent) setLoading(true);
      const res = await api.get(`/orders/${orderId}`);
      const data = res.data as Order;

      setOrder((prev) => {
        // Trigger confetti if status just changed to "ready"
        if (prev && prev.status !== "ready" && data.status === "ready") {
          setShowConfetti(true);
          setTimeout(() => setShowConfetti(false), 4000);
        }
        setPrevStatus(prev?.status ?? null);
        return data;
      });

      // Fetch QR if ready and not yet loaded
      if (data.status === "ready") fetchQR(orderId);

      // Stop polling if terminal state
      if (data.status === "picked" || data.status === "cancelled") {
        if (pollRef.current) clearInterval(pollRef.current);
      }
    } catch (err: any) {
      if (err.response?.status === 404) setError("Order not found.");
      else setError("Failed to load order details. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [user, orderId, router, fetchQR]);

  // Initial load + polling every 8 seconds
  useEffect(() => {
    fetchOrder();
    pollRef.current = setInterval(() => fetchOrder(true), 8000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [fetchOrder]);

  const currentIndex = order ? (STATUS_ORDER[order.status] ?? 0) : 0;
  const isCancelled  = order?.status === "cancelled";

  // QR code URL using Google Charts API (no library needed)
  const qrImageUrl = qrToken
    ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(qrToken.token)}&color=1e3a5f&bgcolor=f0f7ff`
    : null;

  return (
    <div className="flex-1 w-full min-h-screen bg-[#FAFAFC] relative overflow-hidden">
      {/* Background */}
      <div className="absolute top-0 left-0 w-full h-[400px] bg-gradient-to-b from-blue-50/70 to-transparent pointer-events-none" />
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-indigo-100/30 rounded-full blur-[80px] pointer-events-none" />

      {/* Confetti burst for "ready" */}
      <AnimatePresence>
        {showConfetti && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center"
          >
            {[...Array(24)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ y: 0, x: 0, opacity: 1, scale: 1 }}
                animate={{
                  y: Math.random() * -500 - 100,
                  x: (Math.random() - 0.5) * 600,
                  opacity: 0,
                  scale: Math.random() * 0.8 + 0.4,
                  rotate: Math.random() * 720,
                }}
                transition={{ duration: 2.5 + Math.random(), ease: "easeOut", delay: Math.random() * 0.5 }}
                className="absolute w-3 h-3 rounded-sm"
                style={{
                  backgroundColor: ["#3b82f6","#6366f1","#22c55e","#f59e0b","#ec4899","#8b5cf6"][i % 6],
                }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <Container className="relative z-10 py-10">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => router.push("/")}
              className="flex items-center gap-2 text-gray-500 hover:text-blue-600 text-sm font-medium transition-colors group"
            >
              <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Home
            </button>
            <span className="text-gray-300">/</span>
            <span className="text-sm text-gray-400 font-medium">Order #{orderId}</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tight">
            {loading ? "Loading Order..." : isCancelled ? "Order Cancelled" : "Track Your Order"}
          </h1>
          {order && !isCancelled && (
            <p className="text-gray-500 mt-2">
              Placed on {fmtDate(order.created_at)} at {fmtTime(order.created_at)} · Store #{order.store_id}
            </p>
          )}
        </motion.div>

        <AnimatePresence mode="wait">
          {/* Loading */}
          {loading && (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <SkeletonLoader />
            </motion.div>
          )}

          {/* Error */}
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
              <h3 className="text-xl font-bold text-gray-800 mb-2">{error}</h3>
              <div className="flex gap-3 mt-6">
                <button onClick={() => fetchOrder()} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition-colors shadow-sm">
                  Try Again
                </button>
                <button onClick={() => router.push("/")} className="px-6 py-2.5 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-xl font-semibold transition-colors">
                  Go Home
                </button>
              </div>
            </motion.div>
          )}

          {/* Content */}
          {!loading && !error && order && (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start"
            >
              {/* ── Left: Status + QR + Items ── */}
              <div className="lg:col-span-2 space-y-6">

                {/* Ready banner */}
                <AnimatePresence>
                  {order.status === "ready" && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: -10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-3xl p-6 text-white flex items-center gap-4 shadow-[0_8px_30px_rgba(34,197,94,0.35)]"
                    >
                      <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center shrink-0">
                        <motion.div
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ repeat: Infinity, duration: 1.5 }}
                        >
                          <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </motion.div>
                      </div>
                      <div>
                        <p className="text-xl font-black">Your order is ready!</p>
                        <p className="text-green-100 text-sm mt-0.5">Head to the store and show your QR code below.</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Status timeline */}
                <div className="bg-white/80 backdrop-blur-xl border border-gray-100/70 rounded-3xl p-6 shadow-[0_4px_20px_rgb(0,0,0,0.03)]">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-black text-gray-900">Order Status</h2>
                    <button
                      onClick={() => fetchOrder(true)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-blue-600 transition-colors px-3 py-1.5 hover:bg-blue-50 rounded-lg"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Refresh
                    </button>
                  </div>

                  {isCancelled ? (
                    <div className="flex items-center gap-4 p-4 bg-red-50 border border-red-100 rounded-2xl">
                      <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center text-red-600">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </div>
                      <div>
                        <p className="font-bold text-red-700">Order Cancelled</p>
                        <p className="text-xs text-red-500">This order was cancelled.</p>
                      </div>
                    </div>
                  ) : (
                    <div>
                      {STATUS_STEPS.map((step, i) => (
                        <StatusStep
                          key={step.key}
                          step={step}
                          index={i}
                          currentIndex={currentIndex}
                          isCancelled={false}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* ETA */}
                {order.eta_minutes && order.status !== "ready" && order.status !== "picked" && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-amber-50 border border-amber-100 rounded-3xl p-5 flex items-center gap-4"
                  >
                    <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center shrink-0">
                      <motion.svg
                        animate={{ rotate: [0, 360] }}
                        transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
                        className="w-6 h-6 text-amber-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </motion.svg>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-amber-500 uppercase tracking-wide">Estimated Ready In</p>
                      <p className="text-2xl font-black text-amber-700">{order.eta_minutes} min</p>
                    </div>
                  </motion.div>
                )}

                {/* QR Code section */}
                <AnimatePresence>
                  {order.status === "ready" && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="bg-white/90 backdrop-blur-xl border border-gray-100/70 rounded-3xl p-8 shadow-[0_4px_20px_rgb(0,0,0,0.03)] flex flex-col items-center text-center"
                    >
                      <p className="text-xs font-bold text-blue-500 uppercase tracking-widest mb-2">Pickup QR Code</p>
                      <h3 className="text-xl font-black text-gray-900 mb-1">Show this at the store</h3>
                      <p className="text-sm text-gray-500 mb-6">Present this QR code to the worker at the exit gate.</p>

                      {qrToken ? (
                        <>
                          <div className="p-3 bg-white rounded-3xl border-2 border-blue-100 shadow-[0_8px_30px_rgb(0,0,0,0.06)] mb-4">
                            {qrImageUrl && (
                              <img
                                src={qrImageUrl}
                                alt="Pickup QR Code"
                                className="w-52 h-52 rounded-xl"
                              />
                            )}
                          </div>
                          <div className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-2 mb-3">
                            <code className="text-xs text-gray-500 font-mono break-all">{qrToken.token}</code>
                          </div>
                          {qrToken.is_verified && (
                            <div className="flex items-center gap-1.5 text-green-600 text-sm font-bold">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                              </svg>
                              Already verified
                            </div>
                          )}
                          <p className="text-xs text-gray-400 mt-2">
                            Expires at {fmtTime(qrToken.expires_at)}
                          </p>
                        </>
                      ) : (
                        <div className="w-52 h-52 bg-gray-100 rounded-2xl animate-pulse flex items-center justify-center text-gray-300">
                          <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m0 0V8m8 4h.01M4 20h4v-4m4 4v-4m4 4h4v-4m-8-8h4V4m4 4V4" />
                          </svg>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Ordered items */}
                {order.items.length > 0 && (
                  <div className="bg-white/80 backdrop-blur-xl border border-gray-100/70 rounded-3xl p-6 shadow-[0_4px_20px_rgb(0,0,0,0.03)]">
                    <h2 className="text-lg font-black text-gray-900 mb-5">Items Ordered</h2>
                    <div className="space-y-4">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-indigo-50 to-blue-50 border border-gray-100 rounded-xl flex items-center justify-center shrink-0">
                            {item.product?.image_url ? (
                              <img src={item.product.image_url} alt="" className="w-full h-full object-cover rounded-xl" />
                            ) : (
                              <svg className="w-5 h-5 text-blue-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                              </svg>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-800 text-sm truncate">
                              {item.product?.name ?? `Item #${item.id}`}
                            </p>
                            <p className="text-xs text-gray-400">Qty: {item.quantity} × ₹{item.price.toFixed(2)}</p>
                          </div>
                          <span className="text-sm font-black text-gray-900 shrink-0">
                            ₹{(item.price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* ── Right: Sticky summary ── */}
              <div className="lg:col-span-1">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 }}
                  className="bg-white/80 backdrop-blur-xl border border-gray-100/70 rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] sticky top-24 space-y-5"
                >
                  {/* Order ID */}
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-black text-gray-900">Order #{order.id}</h2>
                    <span className={`text-xs font-bold px-3 py-1 rounded-full capitalize ${
                      order.status === "ready"     ? "bg-green-100 text-green-700" :
                      order.status === "preparing" ? "bg-amber-100 text-amber-700" :
                      order.status === "picked"    ? "bg-blue-100 text-blue-700" :
                      order.status === "cancelled" ? "bg-red-100 text-red-600" :
                      "bg-gray-100 text-gray-500"
                    }`}>
                      {order.status}
                    </span>
                  </div>

                  {/* Pickup Slot */}
                  {order.timeslot && (
                    <div className="bg-blue-50/60 border border-blue-100 rounded-2xl p-4">
                      <p className="text-xs font-bold text-blue-400 uppercase tracking-wide mb-1">Pickup Slot</p>
                      <p className="font-bold text-gray-800">
                        {fmt12h(order.timeslot.start_time)} – {fmt12h(order.timeslot.end_time)}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {new Date(order.timeslot.date + "T00:00:00").toLocaleDateString("en-IN", {
                          weekday: "short", day: "numeric", month: "short"
                        })}
                      </p>
                    </div>
                  )}

                  {/* Price */}
                  <div className="border-t border-gray-100 pt-4 space-y-2">
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>{order.items.length} item types</span>
                      <span className="font-semibold text-gray-800">₹{order.total_price.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Express Pickup</span>
                      <span className="font-semibold text-green-600">Free</span>
                    </div>
                    <div className="flex justify-between font-bold text-gray-900 text-base pt-2 border-t border-gray-100">
                      <span>Total Paid</span>
                      <span>₹{order.total_price.toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-2">
                    <button
                      onClick={() => router.push("/")}
                      className="w-full py-3 bg-gray-900 hover:bg-gray-800 text-white rounded-xl font-bold text-sm transition-all shadow-sm hover:shadow-md"
                    >
                      Continue Shopping
                    </button>
                    <button
                      onClick={() => router.push("/cart")}
                      className="w-full py-3 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-xl font-bold text-sm transition-all"
                    >
                      View Cart
                    </button>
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
