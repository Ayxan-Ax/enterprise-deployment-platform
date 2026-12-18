import { NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";

export const GET = withErrorHandling(async () => {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Giriş tələb olunur" }, { status: 401 });
  return NextResponse.json(user);
});