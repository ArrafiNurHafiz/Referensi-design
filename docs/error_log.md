# Error Log

## ERR-001 | 2026-12-16 | E7 | Preview HTML pihak ketiga | FR-003
- Gejala: preview interaktif Authkit gagal dimuat pada browser pengujian; preview 60fps tampil hitam.
- Akar masalah: sandbox menolak penyimpanan browser dan modul WebGL memerlukan jalur aset asli.
- Perbaikan: penyimpanan sementara per frame dan alamat `.localhost` terpisah per situs. Authkit dan 60fps menampilkan konten di panel browser.
- Status: teratasi untuk dua kasus ini.

## ERR-002 | 2026-12-16 | E7 | Kesiapan WebGL | FR-003
- Gejala: Igloo dan Abeto masih tanpa kanvas setelah pemuatan dokumen. Active Theory mengarah ke halaman di luar arsip.
- Akar masalah: kanvas Igloo dan Abeto berada dalam Shadow DOM tertutup. Active Theory menolak SwiftShader dan membutuhkan aset yang tidak ada di arsip serta tidak dapat dimuat melalui pengalihan lintas origin.
- Perbaikan 2026-12-17: deteksi render lewat first contentful paint. Layani aset statis Active Theory yang hilang dari host resmi tanpa meneruskan kredensial.
- Batasan: render Active Theory berhasil di Chromium dengan Intel Vulkan. Dalam uji Chromium headless dengan ANGLE OpenGL, proses GPU kehilangan konteks. Gunakan browser dengan WebGL yang didukung dan akselerasi perangkat keras.
