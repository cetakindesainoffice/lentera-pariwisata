# Product Requirements Document (PRD)

**Nama Proyek:** Sistem Informasi & Reservasi Penyewaan Bus Pariwisata — **PO Bus Lentera Pariwisata**

**Domisili Operasional:** Tangerang, Banten

**Versi:** 1.3 (Baseline Implementasi Multi-Bus & Self-Service)

**Tanggal:** 15 Desember 2026

**Status Dokumen:** Disetujui untuk implementasi

**Dokumen Terkait:** `syarat_dan_ketentuan_po_bus_lentera_pariwisata.md` (S&K v1.1)

> **Dokumen ini adalah sumber kebenaran tunggal (single source of truth) untuk pembangunan aplikasi.**
> Seluruh keputusan teknis, skema database, aturan bisnis, dan kriteria penerimaan mengacu pada dokumen ini. Untuk hal yang bersifat legal di hadapan pelanggan, dokumen S&K menjadi acuan utama dan tidak boleh bertentangan dengan aturan bisnis di PRD ini.

---

## 0. Ringkasan Perubahan v1.3

| # | Area | Perubahan |
|---|------|-----------|
| 1 | Deployment | `@cloudflare/next-on-pages` (deprecated) diganti `@opennextjs/cloudflare` + Cloudflare Workers, Node runtime |
| 2 | Reservasi | Mendukung **multi-bus** dalam satu kode booking (satu tujuan & tanggal, pelanggan memilih unit spesifik) |
| 3 | Status | Tambah status `awaiting_final_verification` |
| 4 | Pembatalan | Form mandiri pelanggan, refund dihitung otomatis, wajib approval admin, pencatatan transfer refund |
| 5 | Reschedule | Form mandiri, validasi H-7 & maksimal 1x, cek ketersediaan, approval admin, selisih tarif tercatat |
| 6 | Anti double-booking | Constraint database `EXCLUDE USING gist` pada rentang tanggal per unit |
| 7 | Legal | `agreed_to_terms` default `false` + `terms_version` + `terms_accepted_at`; halaman Kebijakan Privasi |
| 8 | Skema | Tabel baru: `booking_items`, `bus_images`, `booking_requests`, `bank_accounts`, `app_settings`, `audit_logs`, `profiles`, `booking_counters`, `lookup_attempts` |
| 9 | Harga | Harga final all-in (tanpa PPN), snapshot harga per item, validasi `min_days` & kapasitas |
| 10 | Otomasi | `pg_cron`: auto-cancel DP 1x24 jam + transisi `on_trip`/`completed` |
| 11 | Laporan | Definisi baku omzet, uang masuk, piutang, refund, dan DP hangus |
| 12 | Ekspor | `exceljs` (XLSX) dan `pdf-lib` (PDF) menggantikan `xlsx`/`jspdf` |

---

## 1. Ringkasan Eksekutif (Executive Summary)

Aplikasi ini adalah platform web resmi **PO Bus Lentera Pariwisata** (Tangerang) untuk reservasi penyewaan bus pariwisata secara online. Harga dihitung otomatis berdasarkan **kota tujuan**, **durasi sewa**, dan **unit bus** yang dipilih. Pelanggan dapat memesan **lebih dari satu unit bus dalam satu kode booking**, memilih skema **DP 30%** atau **Lunas 100%**, lalu mengunggah bukti Transfer Bank / QRIS tanpa biaya layanan tambahan.

Admin memperoleh panel terpusat untuk mengelola armada dan harga rute, memverifikasi pembayaran, menugaskan supir/kernet per unit, menyetujui pembatalan/reschedule, mencatat refund, memantau piutang, serta mengekspor laporan penjualan. Seluruh aturan pembatalan, pelunasan, dan overtime mengikuti **Syarat & Ketentuan v1.1** yang terintegrasi pada alur checkout.

---

## 2. Tujuan Produk (Product Goals)

1. **Otomatisasi kalkulasi harga & reservasi multi-unit:** menghilangkan hitung manual tarif berdasarkan rute, durasi, dan jumlah unit.
2. **Manajemen armada berbasis jadwal:** mencegah double-booking melalui constraint database, bukan hanya validasi UI.
3. **Pembayaran manual yang terkontrol:** DP 30% / Lunas 100% dengan verifikasi admin, jejak audit, dan pengingat batas waktu otomatis.
4. **Kepatuhan legal & transparansi:** S&K v1.1, kebijakan privasi, serta bukti persetujuan ber-versi tersimpan di database.
5. **Pelaporan keuangan yang akurat:** omzet kontrak, uang masuk, piutang, refund, dan DP hangus terpisah jelas.
6. **Layanan mandiri pelanggan:** cek status, unggah pelunasan, ajukan batal/reschedule tanpa perlu menghubungi admin terlebih dahulu.

---

## 3. Target Pengguna & Peran

| Peran | Deskripsi | Hak Akses |
|-------|-----------|-----------|
| **Pelanggan (Customer)** | Individu, panitia acara, sekolah, atau perusahaan yang menyewa bus | Halaman publik, checkout, cek pesanan, unggah bukti, ajukan batal/reschedule |
| **Admin Operasional** | Staf PO yang mengelola harga, armada, pesanan, verifikasi pembayaran, penugasan kru, laporan | Seluruh menu `/admin/*` kecuali manajemen pengguna |
| **Super Admin** | Pemilik/penanggung jawab sistem | Semua hak Admin + mengelola akun admin & pengaturan sensitif |
| **Sistem (Cron)** | Proses terjadwal | Auto-cancel DP, transisi status perjalanan, pembersihan rate limit |

> Tidak ada pendaftaran publik. Akun admin dibuat manual oleh Super Admin melalui Supabase Dashboard/CLI.

---

## 4. Ruang Lingkup (Scope)

### 4.1 Termasuk dalam MVP

- Katalog bus + galeri foto + fasilitas.
- Master kota tujuan + matriks harga per unit per tujuan.
- Pencarian ketersediaan berdasarkan tanggal, tujuan, kapasitas, dan fasilitas.
- Keranjang multi-bus dan checkout satu kode booking.
- Pembayaran manual: Transfer Bank & QRIS statis, DP 30% atau Lunas 100%.
- Unggah bukti DP & pelunasan, verifikasi admin, auto-cancel DP 1x24 jam.
- Cek pesanan via Kode Booking + No. WhatsApp.
- Pembatalan & reschedule mandiri dengan approval admin dan perhitungan refund otomatis.
- Panel admin: dashboard, armada, tujuan, harga, pesanan, permintaan, refund, laporan, pengaturan.
- Invoice & Surat Jalan PDF, ekspor laporan XLSX.
- Halaman S&K, Kebijakan Privasi, dan Kontak.
- Audit log untuk aksi admin yang mengubah data keuangan/status.

### 4.2 Di Luar MVP (Roadmap)

- Payment gateway otomatis (Midtrans/Xendit) dan verifikasi instan.
- Notifikasi WhatsApp/email otomatis.
- PPN/pajak, promo, dan harga musim ramai (high season).
- Akun pelanggan, wishlist, dan riwayat pesanan persisten.
- Multi-tujuan/multi-rute dalam satu booking.
- GPS tracking, aplikasi supir, e-ticket QR boarding.
- Manajemen kru (database supir/kernet terpisah).
- Multi-bahasa.

---

## 5. Alur Bisnis

### 5.1 Alur Pelanggan

1. Pelanggan membuka beranda, memilih **kota tujuan**, **tanggal mulai**, **tanggal selesai**, dan **jumlah penumpang**.
2. Sistem menghitung durasi: `total_days = (end_date - start_date) + 1` dan menampilkan unit yang tersedia beserta harga per hari dan subtotal.
3. Pelanggan membuka detail bus (galeri, fasilitas, include/exclude) lalu menambahkan unit ke **keranjang**. Langkah ini dapat diulang untuk unit lain dengan tujuan & tanggal yang sama.
4. Pelanggan mengisi data pemesan, instansi, jumlah penumpang, titik & jam penjemputan, memilih **DP 30%** atau **Lunas 100%**, lalu mencentang **S&K** dan **Kebijakan Privasi**.
5. Sistem membuat booking `pending` + item-unit, menetapkan `dp_due_at = now() + 24 jam`, dan menampilkan instruksi pembayaran (rekening & QRIS).
6. Pelanggan mengunggah bukti DP/Lunas (JPG/PNG/PDF, maks 5 MB) dari halaman pesanan.
7. Admin memverifikasi:
   - Approve DP → status `dp_paid`, `amount_paid = dp_amount`.
   - Approve Lunas → status `paid_full`, `amount_paid = total_price`.
   - Tolak → pelanggan diberi alasan dan dapat mengunggah ulang sebelum batas waktu.
8. Jika pelanggan memilih DP: unggah bukti pelunasan 70% → status `awaiting_final_verification` → admin approve → `paid_full`.
9. Pada tanggal keberangkatan: status `on_trip` (otomatis oleh cron atau manual admin). Setelah tanggal selesai: `completed`.
10. Pelanggan dapat mengunduh invoice setelah pembayaran pertama diverifikasi dan mengajukan batal/reschedule sesuai aturan.

### 5.2 Alur Admin

1. Login di `/admin/login` (Supabase Auth).
2. Dashboard menampilkan unit tersedia hari ini, unit on trip, pesanan perlu verifikasi, pelunasan mendekati H-1, omzet bulan ini, dan piutang.
3. Verifikasi pembayaran → approve/tolak → tugaskan supir & kernet per unit.
4. Tangani permintaan batal/reschedule → sistem menampilkan estimasi refund/selisih → approve/tolak.
5. Tandai refund sudah ditransfer + unggah bukti refund.
6. Pantau kalender armada untuk mencegah bentrok.
7. Tarik laporan & ekspor.

### 5.3 State Machine Booking

```text
                    (upload bukti DP/lunas)
[checkout] ──► pending ──────────────────────────────┐
                 │                                     │
      approve DP │                        approve lunas│
                 ▼                                     ▼
              dp_paid ──(upload pelunasan)──► awaiting_final_verification
                 │                                     │
                 │                          approve    │
                 │                                     ▼
                 └──────────────────────────────► paid_full
                                                       │
                                    (cron tgl mulai)   ▼
                                                    on_trip
                                                       │
                                  (cron tgl selesai)   ▼
                                                   completed

pending / dp_paid / awaiting_final_verification / paid_full
        └──────────────► cancelled (auto-cancel / approval admin)
```

**Aturan transisi status:**

