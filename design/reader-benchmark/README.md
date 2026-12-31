# Fiksia Reader — Benchmark & Prototipe

Prototipe reader web novel yang menggabungkan kekuatan **Penana** dan **Victie**, lalu diterjemahkan ke design system Fiksia. Semua temuan di bawah mengacu pada dua audit terukur:

- `penana-reader-audit.md` — rail sticky, TOC, metadata, auto-load, tetapi chrome ramai dan aksesibilitas lemah.
- `victie-reader-audit.md` — empat tema kertas, tipografi serif, progress naratif, tetapi progress 0%, bar menutupi teks, dan interstitial 14 detik.

**Status:** prototipe interaktif sudah diverifikasi di Chromium; `ReaderShow.proposed.tsx` adalah draf React/Inertia yang lolos type-check tetapi **belum di-wire** ke routing.

---

## 1. File

| File | Isi |
|---|---|
| `index.html` | Prototipe mandiri. CSS + JS inline, tanpa dependency/CDN/network. Data 3 bab original. |
| `README.md` | Dokumen ini: matriks, rasional, verifikasi, catatan integrasi. |
| `ReaderShow.proposed.tsx` | Draf komponen React/Inertia. Bukan file aktif. |

Screenshot verifikasi ada di `C:\Users\KimY\AppData\Local\Temp\opencode\audit\`:

- `prototype-desktop.png` — 1440×900, tema Terang, 20 px.
- `prototype-mobile.png` — 390×844, bar bawah terlihat.
- `prototype-settings.png` — panel Atur desktop dengan 4 swatch dan slider angka.
- `prototype-mobile-settings.png` — bottom sheet Atur.
- `prototype-mobile-sheet.png` — bottom sheet Daftar Bab.
- `prototype-immersive.png` — mode imersif dengan kontrol minimal.
- `prototype-theme-navy.png` — tema Malam/Navy.
- `prototype-chapter-end.png` — kartu bab berikutnya, tombol kembali, progress 100%.
- `prototype-mobile-end.png` — versi mobile dari akhir bab.

---

## 2. Cara membuka

### Paling cepat

Buka `index.html` langsung di browser. Prototipe tidak membutuhkan build.

### Untuk pengujian localStorage / Playwright

Beberapa browser membatasi `localStorage` pada `file://`, dan Playwright memblokir protokol `file:` secara default. Jalankan server statis dari folder ini:

```powershell
cd C:\laragon\www\Fiksia\design\reader-benchmark
python -m http.server 8765 --bind 127.0.0.1
```

Lalu buka:

```
http://127.0.0.1:8765/
```

Tidak ada `npm install`, tidak ada CDN, tidak ada request jaringan selain dokumen HTML itu sendiri. Font memakai stack sistem; `Instrument Sans` dipakai bila terpasang, jika tidak jatuh ke `ui-sans-serif`/Segoe UI.

---

## 3. Yang berubah di revisi ini

Revisi kedua mengikuti temuan audit dan instruksi tambahan:

1. **Empat tema kertas nyata**, bukan dark mode generik:
   - Terang `#FFF9F2` / `#1C0F0E`
   - Sepia `#F4E8D0` / `#2B2117`
   - Gelap `#121212` / `#E8E2DA`
   - Malam/Navy `#141D2A` / `#E8EEF8`
   - Kontras teks isi: **17,87 / 12,98 / 14,56 / 14,54 : 1** (semua ≥ 12:1).
2. **Preferensi diterapkan sebelum paint** lewat inline script kecil di `<head>` yang membaca `localStorage`, memvalidasi, lalu menulis `data-theme` dan `--reading-size` ke `<html>`. Tidak ada flash tema terang saat memuat tema gelap.
3. **Tipografi proporsional**:
   - Ukuran 16–28 px, default 20 px, dengan label angka (`20 px`).
   - `line-height` unitless 1,6 / 1,72 / 1,9 → ikut naik saat font naik.
   - Judul bab `1.35em` dari body (bukan px tetap).
