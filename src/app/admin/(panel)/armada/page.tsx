import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { todayInJakarta } from "@/lib/format";
import { BOOKING_STATUS_LABEL } from "@/lib/booking-status";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/card";
import { BusForm } from "@/components/admin/bus-form";
import type { BookingStatus, Bus } from "@/types";

export const dynamic = "force-dynamic";

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

const CALENDAR_TONE: Record<BookingStatus, string> = {
  pending: "bg-amber-100 text-amber-900",
  dp_paid: "bg-blue-100 text-blue-900",
  awaiting_final_verification: "bg-purple-100 text-purple-900",
  paid_full: "bg-emerald-100 text-emerald-900",
  on_trip: "bg-orange-100 text-orange-900",
  completed: "bg-slate-100 text-slate-700",
  cancelled: "bg-red-100 text-red-900",
};

type CalendarItem = {
  id: string;
  bus_id: string;
  booking_id: string;
  start_date: string;
  end_date: string;
  bookings: {
    id: string;
    booking_code: string;
    customer_name: string;
    status: BookingStatus;
  } | null;
};

function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function daysInMonth(month: string): number {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
}

export default async function AdminBusesPage({
  searchParams,
}: {
  searchParams: Promise<{ bulan?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const supabase = createAdminClient();
  const today = todayInJakarta();

  const month = params.bulan && MONTH_RE.test(params.bulan) ? params.bulan : today.slice(0, 7);
  const totalDaysInMonth = daysInMonth(month);
  const monthStart = `${month}-01`;
  const monthEnd = `${month}-${String(totalDaysInMonth).padStart(2, "0")}`;
  const monthLabel = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${monthStart}T00:00:00+07:00`));

  const [{ data: busesRaw }, { data: itemsRaw }] = await Promise.all([
    supabase.from("buses").select("*, bus_images(*)").order("name", { ascending: true }),
    supabase
      .from("booking_items")
      .select(
        "id, bus_id, booking_id, start_date, end_date, bookings(id, booking_code, customer_name, status)",
      )
      .eq("is_active", true)
      .lte("start_date", monthEnd)
      .gte("end_date", monthStart),
  ]);

  const buses = (busesRaw ?? []) as Bus[];
  const calendarItems = ((itemsRaw ?? []) as unknown as CalendarItem[]).filter(
    (item) => item.bookings && item.bookings.status !== "cancelled",
  );

  const occupancy = new Map<string, CalendarItem[]>();
  for (const item of calendarItems) {
    const list = occupancy.get(item.bus_id) ?? [];
    list.push(item);
    occupancy.set(item.bus_id, list);
  }

  const days = Array.from({ length: totalDaysInMonth }, (_, index) => index + 1);
  const statusLegend = Array.from(
    new Set(calendarItems.map((item) => item.bookings?.status).filter(Boolean)),
  ) as BookingStatus[];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-ink-900">Armada</h1>
        <p className="mt-0.5 text-sm text-ink-500">{buses.length} unit terdaftar</p>
      </div>

      <Card>
        <CardHeader title="Daftar unit" />
        {buses.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Unit</th>
                  <th className="px-4 py-3 font-medium">Plat</th>
                  <th className="px-4 py-3 font-medium">Kapasitas</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Aktif</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {buses.map((bus) => (
                  <tr key={bus.id} className="hover:bg-ink-50/60">
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink-900">{bus.name}</p>
                      <p className="text-xs text-ink-500">{bus.bus_type ?? "-"}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-700">{bus.plate_number}</td>
                    <td className="px-4 py-3 text-ink-700">{bus.capacity} pax</td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-ink-700">
                        {bus.operational_status === "available"
                          ? "Tersedia"
                          : bus.operational_status === "on_trip"
                            ? "Bertugas"
                            : "Perawatan"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium ${bus.is_active ? "text-emerald-700" : "text-red-600"}`}>
                        {bus.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/admin/armada/${bus.id}`} className="text-xs font-medium text-brand-700 hover:underline">
                        Kelola
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <CardBody>
            <EmptyState title="Belum ada unit" description="Tambahkan unit pertama melalui formulir di bawah." />
          </CardBody>
        )}
      </Card>

      <Card className="overflow-hidden">
        <CardHeader
          title="Kalender armada"
          description={`${monthLabel} · klik tanggal berwarna untuk membuka pesanan`}
          action={
            <div className="flex items-center gap-1">
              <Link
                href={`/admin/armada?bulan=${shiftMonth(month, -1)}`}
                className="grid size-8 place-items-center rounded-lg border border-ink-200 text-ink-600 hover:bg-ink-50"
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft className="size-4" aria-hidden />
              </Link>
              <Link
                href="/admin/armada"
                className="rounded-lg border border-ink-200 px-2 py-1 text-xs font-medium text-ink-600 hover:bg-ink-50"
              >
                Bulan ini
              </Link>
              <Link
                href={`/admin/armada?bulan=${shiftMonth(month, 1)}`}
                className="grid size-8 place-items-center rounded-lg border border-ink-200 text-ink-600 hover:bg-ink-50"
                aria-label="Bulan berikutnya"
              >
                <ChevronRight className="size-4" aria-hidden />
              </Link>
            </div>
          }
        />
        {buses.length ? (
          <div className="overflow-x-auto">
            <table className="min-w-max border-collapse text-xs">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 border-b border-r border-ink-200 bg-white px-3 py-2 text-left font-medium text-ink-600">
                    <CalendarDays className="mr-1 inline size-3.5" aria-hidden />
                    Unit
                  </th>
                  {days.map((day) => {
                    const dayDate = `${month}-${String(day).padStart(2, "0")}`;
                    const weekday = new Date(`${dayDate}T00:00:00+07:00`).getDay();
                    const isWeekend = weekday === 0 || weekday === 6;
                    return (
                      <th
                        key={day}
                        className={`border-b border-r border-ink-200 px-0.5 py-2 text-center font-medium ${
                          dayDate === today
                            ? "bg-brand-50 text-brand-700"
                            : isWeekend
                              ? "bg-ink-50 text-ink-500"
                              : "text-ink-600"
                        }`}
                      >
                        {day}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {buses.map((bus) => (
                  <tr key={bus.id}>
                    <th className="sticky left-0 z-10 border-b border-r border-ink-200 bg-white px-3 py-1.5 text-left font-medium text-ink-800">
                      <Link href={`/admin/armada/${bus.id}`} className="hover:text-brand-700">
                        {bus.name}
                        <span className="block font-mono text-[10px] font-normal text-ink-500">
                          {bus.plate_number}
                        </span>
                      </Link>
                    </th>
                    {days.map((day) => {
                      const dayDate = `${month}-${String(day).padStart(2, "0")}`;
                      const item = (occupancy.get(bus.id) ?? []).find(
                        (entry) => entry.start_date <= dayDate && entry.end_date >= dayDate,
                      );
                      const isToday = dayDate === today;

                      if (!item || !item.bookings) {
                        return (
                          <td
                            key={day}
                            className={`h-9 border-b border-r border-ink-100 px-0.5 text-center text-ink-300 ${
                              isToday ? "bg-brand-50" : ""
                            }`}
                          >
                            ·
                          </td>
                        );
                      }

                      return (
                        <td
                          key={day}
                          className={`h-9 border-b border-r border-ink-100 p-0 text-center ${
                            CALENDAR_TONE[item.bookings.status]
                          } ${isToday ? "ring-2 ring-inset ring-brand-600" : ""}`}
                        >
                          <Link
                            href={`/admin/pesanan/${item.booking_id}`}
                            title={`${item.bookings.booking_code} · ${item.bookings.customer_name} · ${
                              BOOKING_STATUS_LABEL[item.bookings.status]
                            }`}
                            className="grid h-9 min-w-7 place-items-center px-0.5 font-medium hover:underline"
                          >
                            {day}
                          </Link>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <CardBody className="border-t border-ink-200">
          {statusLegend.length ? (
            <div className="flex flex-wrap items-center gap-3 text-xs text-ink-600">
              {statusLegend.map((status) => (
                <span key={status} className="inline-flex items-center gap-1.5">
                  <span className={`size-3 rounded-sm ${CALENDAR_TONE[status]}`} aria-hidden />
                  {BOOKING_STATUS_LABEL[status]}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-ink-500">Belum ada unit terpakai pada bulan ini.</p>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Tambah unit baru"
          description="Harga per tujuan diatur di menu Harga."
          action={<Plus className="size-4 text-ink-400" aria-hidden />}
        />
        <CardBody>
          <BusForm />
        </CardBody>
      </Card>
    </div>
  );
}
