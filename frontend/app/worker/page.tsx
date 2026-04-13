"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { Container } from "@/components/Container";
import { useAuth } from "@/hooks/useAuth";

// ─── Types ────────────────────────────────────────────────────────────────────

type OrderStatus = "pending" | "preparing" | "ready" | "picked" | "cancelled";

interface OrderProduct { name: string; }
interface OrderItem { id: number; quantity: number; price: number; product?: OrderProduct; }
interface TimeSlot { date: string; start_time: string; end_time: string; }

interface WorkerOrder {
  id: number;
  customer_id: number;
  store_id: number;
  status: OrderStatus;
  total_price: number;
  eta_minutes?: number;
  created_at: string;
  timeslot?: TimeSlot;
  items: OrderItem[];
}

type FilterKey = "all" | "pending" | "preparing" | "ready";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt12h(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}
function fmtRelative(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (diff < 1) return "just now";
  if (diff < 60) return `${diff}m ago`;
  return `${Math.floor(diff / 60)}h ${diff % 60}m ago`;
}
function totalItems(order: WorkerOrder) {
  return order.items.reduce((s, i) => s + i.quantity, 0);
}

const STATUS_META: Record<OrderStatus, { label: string; color: string; dot: string }> = {
  pending:   { label: "Pending",   color: "bg-gray-100 text-gray-600",    dot: "bg-gray-400" },
  preparing: { label: "Preparing", color: "bg-amber-100 text-amber-700",  dot: "bg-amber-500" },
  ready:     { label: "Ready",     color: "bg-green-100 text-green-700",  dot: "bg-green-500" },
  picked:    { label: "Picked",    color: "bg-blue-100 text-blue-700",    dot: "bg-blue-500" },
  cancelled: { label: "Cancelled", color: "bg-red-100 text-red-600",      dot: "bg-red-400" },
};

// ─── Toast ────────────────────────────────────────────────────────────────────

interface Toast { id: number; message: string; type: "success" | "error"; }
let _toastId = 0;

