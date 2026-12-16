"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertAdmin, assertSuperAdmin } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { calcPartialRefund, calcRefund, daysUntilStart } from "@/lib/refund";
import { totalDays } from "@/lib/pricing";
import { checkUnitsAvailable } from "@/lib/availability";
import { todayInJakarta } from "@/lib/format";
import {
  bankAccountSchema,
  busSchema,
  cancelApproveSchema,
  cancelBookingSchema,
  crewSchema,
  destinationSchema,
  extraChargeSchema,
  priceSchema,
  profileUpdateSchema,
  rejectSchema,
  rescheduleApproveSchema,
  settingsSchema,
} from "@/lib/validations/admin";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import type { Booking, BookingItem, BookingRequest } from "@/types";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function bool(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

function num(value: unknown): number {
  return Number(value ?? 0) || 0;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function refreshAdminPaths(bookingId?: string) {
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/pesanan");
  revalidatePath("/admin/permintaan");
  revalidatePath("/admin/refund");
  revalidatePath("/admin/laporan");
  if (bookingId) revalidatePath(`/admin/pesanan/${bookingId}`);
}

async function getBooking(id: string): Promise<Booking | null> {
  const supabase = createAdminClient();
  const { data } = await supabase.from("bookings").select("*").eq("id", id).maybeSingle();
  return (data as Booking | null) ?? null;
}

/* ------------------------------------------------------------------ */
/* Verifikasi pembayaran                                               */
/* ------------------------------------------------------------------ */

export async function approveDpPaymentAction(bookingId: string): Promise<ActionResult> {
  const admin = await assertAdmin();
  const booking = await getBooking(bookingId);
  if (!booking) return fail("Pesanan tidak ditemukan.");
  if (booking.status !== "pending") return fail("Status pesanan tidak memungkinkan approve DP.");
  if (!booking.dp_proof_url) return fail("Pelanggan belum mengunggah bukti DP.");

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("bookings")
    .update({
      amount_paid: num(booking.dp_amount),
      status: "dp_paid",
      dp_verified_at: new Date().toISOString(),
      dp_verified_by: admin.id,
    })
    .eq("id", bookingId);

  if (error) return fail("Gagal menyetujui DP.");

  await writeAudit({
    actorId: admin.id,
    action: "payment.dp_approved",
    entityType: "booking",
    entityId: bookingId,
    metadata: { amount: booking.dp_amount },
  });
  refreshAdminPaths(bookingId);
  return ok();
}

export async function approveFullPaymentAction(bookingId: string): Promise<ActionResult> {
  const admin = await assertAdmin();
  const booking = await getBooking(bookingId);
  if (!booking) return fail("Pesanan tidak ditemukan.");
  if (!["pending", "dp_paid"].includes(booking.status)) {
    return fail("Status pesanan tidak memungkinkan approve pelunasan penuh.");
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("bookings")
    .update({
      amount_paid: Math.max(num(booking.amount_paid), num(booking.total_price)),
      status: "paid_full",
      final_verified_at: new Date().toISOString(),
      final_verified_by: admin.id,
    })
    .eq("id", bookingId);

  if (error) return fail("Gagal menyetujui pembayaran.");

  await writeAudit({
    actorId: admin.id,
    action: "payment.full_approved",
    entityType: "booking",
    entityId: bookingId,
  });
  refreshAdminPaths(bookingId);
  return ok();
}

export async function approveFinalPaymentAction(bookingId: string): Promise<ActionResult> {
  const admin = await assertAdmin();
  const booking = await getBooking(bookingId);
  if (!booking) return fail("Pesanan tidak ditemukan.");
  if (booking.status !== "awaiting_final_verification") {
    return fail("Bukti pelunasan belum diunggah atau sudah diverifikasi.");
  }
  if (!booking.final_proof_url) return fail("Pelanggan belum mengunggah bukti pelunasan.");

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("bookings")
    .update({
      amount_paid: Math.max(num(booking.amount_paid), num(booking.total_price)),
      status: "paid_full",
      final_verified_at: new Date().toISOString(),
      final_verified_by: admin.id,
    })
    .eq("id", bookingId);

  if (error) return fail("Gagal menyetujui pelunasan.");

  await writeAudit({
    actorId: admin.id,
    action: "payment.final_approved",
    entityType: "booking",
    entityId: bookingId,
  });
  refreshAdminPaths(bookingId);
  return ok();
}

export async function rejectPaymentAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await assertAdmin();
  const bookingId = text(formData, "bookingId");
  const kind = text(formData, "kind") === "final" ? "final" : "dp";
  const parsed = rejectSchema.safeParse({ id: bookingId, reason: text(formData, "reason") });
  if (!parsed.success) return fail("Alasan penolakan wajib diisi (min. 3 karakter).");

  const booking = await getBooking(bookingId);
  if (!booking) return fail("Pesanan tidak ditemukan.");

  const supabase = createAdminClient();
  const notePrefix = kind === "dp" ? "DP ditolak" : "Pelunasan ditolak";
  const patch: Record<string, unknown> = {
    notes: `${notePrefix}: ${parsed.data.reason}`,
  };

  if (kind === "dp") {
    if (booking.status !== "pending") return fail("Status pesanan tidak sesuai untuk menolak DP.");
    patch.dp_proof_url = null;
    patch.dp_uploaded_at = null;
  } else {
    if (booking.status !== "awaiting_final_verification")
      return fail("Status pesanan tidak sesuai untuk menolak pelunasan.");
    patch.status = "dp_paid";
    patch.final_proof_url = null;
    patch.final_uploaded_at = null;
  }

  const { error } = await supabase.from("bookings").update(patch).eq("id", bookingId);
  if (error) return fail("Gagal menolak pembayaran.");

  await writeAudit({
    actorId: admin.id,
    action: `payment.${kind}_rejected`,
    entityType: "booking",
    entityId: bookingId,
    metadata: { reason: parsed.data.reason },
  });
  refreshAdminPaths(bookingId);
  return ok();
}

/* ------------------------------------------------------------------ */
/* Operasional pesanan                                                 */
/* ------------------------------------------------------------------ */

export async function assignCrewAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await assertAdmin();
  const parsed = crewSchema.safeParse({
    itemId: text(formData, "itemId"),
    driverName: text(formData, "driverName"),
    driverPhone: text(formData, "driverPhone"),
    coDriverName: text(formData, "coDriverName"),
  });
  if (!parsed.success) return fail("Periksa kembali data kru.", parsed.error.flatten().fieldErrors);

  const supabase = createAdminClient();
  const { data: item } = await supabase
    .from("booking_items")
    .select("id, booking_id")
    .eq("id", parsed.data.itemId)
    .maybeSingle();
  if (!item) return fail("Unit tidak ditemukan.");

  const { error } = await supabase
    .from("booking_items")
    .update({
      driver_name: parsed.data.driverName,
      driver_phone: parsed.data.driverPhone || null,
      co_driver_name: parsed.data.coDriverName || null,
      assigned_at: new Date().toISOString(),
      assigned_by: admin.id,
    })
    .eq("id", parsed.data.itemId);

  if (error) return fail("Gagal menyimpan data kru.");

  await writeAudit({
    actorId: admin.id,
    action: "booking.crew_assigned",
    entityType: "booking_item",
    entityId: parsed.data.itemId,
    metadata: { driver: parsed.data.driverName },
  });
  refreshAdminPaths(item.booking_id as string);
  return ok();
}

export async function addExtraChargeAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await assertAdmin();
  const parsed = extraChargeSchema.safeParse({
    bookingId: text(formData, "bookingId"),
    amount: text(formData, "amount"),
    note: text(formData, "note"),
  });
  if (!parsed.success) return fail("Nominal biaya tambahan tidak valid.");

  const booking = await getBooking(parsed.data.bookingId);
  if (!booking) return fail("Pesanan tidak ditemukan.");

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("bookings")
    .update({
      extra_charge_amount: parsed.data.amount,
      extra_charge_note: parsed.data.note || null,
    })
    .eq("id", booking.id);

  if (error) return fail("Gagal menyimpan biaya tambahan.");

  const { error: recalcError } = await supabase.rpc("recalculate_booking_totals", {
    p_booking_id: booking.id,
  });
  if (recalcError) return fail("Biaya tersimpan, tetapi total gagal dihitung ulang.");

  await writeAudit({
    actorId: admin.id,
    action: "booking.extra_charge",
    entityType: "booking",
    entityId: booking.id,
    metadata: { amount: parsed.data.amount, note: parsed.data.note },
  });
  refreshAdminPaths(booking.id);
  return ok();
}

