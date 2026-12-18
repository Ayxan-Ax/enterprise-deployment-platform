import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "@/lib/session";

export function handleError(err: unknown) {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: "Yanlış məlumat", issues: err.issues },
      { status: 400 }
    );
  }
  if (err instanceof SyntaxError) {
    return NextResponse.json({ error: "JSON səhvdir" }, { status: 400 });
  }
  console.error("[API ERROR]", err);
  return NextResponse.json({ error: "Server xətası" }, { status: 500 });
}

export function withErrorHandling<C = unknown>(
  handler: (req: Request, ctx: C) => Promise<Response>
) {
  return async (req: Request, ctx: C) => {
    try {
      return await handler(req, ctx);
    } catch (err) {
      return handleError(err);
    }
  };
}