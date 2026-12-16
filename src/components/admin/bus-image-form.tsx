"use client";

import { useActionState } from "react";
import { Upload } from "lucide-react";
import { uploadBusImageAction } from "@/server/actions/admin";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

export function BusImageForm({ busId }: { busId: string }) {
  const [state, formAction, pending] = useActionState(uploadBusImageAction, null);

  return (
    <form action={formAction} className="space-y-3 rounded-lg border border-dashed border-ink-300 p-4">
      <input type="hidden" name="busId" value={busId} />
      {state?.ok ? <Alert tone="success">Foto terunggah.</Alert> : null}
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}

      <input
        name="file"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        required
        className="block w-full text-xs file:mr-2 file:rounded-md file:border-0 file:bg-brand-50 file:px-2.5 file:py-1.5 file:text-xs file:font-medium file:text-brand-800"
      />
      <div className="flex flex-wrap items-center gap-3">
        <input name="altText" placeholder="Alt text (opsional)" className="h-9 flex-1 rounded-lg border border-ink-300 px-3 text-xs" />
        <label className="flex items-center gap-1.5 text-xs text-ink-600">
          <input type="checkbox" name="isPrimary" className="size-3.5 rounded border-ink-300 text-brand-700" />
          Jadikan foto utama
        </label>
        <Button type="submit" size="sm" variant="outline" loading={pending}>
          <Upload className="size-3.5" aria-hidden /> Unggah
        </Button>
      </div>
    </form>
  );
}
