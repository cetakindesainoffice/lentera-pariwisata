import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { TERMS_MARKDOWN } from "@/content/terms";
import { getSettings } from "@/lib/data";
import { Markdown } from "@/components/public/markdown";

export const metadata: Metadata = { title: "Syarat & Ketentuan" };

export default async function TermsPage() {
  const settings = await getSettings();

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <div className="rounded-[24px] bg-brand-700 px-6 py-5 text-white sm:px-8">
          <p className="flex items-center gap-2 text-sm font-medium">
            <FileText className="size-4" strokeWidth={1.5} aria-hidden />
            Versi {settings.terms_version} · berlaku untuk seluruh pemesanan
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-white/65">
            Dengan melakukan pemesanan atau pembayaran, Anda menyatakan telah membaca dan menyetujui
            ketentuan di bawah ini.
          </p>
        </div>

        <div className="mt-6 rounded-[24px] border border-ink-200 bg-white px-6 py-8 sm:px-10 sm:py-10">
          <Markdown content={TERMS_MARKDOWN} />
        </div>
      </div>
    </div>
  );
}
