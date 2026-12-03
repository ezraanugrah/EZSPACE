# Panduan pengembangan EZSPACE

Mulai dari README dan PROGRESS. Ikuti PRD untuk cakupan, ARCHITECTURE untuk batas proses, SECURITY untuk kontrol wajib, dan TESTING untuk bukti kelulusan. PoC Intel telah mendapat persetujuan. Konfirmasikan perluasan cakupan ke implementasi besar, deployment, publikasi di luar repo tujuan, atau perubahan sistem yang berisiko.

- Prioritaskan macOS Intel x64. Gunakan patch Electron yang masih didukung dan verifikasi binary platform sebelum mengunci dependency.
- Pisahkan UI lokal dan konten web. Main process memiliki view, sesi, navigasi, izin, file, dan validasi IPC.
- Gunakan satu partition persisten per ID profil. Uji isolasi dengan dua profil pada satu origin.
- Gunakan browser sistem untuk alur login Google. Pertimbangkan Gmail API hanya sebagai fitur terpisah dengan OAuth resmi.
- Gunakan akun uji atau fixture lokal. Laporkan platform, versi, skenario, serta hasil aktual. Tandai pengujian atau fitur yang belum berjalan.
- Simpan kode di folder proyek. Commit dan push setiap update proyek yang sudah diverifikasi ke https://github.com/ezraanugrah/EZSPACE.git. Push rutin sudah disetujui. Deployment, rilis installer, dan publikasi di luar repositori ini tetap memerlukan persetujuan.
