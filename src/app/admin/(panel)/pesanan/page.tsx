import Link from "next/link";
import { Download, Search } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { BOOKING_STATUS_LABEL, BOOKING_STATUS_ORDER } from "@/lib/booking-status";
import { formatCurrency, formatDate } from "@/lib/format";
import { Card, StatusBadge, EmptyState } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import type { BookingWithRelations, Bus, Destination } from "@/types";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    q?: string;
    from?: string;
    to?: string;
    destinationId?: string;
    busId?: string;
    page?: string;
  }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const status = params.status ?? "";
  const q = (params.q ?? "").trim();
  const from = params.from ?? "";
  const to = params.to ?? "";
  const destinationId = params.destinationId ?? "";
  const busId = params.busId ?? "";

  const supabase = createAdminClient();

  const [busesRes, destinationsRes] = await Promise.all([
    supabase.from("buses").select("id, name, plate_number").order("name"),
    supabase.from("destinations").select("id, city_name").order("city_name"),
  ]);
  const buses = (busesRes.data ?? []) as Array<Pick<Bus, "id" | "name" | "plate_number">>;
  const destinations = (destinationsRes.data ?? []) as Array<Pick<Destination, "id" | "city_name">>;

  // Filter unit dilakukan lewat booking_items agar pesanan yang memiliki unit
  // tersebut (dan masih aktif) saja yang tampil.
  let busBookingIds: string[] | null = null;
  if (busId) {
    const { data: itemRows } = await supabase
      .from("booking_items")
      .select("booking_id")
      .eq("bus_id", busId)
      .eq("is_active", true);
    busBookingIds = Array.from(
      new Set(((itemRows ?? []) as Array<{ booking_id: string }>).map((row) => row.booking_id)),
    );
  }

  let bookings: BookingWithRelations[] = [];
  let total = 0;

  if (!busBookingIds || busBookingIds.length) {
    let query = supabase
      .from("bookings")
      .select(
        "*, destinations(id, city_name), booking_items(id, is_active, bus_id, buses(name, plate_number))",
        { count: "exact" },
      )
      .order("created_at", { ascending: false });

    if (status) query = query.eq("status", status);
    if (from) query = query.gte("start_date", from);
    if (to) query = query.lte("start_date", to);
    if (destinationId) query = query.eq("destination_id", destinationId);
    if (busBookingIds) query = query.in("id", busBookingIds);

    const safeQ = q.replace(/[(),]/g, " ").trim();
    if (safeQ) {
      query = query.or(
        `booking_code.ilike.%${safeQ}%,customer_name.ilike.%${safeQ}%,customer_phone.ilike.%${safeQ}%,institution_name.ilike.%${safeQ}%`,
      );
    }

    const start = (page - 1) * PAGE_SIZE;
    const { data, count } = await query.range(start, start + PAGE_SIZE - 1);
    bookings = (data ?? []) as BookingWithRelations[];
    total = count ?? 0;
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const qs = (nextPage: number) => {
    const search = new URLSearchParams();
    if (status) search.set("status", status);
    if (q) search.set("q", q);
    if (from) search.set("from", from);
    if (to) search.set("to", to);
    if (destinationId) search.set("destinationId", destinationId);
    if (busId) search.set("busId", busId);
    search.set("page", String(nextPage));
    return `/admin/pesanan?${search.toString()}`;
  };

  const exportParams = new URLSearchParams({ basis: "start_date" });
  if (status) exportParams.set("status", status);
  if (from) exportParams.set("from", from);
  if (to) exportParams.set("to", to);
  if (destinationId) exportParams.set("destinationId", destinationId);
  if (busId) exportParams.set("busId", busId);
  if (q) exportParams.set("q", q);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink-900">Pesanan</h1>
          <p className="mt-0.5 text-sm text-ink-500">{total} pesanan ditemukan</p>
        </div>
        <a
          href={`/api/export/bookings?${exportParams.toString()}`}
          className={buttonClass({ variant: "outline", size: "sm" })}
        >
          <Download className="size-4" aria-hidden />
          Ekspor XLSX
        </a>
      </div>

      <Card className="p-4">
        <form method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <div className="lg:col-span-2">
            <label htmlFor="q" className="mb-1 block text-xs font-medium text-ink-600">Cari</label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="Kode booking, nama, telepon, instansi"
              className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="status" className="mb-1 block text-xs font-medium text-ink-600">Status</label>
            <select
              id="status"
              name="status"
              defaultValue={status}
              className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm"
            >
              <option value="">Semua status</option>
              {BOOKING_STATUS_ORDER.map((item) => (
                <option key={item} value={item}>{BOOKING_STATUS_LABEL[item]}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="from" className="mb-1 block text-xs font-medium text-ink-600">Dari tanggal</label>
            <input id="from" name="from" type="date" defaultValue={from} className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="to" className="mb-1 block text-xs font-medium text-ink-600">Sampai</label>
            <input id="to" name="to" type="date" defaultValue={to} className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="destinationId" className="mb-1 block text-xs font-medium text-ink-600">Tujuan</label>
            <select
              id="destinationId"
              name="destinationId"
              defaultValue={destinationId}
              className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm"
            >
              <option value="">Semua tujuan</option>
              {destinations.map((destination) => (
                <option key={destination.id} value={destination.id}>{destination.city_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="busId" className="mb-1 block text-xs font-medium text-ink-600">Unit</label>
            <select
              id="busId"
              name="busId"
              defaultValue={busId}
              className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm"
            >
              <option value="">Semua unit</option>
              {buses.map((bus) => (
                <option key={bus.id} value={bus.id}>{bus.name} ({bus.plate_number})</option>
              ))}
            </select>
          </div>
          <button type="submit" className={buttonClass({ size: "md", className: "h-10 w-full" })}>
            <Search className="size-4" aria-hidden />
            Terapkan
          </button>
        </form>
      </Card>

      {bookings.length ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Kode</th>
                  <th className="px-4 py-3 font-medium">Pelanggan</th>
                  <th className="px-4 py-3 font-medium">Tujuan & tanggal</th>
                  <th className="px-4 py-3 font-medium">Unit</th>
                  <th className="px-4 py-3 text-right font-medium">Tagihan</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {bookings.map((booking) => {
                  const units = (booking.booking_items ?? []).filter((item) => item.is_active);
                  return (
                    <tr key={booking.id} className="hover:bg-ink-50/60">
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink-900">{booking.booking_code}</p>
                        <p className="text-xs text-ink-500">
                          {new Date(booking.created_at).toLocaleDateString("id-ID")}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink-800">{booking.customer_name}</p>
                        <p className="text-xs text-ink-500">{booking.customer_phone}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-ink-800">{booking.destinations?.city_name ?? "-"}</p>
                        <p className="text-xs text-ink-500">
                          {formatDate(booking.start_date)} · {booking.total_days} hari
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-600">
                        {units.length ? units.map((item) => item.buses?.plate_number ?? "-").join(", ") : "-"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <p className="font-semibold text-ink-900">{formatCurrency(booking.total_price)}</p>
                        <p className="text-xs text-ink-500">
                          dibayar {formatCurrency(booking.amount_paid)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={booking.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/pesanan/${booking.id}`}
                          className="text-xs font-medium text-brand-700 hover:underline"
                        >
                          Detail
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <EmptyState title="Tidak ada pesanan" description="Ubah filter atau tunggu pesanan baru masuk." />
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3 text-sm">
          <p className="text-ink-500">
            Halaman {page} dari {totalPages}
          </p>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link href={qs(page - 1)} className={buttonClass({ variant: "outline", size: "sm" })}>
                Sebelumnya
              </Link>
            ) : null}
            {page < totalPages ? (
              <Link href={qs(page + 1)} className={buttonClass({ variant: "outline", size: "sm" })}>
                Berikutnya
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
