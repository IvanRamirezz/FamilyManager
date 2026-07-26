import "server-only";

import { supabaseAdmin } from "@/lib/supabase-admin";

const FRIEND_CODE_REGEX = /^SW-\d{4}-\d{4}-\d{4}$/;

export type ProfileResult = { ok: true } | { ok: false; error: string };

export async function updateProfile(input: {
  userId: string;
  usuario: string;
  codigoAmigo: string;
}): Promise<ProfileResult> {
  const usuario = input.usuario.trim();
  const codigoAmigo = input.codigoAmigo.trim().toUpperCase();

  if (usuario === "") {
    return { ok: false, error: "Ingresa un nombre de usuario." };
  }
  if (codigoAmigo !== "" && !FRIEND_CODE_REGEX.test(codigoAmigo)) {
    return {
      ok: false,
      error: "El código de amigo debe tener el formato SW-1234-5678-9012.",
    };
  }

  const { error } = await supabaseAdmin
    .from("users")
    .update({ name: usuario, codigo_amigo: codigoAmigo === "" ? null : codigoAmigo })
    .eq("id", input.userId);

  if (error) {
    console.error(error);
    return { ok: false, error: "No se pudo guardar. Intenta de nuevo." };
  }

  return { ok: true };
}
