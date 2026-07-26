import { NextRequest, NextResponse } from "next/server";

import { registerUser } from "@/lib/auth-actions";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const confirmPassword = typeof body?.confirmPassword === "string" ? body.confirmPassword : "";
  const usuario = typeof body?.usuario === "string" ? body.usuario : "";
  const telefono = typeof body?.telefono === "string" ? body.telefono : "";

  const result = await registerUser({ email, password, confirmPassword, usuario, telefono });

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }

  await setSessionCookie(result.token);
  return NextResponse.json({ ok: true });
}
