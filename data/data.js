/* ==========================================================
   data/data.js — SEMUA konten yang bisa berubah ada di sini.
   Edit nilai di bawah tanpa menyentuh logika (js/*.js).

   SUMBER DATA RESMI (diunggah dari seleksi.um.ac.id):
   - Daya Tampung 2026 (kuota awal & kuota baru pasca-SNBP) & Keketatan 2025 (80 prodi S1 & D4)
   - Tarif UKT Golongan 1–7 & IPI Jalur Mandiri (IPI 1 & IPI 2) per program studi
   Data non-tabel (jadwal tahun berjalan, biaya hidup Malang, info stan) tetap diberi label jelas.
   Placeholder format [ISI_...] = perlu diisi manual sebelum expo.
   ========================================================== */

const PH = "Cek portal resmi SNPMB / UM";
const OFFICIAL = { site: "https://um.ac.id", pmb: "https://seleksi.um.ac.id", kip: "https://kip-kuliah.kemdiktisaintek.go.id" };

const SITE = {
  name: "UM Expo",
  university: "Universitas Negeri Malang",
  hero: {
    title: "Temukan Jalurmu di UM",
    subtitle:
      "Pengen kuliah di kampus negeri berakreditasi Unggul dengan hawa sejuk Kota Malang? Yuk kenalan sama 80 prodi S1 & D4 Universitas Negeri Malang, cek daya tampung dan UKT, coba quiz jurusan, sampai bikin KTM calon maba 2027!",
    imageLabel: "Foto Kampus Universitas Negeri Malang",
    ctaPrimary: { label: "Mulai Quiz", href: "#quiz" },
    ctaSecondary: { label: "Lihat Jurusan", href: "#jurusan" },
  },
  bgm: {
    src: "assets/audio/flashmob-um.mp3",
    title: "Flashmob UM",
    volume: 0.45,
  },
  lastUpdated: "13 Desember 2026 (Daya Tampung 2026, Keketatan 2025, UKT & IPI resmi UM)",
};

/* Maskot resmi UM: Cakra — pose & dialog interaktif (bisa diubah teks/gambarnya di sini) */
const CAKRA = {
  poses: {
    welcome: "assets/img/cakra-welcome.webp",
    quiz:    "assets/img/cakra-quiz.webp",
    guide:   "assets/img/cakra-guide.webp",
    wave:    "assets/img/cakra-wave.webp",
  },
  heroQuotes: [
    "Halo! Aku Cakra, yuk kenalan sama UM!",
    "Yuk gabung jadi maba UM angkatan 2027! Cek 80 prodinya di sini!",
    "Jalur SNBP & SNBT di UM bebas uang pangkal (IPI) lho!",
    "Siap pakai almamater biru UM di sejuknya Kota Malang?",
    "Coba quiz minat jurusan & bikin KTM calon maba UM di bawah yuk!",
  ],
  quizSteps: [
    "Pilihan pertama keren! Lanjut yuk~",
    "Ooh, ruang praktik pilihanmu seru banget!",
    "Sip, Cakra catat arah jalur kuliahmu ya~",
    "Keren! Cakra makin kenal kekuatan belajarmu!",
    "Asyik, hobi weekend-mu bikin makin jelas!",
    "Setengah jalan! Peranmu di tim mantap nih~",
    "Noted! Cakra sesuaikan sama kenyamananmu ya!",
    "Pilihan yang bermakna banget, gas lanjut!",
    "Cakra mulai mengerucutkan 80 prodi UM nih!",
    "Bentar lagi ketemu! Gaya komunikasimu unik!",
    "Satu soal terakhir, siap lihat hasilnya?",
  ],
  quizStart: "Bingung pilih jurusan? Jawab 12 soal santai bareng Cakra yuk!",
  quizDone:  "Yeay ketemu! Ini Top 3 prodi UM paling nyambung buat kamu!",
  faqDefault: "Penasaran soal kuliah di UM? Klik pertanyaannya, Cakra siap bantu!",
  faqReplies: [
    "Tenang! Banyak banget prodi non-kependidikan di UM kok!",
    "Bisa dong! Lulusan SMK & SMA punya peluang yang sama di UM!",
    "Gratis IPI! Di jalur SNBP & SNBT kamu cukup bayar UKT saja!",
    "Malang terkenal sejuk, ramah mahasiswa, dan pilihan makannya beragam!",
    "Ada 7 golongan UKT mulai Rp500 rb & KIP Kuliah biar kuliah tetap tenang!",
    "Banyak prodi bisa lintas jurusan kok, tinggal cek aturan SNPMB & Mandiri!",
    "Sertifikat lomba, Tahfidz, sampai pengurus OSIS punya jalur khusus di Mandiri UM!",
    "Di UM bisa ikut pertukaran ke luar negeri sampai magang/proyek tugas akhir juga lho!",
  ],
  footerQuotes: [
    "Sampai ketemu di Kampus UM angkatan 2027 ya! ✦",
    "Semangat pejuang PTN 2027! Cakra tunggu kamu di Malang!",
    "Yuk wujudkan targetmu kuliah di UM bareng ribuan maba lainnya!",
    "Jangan lupa unduh poster Quiz & KTM Virtualmu buat Story!",
  ],
  facultyActs: {
    fip:   { action: "Mengajar & Ide Cemerlang",   line: "Siap jadi pendidik keren era digital? Di FIP UM ada PGSD, PAUD, BK, Teknologi Pendidikan, sampai Manajemen Pendidikan!" },
    fs:    { action: "Melukis, Musik & Bahasa",    line: "Suka desain, seni, atau bahasa dunia? Di Fakultas Sastra UM ada DKV, Seni Rupa & Pertunjukan, hingga 5 prodi bahasa!" },
    fmipa: { action: "Eksperimen Lab & Atom",      line: "Penasaran gimana alam bekerja? Di FMIPA UM kita ngulik Matematika, Aktuaria, Fisika, Kimia, Bioteknologi, sampai Gizi!" },
    feb:   { action: "Analisis Bisnis & Keuangan", line: "Punya jiwa bisnis atau teliti urusan angka? Di FEB UM ada Manajemen, Akuntansi, Ekonomi Pembangunan, & Bisnis!" },
    ft:    { action: "Rekayasa Mesin & Coding",    line: "Siap bikin inovasi nyata? Di FT UM ada Informatika, Teknik Mesin, Elektro, Sipil, Arsitektur, sampai Semeru Team!" },
    fik:   { action: "Latihan & Sport Science",    line: "Aktif bergerak dan peduli kebugaran? Di FIK UM ada PJKR, Ilmu Keolahragaan, Kepelatihan, hingga Kesehatan Masyarakat!" },
    fis:   { action: "Hukum, Peta & Siaran Media", line: "Kritis soal hukum, media, sosial, atau wisata? FIS UM rumah buat Hukum, Ilmu Komunikasi, Geografi, Sejarah, & Pariwisata!" },
    fpsi:  { action: "Empati & Kesehatan Mental",  line: "Peka memahami pikiran dan perasaan orang? Fakultas Psikologi UM siap membekalimu di bidang psikologi, konseling, & SDM!" },
    fv:    { action: "Praktik Lapangan & Karya",   line: "Pengen kuliah porsi praktik besar biar cepat siap kerja? Fakultas Vokasi UM punya 11 prodi Sarjana Terapan (D4)!" },
    fk:    { action: "Cek Detak Jantung & Pasien", line: "Siap mengabdi di dunia kesehatan? Di FK UM kamu bisa kenalan sama Kedokteran, Keperawatan, dan Kebidanan!" },
  },
  companion: [
    { sec: "video-profil", tag: "Profil UM",          msg: "Tonton video profil UM dulu yuk, biar makin kebayang suasana kampusnya!", cta: "Tonton video", href: "#video-profil" },
    { sec: "lokasi",       tag: "3 Kampus UM",        msg: "UM punya 3 lokasi kampus: Jl. Semarang, Sawojajar Malang, dan Kota Blitar!", cta: "Cek peta", href: "#lokasi" },
    { sec: "prestasi",     tag: "Prestasi Dunia",     msg: "Tahu nggak? Semeru Team UM juara 1 Shell Eco-marathon Qatar & 8x juara KMHE!", cta: "Lihat prestasi", href: "#prestasi" },
    { sec: "jurusan",      tag: "80 Prodi UM",        msg: "Klik fakultas buat lihat animasi Cakra tiap fakultas, mapel SNBP, & portofolio!", cta: "Cek peluang", action: "open-finder" },
    { sec: "quiz",         tag: "Quiz 12 Soal",       msg: "Bingung pilih dari 80 prodi? Coba Quiz 12 soal biar langsung dapat poster hasilnya!", cta: "Mulai quiz", action: "open-quiz" },
    { sec: "daftar",       tag: "Bebas Uang Pangkal", msg: "Kabar baik: jalur SNBP & SNBT di UM bebas IPI (uang pangkal), cukup UKT aja!", cta: "Cek UKT", href: "#biaya" },
    { sec: "biaya",        tag: "UKT & Beasiswa",     msg: "UKT UM dibagi 7 golongan mulai Rp500 rb/smt, plus ada KIP Kuliah & beasiswa!", cta: "Hitung UKT", href: "#biaya" },
    { sec: "kampus",       tag: "Suasana & UKM",      msg: "Di UM ada puluhan UKM seru dari riset, seni, olahraga, sampai pecinta alam!", cta: "Lihat UKM", href: "#kampus" },
    { sec: "faq",          tag: "Tanya Cakra",        msg: "Masih ragu soal lintas jurusan, SMK, atau kelas internasional? Cek FAQ di sini!", cta: "Baca FAQ", href: "#faq" },
    { sec: "kontak",       tag: "Kanal Resmi",        msg: "Siap daftar UM? Cek langsung portal seleksi & akun resmi UM di sini ya!", cta: "Ke beranda", href: "#beranda" },
  ],
};

const NAV = [
  { id: "beranda", label: "Beranda", icon: "home" },
  { id: "jurusan", label: "Jurusan", icon: "book" },
  { id: "quiz",    label: "Quiz",    icon: "spark" },
  { id: "daftar",  label: "Daftar",  icon: "path" },
  { id: "kontak",  label: "Kontak",  icon: "chat" },
];

/* Strip angka. value null = tampil placeholder */
const STATS = [
  { label: "Fakultas",              value: 10,    suffix: "",  icon: "building" },
  { label: "Prodi S1 & D4",         value: 80,    suffix: "",  icon: "book" },
  { label: "Daya Tampung 2026",     value: 13101, suffix: "",  icon: "award" },
  { label: "Mahasiswa aktif",       value: 40000, suffix: "+", icon: "users" },
];
const ACCREDITATION = "Akreditasi institusi: Unggul (BAN-PT, berlaku hingga 6 Mei 2030)";

/* Filter minat */
const INTERESTS = [
  { id: "pendidikan", label: "Pendidikan" }, { id: "teknologi", label: "Teknologi" },
  { id: "sains", label: "Sains" },           { id: "kesehatan", label: "Kesehatan" },
  { id: "sosial", label: "Sosial" },         { id: "bahasa", label: "Bahasa" },
  { id: "seni", label: "Seni" },             { id: "olahraga", label: "Olahraga" },
  { id: "bisnis", label: "Bisnis" },
];

/* Helper ringkas:
   prodi(nama, jenjang, [minat], dt2026, [snbp, snbpBaru, snbt, snbtBaru, mandiri, mandiriBaru],
         keketatan2025, [ukt1..7 dalam ribu], [ipi1, ipi2 dalam ribu], aliasPencarian) */
const prodi = (n, lvl, tags, dt, q, ketat, uktK, ipiK, alias = "") => ({
  id: (lvl + "-" + n).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
  n, lvl, tags, alias,
  cap: { dt, snbp: q[0], snbpBaru: q[1], snbt: q[2], snbtBaru: q[3], mandiri: q[4], mandiriBaru: q[5] },
  ketat,
  ukt: uktK.map((v) => v * 1000),
  ipi: ipiK.map((v) => v * 1000),
});

/* Daftar lengkap 10 Fakultas & 80 Prodi S1/D4 UM (data resmi Daya Tampung 2026, Keketatan 2025, UKT & IPI) */
const FACULTIES = [
  { id: "fip", name: "Fakultas Ilmu Pendidikan", short: "FIP", color: "#FFFFFF", bg: ["#FFFFFF", "#EBF1FC"], onBg: "#0B2559", ink: "#0B3C8C", flag: "Putih", light: true, mascot: "assets/img/mascot-fip.png",
    blurb: "Calon guru SD, PAUD, konselor, manajemen & teknologi pendidikan.",
    prodi: [
      prodi("Bimbingan dan Konseling", "S1", ["pendidikan", "sosial"], 215, [60, 59, 70, 71, 85, 85], 10.9, [500, 1000, 3500, 4250, 4750, 5250, 5750], [20000, 25000], "BK"),
      prodi("Teknologi Pendidikan", "S1", ["pendidikan", "teknologi"], 205, [62, 60, 70, 72, 73, 73], 26.8, [500, 1000, 3500, 4250, 4750, 5250, 5750], [20000, 25000], "TEP"),
      prodi("Manajemen Pendidikan", "S1", ["pendidikan", "bisnis"], 210, [59, 49, 74, 84, 77, 77], 21.0, [500, 1000, 3500, 4250, 4750, 5250, 5750], [20000, 25000], "AP"),
      prodi("Pendidikan Nonformal", "S1", ["pendidikan", "sosial"], 180, [76, 36, 71, 111, 33, 33], 47.8, [500, 1000, 3500, 4250, 4750, 5250, 5750], [20000, 25000], "PLS Non Formal"),
      prodi("Pendidikan Guru Sekolah Dasar", "S1", ["pendidikan"], 435, [118, 112, 140, 146, 177, 177], 12.2, [500, 1000, 3500, 4250, 4750, 5250, 5750], [20000, 25000], "PGSD"),
      prodi("Pendidikan Guru Pendidikan Anak Usia Dini", "S1", ["pendidikan"], 160, [65, 50, 60, 75, 35, 35], 26.7, [500, 1000, 3500, 4250, 4750, 5250, 5750], [20000, 25000], "PGPAUD PAUD"),
      prodi("Pendidikan Khusus", "S1", ["pendidikan", "sosial"], 155, [55, 51, 58, 62, 42, 42], 29.3, [500, 1000, 3500, 4250, 4750, 5250, 5750], [20000, 25000], "PLB"),
    ] },

  { id: "fs", name: "Fakultas Sastra", short: "FS", color: "#FFF100", bg: ["#FFF100", "#FFE247"], onBg: "#10203F", ink: "#8A6B00", flag: "Kuning", light: true, mascot: "assets/img/mascot-fs.png",
    blurb: "Bahasa Indonesia & asing, sastra, perpustakaan, seni, dan desain.",
    prodi: [
      prodi("Pendidikan Bahasa, Sastra Indonesia dan Daerah", "S1", ["bahasa", "pendidikan"], 195, [55, 53, 63, 65, 77, 77], 14.0, [500, 1000, 3500, 4250, 4750, 5250, 5500], [22000, 27000], "PBSID"),
      prodi("Bahasa dan Sastra Indonesia", "S1", ["bahasa"], 160, [45, 41, 56, 60, 59, 59], 16.2, [500, 1000, 3500, 4250, 4650, 5050, 5500], [18000, 23000], "Sastra Indonesia"),
      prodi("Ilmu Perpustakaan", "S1", ["sosial", "bahasa"], 155, [47, 46, 50, 51, 58, 58], 17.7, [500, 1000, 3500, 4250, 4700, 5150, 5400], [17000, 22000]),
      prodi("Pendidikan Bahasa Inggris", "S1", ["bahasa", "pendidikan"], 175, [46, 45, 55, 56, 74, 74], 11.2, [500, 1000, 3500, 4250, 4750, 5400, 5700], [23000, 28000]),
      prodi("Bahasa dan Sastra Inggris", "S1", ["bahasa"], 145, [40, 38, 46, 48, 59, 59], 8.0, [500, 1000, 3500, 4250, 4750, 5250, 5700], [22000, 27000], "Sastra Inggris"),
      prodi("Pendidikan Bahasa Arab", "S1", ["bahasa", "pendidikan"], 180, [72, 61, 74, 85, 34, 34], 21.3, [500, 1000, 3500, 4250, 4500, 5000, 5400], [18000, 23000]),
      prodi("Pendidikan Bahasa Jerman", "S1", ["bahasa", "pendidikan"], 120, [42, 38, 42, 46, 36, 36], 30.2, [500, 1000, 3500, 4250, 4750, 5250, 5500], [18000, 23000]),
      prodi("Pendidikan Bahasa Mandarin", "S1", ["bahasa", "pendidikan"], 100, [36, 34, 36, 38, 28, 28], 20.2, [500, 1000, 3500, 4250, 4750, 5250, 5500], [18000, 23000]),
      prodi("Pendidikan Seni Rupa", "S1", ["seni", "pendidikan"], 140, [55, 53, 55, 57, 30, 30], 25.8, [500, 1000, 3500, 4250, 4750, 5250, 5700], [22000, 27000]),
      prodi("Pendidikan Seni Pertunjukan", "S1", ["seni", "pendidikan"], 160, [58, 58, 58, 58, 44, 44], 40.9, [500, 1000, 3500, 4250, 4750, 5350, 5700], [22000, 27000], "Tari Musik"),
      prodi("Desain Komunikasi Visual", "S1", ["seni", "teknologi"], 215, [52, 52, 72, 72, 91, 91], 11.3, [500, 1000, 3500, 4250, 4750, 5400, 5800], [25000, 30000], "DKV"),
    ] },

  { id: "fmipa", name: "Fakultas Matematika dan IPA", short: "FMIPA", color: "#00A551", bg: ["#00A551", "#25C76F"], onBg: "#042111", ink: "#007539", flag: "Hijau", light: true, mascot: "assets/img/mascot-fmipa.png",
    blurb: "Matematika, aktuaria, sains murni, bioteknologi, gizi, dan pendidikan IPA.",
    prodi: [
      prodi("Pendidikan Matematika", "S1", ["sains", "pendidikan"], 220, [80, 79, 86, 87, 54, 54], 21.1, [500, 1000, 3500, 4250, 4750, 5250, 5750], [25000, 30000]),
      prodi("Matematika", "S1", ["sains"], 200, [78, 73, 76, 81, 46, 46], 23.8, [500, 1000, 3500, 4250, 4750, 5400, 6000], [25000, 30000]),
      prodi("Sains Aktuaria", "S1", ["sains", "bisnis"], 120, [42, 42, 40, 40, 38, 38], 25.9, [500, 1000, 3500, 4250, 5500, 7050, 8600], [25000, 30000]),
      prodi("Pendidikan Fisika", "S1", ["sains", "pendidikan"], 180, [76, 65, 71, 82, 33, 33], 40.4, [500, 1000, 3500, 4250, 4750, 5250, 5750], [22500, 27500]),
      prodi("Fisika", "S1", ["sains"], 180, [76, 57, 71, 90, 33, 33], 36.2, [500, 1000, 3500, 4250, 4750, 5400, 6000], [22500, 27500]),
      prodi("Pendidikan Kimia", "S1", ["sains", "pendidikan"], 168, [71, 69, 66, 68, 31, 31], 25.4, [500, 1000, 3500, 4250, 4750, 5250, 5750], [25000, 30000]),
      prodi("Kimia", "S1", ["sains"], 168, [51, 49, 59, 61, 58, 58], 20.7, [500, 1000, 3500, 4250, 4750, 5400, 6000], [25000, 30000]),
      prodi("Pendidikan Biologi", "S1", ["sains", "pendidikan"], 130, [46, 46, 50, 50, 34, 34], 14.1, [500, 1000, 3500, 4250, 4750, 5250, 5750], [25000, 30000]),
      prodi("Biologi", "S1", ["sains"], 130, [37, 36, 46, 47, 47, 47], 15.1, [500, 1000, 3500, 4250, 4750, 5400, 6000], [25000, 30000]),
      prodi("Bioteknologi", "S1", ["sains", "teknologi"], 85, [24, 25, 27, 27, 34, 33], 5.6, [500, 1000, 3500, 4250, 4750, 5400, 6000], [25000, 30000]),
      prodi("Gizi", "S1", ["sains", "kesehatan"], 95, [26, 25, 31, 32, 38, 38], 3.9, [500, 1000, 3500, 4250, 5000, 5750, 7000], [22500, 27500], "Ilmu Gizi"),
      prodi("Pendidikan Ilmu Pengetahuan Alam", "S1", ["sains", "pendidikan"], 220, [75, 69, 80, 86, 65, 65], 16.1, [500, 1000, 3500, 4250, 4500, 5000, 5250], [22500, 27500], "Pendidikan IPA"),
    ] },

  { id: "feb", name: "Fakultas Ekonomi dan Bisnis", short: "FEB", color: "#477EBB", bg: ["#3B6FA8", "#234A78"], onBg: "#FFFFFF", ink: "#2A5D96", flag: "Biru", mascot: "assets/img/mascot-feb.png",
    blurb: "Manajemen, akuntansi, ekonomi pembangunan, bisnis, dan pendidikan ekonomi.",
    prodi: [
      prodi("Pendidikan Bisnis", "S1", ["bisnis", "pendidikan"], 120, [42, 39, 42, 45, 36, 36], 23.0, [500, 1000, 3500, 4250, 4750, 5250, 5750], [22000, 27000], "Tata Niaga"),
      prodi("Pendidikan Administrasi Perkantoran", "S1", ["bisnis", "pendidikan"], 175, [49, 48, 56, 57, 70, 70], 11.8, [500, 1000, 3500, 4250, 4750, 5250, 5750], [24500, 29500], "ADP"),
      prodi("Manajemen", "S1", ["bisnis"], 335, [81, 75, 105, 111, 149, 149], 6.2, [500, 1000, 3500, 4250, 5000, 5850, 6500], [27500, 32500]),
      prodi("Pendidikan Akuntansi", "S1", ["bisnis", "pendidikan"], 140, [41, 41, 48, 48, 51, 51], 22.1, [500, 1000, 3500, 4250, 4750, 5250, 5750], [24500, 29500]),
      prodi("Akuntansi", "S1", ["bisnis"], 295, [68, 68, 94, 94, 133, 133], 8.6, [500, 1000, 3500, 4250, 5000, 6000, 6950], [27500, 32500]),
      prodi("Pendidikan Ekonomi", "S1", ["bisnis", "pendidikan"], 160, [45, 42, 56, 59, 59, 59], 18.4, [500, 1000, 3500, 4250, 4750, 5250, 5750], [24500, 29500]),
      prodi("Ekonomi Pembangunan", "S1", ["bisnis", "sosial"], 205, [52, 48, 65, 69, 88, 88], 9.8, [500, 1000, 3500, 4250, 5000, 5850, 6750], [27500, 32500], "EKP"),
    ] },

  { id: "ft", name: "Fakultas Teknik", short: "FT", color: "#EC1F25", bg: ["#D9191F", "#9E0E13"], onBg: "#FFFFFF", ink: "#C4141A", flag: "Merah", mascot: "assets/img/mascot-ft.png",
    blurb: "Rekayasa, informatika, arsitektur, tata boga/busana, dan pendidikan teknik.",
    prodi: [
      prodi("Pendidikan Teknik Mesin", "S1", ["teknologi", "pendidikan"], 160, [55, 53, 66, 68, 39, 39], 34.4, [500, 1000, 3500, 4250, 4500, 5500, 6000], [25000, 30000], "PTM"),
      prodi("Pendidikan Teknik Otomotif", "S1", ["teknologi", "pendidikan"], 140, [55, 48, 55, 62, 30, 30], 28.1, [500, 1000, 3500, 4250, 4500, 5500, 6000], [25000, 30000], "PTO"),
      prodi("Teknik Mesin", "S1", ["teknologi"], 135, [35, 34, 43, 44, 57, 57], 6.3, [500, 1000, 3500, 4250, 4500, 6000, 7000], [30000, 35000]),
      prodi("Teknik Industri", "S1", ["teknologi", "bisnis"], 135, [35, 34, 43, 44, 57, 57], 4.3, [500, 1000, 3500, 4250, 4500, 6000, 7500], [30000, 35000]),
      prodi("Pendidikan Teknik Bangunan", "S1", ["teknologi", "pendidikan"], 140, [48, 43, 54, 59, 38, 38], 37.1, [500, 1000, 3500, 4250, 4500, 5500, 6000], [25000, 30000], "PTB"),
      prodi("Teknik Sipil", "S1", ["teknologi"], 165, [44, 42, 52, 54, 69, 69], 6.8, [500, 1000, 3500, 4250, 4500, 6000, 7500], [30000, 35000]),
      prodi("Arsitektur", "S1", ["teknologi", "seni"], 95, [25, 24, 33, 34, 37, 37], 8.6, [500, 1000, 3500, 4250, 5200, 6600, 8000], [30000, 35000]),
      prodi("Teknik Lingkungan", "S1", ["teknologi", "sains"], 80, [23, 22, 26, 27, 31, 31], 5.5, [500, 1000, 3500, 4250, 5200, 6600, 8000], [30000, 35000]),
      prodi("Pendidikan Teknik Informatika", "S1", ["teknologi", "pendidikan"], 120, [34, 29, 42, 47, 44, 44], 14.4, [500, 1000, 3500, 4250, 4500, 5500, 6500], [25000, 30000], "PTI"),
      prodi("Pendidikan Teknik Elektro", "S1", ["teknologi", "pendidikan"], 120, [42, 40, 42, 44, 36, 36], 31.6, [500, 1000, 3500, 4250, 4500, 5500, 6500], [25000, 30000], "PTE"),
      prodi("Teknik Informatika", "S1", ["teknologi"], 135, [32, 32, 43, 43, 60, 60], 3.5, [500, 1000, 3500, 4250, 4500, 6000, 7500], [30000, 35000], "TI IT"),
      prodi("Teknik Elektro", "S1", ["teknologi"], 135, [38, 38, 43, 43, 54, 54], 7.4, [500, 1000, 3500, 4250, 4500, 6000, 7500], [30000, 35000]),
      prodi("Pendidikan Tata Boga", "S1", ["pendidikan", "seni"], 120, [34, 32, 42, 44, 44, 44], 11.9, [500, 1000, 3500, 4250, 4500, 5500, 6000], [25000, 30000], "Kuliner"),
      prodi("Pendidikan Tata Busana", "S1", ["pendidikan", "seni"], 120, [38, 36, 44, 46, 38, 38], 13.8, [500, 1000, 3500, 4250, 4500, 5500, 6000], [25000, 30000], "Fashion"),
    ] },

  { id: "fik", name: "Fakultas Ilmu Keolahragaan", short: "FIK", color: "#50B6E7", bg: ["#50B6E7", "#80D2F7"], onBg: "#07223B", ink: "#0D6EA0", flag: "Biru Muda", light: true, mascot: "assets/img/mascot-fik.png",
    blurb: "Pendidikan jasmani, kepelatihan, ilmu olahraga, dan kesehatan masyarakat.",
    prodi: [
      prodi("Pendidikan Jasmani, Kesehatan dan Rekreasi", "S1", ["olahraga", "pendidikan"], 280, [79, 78, 90, 91, 111, 111], 19.6, [500, 1000, 3500, 4250, 5000, 5500, 5750], [22500, 27500], "PJKR"),
      prodi("Kesehatan Masyarakat", "S1", ["kesehatan", "sosial"], 415, [110, 109, 130, 131, 175, 175], 9.0, [500, 1000, 3500, 4250, 5000, 6000, 6500], [25000, 30000], "IKM Kesmas"),
      prodi("Ilmu Keolahragaan", "S1", ["olahraga", "sains"], 180, [56, 54, 60, 62, 64, 64], 26.0, [500, 1000, 3500, 4250, 5000, 5500, 6000], [22500, 27500], "IKOR"),
      prodi("Pendidikan Kepelatihan Olahraga", "S1", ["olahraga", "pendidikan"], 200, [56, 53, 66, 69, 78, 78], 20.7, [500, 1000, 3500, 4250, 5000, 5500, 5750], [22500, 27500], "PKO"),
    ] },

  { id: "fis", name: "Fakultas Ilmu Sosial", short: "FIS", color: "#A1248F", bg: ["#A1248F", "#6E1261"], onBg: "#FFFFFF", ink: "#8A1B7A", flag: "Ungu", mascot: "assets/img/mascot-fis.png",
    blurb: "Hukum, ilmu komunikasi, pariwisata, geografi, sejarah, sosiologi, dan PPKn.",
    prodi: [
      prodi("Pendidikan Pancasila dan Kewarganegaraan", "S1", ["sosial", "pendidikan"], 205, [66, 65, 82, 83, 57, 57], 21.3, [500, 1000, 3500, 4250, 4500, 5250, 5750], [17500, 22500], "PPKn"),
      prodi("Hukum", "S1", ["sosial"], 200, [47, 43, 63, 67, 90, 90], 8.2, [500, 1000, 3500, 4250, 5200, 6600, 8000], [30000, 35000], "Ilmu Hukum"),
      prodi("Pendidikan Geografi", "S1", ["sosial", "pendidikan", "sains"], 205, [68, 63, 72, 77, 65, 65], 25.1, [500, 1000, 3500, 4250, 4750, 5250, 5750], [17500, 22500]),
      prodi("Geografi", "S1", ["sosial", "sains"], 175, [49, 49, 62, 62, 64, 64], 18.4, [500, 1000, 3500, 4250, 4500, 5500, 6000], [20000, 25000]),
      prodi("Pendidikan Sejarah", "S1", ["sosial", "pendidikan"], 190, [72, 63, 75, 84, 43, 43], 25.2, [500, 1000, 3500, 4250, 4500, 5250, 5750], [17500, 22500]),
      prodi("Sejarah", "S1", ["sosial"], 100, [35, 33, 35, 37, 30, 30], 17.6, [500, 1000, 3500, 4250, 4750, 5250, 5750], [17500, 22500], "Ilmu Sejarah"),
      prodi("Pendidikan Ilmu Pengetahuan Sosial", "S1", ["sosial", "pendidikan"], 150, [45, 39, 53, 59, 52, 52], 19.1, [500, 1000, 3500, 4250, 4500, 4800, 5000], [17500, 22500], "Pendidikan IPS"),
      prodi("Pendidikan Sosiologi", "S1", ["sosial", "pendidikan"], 180, [56, 51, 65, 70, 59, 59], 16.5, [500, 1000, 3500, 4250, 4500, 5000, 5500], [17500, 22500]),
      prodi("Ilmu Komunikasi", "S1", ["sosial", "seni"], 195, [48, 47, 61, 62, 86, 86], 5.2, [500, 1000, 3500, 4250, 4750, 5500, 6000], [20000, 25000], "Ilkom"),
      prodi("Pariwisata", "S1", ["sosial", "bisnis"], 140, [38, 36, 44, 46, 58, 58], 7.4, [500, 1000, 3500, 4250, 5200, 6600, 8000], [25000, 30000]),
    ] },

  { id: "fpsi", name: "Fakultas Psikologi", short: "FPsi", color: "#EA028C", bg: ["#D4027E", "#960058"], onBg: "#FFFFFF", ink: "#BD0070", flag: "Magenta", mascot: "assets/img/mascot-fpsi.png",
    blurb: "Psikologi: memahami perilaku manusia, perkembangan, dan kesehatan mental.",
    prodi: [
      prodi("Psikologi", "S1", ["sosial", "sains", "kesehatan"], 415, [100, 98, 130, 132, 185, 185], 7.7, [500, 1000, 3500, 4250, 5000, 5500, 6500], [25000, 30000]),
    ] },

  { id: "fv", name: "Fakultas Vokasi", short: "FV", color: "#F38221", bg: ["#F38221", "#FFA34D"], onBg: "#1C0F02", ink: "#B04F00", flag: "Oranye", light: true, mascot: "assets/img/mascot-fv.png",
    blurb: "11 program Sarjana Terapan (D4) yang berorientasi praktik dan siap kerja.",
    prodi: [
      prodi("Perpustakaan Digital", "D4", ["teknologi", "sosial"], 105, [34, 30, 37, 41, 34, 34], 6.2, [500, 1000, 3500, 4250, 4700, 5150, 5400], [20000, 25000]),
      prodi("Animasi", "D4", ["seni", "teknologi"], 140, [44, 42, 58, 60, 38, 38], 17.2, [500, 1000, 3500, 4250, 4750, 5400, 5800], [25000, 30000]),
      prodi("Manajemen Pemasaran", "D4", ["bisnis"], 145, [41, 39, 50, 52, 54, 54], 2.9, [500, 1000, 3500, 4250, 5000, 5850, 6500], [20000, 25000], "Marketing"),
      prodi("Akuntansi", "D4", ["bisnis"], 145, [41, 40, 50, 51, 54, 54], 3.1, [500, 1000, 3500, 4250, 5000, 6000, 6950], [20000, 25000]),
      prodi("Teknologi Rekayasa Otomotif", "D4", ["teknologi"], 100, [32, 31, 38, 39, 30, 30], 13.7, [500, 1000, 3500, 4250, 4500, 5500, 6500], [25000, 30000], "TRO"),
      prodi("Teknologi Rekayasa dan Pemeliharaan Bangunan Sipil", "D4", ["teknologi"], 120, [35, 33, 46, 48, 39, 39], 6.2, [500, 1000, 3500, 4250, 4500, 6000, 7000], [25000, 30000], "TRPBS Pengelolaan Bangunan Sipil"),
      prodi("Teknologi Rekayasa Manufaktur", "D4", ["teknologi"], 105, [31, 31, 40, 40, 34, 34], 8.9, [500, 1000, 3500, 4250, 4500, 6000, 7000], [25000, 30000], "TRM"),
      prodi("Teknologi Rekayasa Pembangkit Energi", "D4", ["teknologi"], 105, [35, 33, 35, 37, 35, 35], 10.9, [500, 1000, 3500, 4250, 4500, 6000, 7000], [25000, 30000], "TRPE"),
      prodi("Teknologi Rekayasa Sistem Elektronika", "D4", ["teknologi"], 105, [31, 29, 37, 39, 37, 37], 11.3, [500, 1000, 3500, 4250, 4500, 5500, 6500], [25000, 30000], "TRSE"),
      prodi("Tata Boga", "D4", ["seni", "bisnis"], 115, [38, 35, 41, 44, 36, 36], 4.0, [500, 1000, 3500, 4250, 4500, 5500, 6500], [25000, 30000], "Kuliner"),
      prodi("Desain Mode", "D4", ["seni"], 105, [40, 35, 40, 45, 25, 25], 21.2, [500, 1000, 3500, 4250, 4500, 5500, 6500], [25000, 30000], "Fashion"),
    ] },

  { id: "fk", name: "Fakultas Kedokteran", short: "FK", color: "#86A371", bg: ["#86A371", "#A4BF8F"], onBg: "#0D1F07", ink: "#476634", flag: "Hijau Sage", light: true, mascot: "assets/img/mascot-fk.png",
    blurb: "Kedokteran, keperawatan, dan kebidanan beserta pendidikan profesi.",
    prodi: [
      prodi("Kedokteran", "S1", ["kesehatan", "sains"], 50, [11, 11, 16, 16, 23, 23], 2.4, [500, 1000, 7500, 12000, 17500, 20000, 23500], [200000, 225000], "Dokter"),
      prodi("Keperawatan", "S1", ["kesehatan", "sosial"], 50, [11, 9, 16, 18, 23, 23], 2.3, [500, 1000, 5000, 7000, 8000, 10000, 12500], [35000, 40000], "Ners Perawat"),
      prodi("Kebidanan", "S1", ["kesehatan", "sosial"], 50, [11, 9, 16, 18, 23, 23], 5.9, [500, 1000, 5000, 7000, 8000, 10000, 12500], [35000, 40000], "Bidan"),
    ] },
];