4. **Lebar baris dikunci ke karakter**: 58ch / 66ch / 74ch. Saat font 28 px dan lebar "Lebar" dipilih, baris tetap dibatasi `ch`, bukan melebar bebas.
5. **Swatch tema aksesibel**: `role="radiogroup"`, tiap swatch `role="radio"` + `aria-checked`, navigasi panah/Home/End, target ≥44×44.
6. **Bottom bar tidak menutupi teks**: artikel punya padding bawah setinggi bar + safe-area; bar auto-hide saat scroll turun, muncul saat scroll naik, dan tetap bisa difokus keyboard (`:focus-within`).
7. **Progress nyata**: dihitung dari posisi scroll artikel, di-throttle `requestAnimationFrame`, ditampilkan sebagai `42% · sisa 1 mnt`, disimpan per chapter, dan dipulihkan dengan toast "Melanjutkan dari 42%".
8. **Tambahan Penana**: metadata views + tanggal + estimasi baca, tombol "Kembali ke atas", kartu "Bab berikutnya: <judul>" yang menonjol.
9. **Anti-pattern dihindari**: tanpa interstitial, tanpa iklan inline, tanpa cookie/notification popup, tanpa progress palsu, tanpa kontrol `<div>` non-fokus.
10. **Mobile**: bottom bar Prev / Daftar Bab / Atur / Next + persentase; Daftar Bab & Atur sebagai bottom sheet dengan tombol tutup 44 px; tipografi minimal 16 px/1,6.
11. **Judul dokumen** persis `"<Judul Bab> — <Judul Novel> | Fiksia Reader"` dan berubah saat pindah bab; `lang="id"`.
12. **Anchor preservation**: saat ukuran/font/lebar berubah, paragraf yang sedang terlihat dipertahankan posisinya, bukan sekadar mempertahankan angka scroll. Ini mencegah pembaca "kehilangan tempat" saat mengganti tipografi.

---

## 4. Matriks fitur

Legend: ✅ ada dan baik · ⚠️ ada tetapi terbatas/bermasalah · ❌ tidak ada · — tidak relevan.

