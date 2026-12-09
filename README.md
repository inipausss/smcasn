# Simulasi SKD CASN

Simulasi CAT Seleksi Kompetensi Dasar (TWK, TIU, TKP) untuk web dan Android. Offline, tanpa server.

- Bank 220 soal; soal yang jarang keluar didahulukan
- Tryout 110 soal / 100 menit atau tanpa batas waktu, dengan ambang batas formasi umum (TWK 65, TIU 80, TKP 166; KepmenPANRB 674/2026 menurut pemberitaan)
- Latihan per bidang dan subtopik, plus latih ulang soal yang salah
- Filter pembahasan: salah, ragu-ragu, kosong
- Bisa diinstal dari browser (PWA) dan jalan offline
- Simpan otomatis, riwayat, analisis subtopik, pembahasan
- Tampilan gaya aplikasi mobile, mode terang/gelap

## Web

Online: https://inipausss.github.io/smcasn/ (GitHub Pages: Deploy from a branch, `main` / root). Offline: buka `web/index.html` di browser.

## Android

APK dibuat otomatis: tab **Actions** → run **APK** terbaru → unduh `SimulasiSKD-apk`. Atau buka folder `android/` di Android Studio.

APK ini memuat isi `web/` di dalam WebView, jadi perubahan tampilan cukup di satu tempat.

## Menambah soal

Edit `web/soal.js`, lalu jalankan `node test.js` (angka jumlah soal di tes ikut disesuaikan).

Soal ditulis khusus untuk proyek ini dan bukan soal resmi BKN. Font Plus Jakarta Sans berlisensi OFL (`web/OFL.txt`).
