import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { LookupForm } from "@/components/public/lookup-form";

export const metadata: Metadata = { title: "Cek Pesanan" };

export default function LookupPage() {
  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-md">
        <div className="text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <KeyRound className="size-6" aria-hidden />
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink-900">Cek pesanan Anda</h1>
          <p className="mt-1 text-sm text-ink-500">
            Masukkan kode booking dan nomor WhatsApp yang terdaftar.
          </p>
        </div>

        <div className="mt-6 rounded-xl border border-ink-200 bg-white p-6 shadow-sm">
          <LookupForm />
        </div>

        <p className="mt-4 text-center text-xs text-ink-500">
          Belum punya pesanan?{" "}
          <Link href="/cari" className="font-medium text-brand-700 hover:underline">
            Cari bus sekarang
          </Link>
        </p>
      </div>
    </div>
  );
}
