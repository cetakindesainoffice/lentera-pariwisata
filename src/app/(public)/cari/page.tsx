import Link from "next/link";
import type { Metadata } from "next";
import { Bus, CalendarX, MapPin, Search } from "lucide-react";
import { getActiveDestinations, getSettings } from "@/lib/data";
import { searchAvailableBuses } from "@/lib/availability";
import { todayInJakarta, formatCurrency, formatDate } from "@/lib/format";
import { totalDays } from "@/lib/pricing";
import { SearchWidget } from "@/components/public/search-widget";
import { BusCard } from "@/components/public/bus-card";
import { AddToCartButton } from "@/components/public/add-to-cart-button";
import { CartBar } from "@/components/public/cart-bar";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Cari Bus Tersedia",
};

type SearchParams = Promise<{
  destination?: string;
  start?: string;
  end?: string;
  pax?: string;
}>;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const [settings, destinations] = await Promise.all([getSettings(), getActiveDestinations()]);
  const today = todayInJakarta();

  const destination = destinations.find((item) => item.id === params.destination);
  const startDate = params.start && DATE_RE.test(params.start) ? params.start : "";
  const endDate = params.end && DATE_RE.test(params.end) ? params.end : "";
  const pax = Math.max(1, Number(params.pax) || 1);

  const hasQuery = Boolean(destination && startDate && endDate);
  const days = hasQuery ? totalDays(startDate, endDate) : 0;
  const rangeValid = hasQuery && days > 0 && startDate >= today;
  const meetsMinDays = rangeValid && destination ? days >= destination.min_days : false;

  const searchResult =
    rangeValid && meetsMinDays && destination
      ? await searchAvailableBuses({
          destinationId: destination.id,
          startDate,
          endDate,
          passengerCount: pax,
        })
      : null;

  return (
    <div className="container-page py-8 pb-24">
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
        <Link href="/" className="hover:text-brand-700">Beranda</Link>
        <span>/</span>
        <span className="font-medium text-ink-700">Cari Bus</span>
      </div>

      <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink-900">Cari bus pariwisata</h1>
      <p className="mt-1 text-sm text-ink-500">
        Pilih tujuan, tanggal, dan jumlah penumpang untuk melihat unit yang tersedia.
      </p>

      <div className="mt-6 rounded-xl border border-ink-200 bg-white p-4">
        <SearchWidget
          destinations={destinations}
          today={today}
          defaultDestination={destination?.id}
          compact
        />
      </div>

      {!destinations.length ? (
        <div className="mt-8">
          <Alert tone="warning" title="Belum ada tujuan aktif">
            Data tujuan belum tersedia. Jalankan seed atau tambahkan melalui panel admin.
          </Alert>
        </div>
      ) : null}

      {hasQuery && !rangeValid ? (
        <div className="mt-6">
          <Alert tone="danger" title="Rentang tanggal tidak valid">
            Pastikan tanggal mulai tidak di masa lalu dan tanggal selesai tidak sebelum tanggal mulai.
          </Alert>
        </div>
      ) : null}

      {rangeValid && destination && !meetsMinDays ? (
        <div className="mt-6">
          <Alert tone="warning" title="Durasi sewa terlalu singkat">
            Tujuan {destination.city_name} memiliki durasi minimal {destination.min_days} hari.
            Anda memilih {days} hari.
          </Alert>
        </div>
      ) : null}

      {!hasQuery ? (
        <div className="mt-8">
          <EmptyState
            icon={<Search className="size-10" aria-hidden />}
            title="Mulai pencarian"
            description="Pilih kota tujuan, tanggal mulai, dan tanggal selesai pada formulir di atas."
          />
        </div>
      ) : null}

      {searchResult && destination ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_300px]">
          <div>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-ink-900">
                  {searchResult.results.length} unit tersedia
                </h2>
                <p className="text-sm text-ink-500">
                  {destination.city_name} · {formatDate(startDate)} – {formatDate(endDate)} ·{" "}
                  {days} hari · {pax} penumpang
                </p>
              </div>
              <Link href={`/cari?destination=${destination.id}`} className={buttonClass({ variant: "ghost", size: "sm" })}>
                Ubah pencarian
              </Link>
            </div>

            {searchResult.results.length ? (
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                {searchResult.results.map((result) => (
                  <BusCard
                    key={result.bus.id}
                    bus={result.bus}
                    pricePerDay={result.pricePerDay}
                    subtotal={result.subtotal}
                    action={
                      <AddToCartButton
                        context={{
                          destinationId: destination.id,
                          destinationName: destination.city_name,
                          startDate,
                          endDate,
                          totalDays: days,
                        }}
                        item={{
                          busId: result.bus.id,
                          name: result.bus.name,
                          plate: result.bus.plate_number,
                          pricePerDay: result.pricePerDay,
                          capacity: result.bus.capacity,
                        }}
                      />
                    }
                  />
                ))}
              </div>
            ) : (
              <div className="mt-5">
                <EmptyState
                  icon={<CalendarX className="size-10" aria-hidden />}
                  title="Tidak ada unit tersedia"
                  description="Semua unit sudah dipesan pada tanggal tersebut. Coba geser tanggal atau pilih tujuan lain."
                  action={
                    <Link href="/kontak" className={buttonClass({ variant: "outline", size: "sm" })}>
                      Hubungi admin
                    </Link>
                  }
                />
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-xl border border-ink-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-ink-900">Ringkasan pencarian</h3>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-500">Tujuan</dt>
                  <dd className="text-right font-medium text-ink-900">{destination.city_name}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-500">Tanggal</dt>
                  <dd className="text-right font-medium text-ink-900">
                    {formatDate(startDate)} – {formatDate(endDate)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-500">Durasi</dt>
                  <dd className="text-right font-medium text-ink-900">{days} hari</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-500">Penumpang</dt>
                  <dd className="text-right font-medium text-ink-900">{pax} orang</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-500">Unit tersedia</dt>
                  <dd className="text-right font-medium text-ink-900">{searchResult.results.length}</dd>
                </div>
                {searchResult.results.length ? (
                  <div className="flex items-start justify-between gap-3 border-t border-ink-100 pt-2">
                    <dt className="text-ink-500">Estimasi termurah</dt>
                    <dd className="text-right font-semibold text-brand-700">
                      {formatCurrency(
                        Math.min(...searchResult.results.map((result) => result.subtotal)),
                      )}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>

            <div className="rounded-xl border border-brand-200 bg-brand-50 p-5 text-sm text-brand-900">
              <p className="flex items-center gap-2 font-semibold">
                <MapPin className="size-4" aria-hidden /> Harga all-in
              </p>
              <p className="mt-1.5 leading-relaxed text-brand-800/90">
                Harga sudah termasuk unit, BBM, supir, dan kernet. Tol, parkir, tiket wisata, feri,
                serta makan/akomodasi kru dibayar terpisah oleh penyewa.
              </p>
              <p className="mt-2 text-xs text-brand-800/80">
                DP {settings.dp_percentage}% · pelunasan maksimal H-1.
              </p>
            </div>

            <div className="rounded-xl border border-ink-200 bg-white p-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                <Bus className="size-4 text-brand-700" aria-hidden /> Butuh bantuan?
              </p>
              <p className="mt-1 text-sm text-ink-500">
                Hubungi admin untuk rombongan besar atau kebutuhan khusus.
              </p>
              <Link href="/kontak" className={buttonClass({ variant: "outline", size: "sm", className: "mt-3 w-full" })}>
                Hubungi Kami
              </Link>
            </div>
          </aside>
        </div>
      ) : null}

      <CartBar />
    </div>
  );
}
