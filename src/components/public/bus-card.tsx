import Link from "next/link";
import { MapPin, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/card";
import { busCoverImage } from "@/lib/bus-visual";
import { formatCurrency } from "@/lib/format";
import type { Bus } from "@/types";

export function BusCard({
  bus,
  pricePerDay,
  subtotal,
  action,
  href,
}: {
  bus: Bus;
  pricePerDay?: number;
  subtotal?: number;
  action?: React.ReactNode;
  href?: string;
}) {
  const target = href ?? `/bus/${bus.slug}`;

  return (
    <Card className="group overflow-hidden rounded-2xl border-ink-200 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_40px_rgb(0,0,0,0.08)]">
      <Link href={target} className="block">
        <div className="relative aspect-[16/10] overflow-hidden bg-ink-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={busCoverImage(bus)}
            alt={bus.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
          <div className="absolute left-4 top-4 flex gap-1.5">
            <Badge className="bg-white px-3 py-1 text-xs font-medium text-ink-900 shadow-sm ring-0">
              {bus.bus_type ?? "Bus"}
            </Badge>
            {bus.operational_status === "maintenance" ? (
              <Badge className="bg-red-100 text-red-700 ring-red-200">Perawatan</Badge>
            ) : null}
          </div>
        </div>
      </Link>

      <div className="space-y-3 p-4 sm:p-5">
        <div>
          <Link
            href={target}
            className="text-base font-medium leading-snug tracking-tight text-ink-900 hover:underline"
          >
            {bus.name}
          </Link>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
            <span className="inline-flex items-center gap-1">
              <Users className="size-3.5" strokeWidth={1.5} aria-hidden />
              {bus.capacity} penumpang
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" strokeWidth={1.5} aria-hidden />
              {bus.plate_number}
            </span>
          </p>
        </div>

        {bus.facilities?.length ? (
          <div className="flex flex-wrap gap-1.5">
            {bus.facilities.slice(0, 4).map((facility) => (
              <span
                key={facility}
                className="rounded-full bg-ink-100 px-2.5 py-1 text-[11px] font-medium text-ink-500"
              >
                {facility}
              </span>
            ))}
            {bus.facilities.length > 4 ? (
              <span className="rounded-full bg-ink-100 px-2.5 py-1 text-[11px] font-medium text-ink-500">
                +{bus.facilities.length - 4}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-ink-100 pt-3">
          <div>
            {typeof pricePerDay === "number" ? (
              <>
                <p className="text-lg font-semibold tracking-tight text-ink-900">
                  {formatCurrency(pricePerDay)}
                  <span className="text-xs font-normal text-ink-500"> /hari</span>
                </p>
                {typeof subtotal === "number" ? (
                  <p className="text-[11px] text-ink-500">Subtotal {formatCurrency(subtotal)}</p>
                ) : null}
              </>
            ) : (
              <p className="text-sm font-medium text-ink-600">Harga sesuai tujuan</p>
            )}
          </div>
          {action}
        </div>
      </div>
    </Card>
  );
}
