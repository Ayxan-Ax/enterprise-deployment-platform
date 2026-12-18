import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL! }),
});

async function main() {
  await prisma.user.upsert({
    where: { email: "admin@shop.com" },
    update: {},
    create: {
      email: "admin@shop.com",
      name: "Admin",
      role: "admin",
      passwordHash: await bcrypt.hash("admin1234", 10),
    },
  });
  await prisma.product.createMany({
    data: [
      { name: "Noutbuk", price: 1200, stock: 10 },
      { name: "Qulaqlıq", price: 80, stock: 50 },
      { name: "Klaviatura", price: 45, stock: 30 },
    ],
  });
}

main().finally(() => prisma.$disconnect());