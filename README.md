# Referensi Design

Katalog lokal untuk menjelajahi file HTML dari folder koleksi, melihat preview, dan mengunduh file aslinya.

## Menjalankan

Gunakan Node.js 20.19+ atau 22.12+ dan `unzip` (Info-ZIP). Simpan `50-Desain-Web.zip` dan `Koleksi-Web-Vol-2-Revisi.zip` di folder koleksi bersama file HTML dan folder `WebGL`. Tidak perlu mengekstrak ZIP. `npm run catalog` membaca `Galeri.html` dan daftar sumber `Koleksi-Web-Vol-2/BACA-DULU.txt`. Entri lama dipertahankan bila nama, alamat sumber, atau isi HTML sama. Untuk HTML tambahan, simpan gambar JPEG 8:5 di `public/thumbnails/root/` atau `public/thumbnails/vol2/` dengan nama berkas HTML dan ekstensi `.jpg`.

```sh
npm install
npm run catalog
npm run dev
```

Buka alamat lokal yang ditampilkan Vite. Sumber default adalah `/home/arrafi/referensi design`. Untuk lokasi lain, atur `REFERENCE_SOURCE` saat membuat katalog dan menjalankan server:

```sh
REFERENCE_SOURCE="/path/ke/referensi" npm run catalog
REFERENCE_SOURCE="/path/ke/referensi" npm run dev
```

Setelah menambah atau menghapus file HTML, jalankan `npm run catalog` kembali dan mulai ulang server. `npm run build` membangun antarmuka; `npm run preview` menyajikan build bersama middleware file lokal. Build statis saja tidak menyertakan file HTML dan aset koleksi, sehingga perlu server Vite dan folder sumber tersedia. Jangan mengekspos server lokal ke internet.

## Hosting di Cloudflare Workers Free

Dari komputer yang menyimpan koleksi, jalankan `npm ci`, `npm run build:cloudflare`, `npx wrangler@4.175.0 login`, lalu `npx wrangler@4.175.0 deploy`. Untuk pemeriksaan lokal gunakan `npx wrangler@4.175.0 dev --local` setelah build. Jangan menjalankan `npm run build` biasa di antara build Cloudflare dan deploy karena Vite mengosongkan `dist/`.

Gunakan akun Workers Free dan subdomain `workers.dev`. Tidak memerlukan langganan R2. Permintaan dinamis, termasuk preview, unduhan, dan aset WebGL yang dirutekan Worker, berbagi batas gratis 100.000/hari per akun; setelah batas habis layanan dinamis dapat ditolak sampai kuota direset. Galeri dan thumbnail disajikan sebagai aset statis.

Hanya publikasikan koleksi yang diizinkan untuk didistribusikan. Periksa sumber setiap kali arsip berubah. Build publik menghapus kredensial AWS yang diketahui dari salinan HTML dan mengabaikan URL aset bertanda tangan atau berkunci API. File lokal tidak diubah. Jangan memublikasikan `dist/` secara terpisah dari Worker yang menerapkan sandbox dan aturan unduhan.

## Batas preview

Kartu menampilkan tangkapan layar atau gambar resmi situs. Arahkan kursor ke kartu untuk berinteraksi tanpa klik. Pada layar sentuh, preview dimuat saat kartu terlihat. Gunakan ikon perbesar atau judul untuk membuka tampilan besar dan mengunduh HTML. Bila animasi situs tidak didukung perangkat, gunakan **Gambar** atau **Situs asli**.

Preview menjalankan skrip pihak ketiga dalam sandbox tanpa akses penyimpanan katalog. Aset WebGL menggunakan subdomain lokal `webgl-<nomor>.localhost` agar jalur aslinya tetap berfungsi. Sebagian desain memerlukan internet, backend situs, atau GPU. Jangan masukkan data pribadi. Unduhan hanya berisi HTML asli, bukan seluruh aset pendukung. Hak penggunaan konten mengikuti sumbernya.

Igloo dan Abeto membutuhkan WebGL 2. Active Theory membutuhkan akselerasi grafis perangkat keras dan koneksi ke `activetheory.net` untuk aset yang tidak disertakan dalam arsip. Jika gambar tetap diam, periksa pengaturan akselerasi grafis browser.

Filter **Vol. 2** berisi desain baru dari arsip revisi. Adegan 3D editor Spline memerlukan WebGPU. Beberapa animasi awal membutuhkan beberapa detik.

Lima situs tidak menyertakan HTML. Bruno Simon dan Messenger Abeto menampilkan gambar resmi dengan tautan untuk berinteraksi. Monolith, Land Book, dan Codrops tersedia sebagai tautan terpisah karena server tidak dapat diakses atau menolak penyematan.
