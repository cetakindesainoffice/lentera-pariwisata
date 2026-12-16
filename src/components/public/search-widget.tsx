"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Calendar, MapPin, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form";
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

export function SearchWidget({
  destinations,
  today,
  defaultDestination,
  compact = false,
}: {
  destinations: Destination[];
  today: string;
  defaultDestination?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [destination, setDestination] = useState(defaultDestination ?? destinations[0]?.id ?? "");
  const [start, setStart] = useState(addDays(today, 7));
  const [end, setEnd] = useState(addDays(today, 8));
  const [pax, setPax] = useState("30");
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
      pax: String(Math.max(1, Number(pax) || 1)),
    });
    router.push(`/cari?${params.toString()}`);
  }

  return (
    <form
      onSubmit={submit}
      className={
        compact
          ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
          : "grid gap-4 rounded-2xl bg-white p-4 shadow-xl ring-1 ring-black/5 sm:grid-cols-2 lg:grid-cols-5 lg:items-end lg:p-5"
      }
    >
      <div className="sm:col-span-2 lg:col-span-1">
        <Label htmlFor="destination">
          <MapPin className="mr-1 inline size-3.5" aria-hidden />
          Kota Tujuan
        </Label>
        <Select id="destination" value={destination} onChange={(event) => setDestination(event.target.value)}>
          {destinations.length === 0 ? <option value="">Belum ada tujuan</option> : null}
          {destinations.map((item) => (
            <option key={item.id} value={item.id}>
              {item.city_name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <Label htmlFor="start">
          <Calendar className="mr-1 inline size-3.5" aria-hidden />
          Tanggal Mulai
        </Label>
        <Input
          id="start"
          type="date"
          min={today}
          value={start}
          onChange={(event) => {
            const value = event.target.value;
            setStart(value);
            if (end < value) setEnd(value);
          }}
        />
      </div>

      <div>
        <Label htmlFor="end">
          <Calendar className="mr-1 inline size-3.5" aria-hidden />
          Tanggal Selesai
        </Label>
        <Input
          id="end"
          type="date"
          min={start}
          value={end}
          onChange={(event) => setEnd(event.target.value)}
        />
      </div>

      <div>
        <Label htmlFor="pax">
          <Users className="mr-1 inline size-3.5" aria-hidden />
          Jumlah Penumpang
        </Label>
        <Input
          id="pax"
          type="number"
          min={1}
          max={200}
          value={pax}
          onChange={(event) => setPax(event.target.value)}
        />
      </div>

      <div>
        <Button type="submit" className="w-full" size={compact ? "md" : "lg"}>
          <Search className="size-4" aria-hidden />
          Cari Bus
        </Button>
      </div>

      {error ? <p className="text-sm text-red-600 lg:col-span-5">{error}</p> : null}
    </form>
  );
}
