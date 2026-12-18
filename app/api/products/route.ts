import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { productSchema } from "@/lib/validations";
import { withErrorHandling } from "@/lib/api";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { requireAdmin } from "@/lib/session";

export const GET = withErrorHandling(async (req) => {
  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const limit = Math.min(50, Number(searchParams.get("limit") ?? 10));
  const where = { name: { contains: searchParams.get("q") ?? "" } };

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { id: "desc" },
    }),
    prisma.product.count({ where }),
  ]);
  return NextResponse.json({ items, total, page, limit });
});

export const POST = withErrorHandling(async (req) => {
  const admin = await requireAdmin();
  const limited = rateLimit(req);
  if (limited) return limited;

  const data = productSchema.parse(await req.json());
  const product = await prisma.product.create({ data });
  await audit("CREATE", `Product:${product.id}`);
  return NextResponse.json(product, { status: 201 });
});