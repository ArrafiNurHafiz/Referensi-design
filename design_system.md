# Design System - Referensi Design

## Prinsip
- Editorial archive: konten referensi menjadi fokus utama.
- Utilitarian premium: struktur jelas, aksen hijau lumut tunggal, tanpa dekorasi yang tidak membantu.
- Preview selalu terasa dekat dan siap dipakai.

## Token
- Background: `#10110f`, surface: `#181a17`, raised: `#22251f`.
- Text: `#f1f2eb`, muted: `#9da398`, line: `rgba(241,242,235,.14)`, accent: `#b8f36a`.
- Font: system sans untuk UI, monospace untuk metadata.
- Radius: 18px untuk panel, 12px untuk control, pill hanya untuk status.
- Spacing: 8px base, container maksimal 1400px.

## Komponen
- Button: solid accent untuk aksi utama, outline untuk aksi sekunder, hover/active/focus visible.
- Filter: segmented control dengan satu state aktif.
- Reference card: gambar desktop asli atau sampul resmi 8:5, nama, kategori, status, dan tombol perbesar. Preview interaktif muncul saat kursor masuk atau kartu terlihat di layar sentuh. Tautan tanpa preview tampil terpisah.
- Preview panel: metadata, action row, iframe sandbox, empty/error state.
- Search field: label visual, placeholder, keyboard focus ring.

## Aksesibilitas
- Semua button dan input memiliki label yang terlihat atau accessible name.
- Kontras teks utama dan aksen ditargetkan WCAG AA.
- `prefers-reduced-motion` menonaktifkan animasi entrance.

## Copywriting
Gunakan Bahasa Indonesia singkat dan deskriptif. Hindari jargon yang tidak membantu. Gunakan `Preview`, `Unduh HTML`, dan `Situs asli` sebagai aksi yang konsisten.