| Dari | Ke | Pemicu | Aktor |
|------|----|--------|-------|
| `pending` | `dp_paid` | Approve bukti DP | Admin |
| `pending` | `paid_full` | Approve bukti lunas | Admin |
| `pending` | `cancelled` | DP tidak dibayar > `dp_due_at` | Cron |
| `dp_paid` | `awaiting_final_verification` | Unggah bukti pelunasan | Pelanggan |
| `awaiting_final_verification` | `paid_full` | Approve bukti pelunasan | Admin |
| `paid_full` | `on_trip` | Tanggal mulai tercapai | Cron / Admin |
| `on_trip` | `completed` | Tanggal selesai terlewati | Cron / Admin |
| `pending`/`dp_paid`/`awaiting_final_verification`/`paid_full`/`on_trip` | `cancelled` | Approval batal / force majeure | Admin |
| `cancelled` | — | Terminal (tidak dapat diaktifkan kembali) | — |

> Transisi `cancelled` otomatis menonaktifkan seluruh `booking_items` (`is_active = false`) melalui trigger.

---

## 6. Kebutuhan Fungsional

### 6.1 Sisi Pelanggan (Public Web — Next.js SSR/ISR)

#### FR-PUB-01 — Pencarian & Kalkulator Harga
- Input: kota tujuan (autocomplete), tanggal mulai, tanggal selesai, jumlah penumpang, filter fasilitas (opsional).
- Validasi: `end_date >= start_date`, tanggal mulai tidak boleh di masa lalu, durasi `>= destinations.min_days`.
- Hasil: daftar unit aktif yang **tidak memiliki item booking aktif yang overlap** dan bukan `maintenance`, dengan harga per hari & subtotal.
- Unit yang tidak punya harga untuk tujuan terpilih tidak ditampilkan.
- Ringkasan hasil menampilkan `total_days`, jumlah unit, dan estimasi total.

#### FR-PUB-02 — Detail Bus
- Galeri foto (minimal 1, mendukung banyak foto, foto utama).
- Spesifikasi: nama, tipe, plat nomor, kapasitas, fasilitas.
- Matriks harga per tujuan.
- Komponen **Include** (unit, BBM, supir, kernet) dan **Exclude** (tol, parkir, tiket wisata, feri, makan/akomodasi kru, tips).
- Tombol "Tambah ke Pesanan" dengan validasi tanggal & tujuan sudah dipilih.

#### FR-PUB-03 — Keranjang & Checkout Multi-Bus
- Keranjang menyimpan daftar unit dengan tujuan & tanggal yang sama.
- Pelanggan dapat menghapus unit sebelum checkout.
- Satu checkout menghasilkan **satu kode booking** dan **satu tagihan gabungan**.
- Validasi kapasitas: `passenger_count <= sum(capacity unit terpilih)`.
- Form data: nama lengkap, No. WhatsApp, email, nama instansi/rombongan (opsional), jumlah penumpang, titik penjemputan, jam penjemputan (opsional).
- Pilihan pembayaran: `dp_30` atau `full_payment`; metode: `bank_transfer` atau `qris`.
- Checkbox wajib: S&K dan Kebijakan Privasi. Tombol submit nonaktif sampai keduanya dicentang.
- Saat submit, sistem menyimpan `terms_version` aktif dan `terms_accepted_at`.
- Harga di-*snapshot* ke `booking_items.price_per_day` agar perubahan master harga tidak mengubah invoice lama.

#### FR-PUB-04 — Instruksi & Unggah Bukti Pembayaran
- Menampilkan daftar rekening aktif dan QRIS statis dari pengaturan.
- Menampilkan nominal yang harus dibayar (DP atau lunas) dan batas waktu `dp_due_at` dalam WIB.
- Unggah bukti: JPG/PNG/PDF, maks 5 MB; path `payment-proofs/{booking_code}/dp-{timestamp}.{ext}`.
- Status `pending` + bukti terunggah = menunggu verifikasi admin.
- Jika ditolak, alasan tampil dan pelanggan dapat mengunggah ulang selama belum lewat batas.
- Pelanggan dapat mengunduh invoice setelah pembayaran pertama diverifikasi.

#### FR-PUB-05 — Cek Pesanan
- Form Kode Booking + No. WhatsApp (keduanya wajib cocok).
- Rate limit: maksimal 10 percobaan per 10 menit per IP (hash IP), respons generik untuk mencegah enumerasi.
- Hasil menampilkan: status, unit, tanggal, tujuan, total, DP, jumlah dibayar, sisa tagihan, tenggat pelunasan, dan riwayat permintaan.
- Jika status `dp_paid`, tersedia unggah bukti pelunasan.
- Jika status `awaiting_final_verification`, tampil "menunggu verifikasi pelunasan".
- Sesi pelanggan disimpan sebagai cookie `httpOnly` bertanda tangan (HMAC) berdurasi 2 jam; tidak ada URL yang dapat ditebak.

#### FR-PUB-06 — Pembatalan Mandiri
- Tersedia jika status `pending`, `dp_paid`, `awaiting_final_verification`, atau `paid_full` dan belum `on_trip`.
- Pelanggan memilih unit yang dibatalkan (sebagian) atau seluruh pesanan, mengisi alasan.
- Sistem menampilkan estimasi refund sesuai aturan §6.3.4 sebelum submit.
- Pengajuan masuk ke `booking_requests` dengan status `pending`; status booking **tidak berubah** sampai admin approve.
- Satu pengajuan `pending` per jenis per booking (unique index).

#### FR-PUB-07 — Reschedule Mandiri
- Hanya dapat diajukan jika `H-7` atau lebih sebelum `start_date` dan `reschedule_count < 1`.
- Pelanggan memilih tanggal baru (dan tujuan baru opsional), sistem mengecek ketersediaan seluruh unit.
- Sistem menampilkan selisih tarif (positif = kurang bayar, negatif = lebih bayar).
- Pengajuan masuk ke `booking_requests`; admin approve → tanggal & harga diperbarui, `reschedule_count += 1`.

#### FR-PUB-08 — Halaman Legal & Informasi
- `/syarat-ketentuan`: S&K v1.1 utuh.
- `/kebijakan-privasi`: kebijakan data pribadi (UU PDP).
- `/kontak`: alamat, telepon/WhatsApp, email, jam operasional dari pengaturan.
- Footer menampilkan identitas badan usaha dan tautan legal.

### 6.2 Panel Admin (`/admin/*`)

#### FR-ADM-01 — Autentikasi & Otorisasi
- Login email/password via Supabase Auth.
- Proxy (`src/proxy.ts`, dahulu middleware) melindungi seluruh `/admin/*` kecuali `/admin/login`.
- Cek peran dari tabel `profiles`; akun non-aktif ditolak.
- Sesi kedaluwarsa mengikuti Supabase; logout menghapus cookie.
- Tidak ada halaman registrasi publik.

#### FR-ADM-02 — Dashboard
- Kartu statistik: unit tersedia hari ini, unit `on_trip`, pesanan `pending` perlu verifikasi, pesanan `dp_paid`/`awaiting_final_verification` yang jatuh tempo ≤ 2 hari, omzet bulan berjalan, piutang aktif.
- Daftar 10 pesanan terbaru dan 10 permintaan batal/reschedule terbaru.
- Peringatan: pesanan `pending` yang mendekati `dp_due_at`, dan `dp_paid` yang belum lunas mendekati H-1.

#### FR-ADM-03 — Manajemen Armada
- CRUD bus: nama, slug, plat nomor (unik), tipe, kapasitas, fasilitas, deskripsi, status operasional, aktif/non-aktif.
- CRUD galeri foto: unggah banyak foto, jadikan foto utama, hapus, urutkan.
- `operational_status` (`available`, `on_trip`, `maintenance`) bersifat manual untuk kondisi fisik; ketersediaan tanggal dihitung dari booking.
- Unit `maintenance` tidak muncul di pencarian.
- Kalender armada bulanan: menampilkan booking aktif per unit; klik untuk detail.

#### FR-ADM-04 — Master Tujuan & Harga
- CRUD tujuan: nama kota, slug, provinsi, deskripsi, `min_days`, aktif/non-aktif.
- CRUD matriks harga per unit per tujuan (unik per pasangan).
- Validasi harga > 0 dan tujuan/unit aktif.
- Perubahan harga tidak mengubah booking lama (snapshot).

#### FR-ADM-05 — Manajemen Pesanan
- Daftar dengan filter status, rentang tanggal, tujuan, unit, dan pencarian kode/nama/telepon.
- Detail pesanan: data pelanggan, item unit, harga, riwayat pembayaran, bukti (signed URL), riwayat permintaan, audit log terkait.
- Aksi: approve/tolak DP, approve/tolak pelunasan, tugaskan supir/kernet per unit, tambah biaya tambahan, ubah status manual (`on_trip`, `completed`), batalkan dengan alasan.
- Cetak **Invoice** (setelah pembayaran pertama diverifikasi) dan **Surat Jalan per unit** (setelah `paid_full` dan kru ditugaskan).
- Semua aksi keuangan/status dicatat di `audit_logs`.

#### FR-ADM-06 — Verifikasi Pembayaran
- Pratinjau bukti via signed URL (5 menit).
- Approve DP: `amount_paid = dp_amount`, `status = dp_paid`, isi `dp_verified_at/by`.
- Approve lunas: `amount_paid = greatest(amount_paid, total_price)`, `status = paid_full`.
- Approve pelunasan: `amount_paid = greatest(amount_paid, total_price)`, `status = paid_full`, isi `final_verified_at/by`.
- Tolak DP → status tetap `pending`, alasan disimpan; pelanggan dapat mengunggah ulang.
- Tolak pelunasan → status kembali `dp_paid`, alasan disimpan; pelanggan dapat mengunggah ulang.
- SLA verifikasi: 1x24 jam hari kerja (ditampilkan di halaman pelanggan).
- `amount_paid` adalah dana bersih yang diakui setelah dikurangi refund yang disetujui; nilai ini tidak boleh turun akibat approve pembayaran.

#### FR-ADM-07 — Persetujuan Batal & Reschedule
- Daftar permintaan `pending`.
- Detail menampilkan estimasi refund/selisih, aturan yang berlaku, dan dampak ke ketersediaan.
- Approve batal sebagian: nonaktifkan item terpilih, hitung refund final, simpan `approved_refund` pada request, perbarui total & DP, catat refund pada booking.
- Approve batal penuh: status `cancelled`, nonaktifkan semua item, hitung refund final (`approved_refund`), catat refund pada booking.
- Approve reschedule: validasi ulang ketersediaan & H-7, perbarui tanggal/tujuan/harga item, `reschedule_count += 1`, catat selisih tarif.
- Tolak: isi alasan; booking tidak berubah.

#### FR-ADM-08 — Refund
- Daftar refund: `pending`, `approved`, `paid`, `rejected`.
- Admin menandai `paid` + unggah bukti transfer refund + `refund_paid_at`.
- Refund hanya dapat diproses untuk booking `cancelled` atau item yang dibatalkan.
- Tidak ada refund otomatis; transfer dilakukan manual.

