# Theme toggle: air merembes

Animasi pergantian mode terang dan gelap untuk web. Saat tombol ditekan, warna
tema baru merembes keluar dari tombol seperti air yang menggenang, bukan muncul
sekejap dan bukan sekadar lingkaran rapi.

Dipakai di dashboard [TambakCare](https://www.tambakcare.my.id) sampai Desember 2026,
lalu diganti circular reveal standar 600 ms (commit `107163a`). Repo ini menyimpan
versi air merembes supaya tidak hilang dan bisa dipakai lagi di proyek lain.

![Pratinjau animasi: mode terang berubah menjadi mode gelap, bentuknya merembes dari tombol di kanan atas](assets/water-reveal.svg)

> Pratinjau di atas adalah SVG yang digambar dari rumus yang sama dengan kodenya,
> jadi bentuk tiap frame persis seperti aslinya. Untuk mencobanya sendiri, buka
> `demo/index.html` di browser.

## Cara kerjanya

Tiga bagian, dan hanya bagian ketiga yang tidak biasa.

**1. Dua lapisan dari View Transitions.** `document.startViewTransition()`
memotret halaman sebelum dan sesudah tema berganti, lalu menumpuknya jadi dua
lapisan: `::view-transition-old(root)` di bawah, `::view-transition-new(root)` di
atas. Keduanya dibuat tidak bergerak dan tidak memudar:

```css
@keyframes theme-keep { to { opacity: 1; } }
:root.theme-vt::view-transition-old(root),
:root.theme-vt::view-transition-new(root) {
  animation: theme-keep 2.05s both;
  mix-blend-mode: normal;
}
```

Lapisan lama dibiarkan utuh di bawah. Ini yang membuat tidak ada kilat putih di
tengah animasi, karena di balik bentuk yang sedang tumbuh selalu ada halaman
versi lama yang lengkap.

**2. Lapisan baru dipotong sebuah bentuk.** Lapisan atas hanya terlihat di dalam
`clip-path`, dan bentuknya dibaca dari sebuah custom property:

```css
:root.theme-vt::view-transition-new(root) { clip-path: var(--clip); }
```

**3. Bentuknya dihitung ulang setiap frame.** Di sinilah rasa airnya. Sebuah
`requestAnimationFrame` menulis `--clip` berisi `polygon()` dengan 240 titik yang
dihitung dari sudut dan waktu:

```js
const r = base * (1 + g * terrain + flow * (1 - s) + riv);
```

- `base`: jari-jari dasar, membesar seiring waktu.
- `terrain`: tiga gelombang sinus dengan frekuensi berbeda. Membuat tepinya
  berlekuk tidak beraturan, seperti genangan yang mengikuti permukaan.
- `flow`: riak kecil yang fasanya ikut bergerak terhadap waktu, jadi tepinya
  hidup, tidak seperti gambar yang cuma diperbesar.
- `riv`: tonjolan di beberapa arah saja, seperti air yang lebih dulu menjalar ke
  satu sisi.

Empat angka itu yang memisahkan animasi ini dari circular reveal biasa.

### Dibanding circular reveal

TambakCare sekarang memakai versi yang lebih sederhana. Bedanya hanya di bagian
ketiga: bentuknya lingkaran, dan dianimasikan CSS tanpa JavaScript per frame.

```css
@keyframes theme-reveal {
  from { clip-path: circle(0px at var(--vt-x) var(--vt-y)); }
  to   { clip-path: circle(var(--vt-r) at var(--vt-x) var(--vt-y)); }
}
:root.theme-vt::view-transition-new(root) {
  animation: theme-reveal 600ms cubic-bezier(0.4, 0, 0.2, 1) both;
}
```

| | Air merembes | Circular reveal |
| --- | --- | --- |
| Bentuk | Polygon 240 titik, tepi berlekuk | Lingkaran |
| Durasi | 2000 ms, dua tahap | 600 ms, satu kurva |
| Penggerak | `requestAnimationFrame` menulis `--clip` | Keyframes CSS, posisi di-set sekali |
| Beban | Hitung 240 titik tiap frame | Hampir nol |
| Cocok untuk | Momen yang ingin diingat | Tombol yang sering ditekan |

## Ritmenya

Yang membuat animasi ini terasa seperti air bukan hanya bentuknya, tapi juga
pembagian waktunya. Sampai 55 persen durasi, genangan tumbuh pelan dan hanya
mencapai sekitar 27 persen layar. Setelah itu ia melesat menutup sisanya.

| Tahap | Porsi waktu | Yang terjadi |
| --- | --- | --- |
| Merembes | 0 sampai 55 persen | Tumbuh pelan sampai sekitar 27 persen layar, lekukan paling terlihat |
| Menutup | 55 sampai 100 persen | Melesat ke tepi layar, lekukan menghalus |

Lekukan sengaja diredam di tahap akhir (`Math.pow(1 - s, 1.2)` dan
`Math.pow(1 - s, 2)`). Kalau tidak, tepi yang bergelombang akan terlihat kasar
justru saat bentuknya paling besar.

## Angka yang bisa diubah

| Nilai | Di mana | Arti |
| --- | --- | --- |
| `DUR = 2000` | `src/ThemeToggle.tsx` | Durasi animasi, dalam milidetik. Harus sejalan dengan `2.05s` di CSS |
| `H = 0.55` | fungsi `shape` | Batas antara tahap merembes dan tahap menutup |
| `R * 0.27` | fungsi `shape` | Sebesar apa genangan di akhir tahap pertama |
| `N = 240` | fungsi `shape` | Jumlah titik polygon. Lebih sedikit berarti tepinya bersudut |
| `R * 1.15` | fungsi `toggle` | Jangkauan akhir. Lebih dari 1 supaya sudut terjauh layar ikut tertutup |

Durasi 2 detik terasa lama untuk sebuah tombol, dan itu memang disengaja: animasinya
jadi tontonan sesaat, bukan sekadar umpan balik. Untuk aplikasi yang temanya
sering diganti, 700 sampai 900 milidetik lebih masuk akal.

## Memakainya

File `src/ThemeToggle.tsx` ditulis untuk React dan Next.js dengan Tailwind, dan
mengganti tema dengan menambah atau melepas class `dark` di elemen `<html>`.
Pilihan terakhir disimpan di `localStorage.theme`.

1. Salin `src/ThemeToggle.tsx` ke proyek, lalu sesuaikan impor ikonnya.
2. Salin blok CSS transisi tema dari `src/theme-transition.css` ke stylesheet global.
3. Pastikan `<html>` sudah memakai `class="dark"` sebagai penanda tema gelap.
4. Supaya tidak berkedip saat halaman dibuka, baca `localStorage.theme` di script
   yang berjalan sebelum halaman dirender.

Untuk framework lain, `demo/index.html` berisi versi tanpa React, satu file,
tanpa dependensi.

## Dukungan browser

`startViewTransition` berjalan di Chrome, Edge, dan Safari versi baru. Firefox
belum mendukungnya.

Dua keadaan ditangani dengan jalan yang sama, yaitu tema langsung berganti tanpa
animasi:

```js
if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
```

Jadi di Firefox tombolnya tetap bekerja, dan orang yang mematikan animasi di
pengaturan sistemnya tidak dipaksa menonton. Penjaga `busy` mencegah dua animasi
berjalan bersamaan kalau tombol ditekan berulang.

## Isi repo

| Berkas | Isi |
| --- | --- |
| `src/ThemeToggle.tsx` | Komponen aslinya, React dan Next.js |
| `src/theme-transition.css` | CSS yang dibutuhkan komponen itu |
| `demo/index.html` | Demo satu berkas, tanpa React, bisa langsung dibuka |
| `scripts/make-svg.mjs` | Menggambar pratinjau SVG dari rumus yang sama |
| `assets/water-reveal.svg` | Pratinjau yang dipakai di README ini |

Menggambar ulang pratinjaunya:

```bash
node scripts/make-svg.mjs
```
