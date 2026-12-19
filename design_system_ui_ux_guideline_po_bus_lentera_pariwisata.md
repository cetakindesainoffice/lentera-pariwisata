# Design System & UI/UX Guideline
**Proyek:** Website Reservasi Penyewaan Bus Pariwisata — **PO Bus Lentera Pariwisata**
**Gaya Visual:** *Modern Editorial Minimalism* (Bersih, lega, tipografi tegas, sudut membulat lembut, dan kontras tinggi hitam-putih)
**Tech Stack UI:** Next.js (App Router) + Tailwind CSS + Lucide React Icons

---

## 1. Filosofi Desain & Palet Warna
Desain mengadopsi latar belakang putih bersih yang dominan dengan ruang kosong (*whitespace*) luas agar foto armada bus menjadi fokus utama, dipadukan dengan elemen aksi (tombol/kartu sorotan) berwarna hitam espresso gelap yang memberikan kesan elegan dan terpercaya.

| Token / Peran | Warna Hex | Penggunaan Tailwind | Keterangan |
| :--- | :--- | :--- | :--- |
| **Background Utama** | `#FFFFFF` | `bg-white` | Latar belakang utama halaman |
| **Surface / Card Netral** | `#F7F7F7` | `bg-neutral-100` | Latar *pill navbar*, input *form*, dan kartu kategori tidak aktif |
| **Primary Dark / CTA** | `#1A0E0C` | `bg-[#1A0E0C]` | Tombol utama (*Cari Bus*, *Pesan Sekarang*), kartu *highlight*, dan kategori aktif |
| **Text Primary** | `#111111` | `text-neutral-900` | Judul besar (*Heading*), harga, dan label penting |
| **Text Muted** | `#8E8E93` | `text-neutral-500` | Subjudul, paragraf pendukung, dan teks yang sengaja diberi efek redup pada *section* About |
| **Border Halus** | `#E5E7EB` | `border-neutral-200` | Garis pemisah tipis pada *badge*, *input*, dan *card* |
| **Glass Badge** | `rgba(255,255,255,0.2)` | `bg-white/20 backdrop-blur-md` | *Tag* kategori yang mengambang di atas foto armada |

---

## 2. Tipografi
Gunakan font sans-serif geometris modern dari Google Fonts (`Plus Jakarta Sans` atau `Inter`) melalui `next/font/google` di Next.js.

* **Hero Heading (H1):** `text-4xl md:text-5xl lg:text-[54px] font-medium tracking-tight leading-[1.1] text-neutral-900`
* **Section Heading (H2):** `text-3xl md:text-4xl font-medium tracking-tight text-neutral-900`
* **Body Text:** `text-sm md:text-base text-neutral-500 leading-relaxed`
* **Badge / Pill Text:** `text-xs font-medium`

---

## 3. Struktur & Pemetaan Halaman Beranda (Home)

### A. Floating Pill Navbar (Header)
* **Kiri:** Logo **PO Bus Lentera Pariwisata** (ikon bus minimalis + teks tebal).
* **Tengah (Container Pill):** Latar `bg-neutral-100 rounded-full px-2 py-1.5` berisi menu:
  * *Beranda* (aktif dengan *pill* putih `bg-white shadow-sm`)
  * *Armada*
  * *Rute & Tarif*
  * *Syarat & Ketentuan*
* **Kanan:** Tombol teks *Cek Pesanan* (dengan ikon `User`/`Search`) dan tombol CTA gelap `bg-[#1A0E0C] text-white rounded-xl px-5 py-2.5` bertuliskan **Pesan Bus**.

### B. Hero Section (Grid 2 Kolom + Bar Pencarian Mengambang)
* **Kolom Kiri (Foto Utama Armada):**
  * Foto besar bus pariwisata unggulan dengan sudut membulat `rounded-[24px] overflow-hidden relative aspect-[4/3]`.
  * Di pojok kiri atas foto terdapat 3 *glass badge* mengambang: `Big Bus 50 Seat`, `Medium Bus`, `Hiace`.
* **Kolom Kanan (Headline & Dark Highlight Card):**
  * Headline tegas: *"Temukan armada terbaik untuk perjalanan nyaman bersama rombongan"*
  * Baris tag kategori horizontal (`rounded-full border px-3 py-1 text-xs`): `Eksklusif` (aktif border hitam), `Pariwisata`, `Study Tour`, `Ziarah`.
  * **Dark Highlight Card** (`bg-[#1A0E0C] text-white rounded-[20px] p-5 grid grid-cols-12 items-center`):
    * Kiri: Badge kecil `Jelajahi`, Judul *"Lihat Katalog Armada Kami"*, deskripsi singkat tentang kenyamanan & armada terawat PO Bus Lentera Pariwisata.
    * Kanan: Thumbnail foto interior/eksterior bus (`rounded-xl`).
* **Bar Pencarian & Kalkulator Harga (Full-Width Card di bawah Hero):**
  * Wadah putih `bg-white rounded-[20px] border border-neutral-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6`.
  * Judul kecil: **"Cari ketersediaan & tarif sewa"**
  * Grid 4 kolom input (`bg-neutral-100 rounded-xl px-4 py-3 text-sm`):
    1. **Kota Tujuan** (Dropdown dari tabel `destinations`)
    2. **Tanggal Berangkat** (Date Picker)
    3. **Tanggal Selesai** (Date Picker)
    4. **Kapasitas Kursi** (Dropdown: Semua, 15 Seat, 30 Seat, 45-50 Seat)
  * Baris bawah *bar*:
    * Kiri: Filter cepat berbentuk *chip* (`Big Bus`, `Medium Bus`, `All-In BBM+Kru`).
    * Kanan: Tombol aksi utama `bg-[#1A0E0C] text-white rounded-xl px-6 py-3` bertuliskan **Cari Armada**.

