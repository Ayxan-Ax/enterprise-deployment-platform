"use client";

import { useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { fetcher } from "@/lib/fetcher";
import { AdminOnly } from "@/components/AdminOnly";

type Product = { id: number; name: string; price: number; stock: number };
type Data = { items: Product[]; total: number };
type GroupedProduct = {
  key: string;
  name: string;
  price: number;
  totalStock: number;
  count: number;
  ids: number[];
};

const LOW_STOCK = 5;
const input =
  "border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-emerald-500";

export function ProductList() {
  const [q, setQ] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [formError, setFormError] = useState("");

  const { mutate: globalMutate } = useSWRConfig();
  const { data, error, isLoading, mutate } = useSWR<Data>(
    `/api/products?q=${encodeURIComponent(q)}&limit=50`,
    fetcher
  );

  const groupedProducts: GroupedProduct[] = Object.values(
    (data?.items ?? []).reduce<Record<string, GroupedProduct>>((acc, p) => {
      const key = p.name.trim().toLowerCase();
      if (!acc[key]) {
        acc[key] = { key, name: p.name.trim(), price: p.price, totalStock: 0, count: 0, ids: [] };
      }
      acc[key].totalStock += p.stock;
      acc[key].count += 1;
      acc[key].ids.push(p.id);
      return acc;
    }, {})
  );

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const body = { name, price: Number(price), stock: Number(stock) };
    const temp: Product = { id: -1, ...body };
    const withItem = (d: Data | undefined, p: Product): Data => ({
      items: [p, ...(d?.items ?? [])],
      total: (d?.total ?? 0) + 1,
    });

    try {
      await mutate(
        async (current) => {
          const res = await fetch("/api/products", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          if (!res.ok) throw new Error("Əlavə alınmadı");
          return withItem(current, await res.json());
        },
        {
          optimisticData: (current) => withItem(current, temp),
          rollbackOnError: true,
          revalidate: true,
        }
      );
      globalMutate("/api/reports");
      setName("");
      setPrice("");
      setStock("");
    } catch {
      setFormError("Məhsul əlavə olunmadı, məlumatı yoxlayın");
    }
  }

  return (
    <div className="my-4">
      <AdminOnly>
        <form
          onSubmit={add}
          className="flex flex-wrap items-center gap-2 p-4 border border-gray-200 bg-white rounded-xl shadow-sm my-3"
        >
          <input
            className={`${input} flex-1 min-w-[140px]`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ad (məs: Mouse)"
          />
          <input
            type="number"
            className={`${input} w-28`}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Qiymət"
          />
          <input
            type="number"
            className={`${input} w-28`}
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            placeholder="Stok"
          />
          <button className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium transition-colors hover:bg-emerald-700">
            Əlavə et
          </button>
          {formError && <p className="w-full text-red-600 text-sm">{formError}</p>}
        </form>
      </AdminOnly>

      <div className="flex items-center justify-between gap-3 my-3">
        <input
          className={`${input} flex-1 max-w-xs`}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Məhsul axtar..."
        />
        {data && (
          <p className="text-sm text-gray-600">
            {groupedProducts.length} növ / cəmi {data.total} qeyd
          </p>
        )}
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          <p>Məhsullar yüklənmədi.</p>
          <button
            onClick={() => mutate()}
            className="rounded-lg border border-red-300 px-3 py-1 text-sm hover:bg-red-100"
          >
            Yenidən cəhd et
          </button>
        </div>
      )}

      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading &&
          Array.from({ length: 6 }).map((_, i) => (
            <li key={i} className="animate-pulse overflow-hidden rounded-xl border border-gray-200 bg-white">
              <div className="h-36 bg-gray-200" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-2/3 rounded bg-gray-200" />
                <div className="h-3 w-1/3 rounded bg-gray-200" />
                <div className="h-3 w-1/4 rounded bg-gray-200" />
              </div>
            </li>
          ))}

        {groupedProducts.map((p) => {
          const out = p.totalStock === 0;
          const low = !out && p.totalStock <= LOW_STOCK;

          return (
            <li
              key={p.key}
              className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md"
            >
              <div className="relative flex h-36 items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
                <span className={`text-5xl font-bold ${out ? "text-slate-300" : "text-slate-400"}`}>
                  {p.name.charAt(0).toUpperCase()}
                </span>
                {out && (
                  <span className="absolute right-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-xs font-medium text-white">
                    Stokda yoxdur
                  </span>
                )}
                {low && (
                  <span className="absolute right-2 top-2 rounded-full bg-amber-500 px-2 py-0.5 text-xs font-medium text-white">
                    Az qalıb
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate text-lg font-semibold text-black">{p.name}</h3>
                  {p.count > 1 && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                      x{p.count}
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-700">${p.price}</p>
                <p className={`text-sm ${out ? "font-medium text-red-600" : "text-gray-500"}`}>
                  {out ? "Stok: Bitib" : `Stok: ${p.totalStock}`}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}