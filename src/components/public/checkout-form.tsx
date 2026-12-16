"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle, ArrowRight, Bus, Calendar, MapPin, ShieldCheck, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { createBookingAction } from "@/server/actions/public";
import { cartCapacity, cartSubtotal, readCart, removeFromCart, type Cart } from "@/lib/cart";
import { formatCurrency, formatDate } from "@/lib/format";
import { Button, buttonClass } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/form";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/card";

export function CheckoutForm({
  dpPercentage,
  dpDueHours,
  termsVersion,
}: {
  dpPercentage: number;
  dpDueHours: number;
  termsVersion: string;
}) {
  const [cart, setCart] = useState<Cart | null | undefined>(undefined);
  const [paymentType, setPaymentType] = useState<"dp_30" | "full_payment">("dp_30");
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);
  const [state, formAction, pending] = useActionState(createBookingAction, null);

  useEffect(() => {
    const sync = () => setCart(readCart());
    sync();
    window.addEventListener("lentera:cart", sync);
    return () => window.removeEventListener("lentera:cart", sync);
  }, []);

  if (cart === undefined) {
    return <div className="h-64 animate-pulse rounded-xl border border-ink-200 bg-white" />;
  }

  if (!cart) {
    return (
      <EmptyState
        icon={<Bus className="size-10" aria-hidden />}
        title="Belum ada unit di pesanan"
        description="Cari ketersediaan bus terlebih dahulu, lalu tambahkan unit yang Anda inginkan."
        action={
          <Link href="/cari" className={buttonClass()}>
            Cari Bus
          </Link>
        }
      />
    );
  }

  const subtotal = cartSubtotal(cart);
  const dpAmount = Math.round(subtotal * (dpPercentage / 100) * 100) / 100;
  const total = subtotal;
  const capacity = cartCapacity(cart);
  const payNow = paymentType === "full_payment" ? total : dpAmount;

  function handleRemove(busId: string) {
    const next = removeFromCart(busId);
    setCart(next);
    toast.success("Unit dihapus dari pesanan.");
  }

  return (
    <form action={formAction} className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <input type="hidden" name="destinationId" value={cart.destinationId} />
      <input type="hidden" name="startDate" value={cart.startDate} />
      <input type="hidden" name="endDate" value={cart.endDate} />
      <input type="hidden" name="termsVersion" value={termsVersion} />
      {cart.items.map((item) => (
        <input key={item.busId} type="hidden" name="busIds" value={item.busId} />
      ))}

      <div className="space-y-6">
        <div className="rounded-xl border border-ink-200 bg-white">
          <div className="flex items-center justify-between border-b border-ink-200 px-5 py-4">
            <h2 className="text-base font-semibold text-ink-900">Unit yang dipesan</h2>
            <Link href="/cari" className="text-sm font-medium text-brand-700 hover:underline">
              Tambah unit
            </Link>
          </div>
          <ul className="divide-y divide-ink-100">
            {cart.items.map((item) => (
              <li key={item.busId} className="flex items-start justify-between gap-3 px-5 py-4">
                <div>
                  <p className="text-sm font-semibold text-ink-900">{item.name}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-ink-500">
                    <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{item.plate}</span>
                    <span className="inline-flex items-center gap-1"><Users className="size-3.5" aria-hidden />{item.capacity} penumpang</span>
                  </p>
                  <p className="mt-1 text-xs text-ink-500">
                    {formatCurrency(item.pricePerDay)} /hari × {cart.totalDays} hari ={" "}
                    <span className="font-medium text-ink-700">{formatCurrency(item.pricePerDay * cart.totalDays)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(item.busId)}
                  className="rounded-md p-1.5 text-ink-400 hover:bg-red-50 hover:text-red-600"
                  aria-label={`Hapus ${item.name}`}
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-ink-100 bg-ink-50/60 px-5 py-3 text-xs text-ink-600">
            <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{cart.destinationName}</span>
            <span className="inline-flex items-center gap-1"><Calendar className="size-3.5" aria-hidden />{formatDate(cart.startDate)} – {formatDate(cart.endDate)}</span>
            <span>{cart.totalDays} hari</span>
          </div>
        </div>

        {state && !state.ok ? (
          <Alert tone="danger" title="Pesanan belum dapat diproses">{state.error}</Alert>
        ) : null}

        <div className="rounded-xl border border-ink-200 bg-white">
          <div className="border-b border-ink-200 px-5 py-4">
            <h2 className="text-base font-semibold text-ink-900">Data pemesan</h2>
            <p className="mt-0.5 text-sm text-ink-500">
              Pastikan nomor WhatsApp aktif — dipakai untuk cek pesanan dan dihubungi admin.
            </p>
          </div>
          <div className="grid gap-4 px-5 py-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="customerName" required>Nama lengkap</Label>
              <Input id="customerName" name="customerName" required minLength={3} autoComplete="name" />
              {state && !state.ok && state.fieldErrors?.customerName ? (
                <p className="mt-1 text-xs text-red-600">{state.fieldErrors.customerName[0]}</p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="customerPhone" required>No. WhatsApp</Label>
              <Input id="customerPhone" name="customerPhone" required inputMode="tel" placeholder="08xxxxxxxxxx" autoComplete="tel" />
              {state && !state.ok && state.fieldErrors?.customerPhone ? (
                <p className="mt-1 text-xs text-red-600">{state.fieldErrors.customerPhone[0]}</p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="customerEmail" required>Email</Label>
              <Input id="customerEmail" name="customerEmail" type="email" required autoComplete="email" />
              {state && !state.ok && state.fieldErrors?.customerEmail ? (
                <p className="mt-1 text-xs text-red-600">{state.fieldErrors.customerEmail[0]}</p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="institutionName">Nama instansi / rombongan</Label>
              <Input id="institutionName" name="institutionName" placeholder="Opsional" />
            </div>
            <div>
              <Label htmlFor="passengerCount" required>Jumlah penumpang</Label>
              <Input
                id="passengerCount"
                name="passengerCount"
                type="number"
                min={1}
                max={capacity || 200}
                defaultValue={Math.min(capacity || 1, capacity || 200)}
                required
              />
              <p className="mt-1 text-xs text-ink-500">Kapasitas unit terpilih: {capacity} orang.</p>
              {state && !state.ok && state.fieldErrors?.passengerCount ? (
                <p className="mt-1 text-xs text-red-600">{state.fieldErrors.passengerCount[0]}</p>
              ) : null}
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="pickupLocation" required>Titik penjemputan</Label>
              <Textarea
                id="pickupLocation"
                name="pickupLocation"
                required
                minLength={5}
                placeholder="Contoh: Kantor Kecamatan Ciledug, Jl. Raya Ciledug No. 1, Tangerang"
              />
            </div>
            <div>
              <Label htmlFor="pickupTime">Jam penjemputan</Label>
              <Input id="pickupTime" name="pickupTime" type="time" />
              <p className="mt-1 text-xs text-ink-500">Opsional, dapat disepakati kemudian.</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-ink-200 bg-white">
          <div className="border-b border-ink-200 px-5 py-4">
            <h2 className="text-base font-semibold text-ink-900">Skema pembayaran</h2>
          </div>
          <div className="grid gap-3 px-5 py-4 sm:grid-cols-2">
            <label
              className={`cursor-pointer rounded-lg border p-4 transition-colors ${
                paymentType === "dp_30" ? "border-brand-600 bg-brand-50" : "border-ink-200 hover:border-ink-300"
              }`}
            >
              <input
                type="radio"
                name="paymentType"
                value="dp_30"
                checked={paymentType === "dp_30"}
                onChange={() => setPaymentType("dp_30")}
                className="sr-only"
              />
              <span className="flex items-center justify-between text-sm font-semibold text-ink-900">
                DP {dpPercentage}%
                <span className="text-brand-700">{formatCurrency(dpAmount)}</span>
              </span>
              <span className="mt-1 block text-xs text-ink-500">
                Sisa {formatCurrency(total - dpAmount)} dibayar maksimal H-1.
              </span>
            </label>
            <label
              className={`cursor-pointer rounded-lg border p-4 transition-colors ${
                paymentType === "full_payment" ? "border-brand-600 bg-brand-50" : "border-ink-200 hover:border-ink-300"
              }`}
            >
              <input
                type="radio"
                name="paymentType"
                value="full_payment"
                checked={paymentType === "full_payment"}
                onChange={() => setPaymentType("full_payment")}
                className="sr-only"
              />
              <span className="flex items-center justify-between text-sm font-semibold text-ink-900">
                Lunas 100%
                <span className="text-brand-700">{formatCurrency(total)}</span>
              </span>
              <span className="mt-1 block text-xs text-ink-500">Tidak perlu pelunasan lagi.</span>
            </label>
          </div>
          <div className="px-5 pb-4">
            <Label htmlFor="paymentMethod">Metode pembayaran</Label>
            <Select id="paymentMethod" name="paymentMethod" defaultValue="bank_transfer">
              <option value="bank_transfer">Transfer Bank</option>
              <option value="qris">QRIS</option>
            </Select>
          </div>
        </div>

        <div className="rounded-xl border border-ink-200 bg-white px-5 py-4">
          <label className="flex items-start gap-3 text-sm text-ink-700">
            <input
              type="checkbox"
              name="agreedToTerms"
              checked={agreedTerms}
              onChange={(event) => setAgreedTerms(event.target.checked)}
              className="mt-0.5 size-4 rounded border-ink-300 text-brand-700 focus:ring-brand-600"
            />
            <span>
              Saya telah membaca dan menyetujui{" "}
              <Link href="/syarat-ketentuan" target="_blank" className="font-medium text-brand-700 underline">
                Syarat & Ketentuan v{termsVersion}
              </Link>{" "}
              termasuk kebijakan DP, pembatalan, dan refund.
            </span>
          </label>
          <label className="mt-3 flex items-start gap-3 text-sm text-ink-700">
            <input
              type="checkbox"
              name="agreedToPrivacy"
              checked={agreedPrivacy}
              onChange={(event) => setAgreedPrivacy(event.target.checked)}
              className="mt-0.5 size-4 rounded border-ink-300 text-brand-700 focus:ring-brand-600"
            />
            <span>
              Saya menyetujui{" "}
              <Link href="/kebijakan-privasi" target="_blank" className="font-medium text-brand-700 underline">
                Kebijakan Privasi
              </Link>{" "}
              dan pemrosesan data pribadi sesuai UU PDP.
            </span>
          </label>
          {state && !state.ok && (state.fieldErrors?.agreedToTerms || state.fieldErrors?.agreedToPrivacy) ? (
            <p className="mt-2 flex items-center gap-1 text-xs text-red-600">
              <AlertCircle className="size-3.5" aria-hidden /> Anda wajib menyetujui S&K dan Kebijakan Privasi.
            </p>
          ) : null}
        </div>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-xl border border-ink-200 bg-white p-5">
          <h2 className="text-base font-semibold text-ink-900">Ringkasan pembayaran</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-500">Subtotal ({cart.items.length} unit × {cart.totalDays} hari)</dt>
              <dd className="font-medium text-ink-900">{formatCurrency(subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-500">DP {dpPercentage}%</dt>
              <dd className="font-medium text-ink-900">{formatCurrency(dpAmount)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-ink-200 pt-2.5">
              <dt className="font-semibold text-ink-900">Bayar sekarang</dt>
              <dd className="text-lg font-bold text-brand-700">{formatCurrency(payNow)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 text-xs text-ink-500">
              <dt>Sisa setelah DP</dt>
              <dd>{paymentType === "dp_30" ? formatCurrency(total - dpAmount) : "-"}</dd>
            </div>
          </dl>

          <Button
            type="submit"
            className="mt-5 w-full"
            size="lg"
            loading={pending}
            disabled={!agreedTerms || !agreedPrivacy}
          >
            {paymentType === "dp_30" ? "Buat Pesanan & Bayar DP" : "Buat Pesanan & Bayar Lunas"}
            {!pending ? <ArrowRight className="size-4" aria-hidden /> : null}
          </Button>

          <p className="mt-3 flex items-start gap-1.5 text-xs text-ink-500">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-brand-700" aria-hidden />
            Bayar DP dalam {dpDueHours} jam atau pesanan dibatalkan otomatis. Pelunasan maksimal H-1.
          </p>
        </div>
      </aside>
    </form>
  );
}
