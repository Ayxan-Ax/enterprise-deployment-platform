import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const cursor = Number(searchParams.get("cursor")) || undefined;
  const limit = 5;

  const rows = await prisma.auditLog.findMany({
    take: limit + 1,
    ...(cursor && { cursor: { id: cursor } }),
    orderBy: { id: "desc" },
  });

  return NextResponse.json({
    items: rows.slice(0, limit),
    nextCursor: rows.length > limit ? rows[limit].id : null,
  });
}