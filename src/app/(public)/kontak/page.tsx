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
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-ink-500">Kontak</p>
        <h1 className="mt-2 text-3xl font-medium tracking-tight text-ink-900 md:text-4xl">
          Hubungi kami
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-500 md:text-base">
          Tim kami siap membantu rencana perjalanan rombongan Anda.
        </p>

        <div className="mt-7 grid gap-5 md:grid-cols-2">
          <Card>
            <CardHeader title="Informasi kontak" />
            <CardBody className="space-y-4 text-sm">
              {settings.address ? (
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 size-4 text-ink-400" strokeWidth={1.5} aria-hidden />
                  <div>
                    <p className="font-medium text-ink-900">Alamat</p>
                    <p className="text-ink-500">{settings.address}</p>
                  </div>
                </div>
              ) : null}
              {settings.phone ? (
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 size-4 text-ink-400" strokeWidth={1.5} aria-hidden />
                  <div>
                    <p className="font-medium text-ink-900">Telepon</p>
                    <a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="text-ink-600 hover:text-ink-900 hover:underline">
                      {settings.phone}
                    </a>
                  </div>
                </div>
              ) : null}
              {settings.whatsapp ? (
                <div className="flex items-start gap-3">
                  <MessageCircle className="mt-0.5 size-4 text-ink-400" strokeWidth={1.5} aria-hidden />
                  <div>
                    <p className="font-medium text-ink-900">WhatsApp</p>
                    <p className="text-ink-500">{settings.whatsapp}</p>
                  </div>
                </div>
              ) : null}
              {settings.email ? (
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 size-4 text-ink-400" strokeWidth={1.5} aria-hidden />
                  <div>
                    <p className="font-medium text-ink-900">Email</p>
                    <a href={`mailto:${settings.email}`} className="text-ink-600 hover:text-ink-900 hover:underline">
                      {settings.email}
                    </a>
                  </div>
                </div>
              ) : null}
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 size-4 text-ink-400" strokeWidth={1.5} aria-hidden />
                <div>
                  <p className="font-medium text-ink-900">Jam operasional</p>
                  <p className="text-ink-500">Senin – Sabtu, 08.00 – 17.00 WIB</p>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card className="bg-brand-700 text-white">
            <div className="border-b border-white/10 px-5 py-4">
              <h2 className="text-base font-medium tracking-tight">Butuh respons cepat?</h2>
            </div>
            <div className="space-y-3 px-5 py-4 text-sm text-white/75">
              <p className="leading-relaxed">
                Untuk pertanyaan ketersediaan, harga rombongan besar, atau perubahan jadwal, hubungi
                kami melalui WhatsApp dengan menyertakan tujuan, tanggal, dan jumlah penumpang.
              </p>
              {waHref ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClass({ className: "w-full bg-white text-ink-900 hover:bg-ink-100" })}
                >
                  <MessageCircle className="size-4" strokeWidth={1.5} aria-hidden />
                  Chat WhatsApp
                </a>
              ) : (
                <p className="rounded-xl bg-white/10 px-3 py-2 text-xs text-white/75">
                  Nomor WhatsApp belum diatur. Lengkapi melalui panel admin.
                </p>
              )}
              <Link
                href="/cek-pesanan"
                className={buttonClass({
                  variant: "outline",
                  className: "w-full border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/20",
                })}
              >
                Cek Pesanan
              </Link>
              <p className="text-xs leading-relaxed text-white/55">
                Sudah punya pesanan? Cek status dan unggah bukti pembayaran melalui halaman cek
                pesanan tanpa perlu menghubungi admin.
              </p>
            </div>
          </Card>
        </div>

        <div className="mt-6 rounded-[24px] bg-ink-100 p-6 sm:p-8">
          <h2 className="text-base font-medium tracking-tight text-ink-900">Informasi badan usaha</h2>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-ink-500">Nama badan usaha</dt>
              <dd className="mt-0.5 font-medium text-ink-900">{settings.legal_name || settings.company_name}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Domisili operasional</dt>
              <dd className="mt-0.5 font-medium text-ink-900">Tangerang, Banten</dd>
            </div>
            <div>
              <dt className="text-ink-500">Versi S&K</dt>
              <dd className="mt-0.5 font-medium text-ink-900">{settings.terms_version}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Kebijakan refund</dt>
              <dd className="mt-0.5 font-medium text-ink-900">{settings.refund_sla_days} hari kerja</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
