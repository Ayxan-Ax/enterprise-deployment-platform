import { NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/api";
import { audit } from "@/lib/audit";
import { clearSession, getCurrentUser } from "@/lib/session";

export const POST = withErrorHandling(async () => {
  const user = await getCurrentUser();
  await clearSession();
  if (user) await audit("LOGOUT", `User:${user.id}`, user.id);
  return NextResponse.json({ ok: true });
});