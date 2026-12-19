import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data";
import { CheckoutForm } from "@/components/public/checkout-form";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const settings = await getSettings();

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
        <Link href="/" className="transition-colors hover:text-ink-900">Beranda</Link>
        <span>/</span>
        <Link href="/cari" className="transition-colors hover:text-ink-900">Cari Bus</Link>
        <span>/</span>
        <span className="font-medium text-ink-700">Checkout</span>
      </div>

      <h1 className="mt-4 text-3xl font-medium tracking-tight text-ink-900 md:text-4xl">
        Selesaikan pesanan
      </h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-500 md:text-base">
        Satu checkout menghasilkan satu kode booking untuk seluruh unit yang dipilih.
      </p>

      <div className="mt-7">
        <CheckoutForm
          dpPercentage={settings.dp_percentage}
          dpDueHours={settings.dp_due_hours}
          termsVersion={settings.terms_version}
        />
      </div>
    </div>
  );
}
