import Link from "next/link";
import { ArrowUpRight, Bus, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { AppSettings } from "@/types";

function waLink(number: string | null): string | null {
  if (!number) return null;
  const digits = number.replace(/\D/g, "").replace(/^0/, "62");
  return `https://wa.me/${digits}`;
}

export function SiteFooter({ settings }: { settings: AppSettings }) {
  const whatsapp = waLink(settings.whatsapp);

  return (
    <footer className="mt-20 border-t border-ink-200 bg-white">
      <div className="container-page grid gap-10 py-14 md:grid-cols-12">
        <div className="md:col-span-5">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="grid size-10 place-items-center rounded-xl bg-brand-700 text-white">
              <Bus className="size-5" strokeWidth={1.5} aria-hidden />
            </span>
            <span className="text-sm font-semibold tracking-tight text-ink-900">
              {settings.company_name}
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-500">
            Penyedia jasa sewa bus pariwisata untuk rombongan, sekolah, instansi, dan keluarga.
            Armada terawat, kru berpengalaman, harga transparan.
          </p>
          <div className="mt-5 space-y-2 text-sm text-ink-600">
            {settings.address ? (
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-ink-400" strokeWidth={1.5} aria-hidden />
                {settings.address}
              </p>
            ) : null}
            {settings.phone ? (
              <p className="flex items-center gap-2.5">
                <Phone className="size-4 shrink-0 text-ink-400" strokeWidth={1.5} aria-hidden />
                {settings.phone}
              </p>
            ) : null}
            {settings.email ? (
              <p className="flex items-center gap-2.5">
                <Mail className="size-4 shrink-0 text-ink-400" strokeWidth={1.5} aria-hidden />
                {settings.email}
              </p>
            ) : null}
          </div>
        </div>

        <div className="md:col-span-2">
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-900">Layanan</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-500">
            <li><Link href="/cari" className="transition-colors hover:text-ink-900">Cari & Pesan Bus</Link></li>
            <li><Link href="/cek-pesanan" className="transition-colors hover:text-ink-900">Cek Status Pesanan</Link></li>
            <li><Link href="/kontak" className="transition-colors hover:text-ink-900">Hubungi Kami</Link></li>
            <li><Link href="/#kategori" className="transition-colors hover:text-ink-900">Kategori Armada</Link></li>
          </ul>
        </div>

        <div className="md:col-span-2">
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-900">Informasi</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-ink-500">
            <li><Link href="/syarat-ketentuan" className="transition-colors hover:text-ink-900">Syarat & Ketentuan</Link></li>
            <li><Link href="/kebijakan-privasi" className="transition-colors hover:text-ink-900">Kebijakan Privasi</Link></li>
            <li className="text-xs text-ink-400">S&K versi {settings.terms_version}</li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-900">Bantuan Cepat</h3>
          <p className="mt-4 flex items-start gap-2.5 text-sm text-ink-500">
            <Clock className="mt-0.5 size-4 shrink-0 text-ink-400" strokeWidth={1.5} aria-hidden />
            Senin – Sabtu, 08.00 – 17.00 WIB
          </p>
          {whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-800"
            >
              <MessageCircle className="size-4" strokeWidth={1.5} aria-hidden />
              Chat WhatsApp
              <ArrowUpRight className="size-3.5" strokeWidth={1.5} aria-hidden />
            </a>
          ) : null}
        </div>
      </div>

      <div className="border-t border-ink-200">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-ink-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {settings.legal_name || settings.company_name}. Seluruh hak dilindungi.
          </p>
          <p>Domisili operasional: Tangerang, Banten</p>
        </div>
      </div>
    </footer>
  );
}