#### FR-ADM-09 — Laporan & Ekspor
- Filter: rentang tanggal (berdasarkan `created_at` atau `start_date`), unit, tujuan, status.
- Ringkasan: omzet kontrak, uang masuk, piutang, refund, DP hangus.
- Rincian per booking dan per unit.
- Ekspor XLSX (satu sheet ringkasan + satu sheet rincian) dan PDF ringkasan.
- Lihat §15 untuk definisi metrik.

#### FR-ADM-10 — Pengaturan
- Identitas: nama brand, nama legal, alamat, telepon, WhatsApp, email, logo.
- Pembayaran: rekening bank (CRUD, aktif/non-aktif, urutan), gambar QRIS.
- Kebijakan sistem: `dp_percentage` (default 30), `dp_due_hours` (default 24), `terms_version`, `refund_sla_days` (default 7).
- Pengaturan hanya dapat diubah Super Admin; Admin biasa hanya membaca.

#### FR-ADM-11 — Manajemen Akun Admin (Super Admin)
- Daftar profil, aktif/non-aktif, ubah peran.
- Pembuatan akun baru melalui Supabase Dashboard/CLI (bukan dari UI) untuk MVP.

#### FR-ADM-12 — Audit Log
- Mencatat: aktor, aksi, entitas, ID entitas, metadata sebelum/sesudah (ringkas), waktu.
- Minimal untuk: approve/tolak pembayaran, perubahan status, pembatalan, reschedule, refund, perubahan harga, perubahan pengaturan.
- Hanya dapat dibaca admin.

---

### 6.3 Aturan Bisnis

#### 6.3.1 Perhitungan Harga

```text
total_days   = (end_date - start_date) + 1
subtotal_i   = price_per_day_i × total_days
total_price  = Σ subtotal_i + extra_charge_amount
dp_amount    = round(total_price × dp_percentage / 100, 2)
sisa_tagihan = total_price - amount_paid
```

- `price_per_day` diambil dari `bus_destination_prices` saat checkout dan disimpan sebagai snapshot.
- `dp_percentage` juga di-snapshot ke booking agar perubahan pengaturan tidak mengubah DP booking lama.
- Harga bersifat **final/all-in**, tidak ada PPN, biaya layanan, atau biaya platform.
- Biaya di luar sewa (tol, parkir, tiket wisata, feri, makan/akomodasi kru, tips, overtime) **tidak** dihitung sistem; dapat dicatat admin sebagai `extra_charge_amount` + catatan.
- Pembulatan Rupiah: 2 desimal di database, ditampilkan tanpa desimal.
- Durasi minimum mengikuti `destinations.min_days`.

#### 6.3.2 Ketersediaan & Anti Double-Booking

Unit dianggap tersedia pada rentang `[start_date, end_date]` jika:

1. `buses.is_active = true`
2. `buses.operational_status <> 'maintenance'`
3. Tidak ada `booking_items` dengan `is_active = true` dan `bus_id` sama yang rentang tanggalnya beririsan.
4. Memiliki harga untuk tujuan terpilih.

Constraint database:

```sql
EXCLUDE USING gist (
  bus_id WITH =,
  daterange(start_date, end_date, '[]') WITH &&
) WHERE (is_active)
```

- Rentang bersifat inklusif (`[]`): 1 hari = tanggal mulai = tanggal selesai.
- Jika constraint menolak insert/update, server action menampilkan pesan "Unit sudah dipesan pada tanggal tersebut".
- `booking_items.is_active` menjadi `false` saat item dibatalkan atau booking `cancelled`.

#### 6.3.3 Pembayaran

| Skema | Nominal | Status setelah approve | Catatan |
|-------|---------|------------------------|---------|
| DP 30% | `dp_amount` | `dp_paid` | Pelunasan maksimal H-1 pukul 23:59 WIB |
| Lunas 100% | `total_price` | `paid_full` | Tidak perlu pelunasan |

- Bukti DP wajib diunggah maksimal `dp_due_hours` (24 jam) setelah booking dibuat; jika tidak, cron membatalkan.
- Bukti pelunasan wajib diunggah maksimal H-1 pukul 23:59 WIB.
- Jika pelunasan tidak dilakukan sampai H-1, admin dapat membatalkan dan DP hangus (lihat §6.3.4).
- Bukti yang sudah diunggah tetapi belum diverifikasi **tidak** terkena auto-cancel.
- Verifikasi manual; tidak ada payment gateway.
- `amount_paid` hanya bertambah setelah admin approve, bukan saat unggah.

#### 6.3.4 Pembatalan & Refund

Dasar perhitungan adalah **DP** (`dp_amount`). Sisa pembayaran di luar DP diperlakukan terpisah.

| Waktu pembatalan | DP | Sisa pelunasan | Refund |
|------------------|----|----------------|--------|
| H-14 atau lebih | 50% dikembalikan | 100% dikembalikan | `0.5 × dp_amount + (amount_paid − dp_amount)` |
| H-13 s.d. H-1 | Hangus 100% | 100% dikembalikan | `amount_paid − dp_amount` |
| H-0 (hari keberangkatan) | Hangus | Hangus | `0` |

Rumus umum:

```text
refund = max(0, amount_paid - denda)
denda  = 0.5 × dp_amount                 jika H-14+
       = dp_amount                       jika H-13..H-1
       = amount_paid                     jika H-0
```

Contoh (total 10.000.000, DP 3.000.000):

| Skenario | Dibayar | Denda | Refund |
|----------|---------|-------|--------|
| Batal H-20, baru DP | 3.000.000 | 1.500.000 | 1.500.000 |
| Batal H-10, baru DP | 3.000.000 | 3.000.000 | 0 |
| Batal H-20, lunas | 10.000.000 | 1.500.000 | 8.500.000 |
| Batal H-10, lunas | 10.000.000 | 3.000.000 | 7.000.000 |
| Batal H-0, lunas | 10.000.000 | 10.000.000 | 0 |

**Pembatalan sebagian (multi-bus):**

- Refund dihitung proporsional terhadap subtotal unit yang dibatalkan.
- `paid_i = amount_paid × (subtotal_i / total_price)`, `dp_i = dp_amount × (subtotal_i / total_price)`.
- Denda dan refund mengikuti tabel di atas menggunakan `paid_i` dan `dp_i`.
- Setelah approve: `total_price` dan `dp_amount` dihitung ulang dari item aktif, `amount_paid` dikurangi sebesar refund final, `refund_amount` diisi, item terkait `is_active = false`.
- Jika setelah pembatalan sebagian terdapat kelebihan bayar yang tidak dikembalikan, selisih tersebut diperlakukan sebagai biaya pembatalan dan dicatat pada `notes`/audit log.
- Jika seluruh item dibatalkan, status booking menjadi `cancelled`.

**Proses refund:**

1. Pelanggan mengajukan → `booking_requests.status = pending`.
2. Admin approve → `refund_amount` final, `refund_status = approved`.
3. Admin transfer manual maksimal `refund_sla_days` (7) hari kerja.
4. Admin unggah bukti & set `refund_status = paid`, `refund_paid_at`.
5. Refund ditolak → `refund_status = rejected`, alasan tersimpan.
6. Saat approval pembatalan, `amount_paid` dikurangi sebesar refund final. Dana yang hangus tetap tercatat pada `amount_paid` sebagai pendapatan yang ditahan.

**Tidak hadir (*no-show*):**

- Jika pelanggan tidak hadir di titik penjemputan dalam **2 jam** tanpa pemberitahuan tertulis, pesanan dianggap dibatalkan pada **H-0**.
- Seluruh dana yang telah dibayarkan hangus; tidak ada refund.
- Admin mencatat `cancel_reason = 'No-show'` dan `cancelled_at` pada saat penandaan.

#### 6.3.5 Reschedule

- Diajukan minimal **H-7** sebelum `start_date`.
- Maksimal **1 kali** per booking (`reschedule_count <= 1`).
- Tanggal/tujuan baru harus tersedia untuk **semua unit** pada booking.
- Tujuan baru harus setara atau lebih tinggi; selisih tarif dihitung dari matriks harga saat approval.
- Selisih positif = pelanggan kurang bayar (wajib dibayar sebelum H-1); selisih negatif = dikembalikan/dikreditkan.
- MVP: pembayaran selisih dicatat manual oleh admin; tidak ada alur pembayaran otomatis.
- Reschedule karena *force majeure* juga dihitung sebagai 1 kali pemakaian, kecuali admin menandai `is_force_majeure` pada catatan (kebijakan internal).
- Setelah approve: tanggal header & seluruh item diperbarui, harga item dihitung ulang, `reschedule_count += 1`.

#### 6.3.6 Overtime & Biaya Tambahan

- Overtime **tidak dihitung otomatis** oleh sistem.
- Admin menambahkan `extra_charge_amount` + `extra_charge_note` (mis. overtime 2 jam = 20% harga harian, tol, parkir).
- Nilai ini menambah `total_price` dan `dp_amount` dihitung ulang.
- Invoice menampilkan baris biaya tambahan secara terpisah.

#### 6.3.7 Auto-Cancel & Transisi Otomatis

- Cron setiap 15 menit: booking `pending` tanpa bukti dan `dp_due_at < now()` → `cancelled` dengan alasan otomatis.
- Cron harian 00:05 WIB:
  - `paid_full` dengan `start_date = hari ini` → `on_trip`.
  - `on_trip` dengan `end_date < hari ini` → `completed`.
- Admin dapat melakukan transisi manual kapan pun dengan catatan audit.

#### 6.3.8 Kode Booking

- Format: `LNT-YYYYMMDD-NNN` (contoh `LNT-20261215-001`).
- Nomor urut harian atomik melalui tabel `booking_counters`.
- Zona waktu: `Asia/Jakarta`.
- Kode bersifat unik dan tidak dapat diubah.

#### 6.3.9 Normalisasi Data

- Nomor telepon disimpan dinormalisasi ke format `08xxxxxxxxxx` (hanya digit).
- Email divalidasi format dan disimpan lowercase.
- Nama dan alamat di-*trim*; spasi ganda dirapikan.
- Tanggal disimpan sebagai `date`; waktu sebagai `timestamptz` (UTC) atau `time` untuk jam jemput.
- Semua tampilan tanggal/waktu menggunakan `Asia/Jakarta`.

---

## 7. Arsitektur Teknologi & Deployment

