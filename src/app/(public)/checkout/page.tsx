import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data";
import { CheckoutForm } from "@/components/public/checkout-form";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const settings = await getSettings();

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
        <Link href="/" className="hover:text-brand-700">Beranda</Link>
        <span>/</span>
        <Link href="/cari" className="hover:text-brand-700">Cari Bus</Link>
        <span>/</span>
        <span className="font-medium text-ink-700">Checkout</span>
      </div>

      <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink-900">Selesaikan pesanan</h1>
      <p className="mt-1 text-sm text-ink-500">
        Satu checkout menghasilkan satu kode booking untuk seluruh unit yang dipilih.
      </p>

      <div className="mt-6">
        <CheckoutForm
          dpPercentage={settings.dp_percentage}
          dpDueHours={settings.dp_due_hours}
          termsVersion={settings.terms_version}
        />
      </div>
    </div>
  );
}
