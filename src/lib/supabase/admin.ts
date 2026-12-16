import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * Klien service role — hanya boleh dipakai di server (server action / route handler).
 * Jangan pernah mengimpor berkas ini dari komponen client.
 */
export function createAdminClient() {
  if (!env.supabaseUrl || !env.serviceRoleKey) {
    throw new Error(
      "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  return createClient(env.supabaseUrl, env.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