| Lapisan | Teknologi | Keterangan |
|---------|-----------|------------|
| Bahasa | TypeScript | Strict mode |
| Framework | Next.js 16 (App Router) | Minimum 15.5.29 bila 16 belum tersedia |
| UI | Tailwind CSS v4, lucide-react, sonner | Komponen aksesibel, responsif |
| Form & validasi | react-hook-form, zod, @hookform/resolvers | Validasi client + server |
| Database | Supabase PostgreSQL | Free tier, `pgcrypto`, `btree_gist`, `pg_cron` |
| Auth | Supabase Auth | Email/password, admin only |
| Storage | Supabase Storage | `bus-images` publik, `payment-proofs` privat |
| Tanggal | date-fns + date-fns-tz | Zona `Asia/Jakarta` |
| Excel | exceljs | Ekspor XLSX |
| PDF | pdf-lib | Invoice & surat jalan, kompatibel Workers |
| Deployment | `@opennextjs/cloudflare` + Wrangler | Cloudflare Workers, Node runtime |
| CI/CD | GitHub → Cloudflare Workers | Auto-deploy saat push |
| Testing | Vitest, Playwright | Unit + E2E |

### 7.1 Catatan Penting Deployment

- `@cloudflare/next-on-pages` **tidak digunakan** (deprecated & arsip sejak Sep 2025, hanya Next 13/14 + Edge).
- Gunakan `@opennextjs/cloudflare` dengan `nodejs_compat` dan `compatibility_date` ≥ `2024-09-23`.
- Aplikasi berjalan di **Cloudflare Workers**, bukan Cloudflare Pages.
- Route yang memakai `pdf-lib`/`exceljs` berjalan di Node runtime.
- Supabase Free Tier akan *pause* setelah 7 hari tanpa aktivitas → sediakan health-check terjadwal atau upgrade saat produksi.
- Jangan menaruh `SUPABASE_SERVICE_ROLE_KEY` di client; hanya di server action/route handler.

### 7.2 Environment Variables

| Nama | Cakupan | Wajib | Keterangan |
|------|---------|-------|------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Client & server | Ya | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client & server | Ya | Anon key (RLS aktif) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Ya | Operasi tulis & signed URL |
| `NEXT_PUBLIC_SITE_URL` | Client & server | Ya | Untuk metadata & link absolut |
| `BOOKING_SESSION_SECRET` | Server only | Ya | HMAC cookie sesi pelanggan |
| `CRON_SECRET` | Server only | Ya | Proteksi endpoint cron fallback |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Client | Tidak | Tombol hubungi admin |

> Untuk OpenNext, simpan secret via `wrangler secret put` dan variabel lokal di `.dev.vars`.
> Variabel `NEXT_PUBLIC_*` di-*inline* saat build, sehingga wajib tersedia di environment build Cloudflare (bukan hanya sebagai Wrangler secret).

---

## 8. Struktur Proyek

```text
lentera-pariwisata/
├─ src/
│  ├─ app/
│  │  ├─ (public)/
│  │  │  ├─ page.tsx                     # Beranda
│  │  │  ├─ cari/page.tsx                # Hasil pencarian
│  │  │  ├─ bus/[slug]/page.tsx          # Detail bus
│  │  │  ├─ checkout/page.tsx            # Checkout multi-bus
│  │  │  ├─ pesanan/[code]/page.tsx      # Detail pesanan (sesi cookie)
│  │  │  ├─ cek-pesanan/page.tsx         # Form kode + WhatsApp
│  │  │  ├─ syarat-ketentuan/page.tsx
│  │  │  ├─ kebijakan-privasi/page.tsx
│  │  │  └─ kontak/page.tsx
│  │  ├─ admin/
│  │  │  ├─ login/page.tsx
│  │  │  ├─ layout.tsx                   # Guard + sidebar
│  │  │  ├─ dashboard/page.tsx
│  │  │  ├─ pesanan/page.tsx
│  │  │  ├─ pesanan/[id]/page.tsx
│  │  │  ├─ armada/page.tsx
│  │  │  ├─ armada/[id]/page.tsx
│  │  │  ├─ tujuan/page.tsx
│  │  │  ├─ harga/page.tsx
│  │  │  ├─ permintaan/page.tsx
│  │  │  ├─ refund/page.tsx
│  │  │  ├─ laporan/page.tsx
│  │  │  ├─ pengaturan/page.tsx
│  │  │  └─ audit/page.tsx
│  │  ├─ api/
│  │  │  ├─ invoice/[code]/route.ts      # PDF invoice
│  │  │  ├─ surat-jalan/[itemId]/route.ts# PDF surat jalan
│  │  │  ├─ export/bookings/route.ts     # XLSX
│  │  │  └─ cron/auto-cancel/route.ts    # Fallback cron
│  │  ├─ layout.tsx
│  │  ├─ not-found.tsx
│  │  └─ globals.css
│  ├─ components/
│  │  ├─ public/                         # SearchWidget, BusCard, Cart, dsb.
│  │  ├─ admin/                          # DataTable, StatusBadge, dsb.
│  │  └─ ui/                             # Button, Input, Dialog, dsb.
│  ├─ lib/
│  │  ├─ supabase/{client,server,admin}.ts
│  │  ├─ pricing.ts                      # Kalkulasi harga & validasi
│  │  ├─ refund.ts                       # Kalkulasi refund
│  │  ├─ availability.ts                 # Query ketersediaan
│  │  ├─ booking-code.ts                 # Format & generate
│  │  ├─ session.ts                      # HMAC cookie pelanggan
│  │  ├─ rate-limit.ts
│  │  ├─ validations/                    # Zod schemas
│  │  ├─ pdf/                            # Template invoice & surat jalan
│  │  └─ excel/                          # Template laporan
│  ├─ server/actions/                    # Server actions per domain
│  ├─ types/
│  └─ proxy.ts                            # Proxy (dahulu middleware) Next.js 16
├─ supabase/
│  ├─ migrations/
│  │  ├─ 0001_init.sql
│  │  ├─ 0002_rls.sql
│  │  ├─ 0003_functions.sql
│  │  └─ 0004_cron.sql
│  └─ seed.sql
├─ public/
├─ open-next.config.ts
├─ wrangler.jsonc
├─ next.config.ts
├─ package.json
└─ .dev.vars.example
```

## 9. Skema Database (Supabase PostgreSQL)

### 9.1 Tipe Enum

```sql
create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create type bus_operational_status as enum ('available', 'on_trip', 'maintenance');
create type booking_status as enum ('pending', 'awaiting_final_verification', 'dp_paid', 'paid_full', 'on_trip', 'completed', 'cancelled');
create type payment_type as enum ('dp_30', 'full_payment');
create type payment_method as enum ('bank_transfer', 'qris');
create type request_type as enum ('cancel', 'reschedule');
create type request_status as enum ('pending', 'approved', 'rejected', 'cancelled');
create type refund_status as enum ('none', 'pending', 'approved', 'paid', 'rejected');
create type admin_role as enum ('admin', 'super_admin');
```

### 9.2 Tabel

> **Urutan eksekusi migrasi:** jalankan §9.1, lalu buat tabel `booking_counters` (blok pertama di bawah) dan fungsi `next_booking_code()` (§9.4) terlebih dahulu, **baru** jalankan sisa DDL. Saat menyalin, jangan ulangi `create table booking_counters`.

```sql
-- =========================================================
-- PROFIL ADMIN
-- =========================================================
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   varchar(120),
  role        admin_role not null default 'admin',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- =========================================================
-- ARMADA
-- =========================================================
create table buses (
  id                  uuid primary key default gen_random_uuid(),
  name                varchar(120) not null,
  slug                varchar(140) not null unique,
  plate_number        varchar(20) not null unique,
  bus_type            varchar(80),
  capacity            int not null check (capacity > 0),
  facilities          jsonb not null default '[]'::jsonb,
  description         text,
  is_active           boolean not null default true,
  operational_status  bus_operational_status not null default 'available',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table bus_images (
  id          uuid primary key default gen_random_uuid(),
  bus_id      uuid not null references buses(id) on delete cascade,
  image_url   text not null,
  alt_text    varchar(160),
  sort_order  int not null default 0,
  is_primary  boolean not null default false,
  created_at  timestamptz not null default now()
);

create unique index bus_images_one_primary
  on bus_images(bus_id)
  where is_primary;

-- =========================================================
-- TUJUAN & HARGA
-- =========================================================
create table destinations (
  id          uuid primary key default gen_random_uuid(),
  city_name   varchar(120) not null unique,
  slug        varchar(140) not null unique,
  province    varchar(120),
  description text,
  min_days    int not null default 1 check (min_days >= 1),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table bus_destination_prices (
  id              uuid primary key default gen_random_uuid(),
  bus_id          uuid not null references buses(id) on delete cascade,
  destination_id  uuid not null references destinations(id) on delete cascade,
  price_per_day   numeric(12,2) not null check (price_per_day > 0),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (bus_id, destination_id)
);

-- =========================================================
-- BOOKING (HEADER)
-- =========================================================
create table booking_counters (
  day         date primary key,
  last_number int not null default 0
);

create table bookings (
  id                  uuid primary key default gen_random_uuid(),
  booking_code        varchar(24) not null unique default next_booking_code(),
  destination_id      uuid not null references destinations(id),
  start_date          date not null,
  end_date            date not null,
  total_days          int not null check (total_days >= 1),

  customer_name       varchar(120) not null,
  customer_phone      varchar(24) not null,
  customer_email      varchar(160) not null,
  institution_name    varchar(160),
  passenger_count     int not null check (passenger_count > 0),
  pickup_location     text not null,
  pickup_time         time,

  total_price         numeric(14,2) not null default 0 check (total_price >= 0),
  dp_amount           numeric(14,2) not null default 0 check (dp_amount >= 0),
  dp_percentage       int not null default 30 check (dp_percentage between 1 and 100),
  amount_paid         numeric(14,2) not null default 0 check (amount_paid >= 0),
  extra_charge_amount numeric(14,2) not null default 0 check (extra_charge_amount >= 0),
  extra_charge_note   text,

  payment_type        payment_type not null,
  payment_method      payment_method not null,

  dp_proof_url        text,
  dp_uploaded_at      timestamptz,
  dp_verified_at      timestamptz,
  dp_verified_by      uuid references profiles(id),
  final_proof_url     text,
  final_uploaded_at   timestamptz,
  final_verified_at   timestamptz,
  final_verified_by   uuid references profiles(id),
  dp_due_at           timestamptz not null default (now() + interval '24 hours'),

  status              booking_status not null default 'pending',

  agreed_to_terms     boolean not null default false check (agreed_to_terms = true),
  terms_version       varchar(20) not null default '1.1',
  terms_accepted_at   timestamptz not null default now(),
  privacy_accepted_at timestamptz,

  reschedule_count    int not null default 0 check (reschedule_count between 0 and 1),
  cancelled_at        timestamptz,
  cancel_reason       text,
  refund_amount       numeric(14,2) not null default 0 check (refund_amount >= 0),
  refund_status       refund_status not null default 'none',
  refund_proof_url    text,
  refund_paid_at      timestamptz,

  notes               text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  constraint bookings_date_order check (end_date >= start_date),
  constraint bookings_total_days check (total_days = (end_date - start_date + 1)),
  constraint bookings_dp_lte_total check (dp_amount <= total_price)
);

-- =========================================================
-- BOOKING ITEMS (PER UNIT)
-- =========================================================
create table booking_items (
  id            uuid primary key default gen_random_uuid(),
  booking_id    uuid not null references bookings(id) on delete cascade,
  bus_id        uuid not null references buses(id),

  -- Diisi otomatis oleh trigger dari header
  start_date    date not null,
  end_date      date not null,
  total_days    int not null,
  price_per_day numeric(12,2) not null check (price_per_day > 0),
  subtotal      numeric(14,2) not null,

  driver_name   varchar(120),
  driver_phone  varchar(24),
  co_driver_name varchar(120),
  assigned_at   timestamptz,
  assigned_by   uuid references profiles(id),

  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),

  constraint booking_items_subtotal check (subtotal = price_per_day * total_days)
);

alter table booking_items
  add constraint booking_items_no_overlap
  exclude using gist (
    bus_id with =,
    daterange(start_date, end_date, '[]') with &&
  ) where (is_active);

-- =========================================================
-- PERMINTAAN BATAL / RESCHEDULE
-- =========================================================
create table booking_requests (
  id                      uuid primary key default gen_random_uuid(),
  booking_id              uuid not null references bookings(id) on delete cascade,
  request_type            request_type not null,
  status                  request_status not null default 'pending',

  requested_start_date    date,
  requested_end_date      date,
  requested_destination_id uuid references destinations(id),
  requested_item_ids      uuid[] not null default '{}',

  reason                  text not null,
  estimated_refund        numeric(14,2) not null default 0,
  approved_refund         numeric(14,2) not null default 0,
  price_difference        numeric(14,2) not null default 0,

  admin_note              text,
  reviewed_by             uuid references profiles(id),
  reviewed_at             timestamptz,
  created_at              timestamptz not null default now()
);

create unique index one_pending_request_per_type
  on booking_requests(booking_id, request_type)
  where status = 'pending';

-- =========================================================
-- PENGATURAN & PEMBAYARAN
-- =========================================================
create table app_settings (
  id                int primary key default 1 check (id = 1),
  company_name      varchar(160) not null default 'PO Bus Lentera Pariwisata',
  legal_name        varchar(160),
  address           text,
  phone             varchar(24),
  whatsapp          varchar(24),
  email             varchar(160),
  logo_url          text,
  qris_image_url    text,
  terms_version     varchar(20) not null default '1.1',
  dp_percentage     int not null default 30 check (dp_percentage between 1 and 100),
  dp_due_hours      int not null default 24 check (dp_due_hours > 0),
  refund_sla_days   int not null default 7 check (refund_sla_days > 0),
  updated_at        timestamptz not null default now()
);

insert into app_settings (id) values (1) on conflict (id) do nothing;

create table bank_accounts (
  id             uuid primary key default gen_random_uuid(),
  bank_name      varchar(80) not null,
  account_number varchar(40) not null,
  account_holder varchar(120) not null,
  is_active      boolean not null default true,
  sort_order     int not null default 0,
  created_at     timestamptz not null default now()
);

-- =========================================================
-- KEAMANAN & AUDIT
-- =========================================================
create table lookup_attempts (
  id         bigint generated always as identity primary key,
  ip_hash    text not null,
  created_at timestamptz not null default now()
);

create table audit_logs (
  id          bigint generated always as identity primary key,
  actor_id    uuid references profiles(id),
  action      varchar(80) not null,
  entity_type varchar(60) not null,
  entity_id   uuid,
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
```