| Fitur | Penana | Victie | Fiksia saat ini | Prototipe gabungan |
|---|---|---|---|---|
| Rail/toolbar baca vertikal selalu terlihat | ✅ (9 item, `<div>` tidak fokus) | ❌ | ❌ | ✅ 6 tombol `<button>`, tooltip, 44 px |
| Sidebar kanan berisi kartu novel + TOC | ✅ (TOC tidak lengkap 9/31) | ❌ (hanya menu Report) | ❌ (dropdown di header) | ✅ sticky, scrollable, bab aktif |
| TOC mobile | ❌ drawer menimpa teks | ✅ di versi mobile terpisah | ✅ dropdown header | ✅ bottom sheet + tombol tutup 44 px |
| Mode imersif / fokus | ⚠️ Expand hanya menyembunyikan sidebar | ❌ header situs tetap | ❌ | ✅ menyembunyikan header/rail/sidebar, tombol Keluar, Esc, kontrol minimal |
| 4 tema kertas | ❌ hanya font size | ✅ 4 warna kertas | ❌ tema terang saja | ✅ 4 kertas persis, kontras ≥12:1 |
| Pilihan font Sans/Serif | ❌ | ✅ | ❌ | ✅ |
| Ukuran font dengan angka | ⚠️ 6–31 px tanpa label, bisa 6 px | ⚠️ 3 langkah, tanpa angka | ⚠️ 3 langkah | ✅ slider 16–28 px, label "20 px", tombol −/+ |
| Line-height proporsional | ⚠️ 1,7 tetap | ✅ proporsional | ✅ 3 pilihan | ✅ 1,6/1,72/1,9, ikut ukuran |
| Lebar baris (`ch`) | ❌ melebar sampai 90+ karakter | ❌ 656 px tetap | ⚠️ 2 pilihan px | ✅ 58/66/74ch |
| Perataan kiri / kiri-kanan | ❌ kiri saja | ❌ start saja | ❌ | ✅ |
| Progress bar atas | ❌ | ❌ bar bawah | ❌ | ✅ 3 px + role progressbar |
| Persentase + sisa waktu | ❌ | ❌ selalu 0% | ❌ | ✅ `42% · sisa 1 mnt` (200 wpm) |
| Simpan/pulihkan posisi scroll per bab | ❌ | ❌ | ⚠️ progress server per bab, bukan posisi | ✅ localStorage per chapter + toast |
| Metadata tanggal/views/estimasi baca | ✅ tanggal + views + read time | ⚠️ tanggal, tanpa views | ⚠️ tanggal saja | ✅ tanggal + views + kata + estimasi |
| Kartu prev/next besar dengan judul | ✅ Next Issue bar | ✅ pill chapter | ⚠️ tombol teks | ✅ kartu, "Bab berikutnya" lebih menonjol |
| Tombol "Kembali ke atas" | ✅ 24 px | ❌ | ❌ | ✅ 44 px |
| Keyboard shortcut | ❌ | ❌ | ❌ | ✅ ← → J K F T S Esc |
| Bookmark | ✅ | ✅ | ✅ server | ✅ (server di aplikasi; localStorage di prototipe) |
| Share | ✅ | ❌ (hanya Report) | ❌ | ✅ Web Share + fallback clipboard |
| Komentar / like per bab | ✅ | ✅ komentar | ❌ | ❌ (fase 2; butuh backend) |
| Auto-load bab berikutnya inline | ✅ | ❌ | ❌ | ❌ (TODO fase 2; lihat §9) |
| Iklan / interstitial | ❌ prompt notifikasi + cookie | ❌ interstitial 14 dtk + ad inline | ✅ tidak ada | ✅ tidak ada |
| Bar menutupi teks | ❌ cookie banner | ❌ bar permanen | — | ✅ padding + auto-hide + focus reveal |
| Kontrol bisa keyboard/screen reader | ❌ 0/9 rail | ❌ swatch `<div>` | ⚠️ sebagian | ✅ semua tombol/link, aria, focus-visible |
| Skip link | ❌ | ❌ | ❌ | ✅ "Lewati ke isi bacaan" |
| Kontras teks isi | ✅ 16,24:1 | ✅ ±17:1 | ⚠️ token belum diuji semua | ✅ 12,98–17,87:1 |
| Tema diterapkan sebelum paint | — | ❌ flash krem | — | ✅ inline head script |
| Tipografi mobile minimal | ⚠️ 18 px/1,45 | ❌ 14 px/1,43 | ⚠️ 16 px/1,5 | ✅ 20 px/1,72, floor 16/1,6 |
| Target sentuh ≥44 px | ❌ 24×29 | ❌ 34×34 | ⚠️ min-h-11 sebagian | ✅ semua kontrol utama |
| Judul dokumen spesifik | ⚠️ judul cerita | ❌ generik | ✅ novel + bab | ✅ `<Bab> — <Novel> \| Fiksia Reader` |
| `lang` sesuai konten | ❌ `en` | ❌ `en` untuk konten Indonesia | ✅ `id` | ✅ `id` |

---

## 5. Rasional desain

### Yang diambil dari Penana

