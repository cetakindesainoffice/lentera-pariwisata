import Link from "next/link";
import { ScrollText, Search } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatDateTime } from "@/lib/format";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import type { AuditLog } from "@/types";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 30;

const ACTION_LABEL: Record<string, string> = {
  "payment.dp_approved": "DP disetujui",
  "payment.full_approved": "Pelunasan penuh disetujui",
  "payment.final_approved": "Pelunasan disetujui",
  "payment.dp_rejected": "DP ditolak",
  "payment.final_rejected": "Pelunasan ditolak",
  "booking.crew_assigned": "Kru ditugaskan",
  "booking.extra_charge": "Biaya tambahan",
  "booking.status_on_trip": "Perjalanan dimulai",
  "booking.status_completed": "Perjalanan selesai",
  "booking.cancel_approved": "Pembatalan disetujui",
  "booking.cancel_manual": "Pembatalan oleh admin",
  "booking.reschedule_approved": "Reschedule disetujui",
  "booking.request_rejected": "Permintaan ditolak",
  "refund.marked_paid": "Refund ditransfer",
  "bus.created": "Unit ditambahkan",
  "bus.updated": "Unit diperbarui",
  "bus.deleted": "Unit dihapus",
  "bus.image_uploaded": "Foto unit diunggah",
  "destination.created": "Tujuan ditambahkan",
  "destination.updated": "Tujuan diperbarui",
  "price.upserted": "Harga diperbarui",
  "settings.updated": "Pengaturan diperbarui",
  "bank_account.created": "Rekening ditambahkan",
  "bank_account.updated": "Rekening diperbarui",
  "profile.updated": "Akun admin diperbarui",
  "report.export_xlsx": "Ekspor laporan XLSX",
  "report.export_pdf": "Ekspor laporan PDF",
};

const ENTITY_LABEL: Record<string, string> = {
  booking: "Pesanan",
  booking_item: "Unit pesanan",
  booking_request: "Permintaan",
  bus: "Armada",
  destination: "Tujuan",
  bus_destination_price: "Harga",
  app_settings: "Pengaturan",
  bank_account: "Rekening",
  profile: "Akun admin",
  report: "Laporan",
};

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; entity?: string; page?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const q = (params.q ?? "").trim();
  const entity = params.entity ?? "";

  const supabase = createAdminClient();
  const start = (page - 1) * PAGE_SIZE;

  let query = supabase
    .from("audit_logs")
    .select("*, profiles(full_name)", { count: "exact" })
    .order("created_at", { ascending: false });

  if (entity) query = query.eq("entity_type", entity);
  if (q) query = query.or(`action.ilike.%${q}%,entity_type.ilike.%${q}%`);

  const { data, count } = await query.range(start, start + PAGE_SIZE - 1);
  const logs = (data ?? []) as AuditLog[];
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  const qs = (nextPage: number) => {
    const search = new URLSearchParams();
    if (q) search.set("q", q);
    if (entity) search.set("entity", entity);
    search.set("page", String(nextPage));
    return `/admin/audit?${search.toString()}`;
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-ink-900">Audit Log</h1>
        <p className="mt-0.5 text-sm text-ink-500">
          {count ?? 0} aktivitas tercatat · hanya dapat dibaca admin
        </p>
      </div>

      <Card className="p-4">
        <form method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <div className="lg:col-span-2">
            <label htmlFor="q" className="mb-1 block text-xs font-medium text-ink-600">
              Cari aksi / entitas
            </label>
            <input
              id="q"
              name="q"
              defaultValue={q}
              placeholder="payment.dp_approved, booking, refund…"
              className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="entity" className="mb-1 block text-xs font-medium text-ink-600">
              Entitas
            </label>
            <select
              id="entity"
              name="entity"
              defaultValue={entity}
              className="h-10 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm"
            >
              <option value="">Semua entitas</option>
              {Object.entries(ENTITY_LABEL).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className={buttonClass({ size: "md", className: "h-10" })}>
            <Search className="size-4" aria-hidden /> Filter
          </button>
        </form>
      </Card>

      {logs.length ? (
        <Card>
          <CardHeader
            title="Riwayat aktivitas"
            description="Aktor, aksi, entitas, metadata, dan waktu"
            action={<ScrollText className="size-4 text-ink-400" aria-hidden />}
          />
          <div className="divide-y divide-ink-100">
            {logs.map((log) => (
              <div key={log.id} className="px-5 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink-900">
                      {ACTION_LABEL[log.action] ?? log.action}
                    </p>
                    <p className="text-xs text-ink-500">
                      {ENTITY_LABEL[log.entity_type] ?? log.entity_type}
                      {log.entity_id ? ` · ${log.entity_id.slice(0, 8)}…` : ""} ·{" "}
                      {log.profiles?.full_name ?? log.actor_id?.slice(0, 8) ?? "Sistem"}
                    </p>
                  </div>
                  <span className="text-xs text-ink-500">{formatDateTime(log.created_at)}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-500">
                  <code className="rounded bg-ink-50 px-1.5 py-0.5 font-mono text-[11px] text-ink-600">
                    {log.action}
                  </code>
                  {log.metadata && Object.keys(log.metadata).length ? (
                    <details className="inline-block">
                      <summary className="cursor-pointer text-brand-700 hover:underline">Metadata</summary>
                      <pre className="mt-1 max-w-full overflow-x-auto rounded-md bg-ink-50 p-2 text-[11px] text-ink-700">
                        {JSON.stringify(log.metadata, null, 2)}
                      </pre>
                    </details>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <EmptyState
          icon={<ScrollText className="size-10" aria-hidden />}
          title="Belum ada catatan audit"
          description="Aktivitas admin akan muncul di sini setelah tindakan dilakukan."
        />
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3 text-sm">
          <p className="text-ink-500">
            Halaman {page} dari {totalPages}
          </p>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link href={qs(page - 1)} className={buttonClass({ variant: "outline", size: "sm" })}>
                Sebelumnya
              </Link>
            ) : null}
            {page < totalPages ? (
              <Link href={qs(page + 1)} className={buttonClass({ variant: "outline", size: "sm" })}>
                Berikutnya
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
