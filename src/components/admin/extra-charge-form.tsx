"use client";

import { useActionState } from "react";
import { addExtraChargeAction } from "@/server/actions/admin";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";

export function ExtraChargeForm({
  bookingId,
  amount,
  note,
}: {
  bookingId: string;
  amount: number;
  note: string | null;
}) {
  const [state, formAction, pending] = useActionState(addExtraChargeAction, null);

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="bookingId" value={bookingId} />
      {state?.ok ? <Alert tone="success">Biaya tambahan tersimpan dan total diperbarui.</Alert> : null}
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}

      <div className="grid gap-2 sm:grid-cols-[160px_1fr]">
        <div>
          <Label htmlFor="extra-amount">Nominal</Label>
          <Input id="extra-amount" name="amount" type="number" min={0} step={1000} defaultValue={amount || ""} required />
        </div>
        <div>
          <Label htmlFor="extra-note">Catatan</Label>
          <Input id="extra-note" name="note" defaultValue={note ?? ""} placeholder="Overtime 2 jam, tol, parkir…" />
        </div>
      </div>
      <Button type="submit" size="sm" variant="outline" loading={pending}>
        Simpan biaya tambahan
      </Button>
    </form>
  );
}
