"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { Container } from "./Container";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import api from "@/lib/api";

export function Navbar() {
  const { user, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [cartCount,   setCartCount]   = useState(0);

  const isCustomer = !user || user.role === "customer";
  const isWorker   = user?.role === "worker";
  const isManager  = user?.role === "manager";
  const isAdmin    = user?.role === "admin";

  // Fetch cart item count for customers
  useEffect(() => {
    if (!isCustomer || !user) { setCartCount(0); return; }
    let cancelled = false;
    const fetchCount = async () => {
      try {
        const res = await api.get("/cart");
        if (!cancelled) {
          const total = (res.data?.items ?? []).reduce(
            (sum: number, item: { quantity: number }) => sum + item.quantity, 0
          );
          setCartCount(total);
        }
      } catch {
        if (!cancelled) setCartCount(0);
      }
    };
    fetchCount();
    // Refresh every 30s while on page
    const interval = setInterval(fetchCount, 30000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [user, isCustomer]);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-100/50 backdrop-blur-xl bg-white/70 shadow-[0_4px_30px_rgba(0,0,0,0.03)]">
      <Container>
        <div className="flex h-20 items-center justify-between gap-4">

          {/* Logo */}
          <div className="flex items-center gap-6 shrink-0">
            <Link
              href={isWorker ? "/worker" : isManager ? "/manager" : isAdmin ? "/admin" : "/"}
              className="flex items-center space-x-2 group"
            >
              <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-blue-500/30 group-hover:scale-105 transition-transform duration-300">
                SR
              </div>
              <span className="font-black text-xl md:text-2xl tracking-tight text-gray-900 group-hover:text-blue-600 transition-colors hidden sm:block">
                Smart Retail
              </span>
            </Link>
          </div>

          {/* Center — role-specific content */}
          {isCustomer && (
            <div className="flex-1 max-w-xl hidden md:block px-4">
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Search for stores, categories, or items..."
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50/50 border border-gray-200/60 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500/50 focus:bg-white transition-all shadow-sm group-hover:bg-white"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          )}
          {isWorker && (
            <div className="flex-1 hidden md:flex items-center px-4">
              <span className="text-sm font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg">
                ⚡ Worker Portal
              </span>
            </div>
          )}
          {isManager && (
            <div className="flex-1 hidden md:flex items-center px-4">
              <span className="text-sm font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100">
                🏪 Store Manager
              </span>
            </div>
          )}
          {isAdmin && (
            <div className="flex-1 hidden md:flex items-center px-4">
              <span className="text-sm font-semibold text-purple-600 bg-purple-50 px-3 py-1.5 rounded-lg border border-purple-100">
                🛡 Admin Panel
              </span>
            </div>
          )}

          {/* Right nav */}
          <div className="flex items-center gap-3 md:gap-4 shrink-0">
            {user ? (
              <>
                {/* User badge */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="hidden sm:flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-50/80 to-indigo-50/80 rounded-2xl border border-blue-100/50"
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                    isWorker  ? "bg-slate-200 text-slate-700"    :
                    isManager ? "bg-emerald-100 text-emerald-700" :
                    isAdmin   ? "bg-purple-100 text-purple-700"  :
                                "bg-blue-100 text-blue-700"
                  }`}>
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm font-semibold text-gray-800">
                    {user.name} <span className="opacity-60 font-normal ml-1 capitalize">({user.role})</span>
                  </span>
                </motion.div>

                {/* Customer-specific actions */}
                {isCustomer && (
                  <>
                    {/* My Orders */}
                    <Link
                      href="/orders"
                      className="hidden md:flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                      aria-label="My Orders"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                      Orders
                    </Link>

                    {/* Cart with live badge */}
                    <Link
                      href="/cart"
                      className="relative p-2.5 text-gray-600 hover:text-blue-600 bg-white hover:bg-blue-50 border border-gray-200 hover:border-blue-100 rounded-xl transition-all shadow-sm hover:shadow-md"
                      aria-label="View cart"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <AnimatePresence>
                        {cartCount > 0 && (
                          <motion.span
                            key="badge"
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-blue-600 text-white text-[10px] font-black rounded-full flex items-center justify-center px-1 shadow-sm"
                          >
                            {cartCount > 99 ? "99+" : cartCount}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </Link>
                  </>
                )}

                {/* Worker / Manager / Admin CTAs */}
                {isWorker && (
                  <Link
                    href="/worker"
                    className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-white bg-slate-100 hover:bg-slate-800 border border-slate-200 hover:border-slate-800 rounded-xl transition-all shadow-sm"
                  >
                    ⚡ Dashboard
                  </Link>
                )}
                {isManager && (
                  <Link
                    href="/manager"
                    className="px-4 py-2 text-sm font-semibold text-emerald-700 hover:text-white bg-emerald-50 hover:bg-emerald-600 border border-emerald-200 hover:border-emerald-600 rounded-xl transition-all shadow-sm"
                  >
                    🏪 My Store
                  </Link>
                )}
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="px-4 py-2 text-sm font-semibold text-purple-700 hover:text-white bg-purple-50 hover:bg-purple-700 border border-purple-200 hover:border-purple-700 rounded-xl transition-all shadow-sm"
                  >
                    🛡 Admin
                  </Link>
                )}

                <button
                  onClick={logout}
                  className="px-4 py-2 text-sm font-semibold text-gray-600 hover:text-red-600 bg-white hover:bg-red-50 border border-gray-200 hover:border-red-100 rounded-xl transition-all shadow-sm hover:shadow-md"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-5 py-2 text-sm font-semibold text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="px-5 py-2 text-sm font-semibold text-white bg-gray-900 hover:bg-gray-800 rounded-xl shadow-[0_4px_14px_0_rgba(0,0,0,0.1)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.15)] transition-all transform hover:-translate-y-0.5"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>

        </div>
      </Container>
    </header>
  );
}
