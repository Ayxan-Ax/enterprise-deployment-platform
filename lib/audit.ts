import { prisma } from "@/lib/prisma";

export async function audit(action: string, entity: string, userId?: number) {
  await prisma.auditLog.create({ data: { action, entity, userId } });
}