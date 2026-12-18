import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { withErrorHandling } from "@/lib/api";
import { audit } from "@/lib/audit";

const eventSchema = z.object({
  orderId: z.number().int(),
  status: z.enum(["paid", "failed"]),
});

export const POST = withErrorHandling(async (req) => {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) throw new Error("WEBHOOK_SECRET təyin edilməyib");

  const raw = await req.text();
  const signature = req.headers.get("x-signature") ?? "";
  const expected = crypto.createHmac("sha256", secret).update(raw).digest("hex");

  const valid =
    signature.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  if (!valid) {
    return NextResponse.json({ error: "İmza yanlışdır" }, { status: 401 });
  }

  const event = eventSchema.parse(JSON.parse(raw));
  const order = await prisma.order.findUnique({ where: { id: event.orderId } });
  if (!order) {
    return NextResponse.json({ error: "Sifariş tapılmadı" }, { status: 404 });
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { status: event.status },
  });
  await audit("WEBHOOK_PAYMENT", `Order:${order.id}:${event.status}`);
  return NextResponse.json({ received: true });
});