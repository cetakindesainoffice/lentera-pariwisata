import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { LookupForm } from "@/components/public/lookup-form";

export const metadata: Metadata = { title: "Cek Pesanan" };

export default function LookupPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-md">
        <div className="text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-700 text-white">
            <KeyRound className="size-6" strokeWidth={1.5} aria-hidden />
          </span>
          <h1 className="mt-5 text-3xl font-medium tracking-tight text-ink-900 md:text-4xl">
            Cek pesanan Anda
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-500">
            Masukkan kode booking dan nomor WhatsApp yang terdaftar.
          </p>
        </div>

        <div className="mt-7 rounded-[24px] border border-ink-200 bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] sm:p-8">
          <LookupForm />
        </div>

        <p className="mt-5 text-center text-xs text-ink-500">
          Belum punya pesanan?{" "}
          <Link href="/cari" className="font-medium text-ink-900 underline underline-offset-2 hover:text-ink-600">
            Cari bus sekarang
          </Link>
        </p>
      </div>
    </div>
  );
}
