# Referensi Design

Katalog lokal untuk menjelajahi file HTML dari folder koleksi, melihat preview, dan mengunduh file aslinya.

## Menjalankan

Gunakan Node.js 20.19+ atau 22.12+ dan `unzip` (Info-ZIP). Simpan `50-Desain-Web.zip` di folder koleksi bersama file HTML dan folder `WebGL`. Tidak perlu mengekstrak ZIP. `npm run catalog` membaca `HTML/` dan gambar dari `Galeri.html`, lalu menyaring nama dan isi HTML yang sama. Untuk HTML tambahan di luar ZIP, simpan gambar JPEG di `public/thumbnails/root/<nama-file-tanpa-ekstensi>.jpg`.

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

## Batas preview

Kartu menampilkan tangkapan layar atau gambar resmi situs. Arahkan kursor ke kartu untuk berinteraksi tanpa klik. Pada layar sentuh, preview dimuat saat kartu terlihat. Gunakan ikon perbesar atau judul untuk membuka tampilan besar dan mengunduh HTML. Bila animasi situs tidak didukung perangkat, gunakan **Gambar** atau **Situs asli**.

Preview menjalankan skrip pihak ketiga dalam sandbox tanpa akses penyimpanan katalog. Aset WebGL menggunakan subdomain lokal `webgl-<nomor>.localhost` agar jalur aslinya tetap berfungsi. Sebagian desain memerlukan internet, backend situs, atau GPU. Jangan masukkan data pribadi. Unduhan hanya berisi HTML asli, bukan seluruh aset pendukung. Hak penggunaan konten mengikuti sumbernya.

Igloo dan Abeto membutuhkan WebGL 2. Active Theory membutuhkan akselerasi grafis perangkat keras dan koneksi ke `activetheory.net` untuk aset yang tidak disertakan dalam arsip. Jika gambar tetap diam, periksa pengaturan akselerasi grafis browser.

Lima situs tidak menyertakan HTML. Bruno Simon dan Messenger Abeto menampilkan gambar resmi dengan tautan untuk berinteraksi. Monolith, Land Book, dan Codrops tersedia sebagai tautan terpisah karena server tidak dapat diakses atau menolak penyematan.
