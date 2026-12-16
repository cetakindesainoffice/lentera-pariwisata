import { describe, expect, it } from "vitest";
import { calcPartialRefund, calcRefund, daysUntilStart, refundTier } from "@/lib/refund";

const TODAY = "2026-12-01";

describe("daysUntilStart", () => {
  it("menghitung selisih hari kalender", () => {
    expect(daysUntilStart("2026-12-01", TODAY)).toBe(0);
    expect(daysUntilStart("2026-12-15", TODAY)).toBe(14);
    expect(daysUntilStart("2026-11-30", TODAY)).toBe(-1);
  });

  it("mengembalikan NaN untuk tanggal tidak valid", () => {
    expect(Number.isNaN(daysUntilStart("", TODAY))).toBe(true);
  });
});

describe("refundTier", () => {
  it("memetakan batas H-14, H-13, H-1, dan H-0", () => {
    expect(refundTier("2026-12-15", TODAY)).toBe("h14plus");
    expect(refundTier("2026-12-14", TODAY)).toBe("h13to1");
    expect(refundTier("2026-12-02", TODAY)).toBe("h13to1");
    expect(refundTier("2026-12-01", TODAY)).toBe("h0");
    expect(refundTier("2026-11-20", TODAY)).toBe("h0");
  });
});

describe("calcRefund", () => {
  const dpAmount = 3_000_000;

  it("H-14+: denda 50% DP, sisa pelunasan kembali", () => {
    const result = calcRefund({
      amountPaid: 10_000_000,
      dpAmount,
      startDate: "2026-12-15",
      today: TODAY,
    });

    expect(result.tier).toBe("h14plus");
    expect(result.dpReturnedPercent).toBe(50);
    expect(result.penalty).toBe(1_500_000);
    expect(result.refund).toBe(8_500_000);
  });

  it("H-13..H-1: DP hangus, sisa pelunasan kembali", () => {
    const result = calcRefund({
      amountPaid: 10_000_000,
      dpAmount,
      startDate: "2026-12-05",
      today: TODAY,
    });

    expect(result.tier).toBe("h13to1");
    expect(result.penalty).toBe(3_000_000);
    expect(result.refund).toBe(7_000_000);
  });

  it("H-0: seluruh dana hangus", () => {
    const result = calcRefund({
      amountPaid: 10_000_000,
      dpAmount,
      startDate: TODAY,
      today: TODAY,
    });

    expect(result.tier).toBe("h0");
    expect(result.penalty).toBe(10_000_000);
    expect(result.refund).toBe(0);
  });

  it("hanya DP terbayar: H-14+ mengembalikan 50% DP", () => {
    const result = calcRefund({
      amountPaid: dpAmount,
      dpAmount,
      startDate: "2026-12-20",
      today: TODAY,
    });

    expect(result.refund).toBe(1_500_000);
  });

  it("hanya DP terbayar: H-13 ke bawah tidak ada refund", () => {
    const result = calcRefund({
      amountPaid: dpAmount,
      dpAmount,
      startDate: "2026-12-03",
      today: TODAY,
    });

    expect(result.refund).toBe(0);
  });

  it("tidak pernah mengembalikan nilai negatif", () => {
    const result = calcRefund({
      amountPaid: 1_000_000,
      dpAmount: 3_000_000,
      startDate: "2026-12-03",
      today: TODAY,
    });

    expect(result.penalty).toBe(1_000_000);
    expect(result.refund).toBe(0);
  });

  it("membulatkan hasil refund dua desimal", () => {
    const result = calcRefund({
      amountPaid: 1_000_001,
      dpAmount: 300_001,
      startDate: "2026-12-20",
      today: TODAY,
    });

    expect(result.penalty).toBe(150_000.5);
    expect(result.refund).toBe(850_000.5);
  });
});

describe("calcPartialRefund", () => {
  it("mengalokasikan pembayaran proporsional terhadap subtotal unit", () => {
    const result = calcPartialRefund({
      amountPaid: 10_000_000,
      dpAmount: 6_000_000,
      totalPrice: 20_000_000,
      subtotalSelected: 5_000_000,
      startDate: "2026-12-15",
      today: TODAY,
    });

    expect(result.ratio).toBe(0.25);
    expect(result.allocatedPaid).toBe(2_500_000);
    expect(result.allocatedDp).toBe(1_500_000);
    expect(result.refund).toBe(1_750_000);
  });

  it("membatasi rasio maksimal 1", () => {
    const result = calcPartialRefund({
      amountPaid: 5_000_000,
      dpAmount: 1_500_000,
      totalPrice: 5_000_000,
      subtotalSelected: 9_000_000,
      startDate: "2026-12-10",
      today: TODAY,
    });

    expect(result.ratio).toBe(1);
    expect(result.allocatedPaid).toBe(5_000_000);
    expect(result.refund).toBe(3_500_000);
  });

  it("mengembalikan nol bila total harga nol", () => {
    const result = calcPartialRefund({
      amountPaid: 5_000_000,
      dpAmount: 1_500_000,
      totalPrice: 0,
      subtotalSelected: 1_000_000,
      startDate: "2026-12-15",
      today: TODAY,
    });

    expect(result.ratio).toBe(0);
    expect(result.refund).toBe(0);
  });
});
