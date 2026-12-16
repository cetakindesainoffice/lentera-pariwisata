import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  MapPin,
  Phone,
  Printer,
  User,
  Wallet,
  XCircle,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { daysUntilStart } from "@/lib/refund";
import {
  BOOKING_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_TYPE_LABEL,
  REFUND_STATUS_LABEL,
  REQUEST_STATUS_LABEL,
  REQUEST_TYPE_LABEL,
} from "@/lib/booking-status";
import { formatCurrency, formatDate, formatDateTime, formatTime, todayInJakarta } from "@/lib/format";
import {
  approveCancelRequestAction,
  approveDpPaymentAction,
  approveFinalPaymentAction,
  approveFullPaymentAction,
  approveRescheduleRequestAction,
  rejectRequestAction,
  updateBookingStatusAction,
} from "@/server/actions/admin";
import { Badge, Card, CardBody, CardHeader, StatusBadge } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import { ActionButton } from "@/components/admin/action-button";
import { RejectPaymentForm } from "@/components/admin/reject-payment-form";
import { CrewForm } from "@/components/admin/crew-form";
import { ExtraChargeForm } from "@/components/admin/extra-charge-form";
import { RequestDecisionForm } from "@/components/admin/request-decision-form";
import { RefundPaidForm } from "@/components/admin/refund-paid-form";
import { CancelBookingForm } from "@/components/admin/cancel-booking-form";
import { getSettings } from "@/lib/data";
import type { AuditLog, BookingRequest, BookingWithRelations } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminBookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const supabase = createAdminClient();
  const { data } = await supabase
    .from("bookings")
    .select("*, destinations(id, city_name, slug), booking_items(*, buses(id, name, plate_number, bus_type, capacity))")
    .eq("id", id)
    .maybeSingle();

  const booking = data as BookingWithRelations | null;
  if (!booking) notFound();

  const [{ data: requestsRaw }, { data: auditRaw }, settings] = await Promise.all([
    supabase.from("booking_requests").select("*").eq("booking_id", id).order("created_at", { ascending: false }),
    supabase
      .from("audit_logs")
      .select("*")
      .eq("entity_type", "booking")
      .eq("entity_id", id)
      .order("created_at", { ascending: false })
      .limit(30),
    getSettings(),
  ]);

  const requests = (requestsRaw ?? []) as BookingRequest[];
  const auditLogs = (auditRaw ?? []) as AuditLog[];

  const signed: Record<string, string | null> = {};
  for (const [key, path] of [
    ["dp", booking.dp_proof_url],
    ["final", booking.final_proof_url],
    ["refund", booking.refund_proof_url],
  ] as const) {
    if (!path) {
      signed[key] = null;
      continue;
    }
    const { data: url } = await supabase.storage.from("payment-proofs").createSignedUrl(path, 300);
    signed[key] = url?.signedUrl ?? null;
  }

  const today = todayInJakarta();
  const remaining = Math.max(0, Number(booking.total_price) - Number(booking.amount_paid));
  const activeItems = booking.booking_items.filter((item) => item.is_active);
  const canPrintSuratJalan = ["paid_full", "on_trip", "completed"].includes(booking.status);

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/pesanan" className="inline-flex items-center gap-1 text-xs text-ink-500 hover:text-brand-700">
          <ArrowLeft className="size-3.5" aria-hidden /> Kembali ke daftar pesanan
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-ink-900">{booking.booking_code}</h1>
              <StatusBadge status={booking.status} />
            </div>
            <p className="mt-0.5 text-sm text-ink-500">
              Dibuat {formatDateTime(booking.created_at)} · {booking.customer_name}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {booking.status !== "pending" ? (
              <a
                href={`/api/invoice/${booking.booking_code}`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass({ variant: "outline", size: "sm" })}
              >
                <FileText className="size-4" aria-hidden /> Invoice
              </a>
            ) : null}
            {booking.status === "paid_full" ? (
              <ActionButton
                action={updateBookingStatusAction.bind(null, booking.id, "on_trip")}
                label="Mulai perjalanan"
                variant="outline"
                successMessage="Status diubah menjadi sedang berjalan."
              />
            ) : null}
            {booking.status === "on_trip" ? (
              <ActionButton
                action={updateBookingStatusAction.bind(null, booking.id, "completed")}
                label="Selesaikan perjalanan"
                variant="outline"
                successMessage="Status diubah menjadi selesai."
              />
            ) : null}
            {["pending", "dp_paid", "awaiting_final_verification", "paid_full"].includes(
              booking.status,
            ) ? (
              <CancelBookingForm bookingId={booking.id} />
            ) : null}
          </div>
        </div>
      </div>

      {booking.status === "cancelled" ? (
        <Alert tone="danger" title="Pesanan dibatalkan">
          {booking.cancel_reason ?? "-"} · Refund {formatCurrency(booking.refund_amount)} (
          {REFUND_STATUS_LABEL[booking.refund_status]})
        </Alert>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Data pemesan & perjalanan" />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <User className="mt-0.5 size-4 text-brand-700" aria-hidden />
                <div>
                  <p className="text-xs text-ink-500">Pemesan</p>
                  <p className="text-sm font-medium text-ink-900">{booking.customer_name}</p>
                  {booking.institution_name ? (
                    <p className="text-xs text-ink-500">{booking.institution_name}</p>
                  ) : null}
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 size-4 text-brand-700" aria-hidden />
                <div>
                  <p className="text-xs text-ink-500">Kontak</p>
                  <a href={`https://wa.me/${booking.customer_phone.replace(/\D/g, "").replace(/^0/, "62")}`} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-brand-700 hover:underline">
                    {booking.customer_phone}
                  </a>
                  <p className="text-xs text-ink-500">{booking.customer_email}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 text-brand-700" aria-hidden />
                <div>
                  <p className="text-xs text-ink-500">Tujuan & penjemputan</p>
                  <p className="text-sm font-medium text-ink-900">{booking.destinations?.city_name}</p>
                  <p className="text-xs text-ink-500">{booking.pickup_location}</p>
                  {booking.pickup_time ? (
                    <p className="text-xs text-ink-500">{formatTime(booking.pickup_time)}</p>
                  ) : null}
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 size-4 text-brand-700" aria-hidden />
                <div>
                  <p className="text-xs text-ink-500">Periode</p>
                  <p className="text-sm font-medium text-ink-900">
                    {formatDate(booking.start_date)} – {formatDate(booking.end_date)}
                  </p>
                  <p className="text-xs text-ink-500">
                    {booking.total_days} hari · {booking.passenger_count} penumpang · H-
                    {Math.max(0, daysUntilStart(booking.start_date, today))}
                  </p>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Unit & kru" description={`${activeItems.length} unit aktif`} />
            <CardBody className="space-y-4">
              {booking.booking_items.map((item) => (
                <div key={item.id} className="rounded-lg border border-ink-200 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-ink-900">
                        {item.buses?.name}
                        {!item.is_active ? (
                          <Badge className="ml-2 bg-red-50 text-red-700 ring-red-200">Nonaktif</Badge>
                        ) : null}
                      </p>
                      <p className="text-xs text-ink-500">
                        {item.buses?.plate_number} · {item.total_days} hari ·{" "}
                        {formatCurrency(item.price_per_day)}/hari · subtotal {formatCurrency(item.subtotal)}
                      </p>
                    </div>
                    {canPrintSuratJalan && item.is_active && item.driver_name ? (
                      <a
                        href={`/api/surat-jalan/${item.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClass({ variant: "outline", size: "sm" })}
                      >
                        <Printer className="size-4" aria-hidden /> Surat jalan
                      </a>
                    ) : null}
                  </div>
                  {item.is_active ? (
                    <div className="mt-3">
                      <CrewForm
                        itemId={item.id}
                        driverName={item.driver_name}
                        driverPhone={item.driver_phone}
                        coDriverName={item.co_driver_name}
                      />
                    </div>
                  ) : null}
                </div>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Permintaan pelanggan" description="Pembatalan & reschedule" />
            {requests.length ? (
              <div className="divide-y divide-ink-100">
                {requests.map((request) => (
                  <div key={request.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink-900">
                        {REQUEST_TYPE_LABEL[request.request_type]}
                      </p>
                      <Badge
                        className={
                          request.status === "approved"
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                            : request.status === "rejected"
                              ? "bg-red-50 text-red-700 ring-red-200"
                              : "bg-amber-50 text-amber-800 ring-amber-200"
                        }
                      >
                        {REQUEST_STATUS_LABEL[request.status]}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-500">Diajukan {formatDateTime(request.created_at)}</p>
                    <p className="mt-1 text-sm text-ink-700">{request.reason}</p>

                    {request.request_type === "reschedule" && request.requested_start_date ? (
                      <p className="mt-1 text-xs text-ink-600">
                        Baru: {formatDate(request.requested_start_date)} – {formatDate(request.requested_end_date)} ·
                        selisih {formatCurrency(request.price_difference)}
                      </p>
                    ) : null}
                    {request.request_type === "cancel" ? (
                      <p className="mt-1 text-xs text-ink-600">
                        Estimasi refund {formatCurrency(request.estimated_refund)} · unit dibatalkan:{" "}
                        {request.requested_item_ids.length}
                      </p>
                    ) : null}

                    {request.status === "pending" ? (
                      <div className="mt-3">
                        <RequestDecisionForm
                          requestId={request.id}
                          approveAction={
                            request.request_type === "cancel"
                              ? approveCancelRequestAction
                              : approveRescheduleRequestAction
                          }
                          rejectAction={rejectRequestAction}
                          approveLabel={request.request_type === "cancel" ? "Setujui pembatalan" : "Setujui reschedule"}
                        />
                      </div>
                    ) : (
                      <>
                        {request.admin_note ? (
                          <p className="mt-2 rounded-md bg-ink-50 px-3 py-2 text-xs text-ink-600">
                            Catatan admin: {request.admin_note}
                          </p>
                        ) : null}
                        {request.status === "approved" && request.request_type === "cancel" ? (
                          <p className="mt-1 text-xs font-medium text-emerald-700">
                            Refund disetujui: {formatCurrency(request.approved_refund)}
                          </p>
                        ) : null}
                      </>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <CardBody>
                <p className="text-sm text-ink-500">Tidak ada permintaan.</p>
              </CardBody>
            )}
          </Card>

          <Card>
            <CardHeader title="Audit log" description="30 aktivitas terakhir untuk pesanan ini" />
            {auditLogs.length ? (
              <div className="divide-y divide-ink-100">
                {auditLogs.map((log) => (
                  <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-xs">
                    <span className="font-mono text-ink-700">{log.action}</span>
                    <span className="text-ink-500">{formatDateTime(log.created_at)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <CardBody>
                <p className="text-sm text-ink-500">Belum ada catatan audit.</p>
              </CardBody>
            )}
          </Card>
        </div>

        <aside className="space-y-5">
          <Card>
            <CardHeader title="Pembayaran" />
            <CardBody className="space-y-3">
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">Total</dt>
                  <dd className="font-semibold text-ink-900">{formatCurrency(booking.total_price)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">DP {booking.dp_percentage}%</dt>
                  <dd className="text-ink-700">{formatCurrency(booking.dp_amount)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">Dibayar</dt>
                  <dd className="text-ink-700">{formatCurrency(booking.amount_paid)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">Sisa</dt>
                  <dd className="font-semibold text-brand-700">{formatCurrency(remaining)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">Refund</dt>
                  <dd className="text-ink-700">
                    {formatCurrency(booking.refund_amount)} · {REFUND_STATUS_LABEL[booking.refund_status]}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">Skema</dt>
                  <dd className="text-ink-700">
                    {PAYMENT_TYPE_LABEL[booking.payment_type]} / {PAYMENT_METHOD_LABEL[booking.payment_method]}
                  </dd>
                </div>
              </dl>

              <div className="space-y-2 border-t border-ink-100 pt-3">
                {signed.dp ? (
                  <a href={signed.dp} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between rounded-md bg-ink-50 px-3 py-2 text-xs text-brand-700 hover:bg-brand-50">
                    <span>Bukti DP</span>
                    <span className="inline-flex items-center gap-1"><Download className="size-3.5" aria-hidden /> Lihat</span>
                  </a>
                ) : null}
                {signed.final ? (
                  <a href={signed.final} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between rounded-md bg-ink-50 px-3 py-2 text-xs text-brand-700 hover:bg-brand-50">
                    <span>Bukti pelunasan</span>
                    <span className="inline-flex items-center gap-1"><Download className="size-3.5" aria-hidden /> Lihat</span>
                  </a>
                ) : null}
                {signed.refund ? (
                  <a href={signed.refund} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between rounded-md bg-ink-50 px-3 py-2 text-xs text-brand-700 hover:bg-brand-50">
                    <span>Bukti refund</span>
                    <span className="inline-flex items-center gap-1"><Download className="size-3.5" aria-hidden /> Lihat</span>
                  </a>
                ) : null}
              </div>

              {booking.status === "pending" && booking.dp_proof_url ? (
                <div className="space-y-2 border-t border-ink-100 pt-3">
                  <ActionButton
                    action={approveDpPaymentAction.bind(null, booking.id)}
                    label="Approve DP"
                    variant="success"
                    className="[&>button]:w-full"
                    successMessage="DP disetujui."
                  />
                  <RejectPaymentForm bookingId={booking.id} kind="dp" />
                </div>
              ) : null}

              {["pending", "dp_paid"].includes(booking.status) ? (
                <div className="space-y-2 border-t border-ink-100 pt-3">
                  <ActionButton
                    action={approveFullPaymentAction.bind(null, booking.id)}
                    label="Approve pelunasan penuh"
                    variant="outline"
                    className="[&>button]:w-full"
                    successMessage="Pembayaran penuh disetujui."
                  />
                </div>
              ) : null}

              {booking.status === "awaiting_final_verification" ? (
                <div className="space-y-2 border-t border-ink-100 pt-3">
                  <ActionButton
                    action={approveFinalPaymentAction.bind(null, booking.id)}
                    label="Approve pelunasan"
                    variant="success"
                    className="[&>button]:w-full"
                    successMessage="Pelunasan disetujui."
                  />
                  <RejectPaymentForm bookingId={booking.id} kind="final" />
                </div>
              ) : null}

              {Number(booking.refund_amount) > 0 && booking.refund_status !== "paid" ? (
                <div className="border-t border-ink-100 pt-3">
                  <RefundPaidForm bookingId={booking.id} />
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Biaya tambahan" description="Menambah total & DP" />
            <CardBody>
              <ExtraChargeForm
                bookingId={booking.id}
                amount={Number(booking.extra_charge_amount)}
                note={booking.extra_charge_note}
              />
              {booking.extra_charge_note ? (
                <p className="mt-2 text-xs text-ink-500">Catatan saat ini: {booking.extra_charge_note}</p>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Catatan pesanan" />
            <CardBody>
              <p className="text-sm text-ink-600">{booking.notes ?? "Tidak ada catatan."}</p>
              <p className="mt-2 text-xs text-ink-500">
                Status: {BOOKING_STATUS_LABEL[booking.status]}
              </p>
              <p className="flex items-center gap-1 text-xs text-ink-500">
                <Wallet className="size-3.5" aria-hidden /> Refund SLA {settings.refund_sla_days} hari kerja
              </p>
            </CardBody>
          </Card>
        </aside>
      </div>

      {booking.status === "pending" && !booking.dp_proof_url ? (
        <Alert tone="warning" title="Menunggu bukti DP">
          Pesanan akan dibatalkan otomatis pada {formatDateTime(booking.dp_due_at)} bila pelanggan
          tidak mengunggah bukti.
        </Alert>
      ) : null}

      {booking.status === "completed" ? (
        <Alert tone="success" title="Perjalanan selesai">
          <span className="inline-flex items-center gap-1"><CheckCircle2 className="size-4" aria-hidden /> Pesanan telah selesai.</span>
        </Alert>
      ) : null}

      {booking.status === "cancelled" ? (
        <p className="flex items-center gap-1 text-xs text-ink-500">
          <XCircle className="size-3.5" aria-hidden /> Pesanan terminal, tidak dapat diaktifkan kembali.
        </p>
      ) : null}
    </div>
  );
}
