"use server";

import { redirect } from "next/navigation";

import { registerUser } from "@/lib/auth-actions";
import { setSessionCookie } from "@/lib/auth";

export type RegistroState = { error: string } | null;

export async function registerAction(
  _prevState: RegistroState,
  formData: FormData
): Promise<RegistroState> {
  const telefonoPrefix = String(formData.get("telefonoPrefix") ?? "");
  const telefonoNumero = String(formData.get("telefonoNumero") ?? "").replace(/\D/g, "");

  const result = await registerUser({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
    usuario: String(formData.get("usuario") ?? ""),
    telefono: `${telefonoPrefix}${telefonoNumero}`,
  });

  if (!result.ok) {
    return { error: result.error };
  }

  await setSessionCookie(result.token);
  redirect("/cuenta");
}
