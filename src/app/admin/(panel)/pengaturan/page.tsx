import { CreditCard, Plus, ShieldCheck, Trash2, Users } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/data";
import { deleteBankAccountAction } from "@/server/actions/admin";
import { formatDateTime } from "@/lib/format";
import { Card, CardBody, CardHeader, Badge } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { SettingsForm } from "@/components/admin/settings-form";
import { BankAccountForm } from "@/components/admin/bank-account-form";
import { ProfileForm } from "@/components/admin/profile-form";
import { ActionButton } from "@/components/admin/action-button";
import type { BankAccount, Profile } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const admin = await requireAdmin();
  const isSuperAdmin = admin.role === "super_admin";

  const supabase = createAdminClient();
  const [settings, { data: bankRows }, { data: profileRows }] = await Promise.all([
    getSettings(),
    supabase.from("bank_accounts").select("*").order("sort_order", { ascending: true }),
    supabase.from("profiles").select("*").order("created_at", { ascending: true }),
  ]);

  const banks = (bankRows ?? []) as BankAccount[];
  const profiles = (profileRows ?? []) as Profile[];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-ink-900">Pengaturan</h1>
        <p className="mt-0.5 text-sm text-ink-500">
          Identitas usaha, rekening pembayaran, dan kebijakan sistem.
        </p>
      </div>

      {!isSuperAdmin ? (
        <Alert tone="info" title="Mode baca">
          Hanya Super Admin yang dapat mengubah pengaturan. Hubungi Super Admin bila perlu perubahan.
        </Alert>
      ) : null}

      <Card>
        <CardHeader
          title="Identitas & kebijakan"
          description="Dipakai pada invoice, halaman publik, dan perhitungan DP."
        />
        <CardBody>
          <SettingsForm settings={settings} readOnly={!isSuperAdmin} />
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Rekening bank"
          description="Ditampilkan pada instruksi pembayaran pelanggan."
          action={<CreditCard className="size-4 text-ink-400" aria-hidden />}
        />
        <CardBody className="space-y-5">
          {banks.length ? (
            <div className="space-y-4">
              {banks.map((bank) => (
                <div key={bank.id} className="rounded-lg border border-ink-200 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-ink-900">
                        {bank.bank_name} · {bank.account_number}
                      </p>
                      <p className="text-xs text-ink-500">
                        a.n. {bank.account_holder} · urutan {bank.sort_order}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        className={
                          bank.is_active
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                            : "bg-ink-100 text-ink-600 ring-ink-200"
                        }
                      >
                        {bank.is_active ? "Aktif" : "Nonaktif"}
                      </Badge>
                      {isSuperAdmin ? (
                        <ActionButton
                          action={deleteBankAccountAction.bind(null, bank.id)}
                          label="Hapus"
                          variant="ghost"
                          size="sm"
                          confirmText={`Hapus rekening ${bank.bank_name} ${bank.account_number}?`}
                          successMessage="Rekening dihapus."
                        />
                      ) : null}
                    </div>
                  </div>
                  <BankAccountForm account={bank} readOnly={!isSuperAdmin} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink-500">Belum ada rekening. Tambahkan rekening pertama di bawah.</p>
          )}

          {isSuperAdmin ? (
            <div className="border-t border-ink-100 pt-5">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink-900">
                <Plus className="size-4 text-brand-700" aria-hidden /> Tambah rekening baru
              </h3>
              <div className="mt-3">
                <BankAccountForm readOnly={false} />
              </div>
            </div>
          ) : null}
        </CardBody>
      </Card>

      {isSuperAdmin ? (
        <Card>
          <CardHeader
            title="Akun admin"
            description="Akun baru dibuat melalui Supabase Dashboard; di sini Anda mengatur peran dan status."
            action={<Users className="size-4 text-ink-400" aria-hidden />}
          />
          {profiles.length ? (
            <div className="divide-y divide-ink-100">
              {profiles.map((profile) => (
                <div key={profile.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <div>
                    <p className="flex items-center gap-2 text-sm font-medium text-ink-900">
                      {profile.full_name ?? "(tanpa nama)"}
                      {profile.id === admin.id ? (
                        <Badge className="bg-brand-50 text-brand-800 ring-brand-200">Anda</Badge>
                      ) : null}
                    </p>
                    <p className="text-xs text-ink-500">
                      Dibuat {formatDateTime(profile.created_at)} · {profile.role === "super_admin" ? "Super Admin" : "Admin"}
                    </p>
                  </div>
                  <ProfileForm profile={profile} isSelf={profile.id === admin.id} />
                </div>
              ))}
            </div>
          ) : (
            <CardBody>
              <p className="text-sm text-ink-500">
                Belum ada profil admin. Buat pengguna di Supabase Auth lalu tambahkan baris pada tabel{" "}
                <code>profiles</code>.
              </p>
            </CardBody>
          )}
        </Card>
      ) : null}

      <Card>
        <CardHeader title="Catatan operasional" action={<ShieldCheck className="size-4 text-ink-400" aria-hidden />} />
        <CardBody className="space-y-2 text-sm text-ink-600">
          <p>
            Perubahan <strong>DP</strong> hanya memengaruhi pesanan baru; pesanan lama menyimpan snapshot
            persentase DP masing-masing.
          </p>
          <p>
            Menonaktifkan unit tidak menghapus riwayat pesanan. Gunakan tombol hapus hanya untuk unit yang
            belum pernah dipesan.
          </p>
          <p>
            Bukti pembayaran tersimpan di bucket privat dan hanya dapat diakses melalui tautan bertanda
            tangan berdurasi singkat.
          </p>
          <p className="flex items-center gap-1.5 text-xs text-ink-500">
            <Trash2 className="size-3.5" aria-hidden />
            Semua perubahan pada halaman ini dicatat pada audit log.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
