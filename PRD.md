# PRD - Referensi Design
Versi: 0.2 | Tanggal: 2026-12-16 | Status: Draft dengan asumsi implementasi

## 1. Ringkasan & Tujuan
Menyediakan katalog lokal untuk menjelajah referensi desain web yang sudah dikumpulkan, melihat HTML langsung, dan mengunduh file HTML sumber.

## 2. Pengguna & Persona
Desainer dan developer yang membutuhkan referensi cepat untuk layout, motion, WebGL, dan halaman pemasaran.

## 3. Scope
### 3.1 In-Scope
- FR-001: menampilkan seluruh entri dari folder sumber, termasuk status preview lokal.
- FR-002: pencarian berdasarkan nama dan filter kategori.
- FR-003: tampilkan desain sejak kartu terlihat, interaksi aktif tanpa tombol aktivasi, dan panel detail terisolasi.
- FR-004: mengunduh HTML asli tanpa modifikasi.
- FR-005: membuka URL sumber di tab baru bila tersedia.
### 3.2 Nice-to-have
- Persistensi favorit.
- Tag manual dan catatan pribadi.
### 3.3 Out-of-Scope
- CMS, login, sinkronisasi cloud, edit HTML, dan penyimpanan database.

## 4. Kebutuhan Non-Fungsional
- NFR-001: aplikasi dapat dijalankan lokal dengan Node.js dan sumber file yang dikonfigurasi.
- NFR-002: preview berjalan dalam iframe sandbox agar tidak mengubah katalog.
- NFR-003: keyboard focus, kontras, dan layout responsif.
- NFR-004: animasi menghormati `prefers-reduced-motion`.

## 5. Alur Pengguna
1. Pengguna membuka katalog.
2. Pengguna mencari atau memilih kategori.
3. Pengguna memilih kartu referensi.
4. Panel detail menampilkan metadata dan preview HTML.
5. Pengguna dapat mengunduh HTML atau membuka situs sumber.

## 6. Data & Integrasi
Manifest dibuat saat `npm run catalog` dari `/home/arrafi/referensi design` atau `REFERENCE_SOURCE`. Preview dan unduh dilayani Vite middleware dari file lokal.

## 7. Kriteria Sukses
- Koleksi awal dan 50 HTML dari `50-Desain-Web.zip` tergabung tanpa nama atau isi HTML ganda. `Galeri.html` bukan entri desain.
- Entri dengan file dapat dipreview atau menampilkan error yang jelas.
- Unduhan menghasilkan file dengan nama HTML sumber.
- Build produksi berhasil.

## 8. Riwayat Perubahan
- 2026-12-16: versi awal.
- 2026-12-16: v0.2, penambahan ZIP, deduplikasi, dan preview langsung.
