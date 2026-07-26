"use server";

import { redirect } from "next/navigation";

import { registerUser } from "@/lib/auth-actions";
import { setSessionCookie } from "@/lib/auth";

export type RegistroState = { error: string } | null;

export async function registerAction(
  _prevState: RegistroState,
  formData: FormData
): Promise<RegistroState> {
  const result = await registerUser({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
    usuario: String(formData.get("usuario") ?? ""),
  });

  if (!result.ok) {
    return { error: result.error };
  }

  await setSessionCookie(result.token);
  redirect("/cuenta");
}
