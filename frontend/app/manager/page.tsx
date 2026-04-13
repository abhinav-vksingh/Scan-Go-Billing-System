"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { Container } from "@/components/Container";
import { useAuth } from "@/hooks/useAuth";
import { ManagerProductModal } from "@/components/ManagerProductModal";
import { ManagerTimeSlots } from "@/components/ManagerTimeSlots";

// ─── Types ────────────────────────────────────────────────────────────────────

interface StoreInfo {
  id: number;
  name: string;
  address: string;
  pincode: string;
  is_active: boolean;
}

interface Stats {
  total_orders: number;
  pending: number;
  preparing: number;
  ready: number;
  picked: number;
  cancelled: number;
  total_revenue: number;
  low_stock_count: number;
  active_workers: number;
}

interface InventoryItem {
  id: number;
  product_id: number;
  store_id: number;
  price: number;
  stock_quantity: number;
  product: { id: number; name: string; brand?: string; category?: string };
}

interface WorkerAssignment {
  id: number;
  worker_id: number;
  store_id: number;
  assigned_at: string;
  worker_name?: string;
  worker_email?: string;
}

interface AvailableWorker {
  id: number;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
}

type ActiveTab = "overview" | "inventory" | "workers" | "timeslots";

// ─── Helpers ──────────────────────────────────────────────────────────────────

