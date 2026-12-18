import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withErrorHandling } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

export const GET = withErrorHandling(async () => {
  await requireAdmin();

  const [products, orders, revenue, lowStock] = await Promise.all([
    prisma.product.count(),
    prisma.order.count(),
    prisma.order.aggregate({ _sum: { total: true }, where: { status: "paid" } }),
    prisma.product.count({ where: { stock: { lt: 5 } } }),
  ]);

  return NextResponse.json({
    products,
    orders,
    revenue: revenue._sum.total ?? 0,
    lowStock,
  });
});