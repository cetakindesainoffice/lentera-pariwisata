import Link from "next/link";
import {
  Banknote,
  CalendarRange,
  Download,
  FileText,
  Gauge,
  HandCoins,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { BOOKING_STATUS_LABEL, BOOKING_STATUS_ORDER, PAYMENT_TYPE_LABEL } from "@/lib/booking-status";
import { computeReportMetrics, summarizeUnits } from "@/lib/reports";
import { fetchReportBookings, normalizeReportFilters, reportExportParams } from "@/lib/report-filters";
import { formatCurrency, formatDate, todayInJakarta } from "@/lib/format";
import { Card, CardBody, CardHeader, EmptyState, StatusBadge } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { PrintButton } from "@/components/admin/print-button";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Bus, Destination } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{
    basis?: string;
    from?: string;
    to?: string;
    status?: string;
    busId?: string;
    destinationId?: string;
    paymentType?: string;
    q?: string;
  }>;
}) {
  await requireAdmin();
  const params = await searchParams;

  const today = todayInJakarta();
  const filters = normalizeReportFilters(params, today);
  const { from, to, basis, status, busId, destinationId, paymentType, q } = filters;

  const supabase = createAdminClient();
  const [busesRes, destinationsRes, { bookings, activeBusCount }] = await Promise.all([
    supabase.from("buses").select("id, name, plate_number, is_active").order("name"),
    supabase.from("destinations").select("id, city_name").order("city_name"),
    fetchReportBookings(filters),
  ]);

  const buses = (busesRes.data ?? []) as Array<Pick<Bus, "id" | "name" | "plate_number" | "is_active">>;
  const destinations = (destinationsRes.data ?? []) as Array<Pick<Destination, "id" | "city_name">>;

  const metrics = computeReportMetrics(bookings, {
    from,
    to,
    activeBusCount,
  });
  const units = summarizeUnits(bookings);

  const cards = [
    {
      label: "Omzet kontrak",
      value: formatCurrency(metrics.contractRevenue),
      hint: `${metrics.bookingCount - metrics.cancelledCount} pesanan aktif`,
      icon: TrendingUp,
      tone: "bg-brand-50 text-brand-700",
    },
    {
      label: "Dana masuk (bruto)",
      value: formatCurrency(metrics.grossInflow),
      hint: "dibayar + refund",
      icon: Banknote,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Pendapatan bersih",
      value: formatCurrency(metrics.netRevenue),
      hint: `refund disetujui ${formatCurrency(metrics.refundsApproved)}`,
      icon: Wallet,
      tone: "bg-sky-50 text-sky-700",
    },
    {
      label: "Piutang aktif",
      value: formatCurrency(metrics.receivables),
      hint: "sisa tagihan pesanan aktif",
      icon: HandCoins,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "DP hangus / ditahan",
      value: formatCurrency(metrics.forfeited),
      hint: `${metrics.cancelledCount} pesanan dibatalkan`,
      icon: Receipt,
      tone: "bg-red-50 text-red-700",
    },
    {
      label: "Tingkat okupansi",
      value: `${(metrics.occupancyRate * 100).toFixed(1)}%`,
      hint: `${metrics.usedUnitDays} / ${metrics.availableUnitDays} unit-hari`,
      icon: Gauge,
      tone: "bg-purple-50 text-purple-700",
    },
  ];

  const exportParams = reportExportParams(filters);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink-900">Laporan</h1>
          <p className="mt-0.5 text-sm text-ink-500">
            {formatDate(from)} – {formatDate(to)} · basis{" "}
            {basis === "created_at" ? "tanggal pesan" : "tanggal sewa"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <PrintButton />
          <a
            href={`/api/export/report-pdf?${exportParams.toString()}`}
            className={buttonClass({ variant: "outline", size: "sm" })}
          >
            <FileText className="size-4" aria-hidden />
            PDF
          </a>
          <a
            href={`/api/export/bookings?${exportParams.toString()}`}
            className={buttonClass({ size: "sm" })}
          >
            <Download className="size-4" aria-hidden />
            Ekspor XLSX
          </a>
        </div>
      </div>

      <Card className="p-4">
        <form method="get" className="grid gap-3 lg:grid-cols-6 lg:items-end">
          <div>
            <label htmlFor="basis" className="mb-1 block text-xs font-medium text-ink-600">
              Basis tanggal
            </label>
            <select
              id="basis"
              name="basis"
              defaultValue={basis}
              className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm"
            >
              <option value="created_at">Tanggal pesan</option>
              <option value="start_date">Tanggal sewa</option>
            </select>
          </div>
          <div>
            <label htmlFor="from" className="mb-1 block text-xs font-medium text-ink-600">
              Dari
            </label>
            <input
              id="from"
              name="from"
              type="date"
              defaultValue={from}
              className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="to" className="mb-1 block text-xs font-medium text-ink-600">
              Sampai
            </label>
            <input
              id="to"
              name="to"
              type="date"
              defaultValue={to}
              className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="status" className="mb-1 block text-xs font-medium text-ink-600">
              Status
            </label>
            <select
              id="status"
              name="status"
              defaultValue={status}
              className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm"
            >
              <option value="">Semua status</option>
              {BOOKING_STATUS_ORDER.map((item) => (
                <option key={item} value={item}>
                  {BOOKING_STATUS_LABEL[item]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="busId" className="mb-1 block text-xs font-medium text-ink-600">
              Unit
            </label>
            <select
              id="busId"
              name="busId"
              defaultValue={busId}
              className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm"
            >
              <option value="">Semua unit</option>
              {buses.map((bus) => (
                <option key={bus.id} value={bus.id}>
                  {bus.name} ({bus.plate_number})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="destinationId" className="mb-1 block text-xs font-medium text-ink-600">
              Tujuan
            </label>
            <select
              id="destinationId"
              name="destinationId"
              defaultValue={destinationId}
              className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm"
            >
              <option value="">Semua tujuan</option>
              {destinations.map((destination) => (
                <option key={destination.id} value={destination.id}>
                  {destination.city_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="paymentType" className="mb-1 block text-xs font-medium text-ink-600">
              Tipe pembayaran
            </label>
            <select
              id="paymentType"
              name="paymentType"
              defaultValue={paymentType}
              className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm"
            >
              <option value="">Semua tipe</option>
              <option value="dp_30">{PAYMENT_TYPE_LABEL.dp_30}</option>
              <option value="full_payment">{PAYMENT_TYPE_LABEL.full_payment}</option>
            </select>
          </div>
          <div className="lg:col-span-3">
            <label htmlFor="q" className="mb-1 block text-xs font-medium text-ink-600">
              Cari
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Kode booking, nama pelanggan, instansi"
              className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm"
            />
          </div>
          <div className="flex gap-2 lg:col-span-2">
            <button type="submit" className={buttonClass({ size: "md", className: "h-10 flex-1" })}>
              Terapkan
            </button>
            <Link href="/admin/laporan" className={buttonClass({ variant: "outline", size: "md", className: "h-10" })}>
              Reset
            </Link>
          </div>
        </form>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <Card key={card.label} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-500">{card.label}</p>
                <p className="mt-2 text-2xl font-bold text-ink-900">{card.value}</p>
                <p className="mt-1 text-xs text-ink-500">{card.hint}</p>
              </div>
              <span className={`grid size-10 place-items-center rounded-lg ${card.tone}`}>
                <card.icon className="size-5" aria-hidden />
              </span>
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Rincian per unit"
          description={`${units.length} unit terpakai pada periode ini`}
        />
        {units.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Unit</th>
                  <th className="px-4 py-3 text-right font-medium">Trip</th>
                  <th className="px-4 py-3 text-right font-medium">Total kontrak</th>
                  <th className="px-4 py-3 text-right font-medium">Diterima</th>
                  <th className="px-4 py-3 text-right font-medium">Refund</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {units.map((unit) => (
                  <tr key={unit.busId}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink-900">{unit.name}</p>
                      <p className="text-xs text-ink-500">{unit.plate}</p>
                    </td>
                    <td className="px-4 py-3 text-right text-ink-700">{unit.trips}</td>
                    <td className="px-4 py-3 text-right font-medium text-ink-900">
                      {formatCurrency(unit.contractTotal)}
                    </td>
                    <td className="px-4 py-3 text-right text-ink-700">
                      {formatCurrency(unit.receivedTotal)}
                    </td>
                    <td className="px-4 py-3 text-right text-ink-700">
                      {formatCurrency(unit.refundTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <CardBody>
            <EmptyState
              icon={<CalendarRange className="size-10" aria-hidden />}
              title="Belum ada data unit"
              description="Tidak ada pesanan aktif pada filter yang dipilih."
            />
          </CardBody>
        )}
      </Card>

      <Card>
        <CardHeader
          title="Rincian booking"
          description={`${bookings.length} pesanan pada filter ini`}
        />
        {bookings.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Kode</th>
                  <th className="px-4 py-3 font-medium">Pelanggan</th>
                  <th className="px-4 py-3 font-medium">Tujuan & tanggal</th>
                  <th className="px-4 py-3 font-medium">Unit</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 text-right font-medium">Dibayar</th>
                  <th className="px-4 py-3 text-right font-medium">Sisa</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {bookings.map((booking) => {
                  const activeItems = (booking.booking_items ?? []).filter((item) => item.is_active);
                  const remaining = Math.max(
                    0,
                    Number(booking.total_price) - Number(booking.amount_paid),
                  );
                  return (
                    <tr key={booking.id} className="hover:bg-ink-50/60">
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/pesanan/${booking.id}`}
                          className="font-medium text-brand-700 hover:underline"
                        >
                          {booking.booking_code}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-ink-800">{booking.customer_name}</p>
                        <p className="text-xs text-ink-500">
                          {booking.institution_name ?? booking.customer_phone}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-ink-800">{booking.destinations?.city_name ?? "-"}</p>
                        <p className="text-xs text-ink-500">
                          {formatDate(booking.start_date)} · {booking.total_days} hari
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-600">
                        {activeItems.length
                          ? activeItems.map((item) => item.buses?.plate_number ?? "-").join(", ")
                          : "-"}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-ink-900">
                        {formatCurrency(booking.total_price)}
                      </td>
                      <td className="px-4 py-3 text-right text-ink-700">
                        {formatCurrency(booking.amount_paid)}
                      </td>
                      <td className="px-4 py-3 text-right text-ink-700">{formatCurrency(remaining)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={booking.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <CardBody>
            <EmptyState
              icon={<CalendarRange className="size-10" aria-hidden />}
              title="Tidak ada pesanan"
              description="Ubah rentang tanggal atau filter untuk melihat data."
            />
          </CardBody>
        )}
      </Card>

      <p className="text-xs text-ink-500">
        Ekspor XLSX berisi sheet <strong>Ringkasan</strong>, <strong>Rincian Booking</strong>, dan{" "}
        <strong>Rincian Unit</strong>, serta tercatat pada audit log.
      </p>
    </div>
  );
}
