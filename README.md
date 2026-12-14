# UM Expo — Website Promosi Universitas Negeri Malang

Frontend: HTML/CSS/JS murni (tanpa build). Backend (opsional): Node.js tanpa dependensi + SQLite.
Situs **tetap berjalan tanpa backend** (buka `index.html` langsung); backend menambah penyimpanan analitik, hasil quiz, form leads, dan panel admin.

## Struktur
```
index.html          halaman utama
css/style.css       desain sistem (warna di :root)
data/data.js        SEMUA konten (fakultas, prodi, quiz, biaya, FAQ, kontak)
data/story-assets.js aset logo UM & Cakra (Data URI bebas CORS untuk unduh Story via file://)
js/main.js          render, navigasi, jurusan, jalur, FAQ, kontak, trackEvent
js/quiz.js          quiz RIASEC + kartu hasil canvas
js/calculator.js    cek tarif resmi UKT (Gol. 1–7) & IPI Mandiri per prodi
js/interactive.js   Bandingkan 2 Prodi UM, marquee sorotan, scroll progress, confetti & spotlight kartu
assets/audio/       lagu Flashmob UM (autoplay + looping, diatur di SITE.bgm)
admin/index.html    panel admin (butuh backend)
server/server.js    API + static server + SQLite
```

## Menjalankan
- **Statis:** buka `index.html` (atau `npx serve .`). API otomatis nonaktif.
- **Dengan backend** (Node ≥ 22.5):
  ```powershell
  $env:ADMIN_PASSWORD = "ganti-password-kuat"
  npm start            # http://localhost:3000, admin di /admin/
  ```
  Data tersimpan di `server/data.db` (jangan di-commit). Tanpa `ADMIN_PASSWORD`, admin nonaktif.

## Mengedit data.js
Semua konten ada di `data/data.js`: `STATS`, `FACULTIES` (prodi via helper `prodi(nama, jenjang, [minat], dt, kuota, keketatan, ukt, ipi)`), `ADMISSION`, `UKT`, `SCHOLARSHIPS`, `CAMPUS`, `FAQ`, `IMAGES`, `UKM`, `UKM_JOIN`, `QUIZ`, `PRODI_PROFILES`.
Nilai berformat `[ISI_...]` otomatis tampil dengan penanda kuning. Lewat panel admin kamu juga bisa menimpa `STATS, FAQ, SCHOLARSHIPS, CAMPUS, SITE, ADMISSION, UKT` tanpa menyentuh file (tombol "Reset" kembali ke data.js).

**Quiz:** tiap opsi memberi bobot RIASEC (`w: {S:3}`); tiap prodi punya profil `[R,I,A,S,E,C]` skala 0–5 di `PRODI_PROFILES`. Hasil = cosine similarity, top 3.

## Mengganti warna
Ubah blok `:root` di `css/style.css` (`--c-primary`, `--c-accent`, `--f-1..8`). Warna fakultas diatur di `FACULTIES[].color` pada data.js.

## Analitik
`trackEvent(nama, params)` di `js/main.js` (default `console.log` + kirim ke `/api/events` jika backend aktif). Sambungkan ke GA/Plausible di fungsi yang sama.

## Deploy
- **Statis saja** (Netlify / GitHub Pages / Vercel): upload folder; set `API_BASE = ""` di data.js.
- **Dengan backend:** butuh hosting Node (Railway, Render, VPS). Jalankan `npm start`, set `ADMIN_PASSWORD` dan `PORT`, dan simpan `server/data.db` di volume persisten. Pasang HTTPS di depannya (reverse proxy).

## ⚠️ Status data
- **Data resmi UM (dari tabel resmi `seleksi.um.ac.id` & `bpm.um.ac.id`):**
  - 10 Fakultas & 80 Program Studi S1 & D4 lengkap beserta status **Akreditasi resmi** (`Unggul`, `A`, `Baik Sekali`, `B`, `Baik`, `Pertama`, `Terakreditasi`, `Minimum (Prodi Baru)`)
  - Daya Tampung 2026 (total **13.101 kursi**: kuota awal & kuota baru pasca-SNBP untuk SNBP, SNBT, dan Mandiri)
  - Keketatan 2025 per program studi
  - Tarif UKT Golongan 1–7 dan IPI Jalur Mandiri (IPI 1 & IPI 2) per program studi
  - Logo resmi UM (`assets/img/logo-um.png` & `assets/img/logo-um-tlu.png`)
