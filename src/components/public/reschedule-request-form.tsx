"use client";

import { useMemo, useState } from "react";
import { useActionState } from "react";
import { CalendarClock, Info } from "lucide-react";
import { submitRescheduleRequestAction } from "@/server/actions/public";
import { totalDays } from "@/lib/pricing";
import { formatCurrency, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";

type DestinationOption = {
  id: string;
  name: string;
  totalPerDay: number;
  minDays: number;
};

export function RescheduleRequestForm({
  bookingId,
  currentStart,
  currentEnd,
  currentDestinationId,
  currentTotal,
  minDays,
  today,
  destinations,
  daysUntilStart,
  rescheduleCount,
}: {
  bookingId: string;
  currentStart: string;
  currentEnd: string;
  currentDestinationId: string;
  currentTotal: number;
  minDays: number;
  today: string;
  destinations: DestinationOption[];
  daysUntilStart: number;
  rescheduleCount: number;
}) {
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(currentStart);
  const [end, setEnd] = useState(currentEnd);
  const [destinationId, setDestinationId] = useState(currentDestinationId);
  const [state, formAction, pending] = useActionState(submitRescheduleRequestAction, null);

  const days = totalDays(start, end);
  const selectedDestination = destinations.find((item) => item.id === destinationId);
  const minDaysForSelected = selectedDestination?.minDays ?? minDays;
  const newTotal = selectedDestination ? selectedDestination.totalPerDay * Math.max(0, days) : 0;
  const difference = Math.round((newTotal - currentTotal) * 100) / 100;

  const eligible = rescheduleCount < 1 && daysUntilStart >= 7;

  const warning = useMemo(() => {
    if (end < start) return "Tanggal selesai tidak boleh sebelum tanggal mulai.";
    if (days < minDaysForSelected) return `Durasi minimal ${minDaysForSelected} hari untuk tujuan ini.`;
    return null;
  }, [end, start, days, minDaysForSelected]);

  if (!open) {
    return (
      <div className="space-y-1.5">
        <Button
          variant="outline"
          size="sm"
          type="button"
          disabled={!eligible}
          onClick={() => setOpen(true)}
        >
          <CalendarClock className="size-4" aria-hidden />
          Ajukan Reschedule
        </Button>
        {!eligible ? (
          <p className="text-xs text-ink-500">
            {rescheduleCount >= 1
              ? "Reschedule sudah pernah digunakan."
              : "Reschedule hanya dapat diajukan minimal H-7."}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3 rounded-lg border border-ink-300 bg-ink-50 p-4">
      <input type="hidden" name="bookingId" value={bookingId} />

      {state?.ok ? (
        <Alert tone="success" title="Pengajuan terkirim">
          Menunggu persetujuan admin. Tanggal pesanan belum berubah.
        </Alert>
      ) : null}
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="rs-start" required>Tanggal mulai baru</Label>
          <Input
            id="rs-start"
            name="startDate"
            type="date"
            min={today}
            value={start}
            onChange={(event) => {
              setStart(event.target.value);
              if (end < event.target.value) setEnd(event.target.value);
            }}
            required
          />
        </div>
        <div>
          <Label htmlFor="rs-end" required>Tanggal selesai baru</Label>
          <Input
            id="rs-end"
            name="endDate"
            type="date"
            min={start}
            value={end}
            onChange={(event) => setEnd(event.target.value)}
            required
          />
        </div>
      </div>

      <div>
        <Label htmlFor="rs-destination">Tujuan baru (opsional)</Label>
        <Select
          id="rs-destination"
          name="destinationId"
          value={destinationId}
          onChange={(event) => setDestinationId(event.target.value)}
        >
          {destinations.map((destination) => (
            <option key={destination.id} value={destination.id}>
              {destination.name}
            </option>
          ))}
        </Select>
        <p className="mt-1 text-xs text-ink-500">
          Tujuan hanya dapat diganti ke tujuan lain yang setara atau lebih tinggi.
        </p>
      </div>

      <div className="rounded-md bg-white px-3 py-2.5 text-sm ring-1 ring-ink-200">
        <p className="flex items-center justify-between gap-3">
          <span className="text-ink-500">Total baru ({days > 0 ? days : 0} hari)</span>
          <span className="font-semibold text-ink-900">{formatCurrency(newTotal)}</span>
        </p>
        <p className="mt-1 flex items-center justify-between gap-3">
          <span className="text-ink-500">Total saat ini</span>
          <span className="text-ink-700">{formatCurrency(currentTotal)}</span>
        </p>
        <p className="mt-1 flex items-center justify-between gap-3 border-t border-ink-100 pt-1">
          <span className="text-ink-500">Selisih</span>
          <span className={difference > 0 ? "font-semibold text-amber-700" : "font-semibold text-brand-700"}>
            {difference > 0
              ? `Kurang bayar ${formatCurrency(difference)}`
              : difference < 0
                ? `Lebih bayar ${formatCurrency(Math.abs(difference))}`
                : "Tidak ada selisih"}
          </span>
        </p>
      </div>

      <div>
        <Label htmlFor="rs-reason" required>Alasan reschedule</Label>
        <Textarea
          id="rs-reason"
          name="reason"
          required
          minLength={10}
          placeholder="Jelaskan alasan perubahan jadwal (minimal 10 karakter)."
        />
      </div>

      {warning ? <Alert tone="warning">{warning}</Alert> : null}

      <p className="flex items-start gap-1.5 text-xs text-ink-500">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        Perubahan tanggal dari {formatDate(currentStart)} – {formatDate(currentEnd)} akan diproses
        setelah admin menyetujui. Selisih tarif dibayar/dikembalikan secara manual.
      </p>

      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={pending} disabled={Boolean(warning)}>
          Kirim Pengajuan
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Batal
        </Button>
      </div>
    </form>
  );
}
