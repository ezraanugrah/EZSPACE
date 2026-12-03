# EZSPACE

**Everything in One Space.**

EZSPACE adalah aplikasi desktop lokal untuk mengatur beberapa website dan akun dalam satu workspace. Target awalnya macOS Intel x64, disusul macOS Apple Silicon dan Windows x64. Layanan web tetap memerlukan koneksi ke penyedianya.

## Status

PoC desktop tersedia untuk mencoba tiga sesi uji lokal dan mode Layout 1, 2, dan 3. Installer dan integrasi layanan eksternal masuk tahap berikutnya. Tujuan repositori untuk tahap berikutnya adalah [ezraanugrah/EZSPACE](https://github.com/ezraanugrah/EZSPACE). Setiap update proyek di-commit dan di-push ke repositori tujuan setelah verifikasi. Deployment dan rilis installer tetap memerlukan persetujuan.

## Dokumen

| Dokumen | Isi |
| --- | --- |
| [CLAUDE.md](CLAUDE.md) | Panduan kerja untuk agen pengembang |
| [PRD](docs/PRD.md) | Kebutuhan, cakupan MVP, dan kriteria penerimaan |
| [Arsitektur](docs/ARCHITECTURE.md) | Environment, dependency, komponen, data, dan rancangan PoC |
| [Design system](docs/DESIGN_SYSTEM.md) | Midnight Purple, layout, tema, dan interaksi |
| [Keamanan](docs/SECURITY.md) | Batas kepercayaan, autentikasi, privasi, dan backup |
| [Roadmap](docs/ROADMAP.md) | Urutan implementasi dan syarat lanjut |
| [Pengujian](docs/TESTING.md) | Matriks pengujian dan tolok ukur Intel |
| [Progress](PROGRESS.md) | Hasil pemeriksaan dan hal yang belum diverifikasi |
| [TODO](TODO.md) | Daftar pekerjaan berikutnya |

## Jalankan PoC

```sh
npm ci
npm run build
npm start
```

Isi label berbeda di panel Gmail 1, Gmail 2, dan Gmail 3. Panel desktop memakai fixture sesi lokal. Di Layout 2, ubah split dengan menarik pemisah atau gunakan tombol panah saat pemisah memiliki fokus. Perubahan lebar dari mouse diterapkan saat drag dilepas. Tutup dan buka ulang aplikasi untuk melihat sesi dan rasio tersimpan. Gunakan label contoh saja. Fixture PoC berjalan di `127.0.0.1:48739`.

Jalankan `npm test` untuk build dan uji Electron dengan direktori data sementara. Peluncuran pertama mengunduh binary Electron yang dikunci versinya. PoC diuji dengan Node 26.0.0 pada macOS x64. Gmail direncanakan sebagai peluncur ke browser sistem pada tahap MVP.

## Demo web di Vercel

Vercel menjalankan `npm run build:web` dan menerbitkan `dist/shell` sesuai `vercel.json`. Hubungkan proyek Vercel ke repo EZSPACE dengan root repo dan branch produksi `main`.

Demo web menampilkan tiga layout, pengatur split di Layout 2, dan label contoh per profil yang dapat ditampilkan dari Settings dan disimpan di browser. Gmail 1–3 adalah label pratinjau. Fitur native dan pengujian isolasi sesi website dijalankan melalui Electron.

Buka **Settings** untuk menambah atau menghapus tautan layanan HTTPS dan memilih profil Gmail demo yang terlihat. Tautan membuka situs di browser. Daftar layanan tersimpan di perangkat atau browser yang digunakan.

### Hubungkan Gmail di demo web

Aktifkan Gmail API pada proyek Google Cloud. Buat OAuth Client ID tipe Web application dan daftarkan origin produksi `https://ezspaceid.vercel.app`. Dalam mode Testing, daftarkan akun yang akan dipakai untuk uji dan konfigurasikan scope Gmail `https://www.googleapis.com/auth/gmail.metadata`. Isi variabel build Vercel `VITE_GOOGLE_CLIENT_ID` dengan Client ID publik tersebut dan deploy ulang. Client secret tidak diperlukan untuk alur ini.

Masukkan alamat email di panel dan lanjutkan melalui dialog Google. Panel menampilkan pengirim dan subjek maksimal sepuluh pesan Inbox. Data inbox ditahan di memori panel selama panel terbuka dan sesi masih berlaku. EZSPACE tidak meminta password dan tidak menyimpan token. **Buka Gmail** membuka situs resmi untuk akses lengkap.

### DMG macOS untuk EZSPACE web

Jalankan `npm run build:dmg` pada macOS setelah instalasi dependency untuk membuat DMG pada arsitektur Mac yang sedang dipakai. Buka DMG dan seret **EZSPACE.app** ke **Applications**. Paket ini ditandatangani ad hoc untuk uji lokal dan belum dinotariskan oleh Apple.

Aplikasi membuka `https://ezspaceid.vercel.app/` dalam jendela EZSPACE. Perubahan situs muncul setelah deploy Vercel dan muat ulang aplikasi. Perubahan pada runtime atau kemasan aplikasi memerlukan DMG baru.

### Gmail di aplikasi Mac

Untuk pengaturan awal, aktifkan Gmail API di Google Cloud, konfigurasikan consent dengan izin Gmail `https://www.googleapis.com/auth/gmail.metadata`, dan buat OAuth Client ID tipe **Desktop app**. Jika proyek masih Testing, tambahkan akun Gmail sebagai test user. Unduh JSON Desktop app dan pilih **Impor konfigurasi Google** dari panel EZSPACE. File dibaca dan disimpan terenkripsi di Mac. Simpan JSON di perangkatmu.

Masukkan email pada Gmail 1, 2, atau 3, lalu klik **Hubungkan Gmail**. Browser sistem hanya dipakai untuk verifikasi Google. Setelah izin diberikan, EZSPACE kembali ke depan dan menampilkan pengirim serta subjek hingga sepuluh pesan. Saat sesi berakhir atau aplikasi ditutup, hubungkan akun kembali. Versi ini menampilkan daftar pesan tanpa isi email atau pengiriman email.

### Membuka layanan di My Workspace

Klik nama layanan di sidebar untuk membukanya. Gmail punya akun 1–3 dan Drive punya akun 1–2, masing-masing dengan login terpisah. WhatsApp, Claude, ChatGPT, dan layanan tambahan memakai satu akun. Login Google diblokir di dalam panel, jadi Drive di panel belum bisa login. Buka Drive lewat **Buka di browser**.

Layanan terbuka di panel yang tertulis di sidebar, misalnya **Buka di panel 2**. Kalau belum memilih, EZSPACE mengisi panel kosong lebih dulu, lalu panel yang menampilkan Gmail. Klik judul panel untuk menjadikannya tujuan. Satu layanan hanya tampil di satu panel, jadi membukanya di panel lain akan memindahkannya. Klik **Tutup** di header panel untuk mengembalikan panel ke Gmail.

Di aplikasi Mac, setiap layanan memakai sesi browser sendiri, dan login tetap tersimpan setelah aplikasi ditutup. Situs yang memerlukan navigasi lintas domain atau login Google bisa dibuka lewat **Buka di browser**. Sejak aplikasi Mac 0.4.1, halaman login email ChatGPT tampil di dalam panel. Akun ChatGPT yang masuk dengan Google, Apple, atau Microsoft tetap perlu dibuka di browser. Sejak 0.4.2, pesan di panel menyebut situs yang perlu dibuka di browser. Versi web menampilkan situs di iframe jika situs mengizinkan.

Untuk WhatsApp, gunakan aplikasi Mac 0.3.2 atau lebih baru. Versi 0.3.1 menampilkan QR, tetapi panel bisa tertahan di "Memuat layanan…" setelah QR dipindai. Klik **WhatsApp**, lalu pindai QR yang tampil melalui **WhatsApp di HP → Perangkat tertaut → Tautkan perangkat**. Tampilan **Layout 1** memberi QR ruang paling lebar.
