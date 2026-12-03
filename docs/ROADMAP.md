# Roadmap implementasi

| Tahap | Pekerjaan | Bukti untuk lanjut |
| --- | --- | --- |
| 0. Perencanaan | Periksa perangkat dan referensi, rancang arsitektur, produk, keamanan dan uji | Dokumen tersedia dan pemilik proyek menyetujui PoC |
| 1. PoC Intel | Kunci dependency, buat shell, fixture dua profil, split resize, restart, cleanup | Uji isolasi, bounds, navigasi dan lifecycle lulus di macOS x64 |
| 2. MVP | CRUD workspace/profil, launcher, katalog eksternal, navigasi, zoom, tema, backup dan restore | Alur penerimaan PRD lulus, fallback provider jelas |
| 3. Layout dan kompatibilitas | Triple, grid, Focus, suspend, notifikasi jika layak, matriks layanan | Hasil performa Intel tercatat dan tiap provider memiliki status per alur login |
| 4. Installer | DMG x64, DMG arm64 dan EXE NSIS x64. Siapkan signing dan notarization untuk distribusi | Install, launch, upgrade, uninstall, dan validasi signature di target. Push rutin dilakukan setiap update. Publikasi installer memerlukan persetujuan. |

## Risiko dan keputusan

- **Login Google**. Gunakan browser sistem sejak MVP. Studi Gmail API hanya jika UI inbox di EZSPACE menjadi kebutuhan utama.
- **Provider berubah**. Uji dengan akun uji dan simpan status per metode login. Sediakan fallback browser.
- **RAM Intel**. Tunda pembukaan view hingga diperlukan. Ukur profil aktif dan idle sebelum memilih batas cache atau waktu suspend.
- **Native view di atas UI**. Uji splitter, fokus, clipping, dan modal pada PoC. Gunakan gutter dan sembunyikan view saat modal.
- **Binary dan distribusi**. Tetapkan minimum OS setelah uji binary. Prioritaskan build tiap arsitektur di host target. Distribusi macOS membutuhkan rencana sertifikat dan notarization, Windows membutuhkan keputusan signing. [DMG macOS](https://www.electron.build/v26/docs/mac/) · [NSIS Windows](https://www.electron.build/docs/nsis/)
