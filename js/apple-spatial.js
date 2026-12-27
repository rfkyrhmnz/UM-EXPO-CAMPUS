/* ============================================================================
   apple-spatial.js — 6 Futuristic Apple Tech Upgrades (100% Static Rp0)
   1. Scroll-Driven Cinematic Showcase ala apple.com (#kenapa-um)
   2. Real-Time Optical Glass Lens Refraction (SVG feDisplacementMap)
   3. Adaptive Ambient Mesh (Jam Kota Malang WIB + Warna 10 Fakultas)
   4. Spatial Holographic Card Physics (Apple Card Titanium + 3D Gyroscope)
   5. visionOS Spatial Sound & Taptic Optical Press Feedback
   6. NameDrop-Style "Beam Share" (QR + URL Deep-Link Receiver)
   ============================================================================ */
(function () {
  "use strict";

  const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FINE = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const rpShort = (n) => n >= 1e6
    ? "Rp" + (n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 2 }) + " jt"
    : "Rp" + Math.round(n / 1000).toLocaleString("id-ID") + " rb";

  /* ==========================================================================
     #1. REAL-TIME OPTICAL GLASS LENS REFRACTION (SVG feDisplacementMap)
     ========================================================================== */
  function initOpticalRefraction() {
    if (document.getElementById("apple-liquid-svg")) return;
    /* Buat normal-map lensa cembung radial SVG 100% lokal tanpa file eksternal */
    const lensMap = "data:image/svg+xml," + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">` +
      `<defs>` +
      `<linearGradient id="gx" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#f08080"/><stop offset="50%" stop-color="#808080"/><stop offset="100%" stop-color="#108080"/></linearGradient>` +
      `<linearGradient id="gy" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#80f080"/><stop offset="50%" stop-color="#808080"/><stop offset="100%" stop-color="#801080"/></linearGradient>` +
      `</defs>` +
      `<rect width="256" height="256" fill="#808080"/>` +
      `<rect width="256" height="256" fill="url(#gx)" opacity="0.55"/>` +
      `<rect width="256" height="256" fill="url(#gy)" style="mix-blend-mode:overlay" opacity="0.55"/>` +
      `</svg>`
    );

    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <svg id="apple-liquid-svg" class="apple-liquid-svg" aria-hidden="true" focusable="false">
        <defs>
          <filter id="lg-lens-refract" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">
            <feImage href="${lensMap}" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="lensMap"/>
            <feDisplacementMap in="SourceGraphic" in2="lensMap" scale="11" xChannelSelector="R" yChannelSelector="G" result="bent"/>
            <feColorMatrix in="bent" type="saturate" values="1.12"/>
          </filter>
        </defs>
      </svg>`;
    if (wrap.firstElementChild) document.body.appendChild(wrap.firstElementChild);

    /* Aktifkan SVG displacement backdrop-filter hanya di Chromium desktop yang mendukung penuh */
    const ua = navigator.userAgent || "";
    const isChromium = /Chrome\/|Edg\/|Brave\//.test(ua) && !/OPR\//.test(ua);
    const isMobile = /iPhone|iPad|iPod|Android/i.test(ua);
    if (isChromium && !isMobile && !REDUCED) {
      document.documentElement.classList.add("has-optical-refract");
    }
  }

  /* ==========================================================================
     #2. ADAPTIVE AMBIENT MESH (Jam Kota Malang WIB & Warna 10 Fakultas)
     ========================================================================== */
  function initAdaptiveAmbientMesh() {
    if (!document.querySelector(".ambient-mesh")) {
      const mesh = document.createElement("div");
      mesh.className = "ambient-mesh";
      mesh.setAttribute("aria-hidden", "true");
      mesh.innerHTML = `
        <span class="ambient-mesh__orb ambient-mesh__orb--1"></span>
        <span class="ambient-mesh__orb ambient-mesh__orb--2"></span>
        <span class="ambient-mesh__orb ambient-mesh__orb--3"></span>
        <span class="ambient-mesh__fac" id="ambient-mesh-fac"></span>`;
      document.body.insertBefore(mesh, document.body.firstChild);
    }

    const MOODS = [
      { id: "pagi",  label: "Pagi Sejuk Malang" },
      { id: "siang", label: "Siang Kristal Malang" },
      { id: "senja", label: "Senja Emas Malang" },
      { id: "malam", label: "Malam Sapphire Malang" },
    ];

    const getMalangClock = () => {
      try {
        const now = new Date();
        const parts = new Intl.DateTimeFormat("id-ID", {
          timeZone: "Asia/Jakarta",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).formatToParts(now);
        const hh = Number((parts.find((p) => p.type === "hour") || {}).value || now.getHours());
        const mm = String((parts.find((p) => p.type === "minute") || {}).value || "00").padStart(2, "0");
        const moodId = hh >= 5 && hh < 11 ? "pagi" : hh >= 11 && hh < 16 ? "siang" : hh >= 16 && hh < 19 ? "senja" : "malam";
        return { timeStr: `${String(hh).padStart(2, "0")}.${mm} WIB`, moodId };
      } catch (_) {
        const hh = new Date().getHours();
        const moodId = hh >= 5 && hh < 11 ? "pagi" : hh >= 11 && hh < 16 ? "siang" : hh >= 16 && hh < 19 ? "senja" : "malam";
        return { timeStr: "Malang WIB", moodId };
      }
    };

    let manualIdx = -1;
    const applyMood = () => {
      const clk = getMalangClock();
      const mood = manualIdx >= 0 ? MOODS[manualIdx] : (MOODS.find((m) => m.id === clk.moodId) || MOODS[0]);
      document.documentElement.dataset.malangTime = mood.id;
      const pill = document.getElementById("malang-mood-pill");
      if (pill) {
        const txt = pill.querySelector("span:last-child");
        if (txt) txt.textContent = manualIdx >= 0 ? `${mood.label} (Pratinjau)` : `${clk.timeStr} · ${mood.label}`;
      }
    };

    /* Pasang pil atmosfer Kota Malang yang ringkas di kartu info Hero */
    const capBar = document.querySelector(".hero__caption-bar");
    if (capBar && !document.getElementById("malang-mood-pill")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "malang-mood-pill";
      btn.className = "malang-mood-pill";
      btn.title = "Klik untuk ganti nuansa atmosfer Kota Malang (Pagi / Siang / Senja / Malam)";
      btn.innerHTML = `<i class="malang-mood-pill__dot" aria-hidden="true"></i><span>Malang WIB</span>`;
      btn.addEventListener("click", () => {
        const cur = document.documentElement.dataset.malangTime || "pagi";
        const curI = MOODS.findIndex((m) => m.id === cur);
        manualIdx = (curI + 1) % MOODS.length;
        applyMood();
        if (window.UMSfx && window.UMSfx.glassSnap) window.UMSfx.glassSnap();
      });
      capBar.appendChild(btn);
    }

    applyMood();
    setInterval(() => { if (manualIdx < 0) applyMood(); }, 60000);

    /* Sinkronkan bias warna bendera 10 fakultas secara halus saat user menelusuri #jurusan */
    const setFacAura = (color) => {
      const el = document.getElementById("ambient-mesh-fac");
      if (!el) return;
      if (color) {
        el.style.setProperty("--am-fac", color);
        el.style.setProperty("--am-fac-op", "1");
      } else {
        el.style.setProperty("--am-fac-op", "0");
      }
    };

    document.addEventListener("pointerover", (e) => {
      const fac = e.target.closest && e.target.closest(".fac[data-fac]");
      if (!fac || typeof FACULTIES === "undefined") return;
      const f = FACULTIES.find((x) => x.id === fac.dataset.fac);
      if (f) setFacAura(f.color === "#FFFFFF" ? "#38BDF8" : f.color);
    }, { passive: true });

    const jurSec = document.getElementById("jurusan");
    if (jurSec) {
      jurSec.addEventListener("pointerleave", () => setFacAura(""), { passive: true });
    }
  }

  /* ==========================================================================
     #3. SCROLL-DRIVEN CINEMATIC SHOWCASE ALA APPLE.COM (#kenapa-um)
     ========================================================================== */
  function initScrollShowcase() {
    const root = document.getElementById("kenapa-um");
    if (!root) return;

    const ACTS = [
      {
        num: "01",
        tab: "01 Unggul",
        kicker: "Standar Kualitas Nasional",
        hero: "UNGGUL",
        title: "Terakreditasi Institusi Unggul BAN-PT",
        desc: "Kuliah tenang di PTN bereputasi mapan dengan peringkat Akreditasi Unggul hingga 2030, riset aktif, dan peluang pertukaran pelajar ke luar negeri.",
        img: "assets/img/kampus-udara.jpg",
        chips: [
          { v: "BAN-PT Unggul", l: "Berlaku s.d. Mei 2030" },
          { v: "40.000+", l: "Mahasiswa aktif lintas Nusantara" },
          { v: "IUP & MBKM", l: "Kelas internasional & magang" },
        ],
        cta: { label: "Tonton Profil UM ↓", href: "#video-profil" },
      },
      {
        num: "02",
        tab: "02 80 Prodi",
        kicker: "Bukan Cuma Keguruan",
        hero: "80 PRODI",
        title: "10 Fakultas Lengkap dari Kedokteran hingga Informatika",
        desc: "Mayoritas pilihan prodi UM justru non-kependidikan: mulai Kedokteran, Teknik Informatika, Arsitektur, Psikologi, Hukum, DKV, sampai 11 Vokasi D4 siap kerja.",
        img: "assets/img/gedung-fisika-fmipa.jpg",
        chips: [
          { v: "43 Prodi", l: "Non-Kependidikan (Murni & Terapan)" },
          { v: "37 Prodi", l: "Kependidikan Unggulan" },
          { v: "11 D4 Vokasi", l: "Porsi praktik industri tinggi" },
        ],
        cta: { label: "Jelajahi 10 Fakultas ↓", href: "#jurusan" },
      },
      {
        num: "03",
        tab: "03 Bebas IPI",
        kicker: "Transparan & Ramah di Kantong",
        hero: "Rp0 IPI",
        title: "Jalur SNBP & SNBT Bebas Uang Pangkal",
        desc: "Masuk lewat SNBP atau SNBT di UM cukup bayar UKT sesuai kemampuan ekonomi keluarga (7 golongan mulai Rp500 ribu/semester) serta terbuka luas untuk KIP Kuliah.",
        img: "assets/img/graha-cakrawala.jpg",
        chips: [
          { v: "Rp500 rb", l: "UKT Gol. 1 di seluruh prodi" },
          { v: "7 Golongan", l: "Sesuai verifikasi ekonomi" },
          { v: "6 Beasiswa", l: "KIP, Unggulan, BI, Djarum, BSI, BAZNAS" },
        ],
        cta: { label: "Cek Kalkulator UKT ↓", href: "#biaya" },
      },
      {
        num: "04",
        tab: "04 Malang",
        kicker: "Kampus Sejuk & Modern",
        hero: "3 KAMPUS",
        title: "Hawa Sejuk Kota Malang & 13.101 Kursi 2026",
        desc: "Lokasi strategis di pusat pendidikan Kota Malang (Jl. Semarang & Sawojajar) plus Kampus 3 Blitar, dikelilingi kos ramah mahasiswa dan puluhan UKM berprestasi dunia.",
        img: "assets/img/gerbang-semarang.jpg",
        chips: [
          { v: "13.101 Kursi", l: "Total daya tampung 2026" },
          { v: "3 Lokasi", l: "Malang Pusat, Sawojajar & Blitar" },
          { v: "Angkatan 2027", l: "Siapkan strategimu sekarang" },
        ],
        cta: { label: "Coba Quiz Minat Prodi →", href: "#quiz" },
      },
    ];

    root.innerHTML = `
      <div class="ak-sticky" id="ak-sticky">
        <div class="ak-bg-layer" aria-hidden="true">
          ${ACTS.map((a, i) => `<div class="ak-photo" data-ak-photo="${i}"><img src="${a.img}" alt="" loading="lazy" decoding="async"></div>`).join("")}
        </div>
        <div class="ak-scrim" aria-hidden="true"></div>

        <div class="ak-head">
          <span class="ak-eyebrow"><i aria-hidden="true"></i>Kenapa UM 2027?</span>
          <span class="ak-step-num" id="ak-step-num">01 / 04</span>
        </div>

        <div class="ak-stage">
          ${ACTS.map((a, i) => `
            <article class="ak-act ${i === 0 ? "is-live" : ""}" data-ak-act="${i}">
              <span class="ak-act__kicker">${esc(a.kicker)}</span>
              <p class="ak-act__hero">${esc(a.hero)}</p>
              <h2 class="ak-act__title">${esc(a.title)}</h2>
              <p class="ak-act__desc">${esc(a.desc)}</p>
              <div class="ak-chips">
                ${a.chips.map((c) => `<div class="ak-chip"><strong>${esc(c.v)}</strong><span>${esc(c.l)}</span></div>`).join("")}
              </div>
              <div class="ak-cta-row">
                <a class="btn btn--accent" href="${a.cta.href}">${esc(a.cta.label)}</a>
              </div>
            </article>`).join("")}
        </div>

        <div class="ak-foot">
          <div class="ak-nav" role="tablist" aria-label="Pilih babak keunggulan UM">
            ${ACTS.map((a, i) => `<button type="button" class="ak-pill ${i === 0 ? "is-active" : ""}" role="tab" aria-selected="${i === 0}" data-ak-jump="${i}">${esc(a.tab)}</button>`).join("")}
          </div>
          <span class="ak-scroll-hint" aria-hidden="true">Gulir pelan untuk melihat 4 keunggulan UM ↓</span>
        </div>
      </div>`;

    if (REDUCED) return;

    const acts = [...root.querySelectorAll("[data-ak-act]")];
    const photos = [...root.querySelectorAll("[data-ak-photo]")];
    const pills = [...root.querySelectorAll("[data-ak-jump]")];
    const stepNum = root.querySelector("#ak-step-num");
    let curIdx = -1;
    let ticking = false;

    const update = () => {
      ticking = false;
      const r = root.getBoundingClientRect();
      const total = Math.max(1, root.offsetHeight - window.innerHeight);
      const raw = Math.max(0, Math.min(1, -r.top / total));
      const f = raw * (ACTS.length - 1);
      const idx = Math.round(f);

      if (idx !== curIdx) {
        curIdx = idx;
        if (stepNum) stepNum.textContent = `${ACTS[idx].num} / 0${ACTS.length}`;
        pills.forEach((p, i) => {
          const on = i === idx;
          p.classList.toggle("is-active", on);
          p.setAttribute("aria-selected", String(on));
        });
      }

      acts.forEach((el, i) => {
        const dist = f - i;
        const absD = Math.abs(dist);
        const op = Math.max(0, 1 - absD * 1.45);
        const ty = dist * -34;
        const sc = 1 - Math.min(0.06, absD * 0.05);
        el.style.opacity = op.toFixed(3);
        el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
        el.classList.toggle("is-live", absD < 0.45);
      });

      photos.forEach((ph, i) => {
        const dist = f - i;
        const absD = Math.abs(dist);
        const op = Math.max(0, 1 - absD * 1.18);
        const sc = 1.03 + Math.max(0, 1 - absD) * 0.08 + dist * 0.03;
        ph.style.opacity = op.toFixed(3);
        ph.style.transform = `scale(${sc.toFixed(3)})`;
      });
    };

    window.addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener("resize", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ak-jump]");
      if (!btn) return;
      const i = Number(btn.dataset.akJump);
      const total = Math.max(1, root.offsetHeight - window.innerHeight);
      const targetY = root.offsetTop + (i / (ACTS.length - 1)) * total;
      if (window.UMSfx && window.UMSfx.glassSnap) window.UMSfx.glassSnap();
      window.scrollTo({ top: targetY, behavior: "smooth" });
    });

    update();
  }

  /* ==========================================================================
     #4. SPATIAL HOLOGRAPHIC CARD PHYSICS (Apple Card Titanium + 3D Gyroscope)
     ========================================================================== */
  function initSpatialCards() {
    if (REDUCED) return;

    let gyroActive = false;
    let gyroRx = 0, gyroRy = 0;

    const ensureHoloLayer = (el) => {
      if (!el) return;
      el.classList.add("is-spatial");
      if (!el.querySelector(":scope > .spatial-holo")) {
        const h = document.createElement("span");
        h.className = "spatial-holo";
        h.setAttribute("aria-hidden", "true");
        el.appendChild(h);
      }
    };

    const setTilt = (el, rx, ry, hx, hy, op = 0.42, lift = 0) => {
      el.style.setProperty("--st-rx", `${rx.toFixed(2)}deg`);
      el.style.setProperty("--st-ry", `${ry.toFixed(2)}deg`);
      el.style.setProperty("--st-hx", `${hx.toFixed(1)}%`);
      el.style.setProperty("--st-hy", `${hy.toFixed(1)}%`);
      el.style.setProperty("--st-ang", `${(125 + ry * 2.4).toFixed(1)}deg`);
      el.style.setProperty("--st-op", String(op));
      if (lift) el.style.setProperty("--st-lift", `${lift}px`);
    };

    const resetTilt = (el) => {
      el.style.setProperty("--st-rx", "0deg");
      el.style.setProperty("--st-ry", "0deg");
      el.style.setProperty("--st-op", "0.18");
      el.style.setProperty("--st-lift", "0px");
    };

    const bindSpatialElement = (el, maxDeg = 10, lift = 0) => {
      if (!el || el.dataset.spatialBound === "1") return;
      el.dataset.spatialBound = "1";
      ensureHoloLayer(el);

      const handleMove = (clientX, clientY) => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const px = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
        const py = Math.max(0, Math.min(1, (clientY - r.top) / r.height));
        const ry = (px - 0.5) * maxDeg * 2;
        const rx = (0.5 - py) * maxDeg * 2;
        setTilt(el, rx, ry, px * 100, py * 100, 0.54, lift);
      };

      el.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch" && gyroActive) return;
        handleMove(e.clientX, e.clientY);
      }, { passive: true });
      el.addEventListener("pointerleave", () => { if (!gyroActive) resetTilt(el); }, { passive: true });
      el.addEventListener("pointerup", () => { if (!gyroActive) setTimeout(() => resetTilt(el), 220); }, { passive: true });
    };

    /* Gyroscope listener (Android otomatis + iOS 13+ via tombol izin 1 ketuk di KTM) */
    const onOrient = (e) => {
      if (e.gamma == null || e.beta == null) return;
      gyroActive = true;
      const ry = Math.max(-13, Math.min(13, e.gamma * 0.42));
      const rx = Math.max(-11, Math.min(11, (e.beta - 46) * 0.34));
      gyroRx += (rx - gyroRx) * 0.22;
      gyroRy += (ry - gyroRy) * 0.22;
      const hx = 50 + gyroRy * 2.8;
      const hy = 45 - gyroRx * 2.8;
      const ktm = document.getElementById("ktm-card");
      if (ktm && ktm.offsetWidth > 0) setTilt(ktm, gyroRx, gyroRy, hx, hy, 0.56);
      const poster = document.getElementById("q-poster-wrap");
      if (poster && poster.offsetWidth > 0) setTilt(poster, gyroRx * 0.6, gyroRy * 0.6, hx, hy, 0.42);
    };

    const enableGyro = async (btn) => {
      try {
        if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
          const perm = await DeviceOrientationEvent.requestPermission();
          if (perm !== "granted") {
            if (btn) btn.textContent = "Izin sensor ditolak (tetap bisa geser kartu)";
            return;
          }
        }
        window.addEventListener("deviceorientation", onOrient, { passive: true });
        gyroActive = true;
        if (btn) {
          btn.classList.add("is-on");
          btn.textContent = "✦ Tilt 3D Gyroscope Aktif · Miringkan HP!";
        }
        if (window.UMSfx && window.UMSfx.glassSnap) window.UMSfx.glassSnap();
      } catch (_) {
        if (btn) btn.textContent = "Geser kartu untuk efek 3D Hologram";
      }
    };

    /* Otomatis aktif di Android (yang tidak butuh requestPermission) */
    if (!FINE && typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission !== "function") {
      window.addEventListener("deviceorientation", onOrient, { passive: true });
    }

    const scanTargets = () => {
      if (FINE) {
        document.querySelectorAll(".fac").forEach((c) => bindSpatialElement(c, 5.5, -3));
      }
      const ktm = document.getElementById("ktm-card");
      if (ktm) {
        bindSpatialElement(ktm, 11.5, 0);
        const wrap = document.getElementById("ktm-preview-wrap");
        if (wrap && !wrap.querySelector(".spatial-gyro-bar")) {
          const bar = document.createElement("div");
          bar.className = "spatial-gyro-bar";
          const needsIOSPerm = !FINE && typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function";
          bar.innerHTML = needsIOSPerm
            ? `<button type="button" class="spatial-gyro-btn" id="ktm-gyro-btn">✦ Aktifkan Tilt 3D Gyroscope</button>`
            : `<span class="spatial-gyro-btn ${gyroActive ? "is-on" : ""}" style="cursor:default">✦ ${FINE ? "Gerakkan kursor di kartu untuk efek Titanium 3D" : "Miringkan HP atau sentuh kartu untuk efek 3D"}</span>`;
          wrap.appendChild(bar);
          const gBtn = bar.querySelector("#ktm-gyro-btn");
          if (gBtn) gBtn.addEventListener("click", () => enableGyro(gBtn));
        }
      }
      const poster = document.getElementById("q-poster-wrap");
      if (poster) bindSpatialElement(poster, 7.5, 0);
    };

    const mo = new MutationObserver(() => scanTargets());
    ["ktm-dialog", "quiz-dialog", "fac-grid"].forEach((id) => {
      const node = document.getElementById(id);
      if (node) mo.observe(node, { childList: true, subtree: true });
    });
    scanTargets();
    setTimeout(scanTargets, 700);
  }

  /* ==========================================================================
     #5. VISIONOS SPATIAL SOUND & TAPTIC GLASS FEEDBACK
     ========================================================================== */
  function initVisionOSSound() {
    let ac = null;
    let lastTap = 0;
    let lastHover = 0;

    const getAC = () => {
      if (ac) {
        if (ac.state === "suspended") ac.resume().catch(() => {});
        return ac;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ac = new AC(); } catch (_) { return null; }
      return ac;
    };

    const muted = () => {
      const btn = document.getElementById("bgm-toggle");
      return !!(btn && (btn.dataset.state === "paused" || btn.dataset.sfxMuted === "1"));
    };

    const glassTap = () => {
      if (muted()) return;
      const t = performance.now();
      if (t - lastTap < 42) return;
      lastTap = t;
      const ctx = getAC();
      if (!ctx) return;
      try {
        const now = ctx.currentTime;
        /* 1. Transient klik kaca kristal (1850Hz -> 920Hz, 14ms) */
        const o1 = ctx.createOscillator();
        const g1 = ctx.createGain();
        o1.type = "sine";
        o1.frequency.setValueAtTime(1850, now);
        o1.frequency.exponentialRampToValueAtTime(920, now + 0.018);
        g1.gain.setValueAtTime(0.0001, now);
        g1.gain.linearRampToValueAtTime(0.024, now + 0.003);
        g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
        o1.connect(g1).connect(ctx.destination);
        o1.start(now); o1.stop(now + 0.028);

        /* 2. Soft Taptic sub-thump (170Hz -> 82Hz, 26ms) */
        const o2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        o2.type = "triangle";
        o2.frequency.setValueAtTime(175, now);
        o2.frequency.exponentialRampToValueAtTime(84, now + 0.028);
        g2.gain.setValueAtTime(0.0001, now);
        g2.gain.linearRampToValueAtTime(0.032, now + 0.004);
        g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
        o2.connect(g2).connect(ctx.destination);
        o2.start(now); o2.stop(now + 0.038);
      } catch (_) {}
    };

    const glassSnap = () => {
      if (muted()) return;
      const ctx = getAC();
      if (!ctx) return;
      try {
        const now = ctx.currentTime;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(520, now);
        o.frequency.exponentialRampToValueAtTime(880, now + 0.055);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.028, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
        o.connect(g).connect(ctx.destination);
        o.start(now); o.stop(now + 0.085);
      } catch (_) {}
    };

    const glassBeam = () => {
      if (muted()) return;
      const ctx = getAC();
      if (!ctx) return;
      try {
        const now = ctx.currentTime;
        [523.25, 783.99, 987.77, 1174.66, 1318.51].forEach((freq, i) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          const st = now + i * 0.058;
          o.type = i % 2 === 0 ? "sine" : "triangle";
          o.frequency.setValueAtTime(freq, st);
          o.frequency.exponentialRampToValueAtTime(freq * 1.015, st + 0.36);
          g.gain.setValueAtTime(0.0001, st);
          g.gain.linearRampToValueAtTime(0.036, st + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, st + 0.42);
          o.connect(g).connect(ctx.destination);
          o.start(st); o.stop(st + 0.45);
        });
      } catch (_) {}
    };

    const attachToUMSfx = () => {
      window.UMSfx = window.UMSfx || {};
      window.UMSfx.glassTap = glassTap;
      window.UMSfx.glassSnap = glassSnap;
      window.UMSfx.glassBeam = glassBeam;
    };
    attachToUMSfx();
    setTimeout(attachToUMSfx, 400);

    /* Optical Glass Press Ripple + mikro-haptic pada tombol & kontrol kaca */
    const RIPPLE_SEL = ".btn, .path-tab, .ug-tab, .schol-tab, .ak-pill, .finder-step-tab, .ktm-seg__btn, .f-match-toggle";
    document.addEventListener("pointerdown", (e) => {
      const target = e.target.closest && e.target.closest(RIPPLE_SEL);
      if (!target || target.disabled) return;
      glassTap();
      if (navigator.vibrate) { try { navigator.vibrate(6); } catch (_) {} }
      if (!REDUCED) {
        const w = document.createElement("span");
        w.className = "glass-press-wave";
        w.style.left = `${e.clientX}px`;
        w.style.top = `${e.clientY}px`;
        document.body.appendChild(w);
        setTimeout(() => w.remove(), 480);
      }
    }, { passive: true });

    if (FINE) {
      document.addEventListener("pointerenter", (e) => {
        const el = e.target && e.target.closest && e.target.closest(".ak-pill, .topbar a.nav-link");
        if (!el) return;
        const t = performance.now();
        if (t - lastHover < 95) return;
        lastHover = t;
        if (!muted()) {
          const ctx = getAC();
          if (ctx && ctx.state === "running") {
            try {
              const now = ctx.currentTime;
              const o = ctx.createOscillator(), g = ctx.createGain();
              o.type = "sine"; o.frequency.setValueAtTime(2200, now);
              g.gain.setValueAtTime(0.0001, now);
              g.gain.linearRampToValueAtTime(0.008, now + 0.002);
              g.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);
              o.connect(g).connect(ctx.destination);
              o.start(now); o.stop(now + 0.018);
            } catch (_) {}
          }
        }
      }, true);
    }
  }

  /* ==========================================================================
     #6. NAMEDROP-STYLE "BEAM SHARE" (QR + URL Deep-Link Receiver)
     ========================================================================== */
  function initBeamShare() {
    const dlg = document.getElementById("beam-dialog");
    if (!dlg || typeof FACULTIES === "undefined") return;

    const allMap = new Map();
    FACULTIES.forEach((f) => f.prodi.forEach((p) => allMap.set(p.id, { f, p })));

    const fireNameDropAura = () => {
      if (REDUCED) return;
      const old = document.querySelector(".namedrop-aura");
      if (old) old.remove();
      const aura = document.createElement("div");
      aura.className = "namedrop-aura";
      aura.setAttribute("aria-hidden", "true");
      aura.innerHTML = `<span class="namedrop-aura__glow"></span><span class="namedrop-aura__ring"></span>`;
      document.body.appendChild(aura);
      setTimeout(() => aura.remove(), 1200);
    };

    const buildBeamUrl = (kind, prodiIds) => {
      const cleanIds = (prodiIds || []).filter((id) => allMap.has(id)).slice(0, 6);
      const base = (location.protocol === "http:" || location.protocol === "https:")
        ? `${location.origin}${location.pathname}`
        : "https://um-expo-campus.vercel.app/";
      const params = new URLSearchParams();
      params.set("beam", `${kind === "quiz" ? "q" : "w"}:${cleanIds.join(",")}`);
      const nm = window.UMVisitor && window.UMVisitor.first ? window.UMVisitor.first() : "";
      if (nm) params.set("from", nm.slice(0, 18));
      return `${base}?${params.toString()}`;
    };

    const renderProdiItems = (items) =>
      `<ul class="beam-list">${items.map(({ f, p }) => {
        const uktMin = p.ukt ? rpShort(p.ukt[0]) : "-";
        const uktMax = p.ukt ? rpShort(p.ukt[p.ukt.length - 1]) : "-";
        return `<li class="beam-item">
          <div class="beam-item__l">
            <span class="beam-item__fac"><i style="background:${f.color === "#FFFFFF" ? "#38BDF8" : f.color}"></i>${esc(f.short)} · ${esc(p.akr || "Unggul")}</span>
            <strong>${esc(p.lvl)} ${esc(p.n)}</strong>
            <small>DT 2026: ${p.cap ? p.cap.dt : "-"} kursi · UKT ${uktMin}–${uktMax}</small>
          </div>
        </li>`;
      }).join("")}</ul>`;

    const openSend = (kind, prodiIds) => {
      const list = (prodiIds || []).map((id) => allMap.get(id)).filter(Boolean).slice(0, 6);
      if (!list.length) return;
      const url = buildBeamUrl(kind, list.map((x) => x.p.id));
      const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=6&color=081838&bgcolor=ffffff&data=${encodeURIComponent(url)}`;
      const title = kind === "quiz" ? "Beam Hasil Quiz UM 2027" : "Beam Prodi Incaran UM 2027";
      const sub = kind === "quiz"
        ? "Minta temanmu scan QR ini untuk langsung melihat Top 3 prodi cocok hasil quiz-mu!"
        : "Minta teman atau orang tuamu scan QR ini untuk langsung membuka daftar prodi incaranmu di HP mereka!";

      /* Tutup modal lain dulu agar dialog Beam tampil bersih di lapisan teratas */
      document.querySelectorAll("dialog[open]").forEach((d) => { if (d !== dlg) d.close(); });

      fireNameDropAura();
      if (window.UMSfx && window.UMSfx.glassBeam) window.UMSfx.glassBeam();
      if (navigator.vibrate) { try { navigator.vibrate([12, 40, 18]); } catch (_) {} }

      dlg.innerHTML = `
        <div class="beam-dlg__head">
          <div>
            <span class="beam-dlg__pill">✦ NameDrop Beam · UM 2027</span>
            <h3 id="beam-dialog-title">${esc(title)}</h3>
          </div>
          <button type="button" class="dlg__close" data-beam-close aria-label="Tutup Beam Share">✕</button>
        </div>
        <div class="beam-dlg__body">
          <p class="beam-sub">${esc(sub)}</p>
          <div class="beam-qr-stage">
            <div class="beam-qr-frame">
              <img src="${qrSrc}" alt="QR Code Beam Share UM 2027" width="192" height="192">
            </div>
            <span class="beam-qr-hint">Arahkan kamera iPhone / Android ke QR untuk langsung menerima</span>
          </div>
          ${renderProdiItems(list)}
          <div class="beam-acts">
            <button type="button" class="btn btn--accent" data-beam-copy="${esc(url)}">Salin Tautan Beam</button>
            <button type="button" class="btn btn--glass" data-beam-native="${esc(url)}">Kirim Langsung ↗</button>
          </div>
          <p class="beam-status" id="beam-status" role="status" aria-live="polite"></p>
        </div>`;

      if (!dlg.open) dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
    };

    const openReceive = (kind, prodiIds, fromName) => {
      const list = (prodiIds || []).map((id) => allMap.get(id)).filter(Boolean).slice(0, 6);
      if (!list.length) return;
      const who = fromName ? esc(fromName) : "Temanmu";
      const what = kind === "q" ? "Top 3 Hasil Quiz Jurusan UM 2027" : "Daftar Prodi Incaran UM 2027";

      fireNameDropAura();
      if (window.UMSfx && window.UMSfx.glassBeam) window.UMSfx.glassBeam();

      dlg.innerHTML = `
        <div class="beam-dlg__head">
          <div>
            <span class="beam-dlg__pill">✦ Beam Diterima · UM 2027</span>
            <h3 id="beam-dialog-title">${who} Berbagi Pilihan UM!</h3>
          </div>
          <button type="button" class="dlg__close" data-beam-close aria-label="Tutup Beam diterima">✕</button>
        </div>
        <div class="beam-dlg__body">
          <p class="beam-sub"><strong>${who}</strong> baru saja mengirimkan <strong>${what}</strong> ke kamu. Yuk lihat atau simpan buat dibandingin bareng!</p>
          ${renderProdiItems(list)}
          <div class="beam-acts ${list.length < 2 ? "beam-acts--single" : ""}">
            <button type="button" class="btn btn--accent" data-beam-import="${esc(list.map((x) => x.p.id).join(","))}">★ Simpan ke Incaranku</button>
            ${list.length >= 2 ? `<button type="button" class="btn btn--glass" data-beam-duel="${esc(list[0].p.id)}" data-beam-duel-b="${esc(list[1].p.id)}">Bandingkan #1 vs #2 →</button>` : ""}
          </div>
          <p class="beam-status" id="beam-status" role="status" aria-live="polite"></p>
        </div>`;

      if (!dlg.open) dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
    };

    dlg.addEventListener("click", async (e) => {
      if (e.target === dlg || e.target.closest("[data-beam-close]")) {
        dlg.close();
        return;
      }
      const copyBtn = e.target.closest("[data-beam-copy]");
      if (copyBtn) {
        const st = dlg.querySelector("#beam-status");
        try {
          await navigator.clipboard.writeText(copyBtn.dataset.beamCopy);
          if (st) st.textContent = "✓ Tautan Beam berhasil disalin!";
        } catch (_) {
          if (st) st.textContent = copyBtn.dataset.beamCopy;
        }
        return;
      }
      const natBtn = e.target.closest("[data-beam-native]");
      if (natBtn) {
        const url = natBtn.dataset.beamNative;
        const text = `Yuk lihat pilihan prodi incaranku di Universitas Negeri Malang (UM 2027): ${url}`;
        if (navigator.share) {
          try { await navigator.share({ title: "Pilihan Prodi UM 2027", text, url }); return; } catch (_) {}
        }
        window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
        return;
      }
      const impBtn = e.target.closest("[data-beam-import]");
      if (impBtn) {
        const ids = impBtn.dataset.beamImport.split(",").filter(Boolean);
        if (window.UMWishlist && window.UMWishlist.addMany) {
          const added = window.UMWishlist.addMany(ids);
          const st = dlg.querySelector("#beam-status");
          if (st) st.textContent = added > 0 ? `✓ ${added} prodi berhasil disimpan ke Prodi Incaranmu!` : "Semua prodi ini sudah ada di daftar incaranmu!";
          if (window.UMSfx && window.UMSfx.star) window.UMSfx.star();
        }
        return;
      }
      const duelBtn = e.target.closest("[data-beam-duel]");
      if (duelBtn) {
        dlg.close();
        if (window.compareProdiPair) window.compareProdiPair(duelBtn.dataset.beamDuel, duelBtn.dataset.beamDuelB);
      }
    });

    window.UMBeamShare = { open: openSend, receive: openReceive };

    /* Cek parameter URL ?beam=w:id1,id2&from=Nama saat halaman dibuka teman */
    const checkIncomingBeam = () => {
      try {
        const params = new URLSearchParams(location.search);
        const raw = params.get("beam");
        if (!raw) return;
        const m = raw.match(/^([wq]):([a-z0-9,-]+)$/i);
        if (!m) return;
        const kind = m[1].toLowerCase();
        const ids = m[2].split(",").filter((id) => allMap.has(id));
        const from = (params.get("from") || "").trim().slice(0, 20);
        if (!ids.length) return;
        /* Bersihkan query URL agar reload tidak memunculkan pop-up berulang */
        try {
          const clean = `${location.pathname}${location.hash || ""}`;
          history.replaceState(null, "", clean);
        } catch (_) {}

        const trigger = () => setTimeout(() => openReceive(kind, ids, from), 420);
        if (!document.body.classList.contains("is-intro")) trigger();
        else window.addEventListener("um:intro-ready", trigger, { once: true });
      } catch (_) {}
    };
    checkIncomingBeam();
  }

  /* ==========================================================================
     INIT SEMUA 6 SISTEM APPLE SPATIAL
     ========================================================================== */
  const boot = () => {
    initOpticalRefraction();
    initAdaptiveAmbientMesh();
    initScrollShowcase();
    initSpatialCards();
    initVisionOSSound();
    initBeamShare();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 80));
  } else {
    setTimeout(boot, 80);
  }
})();