export async function updateBookingStatusAction(
  bookingId: string,
  status: "on_trip" | "completed",
): Promise<ActionResult> {
  const admin = await assertAdmin();
  const booking = await getBooking(bookingId);
  if (!booking) return fail("Pesanan tidak ditemukan.");

  const allowed =
    (status === "on_trip" && booking.status === "paid_full") ||
    (status === "completed" && booking.status === "on_trip");
  if (!allowed) return fail("Transisi status tidak diizinkan.");

  const supabase = createAdminClient();
  const { error } = await supabase.from("bookings").update({ status }).eq("id", bookingId);
  if (error) return fail("Gagal mengubah status.");

  await writeAudit({
    actorId: admin.id,
    action: `booking.status_${status}`,
    entityType: "booking",
    entityId: bookingId,
  });
  refreshAdminPaths(bookingId);
  return ok();
}

/**
 * Pembatalan langsung oleh admin (mis. pelanggan menghubungi via telepon).
 * Refund dihitung otomatis dengan aturan §6.3.4 dan dicatat sebagai refund
 * yang disetujui; transfer tetap dilakukan manual lalu ditandai di menu Refund.
 */
export async function cancelBookingAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await assertAdmin();
  const parsed = cancelBookingSchema.safeParse({
    bookingId: text(formData, "bookingId"),
    reason: text(formData, "reason"),
  });
  if (!parsed.success) {
    return fail("Periksa alasan pembatalan.", parsed.error.flatten().fieldErrors);
  }

  const booking = await getBooking(parsed.data.bookingId);
  if (!booking) return fail("Pesanan tidak ditemukan.");
  if (booking.status === "cancelled") return fail("Pesanan sudah dibatalkan.");
  if (booking.status === "on_trip" || booking.status === "completed") {
    return fail("Pesanan yang sudah berjalan tidak dapat dibatalkan.");
  }

  const { refund, penalty } = calcRefund({
    amountPaid: num(booking.amount_paid),
    dpAmount: num(booking.dp_amount),
    startDate: booking.start_date,
    today: todayInJakarta(),
  });

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("bookings")
    .update({
      status: "cancelled",
      cancelled_at: new Date().toISOString(),
      cancel_reason: parsed.data.reason,
      amount_paid: Math.max(0, round2(num(booking.amount_paid) - refund)),
      refund_amount: refund,
      refund_status: refund > 0 ? "approved" : "none",
    })
    .eq("id", booking.id);
  if (error) return fail("Gagal membatalkan pesanan.");

  await writeAudit({
    actorId: admin.id,
    action: "booking.cancel_manual",
    entityType: "booking",
    entityId: booking.id,
    metadata: { reason: parsed.data.reason, refund, penalty },
  });
  refreshAdminPaths(booking.id);
  return ok();
}

