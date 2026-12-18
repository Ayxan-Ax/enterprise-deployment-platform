import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations";
import { withErrorHandling } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { signToken } from "@/lib/auth";
import { setSession } from "@/lib/session";

export const POST = withErrorHandling(async (req) => {
  const limited = rateLimit(req, 5);
  if (limited) return limited;

  const { email, password } = loginSchema.parse(await req.json());
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user && (await bcrypt.compare(password, user.passwordHash));

  if (!user || !ok) {
    await audit("LOGIN_FAILED", `Email:${email}`);
    return NextResponse.json({ error: "Email və ya parol yanlışdır" }, { status: 401 });
  }

  await setSession(await signToken(user.id, user.role));
  await audit("LOGIN", `User:${user.id}`, user.id);
  return NextResponse.json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });
});