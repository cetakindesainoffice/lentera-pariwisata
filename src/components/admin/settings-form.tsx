"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";
import { saveSettingsAction } from "@/server/actions/admin";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";
import type { AppSettings } from "@/types";

export function SettingsForm({
  settings,
  readOnly,
}: {
  settings: AppSettings;
  readOnly: boolean;
}) {
  const [state, formAction, pending] = useActionState(saveSettingsAction, null);

  return (
    <form action={formAction} className="space-y-6">
      {state?.ok ? <Alert tone="success">Pengaturan tersimpan.</Alert> : null}
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}
      {readOnly ? (
        <Alert tone="info">
          Hanya Super Admin yang dapat mengubah pengaturan. Anda dapat melihat nilainya.
        </Alert>
      ) : null}

      <fieldset disabled={readOnly} className="space-y-6">
        <div>
          <h3 className="text-sm font-semibold text-ink-900">Identitas perusahaan</h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="companyName" required>Nama brand</Label>
              <Input id="companyName" name="companyName" required defaultValue={settings.company_name} />
            </div>
            <div>
              <Label htmlFor="legalName">Nama legal</Label>
              <Input id="legalName" name="legalName" defaultValue={settings.legal_name ?? ""} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="address">Alamat</Label>
              <Input id="address" name="address" defaultValue={settings.address ?? ""} />
            </div>
            <div>
              <Label htmlFor="phone">Telepon</Label>
              <Input id="phone" name="phone" defaultValue={settings.phone ?? ""} />
            </div>
            <div>
              <Label htmlFor="whatsapp">WhatsApp</Label>
              <Input id="whatsapp" name="whatsapp" defaultValue={settings.whatsapp ?? ""} placeholder="08xxxxxxxxxx" />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" defaultValue={settings.email ?? ""} />
            </div>
            <div>
              <Label htmlFor="logoUrl">URL logo</Label>
              <Input id="logoUrl" name="logoUrl" defaultValue={settings.logo_url ?? ""} placeholder="https://..." />
            </div>
          </div>
        </div>

        <div className="border-t border-ink-100 pt-5">
          <h3 className="text-sm font-semibold text-ink-900">Pembayaran</h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="qrisImageUrl">URL gambar QRIS</Label>
              <Input id="qrisImageUrl" name="qrisImageUrl" defaultValue={settings.qris_image_url ?? ""} placeholder="https://..." />
              <p className="mt-1 text-xs text-ink-500">
                Tampilkan gambar QRIS pada halaman pesanan ketika pelanggan memilih metode QRIS.
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-ink-100 pt-5">
          <h3 className="text-sm font-semibold text-ink-900">Kebijakan sistem</h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label htmlFor="dpPercentage" required>DP (%)</Label>
              <Input
                id="dpPercentage"
                name="dpPercentage"
                type="number"
                min={1}
                max={100}
                required
                defaultValue={settings.dp_percentage}
              />
            </div>
            <div>
              <Label htmlFor="dpDueHours" required>Batas bayar DP (jam)</Label>
              <Input
                id="dpDueHours"
                name="dpDueHours"
                type="number"
                min={1}
                max={168}
                required
                defaultValue={settings.dp_due_hours}
              />
            </div>
            <div>
              <Label htmlFor="termsVersion" required>Versi S&amp;K</Label>
              <Input id="termsVersion" name="termsVersion" required defaultValue={settings.terms_version} />
            </div>
            <div>
              <Label htmlFor="refundSlaDays" required>Refund SLA (hari kerja)</Label>
              <Input
                id="refundSlaDays"
                name="refundSlaDays"
                type="number"
                min={1}
                max={60}
                required
                defaultValue={settings.refund_sla_days}
              />
            </div>
          </div>
          <p className="mt-2 text-xs text-ink-500">
            Perubahan versi S&amp;K hanya mengubah label persetujuan; perbarui teks S&amp;K di repositori bila
            isi perjanjian berubah.
          </p>
        </div>
      </fieldset>

      {!readOnly ? (
        <Button type="submit" loading={pending}>
          <Save className="size-4" aria-hidden />
          Simpan pengaturan
        </Button>
      ) : null}
    </form>
  );
}
