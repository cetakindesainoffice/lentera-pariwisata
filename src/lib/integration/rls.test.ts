import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

/**
 * Integration test RLS (PRD §17.2). Hanya berjalan bila env berikut diisi
 * dan database sudah dimigrasi + seed:
 *
 *   INTEGRATION_SUPABASE_URL
 *   INTEGRATION_SUPABASE_ANON_KEY
 *
 * Jalankan: `npm run test`.
 */
const url = process.env.INTEGRATION_SUPABASE_URL;
const anonKey = process.env.INTEGRATION_SUPABASE_ANON_KEY;
const enabled = Boolean(url && anonKey);

describe.skipIf(!enabled)("RLS Supabase (integration)", () => {
  const anon = enabled ? createClient(url!, anonKey!) : null;

  it("anon tidak dapat membaca bookings", async () => {
    const { data, error } = await anon!.from("bookings").select("id").limit(1);
    expect(error || (data ?? []).length === 0).toBeTruthy();
  });

  it("anon tidak dapat membaca booking_items", async () => {
    const { data, error } = await anon!.from("booking_items").select("id").limit(1);
    expect(error || (data ?? []).length === 0).toBeTruthy();
  });

  it("anon tidak dapat membaca audit_logs", async () => {
    const { data, error } = await anon!.from("audit_logs").select("id").limit(1);
    expect(error || (data ?? []).length === 0).toBeTruthy();
  });

  it("anon dapat membaca katalog bus aktif", async () => {
    const { error } = await anon!.from("buses").select("id").eq("is_active", true).limit(1);
    expect(error).toBeNull();
  });
});
