"use client";

import { useActionState } from "react";
import { Upload } from "lucide-react";
import { uploadPaymentProofAction } from "@/server/actions/public";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";

export function UploadProofForm({ kind }: { kind: "dp" | "final" }) {
  const [state, formAction, pending] = useActionState(uploadPaymentProofAction, null);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="kind" value={kind} />
      {state?.ok ? (
        <Alert tone="success" title="Bukti terunggah">
          Menunggu verifikasi admin (1×24 jam hari kerja).
        </Alert>
      ) : null}
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}

      <div>
        <Label htmlFor={`file-${kind}`} required>
          {kind === "dp" ? "Bukti transfer DP" : "Bukti transfer pelunasan"}
        </Label>
        <input
          id={`file-${kind}`}
          name="file"
          type="file"
          accept="image/jpeg,image/png,application/pdf"
          required
          className="block w-full rounded-lg border border-ink-300 bg-white px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-brand-800"
        />
        <p className="mt-1 text-xs text-ink-500">JPG, PNG, atau PDF. Maksimal 5 MB.</p>
      </div>

      <Button type="submit" className="w-full" loading={pending}>
        <Upload className="size-4" aria-hidden />
        Unggah Bukti
      </Button>
    </form>
  );
}
