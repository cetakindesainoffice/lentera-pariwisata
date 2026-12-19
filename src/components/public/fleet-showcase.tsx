"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Bus } from "lucide-react";
import { busCoverImage } from "@/lib/bus-visual";
import { cn } from "@/lib/utils";
import type { Bus as BusType } from "@/types";

export type FleetItem = {
  bus: BusType;
  pricePerDay: number | null;
};

type Segment = "big" | "medium";

const SEGMENTS: Array<{ id: Segment; label: string }> = [
  { id: "big", label: "Big Bus" },
  { id: "medium", label: "Medium" },
];

function isMediumBus(bus: BusType): boolean {
  const type = bus.bus_type ?? "";
  return /medium|minibus|hiace/i.test(type) || bus.capacity <= 39;
}

function formatShortPrice(value: number): string {
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return `Rp${millions.toLocaleString("id-ID", { maximumFractionDigits: 1 })}jt`;
  }
  if (value >= 1_000) {
    return `Rp${Math.round(value / 1_000).toLocaleString("id-ID")}rb`;
  }
  return `Rp${value.toLocaleString("id-ID")}`;
}

export function FleetShowcase({ items }: { items: FleetItem[] }) {
  const [segment, setSegment] = useState<Segment>("big");
  const visible = items.filter(({ bus }) =>
    segment === "medium" ? isMediumBus(bus) : !isMediumBus(bus),
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-medium tracking-tight text-ink-900 md:text-4xl">
            Armada Siap Jalan
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-500 md:text-base">
            Unit terawat dengan kabin lega dan kru berpengalaman untuk setiap rombongan.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter kategori armada"
          className="inline-flex items-center gap-1 rounded-full bg-ink-100 p-1.5"
        >
          {SEGMENTS.map((item) => {
            const active = segment === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSegment(item.id)}
                className={cn(
                  "rounded-full px-4 py-2 text-xs font-medium transition-colors",
                  active
                    ? "bg-white text-ink-900 shadow-sm"
                    : "text-ink-500 hover:text-ink-900",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {visible.length ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visible.map(({ bus, pricePerDay }) => (
            <Link
              key={bus.id}
              href={`/bus/${bus.slug}`}
              className="group relative block aspect-[4/5] overflow-hidden rounded-[24px] bg-ink-100"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={busCoverImage(bus)}
                alt={bus.name}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute right-4 top-4 rounded-full bg-white px-3 py-1 text-xs font-medium text-ink-900 shadow-sm">
                {bus.operational_status === "on_trip" ? "On Trip" : "Available"}
              </span>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent p-5 pt-24 text-white">
                <div className="flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/65">
                      PO Lentera
                    </p>
                    <p className="mt-1 truncate text-base font-medium leading-snug tracking-tight">
                      {bus.name}
                    </p>
                    <p className="mt-1 text-xs text-white/70">
                      {bus.capacity} seat · {bus.bus_type ?? "Bus"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[11px] text-white/65">Mulai Dari</p>
                    <p className="mt-0.5 whitespace-nowrap text-sm font-semibold">
                      {typeof pricePerDay === "number"
                        ? `${formatShortPrice(pricePerDay)} / hari`
                        : "Sesuai tujuan"}
                    </p>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-8 flex flex-col items-center justify-center rounded-[24px] border border-dashed border-ink-300 bg-ink-50 px-6 py-14 text-center">
          <Bus className="size-8 text-ink-400" strokeWidth={1.5} aria-hidden />
          <p className="mt-3 text-sm text-ink-500">
            {items.length
              ? "Belum ada unit pada kategori ini."
              : "Data armada belum tersedia. Tambahkan melalui panel admin atau jalankan seed."}
          </p>
        </div>
      )}

      <div className="mt-8 flex justify-center">
        <Link
          href="/cari"
          className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white px-5 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:border-ink-900 hover:text-ink-900"
        >
          Lihat semua armada & tarif
          <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden />
        </Link>
      </div>
    </div>
  );
}