### 9.3 Index

```sql
create index idx_bookings_status        on bookings(status);
create index idx_bookings_start_date    on bookings(start_date);
create index idx_bookings_end_date      on bookings(end_date);
create index idx_bookings_phone         on bookings(customer_phone);
create index idx_bookings_created_at    on bookings(created_at desc);
create index idx_bookings_destination   on bookings(destination_id);

create index idx_booking_items_booking  on booking_items(booking_id);
create index idx_booking_items_bus      on booking_items(bus_id) where is_active;

create index idx_requests_status        on booking_requests(status, created_at desc);
create index idx_requests_booking       on booking_requests(booking_id);

create index idx_bus_images_bus         on bus_images(bus_id, sort_order);
create index idx_prices_destination     on bus_destination_prices(destination_id);

create index idx_lookup_attempts_ip     on lookup_attempts(ip_hash, created_at desc);
create index idx_audit_entity           on audit_logs(entity_type, entity_id, created_at desc);
```

### 9.4 Fungsi & Trigger

> **Urutan migrasi:** `booking_counters` dan fungsi `next_booking_code()` harus dibuat **sebelum** tabel `bookings`, karena dipakai sebagai nilai default kolom `booking_code`.

```sql
-- ---------------------------------------------------------
-- updated_at otomatis
-- ---------------------------------------------------------
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger trg_buses_updated_at before update on buses
for each row execute function set_updated_at();

create trigger trg_destinations_updated_at before update on destinations
for each row execute function set_updated_at();

create trigger trg_prices_updated_at before update on bus_destination_prices
for each row execute function set_updated_at();

create trigger trg_bookings_updated_at before update on bookings
for each row execute function set_updated_at();

create trigger trg_settings_updated_at before update on app_settings
for each row execute function set_updated_at();

-- ---------------------------------------------------------
-- Profil otomatis saat user Supabase Auth dibuat
-- ---------------------------------------------------------
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    'admin'
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_user();

-- ---------------------------------------------------------
-- Kode booking: LNT-YYYYMMDD-NNN (atomik per hari, WIB)
-- ---------------------------------------------------------
create or replace function next_booking_code()
returns text language plpgsql as $$
declare
  v_day date := (now() at time zone 'Asia/Jakarta')::date;
  v_num int;
begin
  insert into booking_counters (day, last_number)
  values (v_day, 1)
  on conflict (day) do update
    set last_number = booking_counters.last_number + 1
  returning last_number into v_num;

  return 'LNT-' || to_char(v_day, 'YYYYMMDD') || '-' || lpad(v_num::text, 3, '0');
end $$;

revoke execute on function next_booking_code() from public, anon, authenticated;
grant execute on function next_booking_code() to service_role;

-- ---------------------------------------------------------
-- total_days header otomatis
-- ---------------------------------------------------------
create or replace function set_booking_total_days()
returns trigger language plpgsql as $$
begin
  new.total_days := (new.end_date - new.start_date) + 1;
  return new;
end $$;

create trigger trg_booking_total_days
before insert or update of start_date, end_date on bookings
for each row execute function set_booking_total_days();

-- ---------------------------------------------------------
-- Snapshot item: tanggal, durasi, subtotal
-- ---------------------------------------------------------
create or replace function set_booking_item_snapshot()
returns trigger language plpgsql as $$
declare
  v_start date;
  v_end date;
begin
  select start_date, end_date into v_start, v_end
  from bookings where id = new.booking_id;

  new.start_date := v_start;
  new.end_date := v_end;
  new.total_days := (v_end - v_start) + 1;
  new.subtotal := new.price_per_day * new.total_days;
  return new;
end $$;

create trigger trg_booking_item_snapshot
before insert or update of booking_id, price_per_day on booking_items
for each row execute function set_booking_item_snapshot();

-- ---------------------------------------------------------
-- Sinkronisasi tanggal item saat booking di-reschedule
-- ---------------------------------------------------------
create or replace function sync_booking_items_dates()
returns trigger language plpgsql as $$
begin
  if new.start_date <> old.start_date or new.end_date <> old.end_date then
    update booking_items
    set start_date = new.start_date,
        end_date = new.end_date,
        total_days = (new.end_date - new.start_date) + 1,
        subtotal = price_per_day * ((new.end_date - new.start_date) + 1)
    where booking_id = new.id and is_active = true;
  end if;
  return new;
end $$;

create trigger trg_sync_booking_items_dates
after update of start_date, end_date on bookings
for each row execute function sync_booking_items_dates();

-- ---------------------------------------------------------
-- Nonaktifkan semua item saat booking dibatalkan
-- ---------------------------------------------------------
create or replace function sync_items_on_cancel()
returns trigger language plpgsql as $$
begin
  if new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    update booking_items set is_active = false where booking_id = new.id;
  end if;
  return new;
end $$;

create trigger trg_sync_items_on_cancel
after update of status on bookings
for each row execute function sync_items_on_cancel();

-- ---------------------------------------------------------
-- Hitung ulang total & DP (dipanggil server action)
-- ---------------------------------------------------------
create or replace function recalculate_booking_totals(p_booking_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_total numeric(14,2);
  v_pct int;
begin
  select coalesce(sum(subtotal), 0) into v_total
  from booking_items
  where booking_id = p_booking_id and is_active = true;

  select dp_percentage into v_pct from bookings where id = p_booking_id;

  update bookings
  set total_price = v_total + extra_charge_amount,
      dp_amount = round((v_total + extra_charge_amount) * v_pct / 100.0, 2)
  where id = p_booking_id;
end $$;

revoke execute on function recalculate_booking_totals(uuid) from public, anon, authenticated;
grant execute on function recalculate_booking_totals(uuid) to service_role;
```

### 9.5 Entity Relationship (Ringkas)

```text
auth.users 1─1 profiles
buses 1─N bus_images
buses 1─N bus_destination_prices N─1 destinations
bookings 1─N booking_items N─1 buses
bookings 1─N booking_requests
bookings N─1 destinations
bookings 1─N audit_logs (entity_id, opsional)
app_settings 1─1 (singleton)
bank_accounts (mandiri)
```

---

## 10. Keamanan, RLS & Storage

### 10.1 Prinsip

- **Defense in depth:** RLS aktif di semua tabel + validasi Zod di server action + pengecekan sesi/peran.
- **Least privilege:** anon hanya membaca data katalog; semua data pesanan diakses melalui server action dengan service role setelah validasi.
- **Service role key tidak pernah dikirim ke client.**
- **Otorisasi di server action:** setiap server action admin wajib memanggil `requireAdmin()` (validasi sesi Supabase + peran `profiles`); setiap aksi pelanggan wajib memvalidasi cookie sesi dan kepemilikan booking. Proxy (`src/proxy.ts`) saja **bukan** pengganti otorisasi karena server action dapat dipanggil langsung.
- **Tidak ada akses langsung** dari browser ke `bookings`, `booking_items`, `booking_requests`, `audit_logs`.

### 10.2 Helper Otorisasi

```sql
create or replace function is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles
    where id = auth.uid()
      and is_active = true
      and role in ('admin', 'super_admin')
  );
$$;

create or replace function is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles
    where id = auth.uid()
      and is_active = true
      and role = 'super_admin'
  );
$$;
```

### 10.3 RLS per Tabel

