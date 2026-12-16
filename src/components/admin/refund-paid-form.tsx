"use client";

import { useActionState } from "react";
import { markRefundPaidAction } from "@/server/actions/admin";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

export function RefundPaidForm({ bookingId }: { bookingId: string }) {
  const [state, formAction, pending] = useActionState(markRefundPaidAction, null);

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="bookingId" value={bookingId} />
      <input
        name="file"
        type="file"
        accept="image/jpeg,image/png,application/pdf"
        required
        className="max-w-xs text-xs file:mr-2 file:rounded-md file:border-0 file:bg-ink-100 file:px-2 file:py-1 file:text-xs"
      />
      <Button type="submit" size="sm" variant="success" loading={pending}>
        Tandai sudah ditransfer
      </Button>
      {state?.ok ? <Alert tone="success">Refund ditandai sudah dibayar.</Alert> : null}
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}
    </form>
  );
}
