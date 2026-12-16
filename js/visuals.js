/* visuals.js — 4 Modul Visual Interaktif:
   #3 Peta Visual Spot Kampus 1, #4 Radar Sebaran 80 Prodi,
   #5 Timeline Roadmap Pejuang UM, #6 Visual Alur Karier Lulusan UM */
window.initVisuals = function () {
  "use strict";
  const { $, esc } = UI;
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const track = (name, params) => { if (typeof trackEvent === "function") trackEvent(name, params); };

  /* ==========================================================
     #3. PETA VISUAL INTERAKTIF SPOT KAMPUS 1 UM & SEKITARNYA
     ========================================================== */
  function setupVisualCampusMap() {
    const root = $("#campus-visual-map");
    if (!root || typeof CAMPUS1_SPOTS === "undefined" || !CAMPUS1_SPOTS.length) return;

    const cats = [
      { id: "all", label: "Semua Spot" },
      { id: "ikon", label: "Akademik & Ikon" },
      { id: "fasilitas", label: "Fasilitas Mahasiswa" },
      { id: "sekitar", label: "Kos & Sekitar" },
    ];
    /* Penempatan label tiap pin (offset dy agar tidak saling bertabrakan) */
    const lblDy = {
      rektorat: -20, "fk-a1": 24, perpus: -20, masjid: 24,
      gracha: -20, stadion: -20, sasbud: 24, klinik: 24,
      museum: -20, sekitar: 24,
    };

    let activeCat = "all";
    let activeId = CAMPUS1_SPOTS[0].id;
    const hub = CAMPUS1_SPOTS[0];

    const visibleList = () => activeCat === "all"
      ? CAMPUS1_SPOTS
      : CAMPUS1_SPOTS.filter((s) => s.cat === activeCat);

    const routePath = (sp) => {
      if (!sp || sp.id === hub.id) return "";
      const mx = ((hub.x + sp.x) / 2).toFixed(1);
      const my = (((hub.y + sp.y) / 2) - 26).toFixed(1);
      return `M ${hub.x} ${hub.y} Q ${mx} ${my} ${sp.x} ${sp.y}`;
    };

    function draw() {
      const vis = visibleList();
      if (!vis.some((s) => s.id === activeId) && vis.length) activeId = vis[0].id;
      const cur = CAMPUS1_SPOTS.find((s) => s.id === activeId) || CAMPUS1_SPOTS[0];
      const curIdxInVis = Math.max(0, vis.findIndex((s) => s.id === cur.id));
      const rp = routePath(cur);

      root.innerHTML = `
        <div class="vmap-head">
          <h3>Peta Visual Spot Ikonik Kampus 1 &amp; Sekitarnya</h3>
          <p>Klik pin bercahaya di denah Kampus 1 Jl. Semarang untuk melihat foto asli gedung, perkiraan waktu jalan kaki dari Bundaran Rektorat, sampai akses ke area kos Sumbersari &amp; Matos.</p>
        </div>
        <div class="vmap-cats" role="group" aria-label="Filter kategori spot Kampus 1">
          ${cats.map((c) => {
            const cnt = c.id === "all" ? CAMPUS1_SPOTS.length : CAMPUS1_SPOTS.filter((s) => s.cat === c.id).length;
            return `<button type="button" class="vmap-cat" data-vcat="${c.id}" aria-pressed="${activeCat === c.id}">${esc(c.label)} (${cnt})</button>`;
          }).join("")}
        </div>
        <div class="vmap-grid">
          <div class="vmap-stage">
            <svg class="vmap-svg" viewBox="0 0 760 450" role="img" aria-label="Denah visual interaktif Kampus 1 Universitas Negeri Malang">
              <defs>
                <pattern id="vmap-grid-pat" width="28" height="28" patternUnits="userSpaceOnUse">
                  <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(147,197,253,0.08)" stroke-width="1"/>
                </pattern>
                <linearGradient id="vmap-park" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="rgba(16,185,129,0.22)"/>
                  <stop offset="100%" stop-color="rgba(13,148,136,0.08)"/>
                </linearGradient>
              </defs>

              <!-- Blueprint Grid -->
              <rect x="0" y="0" width="760" height="450" fill="url(#vmap-grid-pat)"/>

              <!-- Area luar (Kos Sumbersari & Matos) -->
              <rect x="26" y="76" width="142" height="278" rx="18" fill="rgba(243,130,33,0.09)" stroke="rgba(255,183,3,0.26)" stroke-dasharray="5 5"/>
              <text x="97" y="102" fill="#FDE68A" font-size="10.5" font-weight="800" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif">AREA KOS &amp; KULINER</text>
              <text x="97" y="117" fill="#FDBA74" font-size="9.5" font-weight="700" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif">SUMBERSARI</text>

              <!-- Matos Badge (Utara Jl. Veteran) -->
              <rect x="194" y="12" width="166" height="28" rx="14" fill="rgba(56,189,248,0.16)" stroke="rgba(125,211,252,0.4)"/>
              <text x="277" y="30" fill="#E0F2FE" font-size="10.5" font-weight="800" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif">Malang Town Square (Matos) ↑</text>

              <!-- Perimeter Kampus 1 UM -->
              <path d="M 192 84 L 656 84 Q 684 84 684 112 L 684 344 Q 684 372 656 372 L 210 372 Q 186 372 186 346 L 186 112 Q 186 84 192 84 Z"
                fill="rgba(17,56,133,0.44)" stroke="rgba(147,197,253,0.34)" stroke-width="2"/>

              <!-- Ruang Terbuka Hijau & Stadion -->
              <rect x="206" y="218" width="118" height="84" rx="18" fill="url(#vmap-park)" stroke="rgba(52,211,153,0.25)"/>
              <rect x="492" y="102" width="144" height="88" rx="44" fill="rgba(22,163,74,0.22)" stroke="rgba(74,222,128,0.45)" stroke-width="2"/>
              <rect x="510" y="116" width="108" height="60" rx="30" fill="none" stroke="rgba(255,255,255,0.24)" stroke-dasharray="4 4"/>

              <!-- Jalan Utama & Koridor Kampus -->
              <line x1="18" y1="62" x2="742" y2="62" stroke="rgba(191,219,254,0.26)" stroke-width="10" stroke-linecap="round"/>
              <text x="530" y="65.5" fill="#93C5FD" font-size="9.5" font-weight="800" text-anchor="middle" letter-spacing="1.4" font-family="Plus Jakarta Sans, sans-serif">JL. SURABAYA · JL. VETERAN</text>

              <line x1="18" y1="398" x2="742" y2="398" stroke="rgba(191,219,254,0.32)" stroke-width="12" stroke-linecap="round"/>
              <text x="382" y="401.5" fill="#FFE394" font-size="10" font-weight="800" text-anchor="middle" letter-spacing="1.6" font-family="Plus Jakarta Sans, sans-serif">JL. SEMARANG · GERBANG UTAMA KAMPUS 1 UM</text>

              <line x1="176" y1="62" x2="176" y2="398" stroke="rgba(191,219,254,0.22)" stroke-width="8"/>
              <line x1="696" y1="62" x2="696" y2="398" stroke="rgba(191,219,254,0.22)" stroke-width="8"/>
              <text x="716" y="232" fill="#93C5FD" font-size="9" font-weight="800" text-anchor="middle" letter-spacing="1.2" transform="rotate(-90 716 232)" font-family="Plus Jakarta Sans, sans-serif">JL. CAKRAWALA / BOGOR</text>

              <!-- Boulevard Gerbang Jl. Semarang -> Bundaran Graha Rektorat -->
              <line x1="382" y1="392" x2="382" y2="244" stroke="rgba(255,183,3,0.32)" stroke-width="6"/>
              <line x1="210" y1="244" x2="650" y2="244" stroke="rgba(147,197,253,0.16)" stroke-width="4"/>
              <circle cx="382" cy="244" r="30" fill="rgba(255,183,3,0.12)" stroke="rgba(255,183,3,0.46)" stroke-width="1.8" stroke-dasharray="4 4"/>

              <!-- Siluet Blok Gedung Kampus -->
              <rect x="268" y="114" width="70" height="44" rx="8" fill="rgba(147,197,253,0.12)" stroke="rgba(147,197,253,0.24)"/>
              <text x="303" y="140" fill="#93C5FD" font-size="9" font-weight="700" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif">Zona Fakultas</text>
              <rect x="356" y="114" width="96" height="44" rx="8" fill="rgba(147,197,253,0.14)" stroke="rgba(147,197,253,0.28)"/>
              <text x="404" y="140" fill="#BFDBFE" font-size="9" font-weight="700" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif">GKB A19 &amp; A20</text>
              <rect x="594" y="290" width="72" height="58" rx="8" fill="rgba(147,197,253,0.11)" stroke="rgba(147,197,253,0.22)"/>
              <text x="630" y="323" fill="#93C5FD" font-size="9" font-weight="700" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif">Asrama UM</text>

              <!-- Garis Rute Jalan Kaki dari Pusat Kampus ke Spot Aktif -->
              ${rp ? `<path class="vmap-route" d="${rp}"/>` : ""}

              <!-- 10 Pin Interaktif -->
              ${CAMPUS1_SPOTS.map((s) => {
                const isAct = s.id === cur.id;
                const isDim = activeCat !== "all" && s.cat !== activeCat;
                const dy = lblDy[s.id] || -20;
                const darkNum = s.color.toUpperCase() === "#FFB703";
                return `<g class="vmap-pin${isAct ? " is-active" : ""}${isDim ? " is-dim" : ""}" data-spot-id="${esc(s.id)}" tabindex="0" role="button" aria-label="${esc(s.name)} (${esc(s.walk)})" aria-pressed="${isAct}" style="--pc:${s.color}">
                  <circle class="vmap-pin__ring" cx="${s.x}" cy="${s.y}" r="${isAct ? 15 : 12}"/>
                  <circle class="vmap-pin__dot" cx="${s.x}" cy="${s.y}" r="${isAct ? 14 : 11.5}"/>
                  <text class="vmap-pin__num${darkNum ? " vmap-pin__num--dark" : ""}" x="${s.x}" y="${s.y}">${esc(s.num)}</text>
                  <text class="vmap-pin__lbl" x="${s.x}" y="${s.y + dy}">${esc(s.short)}</text>
                </g>`;
              }).join("")}

              <!-- Arah Mata Angin -->
              <g transform="translate(724, 34)" aria-hidden="true">
                <circle r="15" fill="rgba(6,20,51,0.75)" stroke="rgba(147,197,253,0.34)"/>
                <text y="4" fill="#FFE394" font-size="11" font-weight="800" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif">U</text>
              </g>
            </svg>
            <div class="vmap-legend">
              <span><i></i>Rute jalan kaki dari Bundaran Graha Rektorat</span>
              <span class="vmap-legend__walk">⏱ ${esc(cur.walk)}</span>
            </div>
          </div>

          <article class="vmap-info" aria-live="polite">
            <figure class="vmap-info__media lb-trigger" ${cur.lbGroup ? `data-lb-group="${esc(cur.lbGroup)}" data-lb-idx="${cur.lbIdx}" tabindex="0" role="button" aria-label="Perbesar foto ${esc(cur.name)}"` : ""}>
              <img src="${esc(cur.img)}" alt="${esc(cur.name)}" width="640" height="400" loading="lazy" decoding="async">
              <span class="vmap-info__badge">${esc(cur.num)} · ${esc(cur.catLabel)}</span>
              <span class="vmap-info__walk">⏱ ${esc(cur.walk)}</span>
              ${cur.lbGroup ? `<span class="lb-cue" aria-hidden="true">⤢</span>` : ""}
            </figure>
            <div class="vmap-info__body">
              <span class="vmap-info__zone">${esc(cur.zone)}</span>
              <h4>${esc(cur.name)}</h4>
              <p>${esc(cur.desc)}</p>
              <div class="vmap-info__chips">${cur.chips.map((ch) => `<span>${esc(ch)}</span>`).join("")}</div>
              <div class="vmap-info__foot">
                <div class="vmap-pager">
                  <button type="button" data-vstep="-1" aria-label="Spot sebelumnya">‹</button>
                  <span>${curIdxInVis + 1} / ${vis.length}</span>
                  <button type="button" data-vstep="1" aria-label="Spot berikutnya">›</button>
                </div>
                <a class="vmap-gmaps" href="${esc(cur.mapsUrl)}" target="_blank" rel="noopener">Rute Maps ↗</a>
              </div>
            </div>
          </article>
        </div>`;
    }

    root.addEventListener("click", (e) => {
      const catBtn = e.target.closest("[data-vcat]");
      if (catBtn) {
        activeCat = catBtn.dataset.vcat;
        draw();
        track("vmap_filter", { category: activeCat });
        return;
      }
      const pin = e.target.closest("[data-spot-id]");
      if (pin) {
        activeId = pin.dataset.spotId;
        draw();
        track("vmap_pin", { spot: activeId });
        return;
      }
      const stepBtn = e.target.closest("[data-vstep]");
      if (stepBtn) {
        const vis = visibleList();
        const idx = Math.max(0, vis.findIndex((s) => s.id === activeId));
        const next = vis[(idx + Number(stepBtn.dataset.vstep) + vis.length) % vis.length];
        if (next) {
          activeId = next.id;
          draw();
        }
      }
    });
    root.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const pin = e.target.closest("[data-spot-id]");
      if (!pin) return;
      e.preventDefault();
      activeId = pin.dataset.spotId;
      draw();
    });

    draw();
  }

  /* ==========================================================
     #4. RADAR PELUANG & SEBARAN 80 PRODI UM (Infografis Interaktif)
     ========================================================== */
  function setupProdiRadar() {
    const root = $("#prodi-radar");
    if (!root || typeof FACULTIES === "undefined") return;

    const all = [];
    FACULTIES.forEach((f) => {
      const dtSum = f.prodi.reduce((s, p) => s + (p.cap ? p.cap.dt : 0), 0);
      f._dtSum = dtSum;
      f.prodi.forEach((p) => all.push({ f, p }));
    });
    const maxFacDt = Math.max(...FACULTIES.map((f) => f._dtSum || 1));

    const isNonEdu = (p) => p.lvl === "S1" && !/^Pendidikan\b/i.test(p.n) && p.id !== "s1-bimbingan-dan-konseling";
    const modes = [
      {
        id: "intl", label: "Akreditasi Internasional (AQAS / ASIIN)",
        desc: "Prodi S1 UM yang mengantongi sertifikasi internasional AQAS & ASIIN dari Jerman.",
        filter: (x) => !!x.p.intl,
        sort: (a, b) => (b.p.cap ? b.p.cap.dt : 0) - (a.p.cap ? a.p.cap.dt : 0),
      },
      {
        id: "nonedu", label: "Non-Kependidikan (S1 Murni)",
        desc: "Pilihan prodi S1 murni non-kependidikan di UM lintas bisnis, teknik, sains, kesehatan, hukum, komunikasi, dan desain.",
        filter: (x) => isNonEdu(x.p),
        sort: (a, b) => (b.p.cap ? b.p.cap.dt : 0) - (a.p.cap ? a.p.cap.dt : 0),
      },
      {
        id: "vokasi", label: "Vokasi (D4 Siap Kerja)",
        desc: "11 program Sarjana Terapan (D4) Fakultas Vokasi UM dengan porsi praktik industri dan proyek terapan tinggi.",
        filter: (x) => x.p.lvl === "D4",
        sort: (a, b) => (b.p.cap ? b.p.cap.dt : 0) - (a.p.cap ? a.p.cap.dt : 0),
      },
      {
        id: "quota", label: "Daya Tampung Terbesar",
        desc: "Urutan prodi UM dengan kursi penerimaan 2026 terbanyak (SNBP + SNBT + Mandiri).",
        filter: () => true,
        sort: (a, b) => (b.p.cap ? b.p.cap.dt : 0) - (a.p.cap ? a.p.cap.dt : 0),
      },
      {
        id: "utbk", label: "Peluang Lebar & UTBK Terjangkau",
        desc: "Urutan prodi dengan estimasi skor UTBK awal paling terjangkau dan rasio keketatan 2025 yang lebih lapang.",
        filter: () => true,
        sort: (a, b) => {
          const ua = a.p.utbkEst ? a.p.utbkEst[0] : 600;
          const ub = b.p.utbkEst ? b.p.utbkEst[0] : 600;
          return ua - ub || (b.p.ketat || 0) - (a.p.ketat || 0);
        },
      },
    ];

    let activeMode = "intl";
    let activeFac = "";
    let showAll = false;

    const getMatches = (modeObj, facId) => {
      const base = facId ? all.filter((x) => x.f.id === facId) : all;
      return base.filter(modeObj.filter).slice().sort(modeObj.sort);
    };

    function draw() {
      const curMode = modes.find((m) => m.id === activeMode) || modes[0];
      const matches = getMatches(curMode, activeFac);
      const visible = showAll ? matches : matches.slice(0, 6);
      const activeFacObj = activeFac ? FACULTIES.find((f) => f.id === activeFac) : null;

      root.innerHTML = `
        <div class="radar-head">
          <div class="radar-head__top">
            <h3>Radar Sebaran &amp; Strategi 80 Prodi UM</h3>
            <span class="radar-summary">${matches.length} prodi ditampilkan${activeFacObj ? " · " + esc(activeFacObj.short) : " · 10 Fakultas"}</span>
          </div>
          <p>${esc(curMode.desc)} Klik batang fakultas di bawah untuk menyaring per fakultas, atau langsung simpan prodi incaranmu.</p>
        </div>

        <div class="radar-chart">
          <div class="radar-chart__head">
            <strong>Sebaran Daya Tampung 2026 per Fakultas (13.101 Kursi)</strong>
            ${activeFacObj
              ? `<button type="button" class="radar-clear" data-rfac="">Tampilkan Semua Fakultas ✕</button>`
              : `<span>Klik fakultas untuk filter instan</span>`}
          </div>
          <div class="radar-bars" role="group" aria-label="Filter berdasarkan fakultas UM">
            ${FACULTIES.map((f) => {
              const pct = Math.max(10, Math.round((f._dtSum / maxFacDt) * 100));
              const rc = f.color.toUpperCase() === "#FFFFFF" ? "#0B3C8C" : f.color;
              const ink = f.ink || rc;
              return `<button type="button" class="radar-bar" data-rfac="${esc(f.id)}" aria-pressed="${activeFac === f.id}" style="--rc:${rc};--rc-ink:${ink};--rw:${pct}%">
                <span class="radar-bar__top">
                  <span class="radar-bar__code"><i></i>${esc(f.short)}</span>
                  <span class="radar-bar__num">${f._dtSum.toLocaleString("id-ID")}</span>
                </span>
                <span class="radar-bar__track"><span class="radar-bar__fill"></span></span>
                <span class="radar-bar__sub">${f.prodi.length} prodi</span>
              </button>`;
            }).join("")}
          </div>
        </div>

        <div class="radar-filters" role="group" aria-label="Filter strategi prodi UM">
          ${modes.map((m) => {
            const cnt = getMatches(m, activeFac).length;
            return `<button type="button" class="radar-chip" data-rmode="${m.id}" aria-pressed="${activeMode === m.id}">
              <span>${esc(m.label)}</span><b>${cnt}</b>
            </button>`;
          }).join("")}
        </div>

        ${visible.length ? `<div class="radar-grid">
          ${visible.map(({ f, p }) => {
            const rc = f.color.toUpperCase() === "#FFFFFF" ? "#0B3C8C" : f.color;
            const ink = f.ink || rc;
            const utbkTxt = p.utbkEst ? `${p.utbkEst[0]}–${p.utbkEst[1]}` : "-";
            const ketatTxt = typeof p.ketat === "number" ? p.ketat.toLocaleString("id-ID", { minimumFractionDigits: 1 }) + "%" : "-";
            return `<article class="radar-card" style="--rc:${rc};--rc-ink:${ink}">
              <div class="radar-card__top">
                <div class="radar-card__tags">
                  <span class="radar-fac">${esc(f.short)} · ${esc(p.lvl)}</span>
                  ${p.intl ? `<span class="radar-intl">${esc(p.intl)}</span>` : ""}
                  <span class="radar-akr">${esc(p.akr || "Unggul")}</span>
                </div>
              </div>
              <h4>${esc(p.n)}</h4>
              <div class="radar-metrics">
                <div><span>DT 2026</span><strong>${p.cap ? p.cap.dt : "-"}</strong></div>
                <div><span>Keketatan</span><strong>${ketatTxt}</strong></div>
                <div><span>Est. UTBK</span><strong>${utbkTxt}</strong></div>
              </div>
              <div class="radar-card__acts">
                <button type="button" class="wish-btn wish-btn--sm" data-wish-toggle="${esc(p.id)}" aria-pressed="false"><span class="wish-btn__ic" aria-hidden="true">☆</span><span>Simpan</span></button>
                <button type="button" class="radar-act" data-calc-prodi="${esc(p.id)}">UKT →</button>
                <button type="button" class="radar-act radar-act--fac" data-open-fac="${esc(f.id)}">Detail ${esc(f.short)} ↗</button>
              </div>
            </article>`;
          }).join("")}
        </div>` : `<div class="radar-empty">Belum ada prodi di <strong>${esc(activeFacObj ? activeFacObj.short : "")}</strong> untuk kategori ini. Coba ganti kategori atau klik <strong>Tampilkan Semua Fakultas</strong>.</div>`}

        <div class="radar-more">
          <p class="small">${activeMode === "intl"
            ? `Acuan akreditasi internasional AQAS &amp; ASIIN berdasarkan publikasi UM; cek SK terbaru di <a href="${typeof AKR_SOURCE_URL !== "undefined" ? AKR_SOURCE_URL : "https://bpm.um.ac.id/akreditasi/"}" target="_blank" rel="noopener">bpm.um.ac.id/akreditasi ↗</a>.`
            : `Data Daya Tampung 2026 &amp; Keketatan 2025 bersumber dari seleksi.um.ac.id. Estimasi UTBK adalah acuan belajar non-resmi.`}</p>
          ${matches.length > 6 ? `<button type="button" class="btn btn--secondary" data-rmore>${showAll ? "Ringkas ke 6 prodi ↑" : `Lihat Semua (${matches.length} prodi) ↓`}</button>` : ""}
        </div>`;

      if (window.UMWishlist) window.UMWishlist.syncButtons(root);
    }

    root.addEventListener("click", (e) => {
      const mBtn = e.target.closest("[data-rmode]");
      if (mBtn) {
        activeMode = mBtn.dataset.rmode;
        showAll = false;
        draw();
        track("radar_mode", { mode: activeMode, fac: activeFac || "all" });
        return;
      }
      const fBtn = e.target.closest("[data-rfac]");
      if (fBtn) {
        const next = fBtn.dataset.rfac;
        activeFac = next === activeFac ? "" : next;
        showAll = false;
        draw();
        track("radar_fac", { fac: activeFac || "all" });
        return;
      }
      if (e.target.closest("[data-rmore]")) {
        showAll = !showAll;
        draw();
        return;
      }
      const openFac = e.target.closest("[data-open-fac]");
      if (openFac && window.openFacultyModal) {
        window.openFacultyModal(openFac.dataset.openFac);
      }
    });

    draw();

    if (reducedMotion() || !("IntersectionObserver" in window)) {
      root.classList.add("is-radar-live");
    } else {
      const io = new IntersectionObserver((es) => {
        if (es.some((x) => x.isIntersecting)) {
          root.classList.add("is-radar-live");
          io.disconnect();
        }
      }, { threshold: 0.14 });
      io.observe(root);
    }
  }

  /* ==========================================================
     #5. TIMELINE VISUAL "ROADMAP PEJUANG UM" (SNBP -> SNBT -> Mandiri -> PKKMB)
     ========================================================== */
  function setupRoadmap() {
    const root = $("#um-roadmap");
    if (!root || typeof ROADMAP_STEPS === "undefined" || !ROADMAP_STEPS.length) return;

    const KEY = "um_expo_roadmap_v1";
    let checked = {};
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
      if (raw && typeof raw === "object") checked = raw;
    } catch (e) { checked = {}; }

    const totalChecks = ROADMAP_STEPS.reduce((s, st) => s + (st.checks ? st.checks.length : 0), 0);
    let activeIdx = 0;

    const persist = () => {
      try { localStorage.setItem(KEY, JSON.stringify(checked)); } catch (e) {}
    };
    const countDone = () => Object.keys(checked).filter((k) => checked[k]).length;
    const isStepDone = (st) => (st.checks || []).length > 0 && st.checks.every((_, ci) => !!checked[`${st.id}_${ci}`]);

    function draw() {
      const cur = ROADMAP_STEPS[activeIdx] || ROADMAP_STEPS[0];
      const done = countDone();
      const readyPct = Math.round((done / Math.max(1, totalChecks)) * 100);
      const railPct = ROADMAP_STEPS.length > 1 ? Math.round((activeIdx / (ROADMAP_STEPS.length - 1)) * 100) : 0;

      root.innerHTML = `
        <div class="rm-head">
          <div>
            <h3>Roadmap Pejuang UM</h3>
            <p>Ikuti alur persiapan dari kelas 12 sampai resmi ikut PKKMB di Graha Cakrawala. Centang checklist tiap tahap biar persiapanmu makin mantap.</p>
          </div>
          <div class="rm-ready" aria-label="Progres checklist kesiapan masuk UM">
            <div class="rm-ready__top"><span>Kesiapanmu</span><strong>${done} / ${totalChecks} (${readyPct}%)</strong></div>
            <div class="rm-ready__bar"><span style="width:${readyPct}%"></span></div>
          </div>
        </div>

        <div class="rm-rail-wrap" style="--rm-prog:${railPct}%">
          <div class="rm-track" aria-hidden="true"><span></span></div>
          <div class="rm-rail" role="tablist" aria-label="Tahap perjalanan masuk UM">
            ${ROADMAP_STEPS.map((st, idx) => {
              const on = idx === activeIdx;
              const fin = isStepDone(st);
              return `<button type="button" class="rm-node${on ? " is-active" : ""}${fin ? " is-done" : ""}" role="tab" aria-selected="${on}" data-ridx="${idx}">
                <span class="rm-node__dot">${fin ? "✓" : esc(st.num)}</span>
                <span class="rm-node__phase">${esc(st.phase)}</span>
                <span class="rm-node__lbl">${esc(st.short)}</span>
              </button>`;
            }).join("")}
          </div>
        </div>

        <div class="rm-stage" role="tabpanel" aria-live="polite">
          <div>
            <div class="rm-stage__badges">
              <span class="rm-stage__phase">Tahap ${esc(cur.num)} · ${esc(cur.phase)}</span>
              <span class="rm-stage__tag">${esc(cur.badge)}</span>
            </div>
            <h4>${esc(cur.title)}</h4>
            <p>${esc(cur.summary)}</p>
            <div class="rm-hl">${cur.highlights.map((h) => `<span>${esc(h)}</span>`).join("")}</div>
            <div class="rm-acts">
              ${cur.cta ? `<button type="button" class="btn btn--accent" data-rm-cta="${esc(cur.cta.action)}" data-rm-target="${esc(cur.cta.target)}">${esc(cur.cta.label)}</button>` : ""}
              <div class="rm-step-nav">
                <button type="button" data-rm-step="-1" ${activeIdx === 0 ? "disabled" : ""} aria-label="Tahap sebelumnya">‹ Sebelumnya</button>
                <button type="button" data-rm-step="1" ${activeIdx === ROADMAP_STEPS.length - 1 ? "disabled" : ""} aria-label="Tahap berikutnya">Berikutnya ›</button>
              </div>
            </div>
          </div>

          <div class="rm-check-box">
            <div class="rm-check-box__h">
              Checklist Tahap ${esc(cur.num)}
              <span>Tersimpan otomatis</span>
            </div>
            <ul class="rm-checks">
              ${cur.checks.map((txt, ci) => {
                const key = `${cur.id}_${ci}`;
                const ok = !!checked[key];
                return `<li>
                  <label class="rm-check${ok ? " is-checked" : ""}">
                    <input type="checkbox" data-rm-chk="${esc(key)}" ${ok ? "checked" : ""}>
                    <span>${esc(txt)}</span>
                  </label>
                </li>`;
              }).join("")}
            </ul>
          </div>
        </div>`;
    }

    root.addEventListener("click", (e) => {
      const node = e.target.closest("[data-ridx]");
      if (node) {
        activeIdx = +node.dataset.ridx;
        draw();
        track("roadmap_step", { step: ROADMAP_STEPS[activeIdx].id });
        return;
      }
      const stepBtn = e.target.closest("[data-rm-step]");
      if (stepBtn) {
        const next = activeIdx + Number(stepBtn.dataset.rmStep);
        if (next >= 0 && next < ROADMAP_STEPS.length) {
          activeIdx = next;
          draw();
        }
        return;
      }
      const cta = e.target.closest("[data-rm-cta]");
      if (cta) {
        const act = cta.dataset.rmCta, tgt = cta.dataset.rmTarget;
        if (act === "path" && window.selectAdmissionPath) {
          window.selectAdmissionPath(tgt);
        } else if (act === "scroll" && tgt) {
          const el = $(tgt);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        track("roadmap_cta", { action: act, target: tgt });
      }
    });

    root.addEventListener("change", (e) => {
      const cb = e.target.closest("[data-rm-chk]");
      if (!cb) return;
      const key = cb.dataset.rmChk;
      checked[key] = cb.checked;
      persist();
      const cur = ROADMAP_STEPS[activeIdx];
      draw();
      if (cb.checked && cur && isStepDone(cur) && window.notifyCakra) {
        window.notifyCakra(`Mantap! Semua checklist Tahap ${cur.num} (${cur.short}) sudah beres!`);
      }
    });

    draw();
  }

  /* ==========================================================
     #6. VISUAL ALUR KARIER LULUSAN UM (Prodi -> Skill -> Profesi)
     ========================================================== */
  function setupCareerFlow() {
    const root = $("#career-flow");
    if (!root || typeof CAREER_PATHS === "undefined" || !CAREER_PATHS.length) return;

    const prodiMap = new Map();
    if (typeof FACULTIES !== "undefined") {
      FACULTIES.forEach((f) => f.prodi.forEach((p) => prodiMap.set(p.id, { f, p })));
    }

    let activeId = CAREER_PATHS[0].id;
    const arrowSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`;

    function draw() {
      const cur = CAREER_PATHS.find((c) => c.id === activeId) || CAREER_PATHS[0];
      const prodis = (cur.prodiIds || []).map((id) => prodiMap.get(id)).filter(Boolean);

      root.innerHTML = `
        <div class="cflow-head">
          <h3>Alur Karier Lulusan UM</h3>
          <p>Penasaran lulusan UM bisa kerja di mana saja? Pilih rumpun minat di bawah untuk melihat koneksi nyata dari prodi UM, bekal skill di kampus, hingga profesi lulusannya.</p>
        </div>

        <div class="cflow-tabs" role="tablist" aria-label="Pilih rumpun karier lulusan UM">
          ${CAREER_PATHS.map((c) => `
            <button type="button" class="cflow-tab" role="tab" aria-selected="${c.id === cur.id}" data-cfid="${esc(c.id)}" style="--cc:${c.color}">
              <i aria-hidden="true"></i><span>${esc(c.label)}</span>
            </button>`).join("")}
        </div>

        <div class="cflow-pipe" role="tabpanel" aria-live="polite" style="--cc:${cur.color}">
          <div class="cflow-col">
            <div class="cflow-col__head">
              <span class="cflow-col__num">01</span>
              <div>
                <strong>Rumpun Prodi di UM</strong>
                <small>${esc(cur.tagline)}</small>
              </div>
            </div>
            <div class="cflow-prodis">
              ${prodis.map(({ f, p }) => {
                const pc = f.color.toUpperCase() === "#FFFFFF" ? "#0B3C8C" : f.color;
                return `<button type="button" class="cflow-prodi" data-cf-fac="${esc(f.id)}" style="--pc:${pc}">
                  <i aria-hidden="true"></i>
                  <span>${esc(p.n)}</span>
                  <em>${esc(p.lvl)} · ${esc(f.short)}</em>
                </button>`;
              }).join("")}
            </div>
            <p class="cflow-hint">Klik nama prodi di atas untuk langsung membuka detail daya tampung, akreditasi, &amp; UKT fakultasnya.</p>
          </div>

          <div class="cflow-arrow" aria-hidden="true">${arrowSvg}</div>

          <div class="cflow-col">
            <div class="cflow-col__head">
              <span class="cflow-col__num">02</span>
              <div>
                <strong>Bekal Skill &amp; Ekosistem UM</strong>
                <small>Yang kamu bangun selama kuliah</small>
              </div>
            </div>
            <div class="cflow-skills">
              ${cur.skills.map((s) => `
                <div class="cflow-skill">
                  <strong>${esc(s.t)}</strong>
                  <p>${esc(s.d)}</p>
                </div>`).join("")}
            </div>
          </div>

          <div class="cflow-arrow" aria-hidden="true">${arrowSvg}</div>

          <div class="cflow-col cflow-col--roles">
            <div class="cflow-col__head">
              <span class="cflow-col__num">03</span>
              <div>
                <strong>Profesi &amp; Jalur Kerja Nyata</strong>
                <small>Bidang karier lulusan UM</small>
              </div>
            </div>
            <div class="cflow-roles">
              ${cur.roles.map((r) => `
                <div class="cflow-role">
                  <span>${esc(r.sector)}</span>
                  <strong>${esc(r.role)}</strong>
                  <p>${esc(r.desc)}</p>
                </div>`).join("")}
            </div>
          </div>
        </div>`;
    }

    root.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-cfid]");
      if (tab) {
        activeId = tab.dataset.cfid;
        draw();
        track("career_cluster", { cluster: activeId });
        return;
      }
      const facBtn = e.target.closest("[data-cf-fac]");
      if (facBtn && window.openFacultyModal) {
        window.openFacultyModal(facBtn.dataset.cfFac);
      }
    });

    draw();
  }

  setupVisualCampusMap();
  setupProdiRadar();
  setupRoadmap();
  setupCareerFlow();
};
