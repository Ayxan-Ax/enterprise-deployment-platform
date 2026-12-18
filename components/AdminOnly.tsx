"use client";

import { useAuth } from "@/lib/contexts/AuthContext";

export function AdminOnly({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading || user?.role !== "admin") return null;

  return <>{children}</>;
}