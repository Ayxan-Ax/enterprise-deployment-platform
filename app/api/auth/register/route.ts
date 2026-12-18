import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validations";
import { withErrorHandling } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";

export const POST = withErrorHandling(async (req) => {
  const limited = rateLimit(req, 5);
  if (limited) return limited;

  const { email, name, password } = registerSchema.parse(await req.json());

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    return NextResponse.json(
      { error: "Bu email artıq qeydiyyatdan keçib" },
      { status: 409 }
    );
  }

  const user = await prisma.user.create({
    data: { email, name, passwordHash: await bcrypt.hash(password, 10) },
    select: { id: true, email: true, name: true, role: true },
  });
  await audit("REGISTER", `User:${user.id}`, user.id);
  return NextResponse.json(user, { status: 201 });
});