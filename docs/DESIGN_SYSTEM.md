# Midnight Purple

Referensi visual `layout.svg` 360 × 230 memperlihatkan sidebar gelap, item aktif ungu, judul workspace, kontrol layout, dan tiga kolom berheader. Label akun Gmail adalah contoh visual. Gunakan proporsi dan hierarkinya sebagai panduan, dengan ukuran desktop dan kontrol asli OS.

| Token | Dark | Light usulan |
| --- | --- | --- |
| Primary | #8B5CF6 | #6D28D9 |
| Secondary | #A78BFA | #5B21B6 |
| Background | #0F0F14 | #FAFAFC |
| Sidebar | #17171F | #F0EEF5 |
| Surface | #20202B | #FFFFFF |
| Border | #30303D | #D2CDDB |
| Primary Text | #F4F4F5 | #181622 |
| Secondary Text | #A1A1AA | #595663 |

Pakai Inter yang dibundel lokal dan Lucide Icons. Gunakan skala spacing 4/8/12/16/24, radius 6–10, ikon 16–20 DIP dan target kontrol 32 DIP atau lebih. Dark menjadi default. System mengikuti perubahan tema OS. Tema diterapkan pada shell dan placeholder. Website mengatur tampilan kontennya sendiri.

## Layout

| Mode | Susunan |
| --- | --- |
| Single | Satu panel penuh |
| Dual | Dua kolom dengan gutter dan rasio tersimpan |
| Triple | Tiga kolom mengikuti referensi |
| Grid | Empat panel 2 × 2 |
| Focus | Tampilkan panel aktif penuh dan pulihkan susunan sebelumnya saat keluar |

Mulai dengan sidebar 200 DIP dan lebar konten minimum 320 DIP per panel. Bila ruang tidak cukup, tampilkan panel aktif dengan pilihan panel lain. Judul panel menampilkan label profil, status, serta akses browser eksternal bila relevan. Shortcut usulan Cmd/Ctrl+K untuk launcher dan Cmd/Ctrl+R untuk reload panel aktif. Dukung drag, separator dengan tombol panah, fokus yang terlihat, dan label aksesibel. Verifikasi kontras teks minimal 4,5:1 untuk teks biasa dan indikator fokus/komponen minimal 3:1 terhadap warna yang bersebelahan.
