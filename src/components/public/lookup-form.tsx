"use client";

import { useActionState } from "react";
import { KeyRound, Search } from "lucide-react";
import { startBookingSessionAction } from "@/server/actions/public";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";

export function LookupForm() {
  const [state, formAction, pending] = useActionState(startBookingSessionAction, null);

  return (
    <form action={formAction} className="space-y-4">
      {state && !state.ok ? <Alert tone="danger">{state.error}</Alert> : null}

      <div>
        <Label htmlFor="bookingCode" required>
          <KeyRound className="mr-1 inline size-3.5" aria-hidden />
          Kode Booking
        </Label>
        <Input
          id="bookingCode"
          name="bookingCode"
          required
          placeholder="LNT-20261215-001"
          autoComplete="off"
          className="uppercase"
        />
      </div>

      <div>
        <Label htmlFor="phone" required>No. WhatsApp pemesan</Label>
        <Input id="phone" name="phone" required inputMode="tel" placeholder="08xxxxxxxxxx" autoComplete="tel" />
        <p className="mt-1 text-xs text-ink-500">
          Harus sama dengan nomor yang digunakan saat memesan.
        </p>
      </div>

      <Button type="submit" className="w-full" loading={pending}>
        <Search className="size-4" aria-hidden />
        Lihat Pesanan
      </Button>
    </form>
  );
}
