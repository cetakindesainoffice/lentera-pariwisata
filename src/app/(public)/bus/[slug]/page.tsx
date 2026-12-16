import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Bus as BusIcon, Check, CircleCheck, MapPin, Snowflake, Users, X } from "lucide-react";
import { getBusBySlug, getPriceMatrixForBus, primaryImage } from "@/lib/data";
import { formatCurrency, todayInJakarta } from "@/lib/format";
import { Badge } from "@/components/ui/card";
import { BusBookingWidget } from "@/components/public/bus-booking-widget";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const bus = await getBusBySlug(slug);
  return {
    title: bus ? bus.name : "Detail Unit",
    description: bus?.description ?? "Detail armada bus pariwisata.",
  };
}

const INCLUDED = ["Unit bus", "BBM", "Supir", "Kernet"];
const EXCLUDED = ["Tol & parkir", "Tiket wisata", "Feri", "Makan & akomodasi kru", "Tips", "Overtime"];

export default async function BusDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const bus = await getBusBySlug(slug);
  if (!bus) notFound();

  const prices = await getPriceMatrixForBus(bus.id);
  const cover = primaryImage(bus);

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
        <Link href="/" className="hover:text-brand-700">Beranda</Link>
        <span>/</span>
        <Link href="/cari" className="hover:text-brand-700">Cari Bus</Link>
        <span>/</span>
        <span className="font-medium text-ink-700">{bus.name}</span>
      </div>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <div className="overflow-hidden rounded-xl border border-ink-200 bg-white">
            <div className="relative aspect-[16/9] bg-ink-100">
              {cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover} alt={bus.name} className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full place-items-center text-ink-300">
                  <BusIcon className="size-16" aria-hidden />
                </div>
              )}
            </div>
            {bus.bus_images && bus.bus_images.length > 1 ? (
              <div className="grid grid-cols-4 gap-2 p-2">
                {bus.bus_images.slice(0, 8).map((image) => (
                  <div key={image.id} className="aspect-[4/3] overflow-hidden rounded-md bg-ink-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image.image_url}
                      alt={image.alt_text ?? bus.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="mt-6">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-ink-900">{bus.name}</h1>
              <Badge className="bg-brand-50 text-brand-800 ring-brand-200">{bus.bus_type ?? "Bus"}</Badge>
              {bus.operational_status === "maintenance" ? (
                <Badge className="bg-red-100 text-red-700 ring-red-200">Dalam perawatan</Badge>
              ) : null}
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-500">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" aria-hidden /> {bus.plate_number}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-4" aria-hidden /> {bus.capacity} penumpang
              </span>
            </p>
            {bus.description ? (
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-600">{bus.description}</p>
            ) : null}
          </div>

          <section className="mt-8">
            <h2 className="text-lg font-semibold text-ink-900">Fasilitas</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {(bus.facilities ?? []).length ? (
                bus.facilities.map((facility) => (
                  <div
                    key={facility}
                    className="flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm text-ink-700"
                  >
                    <Snowflake className="size-4 text-brand-600" aria-hidden />
                    {facility}
                  </div>
                ))
              ) : (
                <p className="text-sm text-ink-500">Informasi fasilitas belum tersedia.</p>
              )}
            </div>
          </section>

          <section className="mt-8">
            <h2 className="text-lg font-semibold text-ink-900">Harga per tujuan</h2>
            <p className="mt-1 text-sm text-ink-500">Harga per hari, sudah termasuk unit, BBM, supir, dan kernet.</p>
            <div className="mt-3 overflow-x-auto rounded-xl border border-ink-200 bg-white">
              <table className="w-full text-sm">
                <thead className="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Tujuan</th>
                    <th className="px-4 py-3 font-medium">Durasi minimum</th>
                    <th className="px-4 py-3 text-right font-medium">Harga / hari</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {prices.length ? (
                    prices.map((price) => (
                      <tr key={price.id}>
                        <td className="px-4 py-3 font-medium text-ink-800">{price.destination.city_name}</td>
                        <td className="px-4 py-3 text-ink-500">{price.destination.min_days} hari</td>
                        <td className="px-4 py-3 text-right font-semibold text-brand-700">
                          {formatCurrency(price.price_per_day)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-ink-500">
                        Harga belum tersedia.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                <CircleCheck className="size-4" aria-hidden /> Sudah termasuk
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm text-emerald-900/90">
                {INCLUDED.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check className="size-3.5" aria-hidden /> {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                <X className="size-4" aria-hidden /> Belum termasuk
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm text-amber-900/90">
                {EXCLUDED.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <X className="size-3.5" aria-hidden /> {item}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <BusBookingWidget
            busId={bus.id}
            busName={bus.name}
            plate={bus.plate_number}
            capacity={bus.capacity}
            today={todayInJakarta()}
            prices={prices.map((price) => ({
              destinationId: price.destination_id,
              destinationName: price.destination.city_name,
              minDays: price.destination.min_days,
              pricePerDay: Number(price.price_per_day),
            }))}
          />

          <div className="mt-4 rounded-xl border border-ink-200 bg-white p-5 text-sm text-ink-600">
            <h3 className="font-semibold text-ink-900">Ketentuan singkat</h3>
            <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed">
              <li>• DP 30% untuk mengunci jadwal, pelunasan maksimal H-1.</li>
              <li>• Pembatalan H-14+ mengembalikan 50% DP.</li>
              <li>• Reschedule maksimal 1× dan diajukan minimal H-7.</li>
              <li>• Overtime dan biaya di luar sewa dihitung terpisah.</li>
            </ul>
            <Link href="/syarat-ketentuan" className="mt-3 inline-block text-xs font-medium text-brand-700 hover:underline">
              Baca Syarat & Ketentuan lengkap
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
