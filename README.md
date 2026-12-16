# Lentera Pariwisata — Aplikasi Penyewaan Bus

Aplikasi pemesanan bus pariwisata multi-unit: katalog & pencarian armada, checkout satu kode
booking untuk beberapa bus, verifikasi pembayaran manual, pembatalan/reschedule mandiri dengan
persetujuan admin, invoice & surat jalan PDF, laporan XLSX/PDF, dan audit log.

- **Sumber kebenaran produk:** [`product_requirements_document_prd_aplikasi_penyewaan_bus_pariwisata.md`](./product_requirements_document_prd_aplikasi_penyewaan_bus_pariwisata.md)
- **Dokumen legal:** [`syarat_dan_ketentuan_po_bus_lentera_pariwisata.md`](./syarat_dan_ketentuan_po_bus_lentera_pariwisata.md)

## Stack

| Lapisan | Teknologi |
|---------|-----------|
| Framework | Next.js 16 (App Router, React 19, Server Actions) |
| Deployment | Cloudflare Workers via `@opennextjs/cloudflare` (bukan Pages) |
| Database & Auth | Supabase PostgreSQL, Supabase Auth, Supabase Storage |
| Validasi | Zod |
| PDF | `pdf-lib` |
| XLSX | `exceljs` |
| Styling | Tailwind CSS v4 |
| Testing | Vitest |

## Struktur Singkat

```text
src/
├─ app/
│  ├─ (public)/              # beranda, cari, bus, checkout, pesanan, legal, kontak
│  ├─ admin/(auth)/login/    # login admin
│  ├─ admin/(panel)/         # dashboard … audit (guard + sidebar)
│  └─ api/                   # invoice, surat jalan, ekspor, cron, health
├─ components/{public,admin,ui}/
├─ lib/                      # pricing, refund, availability, session, pdf, excel, dll.
├─ server/actions/           # server actions publik, admin, auth
└─ types/
supabase/
├─ migrations/               # 0001 init → 0005 grants
└─ seed.sql
worker/index.mjs             # custom worker: fetch OpenNext + scheduled cron
scripts/sync-legal.mjs       # sinkronisasi S&K → src/content/terms.ts
```

## Prasyarat

- Node.js 20+ dan npm
- Akun Supabase (Free Tier cukup)
- Akun Cloudflare + Wrangler (`npx wrangler login`) untuk deploy
- Git (opsional)

## 1. Menyiapkan Supabase

