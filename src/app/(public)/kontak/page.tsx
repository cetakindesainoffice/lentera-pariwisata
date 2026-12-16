import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getSettings } from "@/lib/data";
import { buttonClass } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";

export const metadata: Metadata = { title: "Kontak" };

export default async function ContactPage() {
  const settings = await getSettings();
  const whatsappNumber = settings.whatsapp?.replace(/\D/g, "").replace(/^0/, "62");
  const waHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Halo, saya ingin bertanya tentang sewa bus.")}`
    : null;

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">Hubungi kami</h1>
        <p className="mt-1 text-sm text-ink-500">
          Tim kami siap membantu rencana perjalanan rombongan Anda.
        </p>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader title="Informasi kontak" />
            <CardBody className="space-y-4 text-sm">
              {settings.address ? (
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 size-4 text-brand-700" aria-hidden />
                  <div>
                    <p className="font-medium text-ink-900">Alamat</p>
                    <p className="text-ink-600">{settings.address}</p>
                  </div>
                </div>
              ) : null}
              {settings.phone ? (
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 size-4 text-brand-700" aria-hidden />
                  <div>
                    <p className="font-medium text-ink-900">Telepon</p>
                    <a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="text-brand-700 hover:underline">
                      {settings.phone}
                    </a>
                  </div>
                </div>
              ) : null}
              {settings.whatsapp ? (
                <div className="flex items-start gap-3">
                  <MessageCircle className="mt-0.5 size-4 text-brand-700" aria-hidden />
                  <div>
                    <p className="font-medium text-ink-900">WhatsApp</p>
                    <p className="text-ink-600">{settings.whatsapp}</p>
                  </div>
                </div>
              ) : null}
              {settings.email ? (
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 size-4 text-brand-700" aria-hidden />
                  <div>
                    <p className="font-medium text-ink-900">Email</p>
                    <a href={`mailto:${settings.email}`} className="text-brand-700 hover:underline">
                      {settings.email}
                    </a>
                  </div>
                </div>
              ) : null}
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 size-4 text-brand-700" aria-hidden />
                <div>
                  <p className="font-medium text-ink-900">Jam operasional</p>
                  <p className="text-ink-600">Senin – Sabtu, 08.00 – 17.00 WIB</p>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Butuh respons cepat?" />
            <CardBody className="space-y-3 text-sm text-ink-600">
              <p>
                Untuk pertanyaan ketersediaan, harga rombongan besar, atau perubahan jadwal,
                hubungi kami melalui WhatsApp dengan menyertakan tujuan, tanggal, dan jumlah
                penumpang.
              </p>
              {waHref ? (
                <a href={waHref} target="_blank" rel="noopener noreferrer" className={buttonClass({ className: "w-full" })}>
                  <MessageCircle className="size-4" aria-hidden />
                  Chat WhatsApp
                </a>
              ) : (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Nomor WhatsApp belum diatur. Lengkapi melalui panel admin.
                </p>
              )}
              <Link href="/cek-pesanan" className={buttonClass({ variant: "outline", className: "w-full" })}>
                Cek Pesanan
              </Link>
              <p className="text-xs text-ink-500">
                Sudah punya pesanan? Cek status dan unggah bukti pembayaran melalui halaman cek
                pesanan tanpa perlu menghubungi admin.
              </p>
            </CardBody>
          </Card>
        </div>

        <div className="mt-8 rounded-xl border border-ink-200 bg-white p-6">
          <h2 className="text-base font-semibold text-ink-900">Informasi badan usaha</h2>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-ink-500">Nama badan usaha</dt>
              <dd className="font-medium text-ink-900">{settings.legal_name || settings.company_name}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Domisili operasional</dt>
              <dd className="font-medium text-ink-900">Tangerang, Banten</dd>
            </div>
            <div>
              <dt className="text-ink-500">Versi S&K</dt>
              <dd className="font-medium text-ink-900">{settings.terms_version}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Kebijakan refund</dt>
              <dd className="font-medium text-ink-900">{settings.refund_sla_days} hari kerja</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