- **Data acuan / estimasi (wajib cek ulang ke `seleksi.um.ac.id` sebelum expo):**
  - Estimasi rentang rata-rata rapor SNBP (bawah–atas) & estimasi rentang skor UTBK per prodi = **acuan belajar non-resmi** yang dikalibrasi dari keketatan & daya tampung (UM & SNPMB tidak merilis passing grade resmi)
  - Tanggal jalur masuk (acuan **2026**; sesuaikan bila ada jadwal tahun berikutnya)
  - Profil RIASEC prodi di quiz = penilaian awal minat, bukan tes psikologi resmi

## Checklist placeholder yang masih perlu diisi
- [x] Logo UM resmi (`assets/img/logo-um.png` & `assets/img/logo-um-tlu.png`) terpasang di navbar, hero mobile, footer, favicon, panel admin, dan kartu hasil quiz
- [x] Lagu Flashmob UM (`assets/audio/flashmob-um.mp3`) terpasang dengan autoplay, looping, fallback otomatis saat interaksi pertama, dan tombol kontrol melayang (volume/sumber bisa diubah di `SITE.bgm` pada `data/data.js`)
- [x] Maskot Cakra per fakultas (`assets/img/mascot-*.png`) terpasang lengkap di pojok modal daftar prodi untuk seluruh 10 fakultas S1/D4 (`FIP, FS, FMIPA, FEB, FT, FIK, FIS, FPsi, FV, FK`)
- [x] Maskot utama **Cakra** (`assets/img/cakra-{welcome,quiz,guide,wave}.webp`) hadir dengan 4 pose lucu & interaktif di Hero, Quiz (bereaksi tiap soal & merayakan hasil), FAQ (bereaksi saat pertanyaan dibuka), dan Footer (teks & pose diatur di `CAKRA` pada `data/data.js`)
- [x] Daya tampung 2026, keketatan 2025, akreditasi prodi (BPM UM), **prospek karier 80 prodi**, estimasi rapor SNBP & skor UTBK, UKT (Gol. 1–7), **panduan penentuan & banding UKT**, & IPI Mandiri untuk seluruh 80 prodi S1 & D4
- [x] Kontak & kanal resmi UM lengkap (Helpdesk WA Seleksi UM, email `seleksi@um.ac.id` & `humas@um.ac.id`, situs, Instagram, TikTok, YouTube, serta peta interaktif Google Maps 3 lokasi kampus UM — tanpa form kontak pribadi/stan)
- [ ] Jadwal & syarat SNBP/SNBT/Mandiri tahun berjalan (jika berbeda dari acuan 2026)
- [ ] Informasi asrama mahasiswa (jika ingin rincian harga/kuota terbaru)
- [ ] Foto kegiatan mahasiswa asli (galeri sekarang 6 foto asli kampus UM dari Wikimedia Commons; gambar bidang UKM berupa ilustrasi di `assets/img/ukm-*.jpg`)

## Kredit foto (Wikimedia Commons)
- kampus-udara.jpg — Universitas Negeri Malang, CC BY-SA 4.0 (Gedung Graha Rektorat & Kampus 1 UM)
- rektorat-um.jpg — pujiati, CC BY-SA 4.0 (Gedung Fakultas Kedokteran UM / eks Rektorat A1)
- graha-cakrawala.jpg — Handoko, CC BY-SA 4.0 (Graha Cakrawala UM)
- gerbang-semarang.jpg — pujiati, CC BY-SA 4.0 (Gerbang Jl. Semarang UM)
- gedung-fisika-fmipa.jpg — Habibahkhusnabaihaqi, CC0 (Sudut Hijau FMIPA UM)
- ekonomi-um.jpg — pujiati, CC BY-SA 4.0 (Gedung Perkuliahan FEB UM)
Kredit tampil di situs; pertahankan jika foto dipakai.
