"use client";

import { motion } from "framer-motion";

export function LoadingSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: i * 0.1 }}
          className="h-full bg-white/50 backdrop-blur-sm border border-gray-100/50 p-5 rounded-3xl flex flex-col"
        >
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 bg-gray-200 animate-pulse rounded-2xl" />
            <div className="w-16 h-6 bg-gray-200 animate-pulse rounded-full" />
          </div>
          
          <div className="w-3/4 h-6 bg-gray-200 animate-pulse rounded-lg mb-3" />
          <div className="w-full h-4 bg-gray-200 animate-pulse rounded-md mb-2" />
          <div className="w-2/3 h-4 bg-gray-200 animate-pulse rounded-md mb-8" />

          <div className="flex items-center justify-between pt-4 mt-auto border-t border-gray-100">
            <div className="w-24 h-5 bg-gray-200 animate-pulse rounded-md" />
            <div className="w-16 h-6 bg-gray-200 animate-pulse rounded-lg" />
          </div>
        </motion.div>
      ))}
    </div>
  );
}