- **Rail kiri sticky** — navigasi dan aksi baca selalu dalam jangkauan tanpa scroll ke atas. Di prototipe, rail diubah dari `<div>` menjadi `<button>`/`<Link>` dengan tooltip, `aria-label`, dan target 44 px. Ini menutup temuan aksesibilitas terbesar Penana.
- **Sidebar kanan** — kartu novel + daftar bab memberi orientasi. Penana hanya menampilkan 9 dari 31 bab; prototipe menampilkan seluruh `chapterList` dalam wadah sticky yang bisa di-scroll, dengan bab aktif ditandai `aria-current="page"`.
- **Metadata ringkas** — nomor bab, judul, penulis, tanggal, views, estimasi baca. Prototipe menambahkan jumlah kata.
- **Kartu bab berikutnya + "Kembali ke atas"** — Penana memakai Next Issue dan tombol `^` kecil; prototipe memperbesar target sentuh dan menjadikan kartu next chapter elemen yang menonjol.
- **Ide auto-load inline** — sangat kuat untuk web serial, tetapi ditunda ke fase 2 karena mengubah kontrak progress, TOC scroll-spy, dan URL. Lihat §9.

### Yang diambil dari Victie

- **Empat kertas, bukan invert** — Terang, Sepia, Gelap, Navy. Warna kertas/teks mengikuti angka audit Victie. Kontras teks isi dijaga ≥12:1 (lebih ketat dari WCAG AAA 7:1 untuk teks normal).
- **Tipografi serif/sans + line-height proporsional** — Victie sudah benar sejak awal pada serif 20 px/1,9. Prototipe menambahkan kontrol numerik 16–28 px dan `ch` measure agar hierarki serta panjang baris tetap terjaga.
- **Bar progres naratif** — Victie menampilkan "PROGRESS / 0% Read", tetapi nilainya selalu 0%. Prototipe mempertahankan format naratif dan memperbaiki perhitungannya dari scroll artikel; label menjadi `42% · sisa 1 mnt`.
- **Panel Settings ringkas, perubahan langsung terlihat, persisten** — dipertahankan, tetapi diperluas menjadi 6 kontrol + reset.
- **Komentar inline di akhir bab** — belum diimplementasikan; membutuhkan model, route, policy, dan prop baru. Catatan integrasi ada di §8.

### Yang ditolak dari keduanya

- Interstitial 14 detik, iklan inline, cookie banner, prompt notifikasi, popup.
- Bar bawah yang permanen menutupi teks.
- Kontrol `<div>` tanpa `role`, `tabindex`, atau `aria-label`.
- Rail yang ramai dengan aksi monetisasi (Sponsor/Request update) bercampur navigasi.
- Progress dekoratif.
- Lebar kolom yang melebar tanpa batas saat mode Expand.

### Adaptasi ke design system Fiksia

- Token Fiksia (`primary`, `surface`, `on-surface`, `outline-variant`, dan font Instrument Sans) tetap menjadi bahasa UI. Empat tema kertas hanya menimpa nilai permukaan/teks; aksen ungu Fiksia dipertahankan, dengan aksen lavender pada tema Gelap dan aksen biru-lavender pada Navy.
- Tema Terang memakai kertas hangat `#FFF9F2` (bukan `#FFFAFC`) sesuai instruksi, sehingga terasa seperti kertas, bukan dashboard.
- Busana visual: border 1 px, shadow lembut, radius 11–22 px, transisi 150–200 ms, tanpa gradient berlebihan. Drop cap hanya pada paragraf pertama sebagai detail editorial.

---

## 6. Token warna dan tipografi

### Kertas

| Tema | Kertas | Teks | Kontras teks | Kontras muted | Aksen |
|---|---|---|---|---|---|
| Terang | `#FFF9F2` | `#1C0F0E` | **17,87:1** | 7,98:1 | `#7C3AED` |
| Sepia | `#F4E8D0` | `#2B2117` | **12,98:1** | 5,71:1 | `#7C3AED` |
| Gelap | `#121212` | `#E8E2DA` | **14,56:1** | 8,82:1 | `#D0BCFF` |
| Malam/Navy | `#141D2A` | `#E8EEF8` | **14,54:1** | 8,41:1 | `#B9CCFF` |

### Skala baca

