"use client";

import { useState } from "react";
import { useActionState } from "react";
import { saveDestinationAction } from "@/server/actions/admin";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";
import type { Destination } from "@/types";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function DestinationForm({ destination }: { destination?: Destination }) {
  const [state, formAction, pending] = useActionState(saveDestinationAction, null);
  const [city, setCity] = useState(destination?.city_name ?? "");
  const [slug, setSlug] = useState(destination?.slug ?? "");
  const [touched, setTouched] = useState(Boolean(destination));

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="id" value={destination?.id ?? ""} />
      {state?.ok ? <Alert tone="success">Tujuan tersimpan.</Alert> : null}
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="dest-city" required>Nama kota / tujuan</Label>
          <Input
            id="dest-city"
            name="cityName"
            required
            value={city}
            onChange={(event) => {
              setCity(event.target.value);
              if (!touched) setSlug(slugify(event.target.value));
            }}
          />
        </div>
        <div>
          <Label htmlFor="dest-slug" required>Slug URL</Label>
          <Input
            id="dest-slug"
            name="slug"
            required
            value={slug}
            onChange={(event) => {
              setTouched(true);
              setSlug(slugify(event.target.value));
            }}
          />
        </div>
        <div>
          <Label htmlFor="dest-province">Provinsi</Label>
          <Input id="dest-province" name="province" defaultValue={destination?.province ?? ""} />
        </div>
        <div>
          <Label htmlFor="dest-min-days" required>Durasi minimum (hari)</Label>
          <Input id="dest-min-days" name="minDays" type="number" min={1} max={60} required defaultValue={destination?.min_days ?? 1} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="dest-description">Deskripsi</Label>
          <Textarea id="dest-description" name="description" defaultValue={destination?.description ?? ""} />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-ink-700">
        <input type="checkbox" name="isActive" defaultChecked={destination?.is_active ?? true} className="size-4 rounded border-ink-300 text-brand-700" />
        Tujuan aktif
      </label>

      <Button type="submit" loading={pending}>
        {destination ? "Simpan perubahan" : "Tambah tujuan"}
      </Button>
    </form>
  );
}
