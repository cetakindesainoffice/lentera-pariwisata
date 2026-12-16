import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { TERMS_MARKDOWN } from "@/content/terms";
import { getSettings } from "@/lib/data";
import { Markdown } from "@/components/public/markdown";

export const metadata: Metadata = { title: "Syarat & Ketentuan" };

export default async function TermsPage() {
  const settings = await getSettings();

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-3xl">
        <div className="rounded-xl border border-ink-200 bg-white px-6 py-4">
          <p className="flex items-center gap-2 text-sm font-medium text-ink-900">
            <FileText className="size-4 text-brand-700" aria-hidden />
            Versi {settings.terms_version} · berlaku untuk seluruh pemesanan
          </p>
          <p className="mt-1 text-xs text-ink-500">
            Dengan melakukan pemesanan atau pembayaran, Anda menyatakan telah membaca dan menyetujui
            ketentuan di bawah ini.
          </p>
        </div>

        <div className="mt-6 rounded-xl border border-ink-200 bg-white px-6 py-8 sm:px-8">
          <Markdown content={TERMS_MARKDOWN} />
        </div>
      </div>
    </div>
  );
}
