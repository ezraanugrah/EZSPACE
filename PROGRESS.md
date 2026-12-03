# Progress

## 3 Desember 2026

- Folder EZSPACE diperiksa dalam keadaan kosong. Git tersedia, tetapi folder belum berada dalam repository Git yang terdeteksi.
- macOS 26.6.2 dan arsitektur x86_64 dikonfirmasi dari output sistem. Node lokal 26.0.0 dan npm 11.12.1 tersedia. Model CPU dan RAM belum diketahui karena query sysctl dibatasi.
- Referensi layout SVG diperiksa. Tiga panel Gmail menjadi acuan visual.
- Dokumentasi proyek dan rancangan PoC disusun. Referensi resmi Electron, Google, dan toolchain ditinjau.
- Tujuan push rutin untuk setiap update proyek adalah https://github.com/ezraanugrah/EZSPACE.git.

## PoC Intel

- Build berhasil dengan Node 26.0.0 dan Electron 45.6.0. Binary Electron terdeteksi sebagai Mach-O x86_64.
- Dua pengujian lulus pada macOS Intel. Pengujian runtime memverifikasi cookie dan localStorage terisolasi dan pulih setelah restart, rasio split pulih, splitter menerima mouse dan keyboard, panel sempit beralih ke profil aktif, IPC menolak state invalid, 20 siklus Single/Dual melepas webContents yang ditutup, dan panel dapat dimuat ulang setelah crash renderer tanpa kehilangan identitas fixture.
- Shell PoC awalnya memakai fixture lokal, profil A/B, dan mode Single/Dual. Profil C dan Layout 3 ditambahkan kemudian.

## Layout 3

- Sidebar dan tiga panel mengikuti referensi visual. Layout 3 dipilih untuk workspace baru, sementara pilihan layout lama tetap terbaca.
- Judul Gmail 1–3 menandai profil fixture desktop dan panel pratinjau web. Pada tahap ini launcher WhatsApp, Drive, Claude, dan ChatGPT membuka URL resmi di browser. Sejak aplikasi Mac 0.3.0, layanan dibuka di dalam panel (lihat bagian berikutnya).

## Demo web Vercel

- `npm run build:web` membangun `dist/shell`, dan `vercel.json` menerbitkannya. Demo menampilkan tiga layout, splitter Layout 2, dan label contoh per profil yang disimpan di browser.
- `https://ezspaceid.vercel.app/` merespons HTTP 200 pada 3 Desember 2026. Commit yang sedang ter-deploy belum dicocokkan.

## Sidebar layanan dan kontrol layout

- Dropdown layout di header My Workspace diganti tombol 1, 2, dan 3. Settings dapat menambah atau menghapus tautan layanan HTTPS (maksimal 50) dan menyembunyikan profil Gmail tertentu.
- Validasi workspace menolak URL non-HTTPS, URL berisi kredensial, ID ganda, dan daftar profil tersembunyi yang tidak valid. Layout menyesuaikan jumlah profil yang terlihat.
- Urutan sidebar: Gmail, Drive, WhatsApp, Claude, ChatGPT, lalu layanan tambahan sesuai urutan ditambahkan. Daftar yang sudah tersimpan dengan urutan lama ikut diurutkan saat dibaca, tanpa mengubah data tersimpan. Di build web lokal dengan daftar tersimpan `whatsapp, drive, claude, chatgpt`, sidebar menampilkan urutan baru.

## Gmail di demo web

- Panel Gmail meminta email lalu membuka dialog OAuth Google dengan scope `gmail.metadata`. Panel menampilkan pengirim dan subjek maksimal sepuluh pesan Inbox. Data ditahan di memori panel, dan token tidak disimpan.
- Alur ini memerlukan `VITE_GOOGLE_CLIENT_ID` di Vercel serta OAuth Client tipe Web application untuk origin produksi.

## Aplikasi Mac (DMG)

