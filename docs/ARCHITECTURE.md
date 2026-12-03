# Arsitektur EZSPACE

## Environment dan kandidat dependency

Pemeriksaan 3 Desember 2026. Host melaporkan macOS 26.6.2 (25G83), Darwin x86_64, Node 26.0.0 darwin x64, npm 11.12.1, Git 2.54.0, dan path Command Line Tools di /Library/Developer/CommandLineTools. Query model CPU dan RAM dibatasi sandbox. Folder awal kosong dan berada di luar repository Git yang terdeteksi.

| Stack | Kandidat dan verifikasi tahap berikutnya |
| --- | --- |
| Electron | 45.6.0 tercantum di kanal stabil. Verifikasi patch terkini, binary darwin-x64, minimum OS cabang terpilih dan smoke test native. Electron 44 menetapkan batas macOS 13. Usulkan macOS 13+ sementara, lalu uji hanya pada OS yang didukung dan ditargetkan. |
| Node dan npm | Node 24 LTS patch aktif sebagai baseline build yang diusulkan. Host punya Node 26.0.0. Verifikasi engines, npm dan binary native di x64 sebelum membuat lockfile. Node bawaan Electron punya siklus terpisah. |
| React dan TypeScript | React 19, React DOM semajor, TypeScript 5.9 sebagai titik awal. Cocokkan types dan peer dependency plugin React. |
| Vite dan Tailwind | Vite 8.x dengan Tailwind dan plugin Vite 4.x. Dokumentasi Vite 8 menyebut Node 20.19+ atau 22.12+ sebagai baseline. Uji binding Rolldown dan Tailwind pada Intel. |
| Zustand dan Lucide | Zustand 5 untuk state UI, lucide-react dengan patch terpilih saat verifikasi. Cek peer React dan impor ikon per komponen. |
| Vitest dan Playwright | Vitest 4.1+ mendukung Vite 8. Evaluasi jalur Vitest 5 dengan Node 24 dan Vite 8. Pin Playwright setelah smoke test karena API Electron eksperimental. |
| electron-builder | Evaluasi seri 26 untuk DMG x64/arm64 dan NSIS Windows x64. Gunakan host target untuk smoke installer dan signing. |

Versi tabel adalah kandidat. Setelah persetujuan, periksa metadata registry untuk engines, peer dependencies, OS/CPU, binary yang tersedia, dan lifecycle scripts. Jalankan instalasi bersih dan smoke build lalu simpan versi persis melalui lockfile. [Electron Releases](https://releases.electronjs.org/) · [Electron 44](https://www.electronjs.org/blog/electron-44-0) · [Vite 8](https://vite.dev/blog/announcing-vite8) · [Tailwind dan Vite](https://tailwindcss.com/docs/installation/using-vite) · [Vitest 4.1](https://vitest.dev/blog/vitest-4-1) · [Playwright Electron](https://playwright.dev/docs/api/class-electron) · [electron-builder](https://www.electron.build/docs/architecture/)

## Komponen dan kepemilikan

- **Main** membuat BrowserWindow lokal dan memasang WebContentsView sebagai child view. Main mengelola partisi, lifecycle, storage, dialog file, izin, dan browser eksternal.
- **Preload lokal** mengekspos operasi tipis dengan nama dan tipe eksplisit. Remote view berjalan tanpa preload aplikasi.
- **Renderer** menampilkan sidebar, toolbar, dialog, dan batas panel dengan React. Zustand menangani pilihan sementara dan snapshot UI. Main menjadi sumber kebenaran konfigurasi.
- **Layout** memakai fungsi geometri murni dengan ukuran DIP, rasio, gutter, ukuran minimum, dan pembulatan agar area bersebelahan rapat. Shell melaporkan geometri area konten lokal yang divalidasi dan dibatasi main. Terapkan bounds per frame saat resize. Gunakan gutter di luar bounds view untuk drag. Lepas atau sembunyikan view selama dialog shell agar dialog dan keyboard dapat dioperasikan.
- **Alternatif**. iframe bergantung pada aturan framing situs dan kurang cocok untuk pemisahan profil. Jendela browser eksternal cocok untuk layanan dengan autentikasi terbatas dan mengurangi beban konten tertanam, dengan pengalaman split di luar aplikasi. WebContentsView layak diuji untuk layanan yang kompatibel. [WebContentsView](https://www.electronjs.org/docs/latest/api/web-contents-view)

## Model data lokal

Simpan JSON berversi dalam userData. Workspace menyimpan ID, nama, mode, rasio, urutan panel, dan panel aktif. Profil menyimpan UUID stabil, label, preset, URL awal, mode embed/eksternal, dan zoom. Panel merujuk ID profil. Partisi diturunkan oleh main sebagai `persist:profile-<uuid>`. Dua panel dengan profil yang sama sengaja berbagi sesi. Simpan URL pemulihan yang telah disaring atau URL awal. Hindari rute dengan kredensial dan parameter sensitif.

Ambil single-instance lock, serialkan mutasi, tulis file sementara pada volume yang sama, lalu rename secara atomik. Simpan snapshot valid terakhir dan lakukan migrasi sebelum apply. Impor divalidasi menyeluruh dan di-commit sekali. Impor konfigurasi dari perangkat lain memberi profil ID baru dan memulai sesi kosong. Hapus profil dengan konfirmasi, tutup view, dan bersihkan data partition. Jika pembersihan gagal, karantina profil dan catat pembersihan tertunda tanpa memakai ulang ID. [Electron Session](https://www.electronjs.org/docs/latest/api/session)

## Lifecycle

Buat view saat panel terlihat. Pindahkan fokus sebelum melepas view. Lepas panel tersembunyi dan pertahankan throttling bawaan. Dalam iterasi suspend, tutup webContents panel idle setelah mengambil metadata aman, lalu buat ulang pada partisi yang sama. Tunda penutupan untuk audio atau pekerjaan aktif yang terdeteksi. Lindungi pengguna dari kehilangan formulir dengan mengaktifkan penutupan idle otomatis hanya setelah perilakunya terukur. Tangani crash dengan placeholder dan reload manual. Tutup webContents, hapus listener, dan batalkan pekerjaan tertunda saat panel atau jendela ditutup.

## Struktur usulan

```text
src/
  main/           app, views, sessions, navigation, permissions, storage
  preload/        bridge shell
  renderer/       components, layouts, theme, UI store
  shared/         schema, kontrak IPC, model dan geometri
tests/
  unit/
  integration/
  e2e/
  fixtures/       server loopback test-only
build/            aset installer
docs/
```

## Implementasi PoC

PoC mengunci Electron 45.6.0, React 19, TypeScript 5.9, Vite 8, Lucide, Inter, dan Playwright. Shell menggunakan CSS lokal dan state React. Evaluasi Tailwind, Zustand, Vitest, serta electron-builder dilakukan saat fitur atau packaging membutuhkannya. Pengujian geometri dan runtime PoC dijalankan dengan Node test runner dan Playwright.

Port fixture PoC reguler tetap agar origin localStorage dapat dipulihkan. Suite pengujian mengambil port sementara dan menggunakannya kembali untuk uji relaunch dengan userData sementara.

## Rancangan PoC

Buat shell dengan dua profil A dan B. Fixture loopback sementara menampilkan identitas dari cookie, serta data localStorage. Main memakai kebijakan loopback khusus testing, dengan origin acak yang dipertahankan selama relaunch. Host dan port valid diatur oleh fixture. Produksi menerima HTTPS. Skenario detail dan ambang kelulusan ada di [TESTING](TESTING.md).
