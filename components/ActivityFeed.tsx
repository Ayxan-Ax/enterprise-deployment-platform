"use client";
import { useEffect, useRef } from "react";
import useSWRInfinite from "swr/infinite";
import { fetcher } from "@/lib/fetcher";

type Log = { id: number; action: string; entity: string; createdAt: string };
type Page = { items: Log[]; nextCursor: number | null };

export function ActivityFeed() {
  const { data, error, setSize, isLoading, isValidating } = useSWRInfinite<Page>(
    (index, prev) => {
      if (prev && !prev.nextCursor) return null;
      return index === 0 ? "/api/activity" : `/api/activity?cursor=${prev!.nextCursor}`;
    },
    fetcher,
    { refreshInterval: 10000 }
  );

  const logs = data?.flatMap((p) => p.items) ?? [];
  const hasMore = !!data?.[data.length - 1]?.nextCursor;
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !isValidating) setSize((s) => s + 1);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, isValidating, setSize]);

  return (
    <section className="my-4">
      <h2 className="font-bold mb-2">Fəaliyyət tarixçəsi</h2>
      {isLoading && <p>Yüklənir...</p>}
      {error && <p className="text-red-500">Tarixçə yüklənmədi</p>}
      <ul className="flex flex-col gap-2 max-h-64 overflow-y-auto">
        {logs.map((l) => (
          <li key={l.id} className="rounded-sm border border-gray-300 p-2 text-sm">
            <b>{l.action}</b> {l.entity} -{" "}
            {new Date(l.createdAt).toLocaleString()}
          </li>
        ))}
        {hasMore && <div ref={sentinel} className="h-4" />}
      </ul>
    </section>
  );
}