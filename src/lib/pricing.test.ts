import { describe, expect, it } from "vitest";
import { calcTotals, isValidRange, parseDateOnly, totalDays } from "@/lib/pricing";

describe("totalDays", () => {
  it("menghitung hari secara inklusif", () => {
    expect(totalDays("2026-12-15", "2026-12-15")).toBe(1);
    expect(totalDays("2026-12-15", "2026-12-16")).toBe(2);
    expect(totalDays("2026-12-01", "2026-12-31")).toBe(31);
  });

  it("mengembalikan 0 untuk rentang terbalik atau tanggal tidak valid", () => {
    expect(totalDays("2026-12-16", "2026-12-15")).toBe(0);
    expect(totalDays("", "2026-12-15")).toBe(0);
    expect(totalDays("bukan-tanggal", "2026-12-15")).toBe(0);
  });

  it("tidak terpengaruh zona waktu perangkat", () => {
    expect(totalDays("2026-03-28", "2026-03-30")).toBe(3);
    expect(parseDateOnly("2026-03-29")).toBe(Date.UTC(2026, 2, 29));
  });
});

describe("isValidRange", () => {
  it("valid hanya bila jumlah hari > 0", () => {
    expect(isValidRange("2026-12-15", "2026-12-17")).toBe(true);
    expect(isValidRange("2026-12-17", "2026-12-15")).toBe(false);
  });
});

describe("calcTotals", () => {
  it("menghitung subtotal per unit dikali jumlah hari", () => {
    const result = calcTotals(
      [
        { busId: "a", pricePerDay: 2_500_000 },
        { busId: "b", pricePerDay: 3_000_000 },
      ],
      "2026-12-15",
      "2026-12-17",
      30,
    );

    expect(result.totalDays).toBe(3);
    expect(result.totalPrice).toBe(16_500_000);
    expect(result.dpAmount).toBe(4_950_000);
    expect(result.remainingAmount).toBe(11_550_000);
  });

  it("menambahkan biaya tambahan sebelum menghitung DP", () => {
    const result = calcTotals(
      [{ busId: "a", pricePerDay: 1_000_000 }],
      "2026-12-15",
      "2026-12-15",
      30,
      500_000,
    );

    expect(result.totalPrice).toBe(1_500_000);
    expect(result.dpAmount).toBe(450_000);
    expect(result.remainingAmount).toBe(1_050_000);
  });

  it("membulatkan DP dua desimal", () => {
    const result = calcTotals(
      [{ busId: "a", pricePerDay: 1_333_333 }],
      "2026-12-15",
      "2026-12-15",
      30,
    );

    expect(result.dpAmount).toBe(399_999.9);
    expect(result.remainingAmount).toBe(933_333.1);
  });

  it("mengembalikan nol bila tanggal tidak valid", () => {
    const result = calcTotals([{ busId: "a", pricePerDay: 2_500_000 }], "", "");
    expect(result.totalDays).toBe(0);
    expect(result.totalPrice).toBe(0);
  });
});
