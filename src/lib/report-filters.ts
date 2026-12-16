import { createAdminClient } from "@/lib/supabase/admin";
import { BOOKING_STATUS_ORDER } from "@/lib/booking-status";
import type { BookingStatus, PaymentType, BookingWithRelations } from "@/types";

export type ReportBasis = "created_at" | "start_date";

export type ReportFilters = {
  basis: ReportBasis;
  from: string;
  to: string;
  status: string;
  busId: string;
  destinationId: string;
  paymentType: string;
  q: string;
};

export type ReportFilterInput = Partial<Record<keyof ReportFilters, string>>;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PAYMENT_TYPES: PaymentType[] = ["dp_30", "full_payment"];

/**
 * Normalisasi filter laporan dari query string. Dipakai bersama oleh halaman
 * laporan, ekspor XLSX, dan ekspor PDF agar angka yang dilihat admin sama
 * dengan angka yang diekspor.
 */
export function normalizeReportFilters(input: ReportFilterInput, today: string): ReportFilters {
  const fallbackFrom = `${today.slice(0, 7)}-01`;
  const rawFrom = input.from && DATE_RE.test(input.from) ? input.from : fallbackFrom;
  const rawTo = input.to && DATE_RE.test(input.to) ? input.to : today;
  const [from, to] = rawFrom <= rawTo ? [rawFrom, rawTo] : [rawTo, rawFrom];

  const status = BOOKING_STATUS_ORDER.includes(input.status as BookingStatus)
    ? (input.status as string)
    : "";
  const paymentType = PAYMENT_TYPES.includes(input.paymentType as PaymentType)
    ? (input.paymentType as string)
    : "";

  return {
    basis: input.basis === "start_date" ? "start_date" : "created_at",
    from,
    to,
    status,
    busId: input.busId ?? "",
    destinationId: input.destinationId ?? "",
    paymentType,
    q: (input.q ?? "").trim(),
  };
}

/** Filter yang tidak bisa diterjemahkan langsung ke query PostgREST (unit & pencarian). */
export function matchesReportFilters(
  booking: BookingWithRelations,
  filters: ReportFilters,
): boolean {
  if (
    filters.busId &&
    !(booking.booking_items ?? []).some(
      (item) => item.is_active && item.bus_id === filters.busId,
    )
  ) {
    return false;
  }

  if (filters.q) {
    const needle = filters.q.toLowerCase();
    const haystack = [
      booking.booking_code,
      booking.customer_name,
      booking.customer_phone,
      booking.institution_name ?? "",
    ]
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(needle)) return false;
  }

  return true;
}

export function reportExportParams(filters: ReportFilters): URLSearchParams {
  const params = new URLSearchParams({ basis: filters.basis, from: filters.from, to: filters.to });
  if (filters.status) params.set("status", filters.status);
  if (filters.busId) params.set("busId", filters.busId);
  if (filters.destinationId) params.set("destinationId", filters.destinationId);
  if (filters.paymentType) params.set("paymentType", filters.paymentType);
  if (filters.q) params.set("q", filters.q);
  return params;
}

/** Ambil booking + relasi sesuai filter laporan. */
export async function fetchReportBookings(
  filters: ReportFilters,
): Promise<{ bookings: BookingWithRelations[]; activeBusCount: number }> {
  const supabase = createAdminClient();
  let query = supabase
    .from("bookings")
    .select(
      "*, destinations(id, city_name, slug), booking_items(*, buses(id, name, plate_number, bus_type, capacity))",
    )
    .gte(filters.basis, filters.from)
    .lte(filters.basis, filters.to)
    .order("created_at", { ascending: false });

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.destinationId) query = query.eq("destination_id", filters.destinationId);
  if (filters.paymentType) query = query.eq("payment_type", filters.paymentType);

  const [{ data, error }, { count }] = await Promise.all([
    query,
    supabase.from("buses").select("id", { count: "exact", head: true }).eq("is_active", true),
  ]);
  if (error) throw new Error(error.message);

  const bookings = ((data ?? []) as BookingWithRelations[]).filter((booking) =>
    matchesReportFilters(booking, filters),
  );

  return { bookings, activeBusCount: count ?? 0 };
}
