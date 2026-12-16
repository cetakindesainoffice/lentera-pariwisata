"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";
import type { ActionResult } from "@/lib/action-result";

type Action = (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;

export function RequestDecisionForm({
  requestId,
  approveAction,
  rejectAction,
  approveLabel = "Setujui",
}: {
  requestId: string;
  approveAction: Action;
  rejectAction: Action;
  approveLabel?: string;
}) {
  const [approveState, approveFormAction, approving] = useActionState(approveAction, null);
  const [rejectState, rejectFormAction, rejecting] = useActionState(rejectAction, null);

  return (
    <div className="space-y-3">
      {approveState?.ok ? <Alert tone="success">Permintaan disetujui.</Alert> : null}
      {approveState && !approveState.ok ? <Alert tone="danger">{approveState.error}</Alert> : null}
      {rejectState?.ok ? <Alert tone="success">Permintaan ditolak.</Alert> : null}
      {rejectState && !rejectState.ok ? <Alert tone="danger">{rejectState.error}</Alert> : null}

      <form action={approveFormAction} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="requestId" value={requestId} />
        <Input name="adminNote" placeholder="Catatan admin (opsional)" className="h-9 max-w-xs text-xs" />
        <Button type="submit" size="sm" variant="success" loading={approving}>
          {approveLabel}
        </Button>
      </form>

      <form action={rejectFormAction} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="requestId" value={requestId} />
        <Input name="reason" placeholder="Alasan penolakan" required className="h-9 max-w-xs text-xs" />
        <Button type="submit" size="sm" variant="outline" loading={rejecting}>
          Tolak
        </Button>
      </form>
    </div>
  );
}
