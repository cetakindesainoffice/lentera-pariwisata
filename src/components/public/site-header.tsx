import Link from "next/link";
import { Bus, Menu, MessageCircle, Phone } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import type { AppSettings } from "@/types";

function WhatsAppIcon({ className }: { className?: string }) {
  return <MessageCircle className={className} aria-hidden />;
}

function waLink(number: string | null): string | null {
  if (!number) return null;
  const digits = number.replace(/\D/g, "").replace(/^0/, "62");
  return `https://wa.me/${digits}`;
}

export function SiteHeader({ settings }: { settings: AppSettings }) {
  const whatsapp = waLink(settings.whatsapp);

  return (
    <header className="sticky top-0 z-40 border-b border-ink-200 bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-lg bg-brand-700 text-white">
            <Bus className="size-5" aria-hidden />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-bold tracking-tight text-ink-900">
              {settings.company_name}
            </span>
            <span className="block text-[11px] text-ink-500">Sewa Bus Pariwisata</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <Link href="/" className="rounded-md px-3 py-2 text-sm font-medium text-ink-600 hover:bg-ink-100">
            Beranda
          </Link>
          <Link href="/cari" className="rounded-md px-3 py-2 text-sm font-medium text-ink-600 hover:bg-ink-100">
            Cari Bus
          </Link>
          <Link
            href="/cek-pesanan"
            className="rounded-md px-3 py-2 text-sm font-medium text-ink-600 hover:bg-ink-100"
          >
            Cek Pesanan
          </Link>
          <Link href="/kontak" className="rounded-md px-3 py-2 text-sm font-medium text-ink-600 hover:bg-ink-100">
            Kontak
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          {settings.phone ? (
            <a
              href={`tel:${settings.phone.replace(/\s/g, "")}`}
              className="hidden items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-ink-600 hover:bg-ink-100 lg:flex"
            >
              <Phone className="size-4" aria-hidden />
              {settings.phone}
            </a>
          ) : null}
          {whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass({ variant: "outline", size: "sm", className: "hidden sm:inline-flex" })}
            >
              <WhatsAppIcon className="size-4" />
              WhatsApp
            </a>
          ) : null}
          <Link href="/cari" className={buttonClass({ size: "sm" })}>
            Pesan Sekarang
          </Link>
          <details className="relative md:hidden">
            <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-md border border-ink-300 text-ink-600">
              <Menu className="size-4" aria-hidden />
              <span className="sr-only">Menu</span>
            </summary>
            <div className="absolute right-0 mt-2 w-44 rounded-lg border border-ink-200 bg-white p-1.5 shadow-lg">
              {[
                ["/", "Beranda"],
                ["/cari", "Cari Bus"],
                ["/cek-pesanan", "Cek Pesanan"],
                ["/kontak", "Kontak"],
                ["/syarat-ketentuan", "Syarat & Ketentuan"],
              ].map(([href, label]) => (
                <Link
                  key={href}
                  href={href as string}
                  className="block rounded-md px-3 py-2 text-sm text-ink-700 hover:bg-ink-100"
                >
                  {label}
                </Link>
              ))}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
