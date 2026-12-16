import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Banknote,
  Calendar,
  Check,
  CircleCheck,
  Clock,
  Download,
  FileText,
  History,
  Info,
  LogOut,
  MapPin,
  Phone,
  QrCode,
  ShieldCheck,
  Truck,
  Users,
  XCircle,
} from "lucide-react";
import { getBookingSessionId } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { getBankAccounts, getSettings } from "@/lib/data";
import { daysUntilStart } from "@/lib/refund";
import {
  canRequestCancel,
  canRequestReschedule,
  PAYMENT_METHOD_LABEL,
  PAYMENT_TYPE_LABEL,
  REFUND_STATUS_LABEL,
  REQUEST_STATUS_LABEL,
  REQUEST_TYPE_LABEL,
  BOOKING_STATUS_LABEL,
} from "@/lib/booking-status";
import { formatCurrency, formatDate, formatDateTime, formatTime, todayInJakarta } from "@/lib/format";
import { logoutBookingSessionAction } from "@/server/actions/public";
import { Badge, Card, CardBody, CardHeader, StatusBadge } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import { UploadProofForm } from "@/components/public/upload-proof-form";
import { CancelRequestForm } from "@/components/public/cancel-request-form";
import { RescheduleRequestForm } from "@/components/public/reschedule-request-form";
import { CopyButton } from "@/components/public/copy-button";
import { ClearCartOnMount } from "@/components/public/clear-cart";
import type { BookingRequest, BookingStatus, BookingWithRelations } from "@/types";

export const dynamic = "force-dynamic";

type Params = Promise<{ code: string }>;
type Search = Promise<{ baru?: string }>;

const STEPS: Array<{ status: BookingStatus; label: string; description: string }> = [
  { status: "pending", label: "Pesanan dibuat", description: "Menunggu pembayaran DP / lunas" },
  { status: "dp_paid", label: "DP terverifikasi", description: "Jadwal unit terkunci" },
  { status: "awaiting_final_verification", label: "Bukti pelunasan diunggah", description: "Menunggu verifikasi admin" },
  { status: "paid_full", label: "Lunas", description: "Surat jalan dapat diterbitkan" },
  { status: "on_trip", label: "Sedang berjalan", description: "Perjalanan berlangsung" },
  { status: "completed", label: "Selesai", description: "Perjalanan selesai" },
];

