import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { REFUND_STATUS_LABEL } from "@/lib/booking-status";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/card";
import { RefundPaidForm } from "@/components/admin/refund-paid-form";
import type { Booking } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminRefundsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdmin();
  const { status } = await searchParams;

  const supabase = createAdminClient();
  let query = supabase
    .from("bookings")
    .select("*, destinations(city_name)")
    .gt("refund_amount", 0)
    .order("cancelled_at", { ascending: false });

  if (status && status !== "all") query = query.eq("refund_status", status);

  const { data } = await query;
  const bookings = (data ?? []) as Array<Booking & { destinations: { city_name: string } | null }>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink-900">Refund</h1>
          <p className="mt-0.5 text-sm text-ink-500">Pencatatan transfer refund manual</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            ["pending", "Menunggu"],
            ["approved", "Disetujui"],
            ["paid", "Sudah ditransfer"],
            ["rejected", "Ditolak"],
            ["all", "Semua"],
          ].map(([key, label]) => (
            <Link
              key={key}
              href={`/admin/refund?status=${key}`}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                (status ?? "approved") === key
                  ? "border-brand-700 bg-brand-700 text-white"
                  : "border-ink-300 bg-white text-ink-700"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      {bookings.length ? (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <Card key={booking.id}>
              <CardHeader
                title={`${booking.booking_code} · ${booking.customer_name}`}
                description={`${booking.destinations?.city_name ?? "-"} · dibatalkan ${formatDateTime(booking.cancelled_at)}`}
                action={
                  <Link href={`/admin/pesanan/${booking.id}`} className="text-xs font-medium text-brand-700 hover:underline">
                    Detail
                  </Link>
                }
              />
              <CardBody className="grid gap-4 sm:grid-cols-2">
                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-500">Jumlah refund</dt>
                    <dd className="font-semibold text-brand-700">{formatCurrency(booking.refund_amount)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-500">Status</dt>
                    <dd className="text-ink-700">{REFUND_STATUS_LABEL[booking.refund_status]}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-500">Tanggal keberangkatan</dt>
                    <dd className="text-ink-700">{formatDate(booking.start_date)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-500">Dibayar pelanggan</dt>
                    <dd className="text-ink-700">{formatCurrency(booking.amount_paid)}</dd>
                  </div>
                </dl>
                <div>
                  {booking.refund_status === "paid" ? (
                    <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                      Refund ditransfer {formatDateTime(booking.refund_paid_at)}
                    </p>
                  ) : (
                    <RefundPaidForm bookingId={booking.id} />
                  )}
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="Tidak ada refund" description="Refund muncul setelah admin menyetujui pembatalan." />
      )}
    </div>
  );
}
