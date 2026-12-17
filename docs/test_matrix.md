# Test Matrix

| FR/NFR | Test | Lapisan | Status terakhir | Tanggal |
|---|---|---|---|---|
| FR-001 | `npm run catalog`, `npm test`, `npm run build:cloudflare` | Build | 135 referensi, 130 HTML unik, 13 tambahan dari Vol. 2 | 2026-12-17 |
| FR-002, NFR-003 | Orca 390 px: Vol. 2, pencarian `snohetta` | Frontend | 13 hasil tanpa overflow, Snøhetta dapat ditemukan | 2026-12-17 |
| FR-003, FR-004, FR-005 | Vol. 2: pemeriksaan sumber, sampul, sandbox dan SHA-256 file ZIP | Integrasi lokal | 16 sumber masing-masing sekali, 13 sampul, 26 rute, 13 unduhan identik | 2026-12-17 |
| FR-002 | Browser: pencarian, filter WebGL, hasil kosong | Frontend | Lulus | 2026-12-16 |
| FR-003 | Browser: panel preview koleksi, termasuk 50 desain ZIP | Integrasi frontend | Gambar tersedia, sebagian skrip WebGL tidak menampilkan konten | 2026-12-16 |
| FR-003 | Chromium: dialog Igloo, Abeto, Active Theory | Browser | Render interaktif dengan GPU Intel; batasan driver di ERR-002 | 2026-12-17 |
| FR-003, NFR-002 | `npm test` — origin aset dan kredensial | Middleware lokal dengan respons upstream simulasi | Lulus | 2026-12-17 |
| FR-004 | SHA-256 HTML sumber dan hasil endpoint unduh | Integrasi lokal | Lulus untuk 117 HTML, tidak ada hash ganda | 2026-12-16 |
| NFR-001 | Browser: viewport desktop dan mobile | Frontend | Lulus: mobile tanpa overflow horizontal | 2026-12-16 |
