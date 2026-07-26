import "server-only";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { hashPassword, verifyPassword, createSessionToken } from "@/lib/auth";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GENERIC_LOGIN_ERROR = "Email o contraseña incorrectos.";

export type AuthResult =
  | { ok: true; userId: string; token: string }
  | { ok: false; error: string };

type UserRow = { id: string; email: string; password_hash: string };

export async function registerUser(input: {
  email: string;
  password: string;
  confirmPassword: string;
  usuario: string;
  telefono: string;
}): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  const usuario = input.usuario.trim();
  const telefono = input.telefono.trim();

  if (!EMAIL_REGEX.test(email)) {
    return { ok: false, error: "Ingresa un correo válido." };
  }
  if (usuario === "") {
    return { ok: false, error: "Ingresa un nombre de usuario." };
  }
  if (telefono === "") {
    return { ok: false, error: "Ingresa tu número de WhatsApp." };
  }
  if (input.password.length < 8) {
    return { ok: false, error: "La contraseña debe tener al menos 8 caracteres." };
  }
  if (input.password !== input.confirmPassword) {
    return { ok: false, error: "Las contraseñas no coinciden." };
  }

  const { data: existing, error: lookupError } = await supabaseAdmin
    .from("users")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (lookupError) {
    console.error(lookupError);
    return { ok: false, error: "No se pudo crear la cuenta. Intenta de nuevo." };
  }
  if (existing) {
    return { ok: false, error: "Ese correo ya está registrado." };
  }

  const passwordHash = await hashPassword(input.password);

  const { data: created, error: insertError } = await supabaseAdmin
    .from("users")
    .insert({ email, password_hash: passwordHash, name: usuario, telefono })
    .select("id")
    .single();

  if (insertError || !created) {
    console.error(insertError);
    return { ok: false, error: "No se pudo crear la cuenta. Intenta de nuevo." };
  }

  const token = await createSessionToken(created.id as string);
  return { ok: true, userId: created.id as string, token };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();

  const { data, error } = await supabaseAdmin
    .from("users")
    .select("id, email, password_hash")
    .eq("email", email)
    .maybeSingle();

  if (error) {
    console.error(error);
    return { ok: false, error: GENERIC_LOGIN_ERROR };
  }
  if (!data) {
    return { ok: false, error: GENERIC_LOGIN_ERROR };
  }

  const user = data as UserRow;
  const valid = await verifyPassword(input.password, user.password_hash);
  if (!valid) {
    return { ok: false, error: GENERIC_LOGIN_ERROR };
  }

  const token = await createSessionToken(user.id);
  return { ok: true, userId: user.id, token };
}