function ToastStack({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.92 }}
            className={`px-4 py-3 rounded-xl shadow-lg text-sm font-semibold flex items-center gap-2 pointer-events-auto ${
              t.type === "success" ? "bg-gray-900 text-white" : "bg-red-600 text-white"
            }`}
          >
            {t.type === "success"
              ? <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
              : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            }
            {t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// ─── QR Verify Modal ─────────────────────────────────────────────────────────

function QRVerifyModal({
  order,
  onClose,
  onSuccess,
  onToast,
}: {
  order: WorkerOrder;
  onClose: () => void;
  onSuccess: (orderId: number) => void;
  onToast: (msg: string, type: "success" | "error") => void;
}) {
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const handleVerify = async () => {
    if (!token.trim()) return;
    try {
      setLoading(true);
      const res = await api.post(`/worker/orders/${order.id}/verify-qr`, { token: token.trim() });
      onToast(`✓ Order #${order.id} verified — ${res.data.message}`, "success");
      onSuccess(order.id);
      onClose();
    } catch (err: any) {
      onToast(err.response?.data?.detail || "QR verification failed", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ scale: 0.92, y: 24 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.92, y: 24 }}
        transition={{ type: "spring", stiffness: 300, damping: 28 }}
        className="bg-white rounded-3xl shadow-[0_24px_80px_rgba(0,0,0,0.15)] p-8 w-full max-w-md"
      >
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 mb-4">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-black text-gray-900">Verify Pickup QR</h3>
            <p className="text-sm text-gray-500 mt-1">Order #{order.id} · {totalItems(order)} items · ₹{order.total_price.toFixed(2)}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Paste or type the QR token</label>
            <input
              ref={inputRef}
              type="text"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleVerify(); }}
              placeholder="e.g. abc123xyz..."
              className="w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 font-mono bg-gray-50 focus:bg-white transition-all"
            />
          </div>
          <p className="text-xs text-gray-400">Ask the customer to open their order tracking page and share the token shown there.</p>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 py-3 border border-gray-200 text-gray-600 rounded-xl font-semibold text-sm hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button
            onClick={handleVerify}
            disabled={!token.trim() || loading}
            className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 text-white rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2"
          >
            {loading && <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>}
            {loading ? "Verifying..." : "Verify & Mark Picked"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── ETA Modal ────────────────────────────────────────────────────────────────

function ETAModal({
  order,
  onClose,
  onSuccess,
  onToast,
}: {
  order: WorkerOrder;
  onClose: () => void;
  onSuccess: (orderId: number, eta: number) => void;
  onToast: (msg: string, type: "success" | "error") => void;
}) {
  const [eta, setEta] = useState(order.eta_minutes?.toString() ?? "10");
  const [loading, setLoading] = useState(false);

  const handleSet = async () => {
    const mins = parseInt(eta);
    if (!mins || mins < 1) return;
    try {
      setLoading(true);
      await api.patch(`/worker/orders/${order.id}/eta`, { eta_minutes: mins });
      onToast(`ETA set to ${mins} min for Order #${order.id}`, "success");
      onSuccess(order.id, mins);
      onClose();
    } catch (err: any) {
      onToast(err.response?.data?.detail || "Failed to set ETA", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ scale: 0.92, y: 24 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 24 }}
        transition={{ type: "spring", stiffness: 300, damping: 28 }}
        className="bg-white rounded-3xl shadow-[0_24px_80px_rgba(0,0,0,0.15)] p-8 w-full max-w-sm"
      >
        <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600 mb-4">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        </div>
        <h3 className="text-xl font-black text-gray-900 mb-1">Set ETA</h3>
        <p className="text-sm text-gray-500 mb-5">Order #{order.id}</p>

        <div className="flex items-center gap-3 mb-6">
          <input
            type="number"
            min={1}
            max={120}
            value={eta}
            onChange={(e) => setEta(e.target.value)}
            className="w-24 px-4 py-3 border border-gray-200 rounded-2xl text-center text-xl font-black focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400"
          />
          <span className="text-gray-500 font-semibold">minutes</span>
        </div>
        <div className="flex gap-2 flex-wrap mb-6">
          {[5, 10, 15, 20, 30].map((v) => (
            <button
              key={v}
              onClick={() => setEta(v.toString())}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                eta === v.toString() ? "bg-amber-500 text-white border-amber-500" : "border-gray-200 text-gray-600 hover:border-amber-300"
              }`}
            >
              {v}m
            </button>
          ))}
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 border border-gray-200 text-gray-600 rounded-xl font-semibold text-sm hover:bg-gray-50 transition-colors">Cancel</button>
          <button
            onClick={handleSet}
            disabled={loading}
            className="flex-1 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2"
          >
            {loading && <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>}
            Confirm
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Order Card ───────────────────────────────────────────────────────────────

function OrderCard({
  order,
  onStatusChange,
  onSetETA,
  onVerifyQR,
}: {
  order: WorkerOrder;
  onStatusChange: (id: number, status: OrderStatus) => void;
  onSetETA: (order: WorkerOrder) => void;
  onVerifyQR: (order: WorkerOrder) => void;
}) {
  const [updating, setUpdating] = useState(false);
  const meta = STATUS_META[order.status];

  const nextStatus: Partial<Record<OrderStatus, OrderStatus>> = {
    pending: "preparing", preparing: "ready",
  };
  const next = nextStatus[order.status];

  const handleStatus = async () => {
    if (!next || updating) return;
    setUpdating(true);
    try {
      await api.patch(`/worker/orders/${order.id}/status`, { status: next });
      onStatusChange(order.id, next);
    } catch {
      // parent will handle toast
    } finally {
      setUpdating(false);
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 280, damping: 26 }}
      className="bg-white/80 backdrop-blur-sm border border-gray-100/80 rounded-3xl p-5 shadow-[0_4px_20px_rgb(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgb(0,0,0,0.07)] transition-all"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-base font-black text-gray-900">Order #{order.id}</span>
            <span className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full ${meta.color}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${meta.dot} ${order.status === "preparing" ? "animate-pulse" : ""}`} />
              {meta.label}
            </span>
          </div>
          <p className="text-xs text-gray-400">{fmtRelative(order.created_at)} · Customer #{order.customer_id}</p>
        </div>
        <span className="text-xl font-black text-gray-900">₹{order.total_price.toFixed(2)}</span>
      </div>

      {/* Items + Slot */}
      <div className="flex items-center gap-4 mb-4 flex-wrap">
        <div className="flex items-center gap-1.5 text-sm text-gray-600 font-medium">
          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
          {totalItems(order)} items
        </div>
        {order.timeslot && (
          <div className="flex items-center gap-1.5 text-sm text-gray-600 font-medium">
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            {fmt12h(order.timeslot.start_time)} – {fmt12h(order.timeslot.end_time)}
          </div>
        )}
        {order.eta_minutes && (
          <div className="flex items-center gap-1.5 text-sm text-amber-600 font-semibold">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            ETA: {order.eta_minutes}m
          </div>
        )}
      </div>

      {/* Item names preview */}
      <div className="flex flex-wrap gap-1.5 mb-5">
        {order.items.slice(0, 4).map((item) => (
          <span key={item.id} className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-lg font-medium">
            {item.product?.name ?? `Item #${item.id}`} ×{item.quantity}
          </span>
        ))}
        {order.items.length > 4 && (
          <span className="text-xs bg-gray-100 text-gray-400 px-2.5 py-1 rounded-lg font-medium">
            +{order.items.length - 4} more
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2 flex-wrap border-t border-gray-100 pt-4">
        {next && (
          <button
            onClick={handleStatus}
            disabled={updating}
            className={`flex-1 min-w-[120px] py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm hover:shadow-md ${
              next === "preparing" ? "bg-amber-500 hover:bg-amber-600 text-white" : "bg-green-500 hover:bg-green-600 text-white"
            }`}
          >
            {updating
              ? <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
              : next === "preparing" ? "▶ Start Preparing" : "✓ Mark Ready"
            }
          </button>
        )}

        {(order.status === "pending" || order.status === "preparing") && (
          <button
            onClick={() => onSetETA(order)}
            className="px-3 py-2.5 border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-xl text-sm font-semibold transition-colors"
          >
            ⏱ ETA
          </button>
        )}

        {order.status === "ready" && (
          <button
            onClick={() => onVerifyQR(order)}
            className="flex-1 min-w-[120px] py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm hover:shadow-md"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
            Scan & Verify QR
          </button>
        )}
      </div>
    </motion.div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-28 bg-white/60 rounded-2xl border border-gray-100 animate-pulse" />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-56 bg-white/60 rounded-3xl border border-gray-100 animate-pulse" />
        ))}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function WorkerDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [orders,   setOrders]   = useState<WorkerOrder[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);
  const [filter,   setFilter]   = useState<FilterKey>("all");
  const [toasts,   setToasts]   = useState<Toast[]>([]);
  const [etaOrder, setEtaOrder] = useState<WorkerOrder | null>(null);
  const [qrOrder,  setQrOrder]  = useState<WorkerOrder | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error") => {
    const id = ++_toastId;
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 3500);
  }, []);

  // Auth guard
  useEffect(() => {
    if (!authLoading && (!user || user.role !== "worker")) {
      router.push("/");
    }
  }, [user, authLoading, router]);

  const fetchOrders = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);
      const res = await api.get("/worker/orders");
      setOrders(res.data as WorkerOrder[]);
    } catch (err: any) {
      const httpStatus = err.response?.status;
      const detail = err.response?.data?.detail;
      if (httpStatus === 403) {
        setError(detail || "You are not assigned to manage any store. Ask your admin to assign you to a store.");
      } else if (httpStatus === 401) {
        router.push("/login");
      } else {
        setError("Failed to load orders. The server may be unavailable. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { if (user?.role === "worker") fetchOrders(); }, [user, fetchOrders]);

  // Poll every 15s
  useEffect(() => {
    const id = setInterval(() => { if (user?.role === "worker") fetchOrders(true); }, 15000);
    return () => clearInterval(id);
  }, [user, fetchOrders]);

  // Handlers
  const handleStatusChange = useCallback((orderId: number, newStatus: OrderStatus) => {
    setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status: newStatus } : o));
    showToast(`Order #${orderId} → ${STATUS_META[newStatus].label}`, "success");
  }, [showToast]);

  const handleETASuccess = useCallback((orderId: number, eta: number) => {
    setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, eta_minutes: eta } : o));
  }, []);

  const handleQRSuccess = useCallback((orderId: number) => {
    setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status: "picked" } : o));
  }, []);

  // Stats
  const stats = {
    pending:   orders.filter((o) => o.status === "pending").length,
    preparing: orders.filter((o) => o.status === "preparing").length,
    ready:     orders.filter((o) => o.status === "ready").length,
  };

  // Filtered view
  const displayed = filter === "all"
    ? orders.filter((o) => o.status !== "picked" && o.status !== "cancelled")
    : orders.filter((o) => o.status === filter);

  if (authLoading) return null;
  if (!user || user.role !== "worker") return null;

  return (
    <div className="flex-1 w-full min-h-screen bg-[#F8F9FC] relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-slate-900 to-transparent pointer-events-none" />

      <ToastStack toasts={toasts} />

      <AnimatePresence>
        {etaOrder && (
          <ETAModal
            order={etaOrder}
            onClose={() => setEtaOrder(null)}
            onSuccess={handleETASuccess}
            onToast={showToast}
          />
        )}
        {qrOrder && (
          <QRVerifyModal
            order={qrOrder}
            onClose={() => setQrOrder(null)}
            onSuccess={handleQRSuccess}
            onToast={showToast}
          />
        )}
      </AnimatePresence>

      {/* ── Dark Header ────────────────────────────────────── */}
      <div className="relative z-10 bg-slate-900 border-b border-slate-800">
        <Container className="py-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="text-slate-400 text-sm font-medium mb-0.5">Worker Portal</p>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                Operations Dashboard
              </h1>
              <p className="text-slate-500 text-sm mt-0.5">
                Welcome, {user.name} · Store manager
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => fetchOrders(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white rounded-xl text-sm font-semibold transition-all"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                Refresh
              </button>
            </div>
          </div>

          {/* Stat cards */}
          {!loading && !error && (
            <div className="grid grid-cols-3 gap-4 mt-6">
              {[
                { label: "Pending",   value: stats.pending,   color: "from-gray-700 to-gray-600",   icon: "🕐" },
                { label: "Preparing", value: stats.preparing, color: "from-amber-600 to-amber-500", icon: "📦" },
                { label: "Ready",     value: stats.ready,     color: "from-green-700 to-green-600", icon: "✅" },
              ].map((s) => (
                <motion.div
                  key={s.label}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`bg-gradient-to-br ${s.color} rounded-2xl p-4 text-white`}
                >
                  <div className="text-2xl mb-1">{s.icon}</div>
                  <div className="text-3xl font-black">{s.value}</div>
                  <div className="text-xs font-semibold opacity-80 mt-0.5">{s.label}</div>
                </motion.div>
              ))}
            </div>
          )}
        </Container>
      </div>

      {/* ── Main Content ─────────────────────────────────────── */}
      <Container className="relative z-10 py-8">

        {/* Filter tabs */}
        {!loading && !error && (
          <div className="flex gap-2 mb-6 flex-wrap">
            {(["all", "pending", "preparing", "ready"] as FilterKey[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-xl text-sm font-bold border transition-all capitalize ${
                  filter === f
                    ? "bg-slate-900 text-white border-slate-900 shadow-md"
                    : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"
                }`}
              >
                {f === "all" ? `All Active (${orders.filter(o => o.status !== "picked" && o.status !== "cancelled").length})` : `${STATUS_META[f as OrderStatus]?.label} (${orders.filter(o => o.status === f).length})`}
              </button>
            ))}
          </div>
        )}

        <AnimatePresence mode="wait">
          {loading && (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <DashboardSkeleton />
            </motion.div>
          )}

          {!loading && error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center py-20 text-center"
            >
              <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center text-red-500 mb-4">
                <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <p className="text-gray-700 font-bold mb-2">Failed to load orders</p>
              <p className="text-gray-500 text-sm mb-5">{error}</p>
              <button onClick={() => fetchOrders()} className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold transition-colors">
                Try Again
              </button>
            </motion.div>
          )}

          {!loading && !error && displayed.length === 0 && (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center py-20 text-center"
            >
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center text-green-500 mb-4 text-2xl">
                🎉
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">All clear!</h3>
              <p className="text-gray-500 text-sm">
                {filter === "all" ? "No active orders in the queue right now." : `No orders with status "${filter}".`}
              </p>
            </motion.div>
          )}

          {!loading && !error && displayed.length > 0 && (
            <motion.div
              key={`grid-${filter}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
            >
              <AnimatePresence>
                {displayed.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    onStatusChange={handleStatusChange}
                    onSetETA={setEtaOrder}
                    onVerifyQR={setQrOrder}
                  />
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </Container>
    </div>
  );
}