/* Jalur masuk. Tanggal = ACUAN tahun 2026; jadwal tahun berikutnya cek seleksi.um.ac.id */
const ADMISSION = {
  note: "Tanggal di bawah adalah acuan tahun 2026. Jadwal resmi seleksi 2027 belum dirilis, jadi selalu cek seleksi.um.ac.id.",
  paths: [
    {
      id: "snbp", name: "SNBP", full: "Seleksi Nasional Berdasarkan Prestasi", color: "#0B3C8C",
      category: "Jalur 01 · Seleksi Nasional (Tanpa Tes Tulis)",
      tagline: "Rapor semester 1–5 & prestasi",
      quotaShort: "4.001 kursi",
      ipiBadge: "Bebas IPI",
      audience: "Khusus siswa kelas 12 SMA/MA/SMK/MAK yang masuk daftar siswa eligible di sekolahnya. Seleksi menilai konsistensi rapor dan prestasi tanpa ujian tulis.",
      basis: "Nilai rapor & prestasi · Total kuota 2026: 4.001 (baru: 3.727)",
      specs: [
        { l: "Kuota UM 2026", v: "4.001 kursi", s: "Baru pasca-SNBP: 3.727" },
        { l: "Pilihan Prodi", v: "Maks. 2 prodi", s: "Jika 2, min. 1 seprovinsi sekolah" },
        { l: "Biaya Daftar", v: "Gratis", s: "Ditanggung pemerintah" },
        { l: "Biaya Kuliah", v: "UKT saja", s: "Bebas IPI · Bisa KIP Kuliah" },
      ],
      subTitle: "Hal Penting & Komponen Penilaian SNBP",
      subItems: [
        { badge: "Kuota Sekolah", title: "Penentuan Siswa Eligible",
          desc: "Sekolah berakreditasi A mendapat kuota 40% terbaik, Akreditasi B 25%, dan Akreditasi C/lainnya 5% (+5% tambahan bila sekolah memakai e-Rapor di PDSS)." },
        { badge: "Penilaian", title: "Rapor & Mapel Pendukung",
          desc: "Nilai rata-rata rapor seluruh mata pelajaran (bobot minimal 50%) dipadukan dengan maks. 2 mata pelajaran pendukung prodi tujuan serta rekam jejak prestasi." },
        { badge: "Khusus Seni & Olahraga", title: "Unggah Portofolio Wajib",
          desc: "Pelamar prodi seni (mis. DKV, Seni Rupa, Seni Tari & Musik) atau olahraga (FIK) wajib melampirkan portofolio sesuai templat resmi SNPMB." },
      ],
      steps: [
        { t: "Pengisian PDSS oleh Sekolah", d: "Sekolah menetapkan siswa eligible dan mengunggah nilai rapor semester 1–5 ke PDSS." },
        { t: "Registrasi Akun SNPMB", d: "Siswa membuat dan menyimpan permanen akun di portal resmi snpmb.id." },
        { t: "Pilih Prodi & Finalisasi", d: "Pilih 1–2 prodi UM, unggah sertifikat prestasi / portofolio (jika disyaratkan), lalu cetak kartu peserta." },
        { t: "Pengumuman Hasil SNBP", d: "Cek kelulusan sesuai jadwal resmi panitia SNPMB." },
        { t: "Daftar Ulang & Verifikasi UKT", d: "Unggah berkas verifikasi ekonomi di sistem UM untuk penetapan golongan UKT (Gol. 1–7)." },
      ],
      req: [
        "Siswa kelas 12 SMA/MA/SMK/MAK tahun berjalan yang dinyatakan eligible oleh sekolah",
        "Memiliki NISN valid dan terdaftar di PDSS",
        "Memiliki prestasi unggul & portofolio (khusus prodi seni/olahraga)",
        "Ketentuan tambahan (seperti validasi akademik/TKA) mengikuti panduan SNPMB tahun berjalan",
      ],
      dates: [
        { l: "Registrasi akun, PDSS & pendaftaran", v: "Cek jadwal resmi terbaru di snpmb.id (umumnya Januari–Februari)" },
        { l: "Pengumuman hasil SNBP", v: "Cek jadwal resmi terbaru di snpmb.id (umumnya akhir Maret)" },
      ],
      tip: "Penting! Siswa yang sudah dinyatakan lulus SNBP tidak diperbolehkan mendaftar SNBT maupun Seleksi Mandiri di PTN mana pun, jadi pastikan pilihan prodi benar-benar sesuai minatmu.",
      portal: { label: "Portal Resmi SNPMB (snpmb.id)", href: "https://snpmb.bppp.kemdikbud.go.id" },
    },
    {
      id: "snbt", name: "SNBT", full: "Seleksi Nasional Berdasarkan Tes (UTBK)", color: "#C2410C",
      category: "Jalur 02 · Ujian Tulis Nasional (UTBK)",
      tagline: "Skor UTBK-SNBT nasional",
      quotaShort: "4.555 kursi",
      ipiBadge: "Bebas IPI",
      audience: "Terbuka luas bagi siswa kelas 12 maupun lulusan gap year (SMA/MA/SMK/MAK/Paket C sesuai batas tahun lulus SNPMB) yang siap bersaing lewat skor ujian komputer UTBK.",
      basis: "Skor UTBK · Total kuota 2026: 4.555 (baru: 4.830)",
      specs: [
        { l: "Kuota UM 2026", v: "4.555 kursi", s: "Baru pasca-SNBP: 4.830" },
        { l: "Pilihan Prodi", v: "Maks. 4 prodi", s: "Aturan kombinasi S1 & Vokasi" },
        { l: "Materi Ujian", v: "7 Subtes", s: "TPS, Literasi ID/EN & Penalaran Mat" },
        { l: "Biaya Kuliah", v: "UKT saja", s: "Bebas IPI · Bisa KIP Kuliah" },
      ],
      subTitle: "Materi UTBK & Aturan Pilihan Prodi SNBT",
      subItems: [
        { badge: "TPS · 4 Subtes", title: "Tes Potensi Skolastik",
          desc: "Mengukur Penalaran Umum, Pengetahuan & Pemahaman Umum, Pemahaman Bacaan & Menulis, serta Pengetahuan Kuantitatif. Terbuka lintas jurusan SMA/SMK." },
        { badge: "Literasi · 3 Subtes", title: "Literasi & Penalaran Matematika",
          desc: "Meliputi Literasi dalam Bahasa Indonesia, Literasi dalam Bahasa Inggris, dan Penalaran Matematika berbasis konteks kehidupan nyata." },
        { badge: "Strategi Pilihan", title: "Aturan 1–4 Pilihan Prodi",
          desc: "1–2 pilihan bebas memilih S1/D4; 3 pilihan wajib campuran S1 dan Vokasi (mis. 2 S1 + 1 D4 atau 1 S1 + 2 D4); 4 pilihan mengikuti ketentuan kombinasi terbaru SNPMB." },
        { badge: "Khusus Seni & Olahraga", title: "Portofolio Pendamping UTBK",
          desc: "Peserta yang memilih prodi seni atau keolahragaan wajib mengunggah portofolio resmi selain mengikuti ujian tulis UTBK." },
      ],
      steps: [
        { t: "Registrasi Akun SNPMB", d: "Buat akun siswa dan lakukan simpan permanen sebelum tenggat pendaftaran." },
        { t: "Pilih Prodi & Pusat UTBK", d: "Tentukan urutan pilihan prodi UM (1–4 prodi sesuai aturan) dan pilih lokasi pusat UTBK terdekat." },
        { t: "Pembayaran & Kartu Peserta", d: "Bayar biaya pendaftaran UTBK (gratis untuk peserta KIP Kuliah terverifikasi) lalu cetak kartu ujian." },
        { t: "Ikuti Ujian UTBK-SNBT", d: "Kerjakan seluruh subtes berbasis komputer sesuai sesi dan lokasi pada kartu peserta." },
        { t: "Pengumuman & Registrasi UM", d: "Cek kelulusan, unduh sertifikat skor UTBK (bisa juga dipakai daftar Mandiri Skor UTBK), dan daftar ulang di UM." },
      ],
      req: [
        "Lulusan SMA/MA/SMK/MAK atau Paket C (batas tahun kelulusan & usia mengikuti panduan SNPMB terbaru)",
        "Tidak dinyatakan lulus jalur SNBP pada tahun berjalan maupun tahun sebelumnya",
        "Mengikuti UTBK-SNBT (hanya boleh ikut 1 kali dalam satu tahun seleksi)",
        "Mengunggah portofolio bila memilih prodi bidang seni atau olahraga",
      ],
      dates: [
        { l: "Pelaksanaan UTBK (acuan 2026)", v: "April 2026" },
        { l: "Pengumuman SNBT (acuan 2026)", v: "25 Mei 2026 (cek tanggal resmi di snpmb.id)" },
      ],
      tip: "Lulus SNBT dan sudah daftar ulang artinya tidak bisa ikut Seleksi Mandiri PTN lain. Bila belum lolos SNBT, simpan sertifikat skor UTBK-mu karena bisa dipakai mendaftar Seleksi Mandiri UM Jalur Skor UTBK!",
      portal: { label: "Portal Resmi SNPMB (snpmb.id)", href: "https://snpmb.bppp.kemdikbud.go.id" },
    },
    {
      id: "mandiri", name: "Seleksi Mandiri", full: "Seleksi Mandiri Universitas Negeri Malang", color: "#0F766E",
      category: "Jalur 03 · Dikelola Langsung UM (5 Sub-Jalur)",
      tagline: "Prestasi, Leadership, UTBK, TMBK & Kemitraan",
      quotaShort: "4.545 kursi",
      ipiBadge: "UKT + IPI 1×",
      audience: "Jalur fleksibel dengan 5 sub-jalur resmi langsung di bawah UM. Cocok untuk pemilik prestasi, pengurus OSIS/MPK/Pramuka/PMR, pemilik skor UTBK, peserta tes komputer mandiri (TMBK), hingga jalur kemitraan.",
      basis: "Prestasi, Leadership, Skor UTBK, TMBK, Kemitraan · Kuota 2026: 4.545 (baru: 4.544)",
      specs: [
        { l: "Kuota UM 2026", v: "4.545 kursi", s: "Baru pasca-SNBP: 4.544" },
        { l: "Sub-Jalur Resmi", v: "5 sub-jalur", s: "Prestasi, Leadership, UTBK, TMBK, Kemitraan" },
        { l: "Pilihan Prodi", v: "Hingga 4 prodi", s: "Lintas jurusan diperbolehkan" },
        { l: "Biaya Kuliah", v: "UKT + IPI", s: "IPI 1 atau 2 (1× di awal studi)" },
      ],
      subTitle: "5 Sub-Jalur Resmi Seleksi Mandiri UM",
      subItems: [
        { badge: "Sub-Jalur 01 · Prestasi", title: "SM Jalur Prestasi",
          desc: "Untuk lulusan SMA/MA/SMK berprestasi unggul di bidang akademik, olimpiade sains, olahraga, seni, keagamaan/Hafiz, atau kemampuan bahasa Inggris (IELTS, TOEFL iBT, Duolingo, TOEFL ITP Balai Bahasa UM)." },
        { badge: "Sub-Jalur 02 · Organisasi", title: "SM Jalur Leadership",
          desc: "Khusus lulusan 3 tahun terakhir yang pernah menjabat Ketua, Wakil Ketua, Sekretaris, atau Bendahara pada organisasi sekolah: OSIS, MPK, Pramuka, atau PMR." },
        { badge: "Sub-Jalur 03 · Tanpa Tes Ulang", title: "SM Jalur Skor UTBK",
          desc: "Seleksi menggunakan sertifikat skor resmi UTBK-SNBT tahun berjalan tanpa perlu mengikuti ujian tulis mandiri lagi di UM." },
        { badge: "Sub-Jalur 04 · Tes Mandiri UM", title: "SM Jalur TMBK (Tes Komputer)",
          desc: "Ujian tulis berbasis komputer yang diselenggarakan langsung oleh UM (umumnya dibuka beberapa gelombang). Terbuka bagi peserta yang belum punya skor UTBK atau ingin mencoba tes murni." },
        { badge: "Sub-Jalur 05 · Kerja Sama", title: "SM Jalur Kemitraan",
          desc: "Jalur kerja sama resmi (MoU) UM dengan instansi pemerintah, Pemda, BUMN, perusahaan, atau yayasan (termasuk skema Kemitraan Institusi & Mitra Asuh). UM juga membuka skema Kelas Internasional (IUP) pada periode tertentu." },
      ],
      prestasiTitle: "Kategori Sertifikat yang Diakui (SM Prestasi & Leadership)",
      prestasiNote: "Kejuaraan umumnya Juara 1–3 tingkat Provinsi, Nasional, atau Internasional dalam 3 tahun terakhir dari lembaga kredibel. Daftar cabang & syarat rinci tiap tahun cek di seleksi.um.ac.id.",
      prestasiCats: [
        { tag: "Akademik", title: "Penalaran & Olimpiade",
          desc: "Olimpiade Sains (OSN), Soshum, LKTI/KIR, Debat (Bahasa Indonesia, Inggris, Arab), Story Telling, LKS SMK, dan Robotik." },
        { tag: "Olahraga", title: "Cabang Olahraga & E-Sport",
          desc: "Atletik, Renang, Bulutangkis, Basket, Voli, Sepak Bola/Futsal, Catur, Pencak Silat, Taekwondo, Karate, Panahan, E-Sport, dan cabang resmi lainnya." },
        { tag: "Seni & Budaya", title: "Seni Pertunjukan & Rupa",
          desc: "Vokal, alat musik tradisional/modern, tari, teater/monolog, baca puisi, lukis, kaligrafi, fotografi, hingga desain busana/interior." },
        { tag: "Keagamaan", title: "MTQ, Tahfidz & Lintas Agama",
          desc: "Tilawah, Tartil, Hifdzil Qur'an (Tahfidz), Syarhil, Fahmil, Kaligrafi, serta kejuaraan resmi Kristen, Katolik, Hindu, Buddha, dan Konghucu." },
        { tag: "Leadership & Bahasa", title: "Pengurus OSIS & Skor Inggris",
          desc: "SM Leadership khusus Ketua, Wakil, Sekretaris, atau Bendahara OSIS, MPK, Pramuka, dan PMR. SM Prestasi juga menerima skor IELTS, TOEFL iBT/ITP, atau Duolingo." },
      ],
      steps: [
        { t: "Buat Akun di Simaba UM", d: "Daftar akun calon mahasiswa baru melalui portal resmi seleksi.um.ac.id/app." },
        { t: "Pilih Sub-Jalur & Prodi", d: "Tentukan sub-jalur Mandiri yang paling sesuai kekuatanmu dan pilih prodi S1/D4 tujuan." },
        { t: "Bayar Biaya Pendaftaran", d: "Selesaikan pembayaran pendaftaran (acuan sekitar Rp300.000, cek nominal resmi tahun berjalan)." },
        { t: "Unggah Berkas / Ikut Ujian", d: "Lengkapi ijazah/SKL, rapor sem. 1–5, pasfoto, sertifikat prestasi/SK pengurus/skor UTBK, atau ikuti ujian TMBK." },
        { t: "Pengumuman & Registrasi", d: "Jika lulus, lakukan verifikasi UKT & penyelesaian IPI (IPI 1 atau IPI 2 sesuai ketentuan prodi) lalu registrasi." },
      ],
      req: [
        "Lulusan SMA/MA/SMK/MAK atau Paket C (tidak harus sebidang dengan jurusan sekolah asal)",
        "Tidak dinyatakan lulus SNBP (dan tidak sudah daftar ulang SNBT)",
        "Berkas umum: ijazah/SKL, rapor semester 1–5, pasfoto, serta bukti pendukung sesuai sub-jalur (sertifikat prestasi / SK OSIS-MPK-Pramuka-PMR / skor UTBK / surat rekomendasi mitra)",
        "Syarat detail, kuota, dan biaya pendaftaran per sub-jalur mengikuti panduan resmi tahun berjalan di seleksi.um.ac.id",
      ],
      dates: [
        { l: "Gelombang 1 (acuan 2026)", v: "Daftar 1 Apr – 29 Mei · umumkan awal Juni" },
        { l: "Gelombang 2 (acuan 2026)", v: "Daftar 30 Mei – 12 Jun · umumkan pertengahan Juni" },
        { l: "Gelombang berikutnya", v: "Sesuai pengumuman resmi UM (sekitar Juli)" },
      ],
      tip: "Jalur Mandiri membayar UKT per semester ditambah IPI (IPI 1 atau IPI 2 sesuai prodi) sekali bayar di awal. Kamu bisa cek nominal resmi tiap prodi langsung di bagian Biaya di bawah!",
      portal: { label: "Portal Seleksi Mandiri (seleksi.um.ac.id)", href: "https://seleksi.um.ac.id" },
    },
  ],
  /* Wizard: tiap opsi memberi poin ke jalur */
  wizard: [
    { q: "Bagaimana nilai rapor kamu?", opts: [
      { t: "Konsisten tinggi, sekolah kami banyak yang lolos SNBP", s: { snbp: 3, snbt: 1, mandiri: 1 } },
      { t: "Lumayan, tapi naik turun", s: { snbp: 1, snbt: 2, mandiri: 2 } },
      { t: "Kurang menonjol, tapi aku bisa belajar intensif", s: { snbp: 0, snbt: 3, mandiri: 2 } } ] },
    { q: "Punya prestasi (lomba/sertifikat)?", opts: [
      { t: "Ya, tingkat provinsi atau nasional", s: { snbp: 3, snbt: 1, mandiri: 3 } },
      { t: "Ada, tingkat sekolah / kabupaten", s: { snbp: 1, snbt: 1, mandiri: 2 } },
      { t: "Belum ada", s: { snbp: 0, snbt: 3, mandiri: 1 } } ] },
    { q: "Bagaimana kondisi ekonomi keluarga?", opts: [
      { t: "Butuh bantuan biaya kuliah (misalnya KIP Kuliah)", s: { snbp: 2, snbt: 2, mandiri: 0 }, kip: true },
      { t: "Cukup, tapi harus hemat", s: { snbp: 1, snbt: 2, mandiri: 1 } },
      { t: "Mampu", s: { snbp: 1, snbt: 1, mandiri: 2 } } ] },
  ],
};

