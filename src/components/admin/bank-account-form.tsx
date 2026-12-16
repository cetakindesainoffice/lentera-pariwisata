"use client";

import { useActionState } from "react";
import { Plus, Save } from "lucide-react";
import { saveBankAccountAction } from "@/server/actions/admin";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";
import type { BankAccount } from "@/types";

export function BankAccountForm({
  account,
  readOnly,
}: {
  account?: BankAccount;
  readOnly: boolean;
}) {
  const [state, formAction, pending] = useActionState(saveBankAccountAction, null);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="id" value={account?.id ?? ""} />
      {state?.ok ? <Alert tone="success">Rekening tersimpan.</Alert> : null}
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}

      <fieldset disabled={readOnly} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor={`bank-name-${account?.id ?? "new"}`} required>Bank</Label>
            <Input
              id={`bank-name-${account?.id ?? "new"}`}
              name="bankName"
              required
              defaultValue={account?.bank_name ?? ""}
              placeholder="BCA"
            />
          </div>
          <div>
            <Label htmlFor={`bank-holder-${account?.id ?? "new"}`} required>Atas nama</Label>
            <Input
              id={`bank-holder-${account?.id ?? "new"}`}
              name="accountHolder"
              required
              defaultValue={account?.account_holder ?? ""}
            />
          </div>
          <div>
            <Label htmlFor={`bank-number-${account?.id ?? "new"}`} required>Nomor rekening</Label>
            <Input
              id={`bank-number-${account?.id ?? "new"}`}
              name="accountNumber"
              required
              defaultValue={account?.account_number ?? ""}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor={`bank-order-${account?.id ?? "new"}`}>Urutan</Label>
              <Input
                id={`bank-order-${account?.id ?? "new"}`}
                name="sortOrder"
                type="number"
                min={0}
                max={999}
                defaultValue={account?.sort_order ?? 0}
              />
            </div>
            <label className="flex items-end gap-2 pb-2 text-sm text-ink-700">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={account?.is_active ?? true}
                className="size-4 rounded border-ink-300 text-brand-700"
              />
              Aktif
            </label>
          </div>
        </div>

        {!readOnly ? (
          <Button type="submit" size="sm" variant={account ? "outline" : "primary"} loading={pending}>
            {account ? <Save className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
            {account ? "Simpan rekening" : "Tambah rekening"}
          </Button>
        ) : null}
      </fieldset>
    </form>
  );
}
