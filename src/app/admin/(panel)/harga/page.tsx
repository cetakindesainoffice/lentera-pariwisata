import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { deletePriceAction } from "@/server/actions/admin";
import { formatCurrency } from "@/lib/format";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/card";
import { PriceForm } from "@/components/admin/price-form";
import { ActionButton } from "@/components/admin/action-button";
import type { Bus, BusDestinationPrice, Destination } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminPricesPage() {
  await requireAdmin();
  const supabase = createAdminClient();

  const [{ data: busesRaw }, { data: destinationsRaw }, { data: pricesRaw }] = await Promise.all([
    supabase.from("buses").select("id, name, is_active").order("name"),
    supabase.from("destinations").select("id, city_name, is_active").order("city_name"),
    supabase
      .from("bus_destination_prices")
      .select("*, buses(name), destinations(city_name)")
      .order("created_at"),
  ]);

  const buses = (busesRaw ?? []) as Array<Pick<Bus, "id" | "name" | "is_active">>;
  const destinations = (destinationsRaw ?? []) as Array<Pick<Destination, "id" | "city_name" | "is_active">>;
  const prices = (pricesRaw ?? []) as Array<
    BusDestinationPrice & { buses: { name: string } | null; destinations: { city_name: string } | null }
  >;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-ink-900">Harga</h1>
        <p className="mt-0.5 text-sm text-ink-500">Matriks harga sewa per unit per tujuan (per hari)</p>
      </div>

      <Card>
        <CardHeader title="Tambah / perbarui harga" />
        <CardBody>
          <PriceForm
            buses={buses.map((bus) => ({ id: bus.id, name: bus.name }))}
            destinations={destinations.map((destination) => ({ id: destination.id, name: destination.city_name }))}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Matriks harga" description={`${prices.length} pasangan unit–tujuan`} />
        {prices.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Unit</th>
                  <th className="px-4 py-3 font-medium">Tujuan</th>
                  <th className="px-4 py-3 text-right font-medium">Harga / hari</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {prices.map((price) => (
                  <tr key={price.id}>
                    <td className="px-4 py-3 font-medium text-ink-900">{price.buses?.name ?? "-"}</td>
                    <td className="px-4 py-3 text-ink-700">{price.destinations?.city_name ?? "-"}</td>
                    <td className="px-4 py-3 text-right font-semibold text-brand-700">
                      {formatCurrency(price.price_per_day)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <ActionButton
                        action={deletePriceAction.bind(null, price.id)}
                        label="Hapus"
                        variant="ghost"
                        size="sm"
                        confirmText="Hapus harga ini?"
                        successMessage="Harga dihapus."
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <CardBody>
            <EmptyState title="Belum ada harga" description="Tambahkan harga unit untuk setiap tujuan." />
          </CardBody>
        )}
      </Card>
    </div>
  );
}