/* Catatan UKT & IPI (nominal resmi per prodi berada di FACULTIES[].prodi[].ukt & .ipi) */
const UKT = {
  note: "Tarif UKT (Gol. 1–7) dan IPI Mandiri (IPI 1 & 2) mengacu pada tabel resmi UM. Golongan UKT ditetapkan lewat verifikasi ekonomi keluarga saat registrasi. Jalur SNBP & SNBT bebas IPI. Informasi resmi: seleksi.um.ac.id.",
};

/* 6 Program Beasiswa Resmi & Aktif bagi Calon Maba & Mahasiswa UM (terverifikasi 2025/2026) */
const SCHOLARSHIPS = [
  {
    id: "kip", num: "01", forMaba: true, color: "#0B3C8C",
    stage: "Untuk Calon Maba",
    provider: "Kemdiktisaintek RI",
    name: "KIP Kuliah",
    highlight: "Bebas UKT penuh + biaya hidup Rp950 rb/bln (Malang)",
    desc: "Bantuan pendidikan pemerintah bagi lulusan SMA/SMK berpotensi akademik yang membutuhkan dukungan biaya kuliah. Dapat digunakan lewat jalur SNBP, SNBT, maupun Seleksi Mandiri.",
    benefit: "Pembebasan UKT penuh yang dibayarkan langsung ke kampus, ditambah bantuan biaya hidup klaster Kota Malang sebesar Rp950.000/bulan (dicairkan per semester langsung ke rekening mahasiswa).",
    req: [
      "Lulusan SMA/MA/SMK tahun berjalan atau maksimal 2 tahun sebelumnya (usia maks. 21 tahun)",
      "Terdaftar di DTSEN/DTKS, pemegang KIP SMA, atau penghasilan kotor gabungan orang tua maks. Rp4 juta/bulan (maks. Rp750 ribu per anggota keluarga)",
      "Memiliki NIK, NISN, dan NPSN valid lalu membuat akun di kip-kuliah.kemdiktisaintek.go.id sebelum mendaftar seleksi",
      "Lolos seleksi masuk UM (SNBP, SNBT, atau Mandiri) dan lolos verifikasi ekonomi kampus",
    ],
    link: OFFICIAL.kip, linkLabel: "kip-kuliah.kemdiktisaintek.go.id",
  },
  {
    id: "unggulan", num: "02", forMaba: true, color: "#1D4ED8",
    stage: "Calon Maba & Sem. 1–3",
    provider: "Kemendikdasmen RI",
    name: "Beasiswa Unggulan",
    highlight: "Biaya kuliah penuh, biaya hidup & tunjangan buku",
    desc: "Beasiswa prestasi dari Puslapdik Kemendikdasmen untuk calon mahasiswa baru S1/D4 yang sudah diterima di prodi terakreditasi minimal Baik Sekali/B maupun mahasiswa aktif semester awal.",
    benefit: "Pembiayaan biaya kuliah (UKT), biaya hidup bulanan, dan tunjangan buku selama masa studi reguler sesuai ketentuan Puslapdik.",
    req: [
      "Mahasiswa baru S1/D4 dengan surat penerimaan (LoA Unconditional) UM atau mahasiswa aktif maksimal semester 3 (IPK min. 2,75)",
      "Memiliki sertifikat Uji Kemahiran Berbahasa Indonesia (UKBI) Paket 1 dan esai berbahasa Indonesia",
      "Diutamakan memiliki sertifikat prestasi akademik/non-akademik tingkat nasional atau internasional",
      "Kuliah di kelas reguler dan tidak sedang menerima beasiswa sejenis dari sumber lain",
    ],
    link: "https://beasiswaunggulan.kemendikdasmen.go.id", linkLabel: "beasiswaunggulan.kemendikdasmen.go.id",
  },
  {
    id: "bi", num: "03", forMaba: false, color: "#0F766E",
    stage: "Mahasiswa Aktif · Sem. 3+",
    provider: "Bank Indonesia",
    name: "Beasiswa Bank Indonesia (GenBI)",
    highlight: "Rp1 juta/bulan + komunitas GenBI Malang",
    desc: "Beasiswa dari Bank Indonesia bagi mahasiswa aktif S1/D4 UM berprestasi yang aktif dalam kegiatan sosial serta siap bergabung di komunitas Generasi Baru Indonesia (GenBI).",
    benefit: "Bantuan pendidikan Rp1.000.000/bulan (reguler) ditambah pembinaan kepemimpinan, jejaring nasional, dan program sosial bersama GenBI.",
    req: [
      "Mahasiswa aktif S1/D4 UM yang telah menempuh minimal 40 SKS atau semester 3 (maks. semester 6)",
      "IPK minimal 3,00 (skala 4,00) dan usia maksimal 23 tahun saat ditetapkan",
      "Diutamakan dari keluarga prasejahtera (SKTM) serta aktif berorganisasi atau kegiatan sosial",
      "Tidak sedang menerima beasiswa lain dan bersedia aktif di komunitas GenBI",
    ],
    link: "https://kemahasiswaan.um.ac.id", linkLabel: "Pengumuman di kemahasiswaan.um.ac.id",
  },
  {
    id: "djarum", num: "04", forMaba: false, color: "#B45309",
    stage: "Mahasiswa Aktif · Sem. 4",
    provider: "Djarum Foundation",
    name: "Djarum Beasiswa Plus",
    highlight: "Rp1 juta/bulan (1 tahun) + pelatihan soft skills",
    desc: "Beasiswa prestasi nasional bagi mahasiswa S1/D4 semester 4 dari semua jurusan di kampus mitra termasuk UM, dengan fokus pengembangan karakter dan kepemimpinan (Beswan Djarum).",
    benefit: "Dana bantuan pendidikan Rp1.000.000/bulan selama 1 tahun (total Rp12 juta) ditambah pelatihan soft skills seperti Character Building, Leadership, dan Nation Building.",
    req: [
      "Sedang menempuh semester 4 jenjang S1 atau D4 dari semua program studi di UM",
      "IPK minimal 3,00 pada semester 3 dan mampu mempertahankannya hingga akhir semester 4",
      "Aktif mengikuti kegiatan organisasi di dalam maupun luar kampus",
      "Tidak sedang menerima beasiswa dari pihak lain",
    ],
    link: "https://djarumbeasiswaplus.org", linkLabel: "djarumbeasiswaplus.org",
  },
  {
    id: "bsi", num: "05", forMaba: false, color: "#047857",
    stage: "Mahasiswa Aktif · Sem. 2+",
    provider: "Bank Syariah Indonesia",
    name: "BSI Scholarship",
    highlight: "Bantuan UKT, uang saku & mentoring kepemimpinan",
    desc: "Program beasiswa kerja sama Bank Syariah Indonesia (BSI Maslahat) dengan UM yang mencakup jalur Inspirasi (dukungan ekonomi) dan Prestasi untuk mahasiswa S1.",
    benefit: "Bantuan biaya UKT, uang saku bulanan sesuai skema jalur, pembinaan kepemimpinan, serta peluang magang di industri ekonomi dan keuangan syariah.",
    req: [
      "Mahasiswa aktif S1 UM tahun kedua (sedang berada di semester 2 menuju semester 3)",
      "IPK minimal 3,00 (skala 4,00)",
      "Melampirkan Surat Keterangan Tidak Mampu (SKTM) khusus pendaftar jalur BSI Scholarship Inspirasi",
      "Tidak sedang menerima beasiswa lain dan mendaftar sesuai jadwal seleksi di Kemahasiswaan UM",
    ],
    link: "https://kemahasiswaan.um.ac.id", linkLabel: "Pengumuman di kemahasiswaan.um.ac.id",
  },
  {
    id: "baznas", num: "06", forMaba: false, color: "#7E22CE",
    stage: "Mahasiswa Aktif · Sem. 5+",
    provider: "BAZNAS RI",
    name: "Beasiswa Cendekia Baznas (BCB)",
    highlight: "Subsidi UKT + pembinaan pengembangan diri",
    desc: "Beasiswa resmi Badan Amil Zakat Nasional (BAZNAS) bagi mahasiswa S1/D4 reguler di kampus mitra termasuk UM yang berprestasi, aktif berorganisasi, atau berwirausaha.",
    benefit: "Subsidi biaya UKT per semester serta program pendampingan mentor, jejaring alumni, dan pembinaan pengembangan diri.",
    req: [
      "Mahasiswa aktif S1 atau D4 reguler UM yang sedang menempuh semester 5",
      "IPK minimal 3,00 (skala 4,00) dibuktikan dengan transkrip nilai terakhir",
      "Memenuhi salah satu kategori: prestasi, aktivis organisasi, wirausaha, atau disabilitas",
      "Mengikuti tahapan seleksi administrasi dan wawancara sesuai jadwal resmi BAZNAS & UM",
    ],
    link: "https://beasiswa.baznas.go.id", linkLabel: "beasiswa.baznas.go.id",
  },
];