| Kontrol | Nilai |
|---|---|
| Ukuran | 16, 17, …, 28 px (default 20) |
| Line-height | 1,6 (Rapat) / 1,72 (Sedang) / 1,9 (Luang) |
| Judul bab | `1.35em` dari ukuran body; contoh 20 px → 27 px, 28 px → 37,8 px |
| Measure | 58ch / 66ch / 74ch |
| Mobile floor | 16 px, line-height minimal 1,6 |
| Paragraf | `margin-bottom: 1.32em`, tanpa paragraf kosong |
| Drop cap | `3.3em`, hanya paragraf pertama |

Catatan: `ch` dihitung dari font baca yang sedang aktif. Karena itu lebar 66ch bisa sedikit berbeda antara Sans dan Serif, tetapi jumlah karakter per baris tetap terkendali.

---

## 7. Perilaku yang diverifikasi

Uji otomatis memakai Chromium headless, dua viewport:

- **Desktop 1440×900**, DPR 1.
- **Mobile 390×844**, DPR 2, `isMobile`/`hasTouch`.

### Yang diuji

1. **Tema**: klik keempat swatch; nilai kertas/teks persis; `aria-checked`; navigasi panah/Home/End pada radiogroup; kontras teks ≥12:1 dan muted ≥4,5:1.
2. **Pre-paint**: localStorage diisi tema Navy + 22 px, reload, `data-theme` dan `--reading-size` sudah benar pada `DOMContentLoaded`.
3. **Tipografi**: slider 26/28/16/20 px; computed body, line-height (44,72 / 27,52 px), h1 (`1.35em`); label output; tombol −/+ disable di batas.
4. **Lebar**: 58ch / 66ch / 74ch; computed `max-width` berubah (625 / 712 / 798 px pada 20 px Sans).
5. **Font/line-height/alignment**: Serif, Luang, Rata kiri-kanan benar-benar diterapkan.
6. **Progress**: scroll ke 42%; HUD `42% · sisa 1 mnt`; bar atas 42%; `aria-valuenow=42`; posisi tersimpan `0.4198`.
7. **Restore**: pindah bab, scroll 42%, ubah tema/font/ukuran, reload; chapter, prefs, dan posisi scroll pulih; toast "Melanjutkan dari …".
8. **Bookmark**: toggle, label "Tersimpan", `aria-pressed=true`, tetap setelah reload.
9. **Kembali ke atas**: dari scroll 900 px kembali ke <30 px.
10. **Immersive**: header/rail/sidebar/bar hilang; exit + handle 44 px terlihat; hover/fokus/klik handle memunculkan kontrol; Esc keluar.
11. **Auto-hide mobile bar**: scroll turun → `bar-hidden`, opacity 0; scroll naik → muncul; fokus keyboard pada tombol bar memunculkannya; tidak menutupi artikel di scroll maksimum (gap ±37 px).
12. **Bottom sheet**: Daftar Bab 3 item, tutup 44 px, `aria-expanded`; Atur bottom-anchored, 4 swatch, slider 44 px, tutup 44 px; Esc menutup.
13. **Touch target**: rail, icon button, chip header, ghost button, swatch, step button, sheet close, bottom bar ≥44×44.
14. **A11y**: `article` + satu `h1`, skip link "Lewati ke isi bacaan", progressbar, radiogroup, dialog `aria-modal`, `aria-current`, `lang=id`, `document.title` persis.
15. **Tanpa anti-pattern**: 0 iklan/interstitial, 0 cookie banner, 0 `div[role=button]`/`div[onclick]`.
16. **Network**: hanya dokumen lokal; tidak ada request eksternal/CDN/font.
17. **Console**: 0 error di desktop dan mobile.

### Catatan angka

- Chapter 1: 412 kata, ±2 menit; total novel 1.246 kata.
- Kontras dihitung dari `getComputedStyle` dengan rumus WCAG 2.1.
- Pada 42% chapter 2 (410 kata), sisa = 410×0,58/200 = 1,19 → ditampilkan "sisa 1 mnt".

---

## 8. Catatan integrasi ke `Reader/Show.tsx`

### 8.1 Prop yang sudah ada

`ReaderShowProps` saat ini:

