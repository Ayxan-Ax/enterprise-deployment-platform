"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, AuthError } from "@/lib/session";
import { audit } from "@/lib/audit";

const orderInputSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(20),
});

export type ActionState = {
  error?: string;
  success?: string;
};

export async function createOrderAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const user = await requireAuth();

    const parsed = orderInputSchema.safeParse({
      productId: formData.get("productId"),
      quantity: formData.get("quantity"),
    });

    if (!parsed.success) {
      return { error: "Məhsul və ya say düzgün deyil (1-20 arası olmalıdır)" };
    }

    const { productId, quantity } = parsed.data;

    const order = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) throw new Error("Məhsul tapılmadı");
      if (product.stock < quantity) {
        throw new Error(`Kifayət qədər stok yoxdur (qalan: ${product.stock})`);
      }

      await tx.product.update({
        where: { id: productId },
        data: { stock: { decrement: quantity } },
      });

      return tx.order.create({
        data: {
          userId: user.id,
          total: product.price * quantity,
          items: {
            create: {
              productId,
              quantity,
              unitPrice: product.price,
            },
          },
        },
      });
    });

    await audit("CREATE_ORDER", `Order:${order.id}`, user.id);
    revalidatePath("/dashboard");
    return { success: `Sifariş #${order.id} yaradıldı (Cəmi: $${order.total})` };
  } catch (err) {
    if (err instanceof AuthError) return { error: err.message };
    return { error: err instanceof Error ? err.message : "Sifariş alınmadı" };
  }
}