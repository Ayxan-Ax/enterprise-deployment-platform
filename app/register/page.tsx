"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/contexts/AuthContext";

export default function RegisterPage() {
  const { login } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    if (!res.ok) {
      const err = await res.json();
      setError(err.error ?? "Qeydiyyat alınmadı");
      return;
    }
    await login(email, password);
  }

  return (
    <main className="min-h-screen flex items-center justify-center text-black">
     <form onSubmit={handleSubmit} className="w-full max-w-sm flex flex-col gap-3 p-6 rounded-2xl bg-white shadow-lg border border-gray-200">
        <h1 className="text-xl font-bold text-center">Qeydiyyat</h1>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ad"
          className="border border-gray-300 p-2 rounded-sm"
          required
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className="border border-gray-300 p-2 rounded-sm"
          required
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Parol (min 8 simvol)"
          className="border border-gray-300 p-2 rounded-sm"
          required
        />
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <button className="bg-green-500 text-white p-2 rounded-sm hover:bg-green-600">
          Hesab yarat
        </button>
        <Link href="/login" className="text-sm text-center text-gray-600 hover:underline">
          Artıq hesabın var? Daxil ol
        </Link>
      </form>
    </main>
  );
}