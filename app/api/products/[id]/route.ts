import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { productSchema } from "@/lib/validations";
import { withErrorHandling } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

async function findProduct(params: Ctx["params"]) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return null;
  return prisma.product.findUnique({ where: { id } });
}

const notFound = () =>
  NextResponse.json({ error: "Tapılmadı" }, { status: 404 });

export const GET = withErrorHandling(async (_req, { params }: Ctx) => {
  const product = await findProduct(params);
  if (!product) return notFound();
  return NextResponse.json(product);
});

export const PUT = withErrorHandling(async (req, { params }: Ctx) => {
  const admin = await requireAdmin();
  const product = await findProduct(params);
  if (!product) return notFound();

  const data = productSchema.parse(await req.json());
  const updated = await prisma.product.update({
    where: { id: product.id },
    data,
  });
  await audit("UPDATE", `Product:${product.id}`);
  return NextResponse.json(updated);
});

export const DELETE = withErrorHandling(async (_req, { params }: Ctx) => {
  const admin = await requireAdmin();
  const product = await findProduct(params);
  if (!product) return notFound();
  await prisma.product.delete({ where: { id: product.id } });
  await audit("DELETE", `Product:${product.id}`);
  return new NextResponse(null, { status: 204 });
});