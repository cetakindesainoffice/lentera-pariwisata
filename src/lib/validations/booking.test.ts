import { describe, expect, it } from "vitest";
import {
  cancelRequestSchema,
  createBookingSchema,
  lookupBookingSchema,
  rescheduleRequestSchema,
} from "@/lib/validations/booking";

const UUID = "11111111-1111-4111-8111-111111111111";
const UUID_2 = "22222222-2222-4222-8222-222222222222";

function validCheckout() {
  return {
    destinationId: UUID,
    startDate: "2026-12-20",
    endDate: "2026-12-22",
    customerName: "Budi Santoso",
    customerPhone: "081234567890",
    customerEmail: "budi@example.com",
    institutionName: "SMAN 1",
    passengerCount: "30",
    pickupLocation: "Kantor PO Lentera",
    pickupTime: "08:00",
    paymentType: "dp_30" as const,
    paymentMethod: "bank_transfer" as const,
    busIds: [UUID, UUID_2],
    agreedToTerms: true as const,
    agreedToPrivacy: true as const,
    termsVersion: "1.1",
  };
}

describe("createBookingSchema", () => {
  it("menerima checkout multi-bus yang valid", () => {
    const parsed = createBookingSchema.safeParse(validCheckout());
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.passengerCount).toBe(30);
      expect(parsed.data.busIds).toHaveLength(2);
    }
  });

  it("menolak tanggal selesai sebelum tanggal mulai", () => {
    const parsed = createBookingSchema.safeParse({ ...validCheckout(), endDate: "2026-12-19" });
    expect(parsed.success).toBe(false);
  });

  it("menolak jumlah penumpang nol", () => {
    const parsed = createBookingSchema.safeParse({ ...validCheckout(), passengerCount: "0" });
    expect(parsed.success).toBe(false);
  });

  it("menolak nomor WhatsApp tidak valid", () => {
    const parsed = createBookingSchema.safeParse({ ...validCheckout(), customerPhone: "abc" });
    expect(parsed.success).toBe(false);
  });

  it("menolak format jam jemput yang salah", () => {
    const parsed = createBookingSchema.safeParse({ ...validCheckout(), pickupTime: "25:00" });
    expect(parsed.success).toBe(false);
  });

  it("mewajibkan minimal satu unit", () => {
    const parsed = createBookingSchema.safeParse({ ...validCheckout(), busIds: [] });
    expect(parsed.success).toBe(false);
  });

  it("mewajibkan persetujuan S&K dan Kebijakan Privasi", () => {
    expect(
      createBookingSchema.safeParse({ ...validCheckout(), agreedToTerms: false }).success,
    ).toBe(false);
    expect(
      createBookingSchema.safeParse({ ...validCheckout(), agreedToPrivacy: false }).success,
    ).toBe(false);
  });
});

describe("lookupBookingSchema", () => {
  it("menerima kode booking dan telepon", () => {
    expect(lookupBookingSchema.safeParse({ bookingCode: "LTR-2612-0001", phone: "08123456789" }).success).toBe(true);
  });

  it("menolak kode terlalu pendek", () => {
    expect(lookupBookingSchema.safeParse({ bookingCode: "LTR", phone: "08123456789" }).success).toBe(false);
  });
});

describe("cancelRequestSchema", () => {
  it("mewajibkan minimal satu unit dan alasan yang jelas", () => {
    expect(
      cancelRequestSchema.safeParse({
        bookingId: UUID,
        itemIds: [UUID_2],
        reason: "Rencana perjalanan dibatalkan oleh sekolah.",
      }).success,
    ).toBe(true);

    expect(
      cancelRequestSchema.safeParse({ bookingId: UUID, itemIds: [], reason: "pendek" }).success,
    ).toBe(false);
  });
});

describe("rescheduleRequestSchema", () => {
  it("menerima tujuan opsional kosong", () => {
    expect(
      rescheduleRequestSchema.safeParse({
        bookingId: UUID,
        startDate: "2027-01-10",
        endDate: "2027-01-12",
        destinationId: "",
        reason: "Ada perubahan jadwal ujian sekolah.",
      }).success,
    ).toBe(true);
  });

  it("menolak tanggal dengan format salah", () => {
    expect(
      rescheduleRequestSchema.safeParse({
        bookingId: UUID,
        startDate: "10-01-2027",
        endDate: "2027-01-12",
        reason: "Ada perubahan jadwal ujian sekolah.",
      }).success,
    ).toBe(false);
  });
});
