"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import api from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";

interface Product {
  id: number;
  name: string;
  description?: string;
  image_url?: string | null;
}

interface InventoryItem {
  id: number;
  price: number;
  stock_quantity: number;
  product: Product;
}

interface ProductCardProps {
  item: InventoryItem;
  storeId: number;
  itemVariants: any;
}

export function ProductCard({ item, storeId, itemVariants }: ProductCardProps) {
  const { user } = useAuth();
  const router = useRouter();
  
  const [isAdding, setIsAdding] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleAddToCart = async () => {
    if (!user) {
      router.push("/login");
      return;
    }

    try {
      setIsAdding(true);
      setErrorMsg("");
      
      await api.post("/cart/add-item", {
        inventory_id: item.id,
        store_id: storeId,
        quantity: 1
      });

      setIsAdded(true);
      
      // Auto reset after 2 seconds
      setTimeout(() => {
        setIsAdded(false);
      }, 2000);
      
    } catch (err: any) {
      console.error("Failed to add item to cart", err);
      // If error is 401 Unauthenticated, hook might not have caught it
      if (err.response?.status === 401) {
        router.push("/login");
      } else {
        setErrorMsg(err.response?.data?.detail || "Failed to add to cart");
        setTimeout(() => setErrorMsg(""), 3000);
      }
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <motion.div
      variants={itemVariants}
      whileHover={{ y: -5, scale: 1.02 }}
      className="bg-white/80 backdrop-blur-sm border border-gray-100/80 rounded-3xl p-5 shadow-[0_4px_20px_rgb(0,0,0,0.03)] hover:shadow-[0_10px_30px_rgb(0,0,0,0.08)] transition-all duration-300 flex flex-col group overflow-hidden relative"
    >
      {/* Decorative background shape */}
      {!item.product.image_url && (
         <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-50 to-indigo-50/20 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 group-hover:scale-150 transition-transform duration-500 pointer-events-none" />
      )}

      {item.product.image_url && (
        <div className="relative w-full h-40 -mx-5 -mt-5 mb-4 mb-5 flex-shrink-0 bg-gray-50 border-b border-gray-100/80">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img 
            src={item.product.image_url} 
            alt={item.product.name}
            className="w-full h-full object-contain p-2 mix-blend-multiply group-hover:scale-105 transition-transform duration-500" 
          />
        </div>
      )}
      
      <div className="w-full flex-1 mb-5 relative z-10 pt-1">
        <h3 className="text-lg font-bold text-gray-900 mb-1 group-hover:text-blue-600 transition-colors line-clamp-2">
          {item.product.name}
        </h3>
        {item.product.description && (
          <p className="text-sm text-gray-500 line-clamp-2 leading-relaxed">
            {item.product.description}
          </p>
        )}
      </div>

      <div className="relative z-10 mt-auto">
        <div className="flex items-center justify-between mb-4">
          <span className="text-2xl font-black text-gray-900">
            ₹{item.price.toFixed(2)}
          </span>
          <span className={`text-xs font-bold px-2.5 py-1 rounded-md ${
            item.stock_quantity > 10 
              ? "bg-green-50 text-green-700" 
              : item.stock_quantity > 0 
                ? "bg-orange-50 text-orange-700"
                : "bg-red-50 text-red-700"
          }`}>
            {item.stock_quantity > 0 ? `${item.stock_quantity} in stock` : "Out of stock"}
          </span>
        </div>

        <div className="relative">
          {errorMsg && (
            <div className="mb-3 text-xs font-semibold text-red-600 bg-red-50 border border-red-100 px-3 py-2 rounded-lg text-center">
              {errorMsg}
            </div>
          )}

          <button 
            onClick={handleAddToCart}
            disabled={item.stock_quantity === 0 || isAdding || isAdded}
            className={`w-full py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all duration-200 shadow-sm hover:shadow-md ${
              isAdded
                ? "bg-green-500 text-white"
                : item.stock_quantity === 0
                  ? "bg-gray-100 text-gray-400 cursor-not-allowed shadow-none"
                  : "bg-blue-600 hover:bg-blue-700 text-white active:scale-[0.98]"
            }`}
          >
            {isAdded ? (
              <>
                <svg className="w-5 h-5 animate-[bounce_0.5s_ease-in-out]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
                Added!
              </>
            ) : isAdding ? (
              <>
                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Adding...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                {item.stock_quantity > 0 ? "Add to Cart" : "Out of Stock"}
              </>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
