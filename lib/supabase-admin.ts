import { createClient } from "@supabase/supabase-js";

// Server-only client using the Supabase service role key — bypasses RLS
// entirely. Only ever import this from server code (API routes); never from
// a "use client" component. The key must stay named without the
// NEXT_PUBLIC_ prefix so Next.js never bundles it into the browser.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);
