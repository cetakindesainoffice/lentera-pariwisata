"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  {
    id: "eksterior",
    label: "Eksterior",
    src: "/images/hero-bus.svg",
    alt: "Tampilan eksterior armada bus PO Bus Lentera Pariwisata",
    caption: "Body bersih dan terawat, siap untuk perjalanan jauh maupun dalam kota.",
  },
  {
    id: "kursi",
    label: "Kursi Penumpang",
    src: "/images/interior-seats.svg",
    alt: "Kursi penumpang yang nyaman dengan ruang kaki lega",
    caption: "Kursi reclining dengan headrest empuk untuk rombongan yang lebih nyaman.",
  },
  {
    id: "bagasi",
    label: "Bagasi Luas",
    src: "/images/interior-luggage.svg",
    alt: "Bagasi luas untuk koper dan perlengkapan rombongan",
    caption: "Ruang bagasi luas menampung koper dan perlengkapan perjalanan rombongan.",
  },
  {
    id: "toilet-audio",
    label: "Toilet & Audio",
    src: "/images/interior-toilet-audio.svg",
    alt: "Fasilitas toilet dan sistem audio di dalam kabin bus",
    caption: "Fasilitas toilet dan sistem audio untuk perjalanan jarak jauh.",
  },
  {
    id: "kokpit",
    label: "Kokpit Kru",
    src: "/images/interior-cockpit.svg",
    alt: "Kokpit dan dasbor kru bus",
    caption: "Kokpit rapi dengan perangkat keselamatan yang diperiksa sebelum berangkat.",
  },
] as const;

export function InteriorShowcase() {
  const [activeId, setActiveId] = useState<(typeof TABS)[number]["id"]>("eksterior");
  const active = TABS.find((tab) => tab.id === activeId) ?? TABS[0];

  return (
    <div>
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-medium leading-tight tracking-tight md:text-4xl">
          <span className="text-ink-500">Lihat lebih dekat</span>{" "}
          <span className="text-ink-900">kenyamanan kabin kami</span>
        </h2>
      </div>

      <div className="mt-7 flex justify-center">
        <div
          role="tablist"
          aria-label="Sorotan interior bus"
          className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-ink-100 p-1.5"
        >
          {TABS.map((tab) => {
            const isActive = tab.id === activeId;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`interior-tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls="interior-panel"
                onClick={() => setActiveId(tab.id)}
                className={cn(
                  "whitespace-nowrap rounded-full px-4 py-2 text-xs font-medium transition-colors",
                  isActive
                    ? "bg-white text-ink-900 shadow-sm"
                    : "text-ink-500 hover:text-ink-900",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        id="interior-panel"
        role="tabpanel"
        aria-labelledby={`interior-tab-${active.id}`}
        className="relative mt-8 aspect-[16/10] overflow-hidden rounded-[28px] bg-ink-100 sm:aspect-[16/9]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={active.id}
          src={active.src}
          alt={active.alt}
          loading="lazy"
          className="fade-in h-full w-full object-cover"
        />
        <span className="absolute left-5 top-5 rounded-full border border-white/30 bg-white/20 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
          {active.label}
        </span>
        <Link
          href="/cari"
          className="absolute right-4 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-full border border-white/30 bg-white/20 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-white/30 sm:right-6"
        >
          Lihat Detail
          <ArrowUpRight className="size-4" strokeWidth={1.5} aria-hidden />
        </Link>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-5 pb-5 pt-20">
          <p className="max-w-md text-xs leading-relaxed text-white/85 sm:text-sm">{active.caption}</p>
        </div>
      </div>
    </div>
  );
}
