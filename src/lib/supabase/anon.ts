import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/** Klien anon tanpa cookie — untuk membaca katalog publik (aman di-cache). */
export function createAnonClient() {
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
