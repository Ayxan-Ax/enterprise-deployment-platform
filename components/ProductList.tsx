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
        acc[key] = {
          key,
          name: p.name.trim(),
          price: p.price,
          totalStock: 0,
          count: 0,
          ids: [],
        };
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
        className="flex flex-wrap items-center gap-2 p-4 border border-gray-300 rounded-sm my-3"
      >
        <input
          className="border border-gray-300 rounded-sm p-2 flex-1 min-w-[140px]"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ad (məs: Mouse)"
        />
        <input
          type="number"
          className="border border-gray-300 rounded-sm p-2 w-28"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="Qiymət"
        />
        <input
          type="number"
          className="border border-gray-300 rounded-sm p-2 w-28"
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          placeholder="Stok"
        />
        <button className="bg-green-500 text-white px-4 py-2 rounded-sm transition-colors hover:bg-green-600">
          Əlavə et
        </button>
        {formError && <p className="w-full text-red-500 text-sm">{formError}</p>}
      </form>
      </AdminOnly>

      <div className="flex items-center justify-between gap-3 my-3">
        <input
          className="border border-gray-300 rounded-sm p-2 flex-1 max-w-xs"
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

      {isLoading && <p className="text-gray-500">Yüklənir...</p>}
      {error && <p className="text-red-500">Xəta baş verdi</p>}

<ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
  {groupedProducts.map((p) => {
    const outOfStock = p.totalStock === 0;

    return (
      <li
        key={p.key}
        className={`border rounded-sm overflow-hidden flex flex-col transition-opacity ${
          outOfStock
            ? "border-gray-300 opacity-60 grayscale"
            : "border-green-600"
        }`}
      >
        {/* Yuxarı hissə: alt-alta şəffaflaşan ad */}
        <div
          className={`relative p-3 flex flex-col items-center justify-center leading-tight select-none ${
            outOfStock ? "bg-gray-400" : "bg-green-500"
          }`}
        >
          {outOfStock && (
            <span className="absolute top-2 right-2 bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded-sm">
              Stokda yoxdur
            </span>
          )}
          {Array.from({ length: 6 }).map((_, i) => (
            <span
              key={i}
              className="text-white font-bold text-xl tracking-wide"
              style={{ opacity: Math.max(0.15, 1 - i * 0.16) }}
            >
              {p.name}
            </span>
          ))}
        </div>

        {/* Alt hissə: başlıq, qiymət və stok */}
        <div className="p-3 bg-white flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-xl text-black">{p.name}</h3>
            {p.count > 1 && (
              <span className="text-xs font-medium bg-green-100 text-green-800 px-2 py-0.5 rounded-sm">
                x{p.count}
              </span>
            )}
          </div>
          <p className="text-sm text-gray-700">Qiymət: ${p.price}</p>
          <p
            className={`text-sm font-medium ${
              outOfStock ? "text-red-600" : "text-gray-700"
            }`}
          >
            {outOfStock ? "Stok: Bitib" : `Stok: ${p.totalStock}`}
          </p>
        </div>
      </li>
    );
  })}
</ul>
    </div>
  );
}