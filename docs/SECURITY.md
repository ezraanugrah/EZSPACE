# Keamanan dan privasi

## Kontrol runtime

- Aktifkan `contextIsolation`, `sandbox`, dan `webSecurity`. Tetapkan `nodeIntegration: false`. Pertahankan TLS dan validasi sertifikat. Jangan aktifkan webviewTag atau preload di view remote.
- Shell lokal memakai origin aplikasi dan CSP ketat. Build produksi melarang sumber skrip eksternal. IPC dipetakan per operasi dan memvalidasi schema, panjang, ID, pengirim, dan top frame shell. Main memegang otoritas terhadap partisi, path dan akses file.
- Validasi URL awal, navigasi yang dimulai aplikasi, navigasi halaman, redirect, dan permintaan jendela baru. Izinkan HTTPS produksi dan blokir URL dengan kredensial serta skema berbahaya. Atur navigasi lintas origin melalui kebijakan preset, dengan opsi membuka URL HTTPS yang telah divalidasi melalui tindakan pengguna. Terapkan kebijakan frame secara terukur agar resource resmi penyedia tetap berfungsi. Tolak popup secara default.
- Set permission check dan request handler untuk setiap sesi. Tolak kamera, mikrofon, lokasi, akses perangkat, dan notifikasi secara default. Evaluasi opt-in per origin dan per profil untuk fitur yang memang memerlukannya. Tolak unduhan hingga ada alur save yang disetujui pengguna.
- Simpan password melalui mekanisme penyedia sendiri. Jaga konfigurasi dan log bebas cookie, token, password, dan isi email. Hindari URL sensitif dalam log dan restore. Koneksi menuju situs pilihan pengguna merupakan bagian dari operasi layanan. Telemetri dan sinkronisasi eksternal memerlukan persetujuan.
- Backup lokal memakai JSON konfigurasi berversi, dengan skema, ukuran maksimum, ID unik, dan referensi yang divalidasi. Ekspor mencakup label serta URL awal yang disaring, sehingga tetap perlu diperlakukan sebagai data pribadi. Cookie, token, storage situs, dan riwayat URL tidak ikut diekspor. Dialog impor memberi pratinjau serta konfirmasi sebelum mengganti data.

Rujukan kontrol runtime. [Checklist keamanan Electron](https://www.electronjs.org/docs/latest/tutorial/security) · [Electron Session](https://www.electronjs.org/docs/latest/api/session)

## Gmail dan autentikasi layanan

| Opsi | Dampak produk |
| --- | --- |
| Browser sistem | Jalur MVP untuk Gmail, Drive, Calendar dan login berbasis Google. Browser menangani akun, MFA, dan kebijakan organisasi. Split, zoom, serta isolasi akun internal EZSPACE berlaku untuk panel embed. |
| Gmail API native | Pertimbangkan OAuth Desktop Client, browser sistem, PKCE, state, callback loopback, dan scope minimum. UI inbox perlu dibuat sendiri. Token ditangani main dan disimpan lewat penyimpanan kredensial OS jika tersedia. Sediakan pencabutan akses. Verifikasi OAuth bisa diperlukan untuk scope sensitif atau terbatas. Penyimpanan atau pengiriman data scope terbatas melalui server dapat memicu penilaian keamanan. Kebijakan produksi Google juga dapat memerlukan homepage publik. Evaluasi biaya, pemeliharaan, dan persetujuan sebelum menambahkannya. |
| Embed Gmail Web | Otorisasi Google dalam user-agent tertanam bertentangan dengan kebijakan Google. Tetapkan browser sistem sebagai jalur operasi. |

Sesi browser sistem tidak dipindahkan ke partition EZSPACE. Hindari spoofing user-agent, impor cookie, injeksi kredensial, dan pengalihan login yang melewati kontrol penyedia. Untuk WhatsApp Web, ChatGPT, Claude, dan INAPSI, verifikasi metode login, MFA, kebijakan provider, serta perilaku logout sebelum mendukung embed. Terapkan browser sistem saat login gagal atau provider mensyaratkannya. [Kebijakan OAuth Google](https://developers.google.com/identity/protocols/oauth2/policies) · [OAuth Desktop](https://developers.google.com/identity/protocols/oauth2/native-app) · [Scope Gmail](https://developers.google.com/workspace/gmail/api/auth/scopes)