const CAMPUS = {
  address: "Jl. Semarang No. 5, Sumbersari, Lowokwaru, Kota Malang, Jawa Timur 65145",
  phone: "(0341) 551312",
  emails: [
    { label: "Email Seleksi & PMB", addr: "seleksi@um.ac.id" },
    { label: "Email Humas UM", addr: "humas@um.ac.id" },
  ],
  whatsapp: [
    { label: "Helpdesk Seleksi UM 1", number: "6285171167273", display: "+62 851-7116-7273" },
    { label: "Helpdesk Seleksi UM 2", number: "6285124414488", display: "+62 851-2441-4488" },
  ],
  social: [
    { label: "Situs Resmi UM", href: OFFICIAL.site, text: "um.ac.id" },
    { label: "Portal Seleksi UM", href: OFFICIAL.pmb, text: "seleksi.um.ac.id" },
    { label: "Akreditasi Prodi (BPM)", href: "https://bpm.um.ac.id/akreditasi/", text: "bpm.um.ac.id" },
    { label: "Portal Kemahasiswaan", href: "https://kemahasiswaan.um.ac.id", text: "kemahasiswaan.um.ac.id" },
    { label: "Instagram UM", href: "https://instagram.com/universitasnegerimalang", text: "@universitasnegerimalang" },
    { label: "Instagram Seleksi", href: "https://instagram.com/simaba_um", text: "@simaba_um" },
    { label: "TikTok Resmi UM", href: "https://www.tiktok.com/@universitasnegerimalang", text: "@universitasnegerimalang" },
    { label: "YouTube Resmi UM", href: "https://www.youtube.com/@UM-UniversitasNegeriMalang", text: "@UM-UniversitasNegeriMalang" },
  ],
  campuses: [
    {
      id: "kampus-1",
      short: "Kampus 1",
      name: "Kampus 1 (Kampus Induk)",
      city: "Kota Malang (Pusat)",
      addr: "Jl. Semarang No. 5, Sumbersari, Kec. Lowokwaru, Kota Malang, Jawa Timur 65145",
      coords: "-7.962995, 112.618447",
      focus: "Pusat kuliah 10 fakultas, Graha Rektorat, GKB A19–A20, Perpustakaan Pusat, Graha Cakrawala, Stadion, dan Asrama Mahasiswa.",
      access: "Dekat area kos Sumbersari, kuliner mahasiswa, dan pusat Kota Malang.",
      embedUrl: "https://maps.google.com/maps?q=Universitas+Negeri+Malang,+Jl.+Semarang+No.+5,+Sumbersari,+Malang&t=&z=16&ie=UTF8&iwloc=B&output=embed",
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=Universitas+Negeri+Malang+Jl+Semarang+No+5+Malang",
      dirUrl: "https://www.google.com/maps/dir/?api=1&destination=-7.962995,112.618447",
      plan: {
        tag: "Denah Kampus 1 · Jl. Semarang",
        scale: "±100 m",
        roads: [
          { d: "M 36 52 L 684 52", label: "Jl. Semarang (Utara)", lx: 162, ly: 41 },
          { d: "M 68 52 L 68 378", label: "Jl. Surabaya / Kos Sumbersari", lx: 80, ly: 368 },
          { d: "M 36 378 L 684 378", label: "Jl. Veteran (Selatan · Sasana Krida)", lx: 356, ly: 396 },
          { d: "M 652 52 L 652 378", label: "Jl. Cakrawala", lx: 576, ly: 41 },
          { d: "M 340 52 L 340 378", minor: true },
          { d: "M 68 210 L 652 210", minor: true },
        ],
        zones: [
          { x: 288, y: 108, w: 104, h: 64, rx: 12, kind: "core", lbl: "Graha Rektorat" },
          { x: 140, y: 104, w: 118, h: 68, rx: 12, kind: "core", lbl: "GKB A19–A20 & OLS" },
          { x: 472, y: 86, w: 122, h: 68, rx: 14, kind: "hall", lbl: "Graha Cakrawala" },
          { x: 186, y: 188, w: 104, h: 66, rx: 12, kind: "core", lbl: "Perpustakaan" },
          { x: 356, y: 186, w: 104, h: 66, rx: 14, kind: "park", lbl: "Masjid & Kantin" },
          { x: 510, y: 174, w: 114, h: 64, rx: 12, kind: "hall", lbl: "Museum & Lab UIL" },
          { x: 312, y: 282, w: 132, h: 72, rx: 12, kind: "hall", lbl: "Sasbud & Sasana Krida" },
          { x: 486, y: 272, w: 140, h: 82, rx: 30, kind: "sport", lbl: "Stadion & Kolam FIK" },
          { x: 92, y: 274, w: 136, h: 80, rx: 14, kind: "home", lbl: "Asrama & Klinik" },
        ],
        spots: [
          {
            id: "k1-gerbang", num: "01", x: 340, y: 68, icon: "gate",
            short: "Gerbang Utama", name: "Gerbang & Bundaran Jl. Semarang",
            walk: "Titik Masuk Utama", zone: "Pintu Utama Utara",
            img: "assets/img/gerbang-semarang.jpg",
            desc: "Pintu masuk ikonik Kampus 1 di Jl. Semarang No. 5. Dari sini langsung terlihat taman bundaran rindang dan Graha Rektorat yang jadi spot foto wajib maba.",
            chips: ["Ikon Kampus 1", "Akses Angkutan & Ojol", "Dekat Kuliner"],
          },
          {
            id: "k1-rektorat", num: "02", x: 340, y: 138, icon: "building",
            short: "Graha Rektorat", name: "Graha Rektorat UM",
            walk: "2 menit jalan kaki", zone: "Jantung Kampus 1",
            img: "assets/img/rektorat-um.jpg",
            desc: "Pusat administrasi akademik dan layanan mahasiswa di bundaran utama, dikelilingi jalur pejalan kaki rindang yang menghubungkan seluruh fakultas.",
            chips: ["Layanan Mahasiswa", "Bundaran Ikonik", "Pusat Kampus"],
          },
          {
            id: "k1-gkb", num: "03", x: 198, y: 138, icon: "building",
            short: "GKB A19–A20 & OLS", name: "Gedung Kembar GKB A19–A20 & Outdoor Learning Space",
            walk: "3 menit jalan kaki", zone: "Zona Kuliah Modern",
            img: "assets/img/kampus-udara.jpg",
            desc: "Dua menara kuliah modern 9 lantai untuk kelas lintas fakultas dengan pemandangan Kota Malang dari lantai atas, plus panggung belajar outdoor warna-warni (OLS) di tengahnya.",
            chips: ["9 Lantai Modern", "Outdoor Learning Space", "Common Space & Lift"],
          },
          {
            id: "k1-gracak", num: "04", x: 534, y: 118, icon: "stage",
            short: "Graha Cakrawala", name: "Graha Cakrawala (Gracha)",
            walk: "3 menit jalan kaki", zone: "Zona Timur Laut",
            img: "assets/img/graha-cakrawala.jpg",
            desc: "Auditorium besar kebanggaan warga UM berkapasitas ribuan kursi untuk PKKMB maba, wisuda, seminar nasional, sampai konser kampus.",
            chips: ["Kapasitas ~6.000", "PKKMB & Wisuda", "LED & Sound Modern"],
          },
          {
            id: "k1-perpus", num: "05", x: 238, y: 220, icon: "book",
            short: "Perpustakaan", name: "UPT Perpustakaan Pusat UM",
            walk: "3 menit jalan kaki", zone: "Zona Literasi",
            img: "assets/img/perpus-um.jpg",
            desc: "Spot favorit nugas mahasiswa UM. Ruang baca dingin ber-AC, Wi-Fi kencang, meja diskusi kelompok, koleksi buku lengkap, plus akses e-journal digital.",
            chips: ["Ruang Baca AC", "Wi-Fi & Diskusi", "Digital Library"],
          },
          {
            id: "k1-masjid", num: "06", x: 408, y: 218, icon: "dome",
            short: "Masjid & Kantin", name: "Masjid Al-Hikmah, Taman & Kantin Kampus",
            walk: "4 menit jalan kaki", zone: "Tengah Kampus",
            img: "assets/img/masjid-al-hikmah-um.jpg",
            desc: "Masjid megah pusat kajian mahasiswa di tengah kampus, dikelilingi taman hijau teduh, gazebo diskusi, serta deretan kantin fakultas yang bersih dan ramah kantong.",
            chips: ["Pusat Ibadah", "Taman & Gazebo", "Kantin Mahasiswa"],
          },
          {
            id: "k1-museum", num: "07", x: 566, y: 204, icon: "book",
            short: "Museum & Lab UIL", name: "Museum Pembelajaran (A14) & Lab Terpadu",
            walk: "4 menit jalan kaki", zone: "Zona Riset & Edukasi",
            img: "assets/img/spot-lab-museum.jpg?v=real2",
            desc: "Museum Pembelajaran di Gedung A14 menyimpan lebih dari 1.000 koleksi sejarah pendidikan Indonesia, didukung UPT Laboratorium Terpadu (UIL) dan Lab Edu TV.",
            chips: ["Museum Pendidikan", "Lab Terpadu UIL", "Lab Edu TV A20"],
          },
          {
            id: "k1-sasbud", num: "08", x: 378, y: 316, icon: "stage",
            short: "Sasbud & Sasana Krida", name: "Sasana Budaya & Sasana Krida",
            walk: "5 menit jalan kaki", zone: "Zona Seni & Pameran",
            img: "assets/img/spot-sasbud.jpg?v=real2",
            desc: "Sasana Budaya untuk pementasan teater, konser paduan suara, dan pameran karya; sedangkan Sasana Krida di sisi Jl. Veteran rutin jadi arena pameran dan job fair besar.",
            chips: ["Panggung Seni", "Pameran & Job Fair", "Sisi Jl. Veteran"],
          },
          {
            id: "k1-stadion", num: "09", x: 556, y: 312, icon: "sport",
            short: "Stadion & Kolam FIK", name: "Stadion Cakrawala & Kolam Renang FIK",
            walk: "6 menit jalan kaki", zone: "Zona Olahraga",
            img: "assets/img/spot-stadion.jpg",
            desc: "Kompleks olahraga lengkap terintegrasi FIK: stadion sepak bola bertribun, lintasan atletik, kolam renang standar, dan lapangan tenis untuk praktikum maupun latihan UKM.",
            chips: ["Stadion Bertribun", "Kolam Renang UM", "Lapangan Tenis & UKM"],
          },
          {
            id: "k1-klinik", num: "10", x: 158, y: 312, icon: "home",
            short: "Asrama, Klinik & Kos", name: "Klinik Pratama, Asrama & Area Kos Sumbersari",
            walk: "5 menit jalan kaki", zone: "Zona Barat Daya",
            img: "assets/img/spot-klinik.jpg?v=real2",
            desc: "Lengkap untuk anak rantau: Klinik Pratama UM berakreditasi Paripurna (FKTP BPJS Kesehatan), kompleks Asrama Mahasiswa, dan gerbang langsung ke kawasan kos Sumbersari.",
            chips: ["Klinik Paripurna BPJS", "Asrama Mahasiswa", "Kos Sumbersari"],
          },
        ],
      },
    },
    {
      id: "kampus-2",
      short: "Kampus 2",
      name: "Kampus 2 (Sawojajar)",
      city: "Kota Malang (Timur)",
      addr: "Jl. Ki Ageng Gribig No. 45, Madyopuro, Kec. Kedungkandang, Kota Malang, Jawa Timur 65139",
      coords: "-7.980073, 112.668047",
      focus: "Kawasan kampus timur Kota Malang untuk perkuliahan S1 PGSD & PGPAUD (FIP), laboratorium praktik mengajar, dan pengembangan kampus UM.",
      access: "Strategis dekat perumahan Sawojajar dan sekitar 5 menit dari Exit Tol Madyopuro.",
      embedUrl: "https://maps.google.com/maps?q=Kampus+2+Universitas+Negeri+Malang,+Jl.+Ki+Ageng+Gribig+No.+45,+Malang&t=&z=16&ie=UTF8&iwloc=B&output=embed",
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=Kampus+2+Universitas+Negeri+Malang+Jl+Ki+Ageng+Gribig+No+45+Malang",
      dirUrl: "https://www.google.com/maps/dir/?api=1&destination=-7.980073,112.668047",
      plan: {
        tag: "Denah Kampus 2 · Sawojajar",
        scale: "±50 m",
        roads: [
          { d: "M 118 46 L 118 378", label: "Jl. Ki Ageng Gribig", lx: 132, ly: 66 },
          { d: "M 48 92 L 668 92", label: "Arah Exit Tol Madyopuro (±5 mnt) →", lx: 382, ly: 78 },
          { d: "M 118 352 L 664 352", label: "Akses Kawasan Sawojajar", lx: 390, ly: 372 },
          { d: "M 118 220 L 610 220", minor: true },
        ],
        zones: [
          { x: 244, y: 112, w: 156, h: 76, rx: 14, kind: "core", lbl: "Gedung Kuliah FIP" },
          { x: 440, y: 116, w: 154, h: 74, rx: 14, kind: "hall", lbl: "Lab & Perpustakaan" },
          { x: 306, y: 242, w: 162, h: 80, rx: 16, kind: "park", lbl: "Aula & Taman Belajar" },
          { x: 502, y: 244, w: 132, h: 78, rx: 16, kind: "sport", lbl: "Lapangan & Kantin" },
          { x: 142, y: 254, w: 130, h: 70, rx: 14, kind: "home", lbl: "Kos Sawojajar" },
        ],
        spots: [
          {
            id: "k2-gerbang", num: "01", x: 148, y: 204, icon: "gate",
            short: "Gerbang Utama", name: "Gerbang Jl. Ki Ageng Gribig",
            walk: "Titik Masuk Utama", zone: "Koridor Madyopuro",
            desc: "Pintu masuk utama Kampus 2 di jalur utama Malang Timur. Aksesnya gampang banget karena dekat perumahan Sawojajar dan gerbang Tol Madyopuro.",
            chips: ["Dekat Tol Madyopuro", "Jalur Malang Timur", "Akses Kendaraan Mudah"],
          },
          {
            id: "k2-kuliah", num: "02", x: 322, y: 150, icon: "building",
            short: "Gedung Kuliah FIP", name: "Gedung Kuliah S1 PGSD & PGPAUD",
            walk: "1 menit jalan kaki", zone: "Zona Akademik",
            desc: "Ruang kelas multimedia bertingkat di bawah naungan Fakultas Ilmu Pendidikan (FIP) untuk perkuliahan calon pendidik SD dan PAUD.",
            chips: ["Prodi PGSD & PGPAUD", "Kelas Multimedia", "Lingkungan Fokus"],
          },
          {
            id: "k2-lab", num: "03", x: 516, y: 152, icon: "book",
            short: "Lab & Perpus", name: "Lab Microteaching & Perpustakaan",
            walk: "2 menit jalan kaki", zone: "Zona Praktik",
            desc: "Dilengkapi ruang praktik mengajar (microteaching), ruang baca referensi kependidikan, dan akses penuh ke perpustakaan digital UM.",
            chips: ["Microteaching", "Referensi Kependidikan", "Akses Digilib UM"],
          },
          {
            id: "k2-aula", num: "04", x: 386, y: 280, icon: "park",
            short: "Aula & Taman", name: "Aula Pertemuan & Ruang Terbuka Hijau",
            walk: "2 menit jalan kaki", zone: "Tengah Kawasan",
            desc: "Area aula serbaguna untuk seminar mahasiswa dan taman terbuka yang teduh untuk diskusi kelompok ataupun kegiatan organisasi.",
            chips: ["Ruang Seminar", "Outdoor Learning", "Suasana Tenang"],
          },
          {
            id: "k2-kantin", num: "05", x: 568, y: 282, icon: "sport",
            short: "Lapangan & Kantin", name: "Area Kegiatan Luar Ruang & Kantin",
            walk: "2 menit jalan kaki", zone: "Zona Timur",
            desc: "Halaman luas untuk aktivitas mahasiswa, olahraga ringan, serta kantin dan area parkir yang lega tanpa sesak.",
            chips: ["Halaman Luas", "Kantin Mahasiswa", "Parkir Lega"],
          },
          {
            id: "k2-kos", num: "06", x: 206, y: 288, icon: "home",
            short: "Kos Sawojajar", name: "Area Kos, Kuliner & Exit Tol Sawojajar",
            walk: "3 menit jalan kaki", zone: "Sekitar Kampus 2",
            desc: "Dikelilingi kawasan hunian Sawojajar yang rapi dan nyaman, penuh pilihan kos mahasiswa, warung makan terjangkau, dan akses cepat keluar tol.",
            chips: ["Kos Tenang & Rapi", "Kuliner Sawojajar", "5 Mnt ke Tol"],
          },
        ],
      },
    },
    {
      id: "kampus-3",
      short: "Kampus 3",
      name: "Kampus 3 (Kota Blitar)",
      city: "Kota Blitar",
      addr: "Jl. Ir. Soekarno No. 1, Kepanjen Lor, Kec. Kepanjenkidul, Kota Blitar, Jawa Timur 66117",
      coords: "-8.094776, 112.171702",
      focus: "Unit Pelaksana Akademik di Kampus Blitar (UPAKB), pusat perkuliahan S1 PGSD UM di kawasan bersejarah pusat Kota Blitar.",
      access: "Berada di jalan utama pusat Kota Blitar, sekitar 5 menit dari Stasiun Blitar dan dekat Makam Bung Karno.",
      embedUrl: "https://maps.google.com/maps?q=Kampus+3+Universitas+Negeri+Malang,+Jl.+Ir.+Soekarno+No.+1,+Blitar&t=&z=16&ie=UTF8&iwloc=B&output=embed",
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=Kampus+3+Universitas+Negeri+Malang+Blitar",
      dirUrl: "https://www.google.com/maps/dir/?api=1&destination=-8.094776,112.171702",
      plan: {
        tag: "Denah Kampus 3 · Kota Blitar",
        scale: "±40 m",
        roads: [
          { d: "M 48 354 L 672 354", label: "Jl. Ir. Soekarno (Poros Utama Blitar)", lx: 222, ly: 376 },
          { d: "M 48 354 L 160 354", label: "← Stasiun Blitar (±5 mnt)", lx: 54, ly: 338 },
          { d: "M 540 354 L 672 354", label: "Makam Bung Karno →", lx: 516, ly: 338 },
          { d: "M 360 112 L 360 354", minor: true },
          { d: "M 180 202 L 540 202", minor: true },
        ],
        zones: [
          { x: 266, y: 218, w: 188, h: 72, rx: 14, kind: "core", lbl: "Gedung Induk Historis" },
          { x: 102, y: 132, w: 146, h: 86, rx: 14, kind: "core", lbl: "Ruang Kuliah PGSD" },
          { x: 472, y: 132, w: 148, h: 86, rx: 14, kind: "hall", lbl: "Aula & Perpustakaan" },
          { x: 266, y: 74, w: 188, h: 78, rx: 22, kind: "sport", lbl: "Lapangan & Zona UKM" },
          { x: 102, y: 248, w: 136, h: 72, rx: 14, kind: "home", lbl: "Area Kos & Stasiun" },
        ],
        spots: [
          {
            id: "k3-gerbang", num: "01", x: 360, y: 336, icon: "gate",
            short: "Gerbang Utama", name: "Gerbang Jl. Ir. Soekarno",
            walk: "Titik Masuk Utama", zone: "Pusat Kota Blitar",
            desc: "Pintu masuk utama Kampus 3 di jalan utama Kota Blitar. Dekat sekali dari Stasiun Blitar, alun-alun, dan kompleks Makam Bung Karno.",
            chips: ["5 Mnt dari Stasiun", "Jalur Utama Blitar", "Mudah Dijangkau"],
          },
          {
            id: "k3-induk", num: "02", x: 360, y: 254, icon: "building",
            short: "Gedung Induk", name: "Gedung Utama Historis (UPAKB)",
            walk: "1 menit jalan kaki", zone: "Layanan Akademik",
            desc: "Bangunan berarsitektur klasik peninggalan lembaga pendidikan guru yang terawat rapi, sekaligus pusat layanan akademik UPAKB UM Blitar.",
            chips: ["Arsitektur Bersejarah", "Layanan UPAKB", "Ikon Kampus 3"],
          },
          {
            id: "k3-kelas", num: "03", x: 174, y: 174, icon: "book",
            short: "Ruang Kuliah", name: "Gedung Perkuliahan S1 PGSD Blitar",
            walk: "2 menit jalan kaki", zone: "Sayap Barat",
            desc: "Ruang kelas nyaman dengan suasana kota yang tenang, cocok untuk kuliah fokus program studi kependidikan seperti S1 PGSD.",
            chips: ["S1 PGSD Blitar", "Suasana Kondusif", "Lingkungan Asri"],
          },
          {
            id: "k3-aula", num: "04", x: 546, y: 174, icon: "stage",
            short: "Aula & Perpus", name: "Aula & Perpustakaan Kampus 3",
            walk: "2 menit jalan kaki", zone: "Sayap Timur",
            desc: "Menunjang seminar, kegiatan kemahasiswaan, hingga ruang baca dan akses koleksi jurnal digital Universitas Negeri Malang.",
            chips: ["Seminar & Acara", "Perpustakaan Fisik", "Terhubung Digilib UM"],
          },
          {
            id: "k3-lapangan", num: "05", x: 360, y: 112, icon: "sport",
            short: "Lapangan UKM", name: "Lapangan Olahraga & Kegiatan Mahasiswa",
            walk: "3 menit jalan kaki", zone: "Zona Utara",
            desc: "Lapangan terbuka yang aktif dipakai olahraga sore, pentas mahasiswa, dan latihan UKM lintas angkatan di Kampus Blitar.",
            chips: ["Aktivitas UKM", "Olahraga & Event", "Komunitas Akrab"],
          },
          {
            id: "k3-kos", num: "06", x: 170, y: 282, icon: "home",
            short: "Kos & Pusat Kota", name: "Area Kos Mahasiswa & Akses Stasiun Blitar",
            walk: "3 menit jalan kaki", zone: "Sekitar Kampus 3",
            desc: "Biaya hidup di Kota Blitar terkenal sangat ramah kantong. Banyak pilihan kos dekat kampus, kuliner lokal murah, dan dekat Stasiun Blitar.",
            chips: ["Biaya Hidup Hemat", "Kos Dekat Kampus", "Akses Kereta Mudah"],
          },
        ],
      },
    },
  ],
  mapsHref: "https://maps.google.com/?q=Universitas+Negeri+Malang+Jl+Semarang+No+5+Malang",
};

const FAQ = [
  { q: "Kuliah di UM harus jadi guru?",
    a: "Tidak harus. UM memang dikenal sebagai kampus pendidikan, tapi punya banyak prodi non-kependidikan seperti Manajemen, Akuntansi, Teknik Informatika, Hukum, Ilmu Komunikasi, Psikologi, Kedokteran, Sains Aktuaria, DKV, dan 11 prodi Vokasi (D4). Cek seluruh 80 prodi di bagian Jurusan." },
  { q: "Anak SMK bisa daftar?",
    a: "Bisa. Lulusan SMA/MA/SMK/MAK dapat mendaftar lewat SNBP (jika sekolahmu eligible), SNBT, maupun Seleksi Mandiri. Syarat rincinya mengikuti panduan penerimaan tahun berjalan di seleksi.um.ac.id." },
  { q: "Apakah jalur SNBP dan SNBT di UM pakai uang pangkal (IPI)?",
    a: "Tidak. Mahasiswa yang diterima melalui jalur SNBP dan SNBT di UM bebas IPI (uang pangkal) dan hanya membayar UKT per semester sesuai golongan. IPI hanya berlaku bagi jalur Seleksi Mandiri dan dibayarkan satu kali saat registrasi awal." },
  { q: "Berapa biaya hidup di Malang?",
    a: "Kota Malang terkenal ramah di kantong mahasiswa karena pilihan kos dan makan di sekitar kampus sangat beragam, jadi gampang disesuaikan dengan anggaran. Kalau butuh dukungan biaya, di UM juga ada KIP Kuliah dan banyak pilihan beasiswa lain." },
  { q: "Bagaimana kalau UKT terlalu berat?",
    a: "UKT dibagi 7 golongan sesuai kemampuan ekonomi keluarga: Golongan 1 Rp500.000 dan Golongan 2 Rp1.000.000 per semester berlaku di seluruh 80 prodi S1 & D4. Kamu juga bisa mendaftar KIP Kuliah. Informasi resmi: seleksi.um.ac.id." },
  { q: "Apakah jurusan di kuliah harus sama dengan jurusan di sekolah?",
    a: "Untuk Seleksi Mandiri, prodi pilihan tidak harus sebidang dengan jurusan sekolah asal. Untuk SNBP/SNBT, ikuti ketentuan pada panduan SNPMB tahun berjalan." },
  { q: "Punya sertifikat lomba, Tahfidz, atau pengurus OSIS bisa daftar UM?",
    a: "Bisa. UM membuka Seleksi Mandiri Jalur Prestasi (untuk juara olimpiade sains/LKTI, olahraga, seni, MTQ/Tahfidz & keagamaan lintas iman, hingga sertifikat IELTS/TOEFL/Duolingo) serta Seleksi Mandiri Jalur Leadership khusus Ketua, Wakil, Sekretaris, atau Bendahara OSIS, MPK, Pramuka, dan PMR. Rincian syaratnya cek di seleksi.um.ac.id." },
  { q: "Apakah di UM ada kelas internasional dan opsi tugas akhir selain skripsi?",
    a: "Ada. UM membuka Seleksi Mandiri Kelas Internasional (IUP) dengan akses student exchange, double/joint degree, hingga KKN Internasional lewat OIA UM. Selain itu, mahasiswa UM bisa mengikuti Asistensi Mengajar atau Magang Industri berbobot hingga 20 SKS, dan di banyak prodi luaran artikel jurnal ilmiah maupun proyek karya dapat direkognisi sebagai tugas akhir sesuai pedoman departemen." },
];

/* ==========================================================
   KONFIGURASI API (backend opsional). Kosongkan "" untuk mode statis murni.
   ========================================================== */
const API_BASE = "/api";

/* ==========================================================
   FOTO & LOGO — logo resmi UM diunggah pemilik; foto kampus dari Wikimedia Commons (lisensi terbuka).
   ========================================================== */
const IMAGES = {
  logos: {
    emblem: { src: "assets/img/logo-um.png", alt: "Lambang Universitas Negeri Malang", w: 320, h: 320 },
    brand: { src: "assets/img/logo-um-tlu.png", alt: "Logo UM The Learning University", w: 360, h: 293 },
  },
  hero: { src: "assets/img/kampus-udara.jpg", alt: "Foto udara Gedung Graha Rektorat dan kawasan Kampus 1 Universitas Negeri Malang", credit: "Foto: Universitas Negeri Malang, CC BY-SA 4.0 (Wikimedia Commons)", w: 800, h: 600 },
  gallery: [
    { src: "assets/img/kampus-udara.jpg", tag: "Graha Rektorat", alt: "Foto udara Gedung Graha Rektorat dan kawasan Kampus 1 Universitas Negeri Malang", caption: "Gedung Graha Rektorat & Kampus 1 UM", desc: "Gedung Graha Rektorat modern di bundaran utama Kampus 1 Jl. Semarang yang dikelilingi gedung fakultas.", credit: "Foto: Universitas Negeri Malang, CC BY-SA 4.0 (Wikimedia Commons)" },
    { src: "assets/img/rektorat-um.jpg", tag: "Fakultas Kedokteran", alt: "Gedung Fakultas Kedokteran Universitas Negeri Malang tampak depan", caption: "Gedung Fakultas Kedokteran (FK) UM", desc: "Bangunan ikonik berlambang UM (eks Gedung Rektorat A1) yang kini difungsikan sebagai Gedung Fakultas Kedokteran.", credit: "Foto: pujiati, CC BY-SA 4.0 (Wikimedia Commons)" },
    { src: "assets/img/graha-cakrawala.jpg", tag: "Auditorium Utama", alt: "Gedung Graha Cakrawala Universitas Negeri Malang", caption: "Graha Cakrawala (Gracha)", desc: "Gedung serbaguna utama UM berkapasitas hingga ~6.000 orang untuk PKKMB, wisuda, seminar nasional, dan festival kampus.", credit: "Foto: Handoko, CC BY-SA 4.0 (Wikimedia Commons)" },
    { src: "assets/img/perpus-um.jpg", tag: "Perpustakaan Pusat", alt: "Tampak depan Gedung UPT Perpustakaan Pusat Universitas Negeri Malang", caption: "UPT Perpustakaan Pusat UM", desc: "Spot belajar favorit mahasiswa dengan koleksi buku cetak, akses e-journal global, dan ruang baca ber-AC.", credit: "UPT Perpustakaan Pusat UM" },
    { src: "assets/img/masjid-al-hikmah-um.jpg", tag: "Masjid Kampus", alt: "Foto udara Masjid Al-Hikmah dan kawasan hijau Kampus 1 Universitas Negeri Malang", caption: "Masjid Al-Hikmah & Lanskap Kampus 1", desc: "Masjid berkubah hijau di jantung Kampus 1 yang dikelilingi pepohonan rindang berlatar pegunungan Malang.", credit: "Masjid Al-Hikmah UM" },
    { src: "assets/img/gerbang-semarang.jpg", tag: "Gerbang Utama", alt: "Gerbang utama Kampus 1 Universitas Negeri Malang di Jalan Semarang", caption: "Gerbang Jl. Semarang (Kampus 1)", desc: "Akses utama kampus induk UM di Jl. Semarang No. 5 berlatar pegunungan Malang, sangat dekat area kos & kuliner.", credit: "Foto: pujiati, CC BY-SA 4.0 (Wikimedia Commons)" },
    { src: "assets/img/gedung-fisika-fmipa.jpg", tag: "Sudut Hijau", alt: "Taman hijau di antara gedung di kampus UM dilihat dari area FMIPA", caption: "Sudut Hijau & Taman Kampus (FMIPA)", desc: "Area rindang dan ruang terbuka hijau di sela gedung perkuliahan, pas buat istirahat atau diskusi tugas kelompok.", credit: "Foto: Habibahkhusnabaihaqi, CC0 (Wikimedia Commons)" },
    { src: "assets/img/ekonomi-um.jpg", tag: "Area Perkuliahan", alt: "Gedung perkuliahan Fakultas Ekonomi dan Bisnis Universitas Negeri Malang", caption: "Kompleks Gedung Kuliah Fakultas (FEB)", desc: "Salah satu gedung perkuliahan modern di Kampus 1 dengan halaman lapang dan lingkungan belajar yang nyaman.", credit: "Foto: pujiati, CC BY-SA 4.0 (Wikimedia Commons)" },
    { src: "assets/img/spot-stadion.jpg", tag: "Stadion Kampus", alt: "Stadion Cakrawala dan kompleks olahraga Universitas Negeri Malang", caption: "Stadion Cakrawala & Area Olahraga", desc: "Kompleks stadion bertribun dan lintasan atletik untuk olahraga sore, latihan UKM, hingga meriahnya Expo UKM Day.", credit: "Stadion Cakrawala UM" },
    { src: "assets/img/spot-lab-museum.jpg?v=real2", tag: "Museum & Riset", alt: "Tampak depan Gedung Museum Pembelajaran Universitas Negeri Malang di Gedung A14 berlatar Graha Rektorat", caption: "Museum Pembelajaran & Lab Terpadu", desc: "Gedung A14 Museum Pembelajaran penyimpan koleksi sejarah pendidikan Indonesia, didukung laboratorium terpadu untuk riset dan praktikum modern.", credit: "Museum Pembelajaran UM (Gedung A14)" },
  ],
};

/* Sorotan suasana kuliah di UM & Kota Malang + video profil resmi + 6 fasilitas/spot ikonik kampus (sumber: um.ac.id) */
const CAMPUS_VIDEOS = [
  {
    id: "LNPr5H_C5dE",
    num: "01",
    tag: "Profil Resmi 2026",
    short: "Profil UM 2026",
    title: "Video Profil Universitas Negeri Malang (UM) 2026",
    duration: "4:45",
    channel: "Universitas Negeri Malang Official",
    desc: "Tonton perjalanan, 10 fakultas, fasilitas kampus, kehidupan mahasiswa, sampai prestasi dunia UM The Learning University.",
  },
  {
    id: "FZNre9SOlr0",
    num: "02",
    tag: "Untuk Calon Maba",
    short: "Teaser UM",
    title: "UM Bukan Sekadar Top Tier Bidang Pendidikan",
    duration: "1:47",
    channel: "Universitas Negeri Malang Official",
    desc: "Penjelasan singkat kenapa UM punya banyak pilihan prodi keren, mulai dari pendidikan, teknik, kesehatan, sosial, sampai vokasi D4.",
  },
];

/* Video pengenalan resmi per fakultas di YouTube (terverifikasi embed aktif; bisa diganti ID-nya di sini) */
const FACULTY_VIDEOS = {
  fip:   { id: "vtykP8kva8Q", dur: "10:15", channel: "FIP UM", title: "Video Profil Fakultas Ilmu Pendidikan UM" },
  fs:    { id: "uqHsh2EZB-c", dur: "7:41",  channel: "Fakultas Sastra UM", title: "Video Profil Fakultas Sastra UM" },
  fmipa: { id: "oHIYYGj7KuA", dur: "2:23",  channel: "Universitas Negeri Malang Official", title: "Video Profil FMIPA UM" },
  feb:   { id: "eWslkqFtZN4", dur: "6:13",  channel: "FEB Universitas Negeri Malang", title: "Video Profil Fakultas Ekonomi dan Bisnis UM" },
  ft:    { id: "eygUTjQlOKI", dur: "7:42",  channel: "Fakultas Teknik UM", title: "Video Profil Fakultas Teknik UM" },
  fik:   { id: "rJ-OSCjcVP0", dur: "3:30",  channel: "FIK UM", title: "Video Profil Fakultas Ilmu Keolahragaan UM" },
  fis:   { id: "Zhp8EPfv2vY", dur: "5:38",  channel: "Fakultas Ilmu Sosial UM", title: "Video Profil Fakultas Ilmu Sosial UM" },
  fpsi:  { id: "g-hUjpqssu0", dur: "4:25",  channel: "Universitas Negeri Malang Official", title: "Video Profil Fakultas Psikologi UM" },
  fv:    { id: "_0fmTHhdYJU", dur: "6:15",  channel: "Fakultas Vokasi UM", title: "Video Profil Fakultas Vokasi UM" },
  fk:    { id: "4b0DJMdqjbU", dur: "5:35",  channel: "Fakultas Kedokteran UM", title: "Video Profil Fakultas Kedokteran UM" },
};

