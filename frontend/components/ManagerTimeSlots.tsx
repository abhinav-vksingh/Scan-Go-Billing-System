"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import api from "@/lib/api";

interface TimeSlot {
  id: number;
  date: string;
  start_time: string;
  end_time: string;
  capacity: number;
  booked_count: number;
  is_available: boolean;
}

export function ManagerTimeSlots() {
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [capacity, setCapacity] = useState("10");

  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchSlots();
  }, []);

  const fetchSlots = async () => {
    try {
      setLoading(true);
      const res = await api.get("/manager/timeslots");
      setSlots(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to load timeslots");
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const payload = {
        date,
        start_time: startTime,
        end_time: endTime,
        capacity: parseInt(capacity, 10),
      };
      const res = await api.post("/manager/timeslots", payload);
      setSlots((prev) => [res.data, ...prev].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
      setDate("");
      setStartTime("");
      setEndTime("");
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to create slot");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/manager/timeslots/${id}`);
      setSlots((prev) => prev.filter((s) => s.id !== id));
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to delete slot");
    }
  };

  if (loading) {
    return <div className="p-10 text-center animate-pulse text-emerald-600 font-bold">Loading Time Slots...</div>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* ── CREATE FORM ── */}
      <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm h-fit">
        <h3 className="text-lg font-black text-gray-900 mb-4">Create Time Slot</h3>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">Date</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">Start Time</label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1.5">End Time</label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">Max Orders (Capacity)</label>
            <input
              type="number"
              min="1"
              required
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={creating}
            className="w-full py-3 mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-colors disabled:bg-emerald-300"
          >
            {creating ? "Creating..." : "Add Time Slot"}
          </button>
        </form>
      </div>

      {/* ── LIST VIEW ── */}
      <div className="lg:col-span-2 bg-white border border-gray-100 rounded-3xl p-6 shadow-sm">
        <h3 className="text-lg font-black text-gray-900 mb-4">Configured Slots</h3>
        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
        {slots.length === 0 ? (
          <p className="text-gray-400 font-medium text-center py-10">No time slots created yet.</p>
        ) : (
          <div className="grid gap-3">
            <AnimatePresence>
              {slots.map((slot) => {
                const dateObj = new Date(slot.date);
                const isFull = slot.booked_count >= slot.capacity;
                return (
                  <motion.div
                    key={slot.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="flex flex-wrap items-center justify-between p-4 border border-gray-100 rounded-2xl hover:border-emerald-100 hover:bg-emerald-50/30 transition-colors"
                  >
                    <div>
                      <p className="font-bold text-gray-900">
                        {dateObj.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
                      </p>
                      <p className="text-sm font-medium text-emerald-600">
                        {slot.start_time.slice(0, 5)} — {slot.end_time.slice(0, 5)}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 mt-2 sm:mt-0">
                      <div className="text-right">
                        <p className="text-xs font-semibold text-gray-400 uppercase">Booked</p>
                        <p className={`font-black ${isFull ? "text-red-500" : "text-gray-800"}`}>
                          {slot.booked_count} <span className="text-gray-400 font-medium text-sm">/ {slot.capacity}</span>
                        </p>
                      </div>
                      <button
                        onClick={() => handleDelete(slot.id)}
                        disabled={slot.booked_count > 0}
                        title={slot.booked_count > 0 ? "Cannot delete slot with active bookings" : "Remove slot"}
                        className="p-2 aspect-square rounded-xl text-gray-400 hover:text-red-500 hover:bg-red-50 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-400 transition-colors"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
