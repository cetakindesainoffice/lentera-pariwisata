export type PricingItem = {
  busId: string;
  pricePerDay: number;
};

export type PricingResult = {
  totalDays: number;
  totalPrice: number;
  dpAmount: number;
  remainingAmount: number;
};

export function parseDateOnly(value: string): number {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return Number.NaN;
  return Date.UTC(year, month - 1, day);
}

export function totalDays(startDate: string, endDate: string): number {
  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  return Math.round((end - start) / 86_400_000) + 1;
}

export function isValidRange(startDate: string, endDate: string): boolean {
  const days = totalDays(startDate, endDate);
  return days > 0;
}

export function calcTotals(
  items: PricingItem[],
  startDate: string,
  endDate: string,
  dpPercentage = 30,
  extraCharge = 0,
): PricingResult {
  const days = totalDays(startDate, endDate);
  const subtotal = items.reduce((sum, item) => sum + item.pricePerDay * days, 0);
  const totalPrice = subtotal + extraCharge;
  const dpAmount = Math.round(totalPrice * (dpPercentage / 100) * 100) / 100;

  return {
    totalDays: days,
    totalPrice,
    dpAmount,
    remainingAmount: Math.max(0, totalPrice - dpAmount),
  };
}

export function minDaysMessage(minDays: number): string {
  return `Tujuan ini memiliki durasi sewa minimal ${minDays} hari.`;
}