/* 12 fasilitas & spot ikonik kampus UM (sumber: um.ac.id, dspa.um.ac.id, museum.um.ac.id, layanan-kesehatan.um.ac.id) */
const CAMPUS_SPOTS = [
  { icon: "building", tag: "Akademik & Kuliah", color: "#0B3C8C",
    img: "assets/img/kampus-udara.jpg",
    alt: "Foto udara Gedung Graha Rektorat dan kawasan Kampus 1 Universitas Negeri Malang",
    credit: "Foto: Universitas Negeri Malang, CC BY-SA 4.0",
    title: "Graha Rektorat & GKB Kembar (A19 & A20)",
    desc: "Selain Gedung Graha Rektorat di bundaran utama, UM punya Gedung Kuliah Bersama (GKB) A19 & A20 berlantai 9 yang modern untuk kuliah lintas fakultas dengan pemandangan Kota Malang dari lantai atas.",
    chips: ["9 Lantai Modern", "Common Space", "View Pegunungan", "Aula Seminar"] },
  { icon: "park", tag: "Ruang Belajar Terbuka", color: "#0E7490",
    img: "assets/img/rektorat-um.jpg",
    alt: "Kawasan Graha Rektorat dan ruang terbuka hijau di Kampus 1 Universitas Negeri Malang",
    credit: "Kawasan Kampus 1 UM",
    title: "Outdoor Learning Space (OLS) & Taman Bundaran",
    desc: "Spot belajar terbuka ikonik di antara GKB A19–A20 & Pascasarjana A21 dengan tribun melingkar warna-warni beratap teduh. Enak banget buat kerja kelompok, diskusi organisasi, sampai kuliah santai di luar kelas.",
    chips: ["Tribun Melingkar", "Area Diskusi Teduh", "Wi-Fi Kampus"] },
  { icon: "book", tag: "Belajar & Riset", color: "#0F766E",
    img: "assets/img/perpus-um.jpg",
    alt: "Tampak depan Gedung UPT Perpustakaan Pusat Universitas Negeri Malang",
    credit: "UPT Perpustakaan Pusat UM",
    title: "UPT Perpustakaan Pusat UM",
    desc: "Spot favorit untuk nugas dan cari referensi skripsi. Dilengkapi koleksi buku cetak, akses e-book & e-journal, ruang baca ber-AC, serta Wi-Fi kampus.",
    chips: ["Koleksi Cetak & Digital", "Ruang Baca Nyaman", "Digital Library"] },
  { icon: "stage", tag: "Event & Wisuda", color: "#A1248F",
    img: "assets/img/graha-cakrawala.jpg",
    alt: "Gedung Auditorium Graha Cakrawala Universitas Negeri Malang",
    credit: "Foto: Handoko, CC BY-SA 4.0",
    title: "Graha Cakrawala (Gracha)",
    desc: "Auditorium kebanggaan mahasiswa UM yang menjadi inspirasi nama maskot Cakra. Di sinilah tempat PKKMB, wisuda, konser, dan pameran nasional berlangsung.",
    chips: ["Kapasitas ~6.000", "Panggung & LED Modern", "Parkir Basement"] },
  { icon: "sport", tag: "Olahraga & Akuatik", color: "#15803D",
    img: "assets/img/spot-stadion.jpg",
    alt: "Stadion Cakrawala dan kompleks olahraga Universitas Negeri Malang",
    credit: "Stadion Cakrawala UM",
    title: "Stadion Cakrawala, Kolam Renang & Kompleks FIK",
    desc: "Kompleks olahraga lengkap mulai dari stadion sepak bola bertribun, lintasan atletik, kolam renang standar, sampai lapangan tenis buat kuliah praktik FIK, latihan UKM, dan olahraga sore bareng teman.",
    chips: ["Stadion Bertribun", "Kolam Renang UM", "Lintasan Atletik & Tenis"] },
  { icon: "dome", tag: "Ibadah & Kuliner", color: "#B45309",
    img: "assets/img/masjid-al-hikmah-um.jpg",
    alt: "Foto udara Masjid Al-Hikmah dan kawasan hijau Kampus 1 Universitas Negeri Malang",
    credit: "Masjid Al-Hikmah UM",
    title: "Masjid Al-Hikmah, Gazebo & Kantin Kampus",
    desc: "Masjid besar di tengah Kampus 1 sebagai pusat ibadah dan kajian keislaman mahasiswa, dikelilingi jalur pejalan kaki teduh, gazebo belajar, dan kantin fakultas bersih dengan harga ramah mahasiswa.",
    chips: ["Pusat Kajian", "Taman & Gazebo", "Kantin Bersih & Murah"] },
  { icon: "gate", tag: "Ikon Kampus", color: "#1D4ED8",
    img: "assets/img/gerbang-semarang.jpg",
    alt: "Gerbang Utama Universitas Negeri Malang di Jl. Semarang No. 5",
    credit: "Gerbang Jl. Semarang UM",
    title: "Gerbang Jl. Semarang & Koridor Rindang",
    desc: "Gerbang legendaris Kampus 1 yang hampir selalu jadi spot foto pertama maba baru pakai jas almamater. Aksesnya langsung ke jalan utama pusat Kota Malang dan kawasan kuliner mahasiswa.",
    chips: ["Spot Foto Wajib Maba", "Jalur Pusat Kota", "Kampus Hijau Rindang"] },
  { icon: "building", tag: "Fakultas & Lab Sains", color: "#047857",
    img: "assets/img/gedung-fisika-fmipa.jpg",
    alt: "Gedung perkuliahan dan laboratorium FMIPA Universitas Negeri Malang",
    credit: "Kompleks Fakultas UM",
    title: "Kompleks 10 Fakultas, Lab Sains & Studio Praktik",
    desc: "Tiap fakultas punya gedung kuliah dan fasilitas praktik spesifiknya sendiri: mulai dari laboratorium sains FMIPA, bengkel rekayasa FT, studio desain & seni FS, sampai ruang simulasi klinis dan bisnis.",
    chips: ["Lab Sains & Teknik", "Studio Seni & Media", "Ruang Praktik Modern"] },
  { icon: "home", tag: "Hunian & Lokasi", color: "#C2410C",
    img: "assets/img/spot-asrama.jpg",
    alt: "Asrama Mahasiswa dan jalur teduh kampus Universitas Negeri Malang",
    credit: "Asrama Mahasiswa UM",
    title: "Asrama Mahasiswa & 3 Lokasi Kampus",
    desc: "UM menyediakan Asrama Mahasiswa bagi mahasiswa baru sekaligus ribuan pilihan kos terjangkau di sekitar Kampus 1 (Sumbersari), Kampus 2 (Sawojajar), dan Kampus 3 (Kota Blitar).",
    chips: ["Asrama Mahasiswa", "Kampus 1, 2 & 3", "Dekat Area Kos"] },
  { icon: "stage", tag: "Seni & Pameran", color: "#7E22CE",
    img: "assets/img/spot-sasbud.jpg?v=real2",
    alt: "Tampak depan Gedung Sasana Budaya Universitas Negeri Malang",
    credit: "Gedung Sasana Budaya UM",
    title: "Gedung Sasana Budaya & Sasana Krida",
    desc: "Dua gedung pertunjukan dan pameran andalan UM. Sasana Budaya di Jl. Semarang menjadi panggung pentas seni dan seminar, sedangkan Sasana Krida di Jl. Veteran siap menampung pameran dan job fair besar.",
    chips: ["Kapasitas ±500", "Panggung & Sound", "Pameran & Job Fair"] },
  { icon: "health", tag: "Kesehatan Kampus", color: "#0284C7",
    img: "assets/img/spot-klinik.jpg?v=real2",
    alt: "Tampak depan Gedung Klinik Pratama UPT Layanan Kesehatan Universitas Negeri Malang",
    credit: "Klinik Pratama · UPT Layanan Kesehatan UM",
    title: "Klinik Pratama UM (Paripurna)",
    desc: "Layanan kesehatan kampus berakreditasi Paripurna sekaligus FKTP BPJS Kesehatan di Kampus 1 Jl. Semarang. Melayani Poli Umum, Poli Gigi, KIA, sampai Farmasi biar kuliah di Malang tetap tenang.",
    chips: ["Akreditasi Paripurna", "FKTP BPJS", "Poli Umum & Gigi"] },
  { icon: "lab", tag: "Museum & Riset", color: "#0D9488",
    img: "assets/img/spot-lab-museum.jpg?v=real2",
    alt: "Tampak depan Gedung Museum Pembelajaran Universitas Negeri Malang di Gedung A14",
    credit: "Museum Pembelajaran UM (Gedung A14)",
    title: "Museum Pembelajaran & Lab Terpadu (UIL)",
    desc: "Museum Pembelajaran di Gedung A14 menyimpan lebih dari seribu koleksi sejarah pendidikan Indonesia, didukung UPT Laboratorium Terpadu (UIL) di GKB A19 serta Lab Edu TV di A20.",
    chips: ["Museum Pendidikan", "Lab Terpadu A19", "Lab Edu TV A20"] },
];

/* ==========================================================
   KEHIDUPAN KAMPUS: UKM RESMI UM (sumber: um.ac.id / kemahasiswaan UM; daftar & medsos dapat berubah tiap periode)
   Gambar tiap bidang berupa foto asli berlisensi terbuka di assets/img/ukm-*.jpg.
   ========================================================== */
const UKM = [
  { id: "penalaran", cat: "Penalaran", color: "#0B3C8C",
    img: "assets/img/ukm-penalaran.jpg?v=real2", alt: "Foto diskusi kelompok mahasiswa membahas riset dan tulisan di meja kerja",
    credit: "Diskusi & Riset · Foto: Stinglehammer (CC BY-SA 4.0)",
    summary: "Wadah buat kamu yang suka menulis, riset, debat, public speaking, dan aksi edukasi.",
    items: [
      { name: "UKM Penulis (UKMP)", focus: "Penulisan & Sastra",
        desc: "Mengembangkan minat kepenulisan kreatif maupun ilmiah mahasiswa lintas fakultas.",
        activities: "Pelatihan esai, cerpen, puisi & karya ilmiah, penerbitan buku antologi, diskusi sastra, hingga lomba menulis nasional.",
        ig: "ukmp_um" },
      { name: "UKM IPRI", focus: "Public Speaking & Debat",
        desc: "Ikatan Pecinta Retorika Indonesia yang melatih keberanian berbicara di depan umum, pidato, MC, dan argumen terstruktur.",
        activities: "Latihan retorika, public speaking, debat mahasiswa, dan kompetisi komunikasi tingkat regional/nasional." },
      { name: "UKM GEMAPEDIA", focus: "Edukasi & Pengabdian",
        desc: "Gerakan Mahasiswa Peduli Pendidikan yang fokus pada gerakan sosial dan pendidikan nonformal untuk anak-anak dan masyarakat.",
        activities: "Program pengabdian di Taman Belajar Masyarakat (TBM) seperti Bergema Edukama, edukasi kesehatan, gizi, dan lingkungan." },
      { name: "Cakra Riset", focus: "Riset & Karya Ilmiah",
        desc: "Mendorong budaya meneliti, berpikir kritis, dan penyusunan karya ilmiah mahasiswa UM.",
        activities: "Kajian riset multidisiplin, pendampingan karya tulis ilmiah, dan kolaborasi penelitian mahasiswa." },
    ] },

  { id: "seni", cat: "Kesenian", color: "#C2410C",
    img: "assets/img/ukm-seni.jpg?v=real2", alt: "Foto pementasan Tari Topeng Malangan yang penuh warna di atas panggung",
    credit: "Tari Topeng Malangan · Foto: Ivuvisual (CC BY-SA 4.0)",
    summary: "Salurkan bakat panggung, vokal, musik, tari, seni rupa, hingga perfilman.",
    items: [
      { name: "PSM Swara Satata Cakti (SSC)", focus: "Paduan Suara",
        desc: "Paduan suara mahasiswa UM yang aktif tampil di acara resmi maupun kompetisi nasional & internasional.",
        activities: "Latihan olah vokal & harmoni, Annual Concert tahunan, serta delegasi kompetisi paduan suara nasional/internasional." },
      { name: "STK Asri Kusuma", focus: "Tari & Karawitan",
        desc: "Sanggar Tari & Karawitan berdiri sejak 1981, melestarikan seni tari tradisional/kontemporer dan musik karawitan Nusantara.",
        activities: "Latihan tari & gamelan, pementasan Hari Tari Sedunia, pagelaran Dies Natalis, hingga Peksimida/Peksiminas." },
      { name: "Teater Hampa Indonesia", focus: "Seni Peran & Drama",
        desc: "Tempat belajar akting, nulis naskah, penyutradaraan, sampai tata panggung.",
        activities: "Latihan keaktoran, pementasan drama & monolog, kajian seni pertunjukan, serta festival teater.",
        ig: "teaterhampaindonesia" },
      { name: "Seni Musik OPUS 275", focus: "Musik & Band",
        desc: "Wadah mahasiswa pecinta musik instrumental, vokal, dan band kampus.",
        activities: "Latihan alat musik & ansambel, jamming, hingga pementasan konser musik kampus." },
      { name: "SAMIN (Sanggar Minat)", focus: "Seni Rupa, Desain & Kriya",
        desc: "Komunitas seni rupa, desain visual, dan kerajinan (fine art, design, and craft).",
        activities: "Pameran seni rupa tahunan, art tour, bincang seni, dan kegiatan kreatif keliling fakultas." },
      { name: "UKM Blero", focus: "Kentrung & Operet Kreasi",
        desc: "Menggabungkan kesenian tradisional kentrung dengan operet dan musik kreasi modern.",
        activities: "Pentas kentrung kreasi, pagelaran operet, dan sering tampil di festival budaya." },
      { name: "Cakra Sinema", focus: "Sinematografi & Film",
        desc: "Komunitas perfilman mahasiswa (di lingkungan FIS UM) bagi penyuka produksi dan kajian film.",
        activities: "Pemutaran film pendek, bedah film, diskusi bersama praktisi perfilman, dan proyek sinematografi." },
    ] },

  { id: "olahraga", cat: "Olahraga & Bela Diri", color: "#15803D",
    img: "assets/img/ukm-olahraga.jpg?v=real2", alt: "Foto pertandingan Pencak Silat di arena indoor bersama wasit dan penonton",
    credit: "Pencak Silat · Foto: Gunawan Kartapranata (CC BY-SA 3.0)",
    summary: "Jaga kebugaran, asah sportivitas, dan berprestasi di turnamen olahraga atau seni bela diri.",
    items: [
      { name: "UABB (Unit Aktivitas Bola Basket)", focus: "Olahraga Tim",
        desc: "Pembinaan teknik, strategi permainan, dan tim basket mahasiswa UM.",
        activities: "Latihan rutin di lapangan kampus, sparring, serta mengikuti kejuaraan basket antarkampus." },
      { name: "UABV (Unit Aktivitas Bola Voli)", focus: "Olahraga Tim",
        desc: "Fokus pada kekompakan tim, teknik servis, smash, dan pembinaan atlet voli mahasiswa.",
        activities: "Latihan rutin, uji tanding, dan delegasi turnamen voli regional maupun nasional." },
      { name: "UASB (Sepak Bola & Futsal)", focus: "Olahraga Tim",
        desc: "Mengasah fisik, taktik permainan, dan kerja sama tim di lapangan hijau maupun futsal.",
        activities: "Latihan rutin di stadion/lapangan UM, laga persahabatan, dan turnamen antarmahasiswa." },
      { name: "Badminton, Catur & Flag Football", focus: "Ketangkasan & Strategi",
        desc: "Wadah pecinta bulutangkis, olahraga asah otak catur, dan olahraga lapangan flag football.",
        activities: "Latihan rutin lintas fakultas, sparing internal, dan keikutsertaan di kejuaraan terbuka/Pomnas." },
      { name: "Pencak Silat (6 Perguruan)", focus: "Bela Diri Nusantara",
        desc: "Enam perguruan pencak silat resmi di bawah pembinaan UM: PSHT, Perisai Diri, Tapak Suci, Nur Harias, Merpati Putih, dan Pagar Nusa.",
        activities: "Latihan jurus & fisik rutin, ujian kenaikan tingkat/sabuk, pengesahan anggota, dan kejuaraan pencak silat.",
        ig: "ukmpshtum1922" },
      { name: "Taekwondo, Karate & Judo", focus: "Bela Diri Modern",
        desc: "Pembinaan bela diri Taekwondo, Karate (INKAI), dan Judo (PJSI) bagi pemula maupun atlet mahasiswa.",
        activities: "Latihan teknik tendangan/bantingan, ujian kenaikan sabuk, serta kejuaraan mahasiswa." },
    ] },

  { id: "khusus", cat: "Minat Khusus", color: "#0F766E",
    img: "assets/img/ukm-khusus.jpg?v=real2", alt: "Foto perkemahan tenda pendaki gunung di lereng pegunungan Indonesia saat pagi hari",
    credit: "Ekspedisi Gunung · Foto: Ar09 (CC BY-SA 4.0)",
    summary: "Keterampilan lapangan, jelajah alam, fotografi, marching band, kedisiplinan, dan kemanusiaan.",
    items: [
      { name: "MPA Jonggring Salaka", focus: "Pecinta Alam",
        desc: "Mahasiswa Pecinta Alam UM yang fokus pada petualangan alam bebas dan konservasi.",
        activities: "Pendakian gunung hutan, susur gua (caving), panjat tebing (rock climbing), arung jeram, dan konservasi lingkungan.",
        ig: "jonggringsalaka" },
      { name: "HIMAFO (Himpunan Mahasiswa Penggemar Fotografi)", focus: "Fotografi & Visual",
        desc: "Komunitas pecinta fotografi dan karya visual mahasiswa UM.",
        activities: "Diklat dasar fotografi, workshop visual, hunting foto bersama, dan pameran fotografi kampus.",
        ig: "himafo" },
      { name: "KSR-PMI (Korps Sukarela PMI)", focus: "Kemanusiaan & Medis",
        desc: "Bergerak di bidang kepalangmerahan, kesiapsiagaan medis, dan aksi sosial kebencanaan.",
        activities: "Pelatihan pertolongan pertama, tim medis acara kampus, donor darah, dan aksi kemanusiaan." },
      { name: "Marching Band (MBGWB)", focus: "Marching & Concert Band",
        desc: "Marching Band Gita Wahana Bhakti yang memadukan harmoni musik tiup/perkusi, koreografi lapangan, dan kedisiplinan tim.",
        activities: "Latihan musik & baris-berbaris, field show, konser musikal, hingga ajang nasional/internasional (Asian Music Games)." },
      { name: "Menwa 805", focus: "Kedisiplinan & Bela Negara",
        desc: "Satuan Resimen Mahasiswa 805 untuk pembinaan kepemimpinan, kedisiplinan, jiwa korsa, dan wawasan kebangsaan.",
        activities: "Pendidikan dasar kedisiplinan, pengamanan kegiatan kampus, dan pelatihan bela negara." },
      { name: "Pramuka UM", focus: "Kepanduan & Karakter",
        desc: "Gerakan Pramuka Gudep 04271–04272 tingkat perguruan tinggi untuk membentuk kemandirian dan kepedulian sosial.",
        activities: "Kegiatan kepramukaan pandega, pengabdian masyarakat, dan perkemahan bakti." },
      { name: "Paguyuban Duta Kampus UM", focus: "Representasi & Protokoler",
        desc: "Mahasiswa terpilih yang menjadi representasi citra positif Universitas Negeri Malang.",
        activities: "Protokoler & memandu acara resmi universitas, menyambut tamu kehormatan, serta sosialisasi PMB UM." },
    ] },

  { id: "sosial", cat: "Kesejahteraan & Sosial", color: "#A16207",
    img: "assets/img/ukm-sosial.jpg?v=real2", alt: "Foto relawan mahasiswa melakukan penanaman bibit pohon bersama di area terbuka",
    credit: "Aksi Hijau & Relawan · Foto: Ashour Rehana (CC BY-NC-SA 2.0)",
    summary: "Berkontribusi lewat kewirausahaan koperasi, inklusi disabilitas, lingkungan hijau, dan kampanye positif.",
    items: [
      { name: "KOPMA (Koperasi Mahasiswa)", focus: "Kewirausahaan & Bisnis",
        desc: "Belajar manajemen bisnis, koperasi, dan kewirausahaan secara langsung di kampus.",
        activities: "Mengelola unit-unit usaha mahasiswa, pendidikan perkoperasian, dan pelatihan bisnis." },
      { name: "UKM GEMPITA", focus: "Inklusi & Relawan",
        desc: "Gerakan Mahasiswa Peduli Inklusi & Disabilitas yang mewujudkan lingkungan kampus UM ramah dan inklusif.",
        activities: "Relawan pendamping akademik/non-akademik mahasiswa difabel dan ajang tahunan Gempita Inclusion Competition (GIC)." },
      { name: "UKM BHUMI", focus: "Lingkungan & Green Campus",
        desc: "Bersama Hijaukan UM & Indonesia yang menggerakkan aksi nyata pelestarian alam dan implementasi kampus hijau.",
        activities: "Penanaman pohon, kampanye kebersihan, edukasi pengelolaan sampah, dan konservasi lingkungan." },
      { name: "UKM GERMAN", focus: "Edukasi & Pencegahan NAPZA",
        desc: "Gerakan Mahasiswa Anti Narkoba yang aktif mengampanyekan pencegahan penyalahgunaan NAPZA di kampus dan masyarakat.",
        activities: "Sosialisasi anti-narkoba, kampanye edukasi digital, dan kolaborasi relawan." },
      { name: "Formadiksi UM", focus: "Komunitas Penerima KIP Kuliah",
        desc: "Forum resmi mahasiswa penerima KIP Kuliah UM untuk saling mendukung dan berkembang.",
        activities: "Pendampingan mahasiswa baru, Students' Capacity Development Program (SCDP), dan advokasi kesejahteraan." },
    ] },

  { id: "rohani", cat: "Kerohanian", color: "#7E22CE",
    img: "assets/img/ukm-rohani.jpg?v=real2", alt: "Foto interior ruang ibadah masjid tradisional Indonesia yang hangat dan teduh",
    credit: "Ruang Ibadah · Foto: Saipullah Srg (CC BY-SA 4.0)",
    summary: "Ruang pembinaan spiritual, kajian keagamaan, dan kebersamaan lintas iman yang harmonis di kampus.",
    items: [
      { name: "BDM Al-Hikmah", focus: "Kerohanian Islam",
        desc: "Badan Dakwah Masjid Al-Hikmah, unit kegiatan mahasiswa Islam yang berpusat di Masjid Al-Hikmah UM.",
        activities: "Kajian keislaman rutin, pembinaan karakter, dakwah kampus, dan peringatan hari besar Islam." },
      { name: "Al-Qur'an Study Club (ASC)", focus: "Kajian Al-Qur'an",
        desc: "Berfokus pada pendalaman, tilawah, dan pembumian nilai-nilai Al-Qur'an di lingkungan kampus.",
        activities: "Tahsin/tahfidz, kajian tematik Al-Qur'an, dan pembinaan Musabaqah Tilawatil Qur'an Mahasiswa (MTQMN)." },
      { name: "IMAKRIS, IKK & KMHD", focus: "Kerohanian Kristen, Katolik & Hindu",
        desc: "Wadah pembinaan iman dan kekeluargaan bagi mahasiswa Kristen (IMAKRIS), Katolik (IKK), dan Hindu (KMHD).",
        activities: "Persekutuan/ibadah rutin, bakti sosial, retret, dan perayaan hari besar keagamaan bersama." },
    ] },
];

const UKM_JOIN = [
  { step: "1", title: "Kunjungi UKM Day (Expo UKM)", text: "Di akhir rangkaian PKKMB (area kampus / Stadion Cakrawala), seluruh UKM buka stan. Kamu bisa lihat demo penampilan dan tanya langsung ke pengurus." },
  { step: "2", title: "Cek Katalog Ormawa & Media Sosial", text: "Pantau Katalog Ormawa di pkkmb.um.ac.id serta akun Instagram UKM incaran untuk jadwal Open Recruitment (Oprec) di awal semester." },
  { step: "3", title: "Daftar & Ikuti Seleksi/Diklat", text: "Isi formulir, lalu ikuti wawancara, uji bakat, atau diklat sesuai karakter UKM. Tips: pilih 1–2 UKM dulu supaya jadwal kuliah tetap aman." },
];

/* Pengalaman Kuliah & Peluang Global di UM (sumber resmi: um.ac.id, seleksi.um.ac.id, oia.um.ac.id, kampusmerdeka.um.ac.id) */
const CAMPUS_EXP = [
  {
    badge: "Go Global · OIA & IUP UM",
    color: "#0284C7",
    title: "Kelas Internasional (IUP) & Program ke Luar Negeri",
    desc: "Pengen ngerasain kuliah rasa internasional? UM membuka Seleksi Mandiri Kelas Internasional (IUP) dengan syarat acuan rapor minimal 75 dan TOEFL ITP 450 / IELTS 5,5, plus kesempatan kuliah ke kampus mitra di Jepang, Korea Selatan, Taiwan, Malaysia, Thailand, sampai Eropa.",
    chips: ["Double & Joint Degree", "Student Exchange 1–2 Smt", "SEA-Teacher & IISMA", "KKN Internasional"],
    links: [
      { label: "Info IUP di seleksi.um.ac.id", href: "https://seleksi.um.ac.id" },
      { label: "Mobilitas Global (OIA UM)", href: "https://oia.um.ac.id" },
    ],
  },
  {
    badge: "Kuliah Fleksibel · MBKM UM",
    color: "#FFB703",
    title: "Magang Industri, Asistensi Mengajar & Opsi Non-Skripsi",
    desc: "Kuliah di UM nggak melulu duduk di kelas. Kamu bisa konversi sampai 20 SKS per semester lewat Magang Industri, Asistensi Mengajar di sekolah mitra, atau KKN Tematik. Di banyak prodi, artikel jurnal ilmiah atau proyek karya nyata juga bisa jadi tugas akhir sesuai aturan departemen.",
    chips: ["Asistensi Mengajar (20 SKS)", "Magang Industri", "KKN Tematik", "Opsi Artikel Jurnal / Proyek"],
    links: [
      { label: "Portal MBKM UM", href: "https://kampusmerdeka.um.ac.id" },
    ],
  },
];

