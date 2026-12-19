"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Bus, Menu, MessageCircle, Phone, Search, X } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AppSettings } from "@/types";

const NAV = [
  { href: "/", label: "Beranda" },
  { href: "/#armada", label: "Armada" },
  { href: "/cari", label: "Rute & Tarif" },
  { href: "/syarat-ketentuan", label: "Syarat & Ketentuan" },
] as const;

const MOBILE_LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/#armada", label: "Armada" },
  { href: "/#kategori", label: "Kategori Armada" },
  { href: "/cari", label: "Rute & Tarif" },
  { href: "/cek-pesanan", label: "Cek Pesanan" },
  { href: "/syarat-ketentuan", label: "Syarat & Ketentuan" },
  { href: "/kontak", label: "Kontak" },
] as const;

function waLink(number: string | null): string | null {
  if (!number) return null;
  const digits = number.replace(/\D/g, "").replace(/^0/, "62");
  return `https://wa.me/${digits}`;
}

function isActive(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/";
  if (href.startsWith("/#")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader({ settings }: { settings: AppSettings }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const whatsapp = waLink(settings.whatsapp);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4">
      <div className="relative mx-auto flex max-w-[1280px] items-center justify-between gap-3 rounded-[22px] border border-ink-200/80 bg-white/90 px-3 py-2.5 shadow-[0_4px_24px_rgb(0,0,0,0.04)] backdrop-blur-xl sm:px-4 lg:rounded-full lg:px-5">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 pl-1" aria-label={settings.company_name}>
          <span className="grid size-9 place-items-center rounded-xl bg-brand-700 text-white">
            <Bus className="size-[18px]" strokeWidth={1.5} aria-hidden />
          </span>
          <span className="leading-tight">
            <span className="block max-w-[168px] truncate text-[13px] font-semibold tracking-tight text-ink-900 sm:max-w-none sm:text-sm">
              {settings.company_name}
            </span>
            <span className="mt-0.5 hidden text-[10px] font-medium uppercase tracking-[0.2em] text-ink-500 xl:block">
              Sewa Bus Pariwisata
            </span>
          </span>
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 rounded-full bg-ink-100 p-1.5 lg:flex"
        >
          {NAV.map((item) => {
            const active = isActive(item.href, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors",
                  active
                    ? "bg-white text-ink-900 shadow-sm"
                    : "text-ink-500 hover:text-ink-900",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/cek-pesanan"
            className="hidden items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-medium text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-900 md:inline-flex"
          >
            <Search className="size-4" strokeWidth={1.5} aria-hidden />
            Cek Pesanan
          </Link>
          <Link
            href="/cari"
            className={buttonClass({
              size: "sm",
              className: "hidden rounded-xl px-5 py-2.5 sm:inline-flex",
            })}
          >
            Pesan Bus
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            className="grid size-10 place-items-center rounded-xl bg-ink-100 text-ink-900 transition-colors hover:bg-ink-200 lg:hidden"
          >
            {open ? (
              <X className="size-5" strokeWidth={1.5} aria-hidden />
            ) : (
              <Menu className="size-5" strokeWidth={1.5} aria-hidden />
            )}
          </button>
        </div>

        {open ? (
          <div className="absolute inset-x-0 top-[calc(100%+10px)] z-50 rounded-[22px] border border-ink-200 bg-white p-3 shadow-[0_18px_50px_rgb(0,0,0,0.12)] lg:hidden">
            <nav aria-label="Navigasi seluler" className="grid gap-0.5">
              {MOBILE_LINKS.map((item) => {
                const active = isActive(item.href, pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "rounded-xl px-4 py-2.5 text-sm font-medium transition-colors",
                      active ? "bg-ink-100 text-ink-900" : "text-ink-600 hover:bg-ink-100 hover:text-ink-900",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-3 grid gap-2 border-t border-ink-200 pt-3">
              <Link
                href="/cari"
                onClick={() => setOpen(false)}
                className={buttonClass({ className: "w-full rounded-xl" })}
              >
                <Bus className="size-4" strokeWidth={1.5} aria-hidden />
                Pesan Bus
              </Link>
              <div className="grid grid-cols-2 gap-2">
                {whatsapp ? (
                  <a
                    href={whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClass({ variant: "outline", className: "w-full rounded-xl" })}
                  >
                    <MessageCircle className="size-4" strokeWidth={1.5} aria-hidden />
                    WhatsApp
                  </a>
                ) : null}
                {settings.phone ? (
                  <a
                    href={`tel:${settings.phone.replace(/\s/g, "")}`}
                    className={buttonClass({ variant: "outline", className: "w-full rounded-xl" })}
                  >
                    <Phone className="size-4" strokeWidth={1.5} aria-hidden />
                    Telepon
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}
