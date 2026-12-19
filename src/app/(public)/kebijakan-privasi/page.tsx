import type { Metadata } from "next";
import { getSettings } from "@/lib/data";
import { Markdown } from "@/components/public/markdown";

export const metadata: Metadata = { title: "Kebijakan Privasi" };

export default async function PrivacyPage() {
  const settings = await getSettings();
  const company = settings.legal_name || settings.company_name;
  const contact = [settings.email, settings.phone].filter(Boolean).join(" / ") || "admin";

  const content = `# Kebijakan Privasi

**${settings.company_name}**

Terakhir diperbarui: 15 Desember 2026

Kebijakan ini menjelaskan bagaimana ${company} ("kami") mengumpulkan, menggunakan, menyimpan, dan melindungi data pribadi Anda ketika menggunakan layanan pemesanan bus pariwisata melalui situs ini. Kami memproses data pribadi sesuai **Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)**.

## 1. Data yang Kami Kumpulkan

- **Identitas pemesan:** nama lengkap, nama instansi/rombongan, nomor WhatsApp, dan alamat email.
- **Detail perjalanan:** tujuan, tanggal sewa, jumlah penumpang, titik dan jam penjemputan.
- **Data transaksi:** skema pembayaran, nominal, bukti transfer, status verifikasi, dan riwayat refund.
- **Data teknis:** alamat IP (di-hash untuk pembatasan percobaan), waktu akses, dan log audit tindakan admin.

Kami **tidak** meminta data sensitif seperti nomor KTP, data kesehatan, atau data biometrik melalui situs ini.

## 2. Tujuan Pemrosesan

- Memproses dan mengelola pesanan serta pembayaran.
- Menghubungi Anda terkait status pesanan, verifikasi pembayaran, perubahan jadwal, atau refund.
- Menerbitkan invoice dan surat jalan.
- Mencegah penyalahgunaan, penipuan, dan percobaan enumerasi kode booking.
- Memenuhi kewajiban hukum dan pencatatan keuangan.

## 3. Dasar Pemrosesan

Pemrosesan dilakukan atas dasar **pelaksanaan perjanjian** (pemesanan jasa), **persetujuan** Anda (checkbox S&K dan Kebijakan Privasi saat checkout), serta **kewajiban hukum** terkait pencatatan transaksi.

## 4. Penyimpanan & Retensi

- Data pesanan dan transaksi disimpan selama diperlukan untuk keperluan operasional, hukum, dan pajak.
- Bukti pembayaran disimpan pada penyimpanan privat (private storage) dan hanya dapat diakses melalui tautan bertanda tangan berdurasi singkat.
- Catatan percobaan pencarian kode booking dihapus otomatis setelah 1 hari.

## 5. Akses & Keamanan

- Akses ke data pesanan dibatasi untuk admin yang berwenang.
- Halaman pesanan hanya dapat diakses menggunakan kode booking dan nomor WhatsApp yang cocok, serta sesi cookie bertanda tangan (HMAC) berdurasi terbatas.
- Kami menggunakan koneksi terenkripsi (HTTPS) dan kontrol akses basis data (Row Level Security).
- Kode booking tidak boleh dibagikan kepada pihak yang tidak berkepentingan.

## 6. Pembagian Data

Kami tidak menjual data pribadi Anda. Data dapat dibagikan kepada:

- Penyedia infrastruktur (basis data dan penyimpanan awan) sebagai pemroses data.
- Pihak bank atau penyedia QRIS untuk keperluan verifikasi pembayaran.
- Aparat penegak hukum bila diwajibkan oleh peraturan perundang-undangan.

## 7. Hak Anda

Sesuai UU PDP, Anda berhak untuk:

- Memperoleh informasi mengenai pemrosesan data pribadi Anda.
- Meminta akses dan salinan data pribadi Anda.
- Meminta perbaikan data yang tidak akurat.
- Meminta penghapusan data sepanjang tidak bertentangan dengan kewajiban hukum.
- Menarik persetujuan pemrosesan untuk keperluan pemasaran (jika ada).

Permintaan dapat diajukan melalui ${contact}. Kami akan menindaklanjuti dalam waktu yang wajar sesuai ketentuan yang berlaku.

## 8. Cookie

Situs menggunakan cookie yang diperlukan untuk:

- Menjaga sesi login admin.
- Menyimpan sesi akses pesanan pelanggan (cookie \`httpOnly\` bertanda tangan, berlaku 2 jam).
- Menyimpan daftar unit pada keranjang pemesanan di perangkat Anda.

Kami tidak menggunakan cookie iklan pihak ketiga.

## 9. Perubahan Kebijakan

Kami dapat memperbarui kebijakan ini sewaktu-waktu. Versi terbaru akan dipublikasikan pada halaman ini beserta tanggal pembaruan.

## 10. Kontak

${company}

${settings.address ?? ""}

${contact}
`;

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-3xl rounded-[24px] border border-ink-200 bg-white px-6 py-8 sm:px-10 sm:py-10">
        <Markdown content={content} />
      </div>
    </div>
  );
}
