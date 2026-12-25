"use client";

import Link from "next/link";
import { useAuth } from "@/lib/contexts/AuthContext";
import { Logo } from "./logo";

export function UserBar() {
  const { user, loading, logout } = useAuth();

  if (loading) {
    return <span className="text-sm text-gray-400">Yüklənir...</span>;
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className="border border-gray-300 px-3 py-1.5 rounded-sm text-sm hover:bg-gray-100"
      >
        Daxil ol
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Logo/>
      <div className="text-right text-sm">
        <p className="font-medium text-black">{user.name}</p>
        <p className="text-xs text-gray-500">{user.role}</p>
      </div>
      <button
        onClick={logout}
        className="border border-gray-300 px-3 py-1.5 rounded-sm text-sm hover:bg-gray-100"
      >
        Çıxış
      </button>
    </div>
  );
}