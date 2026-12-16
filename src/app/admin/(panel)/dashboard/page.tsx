import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BusFront,
  CalendarClock,
  CircleDollarSign,
  ClipboardCheck,
  Package,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatCurrency, formatDate, formatDateTime, todayInJakarta } from "@/lib/format";
import { ACTIVE_BOOKING_STATUSES, REQUEST_TYPE_LABEL, REQUEST_STATUS_LABEL, BOOKING_STATUS_LABEL } from "@/lib/booking-status";
import { Badge, Card, CardBody, CardHeader, StatusBadge } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import type { Booking, BookingItem, BookingRequest, Bus } from "@/types";

export const dynamic = "force-dynamic";

function addDays(date: string, days: number): string {
  const base = new Date(`${date}T00:00:00+07:00`);
  base.setDate(base.getDate() + days);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(base);
}

export default async function AdminDashboardPage() {
  await requireAdmin();
  const supabase = createAdminClient();
  const today = todayInJakarta();
  const monthStart = `${today.slice(0, 7)}-01`;
  const soon = addDays(today, 2);

  const [{ data: bookingsRaw }, { data: requestsRaw }, { data: busesRaw }] = await Promise.all([
    supabase
      .from("bookings")
      .select("*, destinations(id, city_name), booking_items(bus_id, start_date, end_date, is_active)")
      .order("created_at", { ascending: false }),
    supabase
      .from("booking_requests")
      .select("*, bookings(id, booking_code, customer_name, status)")
      .order("created_at", { ascending: false })
      .limit(10),
    supabase.from("buses").select("id, name, is_active, operational_status"),
  ]);

  const bookings = (bookingsRaw ?? []) as Array<
    Booking & {
      destinations: { id: string; city_name: string } | null;
      booking_items: Array<Pick<BookingItem, "bus_id" | "start_date" | "end_date" | "is_active">>;
    }
  >;
  const requests = (requestsRaw ?? []) as BookingRequest[];
  const buses = (busesRaw ?? []) as Array<Pick<Bus, "id" | "name" | "is_active" | "operational_status">>;

  const activeBusIdsToday = new Set(
    bookings
      .filter((booking) => booking.status !== "cancelled")
      .flatMap((booking) => booking.booking_items ?? [])
      .filter((item) => item.is_active && item.start_date <= today && item.end_date >= today)
      .map((item) => item.bus_id),
  );

  const availableToday = buses.filter(
    (bus) => bus.is_active && bus.operational_status !== "maintenance" && !activeBusIdsToday.has(bus.id),
  ).length;
  const unitsOnTrip = buses.filter((bus) => bus.operational_status === "on_trip").length;
  const needsVerification = bookings.filter(
    (booking) => booking.status === "pending" && booking.dp_proof_url,
  ).length;
  const dueSoon = bookings.filter(
    (booking) =>
      ["dp_paid", "awaiting_final_verification"].includes(booking.status) &&
      booking.start_date <= soon &&
      booking.start_date >= today,
  ).length;
  const monthlyRevenue = bookings
    .filter((booking) => booking.created_at.slice(0, 10) >= monthStart && booking.status !== "cancelled")
    .reduce((sum, booking) => sum + Number(booking.total_price), 0);
  const receivables = bookings
    .filter((booking) => ACTIVE_BOOKING_STATUSES.includes(booking.status))
    .reduce((sum, booking) => sum + Math.max(0, Number(booking.total_price) - Number(booking.amount_paid)), 0);

  const pendingDpExpiring = bookings.filter(
    (booking) =>
      booking.status === "pending" &&
      !booking.dp_proof_url &&
      booking.dp_due_at <= new Date(Date.now() + 6 * 3600_000).toISOString(),
  );

  const finalDueSoon = bookings.filter(
    (booking) =>
      ["dp_paid", "awaiting_final_verification"].includes(booking.status) &&
      booking.start_date >= today &&
      booking.start_date <= addDays(today, 2),
  );

  const stats = [
    {
      label: "Unit tersedia hari ini",
      value: `${availableToday}`,
      hint: `dari ${buses.filter((bus) => bus.is_active).length} unit aktif`,
      icon: BusFront,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Unit sedang bertugas",
      value: `${unitsOnTrip}`,
      hint: "status operasional on_trip",
      icon: Package,
      tone: "bg-orange-50 text-orange-700",
    },
    {
      label: "Perlu verifikasi",
      value: `${needsVerification}`,
      hint: "bukti DP menunggu approve",
      icon: ClipboardCheck,
      tone: "bg-purple-50 text-purple-700",
    },
    {
      label: "Jatuh tempo ≤ 2 hari",
      value: `${dueSoon}`,
      hint: "DP terverifikasi, belum lunas",
      icon: CalendarClock,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Omzet bulan ini",
      value: formatCurrency(monthlyRevenue),
      hint: "booking dibuat bulan berjalan",
      icon: TrendingUp,
      tone: "bg-brand-50 text-brand-700",
    },
    {
      label: "Piutang aktif",
      value: formatCurrency(receivables),
      hint: "total − sudah dibayar",
      icon: Wallet,
      tone: "bg-sky-50 text-sky-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink-900">Dashboard</h1>
          <p className="mt-0.5 text-sm text-ink-500">Ringkasan operasional per {formatDate(today)}</p>
        </div>
        <Link href="/admin/pesanan" className={buttonClass({ variant: "outline", size: "sm" })}>
          Kelola pesanan <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-500">{stat.label}</p>
                <p className="mt-2 text-2xl font-bold text-ink-900">{stat.value}</p>
                <p className="mt-1 text-xs text-ink-500">{stat.hint}</p>
              </div>
              <span className={`grid size-10 place-items-center rounded-lg ${stat.tone}`}>
                <stat.icon className="size-5" aria-hidden />
              </span>
            </div>
          </Card>
        ))}
      </div>

      {pendingDpExpiring.length ? (
        <Alert tone="warning" title={`${pendingDpExpiring.length} pesanan mendekati batas DP`}>
          Segera ingatkan pelanggan atau pesanan akan dibatalkan otomatis oleh sistem.
        </Alert>
      ) : null}

      {finalDueSoon.length ? (
        <Alert
          tone="warning"
          title={`${finalDueSoon.length} pesanan belum lunas mendekati keberangkatan`}
        >
          Pesanan sudah DP tetapi pelunasan belum diterima. Hubungi pelanggan sebelum H-1.
        </Alert>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Pesanan terbaru"
            action={
              <Link href="/admin/pesanan" className="text-sm font-medium text-brand-700 hover:underline">
                Semua
              </Link>
            }
          />
          {bookings.length ? (
            <div className="divide-y divide-ink-100">
              {bookings.slice(0, 10).map((booking) => (
                <Link
                  key={booking.id}
                  href={`/admin/pesanan/${booking.id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-ink-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink-900">{booking.booking_code}</p>
                    <p className="truncate text-xs text-ink-500">
                      {booking.customer_name} · {booking.destinations?.city_name ?? "-"} ·{" "}
                      {formatDate(booking.start_date)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs font-medium text-ink-700">{formatCurrency(booking.total_price)}</span>
                    <StatusBadge status={booking.status} />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <CardBody>
              <p className="text-sm text-ink-500">Belum ada pesanan.</p>
            </CardBody>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Permintaan terbaru"
            description="10 pembatalan & reschedule terakhir"
            action={
              <Link href="/admin/permintaan" className="text-sm font-medium text-brand-700 hover:underline">
                Semua
              </Link>
            }
          />
          {requests.length ? (
            <div className="divide-y divide-ink-100">
              {requests.map((request) => (
                <Link
                  key={request.id}
                  href={`/admin/pesanan/${request.booking_id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-ink-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink-900">
                      {REQUEST_TYPE_LABEL[request.request_type]} · {request.bookings?.booking_code}
                    </p>
                    <p className="truncate text-xs text-ink-500">
                      {request.bookings?.customer_name} · {formatDateTime(request.created_at)}
                    </p>
                  </div>
                  <Badge
                    className={
                      request.status === "approved"
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        : request.status === "rejected"
                          ? "bg-red-50 text-red-700 ring-red-200"
                          : request.status === "cancelled"
                            ? "bg-ink-100 text-ink-600 ring-ink-200"
                            : "bg-amber-50 text-amber-800 ring-amber-200"
                    }
                  >
                    {REQUEST_STATUS_LABEL[request.status]}
                  </Badge>
                </Link>
              ))}
            </div>
          ) : (
            <CardBody>
              <p className="text-sm text-ink-500">Belum ada permintaan batal/reschedule.</p>
            </CardBody>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader title="Pesanan yang perlu perhatian" description="Status dan tenggat terdekat" />
        {bookings.filter((booking) =>
          ["pending", "dp_paid", "awaiting_final_verification"].includes(booking.status),
        ).length ? (
          <div className="divide-y divide-ink-100">
            {bookings
              .filter((booking) =>
                ["pending", "dp_paid", "awaiting_final_verification"].includes(booking.status),
              )
              .slice(0, 8)
              .map((booking) => (
                <div key={booking.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                  <div>
                    <p className="text-sm font-medium text-ink-900">{booking.booking_code}</p>
                    <p className="text-xs text-ink-500">
                      {BOOKING_STATUS_LABEL[booking.status]} · keberangkatan {formatDate(booking.start_date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs text-ink-600">
                      <CircleDollarSign className="size-3.5" aria-hidden />
                      sisa {formatCurrency(Number(booking.total_price) - Number(booking.amount_paid))}
                    </span>
                    <Link
                      href={`/admin/pesanan/${booking.id}`}
                      className="text-xs font-medium text-brand-700 hover:underline"
                    >
                      Detail
                    </Link>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <CardBody>
            <p className="flex items-center gap-2 text-sm text-ink-500">
              <AlertTriangle className="size-4" aria-hidden /> Tidak ada pesanan tertunda.
            </p>
          </CardBody>
        )}
      </Card>
    </div>
  );
}