/* ------------------------------------------------------------------ */
/* Persetujuan permintaan batal / reschedule                           */
/* ------------------------------------------------------------------ */

export async function approveCancelRequestAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await assertAdmin();
  const parsed = cancelApproveSchema.safeParse({
    requestId: text(formData, "requestId"),
    adminNote: text(formData, "adminNote"),
  });
  if (!parsed.success) return fail("Permintaan tidak valid.");

  const supabase = createAdminClient();
  const { data: requestRow } = await supabase
    .from("booking_requests")
    .select("*")
    .eq("id", parsed.data.requestId)
    .maybeSingle();
  const request = requestRow as BookingRequest | null;
  if (!request) return fail("Permintaan tidak ditemukan.");
  if (request.status !== "pending") return fail("Permintaan sudah diproses.");
  if (request.request_type !== "cancel") return fail("Jenis permintaan tidak sesuai.");

  const booking = await getBooking(request.booking_id);
  if (!booking) return fail("Pesanan tidak ditemukan.");

  const { data: itemRows } = await supabase
    .from("booking_items")
    .select("*")
    .eq("booking_id", booking.id)
    .eq("is_active", true);
  const activeItems = (itemRows ?? []) as BookingItem[];

  const selected = activeItems.filter((item) => request.requested_item_ids.includes(item.id));
  if (!selected.length) return fail("Tidak ada unit aktif pada permintaan ini.");

  const fullCancel = selected.length === activeItems.length;
  const subtotalSelected = selected.reduce((sum, item) => sum + num(item.subtotal), 0);

  const refund = fullCancel
    ? calcRefund({
        amountPaid: num(booking.amount_paid),
        dpAmount: num(booking.dp_amount),
        startDate: booking.start_date,
        today: todayInJakarta(),
      }).refund
    : calcPartialRefund({
        amountPaid: num(booking.amount_paid),
        dpAmount: num(booking.dp_amount),
        totalPrice: num(booking.total_price),
        subtotalSelected,
        startDate: booking.start_date,
        today: todayInJakarta(),
      }).refund;

  const now = new Date().toISOString();

  // Nonaktifkan item terpilih (untuk pembatalan penuh, trigger juga akan melakukannya).
  if (!fullCancel) {
    const { error: itemError } = await supabase
      .from("booking_items")
      .update({ is_active: false })
      .in(
        "id",
        selected.map((item) => item.id),
      );
    if (itemError) return fail("Gagal menonaktifkan unit.");

    const { error: recalcError } = await supabase.rpc("recalculate_booking_totals", {
      p_booking_id: booking.id,
    });
    if (recalcError) return fail("Gagal menghitung ulang total pesanan.");
  }

  const { data: refreshed } = await supabase
    .from("bookings")
    .select("total_price, dp_amount")
    .eq("id", booking.id)
    .maybeSingle();

  const patch: Record<string, unknown> = {
    amount_paid: Math.max(0, round2(num(booking.amount_paid) - refund)),
    refund_amount: refund,
    refund_status: refund > 0 ? "approved" : "none",
    cancel_reason: request.reason,
  };

  if (fullCancel) {
    patch.status = "cancelled";
    patch.cancelled_at = now;
  } else {
    patch.total_price = num(refreshed?.total_price);
    patch.dp_amount = num(refreshed?.dp_amount);
  }

  const { error: bookingError } = await supabase.from("bookings").update(patch).eq("id", booking.id);
  if (bookingError) return fail("Gagal memperbarui pesanan.");

  const { error: requestError } = await supabase
    .from("booking_requests")
    .update({
      status: "approved",
      approved_refund: refund,
      admin_note: parsed.data.adminNote || null,
      reviewed_by: admin.id,
      reviewed_at: now,
    })
    .eq("id", request.id);
  if (requestError) return fail("Refund tersimpan, tetapi status permintaan gagal diperbarui.");

  await writeAudit({
    actorId: admin.id,
    action: "booking.cancel_approved",
    entityType: "booking",
    entityId: booking.id,
    metadata: { refund, fullCancel, items: selected.length },
  });
  refreshAdminPaths(booking.id);
  return ok();
}