```sql
alter table profiles               enable row level security;
alter table buses                  enable row level security;
alter table bus_images             enable row level security;
alter table destinations           enable row level security;
alter table bus_destination_prices enable row level security;
alter table bookings               enable row level security;
alter table booking_items          enable row level security;
alter table booking_requests       enable row level security;
alter table app_settings           enable row level security;
alter table bank_accounts          enable row level security;
alter table booking_counters       enable row level security;
alter table lookup_attempts        enable row level security;
alter table audit_logs             enable row level security;

-- Katalog: baca publik, tulis admin
create policy "public read active buses" on buses
  for select to anon, authenticated using (is_active = true);

create policy "admin manage buses" on buses
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "public read bus images" on bus_images
  for select to anon, authenticated
  using (exists (
    select 1 from buses b where b.id = bus_images.bus_id and b.is_active = true
  ));

create policy "admin manage bus images" on bus_images
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "public read active destinations" on destinations
  for select to anon, authenticated using (is_active = true);

create policy "admin manage destinations" on destinations
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "public read prices" on bus_destination_prices
  for select to anon, authenticated
  using (exists (
    select 1
    from buses b
    join destinations d on d.id = bus_destination_prices.destination_id
    where b.id = bus_destination_prices.bus_id
      and b.is_active = true
      and d.is_active = true
  ));

create policy "admin manage prices" on bus_destination_prices
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Pengaturan & rekening: baca publik (bukan rahasia), tulis super admin
create policy "public read settings" on app_settings
  for select to anon, authenticated using (true);

create policy "super admin manage settings" on app_settings
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

create policy "public read active bank accounts" on bank_accounts
  for select to anon, authenticated using (is_active = true);

create policy "super admin manage bank accounts" on bank_accounts
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- Profil
create policy "self or admin read profile" on profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

create policy "super admin manage profiles" on profiles
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- Pesanan: hanya admin yang boleh baca/ubah langsung.
-- Insert & update pelanggan dilakukan server action (service role).
create policy "admin read bookings" on bookings
  for select to authenticated using (public.is_admin());

create policy "admin update bookings" on bookings
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "admin read booking items" on booking_items
  for select to authenticated using (public.is_admin());

create policy "admin update booking items" on booking_items
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "admin read booking requests" on booking_requests
  for select to authenticated using (public.is_admin());

create policy "admin read audit logs" on audit_logs
  for select to authenticated using (public.is_admin());
```

### 10.4 Storage

```sql
insert into storage.buckets (id, name, public)
values ('bus-images', 'bus-images', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('payment-proofs', 'payment-proofs', false)
on conflict (id) do nothing;

-- Foto bus: publik baca, admin tulis
create policy "public read bus images" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'bus-images');

create policy "admin write bus images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'bus-images' and public.is_admin());

create policy "admin update bus images" on storage.objects
  for update to authenticated
  using (bucket_id = 'bus-images' and public.is_admin());

create policy "admin delete bus images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'bus-images' and public.is_admin());

-- Bukti pembayaran: TIDAK ada policy publik.
-- Hanya service role (server action) yang mengunggah & membuat signed URL.
```

Konvensi path:

```text
bus-images/{bus_id}/{uuid}.webp
payment-proofs/{booking_code}/dp-{timestamp}.{ext}
payment-proofs/{booking_code}/final-{timestamp}.{ext}
payment-proofs/{booking_code}/refund-{timestamp}.{ext}
```

### 10.5 Kontrol Keamanan Aplikasi

| Kontrol | Implementasi |
|---------|--------------|
| Validasi input | Zod di setiap server action & route handler |
| Upload | Maks 5 MB, MIME `image/jpeg`, `image/png`, `application/pdf`, ekstensi dicocokkan, nama file diacak |
| Signed URL | Kedaluwarsa 5 menit, dibuat setelah validasi sesi/peran |
| Sesi pelanggan | Cookie `httpOnly`, `secure`, `sameSite=lax`, HMAC-SHA256, 2 jam |
| Rate limit cek pesanan | 10 percobaan / 10 menit / hash IP, dicatat di `lookup_attempts` |
| Rate limit upload | 5 unggahan / jam / booking |
| CSRF | Server Actions Next.js + origin check |
| Header keamanan | CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy |
| PII | Tidak dicatat di log aplikasi; masking telepon di tampilan publik |
| Audit | `audit_logs` untuk aksi admin keuangan/status |
| Backup | Daily backup Supabase + ekspor bulanan |
| Admin | Signup publik dinonaktifkan di Supabase Auth; akun dibuat manual; akun non-aktif langsung ditolak |

## 11. API, Server Actions & Route Handler

### 11.1 RPC Atomik `create_booking`

Pembuatan booking multi-bus **wajib** atomik. Supabase JS tidak mendukung transaksi multi-statement, sehingga digunakan satu fungsi PostgreSQL:

```sql
create or replace function create_booking(payload jsonb)
returns table (booking_id uuid, booking_code text)
language plpgsql security definer set search_path = public as $$
declare
  v_booking_id uuid;
  v_code text;
  v_dest uuid := (payload->>'destination_id')::uuid;
  v_start date := (payload->>'start_date')::date;
  v_end date := (payload->>'end_date')::date;
  v_days int;
  v_min_days int;
  v_bus record;
  v_price numeric(12,2);
  v_capacity int := 0;
  v_pax int := (payload->>'passenger_count')::int;
  v_pct int;
  v_due int;
begin
  if coalesce((payload->>'agreed_to_terms')::boolean, false) = false then
    raise exception 'TERMS_NOT_ACCEPTED';
  end if;
  if jsonb_array_length(coalesce(payload->'items', '[]'::jsonb)) = 0 then
    raise exception 'NO_ITEMS';
  end if;
  if v_start < (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'START_DATE_IN_PAST';
  end if;

  select min_days into v_min_days
  from destinations where id = v_dest and is_active = true;
  if v_min_days is null then raise exception 'DESTINATION_INVALID'; end if;

  v_days := (v_end - v_start) + 1;
  if v_days < v_min_days then raise exception 'MIN_DAYS_NOT_MET'; end if;

  select dp_percentage, dp_due_hours into v_pct, v_due
  from app_settings where id = 1;
  v_pct := coalesce(v_pct, 30);
  v_due := coalesce(v_due, 24);
  v_code := next_booking_code();

  insert into bookings (
    booking_code, destination_id, start_date, end_date, total_days,
    customer_name, customer_phone, customer_email, institution_name,
    passenger_count, pickup_location, pickup_time,
    dp_percentage,
    payment_type, payment_method, agreed_to_terms, terms_version,
    terms_accepted_at, privacy_accepted_at, dp_due_at, status
  ) values (
    v_code, v_dest, v_start, v_end, v_days,
    payload->>'customer_name', payload->>'customer_phone', payload->>'customer_email',
    nullif(payload->>'institution_name', ''),
    v_pax, payload->>'pickup_location', nullif(payload->>'pickup_time', '')::time,
    v_pct,
    (payload->>'payment_type')::payment_type,
    (payload->>'payment_method')::payment_method,
    true, coalesce(payload->>'terms_version', '1.1'),
    now(), now(),
    now() + (v_due || ' hours')::interval,
    'pending'
  ) returning id into v_booking_id;

  for v_bus in
    select (value->>'bus_id')::uuid as bus_id
    from jsonb_array_elements(payload->'items')
  loop
    select price_per_day into v_price
    from bus_destination_prices
    where bus_id = v_bus.bus_id and destination_id = v_dest;

    if v_price is null then raise exception 'PRICE_NOT_FOUND'; end if;

    if not exists (
      select 1 from buses
      where id = v_bus.bus_id
        and is_active = true
        and operational_status <> 'maintenance'
    ) then
      raise exception 'BUS_UNAVAILABLE';
    end if;

    insert into booking_items (booking_id, bus_id, price_per_day)
    values (v_booking_id, v_bus.bus_id, v_price);
  end loop;

  select coalesce(sum(capacity), 0) into v_capacity
  from buses
  where id in (
    select (value->>'bus_id')::uuid from jsonb_array_elements(payload->'items')
  );

  if v_pax > v_capacity then raise exception 'CAPACITY_EXCEEDED'; end if;

  perform recalculate_booking_totals(v_booking_id);

  return query select v_booking_id, v_code;
end $$;

revoke execute on function create_booking(jsonb) from public, anon, authenticated;
grant execute on function create_booking(jsonb) to service_role;
```

### 11.2 Server Actions — Publik

| Action | Input | Perilaku |
|--------|-------|----------|
| `searchAvailableBuses` | tujuan, tanggal, pax, filter | Query unit tersedia + harga, tanpa menulis data |
| `createBookingAction` | data checkout + `items[]` | Panggil RPC `create_booking`, set cookie sesi, redirect ke `/pesanan/[code]` |
| `startBookingSession` | kode + telepon | Validasi, rate limit, set cookie HMAC, redirect |
| `getSessionBooking` | cookie | Ambil booking + item + signed URL bukti |
| `uploadDpProof` | FormData file | Validasi tipe/ukuran, unggah ke bucket privat, update `dp_proof_url` |
| `uploadFinalProof` | FormData file | Hanya jika `dp_paid`, update status ke `awaiting_final_verification` |
| `estimateRefund` | booking + item terpilih | Hitung refund sesuai §6.3.4 |
| `submitCancelRequest` | item[], alasan | Buat `booking_requests` (`cancel`, `pending`) |
| `submitRescheduleRequest` | tanggal/tujuan baru, alasan | Validasi H-7 & kuota, cek ketersediaan, buat request |
| `logoutBookingSession` | — | Hapus cookie |

### 11.3 Server Actions — Admin

| Action | Perilaku |
|--------|----------|
| `approveDpPayment` | Set `amount_paid = dp_amount`, `status = dp_paid`, metadata verifikasi |
| `approveFullPayment` | Set `amount_paid = greatest(amount_paid, total_price)`, `status = paid_full` |
| `approveFinalPayment` | Set `amount_paid = greatest(amount_paid, total_price)`, `status = paid_full` |
| `rejectPayment` | Simpan alasan, tidak mengubah `amount_paid` |
| `assignCrew` | Isi supir/kernet per item |
| `addExtraCharge` | Set biaya tambahan + catatan, panggil `recalculate_booking_totals` |
| `updateBookingStatus` | Transisi manual `on_trip`/`completed` dengan audit |
| `approveCancelRequest` | Nonaktifkan item, hitung refund final, kurangi `amount_paid`, update total/DP, set refund |
| `approveRescheduleRequest` | Validasi ulang, update tanggal/tujuan/harga, `reschedule_count += 1` |
| `rejectRequest` | Set status request `rejected` + alasan |
| `markRefundPaid` | Unggah bukti refund, `refund_status = paid`, `refund_paid_at` |
| `saveBus` / `deleteBus` | CRUD armada + validasi plat unik |
| `saveBusImages` | Unggah/hapus/urutkan foto, set foto utama |
| `saveDestination` | CRUD tujuan |
| `savePrice` | Upsert matriks harga |
| `saveSettings` | Super Admin: identitas, pembayaran, kebijakan |
| `saveBankAccount` | CRUD rekening |