```ts
novel: { id; title; slug };
chapter: ChapterReader;       // id, chapter_number, title, content, published_at
prevChapter: number | null;
nextChapter: number | null;
chapterList: ChapterListItem[];
isGuest: boolean;
isBookmarked: boolean;
user: { id; name } | null;
```

Prototipe sudah memakai semuanya kecuali `user` (belum ada fitur akun di reader).

### 8.2 Prop yang perlu ditambah

| Prop | Tipe usulan | Sumber | Dipakai untuk |
|---|---|---|---|
| `novel.author` | `{ id?: number; name: string; username: string }` | `NovelDetail['author']` | Nama penulis + avatar inisial |
| `chapter.view_count` | `number` | kolom/agregat views | "12,5 rb kali dibaca" |
| `chapter.word_count` | `number \| null` | dihitung server atau kolom | Jumlah kata + estimasi baca |
| `comments` | `ChapterComment[]` | relasi komentar | Fase 2: komentar di akhir bab |
| `likeCount` / `isLiked` | `number` / `boolean` | tabel likes | Fase 2: like per bab |

`word_count` boleh opsional: `ReaderShow.proposed.tsx` menghitung fallback dari `chapter.content` bila tidak ada. Untuk akurasi, sebaiknya dihitung di server (hitung whitespace, bukan HTML) dan disimpan, agar tidak dihitung ulang setiap request.

`view_count` sebaiknya bukan `increment` naif di setiap request (bisa menggelembung karena reload/bot). Pertimbangkan view unik per sesi atau throttle 1 view per chapter per 30 menit.

### 8.3 Skrip pre-paint

Tambahkan di `<head>` layout root (`resources/views/app.blade.php`), sebelum CSS/JS aplikasi:

```blade
<script>
(function () {
  try {
    var p = JSON.parse(localStorage.getItem('fiksia-reader-prefs') || '{}');
    var themes = ['light', 'sepia', 'dark', 'navy'];
    var root = document.documentElement;
    if (themes.indexOf(p.theme) !== -1) root.setAttribute('data-theme', p.theme);
    if (typeof p.fontSize === 'number' && p.fontSize >= 16 && p.fontSize <= 28) {
      root.style.setProperty('--reading-size', p.fontSize + 'px');
    }
  } catch (e) {}
})();
</script>
```

Catatan:
- Prototipe memakai skrip ini persis di `<head>` dan sudah diverifikasi.
- Di aplikasi React/Inertia, root reader memakai `data-theme` pada wrapper. Agar tidak ada flash pada SSR, sebaiknya tema juga dikirim sebagai cookie/atribut server, atau reader di-render client-side. Untuk saat ini, `useState(() => readPrefs())` di draf sudah membaca localStorage pada render pertama client.
- Jangan menaruh skrip ini di komponen React; letakkan di Blade agar berjalan sebelum paint.

### 8.4 Migrasi preferensi lama

Kunci `fiksia-reader-prefs` sudah dipakai `Show.tsx` dengan skema:

```json
{ "fontSize": "small|normal|large", "lineHeight": "1.5|1.7|2.0", "width": "narrow|normal" }
```

Draf `ReaderShow.proposed.tsx` sudah memigrasikan:

- `fontSize: "small"|"normal"|"large"` → 16/20/24 px.
- `lineHeight: "1.5"|"1.7"|"2.0"` → `tight`/`normal`/`loose`.
- `fontSize` numerik 16–28 → langsung dipakai.
- Nilai tidak valid → default 20 px / light / sans / normal.

Skema baru:

```json
{
  "theme": "light|sepia|dark|navy",
  "font": "sans|serif",
  "fontSize": 20,
  "leading": "tight|normal|loose",
  "width": "narrow|normal|wide",
  "align": "left|justify"
}
```

### 8.5 Penyimpanan posisi

Prototipe memakai kunci:

```
fiksia.prototype.pos.<chapterId>   // 0.4198 = 41,98%
```

