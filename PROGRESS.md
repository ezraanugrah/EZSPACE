# Progress

## 3 Desember 2026

- Folder EZSPACE diperiksa dalam keadaan kosong. Git tersedia, tetapi folder belum berada dalam repository Git yang terdeteksi.
- macOS 26.6.2 dan arsitektur x86_64 dikonfirmasi dari output sistem. Node lokal 26.0.0 dan npm 11.12.1 tersedia. Model CPU dan RAM belum diketahui karena query sysctl dibatasi.
- Referensi layout SVG diperiksa. Tiga panel Gmail menjadi acuan visual.
- Dokumentasi proyek dan rancangan PoC disusun. Referensi resmi Electron, Google, dan toolchain ditinjau.
- Tujuan push rutin untuk setiap update proyek adalah https://github.com/ezraanugrah/EZSPACE.git.

## Belum diverifikasi

Catatan awal tahap perencanaan. Lihat hasil PoC dan pengujian yang masih tertunda di bawah.

## PoC Intel

- Build berhasil dengan Node 26.0.0 dan Electron 45.6.0. Binary Electron terdeteksi sebagai Mach-O x86_64.
- Dua pengujian lulus pada macOS Intel. Pengujian runtime memverifikasi cookie dan localStorage terisolasi dan pulih setelah restart, rasio split pulih, splitter menerima mouse dan keyboard, panel sempit beralih ke profil aktif, IPC menolak state invalid, 20 siklus Single/Dual melepas webContents yang ditutup, dan panel dapat dimuat ulang setelah crash renderer tanpa kehilangan identitas fixture.
- Shell PoC memakai fixture lokal, profil A/B, dan mode Single/Dual. Pengukuran startup/memori, sesi provider, dan installer masih tertunda.

## Layout 3

- Sidebar dan tiga panel mengikuti referensi visual. Layout 3 dipilih untuk workspace baru, sementara pilihan layout lama tetap terbaca.
- Judul Gmail 1–3 menandai profil fixture desktop dan panel pratinjau web. Launcher WhatsApp, Drive, Claude, dan ChatGPT membuka URL resmi di browser.
