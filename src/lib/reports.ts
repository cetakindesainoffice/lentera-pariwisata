import type { BookingWithRelations } from "@/types";
import { ACTIVE_BOOKING_STATUSES } from "@/lib/booking-status";

export type ReportRange = {
  from: string;
  to: string;
};

export type ReportMetrics = {
  bookingCount: number;
  cancelledCount: number;
  contractRevenue: number;
  grossInflow: number;
  refundsApproved: number;
  netRevenue: number;
  refundsPaid: number;
  receivables: number;
  forfeited: number;
  occupancyRate: number;
  usedUnitDays: number;
  availableUnitDays: number;
};

export type UnitSummary = {
  busId: string;
  name: string;
  plate: string;
  trips: number;
  contractTotal: number;
  receivedTotal: number;
  refundTotal: number;
};

function num(value: unknown): number {
  return Number(value ?? 0) || 0;
}

export function periodDays(from: string, to: string): number {
  if (!from || !to || to < from) return 0;
  const start = new Date(`${from}T00:00:00+07:00`).getTime();
  const end = new Date(`${to}T00:00:00+07:00`).getTime();
  return Math.floor((end - start) / 86_400_000) + 1;
}

/** Jumlah hari irisan [start,end] dengan [from,to], inklusif. */
export function overlapDays(start: string, end: string, from: string, to: string): number {
  const startDate = start > from ? start : from;
  const endDate = end < to ? end : to;
  if (endDate < startDate) return 0;
  return periodDays(startDate, endDate);
}

export function computeReportMetrics(
  bookings: BookingWithRelations[],
  options: { from: string; to: string; activeBusCount: number },
): ReportMetrics {
  const { from, to, activeBusCount } = options;

  let contractRevenue = 0;
  let grossInflow = 0;
  let refundsApproved = 0;
  let netRevenue = 0;
  let refundsPaid = 0;
  let receivables = 0;
  let forfeited = 0;
  let usedUnitDays = 0;
  let cancelledCount = 0;

  for (const booking of bookings) {
    const total = num(booking.total_price);
    const paid = num(booking.amount_paid);
    const refund = num(booking.refund_amount);

    grossInflow += paid + refund;
    refundsApproved += refund;
    netRevenue += paid;
    if (booking.refund_status === "paid") refundsPaid += refund;

    if (booking.status === "cancelled") {
      cancelledCount += 1;
      forfeited += paid;
      continue;
    }

    contractRevenue += total;
    if (ACTIVE_BOOKING_STATUSES.includes(booking.status)) {
      receivables += Math.max(0, total - paid);
    }

    for (const item of booking.booking_items ?? []) {
      if (!item.is_active) continue;
      usedUnitDays += overlapDays(item.start_date, item.end_date, from, to);
    }
  }

  const availableUnitDays = activeBusCount * periodDays(from, to);

  return {
    bookingCount: bookings.length,
    cancelledCount,
    contractRevenue,
    grossInflow,
    refundsApproved,
    netRevenue,
    refundsPaid,
    receivables,
    forfeited,
    occupancyRate: availableUnitDays > 0 ? usedUnitDays / availableUnitDays : 0,
    usedUnitDays,
    availableUnitDays,
  };
}

export function summarizeUnits(bookings: BookingWithRelations[]): UnitSummary[] {
  const map = new Map<string, UnitSummary>();

  for (const booking of bookings) {
    const cancelled = booking.status === "cancelled";
    // Saat booking dibatalkan, seluruh item dinonaktifkan oleh trigger. Agar
    // dana yang ditahan/refund tetap terlihat per unit, item ikut dihitung.
    const items = cancelled
      ? (booking.booking_items ?? [])
      : (booking.booking_items ?? []).filter((item) => item.is_active);
    const subtotalTotal = items.reduce((sum, item) => sum + num(item.subtotal), 0);
    if (!items.length || subtotalTotal <= 0) continue;

    const refund = num(booking.refund_amount);
    const paid = num(booking.amount_paid);

    for (const item of items) {
      const share = num(item.subtotal) / subtotalTotal;
      const entry =
        map.get(item.bus_id) ??
        ({
          busId: item.bus_id,
          name: item.buses?.name ?? "Unit",
          plate: item.buses?.plate_number ?? "-",
          trips: 0,
          contractTotal: 0,
          receivedTotal: 0,
          refundTotal: 0,
        } satisfies UnitSummary);

      if (!cancelled) {
        entry.trips += 1;
        entry.contractTotal += num(item.subtotal);
      }
      entry.receivedTotal += paid * share;
      entry.refundTotal += refund * share;
      map.set(item.bus_id, entry);
    }
  }

  return Array.from(map.values())
    .map((entry) => ({
      ...entry,
      contractTotal: Math.round(entry.contractTotal),
      receivedTotal: Math.round(entry.receivedTotal),
      refundTotal: Math.round(entry.refundTotal),
    }))
    .sort((a, b) => b.contractTotal - a.contractTotal);
}