- `npm run build:dmg` membuat DMG untuk arsitektur Mac yang sedang dipakai. Aplikasi membuka situs Vercel di jendela EZSPACE dengan sesi `persist:ezspace-web`.
- Versi naik dari 0.1.0 (situs web dalam jendela) ke 0.2.0 (Gmail), 0.3.0 (layanan di panel), 0.3.1 (WhatsApp Web), 0.3.2 (panel tidak lagi tersembunyi setelah memuat frame kecil), 0.4.0 (pilihan panel dan akun 1–3 per layanan), 0.4.1 (login ChatGPT dengan email di panel), dan 0.4.2 (pesan panel menyebut situs yang ditolak).
- Setiap DMG ditandatangani ad hoc, jadi tanda tangannya berubah tiap build. Saat build baru pertama kali dibuka, macOS meminta izin Keychain untuk penyimpanan EZSPACE, dan jendela baru muncul setelah dialog itu dijawab.
- `EZSPACE-macOS-x64.dmg` diperiksa pada 3 Desember 2026. Isinya EZSPACE.app 0.4.0, bundle ID `com.ezspace.web`, binary Mach-O x86_64, dan tanda tangan ad hoc tanpa Team ID. Paket belum dinotariskan dan diabaikan oleh Git.

## Gmail di aplikasi Mac

- OAuth Client tipe Desktop app diimpor dari file JSON. Konfigurasi dienkripsi dengan `safeStorage` dan ditulis dengan izin 0600. Client tipe Web ditolak.
- Login berjalan di browser sistem lewat OAuth PKCE (S256) dengan callback `127.0.0.1` dan validasi `state`. Setelah izin diberikan, panel menampilkan pengirim dan subjek hingga sepuluh pesan Inbox. Isi email dan pengiriman email belum tersedia.

## Layanan di panel workspace

- Tiga profil Gmail digabung menjadi satu baris sidebar. Layanan yang diklik dibuka di slot Gmail yang dipilih, dan tombol **Tutup** mengembalikan slot ke Gmail.
- Di aplikasi Mac, setiap layanan memakai `WebContentsView` dengan partition persisten per ID layanan dan origin, dan sejak 0.4.0 juga per akun. URL dibatasi ke HTTPS tanpa kredensial, dan ukuran view dibatasi ke dalam jendela. Versi web memakai iframe jika situs mengizinkan.
- Untuk `web.whatsapp.com`, token Electron/EZSPACE dihapus dari user agent agar WhatsApp Web mengenali Chromium.
- Panel hanya boleh berpindah ke origin layanan itu sendiri, ditambah origin login preset. Di aplikasi Mac 0.4.0, login ChatGPT dengan email berhenti di "Langkah ini perlu dibuka di browser." karena berpindah ke `auth.openai.com`. Sejak 0.4.1, panel ChatGPT boleh berpindah ke `https://auth.openai.com`. Login Google dan Apple tetap dibuka di browser.
- Diuji pada 3 Desember 2026 dengan DMG 0.4.1. Dengan profil sementara, ChatGPT tampil di panel dan `/auth/login` menampilkan kolom email di dalam panel. Di aplikasi pengguna, **Log in** membuka dialog "Log in or sign up" dengan kolom email di dalam panel. Email tidak dikirim saat pengujian. Tes unit memastikan `auth.openai.com` hanya diizinkan untuk ChatGPT, sedangkan Google, Microsoft, HTTP, dan layanan lain tetap ditolak. `npm test` lulus 10 dari 10 tes.
- Percobaan pengguna dengan 0.4.1 masih berhenti di "Langkah ini perlu dibuka di browser." Panel tersembunyi berada di halaman serah-terima ChatGPT "Continue to sign in". Halaman itu meminta URL login ke `/api/auth/signin/openai`, lalu berpindah ke `https://auth.openai.com/oauth/authorize`. Dengan profil sementara tanpa email, panel sampai ke `auth.openai.com/log-in-or-create-account` dan menampilkan kolom email. Jadi, langkah yang ditolak terjadi setelah OpenAI membaca email, kemungkinan login Google, Apple, atau Microsoft yang tertaut ke akun.
- Sejak 0.4.2, pesan panel menyebut situs yang ditolak, misalnya "Langkah berikutnya membuka accounts.google.com, jadi perlu dibuka di browser." Aplikasi Mac lama tetap menampilkan pesan sebelumnya. Dengan host panel minimal tanpa akses Keychain, perpindahan ke Google melaporkan `accounts.google.com`, dan link tab baru melaporkan `openai.com`. Di build web lokal dengan bridge tiruan, pesan baru tampil. `npm test` lulus 10 dari 10 tes.

