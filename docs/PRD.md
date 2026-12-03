# Product Requirements Document

## Tujuan

Pengguna yang berulang kali berpindah akun dan jendela dapat membuka layanan, menyusun panel, dan melanjutkan pekerjaan dalam workspace yang sama setelah restart.

## Alur MVP

1. Buat, ganti nama, pilih, dan hapus workspace.
2. Tambah preset atau website HTTPS kustom, beri label profil, lalu atur urutan di sidebar. Setiap profil embed memperoleh sesi sendiri meskipun origin sama.
3. Buka layanan dalam single atau dual panel. Geser pemisah dan pilih panel aktif untuk back, forward, reload, dan zoom. Launcher memberi akses cepat dengan keyboard.
4. Tutup dan buka aplikasi untuk memulihkan workspace, panel, rasio, serta sesi web yang masih berlaku. Layanan dapat meminta login ulang.
5. Pilih Dark, Light, atau System. Ekspor dan impor konfigurasi lokal yang dapat divalidasi. Kelola penghapusan profil dan data situs melalui konfirmasi.

## Katalog layanan

| Preset | Perlakuan awal |
| --- | --- |
| Gmail, Google Drive, Google Calendar | Buka di browser sistem. Pemilihan akun mengikuti browser. |
| WhatsApp Web | Kandidat embed setelah uji QR, reconnect, dan restart. Sediakan tombol browser sistem. |
| ChatGPT, Claude | Kandidat embed setelah uji login, SSO, dan kebijakan penyedia. Sediakan tombol browser sistem. |
| INAPSI | Preset memerlukan URL resmi dari pemilik proyek. Tunda aktivasi sebelum URL dikonfirmasi. |
| Custom Website | URL HTTPS dari pengguna. Sediakan tombol browser sistem saat embed bermasalah. |

## Kriteria penerimaan

- Dua profil embed pada origin yang sama menyimpan identitas berbeda. Restart mempertahankan identitas fixture per profil, sementara profil baru dimulai kosong.
- Split dapat dipakai dengan mouse dan keyboard. Pada lebar minimum, tampilkan panel aktif dan sediakan cara mengakses panel yang lain.
- Workspace pulih setelah restart. Data konfigurasi rusak menghasilkan pesan pemulihan dan salinan cadangan tetap dapat digunakan.
- Layanan eksternal menjelaskan tempat login. Gagal memuat, crash, dan keadaan offline memberi aksi coba lagi atau buka di browser.
- Ekspor dan impor mengembalikan konfigurasi workspace. Pengguna login kembali pada instalasi baru.

## Setelah MVP

Triple, grid empat panel, Focus, penangguhan idle yang disetel berdasarkan pengukuran, dan notifikasi per layanan. Distribusi bertahap melalui DMG Intel, DMG ARM64, dan EXE NSIS Windows x64 setelah uji per platform. Gmail native memerlukan keputusan produk terpisah.
