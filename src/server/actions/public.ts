"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkLookupRateLimit, checkUploadRateLimit } from "@/lib/rate-limit";
import { getBookingSessionId, setBookingSession, clearBookingSession } from "@/lib/session";
import { normalizePhone, todayInJakarta } from "@/lib/format";
import { calcPartialRefund } from "@/lib/refund";
import { checkUnitsAvailable } from "@/lib/availability";
import { daysUntilStart } from "@/lib/refund";
import { totalDays } from "@/lib/pricing";
import { writeAudit } from "@/lib/audit";
import {
  cancelRequestSchema,
  createBookingSchema,
  lookupBookingSchema,
  rescheduleRequestSchema,
} from "@/lib/validations/booking";
import { fail, ok, translateDbError, type ActionResult } from "@/lib/action-result";
import type { BookingWithRelations, BookingStatus } from "@/types";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/pdf": "pdf",
};

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function checked(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

async function loadBookingForSession(): Promise<BookingWithRelations | null> {
  const bookingId = await getBookingSessionId();
  if (!bookingId) return null;

  const supabase = createAdminClient();
  const { data } = await supabase
    .from("bookings")
    .select("*, destinations(id, city_name, slug), booking_items(*, buses(id, name, plate_number, bus_type, capacity))")
    .eq("id", bookingId)
    .maybeSingle();

  return (data as BookingWithRelations | null) ?? null;
}

/* ------------------------------------------------------------------ */
/* Pembuatan booking                                                   */
/* ------------------------------------------------------------------ */

export async function createBookingAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    destinationId: text(formData, "destinationId"),
    startDate: text(formData, "startDate"),
    endDate: text(formData, "endDate"),
    customerName: text(formData, "customerName"),
    customerPhone: text(formData, "customerPhone"),
    customerEmail: text(formData, "customerEmail"),
    institutionName: text(formData, "institutionName"),
    passengerCount: text(formData, "passengerCount"),
    pickupLocation: text(formData, "pickupLocation"),
    pickupTime: text(formData, "pickupTime"),
    paymentType: text(formData, "paymentType"),
    paymentMethod: text(formData, "paymentMethod"),
    busIds: formData.getAll("busIds").map(String).filter(Boolean),
    agreedToTerms: checked(formData, "agreedToTerms"),
    agreedToPrivacy: checked(formData, "agreedToPrivacy"),
    termsVersion: text(formData, "termsVersion") || "1.1",
  };

  const parsed = createBookingSchema.safeParse(raw);
  if (!parsed.success) {
    return fail("Periksa kembali data pemesanan Anda.", parsed.error.flatten().fieldErrors);
  }

  const value = parsed.data;
  if (value.startDate < todayInJakarta()) {
    return fail("Tanggal mulai tidak boleh di masa lalu.", {
      startDate: ["Tanggal mulai tidak boleh di masa lalu."],
    });
  }

  let created: { booking_id: string; booking_code: string } | null = null;
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase.rpc("create_booking", {
      payload: {
        destination_id: value.destinationId,
        start_date: value.startDate,
        end_date: value.endDate,
        customer_name: value.customerName,
        customer_phone: normalizePhone(value.customerPhone),
        customer_email: value.customerEmail,
        institution_name: value.institutionName ?? "",
        passenger_count: value.passengerCount,
        pickup_location: value.pickupLocation,
        pickup_time: value.pickupTime ?? null,
        payment_type: value.paymentType,
        payment_method: value.paymentMethod,
        agreed_to_terms: true,
        terms_version: value.termsVersion,
        items: value.busIds.map((busId) => ({ bus_id: busId })),
      },
    });

    if (error) {
      return fail(translateDbError(error.message));
    }

    const rows = (data ?? []) as Array<{ booking_id: string; booking_code: string }>;
    created = rows[0] ?? null;
    if (!created) return fail("Pesanan gagal dibuat. Silakan coba lagi.");
  } catch (error) {
    if (error instanceof Error) {
      return fail(translateDbError(error.message));
    }
    return fail("Pesanan gagal dibuat. Silakan coba lagi.");
  }

  await setBookingSession(created.booking_id);
  revalidatePath("/admin/pesanan");
  redirect(`/pesanan/${created.booking_code}?baru=1`);
}

