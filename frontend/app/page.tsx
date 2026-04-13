"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Container } from "@/components/Container";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { StoreGrid } from "@/components/StoreGrid";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { StoreData } from "@/components/StoreCard";

export default function Home() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [stores, setStores] = useState<StoreData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Redirect non-customers to their dashboard
  useEffect(() => {
    if (!authLoading && user) {
      if (user.role === "worker") router.replace("/worker");
      else if (user.role === "manager") router.replace("/manager");
      else if (user.role === "admin") router.replace("/admin");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    const fetchStores = async () => {
      try {
        setLoading(true);
        // Using existing axios instance
        const response = await api.get("/stores");
        setStores(response.data);
        setError(null);
      } catch (err: any) {
        console.error("Failed to fetch stores:", err);
        setError("Unable to load nearby stores right now. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchStores();
  }, []);

  return (
    <div className="flex-1 w-full flex flex-col relative overflow-hidden bg-[#FAFAFC]">
      {/* Decorative background gradients */}
      <div className="absolute top-0 left-0 w-full h-[500px] bg-gradient-to-b from-blue-50/80 to-transparent pointer-events-none" />
      <div className="absolute -top-[300px] -right-[200px] w-[600px] h-[600px] bg-indigo-100/40 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute top-[100px] -left-[200px] w-[500px] h-[500px] bg-blue-100/40 rounded-full blur-[100px] pointer-events-none" />

      <Container className="relative z-10 py-12 md:py-20 lg:py-24">
        {/* Hero Section */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} // smooth ease out
          className="max-w-4xl space-y-6 mb-16 md:mb-24"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 font-semibold text-sm mb-2 shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
            </span>
            Now available in your area
          </div>
          
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-gray-900 leading-[1.1]">
            Skip the queue. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-500">Pick up smarter.</span>
          </h1>
          
          <p className="text-lg md:text-2xl text-gray-600 leading-relaxed max-w-2xl font-medium">
            Find nearby queue-free stores. Order ahead and pick up your items instantly.
          </p>
        </motion.div>

        {/* Store Discovery Section */}
        <div className="space-y-8">
          <div className="flex items-end justify-between border-b border-gray-200/60 pb-6 mb-8">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">Nearby Stores</h2>
              <p className="text-gray-500 mt-1">Discover places ready for instant pickup</p>
            </div>
            
            <div className="hidden sm:flex gap-2">
              <button className="px-4 py-2 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 bg-white hover:bg-gray-50 shadow-sm transition-colors">
                Filters
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="bg-red-50 border border-red-100 rounded-2xl p-5 flex items-start gap-4 mb-8 shadow-sm"
              >
                <div className="bg-red-100 text-red-600 p-2 rounded-xl mt-0.5">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-red-800 font-bold">Connection Error</h3>
                  <p className="text-red-700 text-sm mt-1">{error}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="min-h-[400px]">
            {loading ? (
              <LoadingSkeleton />
            ) : !error ? (
              <StoreGrid stores={stores} />
            ) : null}
          </div>
        </div>
      </Container>
    </div>
  );
}