export async function approveRescheduleRequestAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await assertAdmin();
  const parsed = rescheduleApproveSchema.safeParse({
    requestId: text(formData, "requestId"),
    adminNote: text(formData, "adminNote"),
  });
  if (!parsed.success) return fail("Permintaan tidak valid.");

  const supabase = createAdminClient();
  const { data: requestRow } = await supabase
    .from("booking_requests")
    .select("*")
    .eq("id", parsed.data.requestId)
    .maybeSingle();
  const request = requestRow as BookingRequest | null;
  if (!request) return fail("Permintaan tidak ditemukan.");
  if (request.status !== "pending") return fail("Permintaan sudah diproses.");
  if (request.request_type !== "reschedule") return fail("Jenis permintaan tidak sesuai.");
  if (!request.requested_start_date || !request.requested_end_date) {
    return fail("Tanggal baru tidak lengkap.");
  }

  const booking = await getBooking(request.booking_id);
  if (!booking) return fail("Pesanan tidak ditemukan.");
  if (booking.reschedule_count >= 1) return fail("Pesanan sudah pernah di-reschedule.");
  if (daysUntilStart(booking.start_date, todayInJakarta()) < 7) {
    return fail("Reschedule sudah melewati batas H-7.");
  }

  const newStart = request.requested_start_date;
  const newEnd = request.requested_end_date;
  const newDestination = request.requested_destination_id ?? booking.destination_id;

  if (newStart < todayInJakarta()) return fail("Tanggal baru tidak boleh di masa lalu.");

  const { data: destinationRow } = await supabase
    .from("destinations")
    .select("min_days, is_active")
    .eq("id", newDestination)
    .maybeSingle();
  if (!destinationRow?.is_active) return fail("Tujuan baru tidak aktif atau tidak ditemukan.");

  const newDays = totalDays(newStart, newEnd);
  if (newDays < Number(destinationRow.min_days ?? 1)) {
    return fail(`Durasi minimal untuk tujuan baru adalah ${destinationRow.min_days} hari.`);
  }

  const { data: itemRows } = await supabase
    .from("booking_items")
    .select("id, bus_id, price_per_day")
    .eq("booking_id", booking.id)
    .eq("is_active", true);
  const items = (itemRows ?? []) as Array<Pick<BookingItem, "id" | "bus_id" | "price_per_day">>;
  if (!items.length) return fail("Pesanan tidak memiliki unit aktif.");

  const availability = await checkUnitsAvailable(
    items.map((item) => item.bus_id),
    newStart,
    newEnd,
    booking.id,
  );
  if (!availability.available) return fail("Unit tidak tersedia pada tanggal baru.");

  const { data: priceRows } = await supabase
    .from("bus_destination_prices")
    .select("bus_id, price_per_day")
    .eq("destination_id", newDestination)
    .in(
      "bus_id",
      items.map((item) => item.bus_id),
    );

  const priceMap = new Map(
    ((priceRows ?? []) as Array<{ bus_id: string; price_per_day: number }>).map((row) => [
      row.bus_id,
      num(row.price_per_day),
    ]),
  );
  if (items.some((item) => !priceMap.has(item.bus_id))) {
    return fail("Harga tujuan baru belum lengkap untuk seluruh unit.");
  }

  const { error: bookingError } = await supabase
    .from("bookings")
    .update({
      start_date: newStart,
      end_date: newEnd,
      destination_id: newDestination,
      reschedule_count: num(booking.reschedule_count) + 1,
    })
    .eq("id", booking.id);
  if (bookingError) {
    if (bookingError.code === "23P01") return fail("Unit bentrok pada tanggal baru.");
    return fail("Gagal memperbarui tanggal pesanan.");
  }

  for (const item of items) {
    await supabase
      .from("booking_items")
      .update({ price_per_day: priceMap.get(item.bus_id) ?? num(item.price_per_day) })
      .eq("id", item.id);
  }

  const { error: recalcError } = await supabase.rpc("recalculate_booking_totals", {
    p_booking_id: booking.id,
  });
  if (recalcError) return fail("Tanggal tersimpan, tetapi total gagal dihitung ulang.");

  await supabase
    .from("booking_requests")
    .update({
      status: "approved",
      admin_note: parsed.data.adminNote || null,
      reviewed_by: admin.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", request.id);

  await writeAudit({
    actorId: admin.id,
    action: "booking.reschedule_approved",
    entityType: "booking",
    entityId: booking.id,
    metadata: { newStart, newEnd, priceDifference: request.price_difference },
  });
  refreshAdminPaths(booking.id);
  return ok();
}

export async function rejectRequestAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await assertAdmin();
  const parsed = rejectSchema.safeParse({
    id: text(formData, "requestId"),
    reason: text(formData, "reason"),
  });
  if (!parsed.success) return fail("Alasan penolakan wajib diisi.");
  const { data: req } = await createAdminClient()
    .from("booking_requests")
    .select("id, status")
    .eq("id", parsed.data.id)
    .maybeSingle();
  if (!req) return fail("Permintaan tidak ditemukan.");
  if (req.status !== "pending") return fail("Permintaan sudah diproses.");

  const { error } = await createAdminClient()
    .from("booking_requests")
    .update({
      status: "rejected",
      admin_note: parsed.data.reason,
      reviewed_by: admin.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.id);
  if (error) return fail("Gagal menolak permintaan.");

  await writeAudit({
    actorId: admin.id,
    action: "booking.request_rejected",
    entityType: "booking_request",
    entityId: parsed.data.id,
    metadata: { reason: parsed.data.reason },
  });
  refreshAdminPaths();
  return ok();
}

export async function markRefundPaidAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await assertAdmin();
  const bookingId = text(formData, "bookingId");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Unggah bukti transfer refund.");
  if (file.size > 5 * 1024 * 1024) return fail("Ukuran berkas maksimal 5 MB.");
  const extensionMap: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "application/pdf": "pdf",
  };
  const extension = extensionMap[file.type];
  if (!extension) return fail("Format berkas harus JPG, PNG, atau PDF.");

  const booking = await getBooking(bookingId);
  if (!booking) return fail("Pesanan tidak ditemukan.");
  if (num(booking.refund_amount) <= 0) return fail("Tidak ada refund untuk pesanan ini.");

  const supabase = createAdminClient();
  const path = `${booking.booking_code}/refund-${Date.now()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from("payment-proofs")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) return fail("Bukti refund gagal diunggah.");

  const { error } = await supabase
    .from("bookings")
    .update({
      refund_status: "paid",
      refund_proof_url: path,
      refund_paid_at: new Date().toISOString(),
    })
    .eq("id", booking.id);
  if (error) return fail("Gagal menandai refund sebagai sudah ditransfer.");

  await writeAudit({
    actorId: admin.id,
    action: "refund.marked_paid",
    entityType: "booking",
    entityId: booking.id,
    metadata: { amount: booking.refund_amount, path },
  });
  refreshAdminPaths(booking.id);
  return ok();
}

/* ------------------------------------------------------------------ */
/* Master data                                                         */
/* ------------------------------------------------------------------ */

export async function saveBusAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await assertAdmin();
  const parsed = busSchema.safeParse({
    id: text(formData, "id"),
    name: text(formData, "name"),
    slug: text(formData, "slug"),
    plateNumber: text(formData, "plateNumber"),
    busType: text(formData, "busType"),
    capacity: text(formData, "capacity"),
    facilities: text(formData, "facilities"),
    description: text(formData, "description"),
    operationalStatus: text(formData, "operationalStatus") || "available",
    isActive: bool(formData, "isActive"),
  });
  if (!parsed.success) {
    return fail("Periksa kembali data unit.", parsed.error.flatten().fieldErrors);
  }

  const facilities = parsed.data.facilities
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const payload = {
    name: parsed.data.name,
    slug: parsed.data.slug,
    plate_number: parsed.data.plateNumber.toUpperCase(),
    bus_type: parsed.data.busType || null,
    capacity: parsed.data.capacity,
    facilities,
    description: parsed.data.description || null,
    operational_status: parsed.data.operationalStatus,
    is_active: parsed.data.isActive,
  };

  const supabase = createAdminClient();
  const isUpdate = Boolean(parsed.data.id);
  const { error } = isUpdate
    ? await supabase.from("buses").update(payload).eq("id", parsed.data.id)
    : await supabase.from("buses").insert(payload);

  if (error) {
    if (error.code === "23505") return fail("Plat nomor atau slug sudah digunakan.");
    return fail("Gagal menyimpan data unit.");
  }

  await writeAudit({
    actorId: admin.id,
    action: isUpdate ? "bus.updated" : "bus.created",
    entityType: "bus",
    entityId: parsed.data.id || null,
    metadata: { name: parsed.data.name },
  });
  revalidatePath("/admin/armada");
  revalidatePath("/");
  return ok();
}

export async function deleteBusAction(busId: string): Promise<ActionResult> {
  const admin = await assertAdmin();
  const supabase = createAdminClient();

  const { count } = await supabase
    .from("booking_items")
    .select("id", { count: "exact", head: true })
    .eq("bus_id", busId)
    .eq("is_active", true);
  if ((count ?? 0) > 0) return fail("Unit masih memiliki pesanan aktif; nonaktifkan saja.");

  const { error } = await supabase.from("buses").delete().eq("id", busId);
  if (error) return fail("Gagal menghapus unit.");

  await writeAudit({
    actorId: admin.id,
    action: "bus.deleted",
    entityType: "bus",
    entityId: busId,
  });
  revalidatePath("/admin/armada");
  return ok();
}

export async function uploadBusImageAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await assertAdmin();
  const busId = text(formData, "busId");
  const file = formData.get("file");
  const isPrimary = bool(formData, "isPrimary");

  if (!(file instanceof File) || file.size === 0) return fail("Pilih foto unit.");
  if (file.size > 5 * 1024 * 1024) return fail("Ukuran foto maksimal 5 MB.");
  const extensionMap: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
  const extension = extensionMap[file.type];
  if (!extension) return fail("Format foto harus JPG, PNG, atau WebP.");

  const supabase = createAdminClient();
  const path = `bus/${busId}/${Date.now()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from("bus-images")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) return fail("Foto gagal diunggah.");

  const { data: publicUrl } = supabase.storage.from("bus-images").getPublicUrl(path);

  if (isPrimary) {
    await supabase.from("bus_images").update({ is_primary: false }).eq("bus_id", busId);
  }

  const { error } = await supabase.from("bus_images").insert({
    bus_id: busId,
    image_url: publicUrl.publicUrl,
    alt_text: text(formData, "altText") || null,
    is_primary: isPrimary,
    sort_order: 0,
  });
  if (error) return fail("Foto terunggah, tetapi data galeri gagal disimpan.");

  await writeAudit({
    actorId: admin.id,
    action: "bus.image_uploaded",
    entityType: "bus",
    entityId: busId,
  });
  revalidatePath(`/admin/armada/${busId}`);
  return ok();
}

