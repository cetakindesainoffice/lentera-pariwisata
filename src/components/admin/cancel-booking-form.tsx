"use client";

import { useState } from "react";
import { useActionState } from "react";
import { cancelBookingAction } from "@/server/actions/admin";
import { Button } from "@/components/ui/button";
import { Label, Textarea } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";

export function CancelBookingForm({ bookingId }: { bookingId: string }) {
  const [state, formAction, pending] = useActionState(cancelBookingAction, null);
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        Batalkan pesanan
      </Button>
    );
  }

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="bookingId" value={bookingId} />
      <div>
        <Label htmlFor="cancel-reason" required>
          Alasan pembatalan
        </Label>
        <Textarea
          id="cancel-reason"
          name="reason"
          required
          minLength={10}
          maxLength={500}
          placeholder="Contoh: pelanggan membatalkan via telepon karena perubahan jadwal."
          className="text-sm"
        />
      </div>
      <p className="text-xs text-ink-500">
        Refund dihitung otomatis sesuai S&K. Setelah dibatalkan, unit langsung tersedia kembali.
      </p>
      <div className="flex gap-2">
        <Button type="submit" variant="danger" size="sm" loading={pending}>
          Konfirmasi batal
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Urungkan
        </Button>
      </div>
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}
    </form>
  );
}
