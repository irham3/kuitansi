# Langkah pemilik (hanya Anda yang bisa)

Dana asli. Pakai dompet baru khusus lomba.

| Paling lambat | Langkah |
| --- | --- |
| 28 Des 2026 | Siapkan dompet payer (0,045 BNB) dan dompet payee (0,002 BNB). |
| 28 Des 2026 | `npm run dev`, buat invoice di dompet payee, lalu dari dompet payer: daftar, deposit 0,02 BNB. Persetujuan ASP bisa sampai 7 hari. Batas aman terakhir: 2 Jan 2027. |
| 6 Jan 2027 | Uji di mainnet: bayar invoice lewat relayer, unduh kuitansi, verifikasi, withdraw lewat relayer. Ini jalur yang belum pernah diuji. Laporkan error kalau ada. |
| 6 Jan 2027 | Buat repo GitHub publik, push, deploy `dist/` ke hosting statis (`npm run build`). |
| 10 Jan 2027 | Rekam video sesuai `docs/video-script.md`, buat post X. |
| 14 Jan 2027 | Submit 4 link di HackQuest (teks di `docs/submission.md`). |

Kalau deposit ditolak atau tidak disetujui: dana bisa ditarik kembali (ragequit) ke dompet asal lewat aplikasi resmi Privacy Pools.