export async function deleteBusImageAction(imageId: string): Promise<ActionResult> {
  await assertAdmin();
  const supabase = createAdminClient();
  const { data: image } = await supabase
    .from("bus_images")
    .select("id, bus_id, image_url")
    .eq("id", imageId)
    .maybeSingle();
  if (!image) return fail("Foto tidak ditemukan.");

  const { error } = await supabase.from("bus_images").delete().eq("id", imageId);
  if (error) return fail("Gagal menghapus foto.");

  const marker = "/storage/v1/object/public/bus-images/";
  const url = String(image.image_url ?? "");
  if (url.includes(marker)) {
    await supabase.storage.from("bus-images").remove([url.split(marker)[1]!]);
  }

  revalidatePath(`/admin/armada/${image.bus_id}`);
  return ok();
}

export async function saveDestinationAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await assertAdmin();
  const parsed = destinationSchema.safeParse({
    id: text(formData, "id"),
    cityName: text(formData, "cityName"),
    slug: text(formData, "slug"),
    province: text(formData, "province"),
    description: text(formData, "description"),
    minDays: text(formData, "minDays"),
    isActive: bool(formData, "isActive"),
  });
  if (!parsed.success) {
    return fail("Periksa kembali data tujuan.", parsed.error.flatten().fieldErrors);
  }

  const payload = {
    city_name: parsed.data.cityName,
    slug: parsed.data.slug,
    province: parsed.data.province || null,
    description: parsed.data.description || null,
    min_days: parsed.data.minDays,
    is_active: parsed.data.isActive,
  };

  const supabase = createAdminClient();
  const isUpdate = Boolean(parsed.data.id);
  const { error } = isUpdate
    ? await supabase.from("destinations").update(payload).eq("id", parsed.data.id)
    : await supabase.from("destinations").insert(payload);

  if (error) {
    if (error.code === "23505") return fail("Nama kota atau slug sudah digunakan.");
    return fail("Gagal menyimpan tujuan.");
  }

  await writeAudit({
    actorId: admin.id,
    action: isUpdate ? "destination.updated" : "destination.created",
    entityType: "destination",
    entityId: parsed.data.id || null,
    metadata: { city: parsed.data.cityName },
  });
  revalidatePath("/admin/tujuan");
  revalidatePath("/");
  return ok();
}

