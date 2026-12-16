"use client";

import { useMemo, useState } from "react";
import { useActionState } from "react";
import { AlertTriangle, XCircle } from "lucide-react";
import { submitCancelRequestAction } from "@/server/actions/public";
import { calcPartialRefund, REFUND_TIER_LABEL } from "@/lib/refund";
import { formatCurrency, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Label, Textarea } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";

type Item = { id: string; name: string; plate: string; subtotal: number };

export function CancelRequestForm({
  bookingId,
  items,
  amountPaid,
  dpAmount,
  totalPrice,
  startDate,
  today,
}: {
  bookingId: string;
  items: Item[];
  amountPaid: number;
  dpAmount: number;
  totalPrice: number;
  startDate: string;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [state, formAction, pending] = useActionState(submitCancelRequestAction, null);

  const estimate = useMemo(() => {
    if (!selected.length) return null;
    const subtotal = items
      .filter((item) => selected.includes(item.id))
      .reduce((sum, item) => sum + item.subtotal, 0);
    return calcPartialRefund({
      amountPaid,
      dpAmount,
      totalPrice,
      subtotalSelected: subtotal,
      startDate,
      today,
    });
  }, [selected, items, amountPaid, dpAmount, totalPrice, startDate, today]);

  if (!items.length) {
    return null;
  }

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} type="button">
        <XCircle className="size-4" aria-hidden />
        Ajukan Pembatalan
      </Button>
    );
  }

  return (
    <form action={formAction} className="space-y-3 rounded-lg border border-red-200 bg-red-50/50 p-4">
      <input type="hidden" name="bookingId" value={bookingId} />
      {selected.map((id) => (
        <input key={id} type="hidden" name="itemIds" value={id} />
      ))}

      {state?.ok ? (
        <Alert tone="success" title="Pengajuan terkirim">
          Menunggu persetujuan admin. Status pesanan belum berubah.
        </Alert>
      ) : null}
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}

      <div>
        <p className="text-sm font-semibold text-ink-900">Pilih unit yang dibatalkan</p>
        <div className="mt-2 space-y-1.5">
          {items.map((item) => (
            <label key={item.id} className="flex items-start gap-2 rounded-md bg-white px-3 py-2 text-sm text-ink-700 ring-1 ring-ink-200">
              <input
                type="checkbox"
                checked={selected.includes(item.id)}
                onChange={(event) =>
                  setSelected((current) =>
                    event.target.checked
                      ? [...current, item.id]
                      : current.filter((id) => id !== item.id),
                  )
                }
                className="mt-0.5 size-4 rounded border-ink-300 text-brand-700"
              />
              <span>
                <span className="font-medium">{item.name}</span>
                <span className="ml-1 text-xs text-ink-500">({item.plate})</span>
                <span className="ml-1 text-xs text-ink-500">· {formatCurrency(item.subtotal)}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      {estimate ? (
        <div className="rounded-md bg-white px-3 py-2.5 text-sm ring-1 ring-red-200">
          <p className="font-medium text-ink-900">
            Estimasi refund: <span className="text-brand-700">{formatCurrency(estimate.refund)}</span>
          </p>
          <p className="mt-0.5 text-xs text-ink-500">
            {REFUND_TIER_LABEL[estimate.tier]} · denda {formatCurrency(estimate.penalty)}
          </p>
          <p className="mt-1 text-xs text-ink-500">
            Refund final ditentukan admin setelah persetujuan, ditransfer maksimal 7 hari kerja.
          </p>
        </div>
      ) : null}

      <div>
        <Label htmlFor="cancel-reason" required>Alasan pembatalan</Label>
        <Textarea
          id="cancel-reason"
          name="reason"
          required
          minLength={10}
          placeholder="Jelaskan alasan pembatalan (minimal 10 karakter)."
        />
      </div>

      <Alert tone="warning">
        <span className="inline-flex items-start gap-1.5">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          Pembatalan baru berlaku setelah admin menyetujui. Tanggal keberangkatan: {formatDate(startDate)}.
        </span>
      </Alert>

      <div className="flex gap-2">
        <Button type="submit" variant="danger" size="sm" loading={pending} disabled={!selected.length}>
          Kirim Pengajuan
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Batal
        </Button>
      </div>
    </form>
  );
}
