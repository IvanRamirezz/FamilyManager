"use server";

import { getSession } from "@/lib/auth";

export async function getSessionUserId(): Promise<string | null> {
  const session = await getSession();
  return session?.id ?? null;
}
