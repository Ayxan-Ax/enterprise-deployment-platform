"use client";

import { useState } from "react";
import { useAuth } from "@/lib/contexts/AuthContext";


export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Xəta baş verdi");
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center text-black">
<form
  onSubmit={handleSubmit}
  className="w-full max-w-sm flex flex-col gap-3 p-6 rounded-2xl bg-white shadow-lg border border-gray-200"
>
        <h1 className="text-xl font-bold text-center">Daxil ol</h1>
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
          placeholder="Parol"
          className="border border-gray-300 p-2 rounded-sm"
          required
        />
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <button className="bg-green-500 text-white p-2 rounded-sm hover:bg-green-600">
          Giriş et
        </button>
      </form>
    </main>
  );
}