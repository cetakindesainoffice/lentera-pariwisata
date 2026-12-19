import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bus,
  BusFront,
  Car,
  GraduationCap,
  MapPin,
  MessageCircle,
  Plane,
  Sparkles,
  Users,
} from "lucide-react";
import {
  getActiveBuses,
  getActiveDestinations,
  getMinimumPricePerBus,
  getSettings,
  primaryImage,
} from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import { todayInJakarta } from "@/lib/format";
import { cn } from "@/lib/utils";
import { buttonClass } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { SearchWidget } from "@/components/public/search-widget";
import { FleetShowcase } from "@/components/public/fleet-showcase";
import { InteriorShowcase } from "@/components/public/interior-showcase";

const HERO_TAGS = ["Eksklusif", "Pariwisata", "Study Tour", "Ziarah"];

const STATS = [
  { value: "300+", label: "Perjalanan Sukses" },
  { value: "15+", label: "Unit Armada Terawat" },
  { value: "25+", label: "Kru Berpengalaman" },
  { value: "4.9", label: "Rating Kepuasan" },
];

const CATEGORY_BASE = [
  { title: "Big Bus HDD", caption: "50 Seat", icon: BusFront, href: "/cari" },
  { title: "Big Bus SHD", caption: "45 Seat", icon: Bus, href: "/cari" },
  { title: "Medium Bus", caption: "31 Seat", icon: Car, href: "/cari" },
  { title: "Hiace Premio", caption: "14 Seat", icon: Users, href: "/cari" },
  { title: "Paket Study Tour", caption: "Rombongan sekolah", icon: GraduationCap, href: "/cari" },
  { title: "City Tour Tangerang", caption: "Wisata dalam kota", icon: MapPin, href: "/cari" },
  { title: "Wisata Ziarah", caption: "Perjalanan religi", icon: Sparkles, href: "/cari" },
  { title: "Drop Off Bandara", caption: "Antar jemput bandara", icon: Plane, href: "/cari" },
] as const;