/* ==========================================================
   PRESTASI MAHASISWA & KAMPUS UM (foto dokumentasi asli & data terverifikasi dari um.ac.id, media nasional & semeruteam.um.ac.id)
   ========================================================== */
const ACHIEVEMENTS = {
  items: [
    {
      cat: "Otomotif · Internasional",
      badge: "Juara 1 Qatar & 8× KMHE",
      color: "#0B3C8C",
      img: "assets/img/ach-semeru.jpg",
      alt: "Foto asli Semeru Team Universitas Negeri Malang bersama dua mobil hemat energi di pit Shell Eco-marathon Qatar",
      credit: "Dok. Semeru Team UM · Shell Eco-marathon Qatar",
      title: "Semeru Team UM (Mobil Hemat Energi)",
      desc: "Meraih Juara 1 Prototype ICE (1.108,8 km/l) dan Juara 3 Urban Concept ICE di Shell Eco-marathon Qatar 2026 sekaligus lolos Global Championship Qualifier 2027, serta mempertahankan Juara 1 KMHE delapan tahun berturut-turut (2018–2026).",
      meta: "Shell Eco-marathon Qatar 2026 · KMHE",
      link: "https://semeruteam.um.ac.id",
      linkLabel: "semeruteam.um.ac.id",
    },
    {
      cat: "Riset & Ilmiah · Nasional",
      badge: "6 Besar Nasional",
      color: "#1D4ED8",
      img: "assets/img/ach-pimnas.jpg",
      alt: "Foto asli kontingen mahasiswa Universitas Negeri Malang saat penutupan dan penganugerahan PIMNAS ke-39 di UNDIP Semarang",
      credit: "Dok. Kontingen UM · PIMNAS ke-39 UNDIP",
      title: "Kontingen PIMNAS ke-39 (10 Penghargaan)",
      desc: "Meloloskan 18 tim finalis (90 mahasiswa) dan melesat 7 peringkat ke posisi 6 besar nasional di PIMNAS ke-39 Universitas Diponegoro dengan memborong 1 Emas, 3 Perak, 5 Perunggu, dan 1 Juara Favorit.",
      meta: "Pekan Ilmiah Mahasiswa Nasional · 2026",
    },
    {
      cat: "Mobil Listrik & Drone · Nasional",
      badge: "Juara Umum KMLI",
      color: "#0F766E",
      img: "assets/img/ach-kmli.webp",
      alt: "Foto asli tim mahasiswa Universitas Negeri Malang merayakan gelar Juara Umum KMLI 2026 sambil membawa piala dan bendera UM",
      credit: "Dok. REV Team & Kontingen UM · KMLI & KRTI 2026",
      title: "REV Team (Juara Umum KMLI) & Tim KRTI",
      desc: "REV Team UM menyabet Juara Umum Kompetisi Mobil Listrik Indonesia (KMLI) 2026 di Polban (Juara 1 Desain, Juara 1 Percepatan, Juara 2 Daya Tanjak), didampingi Cakrawala Team 2 dan Wisanggeni yang meraih prestasi di KRTI 2026 IKN.",
      meta: "KMLI 2026 Polban · KRTI 2026 IKN",
    },
    {
      cat: "Olahraga · Regional & Nasional",
      badge: "97 Medali POMPROV",
      color: "#15803D",
      img: "assets/img/ach-pomprov.jpg",
      alt: "Foto asli atlet mahasiswa Universitas Negeri Malang di podium pertama membawa bendera UM pada POMPROV Jawa Timur",
      credit: "Dok. Kontingen Olahraga UM · POMPROV Jatim",
      title: "Kontingen Olahraga UM (POMPROV & POMNAS)",
      desc: "Meraih Runner-up Umum POMPROV III Jawa Timur dengan total 97 medali (29 Emas, 35 Perak, 33 Perunggu), serta menyumbang medali Emas dan Perak pada POMNAS XIX Semarang dari cabang Golf, Panahan, dan cabang unggulan lainnya.",
      meta: "POMPROV III Jatim · POMNAS XIX",
    },
    {
      cat: "Seni & Budaya · Internasional",
      badge: "4 Trofi Internasional",
      color: "#B45309",
      img: "assets/img/ach-psm.jpg",
      alt: "Foto asli penampilan panggung Paduan Suara Mahasiswa Swara Satata Cakti Universitas Negeri Malang",
      credit: "Dok. PSM Swara Satata Çakti UM",
      title: "PSM Swara Satata Çakti (Paduan Suara)",
      desc: "Paduan Suara Mahasiswa UM memborong 4 gelar di 3rd Soegijapranata International Choir Competition: 1st Runner-up Grand Prix Champion, Gold Medal Sacred Music, 2nd Place Gold Medal Mixed Category, dan Konduktor Terbaik.",
      meta: "Soegijapranata International Choir Competition",
    },
    {
      cat: "Reputasi Kampus · Dunia",
      badge: "#155 UI GreenMetric",
      color: "#7E22CE",
      img: "assets/img/kampus-udara.jpg",
      alt: "Foto udara Kampus 1 dan Graha Rektorat Universitas Negeri Malang",
      credit: "Foto: Universitas Negeri Malang, CC BY-SA 4.0",
      title: "Kampus Hijau Dunia, QS & Akreditasi Jerman",
      desc: "Peringkat #155 dunia dan Top 3 nasional kategori LPTK di UI GreenMetric 2026, berakreditasi Institusi Unggul BAN-PT (s.d. 2030), masuk pemeringkatan QS World University Rankings, serta memiliki prodi terakreditasi internasional AQAS dan ASIIN.",
      meta: "UI GreenMetric · QS WUR · AQAS & ASIIN",
    },
  ],
  highlights: [
    {
      tag: "TIK & Animasi",
      title: "GEMASTIK XIX 2026 · 4 Besar Nasional",
      text: "UM menembus 4 besar nasional bidang teknologi informasi dan komunikasi sekaligus mencetak sejarah Medali Emas pertama di divisi Animasi.",
    },
    {
      tag: "Kerohanian & Ilmiah",
      title: "MTQMN XVIII · Karya Tulis Al-Qur'an",
      text: "Kafilah mahasiswa lintas fakultas UM meraih penghargaan Juara Harapan III cabang Musabaqah Karya Tulis Ilmiah Al-Qur'an (MKTIQ) tingkat nasional.",
    },
  ],
  ctaText: "Masih banyak lagi prestasi keren mahasiswa UM di tingkat nasional sampai dunia. Yuk jadi bagian dari mahasiswa berprestasi UM berikutnya!",
  ctaLabel: "Lihat berita prestasi terbaru di um.ac.id",
  ctaLink: "https://um.ac.id",
};

/* ==========================================================
   QUIZ "Kamu cocok jurusan apa?" — Model Hybrid (Bidang Minat × Jalur × RIASEC)
   12 pertanyaan terarah mencakup 80 prodi S1 & D4 di 10 fakultas UM.
   Dimensi RIASEC: R Realistic, I Investigative, A Artistic, S Social, E Enterprising, C Conventional.
   Micro-domain: it, eng, arch_des, cul_fash, sains, health, sport, psych, lang, comm_tour, law_soc, biz.
   Jalur (trk): edu (Kependidikan), pure (S1 Non-Kependidikan), voc (Vokasi D4).
   CATATAN: profil prodi = panduan awal minat (bukan tes psikologi resmi UM).
   ========================================================== */
const RIASEC = {
  R: "Praktis & teknis", I: "Analitis & penasaran", A: "Kreatif & ekspresif",
  S: "Peduli & suka membantu", E: "Pemimpin & penggerak", C: "Teliti & terstruktur",
};

const QUIZ_DOMAINS = {
  it:        "teknologi digital & informatika",
  eng:       "rekayasa & teknik",
  arch_des:  "desain visual, seni & arsitektur",
  cul_fash:  "kuliner & tata busana",
  sains:     "matematika & sains eksakta",
  health:    "kesehatan & medis",
  sport:     "olahraga & kebugaran",
  psych:     "psikologi & pendampingan manusia",
  lang:      "bahasa & sastra",
  comm_tour: "komunikasi, media & pariwisata",
  law_soc:   "hukum, sosial & humaniora",
  biz:       "bisnis, ekonomi & manajemen",
};

const QUIZ_TRACKS = {
  edu:  "Kependidikan (Guru / Pendidik)",
  pure: "S1 Non-Kependidikan (Profesional / Riset)",
  voc:  "Vokasi D4 (Sarjana Terapan / Praktik)",
  flex: "Fleksibel (S1 / D4)",
};

const QUIZ = [
  {
    q: "Bidang mana yang paling bikin kamu tertarik buat dipelajari lebih dalam?",
    grid: 2,
    opts: [
      { t: "Komputer, aplikasi, AI, atau teknologi digital", w: { I: 2, R: 2 }, dom: { it: 4.5 } },
      { t: "Mesin, otomotif, listrik, bangunan, atau rekayasa teknik", w: { R: 3, I: 1 }, dom: { eng: 4.5 } },
      { t: "Sains (Matematika, Fisika, Kimia, Biologi) atau dunia kesehatan & medis", w: { I: 3, S: 1 }, dom: { sains: 3.5, health: 3.5 } },
      { t: "Desain visual, animasi, arsitektur, seni, kuliner, atau fesyen", w: { A: 3, R: 1 }, dom: { arch_des: 3.5, cul_fash: 3.5 } },
      { t: "Bisnis, manajemen, akuntansi, hukum, komunikasi, atau pariwisata", w: { E: 3, C: 1 }, dom: { biz: 3.5, law_soc: 3.2, comm_tour: 3.5 } },
      { t: "Bahasa & sastra, psikologi, pendidikan/mengajar, atau olahraga", w: { S: 3, A: 1 }, dom: { lang: 3.5, psych: 3.5, sport: 3.5 } },
    ],
  },
  {
    q: "Kalau boleh langsung masuk ruang praktik kampus hari ini, tempat mana yang pengen kamu kunjungi duluan?",
    grid: 2,
    opts: [
      { t: "Lab pemrograman, studio animasi/desain, atau studio arsitektur", w: { A: 2, I: 2, R: 1 }, dom: { it: 3.5, arch_des: 4 } },
      { t: "Bengkel otomotif/manufaktur, lab elektro, atau lab teknik sipil & lingkungan", w: { R: 3, I: 2 }, dom: { eng: 4.5 } },
      { t: "Rumah sakit/klinik simulasi, lab gizi, atau ruang konseling psikologi", w: { S: 3, I: 2 }, dom: { health: 4, psych: 4 } },
      { t: "Lab riset sains/bioteknologi, ruang statistik/aktuaria, atau lab keuangan & akuntansi", w: { I: 3, C: 3 }, dom: { sains: 4.5, biz: 3.5 } },
      { t: "Dapur kuliner profesional, studio mode/busana, atau stadion & sport center", w: { R: 3, A: 2 }, dom: { cul_fash: 4.5, sport: 4.5 } },
      { t: "Studio penyiaran & media, ruang sidang hukum, atau pusat bahasa & sastra", w: { E: 2, A: 2, S: 2 }, dom: { comm_tour: 4, law_soc: 4, lang: 4 } },
    ],
  },
  {
    q: "Soal jalur kuliah dan rencana karier nanti, mana yang paling cocok buatmu?",
    opts: [
      { t: "Ingin jadi guru, dosen, konselor sekolah, atau berkarya di dunia pendidikan", w: { S: 3, I: 1 }, trk: { edu: 5.5, pure: -2, voc: -2.5 }, dom: { psych: 1 } },
      { t: "Ingin jalur S1 non-kependidikan: jadi profesional, engineer, dokter, atau praktisi industri", w: { I: 2, E: 2 }, trk: { pure: 5.5, voc: 0.5, edu: -4.5 } },
      { t: "Ingin kuliah Vokasi (D4) yang porsi praktiknya besar dan cepat siap kerja di lapangan", w: { R: 3, C: 1 }, trk: { voc: 6, pure: 0.5, edu: -4 } },
      { t: "Masih terbuka! Kependidikan, S1 murni, atau D4 sama-sama oke asal bidangnya pas", w: { I: 1, S: 1, R: 1, E: 1 }, trk: { pure: 1.5, edu: 1.5, voc: 1.5 } },
    ],
  },
  {
    q: "Di sekolah, kelompok pelajaran atau kegiatan mana yang biasanya paling kamu kuasai?",
    opts: [
      { t: "Matematika, Fisika, Kimia, Biologi, atau Informatika", w: { I: 3, R: 1 }, dom: { sains: 3, it: 2.5, eng: 2.5, health: 2.5 } },
      { t: "Ekonomi, Akuntansi, Sosiologi, Geografi, Sejarah, atau PPKn", w: { E: 2, C: 2, S: 1 }, dom: { biz: 3, law_soc: 3, comm_tour: 1.5 } },
      { t: "Bahasa Indonesia, Bahasa Inggris/Asing, Seni Budaya, atau Desain/Kriya", w: { A: 3, S: 1 }, dom: { lang: 3.5, arch_des: 2.5, comm_tour: 2 } },
      { t: "Olahraga (PJOK), Prakarya/Tata Boga/Busana, PMR/Kesehatan, atau kegiatan BK & OSIS", w: { R: 2, S: 3 }, dom: { sport: 3.5, cul_fash: 3, psych: 2.5, health: 1.5 } },
    ],
  },
  {
    q: "Pas weekend kosong, aktivitas mana yang paling bikin kamu betah berjam-jam?",
    opts: [
      { t: "Ngulik komputer/aplikasi, ngoprek mesin/elektronika, atau bikin proyek teknis", w: { R: 3, I: 2 }, dom: { it: 3, eng: 3 } },
      { t: "Baca/nonton sains, info kesehatan, psikologi manusia, atau bahas sejarah & hukum", w: { I: 3 }, dom: { sains: 2.5, health: 2.5, psych: 2.5, law_soc: 2.5 } },
      { t: "Menggambar, edit konten visual, masak/eksperimen resep, styling baju, atau menulis", w: { A: 3 }, dom: { arch_des: 3, cul_fash: 3, lang: 2.5, comm_tour: 2 } },
      { t: "Olahraga bareng, jualan/bikin ide bisnis, ikut event/jalan-jalan, atau aksi relawan", w: { E: 2, S: 2, R: 1 }, dom: { sport: 3, biz: 2.5, comm_tour: 2.5, psych: 1.5 } },
    ],
  },
  {
    q: "Saat ada proyek kelompok besar, kamu paling nyaman mengambil peran sebagai...",
    opts: [
      { t: "Koordinator yang bagi tugas, negosiasi, dan tampil presentasi di depan", w: { E: 3, S: 1 }, dom: { biz: 2.5, comm_tour: 2.5, law_soc: 2 } },
      { t: "Pengelola data, anggaran, jadwal, atau dokumen biar semuanya rapi & akurat", w: { C: 3, I: 1 }, dom: { biz: 2.5, sains: 2, it: 1.5, lang: 1 } },
      { t: "Desainer tampilan, pembuat konten, penulis naskah, atau pengarah gaya karya", w: { A: 3 }, dom: { arch_des: 3, comm_tour: 2.5, cul_fash: 2, lang: 2 } },
      { t: "Eksekutor teknis di lapangan/lab atau pendamping anggota yang butuh bantuan", w: { R: 2, S: 2, I: 1 }, dom: { eng: 2.5, health: 2.5, psych: 2.5, sport: 2, sains: 1.5 } },
    ],
  },
  {
    q: "Jujur aja, seberapa nyaman kamu kalau kuliahnya banyak hitung-hitungan, rumus, atau logika angka?",
    opts: [
      { t: "Sangat nyaman! Aku malah suka matematika, statistik, fisika, atau algoritma", w: { I: 3, C: 2 }, dom: { sains: 3.5, it: 3, eng: 2.5, biz: 1.5 } },
      { t: "Cukup nyaman kalau diterapkan ke hal nyata seperti akuntansi, bisnis, teknik, atau medis/gizi", w: { C: 2, R: 2, E: 1 }, dom: { biz: 2.5, eng: 2, health: 2, it: 1.5 } },
      { t: "Lebih nyaman analisis manusia, bacaan, bahasa, hukum, atau sosial dibanding rumus berat", w: { S: 2, A: 2, E: 1 }, dom: { law_soc: 3, lang: 3, psych: 3, comm_tour: 2.5, health: 1 }, avoidDom: { sains: -2.5, eng: -2 } },
      { t: "Kurang suka rumus rumit; aku lebih bersinar di praktik kreatif, visual, kuliner, atau lapangan", w: { A: 3, R: 2 }, dom: { arch_des: 2.5, cul_fash: 3, sport: 3, comm_tour: 2 }, avoidDom: { sains: -3.5, eng: -1.5, it: -1.5 } },
    ],
  },
  {
    q: "Masalah dunia nyata mana yang paling ingin kamu bantu pecahkan lewat ilmumu?",
    opts: [
      { t: "Bikin aplikasi pintar, infrastruktur kuat, energi bersih, atau inovasi sains & industri", w: { R: 2, I: 3 }, dom: { it: 3.5, eng: 3.5, sains: 2.5 } },
      { t: "Meningkatkan kesehatan, gizi, kebugaran atlet, atau kesehatan mental masyarakat", w: { S: 3, I: 2 }, dom: { health: 3.5, sport: 3, psych: 3.5 } },
      { t: "Memajukan bisnis, ekonomi kreatif, keadilan hukum, media positif, atau pariwisata", w: { E: 3, S: 1 }, dom: { biz: 3, law_soc: 3, comm_tour: 3.5, cul_fash: 1.5 } },
      { t: "Menciptakan karya seni/desain berkesan, melestarikan bahasa & budaya, atau memajukan pendidikan", w: { A: 3, S: 2 }, dom: { arch_des: 3, lang: 3.5, psych: 2 }, trk: { edu: 1.2 } },
    ],
  },
  {
    q: "Aktivitas kerja harian seperti apa yang paling tidak bikin kamu cepat bosan?",
    opts: [
      { t: "Bekerja fokus dengan kode, data, laporan keuangan, regulasi, atau sistem terstruktur", w: { C: 3, I: 2 }, dom: { it: 3, biz: 3, sains: 2, law_soc: 2 } },
      { t: "Bergerak aktif di lapangan, bengkel, proyek konstruksi, lab alam, atau arena olahraga", w: { R: 4 }, dom: { eng: 3, sport: 3.5, sains: 1.5 } },
      { t: "Bikin karya nyata dengan rasa estetika: desain, animasi, ruang bangunan, masakan, atau busana", w: { A: 3, R: 2 }, dom: { arch_des: 3.5, cul_fash: 3.5 } },
      { t: "Berinteraksi langsung: mengajar, merawat pasien, konseling, atau komunikasi lintas budaya", w: { S: 4 }, dom: { health: 2.5, psych: 3.5, lang: 2.5, comm_tour: 2.5 } },
    ],
  },
  {
    q: "Cara menyampaikan ide atau hasil kerja mana yang paling kamu kuasai?",
    opts: [
      { t: "Lewat bahasa tulis/lisan, bahasa asing, sastra, atau mengkurasi bacaan & arsip", w: { A: 2, S: 2, C: 1 }, dom: { lang: 4.5, law_soc: 1 } },
      { t: "Lewat visual & karya rupa: gambar, animasi, sketsa arsitektur, fesyen, atau plating kuliner", w: { A: 4 }, dom: { arch_des: 4, cul_fash: 4 } },
      { t: "Lewat tampil di depan publik/kamera, kampanye media, PR, pemasaran, atau event & wisata", w: { E: 3, S: 2 }, dom: { comm_tour: 4.5, biz: 2.5 } },
      { t: "Lewat argumen hukum/data, riset ilmiah, prototipe alat, atau praktik medis & olahraga", w: { I: 2, R: 2, C: 1 }, dom: { law_soc: 3.5, it: 2.5, eng: 2.5, sains: 2.5, health: 2.5, sport: 2.5 } },
    ],
  },
  {
    q: "Kalau memotret dirimu 5 tahun setelah lulus kuliah, kamu paling bahagia kerja di mana?",
    opts: [
      { t: "Perusahaan teknologi, industri manufaktur/energi, proyek sipil, atau biro arsitektur", w: { R: 2, I: 2 }, dom: { it: 3.5, eng: 3.5, arch_des: 2 } },
      { t: "Rumah sakit/klinik, lab riset farmasi & pangan, lembaga kesehatan, atau biro psikologi & HRD", w: { I: 2, S: 3 }, dom: { health: 3.5, sains: 2.5, psych: 3.5 } },
      { t: "Korporasi/perbankan, kantor hukum/pemerintahan, agensi media/PR, atau hotel & pariwisata", w: { E: 3, C: 2 }, dom: { biz: 3.5, law_soc: 3.5, comm_tour: 3.5 } },
      { t: "Sekolah/lembaga pendidikan, studio desain/kuliner/fesyen, lembaga bahasa, atau klub olahraga", w: { A: 2, S: 2 }, dom: { lang: 3, cul_fash: 3, sport: 3, arch_des: 2, psych: 1.5 }, trk: { edu: 1.2 } },
    ],
  },
  {
    q: "Terakhir! Hal utama apa yang paling kamu cari dari jurusan kuliah pilihanmu di UM?",
    opts: [
      { t: "Ilmu terapan konkret, banyak praktikum alat/studio/dapur/lapangan, dan skill siap pakai", w: { R: 3 }, trk: { voc: 2.5, pure: 1 }, dom: { eng: 1.5, cul_fash: 2, arch_des: 1.5, sport: 1.5, it: 1.5 } },
      { t: "Kedalaman analisis, riset ilmiah, pemecahan masalah kompleks, dan dasar teori yang kuat", w: { I: 3 }, trk: { pure: 2.5 }, dom: { sains: 2.5, health: 2, it: 2, law_soc: 1.5, psych: 1.5 } },
      { t: "Ruang luas buat kreativitas, komunikasi, bahasa, budaya, dan membangun relasi atau bisnis", w: { A: 2, E: 2 }, trk: { pure: 1.5, voc: 1 }, dom: { arch_des: 2, comm_tour: 2.5, lang: 2.5, biz: 2.5 } },
      { t: "Kesempatan mengajar, membimbing, melayani sesama, dan berdampak langsung ke orang banyak", w: { S: 3 }, trk: { edu: 2.5 }, dom: { psych: 2.5, health: 2, sport: 1.5, law_soc: 1 } },
    ],
  },
];