Draf React memakai:

```
fiksia-reader-pos:<chapterId>
```

Nilai disimpan sebagai rasio 0–1 dari rentang scroll artikel, bukan `scrollY` mentah. Dengan begitu, posisi tetap masuk akal saat viewport berubah. Toast "Melanjutkan dari X%" hanya muncul jika 5% < X < 95%.

### 8.6 Bookmark & progress

Pemanggilan yang dipertahankan di draf:

```tsx
router.post(reader.progress.url(), { novel_id, chapter_id }, {
  preserveScroll: true,
  keepAlive: true,
  onError: () => {},
  onHttpException: () => false,
});

router.post(isBookmarked ? reader.unbookmark.url() : reader.bookmark.url(), {
  chapter_id: chapter.id,
}, {
  preserveScroll: true,
  onSuccess: () => setBookmarked((v) => !v),
  onFinish: () => setBookmarkPending(false),
});
```

`keepAlive` dibiarkan dalam variabel `options` seperti `Show.tsx` agar excess-property check TypeScript tidak gagal.

### 8.7 Urutan implementasi yang disarankan

1. **Data**: tambah `novel.author`, `chapter.view_count`, `chapter.word_count` di controller/DTO/tipe. Pastikan `ReaderController` eager-load author.
2. **Pre-paint + prefs util**: pindahkan `readPrefs`/`savePrefs` ke `resources/js/lib/reader-prefs.ts`, tambahkan skrip Blade, dan migrasi skema lama.
3. **Shell**: header sticky, rail kiri, sidebar kanan, artikel. Gunakan `Link` Inertia untuk navigasi.
4. **Tipografi**: slider angka, 4 tema, measure `ch`, anchor preservation (`useLayoutEffect`).
5. **Progress + resume**: `requestAnimationFrame`, simpan per chapter, toast, restore setelah chapter baru paint.
6. **Mobile**: bottom bar, bottom sheet Daftar Bab & Atur, auto-hide, safe-area, target 44 px.
7. **Immersive + keyboard + a11y**: fokus, Esc, skip link, aria, focus trap.
8. **Fase 2**: komentar/like, lalu inline auto-load + TOC scroll-spy.

### 8.8 Yang belum ada di draf

- **Auto-load bab berikutnya inline** — sengaja ditunda. Ini mengubah satu halaman menjadi dokumen multi-bab; progress, `aria-current`, URL, dan penyimpanan posisi harus dihitung per segmen. TODO sudah ditandai di komponen. Untuk saat ini, kartu "Bab berikutnya" memakai `<Link>` biasa.
- **Komentar/like** — butuh model, route, policy, dan prop. Belum di-wire.
- **Scroll lock modal** — draf memakai scrim tanpa mengunci body; di aplikasi, tambahkan non-passive `wheel`/`touchmove` pada scrim atau scroll-lock yang menyimpan posisi.
- **Cover asli** — prototipe dan draf memakai cover dekoratif. Di aplikasi, gunakan `novel.coverUrl` dari tipe `NovelDetail`.

---

## 9. TODO fase 2: inline next chapter

Rencana teknis singkat:

1. Simpan `loadedChapters: number[]` di state; render `<article>` per chapter yang sudah dimuat.
2. Progress dihitung dari artikel yang sedang berada di viewport (IntersectionObserver per artikel), bukan hanya satu `chapterBodyRef`.
3. TOC scroll-spy memakai `IntersectionObserver` pada heading artikel.
4. URL tetap memakai chapter pertama yang dibuka; gunakan `history.replaceState` untuk chapter terakhir yang terlihat, atau biarkan URL dan tampilkan penanda.
5. Simpan posisi per chapter seperti sekarang; restore per segmen.
6. Batasi auto-load (mis. maksimal 3 bab) agar DOM tidak tumbuh tak terkendali seperti Penana (28.000 px untuk 2 bab).