export async function savePriceAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await assertAdmin();
  const parsed = priceSchema.safeParse({
    busId: text(formData, "busId"),
    destinationId: text(formData, "destinationId"),
    pricePerDay: text(formData, "pricePerDay"),
  });
  if (!parsed.success) return fail("Harga tidak valid.");

  const supabase = createAdminClient();
  const { error } = await supabase.from("bus_destination_prices").upsert(
    {
      bus_id: parsed.data.busId,
      destination_id: parsed.data.destinationId,
      price_per_day: parsed.data.pricePerDay,
    },
    { onConflict: "bus_id,destination_id" },
  );
  if (error) return fail("Gagal menyimpan harga.");

  await writeAudit({
    actorId: admin.id,
    action: "price.upserted",
    entityType: "bus_destination_price",
    entityId: null,
    metadata: { ...parsed.data },
  });
  revalidatePath("/admin/harga");
  revalidatePath("/");
  return ok();
}

export async function deletePriceAction(priceId: string): Promise<ActionResult> {
  await assertAdmin();
  const { error } = await createAdminClient()
    .from("bus_destination_prices")
    .delete()
    .eq("id", priceId);
  if (error) return fail("Gagal menghapus harga.");
  revalidatePath("/admin/harga");
  return ok();
}

export async function saveSettingsAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await assertSuperAdmin();
  const parsed = settingsSchema.safeParse({
    companyName: text(formData, "companyName"),
    legalName: text(formData, "legalName"),
    address: text(formData, "address"),
    phone: text(formData, "phone"),
    whatsapp: text(formData, "whatsapp"),
    email: text(formData, "email"),
    logoUrl: text(formData, "logoUrl"),
    qrisImageUrl: text(formData, "qrisImageUrl"),
    termsVersion: text(formData, "termsVersion") || "1.1",
    dpPercentage: text(formData, "dpPercentage"),
    dpDueHours: text(formData, "dpDueHours"),
    refundSlaDays: text(formData, "refundSlaDays"),
  });
  if (!parsed.success) {
    return fail("Periksa kembali pengaturan.", parsed.error.flatten().fieldErrors);
  }

  const { error } = await createAdminClient()
    .from("app_settings")
    .update({
      company_name: parsed.data.companyName,
      legal_name: parsed.data.legalName || null,
      address: parsed.data.address || null,
      phone: parsed.data.phone || null,
      whatsapp: parsed.data.whatsapp || null,
      email: parsed.data.email || null,
      logo_url: parsed.data.logoUrl || null,
      qris_image_url: parsed.data.qrisImageUrl || null,
      terms_version: parsed.data.termsVersion,
      dp_percentage: parsed.data.dpPercentage,
      dp_due_hours: parsed.data.dpDueHours,
      refund_sla_days: parsed.data.refundSlaDays,
    })
    .eq("id", 1);

  if (error) return fail("Gagal menyimpan pengaturan.");

  await writeAudit({
    actorId: admin.id,
    action: "settings.updated",
    entityType: "app_settings",
    entityId: null,
    metadata: { dpPercentage: parsed.data.dpPercentage },
  });
  revalidatePath("/admin/pengaturan");
  revalidatePath("/");
  return ok();
}

