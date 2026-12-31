# Rencana Desain Lanjutan — Fiksia (FigCraft)

Arah visual: **Tinta & Kertas** — kertas hangat, tinta pekat, satu aksen plum,
judul Playfair Display, UI Lato, garis rambut 1 px, ruang lega.

Berkas: `design/fiksia-ui.figcraft`
Halaman yang sudah ada: `01 · Desktop` (8 frame), `02 · Mobile` (4 frame), `03 · Sistem Desain`.

## Token

| Peran | Nilai |
|---|---|
| Kertas (latar) | `#F4EFE6` |
| Kartu | `#FFFCF6` |
| Halaman baca / editor | `#FFFDF8` |
| Tinta | `#17130F` |
| Tinta redup | `#6B6157` |
| Garis | `#E0D7C8` |
| Plum | `#5B2E7E` |
| Plum muda | `#EFE6F2` |
| Oker | `#B0782F` |
| Sukses | `#2F6B4F` |
| Peringatan | `#8A6100` |
| Sidebar gelap (Studio/Moderasi) | `#1B1520` |

Tipografi: Playfair Display Bold untuk judul; Lato Regular/Bold untuk UI;
label 9–10 px kapital dengan letter-spacing 12–16 %.

## Struktur berkas (2 kategori per perangkat)

| Halaman | Perangkat | Kategori | Isi |
|---|---|---|---|
| `01 · Desktop — Website` | Desktop | Website | 11 layar (browser menyediakan chrome) |
| `04 · Desktop — Native App` | Desktop | Native app | 2 layar (title bar macOS, toolbar, status bar) |
| `03 · Mobile — Website` | Ponsel | Website | 3 layar (tab + address bar + toolbar peramban) |
| `02 · Mobile — Native App` | Ponsel | Native app | 6 layar (status bar + bottom tab bar) |
| `05 · Sistem Desain` | — | — | 1 papan |

Matriks: setiap perangkat punya **Website** dan **Native App**. Tablet mengikuti
breakpoint yang sama (≥840 px memakai navigation rail) dan belum dibuat terpisah.

## Status

- [x] T1 — Beranda, Jelajahi, Detail Novel (desktop)
- [x] T2 — Studio Dashboard, Studio Editor, Moderasi (desktop)
- [x] T3 — Pustaka, Masuk & Daftar (desktop)
- [x] T4 — Mobile: Beranda, Jelajahi, Reader, Detail
- [x] T5 — Sistem Desain
- [x] T6 — Reader desktop (mode fokus) + Pengaturan desktop
- [x] T7 — Studio mobile + Pengaturan mobile
- [x] T8 — Papan empty/loading/error state
- [x] T9 — QA visual menyeluruh + simpan berkas
- [x] T10 — Mobile Website: Beranda, Jelajahi, Reader
- [x] T11 — Desktop Native App: Beranda, Reader
- [x] T12 — Review T11 + simpan ulang
- [x] T13 — Paritas penuh: Detail/Pustaka mobile web; Studio/Akun/Masuk mobile web;
      Pustaka/Akun/Masuk mobile app; Jelajahi/Detail/Pustaka/Studio/Pengaturan/Masuk desktop app
- [x] T14 — Peta Layar (matriks 36 layar) + QA + simpan

## Isi final

6 halaman: 36 frame layar + 2 papan (Sistem Desain, Peta Layar).
QA terakhir: font ⌘K diperbaiki (Segoe UI Symbol), inisial avatar diseragamkan
ke "SM", label tab bar mobile diratakan, chevron select diperkecil, urutan
halaman dirapikan (01→06).

## Referensi kompetitor (riset 25 Nov 2026)

- **Victie (victie.com)**: rail kiri Home / Videos / Tavern / Library / Profile;
  top nav Browse / Genres / FAQ / Benefit; blok "Readers Pulse — Top Selling &
  Most Read"; chip genre; grid "Promoted Books" + VIEW ALL; modal onboarding
  "Genre Settings" (pilih maksimal 3 genre).
- **Wattpad**: nav Browse / Community + search di tengah; CTA "Download app";
  hero besar untuk tamu ("Come for the story…"); rail "Trending now"; Library
  dengan tab + entri "Add / Create".
- **GoodNovel**: penekanan coin/paywall dan author dashboard. Tidak dipakai
  karena Ink masih P2 (non-goal MVP).

Yang diadopsi: rail ikon + label, chip genre, rail "paling banyak dibaca",
tab Pustaka + kartu "Tambah karya", CTA unduh aplikasi di web, dan onboarding
genre (kandidat berikutnya).

## Cakupan layar (target paritas)

Layar inti per kategori: Beranda, Jelajahi, Detail, Reader, Pustaka, Studio,
Akun/Pengaturan, Masuk.

| Layar | Desktop Web | Desktop App | Mobile Web | Mobile App |
|---|---|---|---|---|
| Beranda | ✅ | ✅ | ✅ | ✅ |
| Jelajahi | ✅ | ✅ | ✅ | ✅ |
| Detail | ✅ | ✅ | ✅ | ✅ |
| Reader | ✅ | ✅ | ✅ | ✅ |
| Pustaka | ✅ | ✅ | ✅ | ✅ |
| Studio | ✅ | ✅ | ✅ | ✅ |
| Akun/Pengaturan | ✅ | ✅ | ✅ | ✅ |
| Masuk | ✅ | ✅ | ✅ | ✅ |

Layar tambahan khusus desktop web: Studio Editor, Moderasi, State (7 keadaan).

## Kekurangan yang diketahui

- Kategori baru belum paritas penuh; sedang dilengkapi (Detail + Pustaka mobile
  web lebih dulu, lalu Pustaka/Akun/Masuk mobile app, lalu layar desktop app).
- Tablet belum dibuat; pola mengikuti breakpoint 840 px.
- Angka/judul di mockup adalah data contoh, bukan statistik platform.

## Isi berkas final

`01 · Desktop` (11 frame): Beranda, Jelajahi, Detail Novel, Studio Dashboard,
Studio Editor Bab, Moderasi, Pustaka, Masuk & Daftar, Reader, Pengaturan,
State — Kosong/Memuat/Gagal.
`02 · Mobile` (6 frame): Beranda, Jelajahi, Reader, Detail, Studio, Pengaturan.
`03 · Sistem Desain` (1 papan): warna, tipografi, komponen, prinsip.

QA yang sudah dikerjakan: perataan kolom baca Reader, daftar bab di rail,
chevron select Pengaturan, dan perbaikan bottom nav Beranda mobile (sebelumnya
16 px terlalu tinggi sehingga indikator menimpa label).

## Catatan review

- Reader desktop: kolom baca digeser ke x=200 agar seimbang terhadap area 0–1080 (rail 360 px di kanan);
  rail diisi daftar bab supaya tidak kosong. Chevron select di Pengaturan diperkecil.
- Kekurangan yang masih mungkin: rail reader punya ruang kosong 830–930 (disengaja, catatan fokus).