1. Buat project baru di [Supabase](https://supabase.com/dashboard).
2. Jalankan migrasi **berurutan** melalui SQL Editor (atau `supabase db push` bila memakai CLI):
   - `supabase/migrations/0001_init.sql`
   - `supabase/migrations/0002_rls.sql` (RLS + bucket storage)
   - `supabase/migrations/0003_functions.sql` (fungsi & trigger)
   - `supabase/migrations/0004_cron.sql` (pg_cron, bila tersedia di paket Anda)
   - `supabase/migrations/0005_grants.sql` (hak tabel untuk role `anon`, `authenticated`, `service_role`)
3. Jalankan `supabase/seed.sql` untuk data contoh (tujuan, armada, harga, rekening).
4. Ganti seluruh placeholder `[ISI: ...]` pada `seed.sql`/tabel `app_settings` sebelum produksi.
5. Ambil kredensial di **Project Settings → API**:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (rahasia server, jangan pernah ke client)

Bucket storage dibuat otomatis oleh migrasi `0002`:

- `bus-images` — publik (foto armada)
- `payment-proofs` — privat (bukti transfer, hanya via signed URL)

### Akun admin pertama

1. Buat user di **Supabase Dashboard → Authentication → Users**.
2. Trigger `handle_new_user()` otomatis membuat baris `profiles` dengan peran `admin`.
3. Promosikan akun pertama menjadi Super Admin:

```sql
update public.profiles
set role = 'super_admin'
where id = '<UUID user>';
```

Akun admin berikutnya cukup dibuat dari Dashboard; peran & status aktif diatur di
`/admin/pengaturan` oleh Super Admin.

## 2. Environment

Salin `.env.example` menjadi `.env.local` dan isi nilainya:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_WHATSAPP_NUMBER=62812xxxxxxx
BOOKING_SESSION_SECRET=<string acak ≥ 32 karakter>
CRON_SECRET=<string acak lain>
```

Tanpa konfigurasi Supabase, aplikasi tetap dapat dijalankan dan menampilkan pesan setup pada
halaman publik; data katalog akan kosong.

## 3. Menjalankan Lokal

```bash
npm install
npm run dev          # http://localhost:3000
```

Perintah lain:

```bash
npm run typecheck    # tsc --noEmit
npm run test         # unit test Vitest (pricing & refund)
npm run build        # next build
npm run preview      # build OpenNext + jalankan di workerd lokal
npm run deploy       # build OpenNext + deploy ke Cloudflare Workers
```

## 4. Deploy ke Cloudflare Workers

1. Login: `npx wrangler login`.
2. Set secret pada Worker (jangan commit nilainya):

```bash
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put BOOKING_SESSION_SECRET
npx wrangler secret put CRON_SECRET
```

3. Variabel `NEXT_PUBLIC_*` harus tersedia **saat build** karena di-inline oleh Next.js. Set di
   environment shell/CI sebelum `npm run deploy`:

```bash
NEXT_PUBLIC_SUPABASE_URL=... \
NEXT_PUBLIC_SUPABASE_ANON_KEY=... \
NEXT_PUBLIC_SITE_URL=https://domain-anda.com \
NEXT_PUBLIC_WHATSAPP_NUMBER=62812xxxxxxx \
npm run deploy
```

4. Pastikan `wrangler.jsonc` memakai `nodejs_compat` dan `main` mengarah ke `worker/index.mjs`.
   Custom worker tersebut meneruskan `fetch` ke OpenNext dan menambahkan handler `scheduled`
   untuk cron trigger.
5. Untuk preview lokal OpenNext, salin nilai ke `.dev.vars` (lihat `.dev.vars.example`).

> **Catatan Windows:** `opennextjs-cloudflare build` membuat symlink saat menyalin output
> standalone dan akan gagal dengan `EPERM: operation not permitted` bila terminal tidak memiliki
> hak Administrator. Pilihan:
> 1. Jalankan `npm run patch:opennext` (sekali setelah `npm install`) agar OpenNext menyalin
>    junction Turbopack secara rekursif — lalu `npm run deploy` berjalan tanpa hak Admin.
> 2. Atau jalankan build/deploy dari **WSL/Linux/CI**, PowerShell sebagai Administrator, atau
>    aktifkan Developer Mode Windows.
>
> `next build` dan `npm run test` tetap berjalan normal tanpa hak istimewa.

### Cron

Dua lapis pengaman:

- **pg_cron** (migrasi `0004`) menjalankan auto-cancel DP, transisi status perjalanan, dan
  pembersihan rate limit sepenuhnya di database.
- **Cloudflare Cron Trigger** (`wrangler.jsonc`, `*/15 * * * *` dan `5 17 * * *`) memanggil
  `/api/cron/auto-cancel` dan `/api/cron/trip-status` melalui custom worker dengan
  `Authorization: Bearer <CRON_SECRET>`. Endpoint menolak permintaan tanpa secret.

## 5. Alur Bisnis Utama

- **Multi-bus:** satu `bookings` + banyak `booking_items`; semua unit berbagi tujuan dan rentang
  tanggal. Ketersediaan dijaga exclusion constraint PostgreSQL (`bus_id` + `daterange`).
- **Kalender armada:** halaman Armada menampilkan matriks unit × tanggal per bulan; klik tanggal
  berwarna untuk membuka detail pesanan.
- **Harga:** all-in per hari (unit, BBM, supir, kernet), tanpa PPN/service fee. Harga dan
  persentase DP di-snapshot ke pesanan.
- **Pembayaran:** DP (default 30%, batas 24 jam) atau lunas. Pelanggan mengunggah bukti; admin
  memverifikasi. Pesanan tanpa bukti DP dibatalkan otomatis.
- **Pembatalan:** mandiri via halaman pesanan, disetujui admin. Refund dihitung otomatis:
  - H-14+ → denda 50% DP, sisa pelunasan kembali
  - H-13…H-1 → DP hangus, sisa pelunasan kembali
  - H-0 → seluruh dana hangus
  - Pembatalan sebagian → proporsional terhadap subtotal unit terpilih
- **Reschedule:** maksimal 1×, diajukan minimal H-7, disetujui admin, selisih tarif manual.
- **Notifikasi:** tidak ada WhatsApp/email otomatis pada MVP; pelanggan memantau lewat
  `/cek-pesanan` atau menghubungi admin.

## 6. Keamanan

- Rute admin dilindungi proxy (`src/proxy.ts`) + `requireAdmin()`; server action memakai `assertAdmin()` /
  `assertSuperAdmin()`.
- Akses publik ke pesanan hanya melalui server action dengan service role; RLS memblokir akses
  langsung anon/authenticated ke tabel `bookings`.
- Halaman pesanan memerlukan kode booking + nomor WhatsApp, lalu sesi cookie HMAC (`httpOnly`,
  2 jam).
- Bukti pembayaran disimpan privat dan ditampilkan via signed URL berdurasi singkat.
- Percobaan pencarian kode dibatasi (`lookup_attempts`) dan dibersihkan otomatis.

## 7. Sinkronisasi Dokumen Legal

Teks S&K dirender dari `src/content/terms.ts` yang dihasilkan otomatis. Setelah mengubah
`syarat_dan_ketentuan_po_bus_lentera_pariwisata.md`, jalankan:

```bash
node scripts/sync-legal.mjs
```

Jangan mengedit `src/content/terms.ts` secara manual. Bila isi perjanjian berubah, naikkan juga
`terms_version` di `app_settings` (menu Pengaturan) agar persetujuan pelanggan mencatat versi
yang benar.

## 8. Pengujian

```bash
npm run test
```

Mencakup:

- `src/lib/pricing.test.ts` — hari inklusif, subtotal multi-unit, pembulatan DP, rentang invalid
- `src/lib/refund.test.ts` — batas tier H-14/H-13/H-0, refund parsial proporsional, pembulatan
- `src/lib/reports.test.ts` — irisan unit-hari, definisi metrik laporan, alokasi per unit
- `src/lib/format.test.ts` — normalisasi nomor WhatsApp & format rupiah/tanggal
- `src/lib/validations/booking.test.ts` — validasi checkout, lookup, batal, dan reschedule
- `src/lib/booking-code.test.ts` — format & validasi kode `LNT-YYYYMMDD-NNN`

Integration test RLS (`src/lib/integration/rls.test.ts`) otomatis *skip* kecuali
`INTEGRATION_SUPABASE_URL` dan `INTEGRATION_SUPABASE_ANON_KEY` diisi:

```bash
INTEGRATION_SUPABASE_URL=https://xxx.supabase.co INTEGRATION_SUPABASE_ANON_KEY=... npm run test
```

### E2E (Playwright)

```bash
npx playwright install chromium   # sekali per mesin
npm run test:e2e                  # smoke test (tanpa Supabase)
```

`e2e/smoke.spec.ts` selalu berjalan (beranda, robots, sitemap, halaman legal, guard admin).
`e2e/booking-flow.spec.ts` adalah alur penuh PRD §17.3 dan hanya berjalan bila Supabase sudah
dimigrasi + seed. `e2e/reschedule.spec.ts` memvalidasi batas H-7 dan maksimal satu kali reschedule.

Untuk alur penuh:

```bash
E2E_FULL=1 E2E_ADMIN_EMAIL=admin@contoh.com E2E_ADMIN_PASSWORD=rahasia npm run test:e2e
```

Di Windows PowerShell:

```powershell
$env:E2E_FULL="1"; $env:E2E_ADMIN_EMAIL="admin@contoh.com"; $env:E2E_ADMIN_PASSWORD="rahasia"; npm run test:e2e
```

Tanpa `E2E_BASE_URL`, Playwright otomatis menjalankan `npm run dev` di port 3000.

## 9. Catatan Implementasi

- Server action pada file `"use server"` hanya mengekspor fungsi async.
- Tipe Supabase diakses longgar (tanpa generated types); tipe baris ada di `src/types/index.ts`.
- `pricing.ts` dan `refund.ts` menjadi satu-satunya sumber perhitungan uang; jangan menduplikasi
  rumus di komponen.
- Ekspor laporan XLSX menghasilkan sheet `Ringkasan`, `Rincian Booking`, dan `Rincian Unit`;
  ekspor PDF berisi ringkasan satu halaman + tanda tangan pencetak. Keduanya tercatat di audit log.
