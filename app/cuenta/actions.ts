"use server";

import { revalidatePath } from "next/cache";

import { getSession } from "@/lib/auth";
import { updateProfile } from "@/lib/profile-actions";

export type CuentaState = { error: string } | { success: true } | null;

export async function updateProfileAction(
  _prevState: CuentaState,
  formData: FormData
): Promise<CuentaState> {
  const session = await getSession();
  if (!session) {
    return { error: "Tu sesión expiró. Inicia sesión de nuevo." };
  }

  const result = await updateProfile({
    userId: session.id,
    usuario: String(formData.get("usuario") ?? ""),
    codigoAmigo: String(formData.get("codigoAmigo") ?? ""),
  });

  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/cuenta");
  return { success: true };
}
