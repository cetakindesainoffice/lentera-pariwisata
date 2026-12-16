"use client";

import { useActionState } from "react";
import { savePriceAction } from "@/server/actions/admin";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";

export function PriceForm({
  buses,
  destinations,
}: {
  buses: Array<{ id: string; name: string }>;
  destinations: Array<{ id: string; name: string }>;
}) {
  const [state, formAction, pending] = useActionState(savePriceAction, null);

  return (
    <form action={formAction} className="space-y-3">
      {state?.ok ? <Alert tone="success">Harga tersimpan.</Alert> : null}
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}

      <div className="grid gap-3 sm:grid-cols-4 sm:items-end">
        <div>
          <Label htmlFor="price-bus" required>Unit</Label>
          <Select id="price-bus" name="busId" required>
            <option value="">Pilih unit</option>
            {buses.map((bus) => (
              <option key={bus.id} value={bus.id}>{bus.name}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="price-destination" required>Tujuan</Label>
          <Select id="price-destination" name="destinationId" required>
            <option value="">Pilih tujuan</option>
            {destinations.map((destination) => (
              <option key={destination.id} value={destination.id}>{destination.name}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="price-amount" required>Harga / hari</Label>
          <Input id="price-amount" name="pricePerDay" type="number" min={1} step={50000} required placeholder="2500000" />
        </div>
        <Button type="submit" loading={pending}>Simpan harga</Button>
      </div>
      <p className="text-xs text-ink-500">
        Jika pasangan unit–tujuan sudah ada, harga akan diperbarui. Perubahan tidak memengaruhi pesanan lama.
      </p>
    </form>
  );
}
