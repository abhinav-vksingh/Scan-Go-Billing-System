"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";

export interface StoreData {
  id: number;
  name: string;
  address: string;
  pincode: string;
  image_url?: string | null;
  // Mock fields for UI
  distance?: string;
  readyTime?: string;
  rating?: number;
}

interface StoreCardProps {
  store: StoreData;
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 300, damping: 24 }
  }
};

// Gradient palettes for stores without images
const GRADIENTS = [
  "from-blue-500 to-indigo-600",
  "from-violet-500 to-purple-600",
  "from-rose-500 to-pink-600",
  "from-emerald-500 to-teal-600",
  "from-orange-500 to-amber-600",
  "from-cyan-500 to-blue-600",
];

export function StoreCard({ store }: StoreCardProps) {
  const [imgError, setImgError] = useState(false);

  const distance  = store.distance  || (Math.random() * 3 + 0.5).toFixed(1) + " km";
  const readyTime = store.readyTime || Math.floor(Math.random() * 15 + 5) + " mins";
  const rating    = store.rating    || (Math.random() * 1 + 4).toFixed(1);
  const gradient  = GRADIENTS[store.id % GRADIENTS.length];

  return (
    <motion.div
      variants={itemVariants}
      whileHover={{ y: -8, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      <Link href={`/stores/${store.id}`} className="block h-full">
        <div className="h-full bg-white/80 backdrop-blur-xl border border-gray-100 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgb(0,0,0,0.08)] transition-all duration-300 flex flex-col group overflow-hidden">

          {/* Store image / gradient banner */}
          <div className="relative h-32 w-full overflow-hidden rounded-t-3xl flex-shrink-0">
            {store.image_url && !imgError ? (
              <Image
                src={store.image_url}
                alt={store.name}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-105"
                sizes="(max-width: 768px) 100vw, 400px"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
                <svg className="w-10 h-10 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
              </div>
            )}
            {/* Rating badge overlay */}
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1 bg-white/90 backdrop-blur-sm text-amber-600 px-2 py-0.5 rounded-full text-xs font-bold shadow-sm">
              <svg className="w-3 h-3 fill-amber-500" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              {rating}
            </div>
          </div>

          {/* Card body */}
          <div className="p-5 flex flex-col flex-1">
            <h3 className="text-lg font-bold text-gray-900 mb-1 group-hover:text-blue-600 transition-colors line-clamp-1">
              {store.name}
            </h3>
            <p className="text-gray-500 text-sm mb-4 flex-1 line-clamp-2 leading-relaxed">
              {store.address}, {store.pincode}
            </p>

            <div className="flex items-center justify-between pt-4 border-t border-gray-100/80">
              <div className="flex items-center gap-1.5 text-gray-600 text-sm font-medium">
                <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Ready in {readyTime}
              </div>
              <div className="flex items-center gap-1 text-gray-500 text-sm font-medium bg-gray-50 px-2.5 py-1 rounded-lg">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                {distance}
              </div>
            </div>
          </div>

        </div>
      </Link>
    </motion.div>
  );
}
