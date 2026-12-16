"use client";

import { useActionState } from "react";
import { assignCrewAction } from "@/server/actions/admin";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";

export function CrewForm({
  itemId,
  driverName,
  driverPhone,
  coDriverName,
}: {
  itemId: string;
  driverName: string | null;
  driverPhone: string | null;
  coDriverName: string | null;
}) {
  const [state, formAction, pending] = useActionState(assignCrewAction, null);

  return (
    <form action={formAction} className="space-y-2 rounded-lg bg-ink-50 p-3">
      <input type="hidden" name="itemId" value={itemId} />
      {state?.ok ? <Alert tone="success">Data kru tersimpan.</Alert> : null}
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}

      <div className="grid gap-2 sm:grid-cols-3">
        <div>
          <Label htmlFor={`driver-${itemId}`}>Supir</Label>
          <Input id={`driver-${itemId}`} name="driverName" defaultValue={driverName ?? ""} required />
        </div>
        <div>
          <Label htmlFor={`driver-phone-${itemId}`}>Telepon supir</Label>
          <Input id={`driver-phone-${itemId}`} name="driverPhone" defaultValue={driverPhone ?? ""} />
        </div>
        <div>
          <Label htmlFor={`codriver-${itemId}`}>Kernet</Label>
          <Input id={`codriver-${itemId}`} name="coDriverName" defaultValue={coDriverName ?? ""} />
        </div>
      </div>
      <Button type="submit" size="sm" variant="outline" loading={pending}>
        Simpan kru
      </Button>
    </form>
  );
}
