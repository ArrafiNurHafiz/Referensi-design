# Arsitektur

Aplikasi memakai React untuk katalog dan Vite middleware untuk membaca file HTML asli dari folder sumber. Manifest dihasilkan oleh `scripts/generate-catalog.mjs` agar daftar kartu tidak ditulis manual.

Preview memakai iframe sandbox. Middleware hanya melayani file yang berada di dalam source root yang dikonfigurasi sehingga path traversal ditolak. Endpoint unduh membaca byte asli file dan mengirimnya sebagai attachment.

Katalog v0.2 membaca `50-Desain-Web.zip` melalui `unzip` dan menggabungkan desain unik dengan koleksi lokal. Halaman WebGL menggunakan subdomain `.localhost` masing-masing agar jalur modul dan aset tetap sesuai sumber. Penyimpanan frame bersifat sementara. Beberapa halaman membutuhkan CDN, GPU, atau backend asli. Jangan memasukkan data pribadi dalam preview.
