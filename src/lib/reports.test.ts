import { describe, expect, it } from "vitest";
import { computeReportMetrics, overlapDays, periodDays, summarizeUnits } from "@/lib/reports";
import type { BookingItem, BookingWithRelations } from "@/types";

function makeItem(overrides: Partial<BookingItem> = {}): BookingItem {
  return {
    id: "i1",
    booking_id: "b1",
    bus_id: "bus-1",
    start_date: "2026-12-10",
    end_date: "2026-12-12",
    total_days: 3,
    price_per_day: 2_000_000,
    subtotal: 6_000_000,
    driver_name: null,
    driver_phone: null,
    co_driver_name: null,
    assigned_at: null,
    is_active: true,
    buses: { id: "bus-1", name: "Bus 1", plate_number: "B 1 X", bus_type: "Big Bus", capacity: 45 },
    ...overrides,
  };
}

function makeBooking(overrides: Partial<BookingWithRelations> = {}): BookingWithRelations {
  return {
    id: "b1",
    booking_code: "LTR-2612-0001",
    destination_id: "dest-1",
    start_date: "2026-12-10",
    end_date: "2026-12-12",
    total_days: 3,
    customer_name: "Budi",
    customer_phone: "081200000001",
    customer_email: "budi@example.com",
    institution_name: null,
    passenger_count: 30,
    pickup_location: "Kantor Pusat",
    pickup_time: null,
    total_price: 10_000_000,
    dp_amount: 3_000_000,
    dp_percentage: 30,
    amount_paid: 3_000_000,
    extra_charge_amount: 0,
    extra_charge_note: null,
    payment_type: "dp_30",
    payment_method: "bank_transfer",
    dp_proof_url: null,
    dp_uploaded_at: null,
    dp_verified_at: null,
    final_proof_url: null,
    final_uploaded_at: null,
    final_verified_at: null,
    dp_due_at: "2026-12-09T10:00:00+07:00",
    status: "dp_paid",
    terms_version: "1.1",
    reschedule_count: 0,
    cancelled_at: null,
    cancel_reason: null,
    refund_amount: 0,
    refund_status: "none",
    refund_proof_url: null,
    refund_paid_at: null,
    notes: null,
    created_at: "2026-12-01T10:00:00+07:00",
    updated_at: "2026-12-01T10:00:00+07:00",
    destinations: { id: "dest-1", city_name: "Bandung", slug: "bandung" },
    booking_items: [],
    ...overrides,
  };
}

describe("periodDays", () => {
  it("menghitung hari inklusif", () => {
    expect(periodDays("2026-12-01", "2026-12-31")).toBe(31);
    expect(periodDays("2026-12-10", "2026-12-10")).toBe(1);
  });

  it("mengembalikan 0 untuk rentang terbalik", () => {
    expect(periodDays("2026-12-31", "2026-12-01")).toBe(0);
  });
});

describe("overlapDays", () => {
  it("menghitung irisan penuh", () => {
    expect(overlapDays("2026-12-05", "2026-12-07", "2026-12-01", "2026-12-31")).toBe(3);
  });

  it("menghitung satu hari yang sama", () => {
    expect(overlapDays("2026-12-15", "2026-12-15", "2026-12-15", "2026-12-20")).toBe(1);
  });

  it("tidak menghitung tanggal bersambung tanpa irisan", () => {
    expect(overlapDays("2026-12-05", "2026-12-06", "2026-12-07", "2026-12-10")).toBe(0);
  });

  it("memotong irisan di batas periode", () => {
    expect(overlapDays("2026-12-05", "2026-12-10", "2026-12-01", "2026-12-07")).toBe(3);
    expect(overlapDays("2026-11-28", "2026-12-02", "2026-12-01", "2026-12-31")).toBe(2);
  });
});

describe("computeReportMetrics", () => {
  it("mengikuti definisi metrik PRD", () => {
    const active = makeBooking({
      total_price: 10_000_000,
      amount_paid: 3_000_000,
      booking_items: [makeItem({ start_date: "2026-12-10", end_date: "2026-12-12" })],
    });
    const cancelled = makeBooking({
      id: "b2",
      booking_code: "LTR-2612-0002",
      status: "cancelled",
      total_price: 20_000_000,
      amount_paid: 3_000_000,
      refund_amount: 2_000_000,
      refund_status: "paid",
      booking_items: [makeItem({ id: "i2", is_active: false })],
    });

    const metrics = computeReportMetrics([active, cancelled], {
      from: "2026-12-01",
      to: "2026-12-31",
      activeBusCount: 2,
    });

    expect(metrics.bookingCount).toBe(2);
    expect(metrics.cancelledCount).toBe(1);
    expect(metrics.contractRevenue).toBe(10_000_000);
    expect(metrics.grossInflow).toBe(8_000_000);
    expect(metrics.refundsApproved).toBe(2_000_000);
    expect(metrics.refundsPaid).toBe(2_000_000);
    expect(metrics.netRevenue).toBe(6_000_000);
    expect(metrics.receivables).toBe(7_000_000);
    expect(metrics.forfeited).toBe(3_000_000);
    expect(metrics.usedUnitDays).toBe(3);
    expect(metrics.availableUnitDays).toBe(62);
    expect(metrics.occupancyRate).toBeCloseTo(3 / 62);
  });

  it("mengabaikan item nonaktif pada booking aktif", () => {
    const booking = makeBooking({
      booking_items: [
        makeItem({ id: "i1", is_active: true, start_date: "2026-12-01", end_date: "2026-12-02" }),
        makeItem({ id: "i2", is_active: false, start_date: "2026-12-01", end_date: "2026-12-31" }),
      ],
    });

    const metrics = computeReportMetrics([booking], {
      from: "2026-12-01",
      to: "2026-12-31",
      activeBusCount: 1,
    });

    expect(metrics.usedUnitDays).toBe(2);
    expect(metrics.availableUnitDays).toBe(31);
  });
});

describe("summarizeUnits", () => {
  it("mengalokasikan pembayaran proporsional terhadap subtotal", () => {
    const booking = makeBooking({
      amount_paid: 5_000_000,
      booking_items: [
        makeItem({ id: "i1", bus_id: "bus-1", subtotal: 6_000_000 }),
        makeItem({
          id: "i2",
          bus_id: "bus-2",
          subtotal: 4_000_000,
          buses: {
            id: "bus-2",
            name: "Bus 2",
            plate_number: "B 2 X",
            bus_type: "Medium Bus",
            capacity: 35,
          },
        }),
      ],
    });

    const units = summarizeUnits([booking]);
    const first = units.find((unit) => unit.busId === "bus-1");
    const second = units.find((unit) => unit.busId === "bus-2");

    expect(first?.trips).toBe(1);
    expect(first?.contractTotal).toBe(6_000_000);
    expect(first?.receivedTotal).toBe(3_000_000);
    expect(second?.contractTotal).toBe(4_000_000);
    expect(second?.receivedTotal).toBe(2_000_000);
  });

  it("tetap menampilkan dana dan refund unit pada booking yang dibatalkan", () => {
    const booking = makeBooking({
      status: "cancelled",
      amount_paid: 2_000_000,
      refund_amount: 1_000_000,
      booking_items: [makeItem({ is_active: false, subtotal: 10_000_000 })],
    });

    const [unit] = summarizeUnits([booking]);
    expect(unit.trips).toBe(0);
    expect(unit.contractTotal).toBe(0);
    expect(unit.receivedTotal).toBe(2_000_000);
    expect(unit.refundTotal).toBe(1_000_000);
  });
});
