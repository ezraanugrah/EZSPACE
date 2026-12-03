# Strategi pengujian

## PoC Intel

1. Jalankan fixture pada loopback dengan direktori userData sementara. Fixture menyediakan dua label identitas dan cookie persisten. Pertahankan origin saat aplikasi diluncurkan ulang. Buka origin yang sama sebagai profil A dan B.
2. Set cookie dan localStorage A, lalu B. Muat ulang dua panel dan cocokkan kedua identitas serta storage. Buka profil C dan pastikan kondisinya kosong.
3. Buktikan dua panel terlihat bersamaan. Ubah rasio dengan pointer dan keyboard, resize jendela sampai batas minimum, dan ulangi pada skala tampilan host. Periksa celah, overlap, fokus, dan akses panel.
4. Restart aplikasi. Periksa identitas A/B, workspace dan rasio. Hapus A, pastikan B tetap berfungsi, dan cek data A dibersihkan.
5. Lakukan 20 siklus buat, lepas, tutup dan buka view. Cocokkan jumlah webContents aktif dan listener milik aplikasi setelah cleanup. Paksa crash satu view fixture dan periksa aksi pemulihan.
6. Simpan versi, perangkat, screenshot split, hasil per skenario, dan metrik. Gate PoC mencakup kelulusan isolasi, restart, bounds, kontrol dasar keamanan dan cleanup.

## Matriks

| Lapisan | Cakupan |
| --- | --- |
| Vitest | Schema config dan IPC, URL dan redirect, migrasi, rasio dan pembulatan, policy izin, referensi impor |
| Integrasi Electron | Permission check/request, file corrupt, penulisan terinterupsi, IPC remote ditolak, popup diblokir, data profil terpisah, dan penutupan webContents |
| Playwright | Launch Electron, alur shell, pointer dan keyboard, restart dengan userData yang sama. Pakai fixture walau akses Playwright ke WebContentsView terbatas. Verifikasi identitas melalui fixture dan cek komposisi dengan screenshot/manual. |
| Manual provider | Direct login, QR, SSO, MFA, restart, logout, reconnect, fallback OS browser. Catat versi Electron, akun uji, dan hasil tiap metode tanpa menyimpan kredensial. |
| Manual platform | Intel dahulu, kemudian Apple Silicon dan Windows. Periksa tema OS, zoom, fokus, instalasi, update, uninstall, dan perilaku offline. |

## Performa Intel

Ukur shell kosong, dua fixture, dua layanan yang disetujui, lalu empat saat layout grid tersedia. Rekam cold start sampai shell interaktif, RSS total proses, CPU idle, dan waktu respons saat resize. Calon sasaran PoC ialah shell interaktif ≤3 detik pada median lima cold starts, frame resize p95 ≤33 ms pada fixture, dan jumlah view kembali ke baseline setelah 20 siklus. Catat RAM/model bila dapat diakses. Tetapkan anggaran memori layanan nyata setelah baseline tersedia.

Rujukan otomasi. [Playwright Electron](https://playwright.dev/docs/api/class-electron) · [Vitest](https://vitest.dev/guide/)
