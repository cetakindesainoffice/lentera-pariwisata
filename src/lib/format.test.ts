import { describe, expect, it } from "vitest";
import { formatCurrency, formatDate, normalizePhone } from "@/lib/format";

describe("normalizePhone", () => {
  it("menyeragamkan nomor Indonesia ke awalan 0", () => {
    expect(normalizePhone("+62 812-3456-7890")).toBe("081234567890");
    expect(normalizePhone("6281234567890")).toBe("081234567890");
    expect(normalizePhone("81234567890")).toBe("081234567890");
    expect(normalizePhone("0812 3456 7890")).toBe("081234567890");
  });

  it("membuang karakter selain angka", () => {
    expect(normalizePhone("(0812) 3456.7890")).toBe("081234567890");
  });
});

describe("formatCurrency", () => {
  it("memformat rupiah tanpa desimal", () => {
    expect(formatCurrency(2_500_000)).toBe("Rp2.500.000");
    expect(formatCurrency("1500000")).toBe("Rp1.500.000");
    expect(formatCurrency(null)).toBe("Rp0");
  });
});

describe("formatDate", () => {
  it("memakai tanggal kalender Jakarta tanpa pergeseran zona waktu", () => {
    expect(formatDate("2026-12-15")).toBe("15 Des 2026");
    expect(formatDate(null)).toBe("-");
  });
});
