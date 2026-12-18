"use client";

import { useActionState, useEffect } from "react";
import useSWR, { useSWRConfig } from "swr";
import { createOrderAction, type ActionState } from "@/app/actions/orders";
import { fetcher } from "@/lib/fetcher";

type Product = { id: number; name: string; price: number; stock: number };

const initialState: ActionState = {};

export function OrderForm() {
  const [state, formAction, isPending] = useActionState(createOrderAction, initialState);
  const { data } = useSWR<{ items: Product[] }>("/api/products?limit=50", fetcher);
  const { mutate } = useSWRConfig();

  useEffect(() => {
    if (state.success) {
      mutate((key) => typeof key === "string" && key.startsWith("/api/products"));
      mutate("/api/reports");
      mutate((key) => typeof key === "string" && key.startsWith("/api/activity"));
    }
  }, [state.success, mutate]);

  return (
    <section className="my-4 p-4 border border-gray-300 rounded-sm">
      <h2 className="font-bold mb-2">Yeni Sifariş</h2>
<form action={formAction} className="flex flex-col gap-3">
  <select
    name="productId"
    required
    className="w-full border border-gray-300 rounded-sm p-2"
  >
    <option value="">Məhsul seçin...</option>
    {data?.items.map((p) => (
      <option key={p.id} value={p.id} disabled={p.stock === 0}>
        {p.name} — ${p.price} (stok: {p.stock})
      </option>
    ))}
  </select>

  <div className="flex gap-2">
    <input
      type="number"
      name="quantity"
      min={1}
      max={20}
      defaultValue={1}
      required
      className="border border-gray-300 rounded-sm p-2 w-24"
    />

    <button
      type="submit"
      disabled={isPending}
      className="flex-1 bg-blue-500 text-white px-4 py-2 rounded-sm hover:bg-blue-600 disabled:opacity-50"
    >
      {isPending ? "Göndərilir..." : "Sifariş et"}
    </button>
  </div>
</form>
      {state.error && <p className="text-red-500 text-sm mt-2">{state.error}</p>}
      {state.success && <p className="text-green-600 text-sm mt-2">{state.success}</p>}
    </section>
  );
}