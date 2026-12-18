"use client";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";

type Stats = { products: number; orders: number; revenue: number; lowStock: number };

export function StatsCards() {
  const { data, error, isLoading } = useSWR<Stats>("/api/reports", fetcher, {
    refreshInterval: 10000,
  });

  if (error) return <p className="mx-4 text-red-500">Statistika yüklənmədi</p>;

  const cards = [
    { label: "Məhsullar", value: data?.products },
    { label: "Sifarişlər", value: data?.orders },
    { label: "Gəlir", value: data ? `$${data.revenue}` : undefined },
    { label: "Az qalan stok", value: data?.lowStock },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 mx-4 my-2 md:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="rounded-sm border border-gray-300 p-3">
          <p className="text-sm text-gray-500">{c.label}</p>
          <p className="text-xl font-bold">{isLoading ? "..." : c.value}</p>
        </div>
      ))}
    </div>
  );
}