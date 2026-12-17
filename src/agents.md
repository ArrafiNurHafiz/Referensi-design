# agents.md - src

## Peran Folder
Katalog React, state pencarian/filter, kartu referensi, dan panel preview.

## Scope
Boleh mengubah UI katalog dan interaksi yang terkait FR-001 sampai FR-005.
Dilarang memindahkan atau memodifikasi file sumber referensi.

## Dokumen Rujukan
Lihat `PRD.md`, `design_system.md`, dan `docs/arsitektur/arsitektur.json`.

## Aturan Lokal
- Ikuti token dan pola yang ada di `styles.css`.
- Preview harus tetap sandboxed.
- Aksi unduh memakai endpoint middleware, bukan membaca file dengan path mentah dari input pengguna.
- Animasi GSAP harus cleanup dan menghormati `prefers-reduced-motion`.

## Validasi Lokal
`npm run check`

## Sinkronisasi
2026-12-16, PRD v0.2, arsitektur v0.2.0.
