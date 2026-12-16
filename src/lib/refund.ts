import { parseDateOnly } from "@/lib/pricing";

export type RefundTier = "h14plus" | "h13to1" | "h0";

export type RefundResult = {
  tier: RefundTier;
  /** Hari menuju keberangkatan (H-n). 0 berarti hari H, negatif berarti sudah lewat. */
  daysUntilStart: number;
  penalty: number;
  refund: number;
  /** Persentase DP yang dikembalikan (0, 50, atau 100). */
  dpReturnedPercent: number;
};

const DAY_MS = 86_400_000;

/** Selisih hari kalender (Asia/Jakarta) antara start_date dan hari ini. */
export function daysUntilStart(startDate: string, today: string): number {
  const start = parseDateOnly(startDate);
  const now = parseDateOnly(today);
  if (!Number.isFinite(start) || !Number.isFinite(now)) return Number.NaN;
  return Math.round((start - now) / DAY_MS);
}

export function refundTier(startDate: string, today: string): RefundTier {
  const days = daysUntilStart(startDate, today);
  if (!Number.isFinite(days)) return "h0";
  if (days >= 14) return "h14plus";
  if (days >= 1) return "h13to1";
  return "h0";
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Refund sesuai PRD §6.3.4.
 * Dasar perhitungan adalah DP; sisa pelunasan diperlakukan terpisah.
 *
 * - H-14+      : denda 50% DP, seluruh sisa pelunasan dikembalikan
 * - H-13..H-1  : DP hangus, sisa pelunasan dikembalikan
 * - H-0 / lewat: seluruh dana hangus
 */
export function calcRefund(params: {
  amountPaid: number;
  dpAmount: number;
  startDate: string;
  today: string;
}): RefundResult {
  const paid = Math.max(0, Number(params.amountPaid) || 0);
  const dp = Math.max(0, Math.min(Number(params.dpAmount) || 0, paid));
  const tier = refundTier(params.startDate, params.today);
  const days = daysUntilStart(params.startDate, params.today);

  let penalty: number;
  let dpReturnedPercent: number;

  if (tier === "h14plus") {
    penalty = round2(dp * 0.5);
    dpReturnedPercent = 50;
  } else if (tier === "h13to1") {
    penalty = dp;
    dpReturnedPercent = 0;
  } else {
    penalty = paid;
    dpReturnedPercent = 0;
  }

  const refund = round2(Math.max(0, paid - penalty));

  return {
    tier,
    daysUntilStart: days,
    penalty,
    refund,
    dpReturnedPercent,
  };
}

export type PartialRefundResult = RefundResult & {
  /** Porsi pembayaran yang dialokasikan ke unit yang dibatalkan. */
  allocatedPaid: number;
  /** Porsi DP yang dialokasikan ke unit yang dibatalkan. */
  allocatedDp: number;
  /** Bagian dari total yang dibatalkan (0..1). */
  ratio: number;
};

/**
 * Refund pembatalan sebagian: proporsional terhadap subtotal unit terpilih.
 * `paid_i = amount_paid × (subtotal_i / total_price)`
 * `dp_i   = dp_amount × (subtotal_i / total_price)`
 */
export function calcPartialRefund(params: {
  amountPaid: number;
  dpAmount: number;
  totalPrice: number;
  subtotalSelected: number;
  startDate: string;
  today: string;
}): PartialRefundResult {
  const totalPrice = Math.max(0, Number(params.totalPrice) || 0);
  const subtotalSelected = Math.max(0, Number(params.subtotalSelected) || 0);
  const ratio = totalPrice > 0 ? Math.min(1, subtotalSelected / totalPrice) : 0;

  const allocatedPaid = round2((Number(params.amountPaid) || 0) * ratio);
  const allocatedDp = round2((Number(params.dpAmount) || 0) * ratio);

  const base = calcRefund({
    amountPaid: allocatedPaid,
    dpAmount: allocatedDp,
    startDate: params.startDate,
    today: params.today,
  });

  return { ...base, allocatedPaid, allocatedDp, ratio };
}

export const REFUND_TIER_LABEL: Record<RefundTier, string> = {
  h14plus: "H-14 atau lebih",
  h13to1: "H-13 s.d. H-1",
  h0: "H-0 / hari keberangkatan",
};

export const REFUND_POLICY_ROWS = [
  { tier: "H-14 atau lebih", dp: "50% dikembalikan", rest: "100% dikembalikan" },
  { tier: "H-13 s.d. H-1", dp: "Hangus 100%", rest: "100% dikembalikan" },
  { tier: "H-0", dp: "Hangus", rest: "Hangus" },
] as const;