Sampai fase ini selesai, navigasi per bab adalah pilihan yang lebih aman dan tetap memenuhi seluruh fitur wajib.

---

## 10. Catatan penutup

- Prototipe **tidak** memakai Google Fonts, CDN, gambar eksternal, analytics, atau cookie.
- Semua teks UI berbahasa Indonesia. "Bookmark" dipertahankan sebagai istilah yang sudah dipakai aplikasi.
- Angka kata/estimasi baca dihitung dari prosa original 3 bab; bukan konten dari Penana/Victie.
- Tombol "Kembali ke novel" pada prototipe mandiri menampilkan toast karena tidak ada halaman novel di file tunggal. Di aplikasi, tombol ini memakai `Link` ke `novels.show.url(novel.slug)`.
- Screenshot dan skrip audit berada di folder temp audit, bukan di repo.
- Deliverable di folder ini: `index.html`, `README.md`, `ReaderShow.proposed.tsx`, `fiksia-reader-benchmark.figcraft`, dan folder `shots/`.

---

## 11. FigCraft — papan audit & desain final

File FigCraft: `C:\laragon\www\Fiksia\design\fiksia-reader-benchmark.figcraft`
PDF gabungan: `shots\fiksia-reader-benchmark.pdf`
Screenshot per frame: `shots\01-desktop-terang.png` … `shots\09-design-system.png`

### 11.1 Halaman & frame

| Halaman | Frame | Ukuran | Isi |
|---|---|---|---|
| 01 — Audit & Benchmark | Cover | 1440×900 | Judul, ringkasan, 3 metrik, preview reader |
| | Benchmark | 1600×1240 | Penana vs Victie: skor, kekuatan, kelemahan, metrik |
| | Matriks Fitur | 1600×1100 | 12 fitur × 4 kolom status + keputusan |
| | Prinsip Desain | 1200×760 | 4 aturan yang tidak boleh dilanggar |
| 02 — Reader Desktop | Terang | 1440×900 | Reader lengkap: rail, sidebar, drop cap, HUD |
| | Malam | 1440×900 | Layout sama, tema navy |
| | Pengaturan | 1440×900 | Dialog 4 tema, ukuran, lebar, spasi, perataan |
| | Imersif | 1440×900 | Tanpa chrome, kontrol mengambang |
| 03 — Reader Mobile | Baca | 390×844 | Header, artikel, bottom bar 5 kolom |
| | Daftar Bab | 390×844 | Bottom sheet + baris bab aktif |
| | Pengaturan | 390×844 | Bottom sheet preferensi |
| | Imersif | 390×844 | Fokus penuh + kontrol minimal |
| 04 — Design System | Design System | 1440×1100 | 4 kertas, skala tipografi, komponen, aksesibilitas |

### 11.2 Keputusan visual tambahan

1. **Empat kertas dengan kontras terukur** — Terang 17,9:1, Sepia 13,0:1, Gelap 14,6:1, Malam 14,5:1.
2. **Progress ring digambar sebagai track + dot 7 px**, bukan arc, karena ellipse arc di engine FigCraft dirender sebagai wedge. Makna "ring 42%" tetap terbaca.
3. **Scrim dialog desktop di-bake ke palet** (token × 0,55) agar stabil saat export; mobile memakai scrim opacity asli.
4. **Baris teks dipatahkan manual per breakpoint** agar ritme 19/32 (desktop) dan 20/34 (mobile) identik di semua frame.
5. **Drop cap dipecah dua layer teks**: dua baris pertama menjorok, sisa paragraf kembali ke margin kiri.
6. **Sidebar desktop** diisi kartu "Bab berikutnya" agar tidak ada ruang kosong mati.

### 11.3 Status

Desain ini adalah **acuan visual final**, bukan kode. Untuk implementasi, gunakan `ReaderShow.proposed.tsx` dan urutan integrasi di §8.7. Frame FigCraft belum memuat state hover/focus/keyboard; itu didokumentasikan di halaman Design System dan draf komponen.
