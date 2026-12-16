"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { buttonClass } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="grid min-h-screen place-items-center bg-ink-50 px-4 py-16">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-amber-50 text-amber-700">
          <AlertTriangle className="size-7" aria-hidden />
        </span>
        <h1 className="mt-6 text-2xl font-bold tracking-tight text-ink-900">
          Terjadi gangguan
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-500">
          Halaman gagal dimuat. Coba muat ulang; bila masih bermasalah, hubungi admin dengan
          menyertakan kode di bawah.
        </p>
        {error.digest ? (
          <p className="mt-3 font-mono text-xs text-ink-400">Kode: {error.digest}</p>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={reset} className={buttonClass()}>
            <RotateCcw className="size-4" aria-hidden /> Coba lagi
          </button>
          <Link href="/" className={buttonClass({ variant: "outline" })}>
            Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