/* ------------------------------------------------------------------ */
/* Sesi pelanggan                                                      */
/* ------------------------------------------------------------------ */

export async function startBookingSessionAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = lookupBookingSchema.safeParse({
    bookingCode: text(formData, "bookingCode").toUpperCase(),
    phone: text(formData, "phone"),
  });

  if (!parsed.success) {
    return fail("Periksa kembali kode booking dan nomor WhatsApp.", parsed.error.flatten().fieldErrors);
  }

  const limit = await checkLookupRateLimit();
  if (!limit.allowed) {
    return fail("Terlalu banyak percobaan. Coba lagi dalam 10 menit.");
  }

  let matched: { id: string; booking_code: string } | null = null;
  try {
    const supabase = createAdminClient();
    const { data } = await supabase
      .from("bookings")
      .select("id, booking_code, customer_phone")
      .eq("booking_code", parsed.data.bookingCode)
      .maybeSingle();

    const record = data as { id: string; booking_code: string; customer_phone: string } | null;
    const inputPhone = normalizePhone(parsed.data.phone);

    if (record && normalizePhone(record.customer_phone) === inputPhone) {
      matched = { id: record.id, booking_code: record.booking_code };
    }
  } catch {
    return fail("Pesanan tidak ditemukan. Periksa kembali data Anda.");
  }

  if (!matched) return fail("Kode booking dan nomor WhatsApp tidak cocok.");

  await setBookingSession(matched.id);
  redirect(`/pesanan/${matched.booking_code}`);
}

export async function logoutBookingSessionAction(): Promise<void> {
  await clearBookingSession();
  redirect("/cek-pesanan");
}

/* ------------------------------------------------------------------ */
/* Unggah bukti pembayaran                                             */
/* ------------------------------------------------------------------ */

