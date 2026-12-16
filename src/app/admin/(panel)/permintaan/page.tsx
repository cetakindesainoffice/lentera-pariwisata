import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { REQUEST_STATUS_LABEL, REQUEST_TYPE_LABEL } from "@/lib/booking-status";
import { formatCurrency, formatDate, formatDateTime, todayInJakarta } from "@/lib/format";
import { refundTier } from "@/lib/refund";
import { approveCancelRequestAction, approveRescheduleRequestAction, rejectRequestAction } from "@/server/actions/admin";
import { Badge, Card, CardBody, CardHeader, EmptyState } from "@/components/ui/card";
import { RequestDecisionForm } from "@/components/admin/request-decision-form";
import { buttonClass } from "@/components/ui/button";
import type { BookingRequest } from "@/types";

export const dynamic = "force-dynamic";

const TIER_LABEL: Record<string, string> = {
  h14plus: "H-14 atau lebih: denda 50% DP, sisa pelunasan dikembalikan",
  h13to1: "H-13 s.d. H-1: DP hangus, sisa pelunasan dikembalikan",
  h0: "Hari H atau sudah lewat: seluruh dana hangus",
};

export default async function AdminRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdmin();
  const { status } = await searchParams;
  const activeStatus = status ?? "pending";

  const supabase = createAdminClient();
  let query = supabase
    .from("booking_requests")
    .select("*, bookings(id, booking_code, customer_name, status, start_date, end_date, total_price, amount_paid), destinations(id, city_name)")
    .order("created_at", { ascending: false });

  if (activeStatus !== "all") query = query.eq("status", activeStatus);

  const { data } = await query;
  const requests = (data ?? []) as BookingRequest[];
  const today = todayInJakarta();

  const tabs = [
    { key: "pending", label: "Menunggu" },
    { key: "approved", label: "Disetujui" },
    { key: "rejected", label: "Ditolak" },
    { key: "all", label: "Semua" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-ink-900">Permintaan</h1>
        <p className="mt-0.5 text-sm text-ink-500">Pembatalan dan reschedule dari pelanggan</p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={`/admin/permintaan?status=${tab.key}`}
            className={buttonClass({
              variant: activeStatus === tab.key ? "primary" : "outline",
              size: "sm",
            })}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {requests.length ? (
        <div className="space-y-4">
          {requests.map((request) => {
            const booking = request.bookings;
            return (
              <Card key={request.id}>
                <CardHeader
                  title={
                    <span className="flex flex-wrap items-center gap-2">
                      {REQUEST_TYPE_LABEL[request.request_type]} · {booking?.booking_code}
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
                    </span>
                  }
                  description={`${booking?.customer_name ?? "-"} · diajukan ${formatDateTime(request.created_at)}`}
                  action={
                    booking ? (
                      <Link href={`/admin/pesanan/${booking.id}`} className={buttonClass({ variant: "outline", size: "sm" })}>
                        Detail pesanan
                      </Link>
                    ) : null
                  }
                />
                <CardBody className="grid gap-4 lg:grid-cols-2">
                  <div className="space-y-2 text-sm">
                    <p className="text-ink-700">{request.reason}</p>
                    <dl className="grid gap-1.5 text-xs text-ink-500">
                      <div className="flex justify-between gap-3">
                        <dt>Tanggal saat ini</dt>
                        <dd className="text-ink-700">
                          {booking ? `${formatDate(booking.start_date)} – ${formatDate(booking.end_date)}` : "-"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt>Total pesanan</dt>
                        <dd className="text-ink-700">{booking ? formatCurrency(booking.total_price) : "-"}</dd>
                      </div>
                      <div className="flex justify-between gap-3">
                        <dt>Sudah dibayar</dt>
                        <dd className="text-ink-700">{booking ? formatCurrency(booking.amount_paid) : "-"}</dd>
                      </div>
                      {request.request_type === "cancel" ? (
                        <>
                          <div className="flex justify-between gap-3">
                            <dt>Unit dibatalkan</dt>
                            <dd className="text-ink-700">{request.requested_item_ids.length} unit</dd>
                          </div>
                          <div className="flex justify-between gap-3">
                            <dt>Estimasi refund</dt>
                            <dd className="font-semibold text-brand-700">{formatCurrency(request.estimated_refund)}</dd>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex justify-between gap-3">
                            <dt>Tanggal baru</dt>
                            <dd className="text-ink-700">
                              {formatDate(request.requested_start_date)} – {formatDate(request.requested_end_date)}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-3">
                            <dt>Selisih tarif</dt>
                            <dd className={`font-semibold ${Number(request.price_difference) > 0 ? "text-amber-700" : "text-brand-700"}`}>
                              {formatCurrency(request.price_difference)}
                            </dd>
                          </div>
                        </>
                      )}
                    </dl>
                    <p className="rounded-md bg-ink-50 px-3 py-2 text-xs text-ink-600">
                      {request.request_type === "cancel" && booking
                        ? `Aturan aktif: ${TIER_LABEL[refundTier(booking.start_date, today)]}. Menyetujui akan menonaktifkan unit terpilih sehingga tanggalnya kembali tersedia.`
                        : "Menyetujui akan memindahkan seluruh unit ke tanggal baru; sistem memvalidasi bentrok jadwal saat persetujuan."}
                    </p>
                  </div>

                  <div>
                    {request.status === "pending" ? (
                      <RequestDecisionForm
                        requestId={request.id}
                        approveAction={
                          request.request_type === "cancel" ? approveCancelRequestAction : approveRescheduleRequestAction
                        }
                        rejectAction={rejectRequestAction}
                        approveLabel={request.request_type === "cancel" ? "Setujui pembatalan" : "Setujui reschedule"}
                      />
                    ) : (
                      <div className="rounded-lg bg-ink-50 px-3 py-2 text-xs text-ink-600">
                        Diproses {formatDateTime(request.reviewed_at)}
                        {request.admin_note ? ` · Catatan: ${request.admin_note}` : ""}
                        {request.status === "approved" && request.request_type === "cancel"
                          ? ` · Refund disetujui ${formatCurrency(request.approved_refund)}`
                          : ""}
                      </div>
                    )}
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState title="Tidak ada permintaan" description="Belum ada permintaan pada filter ini." />
      )}
    </div>
  );
}
