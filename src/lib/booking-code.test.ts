import { describe, expect, it } from "vitest";
import { formatBookingCode, isBookingCode } from "@/lib/booking-code";

describe("formatBookingCode", () => {
  it("membentuk LNT-YYYYMMDD-NNN", () => {
    expect(formatBookingCode("2026-12-15", 1)).toBe("LNT-20261215-001");
    expect(formatBookingCode("2026-12-15", 42)).toBe("LNT-20261215-042");
    expect(formatBookingCode("2026-01-02", 1000)).toBe("LNT-20260102-1000");
  });

  it("menolak tanggal atau nomor urut tidak valid", () => {
    expect(() => formatBookingCode("15-12-2026", 1)).toThrow();
    expect(() => formatBookingCode("2026-12-15", 0)).toThrow();
  });
});

describe("isBookingCode", () => {
  it("menerima format resmi", () => {
    expect(isBookingCode("LNT-20261215-001")).toBe(true);
    expect(isBookingCode("lnt-20261215-001")).toBe(true);
  });

  it("menolak format lain", () => {
    expect(isBookingCode("LTR-20261215-001")).toBe(false);
    expect(isBookingCode("LNT-2026-001")).toBe(false);
    expect(isBookingCode("")).toBe(false);
  });
});
