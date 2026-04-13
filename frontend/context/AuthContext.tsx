"use client";

import React, { createContext, useState, useEffect } from "react";
import api from "@/lib/api";

export type UserRole = "customer" | "worker" | "manager" | "admin";

export interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (token: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Attempt to hydrate user from token on load
    const token = localStorage.getItem("auth_token");
    if (token) {
      api.get("/auth/me")
         .then((res) => {
             setUser(res.data);
         })
         .catch(() => {
             localStorage.removeItem("auth_token");
             setUser(null);
         })
         .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (token: string) => {
    localStorage.setItem("auth_token", token);
    const res = await api.get("/auth/me");
    setUser(res.data);
  };

  const logout = () => {
    localStorage.removeItem("auth_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
