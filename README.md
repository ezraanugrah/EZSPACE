# EZSPACE

**Everything in One Space.**

EZSPACE adalah aplikasi desktop lokal untuk mengatur beberapa website dan akun dalam satu workspace. Target awalnya macOS Intel x64, disusul macOS Apple Silicon dan Windows x64. Layanan web tetap memerlukan koneksi ke penyedianya.

## Status

Tahap pertama berisi spesifikasi dan rancangan PoC. Kode aplikasi, dependency, installer, serta pengujian runtime menunggu tahap implementasi. Tujuan repositori untuk tahap berikutnya adalah [ezraanugrah/EZSPACE](https://github.com/ezraanugrah/EZSPACE). Setiap update proyek di-commit dan di-push ke repositori tujuan setelah verifikasi. Deployment dan rilis installer tetap memerlukan persetujuan.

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

Rekomendasi pertama adalah menguji dua profil pada satu origin lokal dan dua panel yang bisa di-resize. Gmail tersedia dalam rencana MVP sebagai peluncur ke browser sistem.
