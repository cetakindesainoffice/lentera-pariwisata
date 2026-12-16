export const BOOKING_CODE_PREFIX = "LNT";

const BOOKING_CODE_RE = /^LNT-\d{8}-\d{3,}$/;

/**
 * Format kode booking: `LNT-YYYYMMDD-NNN` (contoh `LNT-20261215-001`).
 * Nomor urut berasal dari tabel `booking_counters` di database; fungsi ini
 * dipakai untuk tampilan/verifikasi, bukan untuk menghasilkan kode baru.
 */
export function formatBookingCode(day: string, sequence: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("Tanggal harus berformat YYYY-MM-DD.");
  if (!Number.isInteger(sequence) || sequence < 1) throw new Error("Nomor urut minimal 1.");
  const digits = day.replace(/-/g, "");
  return `${BOOKING_CODE_PREFIX}-${digits}-${String(sequence).padStart(3, "0")}`;
}

export function isBookingCode(value: string): boolean {
  return BOOKING_CODE_RE.test(value.trim().toUpperCase());
}
