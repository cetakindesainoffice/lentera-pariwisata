import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, Check, CircleCheck, MapPin, Users, X } from "lucide-react";
import { getBusBySlug, getPriceMatrixForBus } from "@/lib/data";
import { busCoverImage } from "@/lib/bus-visual";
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
  const cover = busCoverImage(bus);

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
        <Link href="/" className="transition-colors hover:text-ink-900">Beranda</Link>
        <span>/</span>
        <Link href="/cari" className="transition-colors hover:text-ink-900">Cari Bus</Link>
        <span>/</span>
        <span className="font-medium text-ink-700">{bus.name}</span>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px] lg:gap-10">
        <div>
          <div className="overflow-hidden rounded-[24px] border border-ink-200 bg-white">
            <div className="relative aspect-[16/10] bg-ink-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover} alt={bus.name} className="h-full w-full object-cover" />
              <span className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-ink-900 backdrop-blur-sm">
                {bus.bus_type ?? "Bus"} · {bus.capacity} seat
              </span>
            </div>
            {bus.bus_images && bus.bus_images.length > 1 ? (
              <div className="grid grid-cols-4 gap-2 p-3">
                {bus.bus_images.slice(0, 8).map((image) => (
                  <div key={image.id} className="aspect-[4/3] overflow-hidden rounded-xl bg-ink-100">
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

          <div className="mt-7">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-medium tracking-tight text-ink-900 md:text-4xl">{bus.name}</h1>
              <Badge className="bg-ink-100 text-ink-700 ring-ink-200">{bus.bus_type ?? "Bus"}</Badge>
              {bus.operational_status === "maintenance" ? (
                <Badge className="bg-red-50 text-red-700 ring-red-200">Dalam perawatan</Badge>
              ) : null}
            </div>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-500">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" strokeWidth={1.5} aria-hidden /> {bus.plate_number}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-4" strokeWidth={1.5} aria-hidden /> {bus.capacity} penumpang
              </span>
            </p>
            {bus.description ? (
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-500 md:text-base">
                {bus.description}
              </p>
            ) : null}
          </div>

          <section className="mt-9">
            <h2 className="text-xl font-medium tracking-tight text-ink-900">Fasilitas</h2>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {(bus.facilities ?? []).length ? (
                bus.facilities.map((facility) => (
                  <div
                    key={facility}
                    className="flex items-center gap-2.5 rounded-xl border border-ink-200 bg-white px-4 py-3 text-sm text-ink-700"
                  >
                    <Check className="size-4 text-brand-500" strokeWidth={1.5} aria-hidden />
                    {facility}
                  </div>
                ))
              ) : (
                <p className="text-sm text-ink-500">Informasi fasilitas belum tersedia.</p>
              )}
            </div>
          </section>

          <section className="mt-9">
            <h2 className="text-xl font-medium tracking-tight text-ink-900">Harga per tujuan</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-500">
              Harga per hari, sudah termasuk unit, BBM, supir, dan kernet.
            </p>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-ink-200 bg-white">
              <table className="w-full text-sm">
                <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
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
                        <td className="px-4 py-3.5 font-medium text-ink-900">
                          {price.destination.city_name}
                        </td>
                        <td className="px-4 py-3.5 text-ink-500">{price.destination.min_days} hari</td>
                        <td className="px-4 py-3.5 text-right font-semibold tracking-tight text-ink-900">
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

          <section className="mt-9 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-brand-700 p-6 text-white">
              <h3 className="flex items-center gap-2 text-sm font-medium">
                <CircleCheck className="size-4" strokeWidth={1.5} aria-hidden /> Sudah termasuk
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-white/80">
                {INCLUDED.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check className="size-3.5" strokeWidth={1.5} aria-hidden /> {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-ink-100 p-6 text-ink-900">
              <h3 className="flex items-center gap-2 text-sm font-medium">
                <X className="size-4" strokeWidth={1.5} aria-hidden /> Belum termasuk
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-ink-600">
                {EXCLUDED.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <X className="size-3.5" strokeWidth={1.5} aria-hidden /> {item}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <Link
            href="/cari"
            className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-ink-600 transition-colors hover:text-ink-900"
          >
            <ArrowLeft className="size-4" strokeWidth={1.5} aria-hidden />
            Kembali ke pencarian armada
          </Link>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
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

          <div className="mt-4 rounded-[24px] bg-ink-100 p-5 text-sm text-ink-600">
            <h3 className="font-medium text-ink-900">Ketentuan singkat</h3>
            <ul className="mt-2.5 space-y-2 text-[13px] leading-relaxed">
              <li>• DP 30% untuk mengunci jadwal, pelunasan maksimal H-1.</li>
              <li>• Pembatalan H-14+ mengembalikan 50% DP.</li>
              <li>• Reschedule maksimal 1× dan diajukan minimal H-7.</li>
              <li>• Overtime dan biaya di luar sewa dihitung terpisah.</li>
            </ul>
            <Link
              href="/syarat-ketentuan"
              className="mt-3 inline-block text-xs font-medium text-ink-900 underline underline-offset-2 hover:text-ink-600"
            >
              Baca Syarat & Ketentuan lengkap
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
