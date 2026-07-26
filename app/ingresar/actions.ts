"use server";

import { redirect } from "next/navigation";

import { loginUser } from "@/lib/auth-actions";
import { setSessionCookie, isSafeRedirectPath } from "@/lib/auth";

export type IngresarState = { error: string } | null;

export async function loginAction(
  _prevState: IngresarState,
  formData: FormData
): Promise<IngresarState> {
  const result = await loginUser({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });

  if (!result.ok) {
    return { error: result.error };
  }

  await setSessionCookie(result.token);

  const redirectTo = formData.get("redirect");
  redirect(isSafeRedirectPath(redirectTo) ? redirectTo : "/cuenta");
}
