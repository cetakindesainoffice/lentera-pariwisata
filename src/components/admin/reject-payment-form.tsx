"use client";

import { useActionState } from "react";
import { rejectPaymentAction } from "@/server/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";

export function RejectPaymentForm({
  bookingId,
  kind,
}: {
  bookingId: string;
  kind: "dp" | "final";
}) {
  const [state, formAction, pending] = useActionState(rejectPaymentAction, null);

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="kind" value={kind} />
      <Input
        name="reason"
        placeholder="Alasan penolakan"
        required
        minLength={3}
        className="h-9 max-w-xs text-xs"
      />
      <Button type="submit" size="sm" variant="outline" loading={pending}>
        Tolak
      </Button>
      {state?.ok ? <Alert tone="success">Pembayaran ditolak.</Alert> : null}
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}
    </form>
  );
}