## Panel WhatsApp kosong

- Panel WhatsApp tampil putih kosong di EZSPACE yang sedang dibuka. Penyebabnya, aplikasi yang berjalan adalah build 0.2.0 di `dist/macos` yang diluncurkan pukul 11:09. Versi ini belum punya bridge layanan, sehingga situs Vercel memakai iframe, dan WhatsApp menolak iframe (`X-Frame-Options: DENY`).
- Diuji pada 3 Desember 2026 dengan EZSPACE.app 0.3.1 dari DMG x64 dan direktori data sementara. Panel memuat `https://web.whatsapp.com/` lewat `WebContentsView` dengan user agent Chrome/156 dan menampilkan QR "Scan to log in". QR belum dipindai.
- WhatsApp, Drive, Claude, dan ChatGPT mengirim `X-Frame-Options` DENY atau SAMEORIGIN. Tanpa bridge layanan, panel kini menampilkan pesan, bukan iframe kosong. Aplikasi Mac lama diminta memperbarui ke 0.3.2, sedangkan versi web diarahkan ke aplikasi Mac atau browser.
- Build web lokal diperiksa di browser bawaan. Versi web menampilkan pesan tanpa iframe dan tanpa error konsol, dan simulasi bridge Gmail tanpa bridge layanan menampilkan pesan pembaruan. `npm test` lulus 6 dari 6 tes. Pesan ini sudah tampil di aplikasi 0.2.0 pengguna setelah Vercel men-deploy commit `189b77a`.
- Setelah aplikasi diganti ke 0.3.1, WhatsApp termuat dan sudah tertaut, tetapi panel tertahan di "Memuat layanan…". Penyebabnya, `did-start-loading` juga terpicu oleh subframe, sedangkan `did-finish-load` hanya terpicu oleh frame utama, sehingga view yang sudah siap disembunyikan lagi. Versi 0.3.2 hanya menandai status memuat saat navigasi frame utama.
- Bug direproduksi dengan aplikasi 0.3.1 dan direktori data sementara: menambahkan iframe ke halaman WhatsApp menyembunyikan panel. Dengan DMG 0.3.2, panel tetap tampil setelah iframe ditambahkan, dan memuat ulang halaman utama menyembunyikan panel sesaat lalu menampilkannya lagi. `npm test` lulus 6 dari 6 tes.
- EZSPACE 0.3.2 dipasang ke `dist/macos` dan dibuka. WhatsApp tampil di panel Layout 1 dengan daftar obrolan, tanpa perlu memindai QR lagi.

## Panel bebas dan akun layanan

