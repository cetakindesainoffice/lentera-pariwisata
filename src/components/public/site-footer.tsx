import Link from "next/link";
import { Bus, Mail, MapPin, Phone } from "lucide-react";
import type { AppSettings } from "@/types";

export function SiteFooter({ settings }: { settings: AppSettings }) {
  return (
    <footer className="mt-16 border-t border-ink-200 bg-white">
      <div className="container-page grid gap-8 py-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-lg bg-brand-700 text-white">
              <Bus className="size-5" aria-hidden />
            </span>
            <span className="text-sm font-bold text-ink-900">{settings.company_name}</span>
          </div>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-500">
            Penyedia jasa sewa bus pariwisata untuk rombongan, sekolah, instansi, dan keluarga.
            Armada terawat, kru berpengalaman, harga transparan.
          </p>
          <div className="mt-4 space-y-1.5 text-sm text-ink-600">
            {settings.address ? (
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 text-brand-700" aria-hidden />
                {settings.address}
              </p>
            ) : null}
            {settings.phone ? (
              <p className="flex items-center gap-2">
                <Phone className="size-4 text-brand-700" aria-hidden />
                {settings.phone}
              </p>
            ) : null}
            {settings.email ? (
              <p className="flex items-center gap-2">
                <Mail className="size-4 text-brand-700" aria-hidden />
                {settings.email}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-ink-900">Layanan</h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-500">
            <li><Link href="/cari" className="hover:text-brand-700">Cari & Pesan Bus</Link></li>
            <li><Link href="/cek-pesanan" className="hover:text-brand-700">Cek Status Pesanan</Link></li>
            <li><Link href="/kontak" className="hover:text-brand-700">Hubungi Kami</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-ink-900">Informasi</h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-500">
            <li><Link href="/syarat-ketentuan" className="hover:text-brand-700">Syarat & Ketentuan</Link></li>
            <li><Link href="/kebijakan-privasi" className="hover:text-brand-700">Kebijakan Privasi</Link></li>
            <li className="text-xs text-ink-400">S&K versi {settings.terms_version}</li>
          </ul>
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
