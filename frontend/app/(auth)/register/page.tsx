"use client";

import { useState } from "react";
import api from "@/lib/api";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import { Container } from "@/components/Container";

// ─── Role definitions with descriptions ──────────────────────────────────────

const ROLES = [
  {
    value:   "customer",
    label:   "Customer",
    emoji:   "🛍",
    desc:    "Shop from local stores, place orders & collect with QR",
    colors:  {
      idle:    "border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50/50",
      active:  "border-blue-500 bg-blue-50 ring-2 ring-blue-200",
      badge:   "bg-blue-100 text-blue-700",
      dot:     "bg-blue-500",
    },
  },
  {
    value:   "worker",
    label:   "Worker",
    emoji:   "⚡",
    desc:    "Fulfills orders, updates order status & verifies QR pickup",
    colors:  {
      idle:    "border-gray-200 bg-white hover:border-slate-400 hover:bg-slate-50/50",
      active:  "border-slate-700 bg-slate-50 ring-2 ring-slate-200",
      badge:   "bg-slate-100 text-slate-700",
      dot:     "bg-slate-600",
    },
  },
  {
    value:   "manager",
    label:   "Manager",
    emoji:   "🏪",
    desc:    "Manages one store — inventory, staff & order overview",
    colors:  {
      idle:    "border-gray-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/50",
      active:  "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200",
      badge:   "bg-emerald-100 text-emerald-700",
      dot:     "bg-emerald-500",
    },
  },
  {
    value:   "admin",
    label:   "Admin",
    emoji:   "🛡",
    desc:    "Platform control — creates stores & assigns managers",
    colors:  {
      idle:    "border-gray-200 bg-white hover:border-purple-300 hover:bg-purple-50/50",
      active:  "border-purple-500 bg-purple-50 ring-2 ring-purple-200",
      badge:   "bg-purple-100 text-purple-700",
      dot:     "bg-purple-500",
    },
  },
] as const;

type RoleValue = (typeof ROLES)[number]["value"];

// ─── Component ────────────────────────────────────────────────────────────────

export default function Register() {
  const [formData, setFormData] = useState({
    name:     "",
    email:    "",
    password: "",
    role:     "customer" as RoleValue,
  });
  const [error,     setError]     = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      await api.post("/auth/register", formData);
      router.push("/login?registered=true");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to create account");
    } finally {
      setIsLoading(false);
    }
  };

  const selectedRole = ROLES.find((r) => r.value === formData.role)!;

  return (
    <Container className="flex-1 flex justify-center items-center py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-lg bg-white p-8 md:p-10 rounded-3xl shadow-2xl border border-gray-100"
      >
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg mx-auto mb-4">
            SR
          </div>
          <h2 className="text-3xl font-black text-gray-900 tracking-tight">Create Account</h2>
          <p className="text-gray-500 mt-2 font-medium">Get ready to skip the queue</p>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm font-semibold rounded-xl"
          >
            {error}
          </motion.div>
        )}

        <form onSubmit={handleRegister} className="space-y-5">
          {/* Name */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Full Name</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all font-medium"
              placeholder="John Doe"
            />
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Email address</label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all font-medium"
              placeholder="you@example.com"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Password</label>
            <input
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all font-medium"
              placeholder="••••••••"
            />
          </div>

          {/* Role picker */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-3">Account Role</label>
            <div className="grid grid-cols-2 gap-3">
              {ROLES.map((role) => {
                const isActive = formData.role === role.value;
                return (
                  <motion.button
                    key={role.value}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setFormData({ ...formData, role: role.value })}
                    className={`relative text-left p-3.5 rounded-2xl border-2 transition-all duration-200 ${
                      isActive ? role.colors.active : role.colors.idle
                    }`}
                  >
                    {/* Selected indicator */}
                    {isActive && (
                      <motion.div
                        layoutId="role-check"
                        className="absolute top-2.5 right-2.5 w-5 h-5 bg-gray-900 rounded-full flex items-center justify-center"
                      >
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      </motion.div>
                    )}
                    <span className="text-xl mb-2 block">{role.emoji}</span>
                    <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2 py-0.5 rounded-full mb-1.5 ${role.colors.badge}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${role.colors.dot}`} />
                      {role.label}
                    </span>
                    <p className="text-xs text-gray-500 leading-relaxed pr-4">{role.desc}</p>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-4 px-4 mt-2 bg-gray-900 hover:bg-black text-white rounded-xl font-bold shadow-xl transition-all disabled:opacity-70 flex items-center justify-center gap-2"
          >
            {isLoading && (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            )}
            {isLoading ? "Creating account..." : `Create ${selectedRole.label} Account`}
          </button>
        </form>

        <p className="mt-8 text-center text-gray-600 font-medium">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-blue-600 hover:text-blue-700 transition-colors">
            Sign in
          </Link>
        </p>
      </motion.div>
    </Container>
  );
}
