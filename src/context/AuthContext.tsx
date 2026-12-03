"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { fetchMe, login, logout, type AdminUser } from "@/lib/admin-api";

// Admin session from our own server (/api/admin/auth) — no Firebase Auth.

interface AuthState {
  user: AdminUser | null;
  admin: AdminUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null,
  admin: null,
  loading: true,
  signIn: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchMe()
      .then((a) => !cancelled && setAdmin(a))
      .catch(() => !cancelled && setAdmin(null))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const a = await login(email, password);
    setAdmin(a);
  };

  const signOut = async () => {
    await logout();
    setAdmin(null);
    window.location.href = "/admin/login";
  };

  return (
    <AuthContext.Provider value={{ user: admin, admin, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
