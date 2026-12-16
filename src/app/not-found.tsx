import Link from "next/link";
import { Bus, Home, Search } from "lucide-react";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-ink-50 px-4 py-16">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-700">
          <Bus className="size-7" aria-hidden />
        </span>
        <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-brand-700">404</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-900">
          Halaman tidak ditemukan
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-500">
          Tautan yang Anda buka mungkin sudah berubah atau tidak tersedia. Periksa kembali alamatnya,
          atau mulai dari halaman utama.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/" className={buttonClass()}>
            <Home className="size-4" aria-hidden /> Beranda
          </Link>
          <Link href="/cari" className={buttonClass({ variant: "outline" })}>
            <Search className="size-4" aria-hidden /> Cari Bus
          </Link>
        </div>
        <p className="mt-6 text-xs text-ink-500">
          Sudah punya pesanan?{" "}
          <Link href="/cek-pesanan" className="font-medium text-brand-700 hover:underline">
            Cek pesanan di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
