"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Calendar, MapPin, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Destination } from "@/types";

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

const CAPACITY_OPTIONS = [
  { value: "1", label: "Semua kapasitas" },
  { value: "15", label: "15 Seat" },
  { value: "30", label: "30 Seat" },
  { value: "45", label: "45–50 Seat" },
] as const;

const QUICK_FILTERS = [
  { label: "Big Bus", value: "45" },
  { label: "Medium Bus", value: "30" },
  { label: "All-In BBM+Kru", value: "1" },
] as const;

function Field({
  htmlFor,
  label,
  icon,
  children,
}: {
  htmlFor: string;
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-ink-100 px-4 py-3 transition-shadow focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-700/15">
      <span className="shrink-0 text-ink-400">{icon}</span>
      <div className="min-w-0 flex-1">
        <label htmlFor={htmlFor} className="block text-[11px] font-medium leading-none text-ink-500">
          {label}
        </label>
        {children}
      </div>
    </div>
  );
}

const controlClass =
  "mt-1.5 h-5 w-full min-w-0 cursor-pointer appearance-none border-0 bg-transparent p-0 text-sm font-medium text-ink-900 outline-none focus:ring-0";

export function SearchWidget({
  destinations,
  today,
  defaultDestination,
  defaultStart,
  defaultEnd,
  defaultPax,
  compact = false,
}: {
  destinations: Destination[];
  today: string;
  defaultDestination?: string;
  defaultStart?: string;
  defaultEnd?: string;
  defaultPax?: number;
  compact?: boolean;
}) {
  const router = useRouter();
  const [destination, setDestination] = useState(defaultDestination ?? destinations[0]?.id ?? "");
  const [start, setStart] = useState(defaultStart || addDays(today, 7));
  const [end, setEnd] = useState(
    defaultEnd || (defaultStart ? addDays(defaultStart, 1) : addDays(today, 8)),
  );
  const [capacity, setCapacity] = useState(
    defaultPax && CAPACITY_OPTIONS.some((option) => option.value === String(defaultPax))
      ? String(defaultPax)
      : "1",
  );
  const [error, setError] = useState<string | null>(null);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!destination) {
      setError("Pilih kota tujuan terlebih dahulu.");
      return;
    }
    if (end < start) {
      setError("Tanggal selesai tidak boleh sebelum tanggal mulai.");
      return;
    }

    const params = new URLSearchParams({
      destination,
      start,
      end,
      pax: String(Math.max(1, Number(capacity) || 1)),
    });
    router.push(`/cari?${params.toString()}`);
  }

  const fields = (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
      <Field
        htmlFor="destination"
        label="Kota Tujuan"
        icon={<MapPin className="size-4" strokeWidth={1.5} aria-hidden />}
      >
        <select
          id="destination"
          value={destination}
          onChange={(event) => setDestination(event.target.value)}
          className={controlClass}
        >
          {destinations.length === 0 ? <option value="">Belum ada tujuan</option> : null}
          {destinations.map((item) => (
            <option key={item.id} value={item.id}>
              {item.city_name}
            </option>
          ))}
        </select>
      </Field>

      <Field
        htmlFor="start"
        label="Tanggal Berangkat"
        icon={<Calendar className="size-4" strokeWidth={1.5} aria-hidden />}
      >
        <input
          id="start"
          type="date"
          min={today}
          value={start}
          onChange={(event) => {
            const value = event.target.value;
            setStart(value);
            if (end < value) setEnd(value);
          }}
          className={controlClass}
        />
      </Field>

      <Field
        htmlFor="end"
        label="Tanggal Selesai"
        icon={<Calendar className="size-4" strokeWidth={1.5} aria-hidden />}
      >
        <input
          id="end"
          type="date"
          min={start}
          value={end}
          onChange={(event) => setEnd(event.target.value)}
          className={controlClass}
        />
      </Field>

      <Field
        htmlFor="capacity"
        label="Kapasitas Kursi"
        icon={<Users className="size-4" strokeWidth={1.5} aria-hidden />}
      >
        <select
          id="capacity"
          value={capacity}
          onChange={(event) => setCapacity(event.target.value)}
          className={controlClass}
        >
          {CAPACITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );

  const submitRow = (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center",
        compact ? "mt-4 justify-end" : "mt-4 justify-between",
      )}
    >
      {!compact ? (
        <div className="flex flex-wrap items-center gap-2">
          {QUICK_FILTERS.map((filter) => {
            const active = capacity === filter.value;
            return (
              <button
                key={filter.label}
                type="button"
                onClick={() => setCapacity(filter.value)}
                aria-pressed={active}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "border-ink-900 bg-white text-ink-900"
                    : "border-ink-200 bg-white text-ink-500 hover:border-ink-400 hover:text-ink-900",
                )}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      ) : null}

      <Button type="submit" size="lg" className="w-full rounded-xl px-6 sm:w-auto">
        <Search className="size-4" strokeWidth={1.5} aria-hidden />
        Cari Armada
      </Button>
    </div>
  );

  const form = (
    <form onSubmit={submit}>
      {fields}
      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
      {submitRow}
    </form>
  );

  if (compact) return form;

  return (
    <div className="rounded-[20px] border border-ink-100 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] sm:p-6">
      <p className="text-sm font-medium tracking-tight text-ink-900">Cari ketersediaan & tarif sewa</p>
      <div className="mt-4">{form}</div>
    </div>
  );
}