/* Profil lengkap SELURUH 80 prodi S1 & D4 UM: [R,I,A,S,E,C], domain (jumlah bobot = 1.0), dan jalur (edu/pure/voc). */
const PRODI_PROFILES = [
  /* FIP (7) */
  { lvl: "S1", n: "Bimbingan dan Konseling", v: [0, 3, 1, 5, 2, 2], dom: { psych: 0.90, health: 0.10 }, trk: "edu" },
  { lvl: "S1", n: "Teknologi Pendidikan", v: [2, 3, 3, 3, 2, 3], dom: { it: 0.55, psych: 0.30, arch_des: 0.15 }, trk: "edu" },
  { lvl: "S1", n: "Manajemen Pendidikan", v: [0, 2, 1, 4, 5, 4], dom: { biz: 0.55, psych: 0.45 }, trk: "edu" },
  { lvl: "S1", n: "Pendidikan Nonformal", v: [1, 2, 1, 5, 3, 2], dom: { psych: 0.65, law_soc: 0.35 }, trk: "edu" },
  { lvl: "S1", n: "Pendidikan Guru Sekolah Dasar", v: [1, 2, 2, 5, 2, 2], dom: { psych: 1.0 }, trk: "edu" },
  { lvl: "S1", n: "Pendidikan Guru Pendidikan Anak Usia Dini", v: [1, 1, 4, 5, 1, 2], dom: { psych: 0.85, arch_des: 0.15 }, trk: "edu" },
  { lvl: "S1", n: "Pendidikan Khusus", v: [1, 3, 1, 5, 1, 2], dom: { psych: 0.80, health: 0.20 }, trk: "edu" },

  /* FS (11) */
  { lvl: "S1", n: "Pendidikan Bahasa, Sastra Indonesia dan Daerah", v: [0, 2, 4, 5, 1, 2], dom: { lang: 1.0 }, trk: "edu" },
  { lvl: "S1", n: "Bahasa dan Sastra Indonesia", v: [0, 3, 5, 2, 1, 2], dom: { lang: 0.90, comm_tour: 0.10 }, trk: "pure" },
  { lvl: "S1", n: "Ilmu Perpustakaan", v: [0, 3, 1, 3, 1, 5], dom: { lang: 0.65, it: 0.20, biz: 0.15 }, trk: "pure" },
  { lvl: "S1", n: "Pendidikan Bahasa Inggris", v: [0, 2, 3, 5, 3, 2], dom: { lang: 0.90, comm_tour: 0.10 }, trk: "edu" },
  { lvl: "S1", n: "Bahasa dan Sastra Inggris", v: [0, 3, 5, 3, 3, 2], dom: { lang: 0.85, comm_tour: 0.15 }, trk: "pure" },
  { lvl: "S1", n: "Pendidikan Bahasa Arab", v: [0, 3, 3, 5, 1, 3], dom: { lang: 0.90, law_soc: 0.10 }, trk: "edu" },
  { lvl: "S1", n: "Pendidikan Bahasa Jerman", v: [0, 3, 3, 4, 2, 3], dom: { lang: 0.95, comm_tour: 0.05 }, trk: "edu" },
  { lvl: "S1", n: "Pendidikan Bahasa Mandarin", v: [0, 3, 3, 4, 3, 3], dom: { lang: 0.85, biz: 0.15 }, trk: "edu" },
  { lvl: "S1", n: "Pendidikan Seni Rupa", v: [2, 1, 5, 4, 1, 1], dom: { arch_des: 1.0 }, trk: "edu" },
  { lvl: "S1", n: "Pendidikan Seni Pertunjukan", v: [2, 1, 5, 5, 2, 1], dom: { arch_des: 0.85, comm_tour: 0.15 }, trk: "edu" },
  { lvl: "S1", n: "Desain Komunikasi Visual", v: [2, 2, 5, 1, 3, 2], dom: { arch_des: 0.90, comm_tour: 0.10 }, trk: "pure" },

  /* FMIPA (12) */
  { lvl: "S1", n: "Pendidikan Matematika", v: [1, 5, 1, 4, 1, 4], dom: { sains: 1.0 }, trk: "edu" },
  { lvl: "S1", n: "Matematika", v: [1, 5, 1, 1, 1, 4], dom: { sains: 0.85, it: 0.15 }, trk: "pure" },
  { lvl: "S1", n: "Sains Aktuaria", v: [0, 5, 0, 0, 3, 5], dom: { sains: 0.65, biz: 0.35 }, trk: "pure" },
  { lvl: "S1", n: "Pendidikan Fisika", v: [3, 5, 1, 4, 1, 2], dom: { sains: 0.85, eng: 0.15 }, trk: "edu" },
  { lvl: "S1", n: "Fisika", v: [3, 5, 1, 0, 1, 2], dom: { sains: 0.80, eng: 0.20 }, trk: "pure" },
  { lvl: "S1", n: "Pendidikan Kimia", v: [3, 5, 1, 4, 1, 3], dom: { sains: 0.90, health: 0.10 }, trk: "edu" },
  { lvl: "S1", n: "Kimia", v: [4, 5, 1, 0, 1, 3], dom: { sains: 0.85, health: 0.15 }, trk: "pure" },
  { lvl: "S1", n: "Pendidikan Biologi", v: [2, 4, 1, 4, 1, 2], dom: { sains: 0.75, health: 0.25 }, trk: "edu" },
  { lvl: "S1", n: "Biologi", v: [3, 5, 1, 1, 0, 2], dom: { sains: 0.80, health: 0.20 }, trk: "pure" },
  { lvl: "S1", n: "Bioteknologi", v: [4, 5, 1, 1, 1, 3], dom: { sains: 0.70, health: 0.20, it: 0.10 }, trk: "pure" },
  { lvl: "S1", n: "Gizi", v: [3, 4, 1, 4, 1, 2], dom: { health: 0.70, sains: 0.30 }, trk: "pure" },
  { lvl: "S1", n: "Pendidikan Ilmu Pengetahuan Alam", v: [2, 4, 1, 5, 1, 2], dom: { sains: 0.90, psych: 0.10 }, trk: "edu" },

  /* FEB (7) */
  { lvl: "S1", n: "Pendidikan Bisnis", v: [0, 1, 2, 4, 5, 3], dom: { biz: 0.90, comm_tour: 0.10 }, trk: "edu" },
  { lvl: "S1", n: "Pendidikan Administrasi Perkantoran", v: [0, 1, 1, 4, 3, 5], dom: { biz: 0.90, lang: 0.10 }, trk: "edu" },
  { lvl: "S1", n: "Manajemen", v: [0, 2, 1, 3, 5, 3], dom: { biz: 0.90, comm_tour: 0.10 }, trk: "pure" },
  { lvl: "S1", n: "Pendidikan Akuntansi", v: [0, 2, 0, 4, 2, 5], dom: { biz: 1.0 }, trk: "edu" },
  { lvl: "S1", n: "Akuntansi", v: [0, 3, 0, 1, 2, 5], dom: { biz: 0.85, sains: 0.15 }, trk: "pure" },
  { lvl: "S1", n: "Pendidikan Ekonomi", v: [0, 3, 0, 4, 4, 4], dom: { biz: 0.80, law_soc: 0.20 }, trk: "edu" },
  { lvl: "S1", n: "Ekonomi Pembangunan", v: [0, 4, 0, 2, 4, 4], dom: { biz: 0.70, law_soc: 0.30 }, trk: "pure" },

  /* FT (14) */
  { lvl: "S1", n: "Pendidikan Teknik Mesin", v: [5, 3, 1, 4, 1, 2], dom: { eng: 1.0 }, trk: "edu" },
  { lvl: "S1", n: "Pendidikan Teknik Otomotif", v: [5, 3, 1, 4, 2, 2], dom: { eng: 1.0 }, trk: "edu" },
  { lvl: "S1", n: "Teknik Mesin", v: [5, 4, 1, 0, 2, 2], dom: { eng: 1.0 }, trk: "pure" },
  { lvl: "S1", n: "Teknik Industri", v: [4, 4, 1, 2, 4, 4], dom: { eng: 0.65, biz: 0.35 }, trk: "pure" },
  { lvl: "S1", n: "Pendidikan Teknik Bangunan", v: [5, 3, 2, 4, 1, 2], dom: { eng: 0.80, arch_des: 0.20 }, trk: "edu" },
  { lvl: "S1", n: "Teknik Sipil", v: [5, 4, 2, 1, 2, 3], dom: { eng: 0.85, arch_des: 0.15 }, trk: "pure" },
  { lvl: "S1", n: "Arsitektur", v: [4, 3, 5, 1, 2, 2], dom: { arch_des: 0.65, eng: 0.35 }, trk: "pure" },
  { lvl: "S1", n: "Teknik Lingkungan", v: [4, 5, 1, 2, 1, 2], dom: { eng: 0.60, sains: 0.40 }, trk: "pure" },
  { lvl: "S1", n: "Pendidikan Teknik Informatika", v: [4, 4, 2, 4, 2, 3], dom: { it: 1.0 }, trk: "edu" },
  { lvl: "S1", n: "Pendidikan Teknik Elektro", v: [5, 4, 1, 4, 1, 3], dom: { eng: 0.80, it: 0.20 }, trk: "edu" },
  { lvl: "S1", n: "Teknik Informatika", v: [3, 5, 2, 1, 2, 4], dom: { it: 1.0 }, trk: "pure" },
  { lvl: "S1", n: "Teknik Elektro", v: [5, 4, 1, 0, 1, 3], dom: { eng: 0.80, it: 0.20 }, trk: "pure" },
  { lvl: "S1", n: "Pendidikan Tata Boga", v: [4, 1, 4, 4, 3, 2], dom: { cul_fash: 0.90, biz: 0.10 }, trk: "edu" },
  { lvl: "S1", n: "Pendidikan Tata Busana", v: [3, 1, 5, 4, 2, 2], dom: { cul_fash: 0.85, arch_des: 0.15 }, trk: "edu" },

  /* FIK (4) */
  { lvl: "S1", n: "Pendidikan Jasmani, Kesehatan dan Rekreasi", v: [4, 1, 1, 5, 3, 1], dom: { sport: 0.90, health: 0.10 }, trk: "edu" },
  { lvl: "S1", n: "Kesehatan Masyarakat", v: [1, 4, 1, 5, 3, 3], dom: { health: 0.75, law_soc: 0.25 }, trk: "pure" },
  { lvl: "S1", n: "Ilmu Keolahragaan", v: [5, 4, 1, 3, 2, 2], dom: { sport: 0.80, health: 0.20 }, trk: "pure" },
  { lvl: "S1", n: "Pendidikan Kepelatihan Olahraga", v: [5, 2, 1, 4, 4, 2], dom: { sport: 1.0 }, trk: "edu" },

  /* FIS (10) */
  { lvl: "S1", n: "Pendidikan Pancasila dan Kewarganegaraan", v: [0, 3, 1, 5, 3, 3], dom: { law_soc: 1.0 }, trk: "edu" },
  { lvl: "S1", n: "Hukum", v: [0, 4, 1, 3, 5, 4], dom: { law_soc: 0.90, biz: 0.10 }, trk: "pure" },
  { lvl: "S1", n: "Pendidikan Geografi", v: [3, 4, 1, 4, 1, 3], dom: { sains: 0.55, law_soc: 0.45 }, trk: "edu" },
  { lvl: "S1", n: "Geografi", v: [4, 5, 1, 1, 1, 3], dom: { sains: 0.65, law_soc: 0.35 }, trk: "pure" },
  { lvl: "S1", n: "Pendidikan Sejarah", v: [0, 4, 3, 4, 1, 2], dom: { law_soc: 0.85, lang: 0.15 }, trk: "edu" },
  { lvl: "S1", n: "Sejarah", v: [0, 5, 3, 2, 1, 3], dom: { law_soc: 0.85, lang: 0.15 }, trk: "pure" },
  { lvl: "S1", n: "Pendidikan Ilmu Pengetahuan Sosial", v: [0, 3, 1, 5, 2, 2], dom: { law_soc: 0.85, psych: 0.15 }, trk: "edu" },
  { lvl: "S1", n: "Pendidikan Sosiologi", v: [0, 4, 1, 5, 2, 2], dom: { law_soc: 0.85, psych: 0.15 }, trk: "edu" },
  { lvl: "S1", n: "Ilmu Komunikasi", v: [1, 2, 4, 4, 5, 1], dom: { comm_tour: 0.85, arch_des: 0.15 }, trk: "pure" },
  { lvl: "S1", n: "Pariwisata", v: [1, 1, 3, 4, 5, 2], dom: { comm_tour: 0.75, biz: 0.25 }, trk: "pure" },

  /* FPsi (1) */
  { lvl: "S1", n: "Psikologi", v: [0, 4, 1, 5, 2, 2], dom: { psych: 0.85, health: 0.15 }, trk: "pure" },

  /* FV (11 — D4 Sarjana Terapan) */
  { lvl: "D4", n: "Perpustakaan Digital", v: [2, 3, 1, 2, 1, 5], dom: { it: 0.60, lang: 0.40 }, trk: "voc" },
  { lvl: "D4", n: "Animasi", v: [3, 2, 5, 1, 2, 2], dom: { arch_des: 0.75, it: 0.25 }, trk: "voc" },
  { lvl: "D4", n: "Manajemen Pemasaran", v: [0, 1, 3, 3, 5, 3], dom: { biz: 0.75, comm_tour: 0.25 }, trk: "voc" },
  { lvl: "D4", n: "Akuntansi", v: [1, 3, 0, 1, 2, 5], dom: { biz: 1.0 }, trk: "voc" },
  { lvl: "D4", n: "Teknologi Rekayasa Otomotif", v: [5, 3, 0, 1, 2, 2], dom: { eng: 1.0 }, trk: "voc" },
  { lvl: "D4", n: "Teknologi Rekayasa dan Pemeliharaan Bangunan Sipil", v: [5, 3, 1, 1, 2, 3], dom: { eng: 0.90, arch_des: 0.10 }, trk: "voc" },
  { lvl: "D4", n: "Teknologi Rekayasa Manufaktur", v: [5, 4, 1, 0, 2, 3], dom: { eng: 1.0 }, trk: "voc" },
  { lvl: "D4", n: "Teknologi Rekayasa Pembangkit Energi", v: [5, 4, 0, 0, 1, 3], dom: { eng: 0.85, sains: 0.15 }, trk: "voc" },
  { lvl: "D4", n: "Teknologi Rekayasa Sistem Elektronika", v: [5, 4, 1, 0, 1, 3], dom: { eng: 0.70, it: 0.30 }, trk: "voc" },
  { lvl: "D4", n: "Tata Boga", v: [4, 1, 4, 2, 3, 2], dom: { cul_fash: 0.85, biz: 0.15 }, trk: "voc" },
  { lvl: "D4", n: "Desain Mode", v: [3, 1, 5, 1, 3, 1], dom: { cul_fash: 0.80, arch_des: 0.20 }, trk: "voc" },

  /* FK (3) */
  { lvl: "S1", n: "Kedokteran", v: [3, 5, 0, 5, 1, 3], dom: { health: 0.90, sains: 0.10 }, trk: "pure" },
  { lvl: "S1", n: "Keperawatan", v: [3, 3, 0, 5, 1, 3], dom: { health: 0.85, psych: 0.15 }, trk: "pure" },
  { lvl: "S1", n: "Kebidanan", v: [3, 3, 0, 5, 1, 2], dom: { health: 0.85, psych: 0.15 }, trk: "pure" },
];

/* ==========================================================
   PRESET BANDINGKAN PRODI UM
   ========================================================== */
const DUEL_PRESETS = [
  { label: "Manajemen vs Akuntansi", a: "s1-manajemen", b: "s1-akuntansi" },
  { label: "Informatika vs Elektro", a: "s1-teknik-informatika", b: "s1-teknik-elektro" },
  { label: "Kedokteran vs Gizi", a: "s1-kedokteran", b: "s1-gizi" },
  { label: "Psikologi vs Ilkom", a: "s1-psikologi", b: "s1-ilmu-komunikasi" },
  { label: "Hukum vs DKV", a: "s1-hukum", b: "s1-desain-komunikasi-visual" },
];

/* ==========================================================
   AKREDITASI RESMI PRODI (sumber: BPM UM / bpm.um.ac.id)
   + ESTIMASI ACUAN RAPOR SNBP (bawah–atas) & SKOR UTBK (non-resmi)
   Catatan: UM & SNPMB TIDAK merilis passing grade resmi. Rentang rapor SNBP
   dan skor UTBK di bawah adalah estimasi acuan belajar berbasis keketatan 2025
   & tren pendaftar (bisa kamu ubah per prodi di PRODI_EST_OVERRIDES).
   ========================================================== */
const EST_DISCLAIMER = "UM & SNPMB tidak merilis passing grade resmi. Rentang rata-rata rapor SNBP (terendah–tertinggi) & skor UTBK di bawah adalah estimasi acuan belajar berdasarkan keketatan 2025 & tren pendaftar.";
const AKR_SOURCE_URL = "https://bpm.um.ac.id/akreditasi/";

/* Akreditasi resmi per prodi (hanya tulis yang bukan "Unggul"; default prodi lainnya = "Unggul" sesuai data BPM UM) */
const PRODI_AKR = {
  "s1-ilmu-perpustakaan": "Baik",
  "s1-bahasa-dan-sastra-inggris": "A",
  "s1-pendidikan-bahasa-mandarin": "Baik Sekali",
  "s1-desain-komunikasi-visual": "A",
  "s1-sains-aktuaria": "Minimum (Prodi Baru)",
  "s1-teknik-sipil": "Baik Sekali",
  "s1-arsitektur": "Minimum (Prodi Baru)",
  "s1-teknik-lingkungan": "Pertama",
  "s1-teknik-elektro": "Baik Sekali",
  "s1-pendidikan-tata-busana": "A",
  "s1-hukum": "Minimum (Prodi Baru)",
  "s1-sejarah": "A",
  "s1-ilmu-komunikasi": "Terakreditasi",
  "s1-pariwisata": "Minimum (Prodi Baru)",
  "d4-perpustakaan-digital": "Baik",
  "d4-animasi": "B",
  "d4-manajemen-pemasaran": "Baik Sekali",
  "d4-akuntansi": "Baik Sekali",
  "d4-teknologi-rekayasa-otomotif": "Baik",
  "d4-teknologi-rekayasa-dan-pemeliharaan-bangunan-sipil": "Baik",
  "d4-teknologi-rekayasa-manufaktur": "Baik Sekali",
  "d4-teknologi-rekayasa-pembangkit-energi": "Baik Sekali",
  "d4-teknologi-rekayasa-sistem-elektronika": "Baik",
  "d4-tata-boga": "B",
  "d4-desain-mode": "Baik",
  "s1-kedokteran": "Baik",
  "s1-kebidanan": "Baik",
};

/* Override estimasi acuan [raporBawah, raporAtas, utbkBawah, utbkAtas] untuk prodi favorit/spesifik (sumber tren survei peserta) */
const PRODI_EST_OVERRIDES = {
  "s1-kedokteran":              [89.5, 94.5, 690, 745],
  "s1-keperawatan":             [87.5, 92.5, 625, 678],
  "s1-kebidanan":               [85.5, 90.5, 595, 645],
  "s1-teknik-informatika":      [88.5, 93.0, 655, 692],
  "s1-gizi":                    [87.5, 92.0, 615, 660],
  "s1-teknik-industri":         [87.0, 91.5, 645, 688],
  "s1-teknik-mesin":            [86.5, 91.0, 640, 685],
  "s1-teknik-elektro":          [86.0, 90.5, 630, 675],
  "s1-teknik-sipil":            [86.0, 90.5, 620, 665],
  "s1-arsitektur":              [86.0, 90.5, 615, 660],
  "s1-teknik-lingkungan":       [86.0, 90.5, 615, 655],
  "s1-bioteknologi":            [86.0, 90.5, 610, 650],
  "s1-ilmu-komunikasi":         [87.0, 91.5, 615, 655],
  "s1-manajemen":               [86.5, 91.5, 615, 660],
  "s1-akuntansi":               [86.0, 91.0, 610, 655],
  "s1-psikologi":               [86.5, 91.0, 615, 658],
  "s1-hukum":                   [85.5, 90.5, 605, 648],
  "s1-kesehatan-masyarakat":    [86.0, 90.5, 605, 650],
  "s1-desain-komunikasi-visual":[85.5, 90.5, 598, 645],
  "s1-pendidikan-guru-sekolah-dasar": [85.5, 90.5, 595, 642],
  "d4-manajemen-pemasaran":     [85.5, 90.0, 598, 642],
  "d4-akuntansi":               [85.5, 90.0, 596, 640],
  "d4-tata-boga":               [85.0, 89.5, 590, 635],
};

/* ==========================================================
   PROSPEK KARIER RINGKAS PER PRODI (80 PRODI S1 & D4 UM)
   ========================================================== */
