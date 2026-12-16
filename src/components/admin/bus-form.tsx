"use client";

import { useState } from "react";
import { useActionState } from "react";
import { saveBusAction } from "@/server/actions/admin";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";
import type { Bus, BusOperationalStatus } from "@/types";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function BusForm({ bus }: { bus?: Bus }) {
  const [state, formAction, pending] = useActionState(saveBusAction, null);
  const [name, setName] = useState(bus?.name ?? "");
  const [slug, setSlug] = useState(bus?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(bus));

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="id" value={bus?.id ?? ""} />
      {state?.ok ? <Alert tone="success">Data unit tersimpan.</Alert> : null}
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="bus-name" required>Nama unit</Label>
          <Input
            id="bus-name"
            name="name"
            required
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (!slugTouched) setSlug(slugify(event.target.value));
            }}
          />
          {state && !state.ok && state.fieldErrors?.name ? (
            <p className="mt-1 text-xs text-red-600">{state.fieldErrors.name[0]}</p>
          ) : null}
        </div>
        <div>
          <Label htmlFor="bus-slug" required>Slug URL</Label>
          <Input
            id="bus-slug"
            name="slug"
            required
            value={slug}
            onChange={(event) => {
              setSlugTouched(true);
              setSlug(slugify(event.target.value));
            }}
          />
          {state && !state.ok && state.fieldErrors?.slug ? (
            <p className="mt-1 text-xs text-red-600">{state.fieldErrors.slug[0]}</p>
          ) : null}
        </div>
        <div>
          <Label htmlFor="bus-plate" required>Plat nomor</Label>
          <Input id="bus-plate" name="plateNumber" required defaultValue={bus?.plate_number ?? ""} className="uppercase" />
        </div>
        <div>
          <Label htmlFor="bus-type">Tipe</Label>
          <Input id="bus-type" name="busType" defaultValue={bus?.bus_type ?? ""} placeholder="Jetbus 5 HDD" />
        </div>
        <div>
          <Label htmlFor="bus-capacity" required>Kapasitas</Label>
          <Input id="bus-capacity" name="capacity" type="number" min={1} max={200} required defaultValue={bus?.capacity ?? 40} />
        </div>
        <div>
          <Label htmlFor="bus-status">Status operasional</Label>
          <Select id="bus-status" name="operationalStatus" defaultValue={bus?.operational_status ?? "available"}>
            <option value="available">Tersedia</option>
            <option value="on_trip">Sedang bertugas</option>
            <option value="maintenance">Perawatan</option>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="bus-facilities">Fasilitas (pisahkan dengan koma)</Label>
          <Input
            id="bus-facilities"
            name="facilities"
            defaultValue={(bus?.facilities ?? []).join(", ")}
            placeholder="AC, Wi-Fi, Toilet, Reclining Seat"
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="bus-description">Deskripsi</Label>
          <Textarea id="bus-description" name="description" defaultValue={bus?.description ?? ""} />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-ink-700">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={bus?.is_active ?? true}
          className="size-4 rounded border-ink-300 text-brand-700"
        />
        Unit aktif dan dapat dipesan
      </label>

      <Button type="submit" loading={pending}>
        {bus ? "Simpan perubahan" : "Tambah unit"}
      </Button>
    </form>
  );
}