export async function saveBankAccountAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await assertSuperAdmin();
  const parsed = bankAccountSchema.safeParse({
    id: text(formData, "id"),
    bankName: text(formData, "bankName"),
    accountNumber: text(formData, "accountNumber"),
    accountHolder: text(formData, "accountHolder"),
    isActive: bool(formData, "isActive"),
    sortOrder: text(formData, "sortOrder") || "0",
  });
  if (!parsed.success) {
    return fail("Periksa kembali data rekening.", parsed.error.flatten().fieldErrors);
  }

  const payload = {
    bank_name: parsed.data.bankName,
    account_number: parsed.data.accountNumber,
    account_holder: parsed.data.accountHolder,
    is_active: parsed.data.isActive,
    sort_order: parsed.data.sortOrder,
  };

  const supabase = createAdminClient();
  const isUpdate = Boolean(parsed.data.id);
  const { error } = isUpdate
    ? await supabase.from("bank_accounts").update(payload).eq("id", parsed.data.id)
    : await supabase.from("bank_accounts").insert(payload);
  if (error) return fail("Gagal menyimpan rekening.");

  await writeAudit({
    actorId: admin.id,
    action: isUpdate ? "bank_account.updated" : "bank_account.created",
    entityType: "bank_account",
    entityId: parsed.data.id || null,
    metadata: { bank: parsed.data.bankName },
  });
  revalidatePath("/admin/pengaturan");
  return ok();
}