let _toastId = 0;
interface Toast { id: number; message: string; type: "success" | "error" }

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

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon, gradient, sub }: {
  label: string; value: string | number; icon: string; gradient: string; sub?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-gradient-to-br ${gradient} rounded-2xl p-5 text-white`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold opacity-80 uppercase tracking-wide mb-1">{label}</p>
          <p className="text-3xl font-black">{value}</p>
          {sub && <p className="text-xs opacity-70 mt-1">{sub}</p>}
        </div>
        <span className="text-3xl">{icon}</span>
      </div>
    </motion.div>
  );
}

// ─── Inventory Row ────────────────────────────────────────────────────────────

function InventoryRow({
  item,
  onSave,
  onDelete,
}: {
  item: InventoryItem;
  onSave: (id: number, price: number, stock: number, imageUrl?: string) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}) {
  const [price, setPrice]   = useState(item.price.toString());
  const [stock, setStock]   = useState(item.stock_quantity.toString());
  const [imageUrl, setImageUrl] = useState(item.product.image_url || "");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty]   = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isLow = item.stock_quantity < 5;

  const handleSave = async () => {
    setSaving(true);
    await onSave(item.id, parseFloat(price), parseInt(stock), imageUrl);
    setSaving(false);
    setDirty(false);
  };

  const handleDelete = async () => {
    if (!confirm("Remove this product from your store inventory?")) return;
    setIsDeleting(true);
    await onDelete(item.id);
  };

  return (
    <tr className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
      <td className="py-3 px-4 flex items-center gap-3">
        {item.product.image_url && (
          <img src={item.product.image_url} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0 bg-gray-100" />
        )}
        <div>
          <p className="font-semibold text-gray-800 text-sm">{item.product.name}</p>
          {item.product.brand && <p className="text-xs text-gray-400">{item.product.brand}</p>}
        </div>
      </td>
      <td className="py-3 px-4">
        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-lg font-medium capitalize">
          {item.product.category ?? "—"}
        </span>
      </td>
      <td className="py-3 px-4">
        <input
          type="number"
          value={price}
          min={0.01}
          step={0.01}
          onChange={(e) => { setPrice(e.target.value); setDirty(true); }}
          className="w-24 px-2 py-1.5 border border-gray-200 rounded-lg text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400/30 focus:border-emerald-400"
        />
      </td>
      <td className="py-3 px-4">
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={stock}
            min={0}
            onChange={(e) => { setStock(e.target.value); setDirty(true); }}
            className={`w-20 px-2 py-1.5 border rounded-lg text-sm text-center font-semibold focus:outline-none focus:ring-2 ${
              isLow
                ? "border-orange-200 bg-orange-50 text-orange-700 focus:ring-orange-400/30 focus:border-orange-400"
                : "border-gray-200 focus:ring-emerald-400/30 focus:border-emerald-400"
            }`}
          />
          {isLow && (
            <span className="text-xs bg-orange-100 text-orange-600 font-bold px-2 py-1 rounded-lg whitespace-nowrap">
              ⚠ Low
            </span>
          )}
        </div>
      </td>
      <td className="py-3 px-4">
        <input
          type="text"
          value={imageUrl}
          placeholder="Image URL..."
          onChange={(e) => { setImageUrl(e.target.value); setDirty(true); }}
          className="w-full min-w-[120px] px-2 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
        />
      </td>
      <td className="py-3 px-4">
        <div className="flex items-center gap-2">
        {dirty && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
          >
            {saving && (
              <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            )}
            {saving ? "Saving..." : "Save"}
          </button>
        )}
        <button
          onClick={handleDelete}
          disabled={isDeleting}
          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
          title="Remove from store"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
        </div>
      </td>
    </tr>
  );
}

// ─── Worker Select Component ──────────────────────────────────────────────────

function WorkerSelect({
  workers,
  value,
  onChange,
}: {
  workers: AvailableWorker[];
  value: number | null;
  onChange: (id: number | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen]   = useState(false);

  const selected = workers.find((w) => w.id === value) ?? null;

  const filtered = useMemo(() => {
    if (!query.trim()) return workers;
    const q = query.toLowerCase();
    return workers.filter(
      (w) => w.name.toLowerCase().includes(q) || w.email.toLowerCase().includes(q)
    );
  }, [workers, query]);

  const handleSelect = (w: AvailableWorker | null) => {
    onChange(w ? w.id : null);
    setQuery("");
    setOpen(false);
  };

  if (workers.length === 0) {
    return (
      <div className="w-full p-5 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50 text-center">
        <p className="text-sm font-bold text-slate-600 mb-1">No available workers</p>
        <p className="text-xs text-slate-500">
          All registered workers are already assigned, or no worker accounts exist yet.
          Ask admin to create worker accounts from the signup page.
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border-2 text-left transition-all ${
          open
            ? "border-emerald-400 ring-2 ring-emerald-200 bg-white"
            : "border-gray-200 bg-white hover:border-emerald-300"
        }`}
      >
        {selected ? (
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 bg-slate-100 rounded-xl flex items-center justify-center font-bold text-slate-700 text-sm flex-shrink-0">
              {selected.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-800 truncate">{selected.name}</p>
              <p className="text-xs text-gray-400 truncate">{selected.email}</p>
            </div>
          </div>
        ) : (
          <span className="text-sm text-gray-400 font-medium">Select an available worker…</span>
        )}
        <svg
          className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 right-0 z-30 mt-2 bg-white border border-gray-200 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.1)] overflow-hidden"
          >
            {/* Search input */}
            <div className="p-3 border-b border-gray-100">
              <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  autoFocus
                  type="text"
                  placeholder="Search by name or email…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400/30 focus:border-emerald-400"
                />
              </div>
            </div>

            {/* Options list */}
            <div className="max-h-52 overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="px-4 py-6 text-center text-sm text-gray-400">
                  No workers match &ldquo;{query}&rdquo;
                </div>
              ) : (
                filtered.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => handleSelect(w)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-emerald-50 ${
                      value === w.id ? "bg-emerald-50/70" : ""
                    }`}
                  >
                    <div className="w-8 h-8 bg-slate-100 rounded-xl flex items-center justify-center font-bold text-slate-700 text-sm flex-shrink-0">
                      {w.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-gray-800 truncate">{w.name}</p>
                        {value === w.id && (
                          <svg className="w-4 h-4 text-emerald-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 truncate">{w.email}</p>
                    </div>
                    <span className="text-xs text-gray-300 font-mono flex-shrink-0">#{w.id}</span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Backdrop */}
      {open && (
        <div className="fixed inset-0 z-20" onClick={() => { setOpen(false); setQuery(""); }} />
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ManagerDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [store,            setStore]            = useState<StoreInfo | null>(null);
  const [stats,            setStats]            = useState<Stats | null>(null);
  const [inventory,        setInventory]        = useState<InventoryItem[]>([]);
  const [workers,          setWorkers]          = useState<WorkerAssignment[]>([]);
  const [availableWorkers, setAvailableWorkers] = useState<AvailableWorker[]>([]);
  const [loading,          setLoading]          = useState(true);
  const [error,            setError]            = useState<string | null>(null);
  const [tab,              setTab]              = useState<ActiveTab>("overview");
  const [toasts,           setToasts]           = useState<Toast[]>([]);
  const [selectedWorkerId, setSelectedWorkerId] = useState<number | null>(null);
  const [assigning,        setAssigning]        = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);

  const showToast = useCallback((message: string, type: "success" | "error") => {
    const id = ++_toastId;
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 3500);
  }, []);

  // Auth guard
  useEffect(() => {
    if (!authLoading && (!user || user.role !== "manager")) {
      router.push("/");
    }
  }, [user, authLoading, router]);

  const loadAll = useCallback(async () => {
    if (!user || user.role !== "manager") return;
    try {
      setLoading(true);
      setError(null);
      const [storeRes, statsRes, invRes, workersRes, availRes] = await Promise.all([
        api.get("/manager/store"),
        api.get("/manager/stats"),
        api.get("/manager/inventory"),
        api.get("/manager/workers"),
        api.get("/manager/workers/available"),
      ]);
      setStore(storeRes.data);
      setStats(statsRes.data);
      setInventory(invRes.data);
      setWorkers(workersRes.data);
      setAvailableWorkers(availRes.data);
    } catch (err: any) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail;
      if (status === 403) {
        setError(detail || "You are not assigned as manager of any store. Ask an admin to assign you.");
      } else {
        setError("Failed to load dashboard data. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleInventorySave = async (id: number, price: number, stock: number, imageUrl?: string) => {
    try {
      const payload: any = { price, stock_quantity: stock };
      if (imageUrl !== undefined) payload.image_url = imageUrl;
      
      const res = await api.patch(`/manager/products/${id}`, payload);
      setInventory((prev) => prev.map((item) => item.id === id ? { ...item, ...res.data } : item));
      showToast("Inventory updated", "success");
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to update inventory", "error");
    }
  };

  const handleInventoryDelete = async (id: number) => {
    try {
      await api.delete(`/manager/products/${id}`);
      setInventory((prev) => prev.filter((item) => item.id !== id));
      showToast("Product removed", "success");
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to remove product", "error");
    }
  };

  const handleAssignWorker = async () => {
    if (!selectedWorkerId) { showToast("Please select a worker first", "error"); return; }
    try {
      setAssigning(true);
      const res = await api.post("/manager/workers/assign", { worker_id: selectedWorkerId });
      setWorkers((p) => [...p, res.data]);
      // Remove the newly assigned worker from available list
      setAvailableWorkers((p) => p.filter((w) => w.id !== selectedWorkerId));
      setSelectedWorkerId(null);
      showToast(`Worker assigned: ${res.data.worker_name ?? `#${selectedWorkerId}`}`, "success");
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to assign worker", "error");
    } finally {
      setAssigning(false);
    }
  };

  const handleRemoveWorker = async (workerId: number) => {
    try {
      // Optimistically find worker info before removing
      const removedAssignment = workers.find((w) => w.worker_id === workerId);
      await api.delete(`/manager/workers/${workerId}`);
      setWorkers((p) => p.filter((w) => w.worker_id !== workerId));
      // Add back to available workers if we have their info
      if (removedAssignment) {
        setAvailableWorkers((p) => [
          ...p,
          {
            id: removedAssignment.worker_id,
            name: removedAssignment.worker_name ?? `Worker #${workerId}`,
            email: removedAssignment.worker_email ?? "",
            role: "worker",
            is_active: true,
          },
        ].sort((a, b) => a.name.localeCompare(b.name)));
      }
      showToast("Worker removed from store", "success");
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to remove worker", "error");
    }
  };

  if (authLoading || (!user && !authLoading)) return null;
  if (user?.role !== "manager") return null;

  const lowStockItems = inventory.filter((i) => i.stock_quantity < 5);

  return (
    <div className="flex-1 w-full min-h-screen bg-[#F7F9FC] relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-emerald-900/90 to-transparent pointer-events-none" />
      <div className="absolute -top-24 -right-24 w-80 h-80 bg-emerald-100/20 rounded-full blur-[80px] pointer-events-none" />

      <ToastStack toasts={toasts} />

      {/* ── Dark Emerald Header ── */}
      <div className="relative z-10 bg-gradient-to-r from-emerald-900 to-emerald-800 border-b border-emerald-700">
        <Container className="py-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="text-emerald-400 text-sm font-medium mb-0.5">Store Manager Portal</p>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                {loading ? "Loading..." : store?.name ?? "My Store"}
              </h1>
              <p className="text-emerald-400/70 text-sm mt-0.5">
                Welcome, {user.name} · {store?.address ?? ""}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={loadAll}
                className="flex items-center gap-2 px-4 py-2.5 bg-emerald-800 hover:bg-emerald-700 border border-emerald-700 text-emerald-300 hover:text-white rounded-xl text-sm font-semibold transition-all"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
              </button>
            </div>
          </div>

          {/* Stats row */}
          {!loading && !error && stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
              <StatCard label="Total Orders"    value={stats.total_orders}  icon="📦" gradient="from-slate-700 to-slate-600" />
              <StatCard label="Active (Pending+Prep)" value={stats.pending + stats.preparing} icon="⚙️" gradient="from-amber-700 to-amber-600" />
              <StatCard label="Ready for Pickup" value={stats.ready}        icon="✅" gradient="from-green-700 to-green-600" />
              <StatCard label="Revenue (Picked)" value={`₹${stats.total_revenue.toFixed(0)}`} icon="💰" gradient="from-blue-700 to-blue-600" />
            </div>
          )}
          {loading && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
              {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-emerald-800/50 rounded-2xl animate-pulse" />)}
            </div>
          )}
        </Container>
      </div>

      {/* ── Main Content ── */}
      <Container className="relative z-10 py-8">

        {/* Error state */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center py-20 text-center"
            >
              <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center text-red-500 mb-4">
                <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="font-bold text-gray-800 mb-2">Failed to load dashboard</p>
              <p className="text-gray-500 text-sm mb-6 max-w-sm">{error}</p>
              <button onClick={loadAll} className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold transition-colors">
                Try Again
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {!error && (
          <>
            {/* Low Stock Alert Banner */}
            {!loading && lowStockItems.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-orange-50 border border-orange-200 rounded-2xl px-5 py-4 mb-6 flex items-center gap-4"
              >
                <span className="text-2xl">⚠️</span>
                <div>
                  <p className="font-bold text-orange-800 text-sm">
                    {lowStockItems.length} item{lowStockItems.length > 1 ? "s" : ""} running low on stock
                  </p>
                  <p className="text-orange-600 text-xs mt-0.5">
                    {lowStockItems.map((i) => i.product.name).slice(0, 3).join(", ")}
                    {lowStockItems.length > 3 && ` +${lowStockItems.length - 3} more`}
                  </p>
                </div>
                <button
                  onClick={() => setTab("inventory")}
                  className="ml-auto text-xs font-bold text-orange-600 hover:text-orange-800 underline underline-offset-2 transition-colors whitespace-nowrap"
                >
                  View Inventory →
                </button>
              </motion.div>
            )}

            {/* Tab Bar */}
            <div className="flex gap-2 mb-6 flex-wrap">
              {([
                { key: "overview",  label: "📊 Overview",   },
                { key: "inventory", label: `📦 Inventory${lowStockItems.length > 0 ? ` (${lowStockItems.length} low)` : ""}` },
                { key: "workers",   label: `👥 Workers (${workers.length})` },
                { key: "timeslots", label: `⏰ Time Slots` },
              ] as { key: ActiveTab; label: string }[]).map((t) => (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`px-5 py-2.5 rounded-xl text-sm font-bold border transition-all ${
                    tab === t.key
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-md"
                      : "bg-white text-gray-600 border-gray-200 hover:border-emerald-300 hover:text-emerald-700"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* ── OVERVIEW TAB ── */}
            {tab === "overview" && !loading && stats && (
              <motion.div
                key="overview"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-6"
              >
                {/* Store info card */}
                <div className="md:col-span-2 bg-white/80 backdrop-blur-sm border border-gray-100 rounded-3xl p-6 shadow-[0_4px_20px_rgb(0,0,0,0.03)]">
                  <h2 className="text-lg font-black text-gray-900 mb-4">Store Details</h2>
                  <div className="space-y-3">
                    {[
                      { label: "Store Name", value: store?.name },
                      { label: "Address",    value: store?.address },
                      { label: "Pincode",    value: store?.pincode },
                      { label: "Status",     value: store?.is_active ? "🟢 Active" : "🔴 Inactive" },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center justify-between py-2 border-b border-gray-50">
                        <span className="text-sm text-gray-500 font-medium">{row.label}</span>
                        <span className="text-sm font-bold text-gray-800">{row.value ?? "—"}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick counts */}
                <div className="space-y-4">
                  {[
                    { label: "Active Workers",  value: stats.active_workers,  color: "text-slate-700",   bg: "bg-slate-50  border-slate-100" },
                    { label: "Low Stock Items", value: stats.low_stock_count,  color: "text-orange-700",  bg: "bg-orange-50 border-orange-100" },
                    { label: "Completed Orders",value: stats.picked,          color: "text-blue-700",    bg: "bg-blue-50   border-blue-100" },
                    { label: "Cancelled",       value: stats.cancelled,       color: "text-red-600",     bg: "bg-red-50    border-red-100" },
                  ].map((item) => (
                    <div key={item.label} className={`${item.bg} border rounded-2xl px-5 py-4 flex items-center justify-between`}>
                      <span className="text-sm font-semibold text-gray-600">{item.label}</span>
                      <span className={`text-2xl font-black ${item.color}`}>{item.value}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* ── INVENTORY TAB ── */}
            {tab === "inventory" && (
              <motion.div key="inventory" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="bg-white/80 backdrop-blur-sm border border-gray-100 rounded-3xl shadow-[0_4px_20px_rgb(0,0,0,0.03)] overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-black text-gray-900">Inventory</h2>
                      <span className="text-xs text-gray-400 font-medium">{inventory.length} products</span>
                    </div>
                    <button
                      onClick={() => setShowProductModal(true)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition-colors shadow-sm"
                    >
                      + Add Product
                    </button>
                  </div>
                  {loading ? (
                    <div className="p-6 space-y-3">
                      {[...Array(5)].map((_, i) => <div key={i} className="h-12 bg-gray-100 rounded-xl animate-pulse" />)}
                    </div>
                  ) : inventory.length === 0 ? (
                    <div className="py-16 text-center text-gray-400 font-medium">No inventory items found.</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="text-left text-xs font-bold text-gray-400 uppercase tracking-wide bg-gray-50/50">
                            <th className="px-4 py-3">Product</th>
                            <th className="px-4 py-3">Category</th>
                            <th className="px-4 py-3">Price (₹)</th>
                            <th className="px-4 py-3">Stock</th>
                            <th className="px-4 py-3">Image URL</th>
                            <th className="px-4 py-3">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {inventory.map((item) => (
                            <InventoryRow key={item.id} item={item} onSave={handleInventorySave} onDelete={handleInventoryDelete} />
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* ── WORKERS TAB ── */}
            {tab === "workers" && (
              <motion.div key="workers" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">

                {/* Assign worker card */}
                <div className="bg-white/80 backdrop-blur-sm border border-gray-100 rounded-3xl p-6 shadow-[0_4px_20px_rgb(0,0,0,0.03)]">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h2 className="text-lg font-black text-gray-900">Assign a Worker</h2>
                      <p className="text-sm text-gray-400 mt-0.5">
                        Only unassigned workers with <strong>role = worker</strong> are shown below.
                      </p>
                    </div>
                    <span className="text-xs font-semibold bg-slate-100 text-slate-600 px-2.5 py-1.5 rounded-xl">
                      {availableWorkers.length} available
                    </span>
                  </div>

                  <div className="space-y-3">
                    <WorkerSelect
                      workers={availableWorkers}
                      value={selectedWorkerId}
                      onChange={setSelectedWorkerId}
                    />

                    {/* Preview of selected worker */}
                    <AnimatePresence>
                      {selectedWorkerId && availableWorkers.find((w) => w.id === selectedWorkerId) && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden"
                        >
                          {(() => {
                            const sel = availableWorkers.find((w) => w.id === selectedWorkerId)!;
                            return (
                              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex items-center gap-3">
                                <div className="w-10 h-10 bg-slate-200 rounded-xl flex items-center justify-center font-black text-slate-700">
                                  {sel.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-slate-800">{sel.name}</p>
                                  <p className="text-xs text-slate-500">{sel.email} · ID #{sel.id}</p>
                                </div>
                                <span className="ml-auto text-xs bg-slate-200 text-slate-600 font-bold px-2 py-1 rounded-lg">Worker</span>
                              </div>
                            );
                          })()}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button
                      onClick={handleAssignWorker}
                      disabled={!selectedWorkerId || assigning}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-200 disabled:text-gray-400 text-white rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2"
                    >
                      {assigning && (
                        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                        </svg>
                      )}
                      {assigning ? "Assigning…" : selectedWorkerId ? "Assign to My Store" : "Select a worker first"}
                    </button>
                  </div>
                </div>

                {/* Workers list */}
                <div className="bg-white/80 backdrop-blur-sm border border-gray-100 rounded-3xl shadow-[0_4px_20px_rgb(0,0,0,0.03)] overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-100">
                    <h2 className="text-lg font-black text-gray-900">Assigned Workers</h2>
                  </div>
                  {workers.length === 0 ? (
                    <div className="py-14 text-center">
                      <p className="text-gray-400 font-medium">No workers assigned to this store yet.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-50">
                      <AnimatePresence>
                        {workers.map((w) => (
                          <motion.div
                            key={w.id}
                            layout
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex items-center justify-between px-6 py-4"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center font-bold text-slate-700 text-sm">
                                {(w.worker_name ?? "W").charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-semibold text-gray-800 text-sm">{w.worker_name ?? `Worker #${w.worker_id}`}</p>
                                <p className="text-xs text-gray-400">{w.worker_email ?? ""} · ID: {w.worker_id}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-xs text-gray-400 hidden sm:block">
                                Since {new Date(w.assigned_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                              </span>
                              <button
                                onClick={() => handleRemoveWorker(w.worker_id)}
                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                                title="Remove worker"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* ── TIME SLOTS TAB ── */}
            {tab === "timeslots" && (
              <motion.div key="timeslots" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <ManagerTimeSlots />
              </motion.div>
            )}
          </>
        )}
      </Container>

      {/* Add Product Modal */}
      <ManagerProductModal
        isOpen={showProductModal}
        onClose={() => setShowProductModal(false)}
        onSuccess={(newItem) => {
          setInventory((prev) => [newItem, ...prev]);
          showToast(`Added ${newItem.product.name} to inventory`, "success");
        }}
      />
    </div>
  );
}
