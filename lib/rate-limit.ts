import { NextResponse } from "next/server";

const hits = new Map<string, { count: number; reset: number }>();

export function rateLimit(req: Request, limit = 20, windowMs = 60_000) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const key = `${new URL(req.url).pathname}:${ip}`;
  const now = Date.now();
  const entry = hits.get(key);

  if (!entry || entry.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    return null;
  }
  entry.count++;
  if (entry.count <= limit) return null;

  const retryAfter = Math.ceil((entry.reset - now) / 1000);
  return NextResponse.json(
    { error: "Çox sorğu göndərdiniz, bir az gözləyin" },
    { status: 429, headers: { "Retry-After": String(retryAfter) } }
  );
}