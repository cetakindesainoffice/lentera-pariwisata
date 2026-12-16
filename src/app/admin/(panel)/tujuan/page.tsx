import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/card";
import { DestinationForm } from "@/components/admin/destination-form";
import type { Destination } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminDestinationsPage() {
  await requireAdmin();
  const supabase = createAdminClient();
  const { data } = await supabase.from("destinations").select("*").order("city_name");
  const destinations = (data ?? []) as Destination[];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-ink-900">Tujuan</h1>
        <p className="mt-0.5 text-sm text-ink-500">{destinations.length} tujuan terdaftar</p>
      </div>

      <Card>
        <CardHeader title="Daftar tujuan" />
        {destinations.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Kota</th>
                  <th className="px-4 py-3 font-medium">Provinsi</th>
                  <th className="px-4 py-3 font-medium">Durasi min.</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {destinations.map((destination) => (
                  <tr key={destination.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink-900">{destination.city_name}</p>
                      <p className="text-xs text-ink-500">/{destination.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-ink-700">{destination.province ?? "-"}</td>
                    <td className="px-4 py-3 text-ink-700">{destination.min_days} hari</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium ${destination.is_active ? "text-emerald-700" : "text-red-600"}`}>
                        {destination.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <CardBody>
            <EmptyState title="Belum ada tujuan" description="Tambahkan tujuan pertama melalui formulir di bawah." />
          </CardBody>
        )}
      </Card>

      <Card>
        <CardHeader title="Tambah tujuan baru" />
        <CardBody>
          <DestinationForm />
        </CardBody>
      </Card>
    </div>
  );
}