export async function uploadPaymentProofAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const booking = await loadBookingForSession();
  if (!booking) return fail("Sesi pesanan telah berakhir. Silakan cek pesanan kembali.");

  const kind = text(formData, "kind") === "final" ? "final" : "dp";
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return fail("Pilih berkas bukti pembayaran.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return fail("Ukuran berkas maksimal 5 MB.");
  }
  const extension = ALLOWED_MIME[file.type];
  if (!extension) {
    return fail("Format berkas harus JPG, PNG, atau PDF.");
  }

  if (kind === "dp") {
    if (booking.status !== "pending") {
      return fail("Bukti DP hanya dapat diunggah saat status menunggu DP.");
    }
  } else if (booking.status !== "dp_paid") {
    return fail("Bukti pelunasan hanya dapat diunggah setelah DP terverifikasi.");
  }

  const uploadLimit = await checkUploadRateLimit(booking.id);
  if (!uploadLimit.allowed) {
    return fail("Batas unggah tercapai (5 berkas per jam). Coba lagi nanti atau hubungi admin.");
  }

  const supabase = createAdminClient();
  const path = `${booking.booking_code}/${kind}-${Date.now()}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from("payment-proofs")
    .upload(path, file, { contentType: file.type, upsert: false });

  if (uploadError) return fail("Berkas gagal diunggah. Silakan coba lagi.");

  const patch =
    kind === "dp"
      ? { dp_proof_url: path, dp_uploaded_at: new Date().toISOString() }
      : {
          final_proof_url: path,
          final_uploaded_at: new Date().toISOString(),
          status: "awaiting_final_verification" as BookingStatus,
        };

  const { error: updateError } = await supabase.from("bookings").update(patch).eq("id", booking.id);
  if (updateError) return fail("Bukti terunggah, tetapi status gagal diperbarui. Hubungi admin.");

  await writeAudit({
    action: kind === "dp" ? "booking.dp_proof_uploaded" : "booking.final_proof_uploaded",
    entityType: "booking",
    entityId: booking.id,
    metadata: { path },
  });

  revalidatePath(`/pesanan/${booking.booking_code}`);
  revalidatePath("/admin/pesanan");
  return ok();
}

/* ------------------------------------------------------------------ */
/* Ketersediaan (dipakai widget detail bus)                            */
/* ------------------------------------------------------------------ */

export async function checkAvailabilityAction(input: {
  busId: string;
  startDate: string;
  endDate: string;
}): Promise<ActionResult<{ available: boolean }>> {
  if (!input.busId || !/^\d{4}-\d{2}-\d{2}$/.test(input.startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(input.endDate)) {
    return fail("Tanggal tidak valid.");
  }
  if (input.endDate < input.startDate) return fail("Tanggal selesai tidak boleh sebelum tanggal mulai.");

  try {
    const conflicts = await checkUnitsAvailable([input.busId], input.startDate, input.endDate);
    if (!conflicts.available) {
      return fail("Unit sudah dipesan pada tanggal tersebut. Pilih tanggal lain.");
    }
    return ok({ available: true });
  } catch {
    return fail("Gagal memeriksa ketersediaan. Silakan coba lagi.");
  }
}

/* ------------------------------------------------------------------ */
/* Pembatalan & reschedule mandiri                                     */
/* ------------------------------------------------------------------ */

export async function submitCancelRequestAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const booking = await loadBookingForSession();
  if (!booking) return fail("Sesi pesanan telah berakhir. Silakan cek pesanan kembali.");

  const parsed = cancelRequestSchema.safeParse({
    bookingId: booking.id,
    itemIds: formData.getAll("itemIds").map(String).filter(Boolean),
    reason: text(formData, "reason"),
  });
  if (!parsed.success) {
    return fail("Periksa kembali data pembatalan.", parsed.error.flatten().fieldErrors);
  }

  if (!["pending", "dp_paid", "awaiting_final_verification", "paid_full"].includes(booking.status)) {
    return fail("Pesanan dengan status ini tidak dapat dibatalkan.");
  }

  const activeItems = booking.booking_items.filter((item) => item.is_active);
  const selected = activeItems.filter((item) => parsed.data.itemIds.includes(item.id));
  if (!selected.length) return fail("Pilih minimal satu unit yang akan dibatalkan.");

  const subtotalSelected = selected.reduce((sum, item) => sum + Number(item.subtotal), 0);
  const estimate = calcPartialRefund({
    amountPaid: Number(booking.amount_paid),
    dpAmount: Number(booking.dp_amount),
    totalPrice: Number(booking.total_price),
    subtotalSelected,
    startDate: booking.start_date,
    today: todayInJakarta(),
  });

  const supabase = createAdminClient();
  const { error } = await supabase.from("booking_requests").insert({
    booking_id: booking.id,
    request_type: "cancel",
    status: "pending",
    requested_item_ids: selected.map((item) => item.id),
    reason: parsed.data.reason,
    estimated_refund: estimate.refund,
  });

  if (error) {
    if (error.code === "23505") {
      return fail("Sudah ada pengajuan pembatalan yang menunggu persetujuan.");
    }
    return fail("Pengajuan pembatalan gagal disimpan.");
  }

  await writeAudit({
    action: "booking.cancel_requested",
    entityType: "booking",
    entityId: booking.id,
    metadata: { items: selected.length, estimatedRefund: estimate.refund },
  });

  revalidatePath(`/pesanan/${booking.booking_code}`);
  revalidatePath("/admin/permintaan");
  return ok();
}

export async function submitRescheduleRequestAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const booking = await loadBookingForSession();
  if (!booking) return fail("Sesi pesanan telah berakhir. Silakan cek pesanan kembali.");

  const parsed = rescheduleRequestSchema.safeParse({
    bookingId: booking.id,
    startDate: text(formData, "startDate"),
    endDate: text(formData, "endDate"),
    destinationId: text(formData, "destinationId"),
    reason: text(formData, "reason"),
  });
  if (!parsed.success) {
    return fail("Periksa kembali data reschedule.", parsed.error.flatten().fieldErrors);
  }

  if (!["pending", "dp_paid", "awaiting_final_verification", "paid_full"].includes(booking.status)) {
    return fail("Pesanan dengan status ini tidak dapat dijadwalkan ulang.");
  }
  if (booking.reschedule_count >= 1) {
    return fail("Reschedule hanya dapat dilakukan satu kali per pesanan.");
  }
  if (daysUntilStart(booking.start_date, todayInJakarta()) < 7) {
    return fail("Reschedule hanya dapat diajukan maksimal H-7 sebelum keberangkatan.");
  }
  if (parsed.data.endDate < parsed.data.startDate) {
    return fail("Tanggal selesai tidak boleh sebelum tanggal mulai.", {
      endDate: ["Tanggal selesai tidak boleh sebelum tanggal mulai."],
    });
  }
  if (parsed.data.startDate < todayInJakarta()) {
    return fail("Tanggal baru tidak boleh di masa lalu.");
  }

  const supabase = createAdminClient();
  const activeItems = booking.booking_items.filter((item) => item.is_active);
  const busIds = activeItems.map((item) => item.bus_id);

  const availability = await checkUnitsAvailable(
    busIds,
    parsed.data.startDate,
    parsed.data.endDate,
    booking.id,
  );
  if (!availability.available) {
    return fail("Salah satu unit tidak tersedia pada tanggal baru. Pilih tanggal lain.");
  }

  const targetDestination = parsed.data.destinationId || booking.destination_id;
  const newDays = totalDays(parsed.data.startDate, parsed.data.endDate);

  const { data: destinationRow } = await supabase
    .from("destinations")
    .select("min_days, is_active")
    .eq("id", targetDestination)
    .maybeSingle();
  if (!destinationRow?.is_active) return fail("Tujuan baru tidak aktif atau tidak ditemukan.");
  if (newDays < Number(destinationRow.min_days ?? 1)) {
    return fail(`Durasi minimal untuk tujuan baru adalah ${destinationRow.min_days} hari.`);
  }

  const { data: priceRows } = await supabase
    .from("bus_destination_prices")
    .select("bus_id, price_per_day")
    .eq("destination_id", targetDestination)
    .in("bus_id", busIds);

  const priceMap = new Map(
    ((priceRows ?? []) as Array<{ bus_id: string; price_per_day: number }>).map((row) => [
      row.bus_id,
      Number(row.price_per_day),
    ]),
  );

  const missing = busIds.filter((id) => !priceMap.has(id));
  if (missing.length) {
    return fail("Tujuan baru belum memiliki harga untuk seluruh unit pada pesanan ini.");
  }

  const newTotal = activeItems.reduce(
    (sum, item) => sum + (priceMap.get(item.bus_id) ?? Number(item.price_per_day)) * newDays,
    0,
  );
  const priceDifference = Math.round((newTotal - Number(booking.total_price)) * 100) / 100;

  const { error } = await supabase.from("booking_requests").insert({
    booking_id: booking.id,
    request_type: "reschedule",
    status: "pending",
    requested_start_date: parsed.data.startDate,
    requested_end_date: parsed.data.endDate,
    requested_destination_id: targetDestination,
    requested_item_ids: activeItems.map((item) => item.id),
    reason: parsed.data.reason,
    price_difference: priceDifference,
  });

  if (error) {
    if (error.code === "23505") {
      return fail("Sudah ada pengajuan reschedule yang menunggu persetujuan.");
    }
    return fail("Pengajuan reschedule gagal disimpan.");
  }

  await writeAudit({
    action: "booking.reschedule_requested",
    entityType: "booking",
    entityId: booking.id,
    metadata: { priceDifference },
  });

  revalidatePath(`/pesanan/${booking.booking_code}`);
  revalidatePath("/admin/permintaan");
  return ok();
}
