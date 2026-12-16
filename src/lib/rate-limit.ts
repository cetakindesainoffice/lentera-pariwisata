import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

const WINDOW_MINUTES = 10;
const MAX_ATTEMPTS = 10;

export async function hashIp(ip: string): Promise<string> {
  const data = new TextEncoder().encode(`${ip}:${env.bookingSessionSecret}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function getClientIp(): Promise<string> {
  const headerStore = await headers();
  const forwarded = headerStore.get("cf-connecting-ip") ?? headerStore.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return headerStore.get("x-real-ip") ?? "0.0.0.0";
}

/**
 * Rate limit berbasis tabel `lookup_attempts`.
 * Mengembalikan `true` bila percobaan masih diizinkan.
 */
export async function checkLookupRateLimit(): Promise<{ allowed: boolean; remaining: number }> {
  try {
    const ip = await getClientIp();
    const ipHash = await hashIp(ip);

    const supabase = createAdminClient();
    const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString();

    const { count } = await supabase
      .from("lookup_attempts")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash)
      .gte("created_at", since);

    const used = count ?? 0;
    if (used >= MAX_ATTEMPTS) {
      return { allowed: false, remaining: 0 };
    }

    await supabase.from("lookup_attempts").insert({ ip_hash: ipHash });
    return { allowed: true, remaining: MAX_ATTEMPTS - used - 1 };
  } catch {
    // Bila Supabase belum dikonfigurasi, jangan blokir pengguna.
    return { allowed: true, remaining: MAX_ATTEMPTS };
  }
}

export const RATE_LIMIT = { windowMinutes: WINDOW_MINUTES, maxAttempts: MAX_ATTEMPTS };

const UPLOAD_WINDOW_MINUTES = 60;
const MAX_UPLOADS = 5;

/** Rate limit unggah bukti: 5 unggahan per jam per booking. */
export async function checkUploadRateLimit(
  bookingId: string,
): Promise<{ allowed: boolean; remaining: number }> {
  try {
    const key = await hashIp(`upload:${bookingId}`);

    const supabase = createAdminClient();
    const since = new Date(Date.now() - UPLOAD_WINDOW_MINUTES * 60_000).toISOString();

    const { count } = await supabase
      .from("lookup_attempts")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", key)
      .gte("created_at", since);

    const used = count ?? 0;
    if (used >= MAX_UPLOADS) {
      return { allowed: false, remaining: 0 };
    }

    await supabase.from("lookup_attempts").insert({ ip_hash: key });
    return { allowed: true, remaining: MAX_UPLOADS - used - 1 };
  } catch {
    return { allowed: true, remaining: MAX_UPLOADS };
  }
}

export const UPLOAD_RATE_LIMIT = { windowMinutes: UPLOAD_WINDOW_MINUTES, maxUploads: MAX_UPLOADS };