### 11.4 Route Handler

| Route | Method | Akses | Fungsi |
|-------|--------|-------|--------|
| `/api/invoice/[code]` | GET | Admin / sesi pelanggan | PDF invoice |
| `/api/surat-jalan/[itemId]` | GET | Admin | PDF surat jalan per unit |
| `/api/export/bookings` | GET | Admin | XLSX laporan |
| `/api/cron/auto-cancel` | POST | Bearer `CRON_SECRET` | Fallback auto-cancel |
| `/api/cron/trip-status` | POST | Bearer `CRON_SECRET` | Fallback transisi status |
| `/api/health` | GET | Publik | Health check Supabase |

### 11.5 Proxy (dahulu Middleware)

Next.js 16 mengganti konvensi `middleware.ts` menjadi `proxy.ts`. Guard `/admin/*` diimplementasikan di `src/proxy.ts`:

```ts
// src/proxy.ts (ringkas)
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    // refresh session Supabase, cek profil aktif, redirect bila gagal
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
```

---

## 12. Otomasi Terjadwal

### 12.1 pg_cron (utama)

```sql
create extension if not exists pg_cron;

-- Auto-cancel DP lewat 24 jam (setiap 15 menit)
select cron.schedule(
  'lentera-auto-cancel',
  '*/15 * * * *',
  $$
    update bookings
    set status = 'cancelled',
        cancelled_at = now(),
        cancel_reason = 'Auto-cancel: DP tidak dibayar dalam 1x24 jam'
    where status = 'pending'
      and dp_proof_url is null
      and dp_due_at < now();
  $$
);

-- Transisi perjalanan harian 00:05 WIB (17:05 UTC)
select cron.schedule(
  'lentera-trip-status',
  '5 17 * * *',
  $$
    update bookings
    set status = 'on_trip'
    where status = 'paid_full'
      and start_date = (now() at time zone 'Asia/Jakarta')::date;

    update bookings
    set status = 'completed'
    where status = 'on_trip'
      and end_date < (now() at time zone 'Asia/Jakarta')::date;
  $$
);

-- Pembersihan rate limit (00:30 WIB)
select cron.schedule(
  'lentera-cleanup-lookup',
  '30 17 * * *',
  $$ delete from lookup_attempts where created_at < now() - interval '1 day'; $$
);
```

### 12.2 Fallback Cloudflare Cron Trigger

Jika `pg_cron` tidak tersedia:

```jsonc
// wrangler.jsonc (potongan)
{
  "triggers": {
    "crons": ["*/15 * * * *", "5 17 * * *"]
  }
}
```

Endpoint `/api/cron/*` memverifikasi `Authorization: Bearer <CRON_SECRET>` lalu menjalankan query yang sama melalui service role.

### 12.3 Catatan

- Update status ke `cancelled` otomatis menonaktifkan seluruh item (trigger).
- Booking yang sudah mengunggah bukti **tidak** dibatalkan otomatis.
- Semua job harus idempoten (aman dijalankan berulang).
- Log hasil job dicatat di tabel `audit_logs` dengan `actor_id = null` dan `action = 'cron.*'`.

---

## 13. UI/UX

### 13.1 Sitemap

```text
Publik
├─ /                          Beranda + pencarian
├─ /cari                      Hasil pencarian & filter
├─ /bus/[slug]                Detail unit
├─ /checkout                  Form pemesanan multi-bus
├─ /cek-pesanan               Form kode + WhatsApp
├─ /pesanan/[code]            Detail pesanan (sesi)
├─ /syarat-ketentuan
├─ /kebijakan-privasi
└─ /kontak

Admin
├─ /admin/login
├─ /admin/dashboard
├─ /admin/pesanan
├─ /admin/pesanan/[id]
├─ /admin/armada
├─ /admin/armada/[id]
├─ /admin/tujuan
├─ /admin/harga
├─ /admin/permintaan
├─ /admin/refund
├─ /admin/laporan
├─ /admin/pengaturan
└─ /admin/audit
```

### 13.2 Layar Kunci

| Layar | Elemen wajib |
|-------|--------------|
| Beranda | Hero, widget pencarian, unit unggulan, tujuan populer, CTA WhatsApp |
| Hasil pencarian | Ringkasan tanggal/durasi, filter, kartu unit (harga/hari + subtotal), badge tersedia |
| Detail bus | Galeri, fasilitas, matriks harga, include/exclude, tombol tambah ke pesanan |
| Keranjang/checkout | Daftar unit, ringkasan harga, form data, pilihan DP/Lunas, checkbox legal, tombol submit |
| Instruksi bayar | Nominal, rekening, QRIS, tenggat, unggah bukti, status |
| Detail pesanan | Timeline status, rincian unit, invoice, aksi batal/reschedule |
| Dashboard admin | 6 kartu statistik, daftar tugas, peringatan tenggat |
| Detail pesanan admin | Data pelanggan, item, bukti (pratinjau), aksi verifikasi, kru, invoice/surat jalan |
| Laporan | Filter, ringkasan metrik, tabel rincian, tombol ekspor |

### 13.3 Prinsip Desain

- **Mobile-first**, target utama pelanggan di ponsel.
- Palet mengikuti logo PO; kontras teks minimal WCAG AA (4.5:1).
- Status menggunakan badge warna konsisten:
  - `pending` kuning, `dp_paid` biru, `awaiting_final_verification` ungu, `paid_full` hijau, `on_trip` oranye, `completed` abu-abu, `cancelled` merah.
- Format Rupiah: `Rp1.250.000` (tanpa desimal, pemisah titik).
- Format tanggal: `15 Des 2026`; waktu: `14:30 WIB`.
- Setiap form memiliki state loading, error, dan sukses yang jelas.
- Konfirmasi sebelum aksi destruktif (batal, hapus, refund).
- Tidak ada istilah teknis di sisi pelanggan.

### 13.4 Copywriting Penting

- Tombol bayar: "Buat Pesanan & Bayar DP" / "Buat Pesanan & Bayar Lunas".
- Peringatan DP: "Pelunasan wajib maksimal H-1 sebelum keberangkatan."
- Peringatan auto-cancel: "Bayar DP dalam 24 jam atau pesanan dibatalkan otomatis."
- Konfirmasi batal: tampilkan estimasi refund dan aturan yang berlaku.

---

## 14. Non-Functional Requirements

| Aspek | Target |
|-------|--------|
| Performa | LCP < 2,5 detik (4G), halaman publik memakai ISR/cache |
| Ketersediaan | 99% (Cloudflare + Supabase) |
| Skala | 500 booking/bulan, 50 unit bus, 20 admin |
| Keamanan | RLS, validasi server, rate limit, signed URL, audit log |
| Aksesibilitas | WCAG 2.1 AA, navigasi keyboard, label form, alt text |
| SEO | Metadata per halaman, sitemap.xml, robots.txt, schema.org LocalBusiness |
| Kompatibilitas | Chrome, Safari, Firefox, Edge versi 2 terakhir; Android/iOS |
| Zona waktu | `Asia/Jakarta` untuk semua tanggal & cron |
| Mata uang | IDR, tanpa desimal di tampilan |
| Observability | Log error server, health check, notifikasi error (opsional Sentry) |
| Backup | Backup harian Supabase; ekspor data bulanan |
| Maintainability | TypeScript strict, ESLint, Prettier, komponen terpisah, Zod schema bersama |

---

## 15. Laporan & Ekspor

### 15.1 Definisi Metrik

| Metrik | Rumus |
|--------|-------|
| **Omzet kontrak** | `Σ total_price` untuk booking dengan status ≠ `cancelled` |
| **Dana masuk (bruto)** | `Σ (amount_paid + refund_amount)` seluruh booking |
| **Refund disetujui** | `Σ refund_amount` seluruh booking |
| **Pendapatan bersih** | `Σ amount_paid` seluruh booking |
| **Refund dibayar** | `Σ refund_amount` dengan `refund_status = 'paid'` |
| **Piutang** | `Σ max(0, total_price − amount_paid)` untuk status `pending`, `dp_paid`, `awaiting_final_verification`, `paid_full`, `on_trip` |
| **DP hangus / dana ditahan** | `Σ amount_paid` untuk booking `cancelled` |
| **Tingkat okupansi** | Unit-hari terpakai ÷ unit-hari tersedia pada periode |

> `amount_paid` adalah dana bersih yang diakui setelah dikurangi refund yang disetujui. Dana masuk bruto dihitung sebagai `amount_paid + refund_amount`.

### 15.2 Filter

- Rentang tanggal: berdasarkan `created_at` (default) atau `start_date`.
- Unit bus, tujuan, status booking, tipe pembayaran.
- Pencarian kode booking/nama pelanggan.

### 15.3 Tampilan

1. Kartu ringkasan: omzet, kas diterima, piutang, refund, DP hangus.
2. Grafik tren bulanan (opsional).
3. Tabel rincian per booking: kode, pelanggan, tujuan, tanggal, unit, total, dibayar, sisa, status.
4. Tabel rincian per unit: unit, jumlah trip, total kontrak, total diterima.

### 15.4 Ekspor

- **XLSX** (exceljs): sheet `Ringkasan`, `Rincian Booking`, `Rincian Unit`.
- **PDF** (pdf-lib): ringkasan satu halaman + tanda tangan admin.
- Nama file: `laporan-lentera-{from}-{to}.xlsx`.
- Ekspor hanya untuk admin dan tercatat di audit log.

---

## 16. Setup & Deployment

### 16.1 Prasyarat

- Node.js 20+ dan npm/pnpm.
- Akun Supabase (Free Tier cukup untuk MVP).
- Akun Cloudflare + Wrangler.
- Git & GitHub.
- VS Code dengan ESLint, Prettier, Tailwind IntelliSense.

### 16.2 Inisialisasi Proyek

```bash
npx create-next-app@latest lentera-pariwisata \
  --typescript --tailwind --eslint --app --src-dir \
  --import-alias "@/*"

cd lentera-pariwisata

npm i @supabase/supabase-js @supabase/ssr zod react-hook-form \
  @hookform/resolvers lucide-react sonner date-fns date-fns-tz \
  exceljs pdf-lib clsx tailwind-merge

npm i -D @opennextjs/cloudflare wrangler vitest @playwright/test supabase
```

### 16.3 Supabase

1. Buat proyek baru di Supabase Dashboard.
2. Jalankan migrasi berurutan:
   - `0001_init.sql` — extension, enum, fungsi helper, tabel.
   - `0002_rls.sql` — RLS + policy.
   - `0003_functions.sql` — trigger, `create_booking`, `recalculate_booking_totals`.
   - `0004_cron.sql` — jadwal `pg_cron`.