export default async function HomePage() {
  const [settings, destinations, buses, minPrices] = await Promise.all([
    getSettings(),
    getActiveDestinations(),
    getActiveBuses(),
    getMinimumPricePerBus(),
  ]);
  const configured = isSupabaseConfigured();
  const today = todayInJakarta();

  const heroImage =
    buses.map(primaryImage).find((src): src is string => Boolean(src)) ?? "/images/hero-bus.svg";
  const fleetItems = buses.map((bus) => ({
    bus,
    pricePerDay: minPrices[bus.id] ?? null,
  }));
  const tangerangDestination = destinations.find((destination) =>
    /tangerang/i.test(destination.city_name),
  );
  const categories = CATEGORY_BASE.map((category) =>
    category.title === "City Tour Tangerang" && tangerangDestination
      ? { ...category, href: `/cari?destination=${tangerangDestination.id}` }
      : category,
  );
  const whatsapp = settings.whatsapp
    ? `https://wa.me/${settings.whatsapp.replace(/\D/g, "").replace(/^0/, "62")}`
    : null;

  return (
    <>
      {/* A–B. Hero 2 kolom + bar pencarian mengambang */}
      <section className="container-page pt-8 sm:pt-10 lg:pt-12">
        <div className="grid gap-8 lg:grid-cols-[1.02fr_1fr] lg:items-center lg:gap-10 xl:gap-14">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[24px] bg-ink-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={heroImage}
              alt="Armada bus pariwisata PO Bus Lentera Pariwisata"
              className="h-full w-full object-cover"
            />
            <div className="absolute left-4 top-4 flex flex-wrap gap-2 sm:left-5 sm:top-5">
              {["Big Bus 50 Seat", "Medium Bus", "Hiace"].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/25 bg-white/20 px-3 py-1 text-xs font-medium text-white backdrop-blur-md"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h1 className="text-4xl font-medium leading-[1.1] tracking-tight text-ink-900 md:text-5xl lg:text-[54px]">
              Temukan armada terbaik untuk perjalanan nyaman bersama rombongan
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-500 md:text-base">
              Armada terawat, kru berpengalaman, dan harga transparan untuk setiap perjalanan
              rombongan Anda.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              {HERO_TAGS.map((tag, index) => (
                <Link
                  key={tag}
                  href="/cari"
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    index === 0
                      ? "border-ink-900 text-ink-900"
                      : "border-ink-200 text-ink-500 hover:border-ink-400 hover:text-ink-900",
                  )}
                >
                  {tag}
                </Link>
              ))}
            </div>

            <div className="mt-6 grid grid-cols-12 items-center gap-4 rounded-[20px] bg-brand-700 p-5 text-white">
              <div className="col-span-7">
                <span className="inline-flex rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90">
                  Jelajahi
                </span>
                <Link
                  href="#armada"
                  className="mt-2.5 inline-flex items-start gap-1.5 text-lg font-medium leading-snug tracking-tight hover:underline"
                >
                  Lihat Katalog Armada Kami
                  <ArrowUpRight className="mt-1 size-4 shrink-0" strokeWidth={1.5} aria-hidden />
                </Link>
                <p className="mt-1.5 text-xs leading-relaxed text-white/65">
                  Armada terawat, kabin nyaman, dan kru berpengalaman untuk rombongan Anda.
                </p>
              </div>
              <div className="col-span-5 overflow-hidden rounded-xl bg-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/interior-seats.svg"
                  alt="Interior kabin PO Bus Lentera Pariwisata"
                  className="aspect-[4/3] h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>

        {!configured ? (
          <div className="mt-6">
            <Alert tone="warning" title="Basis data belum terhubung">
              Isi <code>NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, dan{" "}
              <code>SUPABASE_SERVICE_ROLE_KEY</code> di <code>.env.local</code>, lalu jalankan
              migrasi <code>supabase/migrations</code>. Lihat <code>README.md</code>.
            </Alert>
          </div>
        ) : null}

        <div className="mt-8 sm:mt-10">
          <SearchWidget destinations={destinations} today={today} />
        </div>
      </section>

      {/* C. Tentang kami — tipografi kontras + foto miring */}
      <section id="tentang" className="container-page scroll-mt-28 py-14 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-14">
          <div>
            <span className="inline-flex rounded-full border border-ink-200 px-3 py-1 text-xs font-medium text-ink-500">
              Siapa Kami
            </span>
            <div className="mt-4 overflow-hidden rounded-[24px] bg-ink-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/about-fleet.svg"
                alt="Armada PO Bus Lentera Pariwisata"
                loading="lazy"
                className="aspect-[4/3] h-full w-full object-cover"
              />
            </div>
            <Link href="/kontak" className={buttonClass({ size: "md", className: "mt-6" })}>
              Tentang Lentera
              <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden />
            </Link>
          </div>

          <div>
            <p className="text-2xl font-medium leading-snug tracking-tight text-ink-900 sm:text-3xl lg:text-[34px]">
              <span className="text-ink-500">Kami menghadirkan</span> perjalanan rombongan yang
              tenang, aman, dan tepat waktu
              <span className="mx-1 inline-block align-middle sm:mx-2">
                <span className="block size-12 rotate-12 overflow-hidden rounded-2xl shadow-lg ring-4 ring-white sm:size-16">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/interior-seats.svg"
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </span>
              </span>
              <span className="text-ink-500">dengan armada yang selalu dirawat</span> dan kru
              berpengalaman di setiap rute.
            </p>
            <p className="mt-6 max-w-lg text-sm leading-relaxed text-ink-500 md:text-base">
              PO Bus Lentera Pariwisata melayani perjalanan wisata, study tour, ziarah, hingga
              antar-jemput bandara. Setiap unit diperiksa sebelum berangkat dan harga sewa
              disampaikan transparan sejak awal — termasuk BBM, supir, dan kernet.
            </p>
          </div>
        </div>
      </section>

      {/* D. Statistik pencapaian */}
      <section className="container-page pb-8 sm:pb-12">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
          {STATS.map((stat) => (
            <div key={stat.label}>
              <p className="text-4xl font-medium tracking-tight text-ink-900 md:text-5xl">
                {stat.value}
              </p>
              <p className="mt-1.5 text-xs text-ink-500 md:text-sm">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* E. Kategori armada */}
      <section id="kategori" className="container-page scroll-mt-28 py-14">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="text-3xl font-medium tracking-tight text-ink-900 md:text-4xl">
            Kategori Armada Kami
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-500 md:text-base">
            Pilih kategori yang paling sesuai dengan kebutuhan rombongan Anda.
          </p>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories.map((category, index) => {
            const Icon = category.icon;
            const active = index === 0;
            return (
              <Link
                key={category.title}
                href={category.href}
                className={cn(
                  "flex flex-col items-center justify-center rounded-2xl p-6 text-center transition-all",
                  active
                    ? "bg-brand-700 text-white shadow-md"
                    : "bg-ink-100 text-ink-900 hover:bg-ink-200",
                )}
              >
                <Icon
                  className={cn("size-6", active ? "text-white" : "text-ink-700")}
                  strokeWidth={1.5}
                  aria-hidden
                />
                <span className="mt-4 text-sm font-medium leading-snug tracking-tight">
                  {category.title}
                </span>
                <span
                  className={cn(
                    "mt-1 text-xs",
                    active ? "text-white/60" : "text-ink-500",
                  )}
                >
                  {category.caption}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* F. Armada siap jalan */}
      <section id="armada" className="container-page scroll-mt-28 py-14">
        <FleetShowcase items={fleetItems} />
      </section>

      {/* G. Interior showcase */}
      <section id="interior" className="container-page scroll-mt-28 py-14">
        <InteriorShowcase />
      </section>

      {/* CTA penutup */}
      <section className="container-page pt-6 sm:pt-10">
        <div className="rounded-[28px] bg-brand-700 px-6 py-12 text-center text-white sm:px-12 sm:py-16">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/50">
            Siap berangkat?
          </p>
          <h2 className="mx-auto mt-3 max-w-2xl text-3xl font-medium leading-tight tracking-tight md:text-4xl">
            Rencanakan perjalanan rombongan Anda bersama Lentera
          </h2>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/cari"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-sm font-medium text-ink-900 transition-colors hover:bg-ink-100"
            >
              Cari Armada
              <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden />
            </Link>
            {whatsapp ? (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 text-sm font-medium text-white transition-colors hover:bg-white/20"
              >
                <MessageCircle className="size-4" strokeWidth={1.5} aria-hidden />
                WhatsApp Admin
              </a>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