function Timeline({ status }: { status: BookingStatus }) {
  if (status === "cancelled") return null;
  const currentIndex = STEPS.findIndex((step) => step.status === status);

  return (
    <ol className="space-y-0">
      {STEPS.map((step, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;
        return (
          <li key={step.status} className="relative flex gap-3 pb-5 last:pb-0">
            {index < STEPS.length - 1 ? (
              <span
                className={`absolute left-[11px] top-6 h-full w-0.5 ${done ? "bg-brand-500" : "bg-ink-200"}`}
                aria-hidden
              />
            ) : null}
            <span
              className={`relative z-10 mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${
                done
                  ? "bg-brand-600 text-white"
                  : active
                    ? "bg-brand-100 text-brand-800 ring-2 ring-brand-600"
                    : "bg-ink-100 text-ink-400"
              }`}
            >
              {done ? <Check className="size-3.5" aria-hidden /> : index + 1}
            </span>
            <div className="min-w-0">
              <p className={`text-sm font-medium ${active ? "text-ink-900" : done ? "text-ink-700" : "text-ink-400"}`}>
                {step.label}
              </p>
              <p className="text-xs text-ink-500">{step.description}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const { code } = await params;
  const { baru } = await searchParams;

  const sessionId = await getBookingSessionId();
  if (!sessionId) redirect("/cek-pesanan");

  const supabase = createAdminClient();
  const { data } = await supabase
    .from("bookings")
    .select("*, destinations(id, city_name, slug, min_days), booking_items(*, buses(id, name, plate_number, bus_type, capacity))")
    .eq("booking_code", code.toUpperCase())
    .maybeSingle();

  const booking = data as BookingWithRelations | null;
  if (!booking || booking.id !== sessionId) redirect("/cek-pesanan");

  const [{ data: requestRows }, settings, banks] = await Promise.all([
    supabase
      .from("booking_requests")
      .select("*")
      .eq("booking_id", booking.id)
      .order("created_at", { ascending: false }),
    getSettings(),
    getBankAccounts(),
  ]);

  const requests = (requestRows ?? []) as BookingRequest[];
  const activeItems = booking.booking_items.filter((item) => item.is_active);
  const today = todayInJakarta();
  const daysToStart = daysUntilStart(booking.start_date, today);
  const remaining = Math.max(0, Number(booking.total_price) - Number(booking.amount_paid));
  const paymentRejection = booking.notes?.match(/^(DP|Pelunasan) ditolak:\s*(.+)$/);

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

  // Matriks harga untuk opsi reschedule.
  const busIds = activeItems.map((item) => item.bus_id);
  const { data: priceRows } = busIds.length
    ? await supabase
        .from("bus_destination_prices")
        .select("bus_id, destination_id, price_per_day, destinations!inner(id, city_name, min_days, is_active)")
        .in("bus_id", busIds)
    : { data: [] as Array<Record<string, unknown>> };

  const destinationMap = new Map<string, { id: string; name: string; minDays: number; total: number }>();
  for (const row of (priceRows ?? []) as Array<{
    bus_id: string;
    destination_id: string;
    price_per_day: number;
    destinations: { id: string; city_name: string; min_days: number; is_active: boolean };
  }>) {
    if (!row.destinations?.is_active) continue;
    const entry = destinationMap.get(row.destination_id) ?? {
      id: row.destination_id,
      name: row.destinations.city_name,
      minDays: row.destinations.min_days,
      total: 0,
    };
    entry.total += Number(row.price_per_day);
    destinationMap.set(row.destination_id, entry);
  }
  const rescheduleOptions = Array.from(destinationMap.values())
    .filter((entry) => entry.total > 0)
    .map((entry) => ({ id: entry.id, name: entry.name, totalPerDay: entry.total, minDays: entry.minDays }));

  const canCancel = canRequestCancel(booking.status) && daysToStart >= 0;
  const canReschedule = canRequestReschedule(booking.status) && daysToStart >= 0;
  const pendingCancel = requests.some((request) => request.request_type === "cancel" && request.status === "pending");
  const pendingReschedule = requests.some(
    (request) => request.request_type === "reschedule" && request.status === "pending",
  );

  return (
    <div className="container-page py-8">
      {baru === "1" ? <ClearCartOnMount /> : null}

      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
        <Link href="/" className="hover:text-brand-700">Beranda</Link>
        <span>/</span>
        <span className="font-medium text-ink-700">Pesanan {booking.booking_code}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-ink-900">{booking.booking_code}</h1>
            <StatusBadge status={booking.status} />
          </div>
          <p className="mt-1 text-sm text-ink-500">
            Dibuat {formatDateTime(booking.created_at)} · {booking.destinations?.city_name}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {booking.status !== "pending" && booking.status !== "cancelled" ? (
            <a
              href={`/api/invoice/${booking.booking_code}`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass({ variant: "outline", size: "sm" })}
            >
              <Download className="size-4" aria-hidden />
              Invoice
            </a>
          ) : null}
          <form action={logoutBookingSessionAction}>
            <Button type="submit" variant="ghost" size="sm">
              <LogOut className="size-4" aria-hidden />
              Keluar
            </Button>
          </form>
        </div>
      </div>

      {baru === "1" ? (
        <div className="mt-5">
          <Alert tone="success" title="Pesanan berhasil dibuat">
            Segera lakukan pembayaran {Number(booking.dp_amount) === Number(booking.total_price) ? "lunas" : "DP"}{" "}
            sebelum {formatDateTime(booking.dp_due_at)} agar pesanan tidak dibatalkan otomatis.
          </Alert>
        </div>
      ) : null}

      {booking.status === "cancelled" ? (
        <div className="mt-5">
          <Alert tone="danger" title="Pesanan dibatalkan">
            {booking.cancel_reason ?? "Pesanan telah dibatalkan."}
            {Number(booking.refund_amount) > 0 ? (
              <p className="mt-1">
                Refund {formatCurrency(booking.refund_amount)} · status:{" "}
                {REFUND_STATUS_LABEL[booking.refund_status]}
              </p>
            ) : (
              <p className="mt-1">Tidak ada refund untuk pesanan ini.</p>
            )}
          </Alert>
        </div>
      ) : null}

      {pendingCancel || pendingReschedule ? (
        <div className="mt-5">
          <Alert tone="info" title="Ada pengajuan yang menunggu persetujuan">
            {pendingCancel ? "Pembatalan" : ""}
            {pendingCancel && pendingReschedule ? " dan " : ""}
            {pendingReschedule ? "Reschedule" : ""} sedang ditinjau admin. Status pesanan belum berubah.
          </Alert>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Ringkasan perjalanan" />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 text-brand-700" aria-hidden />
                <div>
                  <p className="text-xs text-ink-500">Tujuan</p>
                  <p className="text-sm font-medium text-ink-900">{booking.destinations?.city_name}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 size-4 text-brand-700" aria-hidden />
                <div>
                  <p className="text-xs text-ink-500">Tanggal</p>
                  <p className="text-sm font-medium text-ink-900">
                    {formatDate(booking.start_date)} – {formatDate(booking.end_date)}
                  </p>
                  <p className="text-xs text-ink-500">{booking.total_days} hari</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Users className="mt-0.5 size-4 text-brand-700" aria-hidden />
                <div>
                  <p className="text-xs text-ink-500">Penumpang</p>
                  <p className="text-sm font-medium text-ink-900">{booking.passenger_count} orang</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Truck className="mt-0.5 size-4 text-brand-700" aria-hidden />
                <div>
                  <p className="text-xs text-ink-500">Penjemputan</p>
                  <p className="text-sm font-medium text-ink-900">{booking.pickup_location}</p>
                  {booking.pickup_time ? (
                    <p className="text-xs text-ink-500">{formatTime(booking.pickup_time)}</p>
                  ) : null}
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 size-4 text-brand-700" aria-hidden />
                <div>
                  <p className="text-xs text-ink-500">Pemesan</p>
                  <p className="text-sm font-medium text-ink-900">{booking.customer_name}</p>
                  <p className="text-xs text-ink-500">{booking.customer_phone}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Banknote className="mt-0.5 size-4 text-brand-700" aria-hidden />
                <div>
                  <p className="text-xs text-ink-500">Skema pembayaran</p>
                  <p className="text-sm font-medium text-ink-900">
                    {PAYMENT_TYPE_LABEL[booking.payment_type]} · {PAYMENT_METHOD_LABEL[booking.payment_method]}
                  </p>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Unit & harga" description={`${activeItems.length} unit aktif`} />
            <div className="divide-y divide-ink-100">
              {booking.booking_items.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <p className="text-sm font-semibold text-ink-900">
                      {item.buses?.name ?? "Unit"}
                      {!item.is_active ? (
                        <Badge className="ml-2 bg-red-50 text-red-700 ring-red-200">Dibatalkan</Badge>
                      ) : null}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-500">
                      {item.buses?.plate_number} · {item.total_days} hari ·{" "}
                      {formatCurrency(item.price_per_day)}/hari
                    </p>
                    {item.driver_name ? (
                      <p className="mt-1 text-xs text-ink-600">
                        Supir: {item.driver_name}
                        {item.driver_phone ? ` · ${item.driver_phone}` : ""}
                        {item.co_driver_name ? ` · Kernet: ${item.co_driver_name}` : ""}
                      </p>
                    ) : null}
                  </div>
                  <p className="text-sm font-semibold text-ink-900">{formatCurrency(item.subtotal)}</p>
                </div>
              ))}
            </div>
            <CardBody className="space-y-2 border-t border-ink-200 text-sm">
              {Number(booking.extra_charge_amount) > 0 ? (
                <div className="flex justify-between gap-3">
                  <span className="text-ink-500">Biaya tambahan</span>
                  <span className="font-medium text-ink-900">{formatCurrency(booking.extra_charge_amount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between gap-3">
                <span className="text-ink-500">Total tagihan</span>
                <span className="font-semibold text-ink-900">{formatCurrency(booking.total_price)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-ink-500">DP {booking.dp_percentage}%</span>
                <span className="text-ink-700">{formatCurrency(booking.dp_amount)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-ink-500">Sudah dibayar</span>
                <span className="text-ink-700">{formatCurrency(booking.amount_paid)}</span>
              </div>
              <div className="flex justify-between gap-3 border-t border-ink-100 pt-2">
                <span className="font-medium text-ink-900">Sisa tagihan</span>
                <span className="font-bold text-brand-700">{formatCurrency(remaining)}</span>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Riwayat pengajuan" description="Pembatalan dan reschedule" />
            {requests.length ? (
              <div className="divide-y divide-ink-100">
                {requests.map((request) => (
                  <div key={request.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-ink-900">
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
                    <p className="mt-1 text-xs text-ink-500">
                      Diajukan {formatDateTime(request.created_at)}
                    </p>
                    <p className="mt-1 text-sm text-ink-600">{request.reason}</p>
                    {request.request_type === "reschedule" && request.requested_start_date ? (
                      <p className="mt-1 text-xs text-ink-600">
                        Tanggal baru: {formatDate(request.requested_start_date)} –{" "}
                        {formatDate(request.requested_end_date)}
                        {Number(request.price_difference) !== 0
                          ? ` · selisih ${formatCurrency(Math.abs(Number(request.price_difference)))} ${
                              Number(request.price_difference) > 0 ? "(kurang bayar)" : "(lebih bayar)"
                            }`
                          : ""}
                      </p>
                    ) : null}
                    {request.request_type === "cancel" ? (
                      <p className="mt-1 text-xs text-ink-600">
                        Estimasi refund {formatCurrency(request.estimated_refund)}
                        {request.status === "approved"
                          ? ` · disetujui ${formatCurrency(request.approved_refund)}`
                          : ""}
                      </p>
                    ) : null}
                    {request.admin_note ? (
                      <p className="mt-1 text-xs text-ink-500">Catatan admin: {request.admin_note}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <CardBody>
                <p className="text-sm text-ink-500">Belum ada pengajuan.</p>
              </CardBody>
            )}
          </Card>

          <Card>
            <CardHeader title="Aksi pesanan" description="Kelola pesanan tanpa menghubungi admin" />
            <CardBody className="space-y-4">
              {canCancel && !pendingCancel ? (
                <CancelRequestForm
                  bookingId={booking.id}
                  startDate={booking.start_date}
                  today={today}
                  amountPaid={Number(booking.amount_paid)}
                  dpAmount={Number(booking.dp_amount)}
                  totalPrice={Number(booking.total_price)}
                  items={activeItems.map((item) => ({
                    id: item.id,
                    name: item.buses?.name ?? "Unit",
                    plate: item.buses?.plate_number ?? "-",
                    subtotal: Number(item.subtotal),
                  }))}
                />
              ) : (
                <p className="text-sm text-ink-500">
                  {pendingCancel
                    ? "Pengajuan pembatalan sedang menunggu persetujuan admin."
                    : "Pembatalan mandiri tidak tersedia untuk status ini."}
                </p>
              )}

              <div className="border-t border-ink-100 pt-4">
                {canReschedule && !pendingReschedule ? (
                  <RescheduleRequestForm
                    bookingId={booking.id}
                    currentStart={booking.start_date}
                    currentEnd={booking.end_date}
                    currentDestinationId={booking.destination_id}
                    currentTotal={Number(booking.total_price)}
                    minDays={booking.destinations?.min_days ?? 1}
                    today={today}
                    daysUntilStart={daysToStart}
                    rescheduleCount={booking.reschedule_count}
                    destinations={rescheduleOptions}
                  />
                ) : (
                  <p className="text-sm text-ink-500">
                    {pendingReschedule
                      ? "Pengajuan reschedule sedang menunggu persetujuan admin."
                      : "Reschedule mandiri tidak tersedia untuk status ini."}
                  </p>
                )}
              </div>
            </CardBody>
          </Card>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader title="Pembayaran" />
            <CardBody className="space-y-3">
              {paymentRejection ? (
                <Alert tone="danger" title={`${paymentRejection[1]} ditolak`}>
                  {paymentRejection[2]}
                  <p className="mt-1 text-xs">
                    Silakan periksa kembali bukti transfer dan unggah ulang sebelum batas waktu.
                  </p>
                </Alert>
              ) : null}
              {booking.status === "pending" ? (
                <>
                  <div className="rounded-lg bg-brand-50 px-4 py-3">
                    <p className="text-xs text-brand-800">Bayar sebelum {formatDateTime(booking.dp_due_at)}</p>
                    <p className="mt-0.5 text-xl font-bold text-brand-900">
                      {formatCurrency(
                        booking.payment_type === "full_payment" ? booking.total_price : booking.dp_amount,
                      )}
                    </p>
                    <p className="text-xs text-brand-800/80">
                      {booking.payment_type === "full_payment" ? "Pembayaran lunas" : "DP 30%"}
                    </p>
                  </div>

                  {booking.payment_method === "qris" && settings.qris_image_url ? (
                    <div className="rounded-lg border border-ink-200 p-3 text-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={settings.qris_image_url} alt="QRIS" className="mx-auto max-h-56" />
                      <p className="mt-1 inline-flex items-center gap-1 text-xs text-ink-500">
                        <QrCode className="size-3.5" aria-hidden /> Pindai kode QRIS
                      </p>
                    </div>
                  ) : null}

                  {banks.length ? (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-ink-600">Transfer ke:</p>
                      {banks.map((bank) => (
                        <div key={bank.id} className="rounded-lg border border-ink-200 px-3 py-2">
                          <p className="text-sm font-semibold text-ink-900">{bank.bank_name}</p>
                          <p className="font-mono text-sm text-ink-800">{bank.account_number}</p>
                          <p className="text-xs text-ink-500">a.n. {bank.account_holder}</p>
                          <CopyButton value={bank.account_number} label="Salin" />
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div className="border-t border-ink-100 pt-3">
                    <p className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-ink-900">
                      <Clock className="size-4 text-brand-700" aria-hidden />
                      Sudah transfer? Unggah bukti
                    </p>
                    <UploadProofForm kind="dp" />
                  </div>
                  <Alert tone="warning">
                    Bayar DP dalam {settings.dp_due_hours} jam atau pesanan dibatalkan otomatis.
                  </Alert>
                </>
              ) : null}

              {booking.status === "dp_paid" ? (
                <>
                  <div className="rounded-lg bg-amber-50 px-4 py-3">
                    <p className="text-xs text-amber-800">Sisa tagihan (pelunasan)</p>
                    <p className="mt-0.5 text-xl font-bold text-amber-900">{formatCurrency(remaining)}</p>
                    <p className="text-xs text-amber-800/80">Maksimal H-1 sebelum keberangkatan.</p>
                  </div>
                  {banks.length ? (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-ink-600">Transfer ke:</p>
                      {banks.map((bank) => (
                        <div key={bank.id} className="rounded-lg border border-ink-200 px-3 py-2">
                          <p className="text-sm font-semibold text-ink-900">{bank.bank_name}</p>
                          <p className="font-mono text-sm text-ink-800">{bank.account_number}</p>
                          <p className="text-xs text-ink-500">a.n. {bank.account_holder}</p>
                          <CopyButton value={bank.account_number} label="Salin" />
                        </div>
                      ))}
                    </div>
                  ) : null}
                  <div className="border-t border-ink-100 pt-3">
                    <p className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-ink-900">
                      <Clock className="size-4 text-brand-700" aria-hidden />
                      Unggah bukti pelunasan
                    </p>
                    <UploadProofForm kind="final" />
                  </div>
                </>
              ) : null}

              {booking.status === "awaiting_final_verification" ? (
                <Alert tone="info" title="Menunggu verifikasi pelunasan">
                  Bukti pelunasan Anda sedang ditinjau admin (1×24 jam hari kerja).
                </Alert>
              ) : null}

              {booking.status === "paid_full" || booking.status === "on_trip" || booking.status === "completed" ? (
                <Alert tone="success" title="Pembayaran lunas">
                  Terima kasih. Invoice tersedia untuk diunduh. Surat jalan per unit diterbitkan admin
                  setelah kru ditugaskan.
                </Alert>
              ) : null}

              {signed.dp ? (
                <a href={signed.dp} target="_blank" rel="noopener noreferrer" className="inline-flex text-xs font-medium text-brand-700 hover:underline">
                  Lihat bukti DP
                </a>
              ) : null}
              {signed.final ? (
                <a href={signed.final} target="_blank" rel="noopener noreferrer" className="inline-flex text-xs font-medium text-brand-700 hover:underline">
                  Lihat bukti pelunasan
                </a>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Status pesanan" />
            <CardBody>
              <Timeline status={booking.status} />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Butuh bantuan?" />
            <CardBody className="space-y-2 text-sm text-ink-600">
              <p>Sertakan kode booking saat menghubungi admin.</p>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-ink-800">{booking.booking_code}</span>
                <CopyButton value={booking.booking_code} />
              </div>
              {settings.whatsapp ? (
                <a
                  href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "").replace(/^0/, "62")}?text=${encodeURIComponent(
                    `Halo, saya ingin menanyakan pesanan ${booking.booking_code}`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClass({ variant: "outline", size: "sm", className: "w-full" })}
                >
                  <Phone className="size-4" aria-hidden />
                  WhatsApp Admin
                </a>
              ) : null}
              <p className="flex items-start gap-1.5 text-xs text-ink-500">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                Jangan bagikan kode booking kepada pihak yang tidak berkepentingan.
              </p>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
