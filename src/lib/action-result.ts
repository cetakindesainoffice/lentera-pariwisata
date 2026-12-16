export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export type FormState = ActionResult | null;

export function fail(error: string, fieldErrors?: Record<string, string[]>): ActionResult {
  return { ok: false, error, fieldErrors };
}

export function ok<T = undefined>(data?: T): ActionResult<T> {
  return { ok: true, data };
}

/** Terjemahkan error RPC/Postgres menjadi pesan yang ramah pelanggan. */
export function translateDbError(message: string): string {
  if (message.includes("TERMS_NOT_ACCEPTED")) return "Anda wajib menyetujui Syarat & Ketentuan.";
  if (message.includes("NO_ITEMS")) return "Pilih minimal satu unit bus.";
  if (message.includes("START_DATE_IN_PAST")) return "Tanggal mulai tidak boleh di masa lalu.";
  if (message.includes("DESTINATION_INVALID")) return "Tujuan tidak tersedia.";
  if (message.includes("MIN_DAYS_NOT_MET"))
    return "Durasi sewa lebih pendek dari minimum tujuan tersebut.";
  if (message.includes("PRICE_NOT_FOUND")) return "Harga unit untuk tujuan ini belum tersedia.";
  if (message.includes("BUS_UNAVAILABLE")) return "Salah satu unit tidak tersedia.";
  if (message.includes("CAPACITY_EXCEEDED"))
    return "Jumlah penumpang melebihi kapasitas unit yang dipilih.";
  if (message.includes("booking_items_no_overlap") || message.includes("23P01"))
    return "Unit sudah dipesan pada tanggal tersebut. Silakan pilih unit atau tanggal lain.";
  return "Terjadi kesalahan. Silakan coba lagi.";
}