- Panel tidak lagi terikat ke Gmail. Sidebar menulis panel tujuan (**Buka di panel N**). Tanpa pilihan, layanan mengisi panel kosong, lalu panel yang menampilkan Gmail. Klik judul panel untuk memilih tujuan. Satu akun layanan hanya tampil di satu panel dan berpindah jika dibuka di panel lain. Gmail N yang sudah tampil di panel lain membuat panel bawaannya kosong.
- Sejak 0.4.0, WhatsApp, Claude, ChatGPT, dan layanan tambahan sempat punya tombol akun 1–3. Atas permintaan pengguna, semuanya kembali satu akun. Gmail tetap punya akun 1–3, dan Drive kini punya akun 1–2. Login Google tetap diblokir di dalam panel, jadi Drive 1 maupun Drive 2 belum bisa login di panel.
- Layanan satu akun memakai akun 1. Di aplikasi Mac, akun 1 memakai nama partition sejak 0.3.0, sehingga login WhatsApp yang sudah tertaut tetap berlaku. Drive 2 memakai partition akun 2 dari aplikasi Mac 0.4.0. Pembaruan ini hanya mengubah situs Vercel, jadi tidak perlu DMG baru.
- Di build web lokal (browser bawaan), sidebar menampilkan Gmail 1–3 lalu tombol tunggal Drive, WhatsApp, Claude, dan ChatGPT. Layout 3 mengisi WhatsApp lalu Claude ke panel 1 dan 2 dengan judul tanpa nomor, dan konsol bersih. `npm test` lulus 8 dari 8 tes. Pada satu putaran, tes PoC Electron sempat gagal saat menyeret pembatas panel (waktu habis 30 detik), lalu lulus pada dua putaran berikutnya.
- Setelah Drive 1–2 ditambahkan, build web lokal menampilkan Gmail 1–3, Drive 1–2, lalu tombol tunggal WhatsApp, Claude, dan ChatGPT. Membuka Drive 2 memberi judul panel **Drive 2**, dan konsol bersih. `npm test` lulus 9 dari 9 tes.
- Diuji pada 3 Desember 2026. Di build web lokal (browser bawaan), Layout 2 mengisi WhatsApp 1 lalu Claude 1 ke panel 1 dan 2. Memilih panel 2 lalu membuka ChatGPT 2 mengganti panel 2, dan WhatsApp 1 berpindah ke panel yang dipilih. Panel kosong terisi lebih dulu. Tampilan 375 px tetap rapi, dan konsol bersih.
- DMG 0.4.0 dijalankan dengan direktori data sementara dan renderer lokal yang disajikan di origin Vercel. WhatsApp 1 dan 2 tampil berdampingan dengan QR masing-masing. Partition WhatsApp 1 sama dengan nama lama, sedangkan WhatsApp 2 berbeda. `npm test` lulus 8 dari 8 tes.
- Di aplikasi Mac 0.4.0, tombol akun 3 terpotong di tepi sidebar karena kolom grid navigasi melebar mengikuti "WhatsApp" dan tiga tombolnya. Sidebar dilebarkan dari 180 ke 200 px, kolom navigasi dibatasi `minmax(0, 1fr)`, dan tombol akun menjadi 24 px. Di build web lokal, sidebar tidak lagi meluap, "WhatsApp" tampil utuh, dan nama layanan panjang terpotong dengan elipsis.

## Verifikasi 3 Desember 2026

Dijalankan untuk commit `912c6a1`, di macOS 26.6.2 x86_64 dengan Node 26.0.0, npm 11.12.1, dan Electron 45.6.0.

- `npm test` lulus 5 dari 5 tes dalam 12,8 detik:
  - impor konfigurasi Desktop app diterima dan client Web ditolak
  - OAuth desktop memakai PKCE dan menolak `state` yang salah (dengan kode palsu, tanpa akun Google)
  - panel layanan hanya menerima HTTPS dan tetap dalam ukuran jendela
  - layout memenuhi batas panel dan beralih ke profil aktif pada ukuran sempit
  - Electron memisahkan tiga sesi, mengubah layout, melepas view, dan memulihkan workspace
- Build Vite menampilkan peringatan direktif `"use client"` dari `lucide-react`. Peringatan ini tidak menggagalkan build.

## Belum diverifikasi

- Login Gmail dengan akun Google nyata, baik di demo web maupun di aplikasi Mac. Tes otomatis hanya memakai kode OAuth palsu.
- Drive, Claude, dan ChatGPT di dalam panel aplikasi Mac. WhatsApp sudah tampil dan tertaut di 0.3.2.
- Pilihan panel dan isi panel belum tersimpan setelah aplikasi ditutup.
- Login ChatGPT dengan email sampai selesai di panel aplikasi Mac. Dengan 0.4.1, login pengguna masih ditolak setelah email dimasukkan, dan situs tujuannya belum diketahui.
- Instalasi DMG ke Applications dan peluncuran pertama di Gatekeeper. Paket belum dinotariskan.
- Konfigurasi `VITE_GOOGLE_CLIENT_ID` dan versi yang sedang ter-deploy di Vercel.
- Pengukuran startup dan memori Intel, DMG arm64, EXE NSIS x64, serta minimum OS.
- URL resmi INAPSI belum dikonfirmasi.
