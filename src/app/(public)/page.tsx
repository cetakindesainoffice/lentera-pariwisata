import Link from "next/link";
import {
  ArrowRight,
  Bus,
  CalendarCheck,
  CircleCheck,
  CreditCard,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { getActiveBuses, getActiveDestinations, getSettings } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import { todayInJakarta } from "@/lib/format";
import { buttonClass } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { SearchWidget } from "@/components/public/search-widget";
import { BusCard } from "@/components/public/bus-card";

const STEPS = [
  { icon: Search, title: "Cari ketersediaan", text: "Pilih tujuan, tanggal, dan jumlah penumpang." },
  { icon: Bus, title: "Pilih unit", text: "Bandingkan armada dan harga, lalu tambahkan ke pesanan." },
  { icon: Upload, title: "Bayar DP", text: "Transfer DP 30% atau lunasi penuh, unggah buktinya." },
  { icon: CalendarCheck, title: "Berangkat", text: "Admin verifikasi, invoice & surat jalan diterbitkan." },
];

export default async function HomePage() {
  const [settings, destinations, buses] = await Promise.all([
    getSettings(),
    getActiveDestinations(),
    getActiveBuses(),
  ]);
  const configured = isSupabaseConfigured();

  return (
    <>
      <section className="hero-pattern relative">
        <div className="container-page relative py-16 sm:py-20 lg:py-24">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-100 ring-1 ring-white/20">
              <Sparkles className="size-3.5" aria-hidden />
              Pemesanan online, harga transparan
            </span>
            <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
              Sewa bus pariwisata untuk rombongan Anda
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-brand-50/90">
              Armada terawat dengan supir dan kernet berpengalaman. Pesan lebih dari satu unit
              dalam satu kode booking, pantau status, dan unggah bukti pembayaran tanpa antre.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-brand-50/80">
              <span className="inline-flex items-center gap-1.5"><CircleCheck className="size-4" aria-hidden /> DP 30%</span>
              <span className="inline-flex items-center gap-1.5"><CircleCheck className="size-4" aria-hidden /> Verifikasi 1×24 jam</span>
              <span className="inline-flex items-center gap-1.5"><CircleCheck className="size-4" aria-hidden /> Harga all-in</span>
            </div>
          </div>

          <div className="relative z-10 mt-10 lg:mt-12">
            <SearchWidget destinations={destinations} today={todayInJakarta()} />
          </div>
        </div>
      </section>

      <div className="container-page -mt-6 pb-4">
        {!configured ? (
          <Alert tone="warning" title="Basis data belum terhubung">
            Isi <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, dan{" "}
            <code>SUPABASE_SERVICE_ROLE_KEY</code> di <code>.env.local</code>, lalu jalankan migrasi
            <code> supabase/migrations</code>. Lihat <code>README.md</code>.
          </Alert>
        ) : null}
      </div>

      <section className="container-page py-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-ink-900">Armada kami</h2>
            <p className="mt-1 text-sm text-ink-500">
              Setiap unit memiliki kapasitas dan fasilitas berbeda. Pilih sesuai kebutuhan rombongan.
            </p>
          </div>
          <Link href="/cari" className={buttonClass({ variant: "outline", size: "sm" })}>
            Lihat semua <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>

        {buses.length ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {buses.slice(0, 3).map((bus) => (
              <BusCard key={bus.id} bus={bus} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-dashed border-ink-300 bg-white p-10 text-center">
            <Bus className="mx-auto size-10 text-ink-300" aria-hidden />
            <p className="mt-3 text-sm text-ink-500">
              Data armada belum tersedia. Tambahkan melalui panel admin atau jalankan seed.
            </p>
          </div>
        )}
      </section>

      <section className="bg-white py-12">
        <div className="container-page">
          <h2 className="text-2xl font-bold tracking-tight text-ink-900">Tujuan populer</h2>
          <p className="mt-1 text-sm text-ink-500">Harga menyesuaikan unit dan durasi sewa.</p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {destinations.length ? (
              destinations.map((destination) => (
                <Link
                  key={destination.id}
                  href={`/cari?destination=${destination.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-medium text-ink-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
                >
                  <MapPin className="size-4 text-brand-600" aria-hidden />
                  {destination.city_name}
                  {destination.min_days > 1 ? (
                    <span className="text-xs text-ink-400">min {destination.min_days} hari</span>
                  ) : null}
                </Link>
              ))
            ) : (
              <p className="text-sm text-ink-500">Belum ada tujuan aktif.</p>
            )}
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight text-ink-900">Cara pesan</h2>
          <p className="mt-1 text-sm text-ink-500">Empat langkah, tanpa perlu datang ke kantor.</p>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <div key={step.title} className="rounded-xl border border-ink-200 bg-white p-5">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-lg bg-brand-50 text-brand-700">
                  <step.icon className="size-5" aria-hidden />
                </span>
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">
                  Langkah {index + 1}
                </span>
              </div>
              <h3 className="mt-3 text-base font-semibold text-ink-900">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-500">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="container-page grid gap-8 lg:grid-cols-3">
          <div className="rounded-xl border border-ink-200 bg-white p-6">
            <ShieldCheck className="size-6 text-brand-700" aria-hidden />
            <h3 className="mt-3 text-base font-semibold">Legal & transparan</h3>
            <p className="mt-1 text-sm text-ink-500">
              Syarat & Ketentuan v{settings.terms_version} ditampilkan sebelum checkout. Aturan DP,
              pembatalan, dan refund jelas sejak awal.
            </p>
            <Link href="/syarat-ketentuan" className="mt-3 inline-flex text-sm font-medium text-brand-700 hover:underline">
              Baca S&K
            </Link>
          </div>
          <div className="rounded-xl border border-ink-200 bg-white p-6">
            <CreditCard className="size-6 text-brand-700" aria-hidden />
            <h3 className="mt-3 text-base font-semibold">Pembayaran fleksibel</h3>
            <p className="mt-1 text-sm text-ink-500">
              DP 30% untuk mengunci jadwal, atau lunas langsung. Transfer bank dan QRIS didukung,
              bukti diunggah langsung dari halaman pesanan.
            </p>
          </div>
          <div className="rounded-xl border border-ink-200 bg-white p-6">
            <CalendarCheck className="size-6 text-brand-700" aria-hidden />
            <h3 className="mt-3 text-base font-semibold">Kelola pesanan mandiri</h3>
            <p className="mt-1 text-sm text-ink-500">
              Cek status, unggah pelunasan, ajukan pembatalan atau reschedule tanpa perlu
              menghubungi admin terlebih dahulu.
            </p>
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <div className="rounded-2xl bg-brand-800 px-6 py-10 text-center sm:px-12">
          <h2 className="text-2xl font-bold text-white">Butuh armada untuk acara besar?</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-brand-50/90">
            Pesan beberapa unit sekaligus dalam satu booking. Tim kami siap membantu menyusun
            rencana perjalanan rombongan Anda.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/cari" className={buttonClass({ variant: "success", size: "lg" })}>
              Mulai Pesan
            </Link>
            {settings.whatsapp ? (
              <a
                href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "").replace(/^0/, "62")}`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass({ variant: "outline", size: "lg", className: "border-white/30 bg-white/10 text-white hover:bg-white/20" })}
              >
                Hubungi via WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
