"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import api from "@/lib/api";
import { Container } from "@/components/Container";
import { ProductCard } from "@/components/ProductCard";

// Types
interface Store {
  id: number;
  name: string;
  address: string;
  pincode: string;
  image_url?: string | null;
}

interface Product {
  id: number;
  name: string;
  description?: string;
  barcode?: string;
}

interface InventoryItem {
  id: number;
  price: number;
  stock_quantity: number;
  product: Product;
}

export default function StoreDetailPage() {
  const params = useParams();
  const router = useRouter();
  const storeId = params.id as string;

  const [store, setStore] = useState<Store | null>(null);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!storeId) return;

    const fetchStoreDetails = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch store details and inventory concurrently
        const [storeRes, inventoryRes] = await Promise.all([
          api.get(`/stores/${storeId}`),
          api.get(`/inventory/store/${storeId}`)
        ]);

        setStore(storeRes.data);
        setInventory(inventoryRes.data);
      } catch (err: any) {
        console.error("Failed to load store details", err);
        setError("Unable to load store details. It might not exist or the server is down.");
      } finally {
        setLoading(false);
      }
    };

    fetchStoreDetails();
  }, [storeId]);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 200, damping: 20 } }
  };

  return (
    <div className="flex-1 w-full flex flex-col relative overflow-hidden bg-[#FAFAFC] min-h-screen">
      {/* Background Gradients */}
      <div className="absolute top-0 left-0 w-full h-[400px] bg-gradient-to-b from-blue-50/80 to-transparent pointer-events-none" />
      
      <Container className="relative z-10 py-10">
        <button 
          onClick={() => router.push("/")}
          className="mb-8 flex items-center gap-2 text-gray-600 hover:text-blue-600 font-medium transition-colors group px-4 py-2 bg-white/50 hover:bg-white/80 rounded-xl backdrop-blur-sm border border-gray-100 shadow-sm inline-flex"
        >
          <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to Stores
        </button>

        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-red-50 border border-red-100 rounded-2xl p-6 flex flex-col items-center justify-center text-center shadow-sm max-w-xl mx-auto mt-20"
            >
              <div className="bg-red-100 text-red-600 p-3 rounded-full mb-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-red-800 mb-2">Error Loading Store</h3>
              <p className="text-red-700 mb-6">{error}</p>
              <button 
                onClick={() => window.location.reload()}
                className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-sm transition-colors font-semibold"
              >
                Try Again
              </button>
            </motion.div>
          )}

          {loading && !error && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-12"
            >
              {/* Store Header Skeleton */}
              <div className="bg-white/50 backdrop-blur-xl border border-gray-100 rounded-[2rem] p-8 md:p-12 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                  <div className="w-64 h-10 bg-gray-200 animate-pulse rounded-xl mb-4" />
                  <div className="w-96 h-5 bg-gray-200 animate-pulse rounded-lg" />
                </div>
                <div className="w-32 h-12 bg-gray-200 animate-pulse rounded-xl" />
              </div>

              {/* Products Skeleton Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="bg-white/80 p-5 rounded-3xl border border-gray-100 h-[280px] flex flex-col justify-end shadow-sm">
                    <div className="w-3/4 h-5 bg-gray-200 animate-pulse rounded-lg mb-3" />
                    <div className="w-1/2 h-4 bg-gray-200 animate-pulse rounded-md mb-6" />
                    <div className="flex justify-between items-center mt-auto">
                      <div className="w-16 h-6 bg-gray-200 animate-pulse rounded-lg" />
                      <div className="w-24 h-10 bg-gray-200 animate-pulse rounded-xl" />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {!loading && !error && store && (
            <motion.div
              key="content"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-12"
            >
              {/* Store Hero Header */}
              <div className="bg-white/80 backdrop-blur-xl border border-white/50 rounded-[2rem] p-8 md:p-12 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden">
                {store.image_url ? (
                  <div 
                    className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-20" 
                    style={{ backgroundImage: `url(${store.image_url})` }} 
                  />
                ) : (
                  <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50/50 rounded-full blur-[60px] -translate-y-1/2 translate-x-1/3" />
                )}
                <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                  <div className="flex items-center gap-6">
                    {store.image_url && (
                      <div className="hidden sm:block w-24 h-24 rounded-2xl overflow-hidden shadow-lg border-2 border-white flex-shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={store.image_url} alt={store.name} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div>
                      <h1 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tight mb-3">
                        {store.name}
                      </h1>
                      <p className="text-lg text-gray-500 font-medium flex items-center gap-2">
                        <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {store.address}, {store.pincode}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 bg-green-50 text-green-700 px-4 py-2 rounded-xl font-bold border border-green-100 flex-shrink-0">
                    <span className="relative flex h-2.5 w-2.5 mr-1">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                    </span>
                    Store Online
                  </div>
                </div>
              </div>

              {/* Products Section */}
              <div>
                <div className="mb-8 flex items-end justify-between border-b border-gray-200/60 pb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Available Products</h2>
                    <p className="text-gray-500 mt-1">Shop and pick up immediately</p>
                  </div>
                  <div className="hidden sm:block text-sm font-semibold text-gray-500 px-3 py-1 bg-gray-100 rounded-lg">
                    {inventory.length} items
                  </div>
                </div>

                {inventory.length > 0 ? (
                  <motion.div 
                    variants={containerVariants}
                    initial="hidden"
                    animate="show"
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                  >
                    {inventory.map((item) => (
                      <ProductCard 
                        key={item.id} 
                        item={item} 
                        storeId={parseInt(storeId)} 
                        itemVariants={itemVariants} 
                      />
                    ))}
                  </motion.div>
                ) : (
                  <div className="bg-white/50 border border-gray-100 border-dashed rounded-[2rem] p-12 text-center flex flex-col items-center">
                    <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mb-4">
                      <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">No Products Available</h3>
                    <p className="text-gray-500 max-w-md">There are currently no items matching the inventory for this store. Please check back later.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Container>
    </div>
  );
}
