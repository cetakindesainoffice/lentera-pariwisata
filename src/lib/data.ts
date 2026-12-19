import { createAnonClient } from "@/lib/supabase/anon";
import { env, isSupabaseConfigured } from "@/lib/env";
import type {
  AppSettings,
  BankAccount,
  Bus,
  BusDestinationPrice,
  Destination,
} from "@/types";

export const DEFAULT_SETTINGS: AppSettings = {
  id: 1,
  company_name: "PO Bus Lentera Pariwisata",
  legal_name: null,
  address: "Tangerang, Banten",
  phone: null,
  whatsapp: env.whatsapp || null,
  email: null,
  logo_url: null,
  qris_image_url: null,
  terms_version: "1.1",
  dp_percentage: 30,
  dp_due_hours: 24,
  refund_sla_days: 7,
};

export async function getSettings(): Promise<AppSettings> {
  if (!isSupabaseConfigured()) return DEFAULT_SETTINGS;

  try {
    const supabase = createAnonClient();
    const { data } = await supabase.from("app_settings").select("*").eq("id", 1).maybeSingle();
    if (!data) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(data as AppSettings) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function getBankAccounts(): Promise<BankAccount[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("bank_accounts")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    return (data ?? []) as BankAccount[];
  } catch {
    return [];
  }
}

export async function getActiveDestinations(): Promise<Destination[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("destinations")
      .select("*")
      .eq("is_active", true)
      .order("city_name", { ascending: true });
    return (data ?? []) as Destination[];
  } catch {
    return [];
  }
}

export async function getActiveBuses(): Promise<Bus[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("buses")
      .select("*, bus_images(*)")
      .eq("is_active", true)
      .neq("operational_status", "maintenance")
      .order("name", { ascending: true });
    return (data ?? []) as Bus[];
  } catch {
    return [];
  }
}

export async function getBusBySlug(slug: string): Promise<Bus | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("buses")
      .select("*, bus_images(*)")
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();
    if (!data) return null;
    const bus = data as Bus;
    bus.bus_images = (bus.bus_images ?? []).sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    });
    return bus;
  } catch {
    return null;
  }
}

export async function getPriceMatrixForBus(busId: string): Promise<
  Array<BusDestinationPrice & { destination: Destination }>
> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("bus_destination_prices")
      .select("*, destinations(*)")
      .eq("bus_id", busId);
    if (!data) return [];
    return (data as Array<BusDestinationPrice & { destinations: Destination }>).map((row) => ({
      ...row,
      destination: row.destinations,
    }));
  } catch {
    return [];
  }
}

/** Harga sewa termurah per unit (lintas tujuan) untuk label "Mulai Dari". */
export async function getMinimumPricePerBus(): Promise<Record<string, number>> {
  if (!isSupabaseConfigured()) return {};

  try {
    const supabase = createAnonClient();
    const { data } = await supabase.from("bus_destination_prices").select("bus_id, price_per_day");
    const minimum: Record<string, number> = {};
    for (const row of (data ?? []) as Array<{ bus_id: string; price_per_day: number }>) {
      const price = Number(row.price_per_day);
      if (!(row.bus_id in minimum) || price < minimum[row.bus_id]) {
        minimum[row.bus_id] = price;
      }
    }
    return minimum;
  } catch {
    return {};
  }
}

export function primaryImage(bus: Bus): string | null {
  if (!bus.bus_images?.length) return null;
  const primary = bus.bus_images.find((image) => image.is_primary);
  return (primary ?? bus.bus_images[0])?.image_url ?? null;
}

export function publicStorageUrl(bucket: string, path: string): string {
  if (!env.supabaseUrl) return path;
  return `${env.supabaseUrl}/storage/v1/object/public/${bucket}/${path}`;
}