export async function deleteBankAccountAction(id: string): Promise<ActionResult> {
  await assertSuperAdmin();
  const { error } = await createAdminClient().from("bank_accounts").delete().eq("id", id);
  if (error) return fail("Gagal menghapus rekening.");
  revalidatePath("/admin/pengaturan");
  return ok();
}

/* ------------------------------------------------------------------ */
/* Manajemen akun admin (Super Admin)                                  */
/* ------------------------------------------------------------------ */

export async function updateProfileAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await assertSuperAdmin();
  const parsed = profileUpdateSchema.safeParse({
    profileId: text(formData, "profileId"),
    role: text(formData, "role"),
    isActive: bool(formData, "isActive"),
  });
  if (!parsed.success) return fail("Data akun tidak valid.");
  if (parsed.data.profileId === admin.id) {
    return fail("Anda tidak dapat mengubah peran atau status akun sendiri.");
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("profiles")
    .update({ role: parsed.data.role, is_active: parsed.data.isActive })
    .eq("id", parsed.data.profileId);
  if (error) return fail("Gagal memperbarui akun admin.");

  await writeAudit({
    actorId: admin.id,
    action: "profile.updated",
    entityType: "profile",
    entityId: parsed.data.profileId,
    metadata: { role: parsed.data.role, isActive: parsed.data.isActive },
  });
  revalidatePath("/admin/pengaturan");
  return ok();
}

