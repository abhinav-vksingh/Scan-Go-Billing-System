"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { Container } from "@/components/Container";
import { useAuth } from "@/hooks/useAuth";

// ─── Types ────────────────────────────────────────────────────────────────────

interface StoreInfo {
  id: number;
  name: string;
  address: string;
  pincode: string;
  is_active: boolean;
  manager_id: number | null;
}

interface ManagerUser {
  id: number;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
}

// ─── Toast ────────────────────────────────────────────────────────────────────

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
            exit={{ opacity: 0, y: -8 }}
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

// ─── Manager Select Component ─────────────────────────────────────────────────

function ManagerSelect({
  managers,
  value,
  onChange,
}: {
  managers: ManagerUser[];
  value: number | null;
  onChange: (id: number | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen]   = useState(false);

  const selected = managers.find((m) => m.id === value) ?? null;

  const filtered = useMemo(() => {
    if (!query.trim()) return managers;
    const q = query.toLowerCase();
    return managers.filter(
      (m) => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)
    );
  }, [managers, query]);

  const handleSelect = (m: ManagerUser | null) => {
    onChange(m ? m.id : null);
    setQuery("");
    setOpen(false);
  };

  if (managers.length === 0) {
    return (
      <div className="w-full p-4 border-2 border-dashed border-orange-200 rounded-2xl bg-orange-50 text-center">
        <p className="text-sm font-semibold text-orange-700">No managers found</p>
        <p className="text-xs text-orange-500 mt-1">
          Register a user with <strong>role = manager</strong> first, then assign them here.
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Trigger button */}
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border-2 text-left transition-all ${
          open
            ? "border-purple-400 ring-2 ring-purple-200 bg-white"
            : "border-gray-200 bg-white hover:border-purple-300"
        }`}
      >
        {selected ? (
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 bg-emerald-100 rounded-xl flex items-center justify-center font-bold text-emerald-700 text-sm flex-shrink-0">
              {selected.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-800 truncate">{selected.name}</p>
              <p className="text-xs text-gray-400 truncate">{selected.email}</p>
            </div>
          </div>
        ) : (
          <span className="text-sm text-gray-400 font-medium">Select a manager…</span>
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
            {/* Search */}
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
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-400/30 focus:border-purple-400"
                />
              </div>
            </div>

            {/* Options */}
            <div className="max-h-52 overflow-y-auto">
              {/* Clear option */}
              {selected && (
                <button
                  type="button"
                  onClick={() => handleSelect(null)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-red-50 transition-colors border-b border-gray-50"
                >
                  <div className="w-8 h-8 bg-red-100 rounded-xl flex items-center justify-center text-red-500">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </div>
                  <span className="text-sm font-semibold text-red-600">Clear / Unassign manager</span>
                </button>
              )}

              {filtered.length === 0 ? (
                <div className="px-4 py-6 text-center text-sm text-gray-400">
                  No managers match "{query}"
                </div>
              ) : (
                filtered.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelect(m)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-purple-50 ${
                      value === m.id ? "bg-purple-50/70" : ""
                    }`}
                  >
                    <div className="w-8 h-8 bg-emerald-100 rounded-xl flex items-center justify-center font-bold text-emerald-700 text-sm flex-shrink-0">
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-gray-800 truncate">{m.name}</p>
                        {value === m.id && (
                          <svg className="w-4 h-4 text-purple-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 truncate">{m.email}</p>
                    </div>
                    <span className="text-xs text-gray-300 font-mono flex-shrink-0">#{m.id}</span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Backdrop to close dropdown */}
      {open && (
        <div className="fixed inset-0 z-20" onClick={() => { setOpen(false); setQuery(""); }} />
      )}
    </div>
  );
}

// ─── Assign Manager Modal ─────────────────────────────────────────────────────

function AssignManagerModal({
  store,
  managers,
  onClose,
  onAssigned,
  onToast,
}: {
  store: StoreInfo;
  managers: ManagerUser[];
  onClose: () => void;
  onAssigned: (storeId: number, managerId: number | null) => void;
  onToast: (msg: string, type: "success" | "error") => void;
}) {
  const [selectedId, setSelectedId] = useState<number | null>(store.manager_id);
  const [saving, setSaving] = useState(false);

  const selectedManager = managers.find((m) => m.id === selectedId) ?? null;

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/stores/${store.id}`, { manager_id: selectedId });
      onAssigned(store.id, selectedId);
      const label = selectedManager ? `${selectedManager.name} (#${selectedManager.id})` : "none";
      onToast(`Manager set to ${label} for "${store.name}"`, "success");
      onClose();
    } catch (err: any) {
      onToast(err.response?.data?.detail || "Failed to assign manager", "error");
    } finally {
      setSaving(false);
    }
  };

  const unchanged = selectedId === store.manager_id;

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ scale: 0.92, y: 24 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 24 }}
        transition={{ type: "spring", stiffness: 300, damping: 28 }}
        className="bg-white rounded-3xl shadow-[0_24px_80px_rgba(0,0,0,0.15)] p-8 w-full max-w-md"
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600 mb-4">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <h3 className="text-xl font-black text-gray-900">Assign Manager</h3>
            <p className="text-sm text-gray-500 mt-1">
              Store: <strong className="text-gray-700">{store.name}</strong> · #{store.id}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Searchable manager select */}
        <div className="mb-6">
          <label className="block text-sm font-bold text-gray-700 mb-3">
            Select Manager
            <span className="ml-2 text-xs font-normal text-gray-400">({managers.length} available)</span>
          </label>
          <ManagerSelect
            managers={managers}
            value={selectedId}
            onChange={setSelectedId}
          />
        </div>

        {/* Preview of selected */}
        <AnimatePresence>
          {selectedManager && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-6"
            >
              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-200 rounded-xl flex items-center justify-center font-black text-emerald-800">
                  {selectedManager.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-bold text-emerald-800">{selectedManager.name}</p>
                  <p className="text-xs text-emerald-600">{selectedManager.email} · ID #{selectedManager.id}</p>
                </div>
                <span className="ml-auto text-xs bg-emerald-100 text-emerald-700 font-bold px-2 py-1 rounded-lg">Manager</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 border border-gray-200 text-gray-600 rounded-xl font-semibold text-sm hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || unchanged}
            className="flex-1 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-200 disabled:text-gray-400 text-white rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2"
          >
            {saving && (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            )}
            {saving ? "Saving…" : unchanged ? "No Changes" : "Save Assignment"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Create Store Modal ────────────────────────────────────────────────────────

function CreateStoreModal({
  onClose,
  onCreated,
  onToast,
}: {
  onClose: () => void;
  onCreated: (store: StoreInfo) => void;
  onToast: (msg: string, type: "success" | "error") => void;
}) {
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: "", address: "", pincode: "", latitude: "0.0", longitude: "0.0", image_url: "",
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: formData.name,
        address: formData.address,
        pincode: formData.pincode,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude),
        image_url: formData.image_url || null,
        is_active: true,
      };
      const res = await api.post("/stores/", payload);
      onCreated(res.data);
      onToast(`Store "${res.data.name}" created successfully!`, "success");
      onClose();
    } catch (err: any) {
      onToast(err.response?.data?.detail || "Failed to create store", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
        className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-black text-gray-900 flex items-center gap-2">
            <span className="text-2xl">🏪</span> Create New Store
          </h3>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Store Name</label>
            <input required type="text" value={formData.name} onChange={(e)=>setFormData({...formData, name: e.target.value})} className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-400/50" placeholder="e.g. Bennett University Block D" />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Address</label>
            <input required type="text" value={formData.address} onChange={(e)=>setFormData({...formData, address: e.target.value})} className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-400/50" placeholder="e.g. Times Of India Group, Greater Noida" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Pincode</label>
              <input required type="text" value={formData.pincode} onChange={(e)=>setFormData({...formData, pincode: e.target.value})} className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-400/50" placeholder="201310" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Image URL <span className="text-gray-400 font-normal">(optional)</span></label>
              <input type="url" value={formData.image_url} onChange={(e)=>setFormData({...formData, image_url: e.target.value})} className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-400/50" placeholder="https://..." />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Latitude</label>
              <input required type="number" step="any" value={formData.latitude} onChange={(e)=>setFormData({...formData, latitude: e.target.value})} className="w-full p-3 border border-gray-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-purple-400/50" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Longitude</label>
              <input required type="number" step="any" value={formData.longitude} onChange={(e)=>setFormData({...formData, longitude: e.target.value})} className="w-full p-3 border border-gray-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-purple-400/50" />
            </div>
          </div>
          <div className="pt-4 flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 py-3 border border-gray-200 text-gray-600 rounded-xl font-semibold text-sm hover:bg-gray-50 transition-colors">Cancel</button>
            <button type="submit" disabled={saving} className="flex-1 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 disabled:text-gray-500 text-white rounded-xl font-bold text-sm transition-colors flex justify-center items-center gap-2">
              {saving && <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>}
              {saving ? "Creating..." : "Create Store"}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [stores,   setStores]   = useState<StoreInfo[]>([]);
  const [managers, setManagers] = useState<ManagerUser[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);
  const [toasts,   setToasts]   = useState<Toast[]>([]);
  const [assigningStore, setAssigningStore] = useState<StoreInfo | null>(null);
  const [isCreatingStore, setIsCreatingStore] = useState(false);

  const showToast = useCallback((message: string, type: "success" | "error") => {
    const id = ++_toastId;
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 3500);
  }, []);

  // Auth guard
  useEffect(() => {
    if (!authLoading && (!user || user.role !== "admin")) {
      router.push("/");
    }
  }, [user, authLoading, router]);

  const loadData = useCallback(async () => {
    if (!user || user.role !== "admin") return;
    try {
      setLoading(true);
      setError(null);
      const [storesRes, managersRes] = await Promise.all([
        api.get("/stores"),
        api.get("/auth/users?role=manager"),
      ]);
      setStores(storesRes.data);
      setManagers(managersRes.data);
    } catch (err: any) {
      setError("Failed to load admin data. Make sure you are logged in as admin.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  if (authLoading || !user) return null;
  if (user.role !== "admin") return null;

  const handleManagerAssigned = (storeId: number, managerId: number | null) => {
    setStores((prev) =>
      prev.map((s) => s.id === storeId ? { ...s, manager_id: managerId } : s)
    );
  };

  return (
    <div className="flex-1 w-full min-h-screen bg-[#F7F8FC] relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-purple-900/90 to-transparent pointer-events-none" />

      <ToastStack toasts={toasts} />

      <AnimatePresence>
        {assigningStore && (
          <AssignManagerModal
            store={assigningStore}
            managers={managers}
            onClose={() => setAssigningStore(null)}
            onAssigned={handleManagerAssigned}
            onToast={showToast}
          />
        )}
        {isCreatingStore && (
          <CreateStoreModal
            onClose={() => setIsCreatingStore(false)}
            onCreated={(newStore) => setStores(p => [newStore, ...p])}
            onToast={showToast}
          />
        )}
      </AnimatePresence>

      {/* ── Dark Purple Header ── */}
      <div className="relative z-10 bg-gradient-to-r from-purple-900 to-purple-800 border-b border-purple-700">
        <Container className="py-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="text-purple-400 text-sm font-medium mb-0.5">Admin Panel</p>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                Platform Control
              </h1>
              <p className="text-purple-400/70 text-sm mt-0.5">
                Welcome, {user.name} · Super Admin
              </p>
            </div>
            <button
              onClick={loadData}
              className="flex items-center gap-2 px-4 py-2.5 bg-purple-800 hover:bg-purple-700 border border-purple-700 text-purple-300 hover:text-white rounded-xl text-sm font-semibold transition-all"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
          </div>

          {/* Stats */}
          {!loading && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
              {[
                { label: "Total Stores",    value: stores.length,                              icon: "🏪", bg: "from-purple-700 to-purple-600" },
                { label: "Active Stores",   value: stores.filter((s) => s.is_active).length,   icon: "✅", bg: "from-green-700 to-green-600" },
                { label: "Unmanaged",       value: stores.filter((s) => !s.manager_id).length, icon: "⚠️", bg: "from-orange-700 to-orange-600" },
                { label: "Managers",        value: managers.length,                            icon: "👤", bg: "from-emerald-700 to-emerald-600" },
              ].map((s) => (
                <motion.div key={s.label} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                  className={`bg-gradient-to-br ${s.bg} rounded-2xl p-4 text-white`}
                >
                  <div className="text-2xl mb-1">{s.icon}</div>
                  <div className="text-3xl font-black">{s.value}</div>
                  <div className="text-xs font-semibold opacity-80 mt-0.5">{s.label}</div>
                </motion.div>
              ))}
            </div>
          )}
          {loading && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-24 bg-purple-800/50 rounded-2xl animate-pulse" />
              ))}
            </div>
          )}
        </Container>
      </div>

      {/* ── Main Content ── */}
      <Container className="relative z-10 py-8">

        {error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex flex-col items-center py-20 text-center"
          >
            <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center text-red-500 mb-4">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="font-bold text-gray-800 mb-2">Failed to load admin data</p>
            <p className="text-gray-500 text-sm mb-6">{error}</p>
            <button onClick={loadData} className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-semibold transition-colors">
              Try Again
            </button>
          </motion.div>
        )}

        {!error && !loading && (
          <>
            {/* Managers available notice */}
            {managers.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                className="bg-orange-50 border border-orange-200 rounded-2xl px-5 py-4 mb-6 flex items-center gap-4"
              >
                <span className="text-2xl">⚠️</span>
                <div>
                  <p className="font-bold text-orange-800 text-sm">No managers registered yet</p>
                  <p className="text-orange-600 text-xs mt-0.5">
                    Register a user with <strong>role = manager</strong> from the signup page, then return here to assign them.
                  </p>
                </div>
                <a
                  href="/register"
                  target="_blank"
                  className="ml-auto text-xs font-bold text-orange-600 hover:text-orange-800 underline underline-offset-2 whitespace-nowrap"
                >
                  Create Manager →
                </a>
              </motion.div>
            )}

            {/* Stores list */}
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-black text-gray-900">
                Stores <span className="text-gray-400 font-normal text-base ml-1">({stores.length})</span>
              </h2>
              <button
                onClick={() => setIsCreatingStore(true)}
                className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white text-sm font-bold rounded-xl shadow-sm transition-transform hover:scale-[1.02] active:scale-95 flex items-center gap-1.5"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
                </svg>
                Create Store
              </button>
            </div>

            {stores.length === 0 ? (
              <div className="text-center py-16 text-gray-400 font-medium bg-white/70 rounded-3xl border border-gray-100 flex flex-col items-center">
                <p className="text-4xl mb-4">🏪</p>
                <p className="font-bold text-gray-600 mb-2">No stores yet</p>
                <p className="text-sm mb-6 max-w-sm mx-auto">Create your first store location so customers can start browsing.</p>
                <button
                  onClick={() => setIsCreatingStore(true)}
                  className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold shadow-md transition-colors inline-flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Create Your First Store
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence>
                  {stores.map((store) => {
                    const mgr = managers.find((m) => m.id === store.manager_id);
                    return (
                      <motion.div
                        key={store.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white/80 backdrop-blur-sm border border-gray-100 rounded-2xl px-6 py-4 shadow-[0_2px_12px_rgb(0,0,0,0.03)] flex items-center justify-between gap-4 flex-wrap"
                      >
                        {/* Store info */}
                        <div className="flex items-center gap-4 min-w-0">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-white text-sm flex-shrink-0 ${
                            store.is_active
                              ? "bg-gradient-to-br from-purple-500 to-purple-700"
                              : "bg-gray-300"
                          }`}>
                            #{store.id}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-bold text-gray-900 text-sm">{store.name}</p>
                              {!store.is_active && (
                                <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-semibold">Inactive</span>
                              )}
                            </div>
                            <p className="text-xs text-gray-400 mt-0.5 truncate">{store.address} · {store.pincode}</p>
                          </div>
                        </div>

                        {/* Manager badge + action */}
                        <div className="flex items-center gap-3 flex-shrink-0">
                          {mgr ? (
                            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-xl">
                              <div className="w-5 h-5 bg-emerald-200 rounded-md flex items-center justify-center font-bold text-emerald-800 text-xs">
                                {mgr.name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="text-xs font-bold text-emerald-800 leading-none">{mgr.name}</p>
                                <p className="text-[10px] text-emerald-500 leading-none mt-0.5">Manager #{mgr.id}</p>
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs bg-orange-100 text-orange-600 font-semibold px-3 py-1.5 rounded-xl">
                              No Manager
                            </span>
                          )}
                          <button
                            onClick={() => setAssigningStore(store)}
                            className="px-3 py-1.5 text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl transition-colors"
                          >
                            {store.manager_id ? "Change" : "Assign"} Manager
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>


              </div>
            )}
          </>
        )}

        {/* Loading skeleton */}
        {loading && !error && (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-20 bg-white rounded-2xl border border-gray-100 animate-pulse" />
            ))}
          </div>
        )}
      </Container>
    </div>
  );
}
