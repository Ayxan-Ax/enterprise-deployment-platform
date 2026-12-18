import path from "node:path";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const g = globalThis as unknown as { prisma?: PrismaClient };
const local = `file:${path.join(process.cwd(), "dev.db").replace(/\\/g, "/")}`;

export const prisma =
  g.prisma ??
  new PrismaClient({
    adapter: new PrismaLibSql({
      url: process.env.TURSO_DATABASE_URL ?? local,
      authToken: process.env.TURSO_AUTH_TOKEN,
    }),
  });

if (process.env.NODE_ENV !== "production") g.prisma = prisma;