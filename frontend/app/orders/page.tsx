"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { Container } from "@/components/Container";
import { useAuth } from "@/hooks/useAuth";

// ─── Types ────────────────────────────────────────────────────────────────────

interface OrderItem {
  id: number;
  product_name?: string;
  quantity: number;
  unit_price: number;
}

interface Order {
  id: number;
  store_id: number;
  store_name?: string;
  status: string;
  total_price: number;
  created_at: string;
  items?: OrderItem[];
}

// ─── Status badge ──────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string; dot: string }> = {
  pending:   { label: "Pending",   bg: "bg-amber-50",   text: "text-amber-700",  dot: "bg-amber-400"  },
  preparing: { label: "Preparing", bg: "bg-blue-50",    text: "text-blue-700",   dot: "bg-blue-400"   },
  ready:     { label: "Ready",     bg: "bg-emerald-50", text: "text-emerald-700",dot: "bg-emerald-400" },
  picked:    { label: "Picked Up", bg: "bg-gray-100",   text: "text-gray-600",   dot: "bg-gray-400"   },
  cancelled: { label: "Cancelled", bg: "bg-red-50",     text: "text-red-600",    dot: "bg-red-400"    },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, bg: "bg-gray-50", text: "text-gray-600", dot: "bg-gray-400" };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${cfg.bg} ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function OrderSkeleton() {
  return (
    <div className="bg-white/80 border border-gray-100 rounded-3xl p-5 animate-pulse">
      <div className="flex items-center justify-between mb-3">
        <div className="h-4 bg-gray-200 rounded-lg w-24" />
        <div className="h-6 bg-gray-100 rounded-full w-20" />
      </div>
      <div className="h-5 bg-gray-200 rounded-lg w-40 mb-2" />
      <div className="h-3 bg-gray-100 rounded-lg w-32" />
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function OrderHistoryPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [orders,  setOrders]  = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  // Auth guard — only customers can see order history
  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    if (!authLoading && user && user.role !== "customer") router.push("/");
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user || user.role !== "customer") return;
    (async () => {
      try {
        const res = await api.get("/orders/");
        setOrders(res.data);
      } catch (err: any) {
        setError(err.response?.data?.detail || "Failed to load orders");
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  if (authLoading || !user) return null;

  return (
    <div className="flex-1 min-h-screen bg-[#F7F9FC]">
      {/* Hero header */}
      <div className="bg-white border-b border-gray-100">
        <Container className="py-8">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400 font-medium mb-1">Your account</p>
              <h1 className="text-2xl md:text-3xl font-black text-gray-900">My Orders</h1>
              <p className="text-gray-500 text-sm mt-1">
                {orders.length > 0 ? `${orders.length} order${orders.length > 1 ? "s" : ""} placed` : "No orders yet"}
              </p>
            </div>
            <Link
              href="/"
              className="px-4 py-2.5 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-sm font-bold shadow-md transition-all"
            >
              + Shop More
            </Link>
          </div>
        </Container>
      </div>

      <Container className="py-8">
        {/* Error */}
        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center py-20 text-center"
          >
            <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center text-red-500 mb-4">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="font-bold text-gray-800 mb-2">Couldn&apos;t load orders</p>
            <p className="text-gray-500 text-sm">{error}</p>
          </motion.div>
        )}

        {/* Loading */}
        {loading && !error && (
          <div className="space-y-3 max-w-2xl mx-auto">
            {[...Array(4)].map((_, i) => <OrderSkeleton key={i} />)}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && orders.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center py-24 text-center"
          >
            <div className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center text-4xl mb-6">
              📦
            </div>
            <h2 className="text-xl font-black text-gray-800 mb-2">No orders yet</h2>
            <p className="text-gray-500 text-sm mb-8 max-w-xs">
              You haven&apos;t placed any orders. Start shopping from a nearby store!
            </p>
            <Link
              href="/"
              className="px-8 py-3.5 bg-gray-900 hover:bg-gray-800 text-white rounded-2xl font-bold shadow-md transition-all"
            >
              Browse Stores
            </Link>
          </motion.div>
        )}

        {/* Orders list */}
        {!loading && !error && orders.length > 0 && (
          <div className="max-w-2xl mx-auto space-y-3">
            <AnimatePresence>
              {orders.map((order, idx) => (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                >
                  <Link href={`/orders/${order.id}`} className="block group">
                    <div className="bg-white/80 backdrop-blur-sm border border-gray-100 rounded-3xl p-5 shadow-[0_2px_12px_rgb(0,0,0,0.03)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] hover:border-blue-100 transition-all duration-300">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-mono text-gray-400 bg-gray-50 px-2.5 py-1 rounded-lg">
                          #{order.id}
                        </span>
                        <StatusBadge status={order.status} />
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-bold text-gray-900 text-base group-hover:text-blue-600 transition-colors">
                            {order.store_name ?? `Store #${order.store_id}`}
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {new Date(order.created_at).toLocaleDateString("en-IN", {
                              day: "numeric", month: "short", year: "numeric",
                              hour: "2-digit", minute: "2-digit",
                            })}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-black text-gray-900">
                            ₹{order.total_price.toFixed(0)}
                          </p>
                          <div className="flex items-center justify-end gap-1 mt-1 text-blue-500 text-xs font-semibold">
                            View details
                            <svg className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </Container>
    </div>
  );
}
