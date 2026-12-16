import type { BookingStatus } from "@/types";

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "Menunggu DP",
  dp_paid: "DP Terverifikasi",
  awaiting_final_verification: "Menunggu Verifikasi Pelunasan",
  paid_full: "Lunas",
  on_trip: "Sedang Berjalan",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export const BOOKING_STATUS_BADGE: Record<BookingStatus, string> = {
  pending: "bg-amber-100 text-amber-800 ring-amber-200",
  dp_paid: "bg-blue-100 text-blue-800 ring-blue-200",
  awaiting_final_verification: "bg-purple-100 text-purple-800 ring-purple-200",
  paid_full: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  on_trip: "bg-orange-100 text-orange-800 ring-orange-200",
  completed: "bg-slate-100 text-slate-700 ring-slate-200",
  cancelled: "bg-red-100 text-red-800 ring-red-200",
};

export const BOOKING_STATUS_ORDER: BookingStatus[] = [
  "pending",
  "dp_paid",
  "awaiting_final_verification",
  "paid_full",
  "on_trip",
  "completed",
  "cancelled",
];

export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  "pending",
  "dp_paid",
  "awaiting_final_verification",
  "paid_full",
  "on_trip",
];

export function isActiveStatus(status: BookingStatus): boolean {
  return ACTIVE_BOOKING_STATUSES.includes(status);
}

/** Status yang masih boleh mengajukan pembatalan mandiri. */
export function canRequestCancel(status: BookingStatus): boolean {
  return ["pending", "dp_paid", "awaiting_final_verification", "paid_full"].includes(status);
}

/** Status yang masih boleh mengajukan reschedule mandiri. */
export function canRequestReschedule(status: BookingStatus): boolean {
  return ["pending", "dp_paid", "awaiting_final_verification", "paid_full"].includes(status);
}

export const PAYMENT_TYPE_LABEL: Record<string, string> = {
  dp_30: "DP 30%",
  full_payment: "Lunas 100%",
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  bank_transfer: "Transfer Bank",
  qris: "QRIS",
};

export const REQUEST_TYPE_LABEL: Record<string, string> = {
  cancel: "Pembatalan",
  reschedule: "Reschedule",
};

export const REQUEST_STATUS_LABEL: Record<string, string> = {
  pending: "Menunggu",
  approved: "Disetujui",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
};

export const REFUND_STATUS_LABEL: Record<string, string> = {
  none: "Tidak ada",
  pending: "Menunggu",
  approved: "Disetujui",
  paid: "Sudah Ditransfer",
  rejected: "Ditolak",
};