const PRODI_CAREERS = {
  /* FIP (7) */
  "s1-bimbingan-dan-konseling":                  "Guru BK, Konselor Pendidikan, HR Training & Development, Praktisi Pengembangan SDM",
  "s1-teknologi-pendidikan":                     "Instructional Designer, Pengembang EdTech & E-Learning, Learning Experience Specialist, Produser Media Belajar",
  "s1-manajemen-pendidikan":                     "Manajer Lembaga Pendidikan, Analis Kebijakan Pendidikan, Konsultan Sekolah, Staf Dinas Pendidikan",
  "s1-pendidikan-nonformal":                     "Fasilitator Pemberdayaan Masyarakat, Pengelola Kursus & Lembaga Pelatihan, Community Development Officer",
  "s1-pendidikan-guru-sekolah-dasar":            "Guru Sekolah Dasar (ASN/Swasta), Pengembang Bahan Ajar SD, EdTech Content Creator, Pengelola Bimbel",
  "s1-pendidikan-guru-pendidikan-anak-usia-dini":"Guru TK/PAUD, Pengelola Lembaga PAUD & Daycare, Konsultan Tumbuh Kembang Anak, Penulis Buku Anak",
  "s1-pendidikan-khusus":                        "Guru Pendidikan Khusus (SLB/Inklusi), Terapis Pendamping Anak Berkebutuhan Khusus, Konsultan Sekolah Inklusi",

  /* FS (11) */
  "s1-pendidikan-bahasa-sastra-indonesia-dan-daerah": "Guru Bahasa Indonesia & Daerah, Pengajar BIPA (untuk Penutur Asing), Editor Buku, Copywriter",
  "s1-bahasa-dan-sastra-indonesia":              "Penulis & Jurnalis, Editor Penerbitan, Peneliti Bahasa/Sastra, Content Strategist, Pengajar BIPA",
  "s1-ilmu-perpustakaan":                        "Pustakawan, Arsiparis Instansi/Perusahaan, Knowledge & Information Manager, Kurator Koleksi Digital",
  "s1-pendidikan-bahasa-inggris":                "Guru Bahasa Inggris, Instruktur IELTS/TOEFL, Penerjemah, EdTech Curriculum Developer",
  "s1-bahasa-dan-sastra-inggris":                "Penerjemah & Interpreter, Copywriter Global, Public Relations, Diplomat/Staf Hubungan Internasional, Penulis",
  "s1-pendidikan-bahasa-arab":                   "Guru Bahasa Arab, Penerjemah Dokumen/Media, Pemandu Wisata Religi & Umrah, Staf Lembaga Internasional",
  "s1-pendidikan-bahasa-jerman":                 "Guru Bahasa Jerman, Penerjemah, Staf Perusahaan Multinasional Jerman, Pemandu Wisata & Studi Luar Negeri",
  "s1-pendidikan-bahasa-mandarin":               "Guru Bahasa Mandarin, Penerjemah Bisnis & Industri, Staf Ekspor-Impor, Corporate Liaison Officer",
  "s1-pendidikan-seni-rupa":                     "Guru Seni Rupa, Ilustrator, Kurator Pameran Seni, Desainer Kriya & Studio Kreatif",
  "s1-pendidikan-seni-pertunjukan":              "Guru Seni Tari & Musik, Koreografer, Penata Musik & Panggung, Event & Performing Arts Director",
  "s1-desain-komunikasi-visual":                 "Graphic & Brand Designer, UI/UX Designer, Art Director, Ilustrator, Creative Content Director",

  /* FMIPA (12) */
  "s1-pendidikan-matematika":                    "Guru Matematika, Pengembang Kurikulum & Modul Sains, Tutor Olimpiade, Analis Data Pendidikan",
  "s1-matematika":                               "Data Scientist, Quantitative Analyst, Analis Risiko Perbankan, Operations Research Specialist, Peneliti",
  "s1-sains-aktuaria":                           "Aktuaris (Asuransi & Dana Pensiun), Risk Analyst, Financial Modeler, Analis Investasi & Data",
  "s1-pendidikan-fisika":                        "Guru Fisika, Pengembang Alat Peraga & Media Sains, Instruktur Olimpiade, Peneliti Pendidikan",
  "s1-fisika":                                   "Research & Development Engineer, Analis Instrumentasi & Material, Geofisikawan, Fisikawan Medis",
  "s1-pendidikan-kimia":                         "Guru Kimia, Pengembang Modul Praktikum Sains, Quality Control Laboratorium, Edukator Sains",
  "s1-kimia":                                    "Analis Laboratorium, Quality Control/QA Industri Farmasi & Pangan, Formulator Kosmetik, Peneliti R&D",
  "s1-pendidikan-biologi":                       "Guru Biologi, Edukator Lingkungan & Konservasi, Pengembang Media Sains, Asisten Riset",
  "s1-biologi":                                  "Peneliti Hayati & Ekologi, Analis Mikrobiologi/Lab, Konsultan AMDAL & Konservasi, QA Industri Pangan",
  "s1-bioteknologi":                             "Biotech R&D Scientist, Analis Bioinformatika & Genetika, Quality Assurance Farmasi/Pangan, Agritech Specialist",
  "s1-gizi":                                     "Ahli Gizi (Nutrisionis) Rumah Sakit/Klinik, Konsultan Diet & Kebugaran, Food Quality Specialist, Peneliti Gizi",
  "s1-pendidikan-ilmu-pengetahuan-alam":         "Guru IPA SMP, Pengembang Media Pembelajaran STEM, Science Communicator, Pengelola Lab Sekolah",

  /* FEB (7) */
  "s1-pendidikan-bisnis":                        "Guru Pemasaran/Bisnis SMK, Business Development, Digital Marketer, Wirausahawan, Trainer UMKM",
  "s1-pendidikan-administrasi-perkantoran":      "Guru OTKP/MPLB SMK, Office & Executive Administrator, Corporate Secretary, Human Resources Officer",
  "s1-manajemen":                                "Business & Operations Manager, Marketing Strategist, Financial/HR Analyst, Konsultan Bisnis, Entrepreneur",
  "s1-pendidikan-akuntansi":                     "Guru Akuntansi SMK/SMA, Staf Keuangan & Perpajakan, Junior Auditor, Instruktur Software Akuntansi",
  "s1-akuntansi":                                "Akuntan Publik (Auditor), Tax Consultant, Financial Controller, Analis Keuangan Korporasi & Perbankan",
  "s1-pendidikan-ekonomi":                       "Guru Ekonomi SMA, Analis Pasar & Keuangan, Edukator Literasi Finansial, Staf Perbankan",
  "s1-ekonomi-pembangunan":                      "Ekonom & Analis Kebijakan Publik, Perencana Pembangunan (Bappeda/Kementerian), Analis Makroekonomi & Bank",

  /* FT (14) */
  "s1-pendidikan-teknik-mesin":                  "Guru Teknik Mesin SMK, Instruktur Balai Latihan Kerja (BLK), Supervisor Bengkel & Manufaktur",
  "s1-pendidikan-teknik-otomotif":               "Guru Teknik Otomotif SMK, Instruktur Teknis Industri Otomotif, Service Advisor, Pengelola Bengkel Modern",
  "s1-teknik-mesin":                             "Mechanical Engineer, Maintenance & Production Engineer, CAD/CAM Designer, Engineer Industri Energi & Otomotif",
  "s1-teknik-industri":                          "Supply Chain & Logistics Analyst, Industrial/Process Engineer, Quality Assurance, Operations & ERP Consultant",
  "s1-pendidikan-teknik-bangunan":               "Guru Konstruksi & Desain Bangunan SMK, Pelaksana Lapangan Proyek, Drafter & Estimator Konstruksi",
  "s1-teknik-sipil":                             "Civil & Structural Engineer, Site/Project Manager Konstruksi, Konsultan Infrastruktur, Quantity Surveyor",
  "s1-arsitektur":                               "Arsitek Bangunan & Lanskap, Urban Designer, Interior/BIM Specialist, Konsultan Properti & Konstruksi",
  "s1-teknik-lingkungan":                        "Environmental Engineer, Konsultan AMDAL & Pengolahan Limbah, HSE/K3 Officer, Spesialis Energi & Air Bersih",
  "s1-pendidikan-teknik-informatika":            "Guru Informatika/RPL/TKJ, Software & Web Developer, EdTech Specialist, IT Support & Network Administrator",
  "s1-pendidikan-teknik-elektro":                "Guru Teknik Listrik/Elektronika SMK, Instruktur Otomasi Industri, Teknisi & Supervisor Kelistrikan",
  "s1-teknik-informatika":                       "Software Engineer, AI/Machine Learning Engineer, Data Engineer, Cybersecurity Analyst, Cloud Architect",
  "s1-teknik-elektro":                           "Electrical & Power Engineer, IoT/Embedded Systems Engineer, Control & Automation Engineer, Telekomunikasi",
  "s1-pendidikan-tata-boga":                     "Guru Kuliner/Tata Boga SMK, Chef & Pastry Specialist, Food Stylist, Pengusaha Kuliner & Katering",
  "s1-pendidikan-tata-busana":                   "Guru Tata Busana SMK, Fashion Designer, Pattern Maker, Stylist, Pemilik Brand Fesyen",

  /* FIK (4) */
  "s1-pendidikan-jasmani-kesehatan-dan-rekreasi":"Guru PJOK, Pelatih Fisik & Olahraga, Pengelola Sport Event & Rekreasi, Instruktur Kebugaran",
  "s1-kesehatan-masyarakat":                     "Epidemiolog, Spesialis K3 (HSE) Industri, Promotor Kesehatan, Analis Kebijakan Kesehatan & RS",
  "s1-ilmu-keolahragaan":                        "Sport Scientist, Fitness & Strength Coach, Terapis Cedera Olahraga, Manajer Industri & Event Olahraga",
  "s1-pendidikan-kepelatihan-olahraga":          "Pelatih Cabang Olahraga Profesional, Analis Performa Atlet, Guru Olahraga, Pengelola Klub & Akademi",

  /* FIS (10) */
  "s1-pendidikan-pancasila-dan-kewarganegaraan": "Guru PPKn, Analis Kebijakan Publik, Penyuluh Hukum & Demokrasi, Staf Instansi Pemerintahan",
  "s1-hukum":                                    "Advokat/Pengacara, Legal Corporate Officer, Jaksa/Hakim (via seleksi), Notaris/PPAT (lanjut M.Kn.), Konsultan Hukum",
  "s1-pendidikan-geografi":                      "Guru Geografi, Operator & Analis SIG (GIS), Edukator Kebencanaan & Lingkungan, Surveyor Pemetaan",
  "s1-geografi":                                 "GIS & Remote Sensing Specialist, Perencana Wilayah & Tata Ruang, Analis Lingkungan/Kebencanaan, Surveyor",
  "s1-pendidikan-sejarah":                       "Guru Sejarah, Penulis Konten Edukasi & Dokumenter, Kurator Museum, Pemandu Wisata Budaya",
  "s1-sejarah":                                  "Sejarawan & Peneliti Budaya, Arsiparis, Kurator Museum & Cagar Budaya, Jurnalis & Penulis Riset",
  "s1-pendidikan-ilmu-pengetahuan-sosial":       "Guru IPS SMP, Peneliti Sosial Pendidikan, Fasilitator Komunitas, Staf Program Sosial",
  "s1-pendidikan-sosiologi":                     "Guru Sosiologi, Peneliti Sosial & Riset Pasar, CSR & Community Relations Officer, Analis Sosial",
  "s1-ilmu-komunikasi":                          "Public Relations, Digital Media & Content Strategist, Jurnalis/Broadcaster, Brand & Corporate Communication",
  "s1-pariwisata":                               "Tourism & Hospitality Manager, Event & MICE Planner, Destination Marketer, Pengusaha Travel & Ekraf",

  /* FPsi (1) */
  "s1-psikologi":                                "HRD & Talent Acquisition, Asisten Psikolog, UX/Consumer Researcher, Konselor & Psikolog (lanjut Profesi)",

  /* FV (11 — D4 Sarjana Terapan) */
  "d4-perpustakaan-digital":                     "Digital Librarian, Information Systems Officer, Manajer Arsip Elektronik, Content & Knowledge Curator",
  "d4-animasi":                                  "3D/2D Animator, Storyboard & Concept Artist, Motion Designer, Visual Effects (VFX) & Game Asset Artist",
  "d4-manajemen-pemasaran":                      "Digital Marketing Specialist, Brand Executive, Key Account & Sales Manager, E-Commerce Strategist",
  "d4-akuntansi":                                "Accounting & Tax Officer, Internal Auditor, Budget & Finance Analyst, Spesialis Sistem Akuntansi Digital",
  "d4-teknologi-rekayasa-otomotif":              "Automotive Diagnostic Engineer, Service Manager Dealer, Quality Control Manufaktur Otomotif & EV",
  "d4-teknologi-rekayasa-dan-pemeliharaan-bangunan-sipil": "Site & Maintenance Engineer, Pengawas Konstruksi & Gedung, Building Facility Manager, Estimator Proyek",
  "d4-teknologi-rekayasa-manufaktur":            "Manufacturing & CNC Engineer, Production Planner, Quality Assurance Manufaktur, CAD/CAM Specialist",
  "d4-teknologi-rekayasa-pembangkit-energi":     "Power Plant Operation Engineer, Teknisi Energi Terbarukan (PLTS/PLTMH), Maintenance Engineer Kelistrikan",
  "d4-teknologi-rekayasa-sistem-elektronika":    "Electronics & PLC Automation Engineer, IoT Hardware Developer, Instrumentation & Robotics Technician",
  "d4-tata-boga":                                "Executive Chef, Pastry & Bakery Specialist, Food & Beverage Manager Hotel, R&D Produk Pangan",
  "d4-desain-mode":                              "Fashion Designer, Apparel Merchandiser, Garment Production Specialist, Fashion Stylist & Entrepreneur",

  /* FK (3) */
  "s1-kedokteran":                               "Dokter Umum (setelah Profesi), Dokter Spesialis (lanjut PPDS), Peneliti Biomedis, Manajer Layanan Kesehatan",
  "s1-keperawatan":                              "Perawat Klinis RS/Klinik (lanjut Ners), Perawat Komunitas, Care Manager, Perawat Kesehatan Kerja",
  "s1-kebidanan":                                "Bidan Praktik Klinis/RS (lanjut Profesi), Konselor Kesehatan Ibu & Anak (KIA), Penyuluh Kesehatan Reproduksi",
};

/* ==========================================================
   SYARAT WAJIB PORTOFOLIO SNBP/SNBT & ACUAN MAPEL PENDUKUNG SNBP
   Sumber acuan: SNPMB (snpmb.id) & Kepmendikbudristek No. 345/M/2022
   Catatan: untuk siswa SMK, mata pelajaran kejuruan/kompetensi keahlian yang relevan juga diperhitungkan.
   ========================================================== */
const SNBP_MAPEL_NOTE = "Acuan mapel pendukung merujuk Kepmendikbudristek No. 345/M/2022 (untuk SMK termasuk mapel kejuruan relevan). Prodi bertanda Wajib Portofolio harus mengunggah template resmi dari snpmb.id pada SNBP & SNBT.";

const PRODI_PORTFOLIO = {
  "s1-pendidikan-seni-rupa":                     "Seni Rupa, Desain & Kriya",
  "s1-pendidikan-seni-pertunjukan":              "Sendratasik (Seni Tari / Musik)",
  "s1-desain-komunikasi-visual":                 "Seni Rupa, Desain & Kriya",
  "d4-animasi":                                  "Seni Rupa, Desain & Kriya",
  "d4-desain-mode":                              "Seni Rupa, Desain & Kriya",
  "s1-pendidikan-jasmani-kesehatan-dan-rekreasi":"Olahraga",
  "s1-ilmu-keolahragaan":                        "Olahraga",
  "s1-pendidikan-kepelatihan-olahraga":          "Olahraga",
};

const PRODI_SNBP_MAPEL = {
  /* FIP (7) */
  "s1-bimbingan-dan-konseling":                  "Sosiologi & Bahasa Indonesia",
  "s1-teknologi-pendidikan":                     "Informatika & Matematika",
  "s1-manajemen-pendidikan":                     "Ekonomi & Sosiologi",
  "s1-pendidikan-nonformal":                     "Sosiologi & Bahasa Indonesia",
  "s1-pendidikan-guru-sekolah-dasar":            "Bahasa Indonesia & Matematika",
  "s1-pendidikan-guru-pendidikan-anak-usia-dini":"Sosiologi & Seni Budaya",
  "s1-pendidikan-khusus":                        "Sosiologi & Biologi",

  /* FS (11) */
  "s1-pendidikan-bahasa-sastra-indonesia-dan-daerah": "Bahasa Indonesia",
  "s1-bahasa-dan-sastra-indonesia":              "Bahasa Indonesia",
  "s1-ilmu-perpustakaan":                        "Bahasa Indonesia & Informatika",
  "s1-pendidikan-bahasa-inggris":                "Bahasa Inggris",
  "s1-bahasa-dan-sastra-inggris":                "Bahasa Inggris",
  "s1-pendidikan-bahasa-arab":                   "Bahasa Arab / Bahasa Indonesia",
  "s1-pendidikan-bahasa-jerman":                 "Bahasa Jerman / Bahasa Inggris",
  "s1-pendidikan-bahasa-mandarin":               "Bahasa Mandarin / Bahasa Inggris",
  "s1-pendidikan-seni-rupa":                     "Seni Budaya",
  "s1-pendidikan-seni-pertunjukan":              "Seni Budaya",
  "s1-desain-komunikasi-visual":                 "Seni Budaya & Matematika",

  /* FMIPA (12) */
  "s1-pendidikan-matematika":                    "Matematika Tingkat Lanjut",
  "s1-matematika":                               "Matematika Tingkat Lanjut",
  "s1-sains-aktuaria":                           "Matematika Tingkat Lanjut & Ekonomi",
  "s1-pendidikan-fisika":                        "Fisika & Matematika",
  "s1-fisika":                                   "Fisika & Matematika Tingkat Lanjut",
  "s1-pendidikan-kimia":                         "Kimia & Matematika",
  "s1-kimia":                                    "Kimia & Matematika",
  "s1-pendidikan-biologi":                       "Biologi",
  "s1-biologi":                                  "Biologi",
  "s1-bioteknologi":                             "Biologi & Kimia",
  "s1-gizi":                                     "Biologi & Kimia",
  "s1-pendidikan-ilmu-pengetahuan-alam":         "Biologi, Fisika, atau Kimia",

  /* FEB (7) */
  "s1-pendidikan-bisnis":                        "Ekonomi & Matematika",
  "s1-pendidikan-administrasi-perkantoran":      "Ekonomi & Bahasa Indonesia",
  "s1-manajemen":                                "Ekonomi & Matematika",
  "s1-pendidikan-akuntansi":                     "Ekonomi & Matematika",
  "s1-akuntansi":                                "Ekonomi & Matematika",
  "s1-pendidikan-ekonomi":                       "Ekonomi & Matematika",
  "s1-ekonomi-pembangunan":                      "Ekonomi & Matematika",

  /* FT (14) */
  "s1-pendidikan-teknik-mesin":                  "Fisika & Matematika",
  "s1-pendidikan-teknik-otomotif":               "Fisika & Matematika",
  "s1-teknik-mesin":                             "Fisika & Matematika Tingkat Lanjut",
  "s1-teknik-industri":                          "Matematika Tingkat Lanjut & Fisika",
  "s1-pendidikan-teknik-bangunan":               "Fisika & Matematika",
  "s1-teknik-sipil":                             "Fisika & Matematika Tingkat Lanjut",
  "s1-arsitektur":                               "Matematika & Fisika",
  "s1-teknik-lingkungan":                        "Kimia & Fisika / Biologi",
  "s1-pendidikan-teknik-informatika":            "Matematika & Informatika",
  "s1-pendidikan-teknik-elektro":                "Fisika & Matematika",
  "s1-teknik-informatika":                       "Matematika Tingkat Lanjut & Informatika",
  "s1-teknik-elektro":                           "Fisika & Matematika Tingkat Lanjut",
  "s1-pendidikan-tata-boga":                     "Kimia / Biologi & Prakarya",
  "s1-pendidikan-tata-busana":                   "Seni Budaya & Prakarya",

  /* FIK (4) */
  "s1-pendidikan-jasmani-kesehatan-dan-rekreasi":"PJOK & Biologi",
  "s1-kesehatan-masyarakat":                     "Biologi & Sosiologi",
  "s1-ilmu-keolahragaan":                        "PJOK & Biologi",
  "s1-pendidikan-kepelatihan-olahraga":          "PJOK & Biologi",

  /* FIS (10) */
  "s1-pendidikan-pancasila-dan-kewarganegaraan": "Pendidikan Pancasila / PPKn",
  "s1-hukum":                                    "Sosiologi & Pendidikan Pancasila",
  "s1-pendidikan-geografi":                      "Geografi",
  "s1-geografi":                                 "Geografi & Matematika",
  "s1-pendidikan-sejarah":                       "Sejarah",
  "s1-sejarah":                                  "Sejarah",
  "s1-pendidikan-ilmu-pengetahuan-sosial":       "Sosiologi & Geografi / Ekonomi",
  "s1-pendidikan-sosiologi":                     "Sosiologi",
  "s1-ilmu-komunikasi":                          "Sosiologi & Bahasa Indonesia",
  "s1-pariwisata":                               "Ekonomi & Bahasa Inggris",

  /* FPsi (1) */
  "s1-psikologi":                                "Sosiologi & Matematika",

  /* FV (11 — D4 Sarjana Terapan) */
  "d4-perpustakaan-digital":                     "Informatika & Bahasa Indonesia",
  "d4-animasi":                                  "Seni Budaya & Informatika",
  "d4-manajemen-pemasaran":                      "Ekonomi & Matematika",
  "d4-akuntansi":                                "Ekonomi & Matematika",
  "d4-teknologi-rekayasa-otomotif":              "Fisika & Matematika",
  "d4-teknologi-rekayasa-dan-pemeliharaan-bangunan-sipil": "Fisika & Matematika",
  "d4-teknologi-rekayasa-manufaktur":            "Fisika & Matematika",
  "d4-teknologi-rekayasa-pembangkit-energi":     "Fisika & Matematika",
  "d4-teknologi-rekayasa-sistem-elektronika":    "Fisika & Matematika / Informatika",
  "d4-tata-boga":                                "Kimia / Biologi & Prakarya",
  "d4-desain-mode":                              "Seni Budaya & Prakarya",

  /* FK (3) */
  "s1-kedokteran":                               "Biologi & Kimia",
  "s1-keperawatan":                              "Biologi & Kimia",
  "s1-kebidanan":                                "Biologi & Kimia",
};

/* ==========================================================
   PANDUAN PENENTUAN GOLONGAN UKT & BANDING / KERINGANAN UKT UM
   Sumber resmi: um.ac.id, registrasi.um.ac.id, siakad.um.ac.id, support.um.ac.id
   ========================================================== */
const UKT_GUIDE = [
  {
    id: "penentuan",
    num: "01",
    badge: "Saat Registrasi Maba",
    title: "Cara Penentuan Golongan UKT",
    short: "Apa saja yang dinilai & berkas ekonomi yang wajib disiapkan saat daftar ulang.",
    factorsTitle: "Komponen Ekonomi yang Dinilai UM",
    factors: [
      "Penghasilan gabungan orang tua/wali per bulan (slip gaji / surat keterangan penghasilan)",
      "Jumlah tanggungan keluarga yang tercatat di Kartu Keluarga (KK)",
      "Daya & tagihan listrik rumah tangga (rekening / struk token terakhir)",
      "Kondisi rumah tinggal (foto rumah & bukti PBB bila milik sendiri)",
      "Kepemilikan KIP Kuliah / data DTKS bagi pendaftar bantuan pendidikan",
    ],
    docsTitle: "Berkas Wajib Disiapkan (Scan / Foto Jelas)",
    docs: [
      "Slip gaji 1–3 bulan terakhir (karyawan/ASN) atau Surat Keterangan Penghasilan dari Kelurahan/Desa (wiraswasta/non-formal)",
      "Kartu Keluarga (KK) & KTP orang tua/wali yang masih berlaku",
      "Foto rumah tampak depan, ruang tamu, dan dapur",
      "Struk pembayaran rekening listrik atau pembelian token listrik terakhir",
      "Bukti pembayaran Pajak Bumi & Bangunan (PBB) jika milik sendiri",
      "Kartu / berkas KIP Kuliah (jika mendaftar melalui skema KIP Kuliah)",
    ],
    stepsTitle: "Alur Penetapan UKT Mahasiswa Baru",
    steps: [
      { t: "Login Portal Registrasi", d: "Setelah dinyatakan lolos SNBP, SNBT, atau Mandiri, login ke registrasi.um.ac.id sesuai jadwal." },
      { t: "Isi Data & Unggah Berkas", d: "Lengkapi formulir kondisi ekonomi keluarga secara jujur dan unggah seluruh berkas scan." },
      { t: "Verifikasi & Penetapan", d: "Tim verifikator UM mencocokkan data & dokumen, lalu menetapkan Golongan UKT (Gol. 1–7) di akunmu." },
    ],
    note: "Isi data ekonomi apa adanya sesuai dokumen asli. Ketidaksesuaian dokumen saat verifikasi dapat mengubah penetapan golongan UKT.",
    links: [
      { label: "Portal Registrasi UM", href: "https://registrasi.um.ac.id" },
      { label: "Layanan Terpadu (ULT)", href: "https://ult.um.ac.id" },
    ],
  },
  {
    id: "banding",
    num: "02",
    badge: "Jika Kondisi Berubah",
    title: "Banding, Peninjauan & Keringanan UKT",
    short: "Mekanisme sanggah UKT maba, keringanan darurat ekonomi, hingga potongan semester akhir.",
    factorsTitle: "Skema Keringanan & Peninjauan UKT di UM",
    factors: [
      "Mahasiswa Baru (Registrasi Awal): pantau jadwal sanggah / peninjauan ulang UKT & opsi penundaan/cicilan pembayaran sesuai pengumuman registrasi resmi UM",
      "Kondisi Darurat Ekonomi (Mahasiswa Aktif): penurunan golongan UKT jika orang tua/wali mengalami PHK, pensiun, sakit keras, wafat, atau terdampak musibah",
      "Mahasiswa Semester Akhir (≤ 6 SKS): pengurangan UKT hingga 50% bagi mahasiswa S1/D4 yang tersisa maksimal 6 SKS (termasuk skripsi/tugas akhir)",
    ],
    docsTitle: "Alur Pengajuan via SIAKAD UM",
    docs: [
      "Login ke siakad.um.ac.id pada jadwal pengajuan penurunan/keringanan UKT semester berjalan",
      "Pilih menu Pengajuan Penurunan / Penundaan / Keringanan UKT sesuai kategori kondisi",
      "Unggah berkas bukti resmi (surat PHK/pensiun/kematian, penghasilan terbaru, atau KRS/transkrip sisa SKS) & surat pernyataan",
      "Verifikasi oleh Dosen PA / Pembimbing dan validasi oleh Wakil Dekan II Fakultas",
      "Bila disetujui, tagihan UKT di akun SIAKAD otomatis terbarui sebelum batas pembayaran berakhir",
    ],
    stepsTitle: "Catatan Penting Agar Pengajuan Lancar",
    steps: [
      { t: "Ajukan Sebelum Membayar", d: "Keringanan/peninjauan wajib diajukan sebelum membayar UKT penuh. UKT yang sudah terbayar 100% umumnya tidak bisa ditarik kembali." },
      { t: "Perhatikan Tenggat Jadwal", d: "Selalu pantau pengumuman resmi di um.ac.id & SIAKAD karena jendela waktu pengajuan sanggah/keringanan sangat ketat." },
      { t: "Hubungi Helpdesk Keuangan", d: "Jika ada kendala teknis, buat tiket di support.um.ac.id atau hubungi layanan resmi UM di (0341) 551312." },
    ],
    note: "Ketentuan detail sanggah/penurunan UKT mengikuti SK Rektor & kalender akademik tahun berjalan. Selalu cek pengumuman resmi di um.ac.id dan siakad.um.ac.id.",
    links: [
      { label: "SIAKAD UM", href: "https://siakad.um.ac.id" },
      { label: "Helpdesk support.um.ac.id", href: "https://support.um.ac.id" },
    ],
  },
];

/* Pasangkan otomatis akreditasi resmi, prospek karier, syarat portofolio, mapel SNBP, & estimasi rentang rapor SNBP + skor UTBK ke seluruh 80 prodi */
FACULTIES.forEach((f) => {
  f.prodi.forEach((p) => {
    p.akr = PRODI_AKR[p.id] || "Unggul";
    p.career = PRODI_CAREERS[p.id] || "";
    p.portfolio = PRODI_PORTFOLIO[p.id] || "";
    p.snbpMapel = PRODI_SNBP_MAPEL[p.id] || "";
    const ov = PRODI_EST_OVERRIDES[p.id];
    if (ov) {
      p.snbpEst = [ov[0], ov[1]];
      p.utbkEst = [ov[2], ov[3]];
      return;
    }
    const k = typeof p.ketat === "number" ? p.ketat : 18;
    const isD4 = p.lvl === "D4";
    if (k < 8) {
      p.snbpEst = isD4 ? [85.0, 89.5] : [86.0, 90.8];
      p.utbkEst = isD4 ? [590, 635]   : [610, 655];
    } else if (k < 13) {
      p.snbpEst = isD4 ? [84.0, 88.5] : [85.0, 89.8];
      p.utbkEst = isD4 ? [575, 620]   : [590, 638];
    } else if (k < 20) {
      p.snbpEst = isD4 ? [83.0, 87.5] : [83.8, 88.6];
      p.utbkEst = isD4 ? [555, 600]   : [570, 618];
    } else if (k < 30) {
      p.snbpEst = isD4 ? [81.8, 86.5] : [82.5, 87.2];
      p.utbkEst = isD4 ? [535, 582]   : [545, 595];
    } else {
      p.snbpEst = [80.8, 85.8];
      p.utbkEst = [518, 568];
    }
  });
});
