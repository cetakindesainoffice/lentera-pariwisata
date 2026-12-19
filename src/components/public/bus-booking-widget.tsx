"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Calendar, MapPin, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form";
import { checkAvailabilityAction } from "@/server/actions/public";
import { addToCart, type CartItem } from "@/lib/cart";
import { totalDays } from "@/lib/pricing";

type PriceOption = {
  destinationId: string;
  destinationName: string;
  minDays: number;
  pricePerDay: number;
};

export function BusBookingWidget({
  busId,
  busName,
  plate,
  capacity,
  prices,
  today,
}: {
  busId: string;
  busName: string;
  plate: string;
  capacity: number;
  prices: PriceOption[];
  today: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [destinationId, setDestinationId] = useState(prices[0]?.destinationId ?? "");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [error, setError] = useState<string | null>(null);

  const selected = prices.find((price) => price.destinationId === destinationId);
  const days = totalDays(start, end);
  const subtotal = selected && days > 0 ? selected.pricePerDay * days : 0;

  function handleAdd() {
    setError(null);
    if (!selected) {
      setError("Pilih tujuan terlebih dahulu.");
      return;
    }
    if (end < start) {
      setError("Tanggal selesai tidak boleh sebelum tanggal mulai.");
      return;
    }
    if (days < selected.minDays) {
      setError(`Tujuan ini minimal ${selected.minDays} hari.`);
      return;
    }

    startTransition(async () => {
      const result = await checkAvailabilityAction({ busId, startDate: start, endDate: end });
      if (!result.ok) {
        setError(result.error);
        return;
      }

      const item: CartItem = { busId, name: busName, plate, pricePerDay: selected.pricePerDay, capacity };
      const added = addToCart(
        {
          destinationId: selected.destinationId,
          destinationName: selected.destinationName,
          startDate: start,
          endDate: end,
          totalDays: days,
        },
        item,
      );

      if (added.replaced) {
        toast.info("Keranjang diganti", {
          description: "Tujuan atau tanggal berbeda, keranjang sebelumnya dikosongkan.",
        });
      } else {
        toast.success(`${busName} ditambahkan ke pesanan.`);
      }
      router.push("/checkout");
    });
  }

  if (!prices.length) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        Harga untuk unit ini belum tersedia. Hubungi admin untuk informasi tarif.
      </div>
    );
  }

  return (
    <div className="rounded-[24px] border border-ink-200 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] sm:p-6">
      <h2 className="text-lg font-medium tracking-tight text-ink-900">Pesan unit ini</h2>
      <p className="mt-1 text-sm leading-relaxed text-ink-500">
        Pilih tujuan dan tanggal, lalu tambahkan ke pesanan.
      </p>

      <div className="mt-5 space-y-4">
        <div>
          <Label htmlFor="bus-destination" className="text-xs text-ink-500">
            <MapPin className="mr-1 inline size-3.5" strokeWidth={1.5} aria-hidden />
            Tujuan
          </Label>
          <Select
            id="bus-destination"
            value={destinationId}
            onChange={(event) => setDestinationId(event.target.value)}
          >
            {prices.map((price) => (
              <option key={price.destinationId} value={price.destinationId}>
                {price.destinationName}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="bus-start" className="text-xs text-ink-500">
              <Calendar className="mr-1 inline size-3.5" strokeWidth={1.5} aria-hidden />
              Mulai
            </Label>
            <Input
              id="bus-start"
              type="date"
              min={today}
              value={start}
              onChange={(event) => {
                setStart(event.target.value);
                if (end < event.target.value) setEnd(event.target.value);
              }}
            />
          </div>
          <div>
            <Label htmlFor="bus-end" className="text-xs text-ink-500">
              Selesai
            </Label>
            <Input
              id="bus-end"
              type="date"
              min={start}
              value={end}
              onChange={(event) => setEnd(event.target.value)}
            />
          </div>
        </div>

        {selected ? (
          <div className="rounded-xl bg-ink-100 px-4 py-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-ink-500">{days > 0 ? `${days} hari` : "Pilih tanggal"}</span>
              <span className="font-semibold tracking-tight text-ink-900">
                {subtotal > 0 ? `Rp${subtotal.toLocaleString("id-ID")}` : "-"}
              </span>
            </div>
            {days > 0 && days < selected.minDays ? (
              <p className="mt-1 text-xs text-amber-700">
                Minimal {selected.minDays} hari untuk tujuan ini.
              </p>
            ) : null}
          </div>
        ) : null}

        <Button className="w-full" onClick={handleAdd} loading={pending} type="button" size="lg">
          <Plus className="size-4" strokeWidth={1.5} aria-hidden />
          Tambah ke Pesanan
        </Button>
        {error ? <p className="text-xs text-red-600">{error}</p> : null}
      </div>
    </div>
  );
}
