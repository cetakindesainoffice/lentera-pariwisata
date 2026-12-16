import { createAdminClient } from "@/lib/supabase/admin";
import { isServiceConfigured } from "@/lib/env";
import { totalDays } from "@/lib/pricing";
import type { Bus, BusSearchResult } from "@/types";

/*
 * Catatan keamanan: `booking_items` sengaja tidak dapat dibaca role `anon`
 * (RLS + tanpa GRANT). Pengecekan ketersediaan karenanya dijalankan di server
 * memakai service role; yang dikembalikan ke publik hanya daftar unit tersedia
 * dan harga — bukan data pemesan.
 */

export type SearchParams = {
  destinationId: string;
  startDate: string;
  endDate: string;
  passengerCount?: number;
  facilities?: string[];
};

/** Bus yang memiliki item aktif yang beririsan dengan rentang tanggal. */
export async function getBusyBusIds(
  startDate: string,
  endDate: string,
  excludeBookingId?: string,
): Promise<string[]> {
  const supabase = createAdminClient();
  let query = supabase
    .from("booking_items")
    .select("bus_id, booking_id")
    .eq("is_active", true)
    .lte("start_date", endDate)
    .gte("end_date", startDate);

  if (excludeBookingId) query = query.neq("booking_id", excludeBookingId);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return Array.from(new Set((data ?? []).map((row: { bus_id: string }) => row.bus_id)));
}

export async function searchAvailableBuses(params: SearchParams): Promise<{
  results: BusSearchResult[];
  totalDays: number;
  busyBusIds: string[];
}> {
  if (!isServiceConfigured()) {
    return { results: [], totalDays: totalDays(params.startDate, params.endDate), busyBusIds: [] };
  }

  const days = totalDays(params.startDate, params.endDate);
  if (days <= 0) return { results: [], totalDays: 0, busyBusIds: [] };

  const supabase = createAdminClient();
  const { data: priceRows, error } = await supabase
    .from("bus_destination_prices")
    .select("price_per_day, buses!inner(*, bus_images(*))")
    .eq("destination_id", params.destinationId);

  if (error) throw new Error(error.message);

  const busyBusIds = await getBusyBusIds(params.startDate, params.endDate);

  const results: BusSearchResult[] = [];
  const rows = (priceRows ?? []) as unknown as Array<{ price_per_day: number; buses: Bus }>;
  for (const row of rows) {
    const bus = row.buses;
    if (!bus) continue;
    if (!bus.is_active) continue;
    if (bus.operational_status === "maintenance") continue;
    if (busyBusIds.includes(bus.id)) continue;
    if (params.facilities?.length) {
      const owned = new Set((bus.facilities ?? []).map((f) => f.toLowerCase()));
      if (!params.facilities.every((f) => owned.has(f.toLowerCase()))) continue;
    }

    results.push({
      bus,
      pricePerDay: Number(row.price_per_day),
      subtotal: Number(row.price_per_day) * days,
    });
  }

  results.sort((a, b) => a.pricePerDay - b.pricePerDay);
  return { results, totalDays: days, busyBusIds };
}

/** Cek apakah semua unit tersedia pada rentang tertentu (dipakai reschedule). */
export async function checkUnitsAvailable(
  busIds: string[],
  startDate: string,
  endDate: string,
  excludeBookingId?: string,
): Promise<{ available: boolean; conflicts: string[] }> {
  if (!busIds.length) return { available: false, conflicts: [] };
  const busy = await getBusyBusIds(startDate, endDate, excludeBookingId);
  const conflicts = busIds.filter((id) => busy.includes(id));
  return { available: conflicts.length === 0, conflicts };
}
