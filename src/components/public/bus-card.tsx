import Link from "next/link";
import { Bus as BusIcon, MapPin, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/card";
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
  const cover = bus.bus_images?.find((image) => image.is_primary) ?? bus.bus_images?.[0];
  const target = href ?? `/bus/${bus.slug}`;

  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-md">
      <Link href={target} className="block">
        <div className="relative aspect-[16/9] bg-ink-100">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover.image_url}
              alt={cover.alt_text ?? bus.name}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="grid h-full place-items-center text-ink-300">
              <BusIcon className="size-12" aria-hidden />
            </div>
          )}
          <div className="absolute left-3 top-3 flex gap-1.5">
            <Badge className="bg-white/95 text-ink-700 ring-white">{bus.bus_type ?? "Bus"}</Badge>
            {bus.operational_status === "maintenance" ? (
              <Badge className="bg-red-100 text-red-700 ring-red-200">Perawatan</Badge>
            ) : null}
          </div>
        </div>
      </Link>

      <div className="space-y-3 p-4">
        <div>
          <Link href={target} className="text-base font-semibold text-ink-900 hover:text-brand-700">
            {bus.name}
          </Link>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
            <span className="inline-flex items-center gap-1">
              <Users className="size-3.5" aria-hidden />
              {bus.capacity} penumpang
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden />
              {bus.plate_number}
            </span>
          </p>
        </div>

        {bus.facilities?.length ? (
          <div className="flex flex-wrap gap-1">
            {bus.facilities.slice(0, 4).map((facility) => (
              <span key={facility} className="rounded-md bg-ink-100 px-2 py-0.5 text-[11px] text-ink-600">
                {facility}
              </span>
            ))}
            {bus.facilities.length > 4 ? (
              <span className="rounded-md bg-ink-100 px-2 py-0.5 text-[11px] text-ink-500">
                +{bus.facilities.length - 4}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="flex items-end justify-between gap-2 border-t border-ink-100 pt-3">
          <div>
            {typeof pricePerDay === "number" ? (
              <>
                <p className="text-base font-bold text-brand-700">{formatCurrency(pricePerDay)}<span className="text-xs font-normal text-ink-500"> /hari</span></p>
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