### C. Section "Tentang Kami" (Who We Are)
* Mengadopsi efek tipografi kontras (sebagian kalimat berwarna hitam pekat `#111111`, sebagian lagi abu-abu redup `#8E8E93`) dengan satu foto kecil berbentuk persegi miring (*rotated floating image* `rotate-12 rounded-2xl shadow-lg`) di sela kalimat sebagai aksen editorial.
* Kolom kiri: Badge `Siapa Kami` + foto sudut bersih armada.
* Tombol CTA gelap: **Tentang Lentera**.

### D. Baris Statistik Pencapaian (Trust Metrics)
* Grid 4 kolom sederhana tanpa border berlebih:
  * **300+** *(Perjalanan Sukses)*
  * **15+** *(Unit Armada Terawat)*
  * **25+** *(Kru Berpengalaman)*
  * **4.9** *(Rating Kepuasan)*

### E. Section "Kategori Armada Kami" (Our Top Categories)
* Judul di tengah: **Kategori Armada Kami**.
* Grid 4 kolom x 2 baris (`grid-cols-2 md:grid-cols-4 gap-4`).
* Setiap kartu memiliki ikon kecil di atas teks dan judul di bawah, sudut membulat `rounded-2xl p-6 text-center transition-all`.
* Kartu tidak aktif: `bg-neutral-100 text-neutral-900 hover:bg-neutral-200`.
* Kartu aktif/terpilih (seperti contoh hitam di referensi): `bg-[#1A0E0C] text-white shadow-md`.
* Contoh kategori: *Big Bus HDD (50 Seat)*, *Big Bus SHD (45 Seat)*, *Medium Bus (31 Seat)*, *Hiace Premio (14 Seat)*, *Paket Study Tour*, *City Tour Tangerang*, *Wisata Ziarah*, *Drop Off Bandara*.

### F. Section "Armada Populer" (Recent / Featured Fleet Grid)
* Header sejajar: Judul **Armada Siap Jalan** di kiri, dan *segmented toggle* (`Big Bus` | `Medium`) di kanan.
* Grid 3 kolom x 2 baris (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`).
* **Desain Kartu Armada:**
  * Rasio vertikal/persegi panjang `aspect-[4/5] rounded-[24px] overflow-hidden relative group`.
  * **Pojok kanan atas:** Badge kapsul putih `bg-white text-neutral-900 text-xs font-medium px-3 py-1 rounded-full` bertuliskan `Available` (atau `On Trip`).
  * **Overlay gradien bawah:** `bg-gradient-to-t from-black/80 via-black/20 to-transparent p-5 flex items-end justify-between text-white`.
    * Kiri bawah: Label kecil `PO Lentera` + Nama Unit (misal: *Jetbus 5 HDD - 01*).
    * Kanan bawah: Label kecil `Mulai Dari` + Harga (misal: *Rp3.2jt / hari*).

### G. Section "Lihat Lebih Dekat Interior Bus" (Interactive Interior Showcase)
* Adaptasi dari bagian *"See more clearly with the 360° camera"* di gambar referensi.
* Judul di tengah dengan efek dua warna: **"Lihat lebih dekat kenyamanan kabin kami"**.
* *Tab pill* di bawah judul: `Eksterior` | `Kursi Penumpang` | `Bagasi Luas` | `Toilet & Audio` | `Kokpit Kru`.
* Di bawahnya terdapat satu foto lebar (`rounded-[28px] overflow-hidden relative aspect-[16/9]`) dengan tombol lingkaran transparan (*glass button*) bertuliskan `Lihat Detail ↗` di sisi kanan.

---

## 4. Aturan Responsif Mobile
Mengacu pada referensi layar *mobile*:
* **Header:** Logo putih di kiri dan ikon *hamburger menu* di kanan (mengambang di atas foto *hero* mobile yang melengkung `rounded-[24px]`).
* **Urutan Elemen Hero:** Foto utama armada $\rightarrow$ Judul Besar $\rightarrow$ Baris Tag $\rightarrow$ Kartu Hitam *Dark Highlight* $\rightarrow$ Form Pencarian bertumpuk secara vertikal (`flex-col gap-3`).
* **Grid Kartu:** Berubah menjadi 1 kolom atau 2 kolom rapat (`grid-cols-2`) untuk kartu kategori agar tetap nyaman digulir dengan ibu jari.

---

## 5. Panduan Komponen & Ikon
* **Ikon:** Gunakan `lucide-react` dengan ketebalan garis tipis (`strokeWidth={1.5}`) agar selaras dengan kesan minimalis.
* **Animasi & Transisi:**
  * Hover pada kartu armada: `transition-transform duration-500 group-hover:scale-105` pada gambar `<img>`.
  * Fokus input: `focus:outline-none focus:ring-2 focus:ring-[#1A0E0C]/20`.
* **Sudut Membulat (*Border Radius*) Konsisten:**
  * Kontainer besar / Foto utama: `rounded-[24px]` atau `rounded-3xl`
  * Tombol & Input Form: `rounded-xl`
  * Badge, Tag & Navbar Pill: `rounded-full`