3. Jalankan `seed.sql` (contoh 3 bus, 5 tujuan, harga, rekening, pengaturan).
4. Pastikan bucket `bus-images` (public) dan `payment-proofs` (private) sudah ada.
5. Salin URL, anon key, dan service role key.

> **Urutan wajib:** `next_booking_code()` dan `booking_counters` dibuat sebelum tabel `bookings`.

### 16.4 Environment

`.dev.vars` (lokal) dan secret Wrangler (produksi):

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
BOOKING_SESSION_SECRET=...
CRON_SECRET=...
NEXT_PUBLIC_WHATSAPP_NUMBER=62812xxxxxxx
```

```bash
wrangler secret put SUPABASE_SERVICE_ROLE_KEY
wrangler secret put BOOKING_SESSION_SECRET
wrangler secret put CRON_SECRET
```

### 16.5 Konfigurasi Cloudflare

`wrangler.jsonc`:

```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "lentera-pariwisata",
  "main": ".open-next/worker.js",
  "compatibility_date": "2026-12-15",
  "compatibility_flags": ["nodejs_compat"],
  "assets": {
    "directory": ".open-next/assets",
    "binding": "ASSETS"
  },
  "observability": { "enabled": true },
  "triggers": {
    "crons": ["*/15 * * * *", "5 17 * * *"]
  }
}
```

`open-next.config.ts`:

```ts
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig();
```

`package.json` (scripts):

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "preview": "opennextjs-cloudflare build && opennextjs-cloudflare preview",
    "deploy": "opennextjs-cloudflare build && opennextjs-cloudflare deploy",
    "cf-typegen": "wrangler types --env-interface CloudflareEnv cloudflare-env.d.ts",
    "test": "vitest run",
    "test:e2e": "playwright test"
  }
}
```

### 16.6 Deploy

```bash
wrangler login
npm run preview    # uji lokal di runtime Workers
npm run deploy     # deploy ke Cloudflare Workers
```

1. Hubungkan repositori GitHub ke Cloudflare Workers (auto-deploy saat push).
2. Pasang custom domain (mis. `lentera-pariwisata.com`).
3. Verifikasi:
   - Halaman publik dapat diakses.
   - Login admin berhasil.
   - Cron berjalan (cek `cron.job_run_details`).
   - Upload bukti ke bucket privat berhasil.

### 16.7 Membuat Akun Admin Pertama

1. Buat user di Supabase Dashboard → Authentication → Users.
2. Trigger `handle_new_user` otomatis membuat profil dengan role `admin`.
3. Ubah role menjadi `super_admin` melalui SQL:

```sql
update profiles set role = 'super_admin' where id = '<uuid-user>';
```

---

## 17. Testing & Acceptance Criteria

### 17.1 Unit Test (Vitest)

- Perhitungan durasi termasuk tanggal mulai & selesai (1 hari = 1 hari).
- `total_days`, `subtotal`, `total_price`, `dp_amount` untuk 1 dan banyak unit.
- Validasi `min_days` dan kapasitas.
- Refund: H-14+, H-13..H-1, H-0, DP saja, lunas, batal sebagian.
- Deteksi overlap tanggal (hari yang sama, bersambung, terpisah).
- Format kode booking & normalisasi telepon.
- Validasi Zod untuk semua form.

### 17.2 Integration Test

- `create_booking` atomik: jika satu unit bentrok, seluruh transaksi rollback.
- Approve DP → `dp_paid`; approve pelunasan → `paid_full`.
- Auto-cancel hanya membatalkan `pending` tanpa bukti.
- Approve reschedule memindahkan semua item & menolak tanggal bentrok.
- Approve batal sebagian menyesuaikan total, DP, dan refund.
- RLS: anon tidak dapat membaca `bookings`; admin dapat.

### 17.3 E2E (Playwright)

1. Cari bus → tambah 2 unit → checkout → muncul kode booking.
2. Unggah bukti DP → login admin → approve → status `dp_paid`.
3. Unggah pelunasan → approve → `paid_full`.
4. Cek pesanan dengan kode + telepon yang salah → ditolak.
5. Ajukan batal H-20 → admin approve → refund sesuai rumus.
6. Ajukan reschedule ke tanggal bentrok → ditolak dengan pesan jelas.

### 17.4 Acceptance Criteria

| ID | Skenario | Ekspektasi |
|----|----------|------------|
| AC-01 | Pelanggan memilih 2 bus, tanggal sama | Satu kode booking, 2 item, total = jumlah subtotal |
| AC-02 | Unit yang sama dipilih 2x | Ditolak (constraint overlap) |
| AC-03 | Unit sudah dibooking pada salah satu tanggal | Tidak muncul di pencarian; submit ditolak |
| AC-04 | Durasi < `min_days` | Pesan validasi, tidak bisa lanjut |
| AC-05 | Pax > total kapasitas | Pesan validasi, tidak bisa submit |
| AC-06 | Checkout tanpa centang S&K | Tombol submit nonaktif |
| AC-07 | DP tidak dibayar > 24 jam | Status `cancelled` otomatis, unit kembali tersedia |
| AC-08 | Bukti sudah diunggah tetapi belum diverifikasi | Tidak terkena auto-cancel |
| AC-09 | Approve DP | `amount_paid = dp_amount`, status `dp_paid` |
| AC-10 | Unggah pelunasan | Status `awaiting_final_verification` |
| AC-11 | Approve pelunasan | `amount_paid = greatest(amount_paid, total_price)`, status `paid_full` |
| AC-12 | Batal H-20 baru DP | Refund 50% DP |
| AC-13 | Batal H-10 sudah lunas | Refund 70% (sisa pelunasan) |
| AC-14 | Batal H-0 | Refund 0 |
| AC-15 | Batal 1 dari 2 unit | Total & DP menyesuaikan, unit lain tetap aktif |
| AC-16 | Reschedule < H-7 | Ditolak |
| AC-17 | Reschedule ke-2 | Ditolak |
| AC-18 | Reschedule ke tanggal bentrok | Ditolak, data tidak berubah |
| AC-19 | Cek pesanan dengan kode valid + telepon salah | Ditolak, pesan generik |
| AC-20 | Cek pesanan > 10x/10 menit | Diblokir sementara |
| AC-21 | Pelanggan membuka bukti bayar tanpa sesi | Ditolak (signed URL tidak dibuat) |
| AC-22 | Invoice diunduh sebelum verifikasi | Ditolak |
| AC-23 | Laporan bulan ini | Omzet, kas, piutang, refund sesuai definisi |
| AC-24 | Ekspor XLSX | File berisi 3 sheet dan data sesuai filter |
| AC-25 | Admin non-aktif login | Ditolak |

---

## 18. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|--------|--------|----------|
| Supabase Free Tier pause setelah 7 hari idle | Aplikasi tidak dapat diakses | Health-check terjadwal; upgrade saat produksi |
| Batas storage 1 GB | Upload gagal | Kompresi gambar, batas 5 MB, monitoring |
| Verifikasi pembayaran manual | Bottleneck & keterlambatan | SLA 1x24 jam, dashboard prioritas, notifikasi internal |
| Race condition double-booking | Bentrok jadwal | Constraint `EXCLUDE USING gist` di database |
| Kesalahan zona waktu | Auto-cancel/on_trip salah | Semua perhitungan memakai `Asia/Jakarta` |
| PDF/XLSX gagal di Workers | Fitur ekspor mati | Gunakan `pdf-lib`/`exceljs`, uji di `wrangler preview` |
| Kebocoran service role key | Data bocor | Simpan hanya di secret server, rotasi berkala |
| Enumerasi kode booking | Data pelanggan bocor | Kode + telepon + rate limit + cookie HMAC |
| Kehilangan data | Laporan hilang | Backup harian + ekspor bulanan |
| Perubahan harga saat promo | Invoice lama berubah | Snapshot harga per item |

---

## 19. Asumsi & Keputusan

| # | Asumsi/Keputusan | Alasan |
|---|------------------|--------|
| 1 | Satu tujuan & satu rentang tanggal untuk semua unit dalam booking | Menyederhanakan checkout & invoice |
| 2 | Pelanggan memilih unit spesifik | Transparansi unit & plat |
| 3 | Harga final all-in tanpa PPN | Sesuai praktik PO & keputusan pemilik |
| 4 | Harga di-snapshot per item | Melindungi invoice dari perubahan master |
| 5 | Refund dihitung dari DP; sisa pelunasan dikembalikan | Interpretasi S&K v1.1 |
| 6 | Batal sebagian dihitung proporsional subtotal | Adil untuk pesanan multi-bus |
| 7 | Selisih reschedule dibayar/dikembalikan manual | Menghindari kompleksitas payment gateway |
| 8 | Overtime & biaya tambahan diinput admin | Tidak dapat dihitung otomatis |
| 9 | Tidak ada notifikasi otomatis di MVP | Mengurangi biaya & dependensi |
| 10 | Akun admin dibuat manual | Tidak ada registrasi publik |
| 11 | Invoice tersedia setelah pembayaran pertama diverifikasi | Mencegah invoice fiktif |
| 12 | Surat jalan tersedia setelah `paid_full` + kru ditugaskan | Kelengkapan operasional |
| 13 | Transisi `on_trip`/`completed` otomatis, dapat di-override admin | Akurasi dashboard |
| 14 | Data pribadi disimpan maksimal 2 tahun setelah perjalanan | Kepatuhan UU PDP |

---

## 20. Roadmap (Post-MVP)

1. Payment gateway (Midtrans/Xendit) + verifikasi otomatis.
2. Notifikasi WhatsApp/email (konfirmasi, pengingat H-1, refund).
3. Harga musim ramai & promo.
4. PPN dan faktur pajak.
5. Akun pelanggan + riwayat.
6. Multi-tujuan/multi-rute.
7. Manajemen kru & jadwal supir.
8. GPS tracking & aplikasi supir.
9. E-ticket QR & manifest penumpang.
10. Dashboard analitik okupansi.

---

## 21. Changelog

| Versi | Tanggal | Perubahan |
|-------|---------|-----------|
| 1.0 | Des 2026 | Dokumen awal |
| 1.1 | Des 2026 | Integrasi S&K, DP 30%, QRIS |
| 1.2 | 15 Des 2026 | Final requirements & legal integration |
| 1.3 | 15 Des 2026 | Multi-bus, self-service batal/reschedule, OpenNext, RLS, cron, acceptance criteria |

---

## 22. Referensi

- `syarat_dan_ketentuan_po_bus_lentera_pariwisata.md` — S&K v1.1 (acuan legal).
- Cloudflare OpenNext adapter — https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/
- Supabase Documentation — https://supabase.com/docs
- PostgreSQL `btree_gist` & exclusion constraint — https://www.postgresql.org/docs/current/btree-gist.html
- UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.

