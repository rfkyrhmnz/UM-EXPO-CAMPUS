/* ==========================================================================
   apple-insights.js — 3 Fitur Analitik & Karier Bergaya Apple (100% Statis Rp0)
   #7  Radar Profil Akademik 6-Sumbu (Gaya Apple Health)
   #8  Grafik "Jalur Paling Hemat" 8 Semester (Gaya Apple Screen Time)
   #12 Pohon Karier Lulusan Interaktif 80 Prodi + Rekomendasi UKM UM
   ========================================================================== */
(function () {
  "use strict";

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[m]);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const rp = (n) => "Rp" + Math.round(n).toLocaleString("id-ID");
  const rpJt = (n) => {
    const abs = Math.abs(n);
    if (abs >= 1e6) return "Rp" + (n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: abs >= 1e8 ? 1 : 2 }) + " jt";
    if (abs >= 1e3) return "Rp" + Math.round(n / 1e3).toLocaleString("id-ID") + " rb";
    return "Rp0";
  };

  function playGlassTap() {
    if (window.UMSfx && window.UMSfx.glassSnap) window.UMSfx.glassSnap();
    else if (window.UMSfx && window.UMSfx.pop) window.UMSfx.pop();
  }

  function buildCatalog() {
    const all = [];
    const byId = new Map();
    const profMap = new Map();
    if (typeof PRODI_PROFILES !== "undefined") {
      PRODI_PROFILES.forEach((pr) => {
        profMap.set(`${pr.lvl} ${pr.n}`.toLowerCase(), pr);
      });
    }
    if (typeof FACULTIES !== "undefined") {
      FACULTIES.forEach((f) => {
        f.prodi.forEach((p) => {
          const prof = profMap.get(`${p.lvl} ${p.n}`.toLowerCase()) || null;
          const entry = { f, p, prof };
          all.push(entry);
          byId.set(p.id, entry);
        });
      });
    }
    return { all, byId };
  }

  /* ==========================================================================
     #7. RADAR PROFIL AKADEMIK 6-SUMBU (GAYA APPLE HEALTH)
     ========================================================================== */
  const RADAR_AXES = [
    { key: "analitis",     label: "Analitis",     short: "Analitis",     desc: "Ketajaman logika, pemecahan masalah, angka, algoritma, dan struktur data." },
    { key: "kreatif",      label: "Kreatif",      short: "Kreatif",      desc: "Daya cipta visual, seni, desain, bahasa ekspresif, dan gagasan orisinal." },
    { key: "sains",        label: "Sains",        short: "Sains",        desc: "Rasa ingin tahu eksperimen, alam, biologi/kimia/fisika, serta riset ilmiah." },
    { key: "komunikasi",   label: "Komunikasi",   short: "Komunikasi",   desc: "Empati sosial, mengajar, konseling, kolaborasi, dan komunikasi publik." },
    { key: "kepemimpinan", label: "Kepemimpinan", short: "Kepemimpinan", desc: "Strategi bisnis, organisasi, negosiasi, hukum, dan pengambilan keputusan." },
    { key: "praktikal",    label: "Praktikal",    short: "Praktikal",    desc: "Praktik langsung di lab, studio, bengkel, lapangan, atau proyek siap pakai." },
  ];

  const RADAR_PRESETS = {
    ipa:      { analitis: 88, kreatif: 58, sains: 91, komunikasi: 66, kepemimpinan: 64, praktikal: 82 },
    ips:      { analitis: 76, kreatif: 66, sains: 52, komunikasi: 88, kepemimpinan: 90, praktikal: 62 },
    kreatif:  { analitis: 62, kreatif: 94, sains: 48, komunikasi: 84, kepemimpinan: 72, praktikal: 78 },
    kesehatan:{ analitis: 84, kreatif: 54, sains: 92, komunikasi: 88, kepemimpinan: 68, praktikal: 80 },
    seimbang: { analitis: 78, kreatif: 74, sains: 74, komunikasi: 80, kepemimpinan: 76, praktikal: 76 },
  };

  function computeProdiAxes(entry) {
    const { p, prof } = entry;
    const v = (prof && prof.v) || [2, 3, 2, 3, 2, 2]; /* [R, I, A, S, E, C] 0..5 */
    const dom = (prof && prof.dom) || {};
    const trk = (prof && prof.trk) || p.trk || "pure";
    const [R, I, A, S, E, C] = v;

    let analitis     = 34 + I * 8.6 + C * 4.4 + (dom.it ? 11 : 0) + (dom.sains ? 6 : 0);
    let kreatif      = 30 + A * 11.4 + (dom.arch_des ? 11 : 0) + (dom.cul_fash ? 9 : 0) + (dom.lang ? 6 : 0);
    let sains        = 28 + I * 8.2 + R * 3.0 + (dom.sains ? 17 : 0) + (dom.health ? 16 : 0) + (dom.eng ? 8 : 0);
    let komunikasi   = 32 + S * 9.8 + A * 2.2 + (trk === "edu" ? 10 : 0) + (dom.comm_tour ? 12 : 0) + (dom.lang ? 9 : 0) + (dom.psych ? 8 : 0);
    let kepemimpinan = 32 + E * 9.8 + C * 3.4 + (dom.biz ? 12 : 0) + (dom.law_soc ? 9 : 0) + (dom.comm_tour ? 7 : 0);
    let praktikal    = 32 + R * 10.6 + (trk === "voc" ? 13 : 0) + (dom.eng ? 8 : 0) + (dom.sport ? 10 : 0) + (dom.cul_fash ? 8 : 0) + (dom.health ? 6 : 0);

    return {
      analitis:     Math.round(clamp(analitis, 30, 96)),
      kreatif:      Math.round(clamp(kreatif, 30, 96)),
      sains:        Math.round(clamp(sains, 30, 96)),
      komunikasi:   Math.round(clamp(komunikasi, 30, 96)),
      kepemimpinan: Math.round(clamp(kepemimpinan, 30, 96)),
      praktikal:    Math.round(clamp(praktikal, 30, 96)),
    };
  }

  function readUserSources() {
    let snbpAxes = null, utbkAxes = null, quizAxes = null;

    /* 1. Baca skor Rapor SNBP & 7 Subtes UTBK dari localStorage um_expo_scores_v2 */
    try {
      const raw = JSON.parse(localStorage.getItem("um_expo_scores_v2") || "null");
      if (raw && typeof raw === "object") {
        const s = raw.snbpScores || {};
        const sKeys = Object.keys(s).filter((k) => Number.isFinite(Number(s[k])) && Number(s[k]) >= 50);
        if (sKeys.length >= 3) {
          const allAvg = sKeys.reduce((acc, k) => acc + Number(s[k]), 0) / sKeys.length;
          const normS = (v) => clamp(36 + ((v - 68) / 30) * 60, 34, 98);
          const pickAvg = (keys) => {
            const vals = keys.map((k) => Number(s[k])).filter((n) => Number.isFinite(n) && n >= 50);
            if (!vals.length) return normS(allAvg - 2.5);
            return normS(vals.reduce((a, b) => a + b, 0) / vals.length);
          };
          snbpAxes = {
            analitis:     pickAvg(["mat", "mat_lanj", "inf", "eko"]),
            kreatif:      pickAvg(["seni", "bind", "bing", "b_asing", "prakarya"]),
            sains:        pickAvg(["fis", "kim", "bio", "geo"]),
            komunikasi:   pickAvg(["bind", "bing", "sos", "ppkn", "b_asing"]),
            kepemimpinan: pickAvg(["eko", "sos", "ppkn", "sej"]),
            praktikal:    pickAvg(["prakarya", "pjok", "inf", "fis", "seni"]),
          };
        }

        const u = raw.utbkScores || {};
        const uKeys = Object.keys(u).filter((k) => Number.isFinite(Number(u[k])) && Number(u[k]) >= 200);
        if (uKeys.length >= 3) {
          const allAvg = uKeys.reduce((acc, k) => acc + Number(u[k]), 0) / uKeys.length;
          const normU = (v) => clamp(34 + ((v - 430) / 330) * 62, 34, 98);
          const pickU = (keys) => {
            const vals = keys.map((k) => Number(u[k])).filter((n) => Number.isFinite(n) && n >= 200);
            if (!vals.length) return normU(allAvg - 12);
            return normU(vals.reduce((a, b) => a + b, 0) / vals.length);
          };
          utbkAxes = {
            analitis:     pickU(["pm", "pk", "pu"]),
            kreatif:      pickU(["pbm", "lbi", "lbe"]),
            sains:        pickU(["pm", "pu", "pk"]),
            komunikasi:   pickU(["lbi", "lbe", "pbm", "ppu"]),
            kepemimpinan: pickU(["pu", "ppu", "pk"]),
            praktikal:    pickU(["pk", "pu", "pm"]),
          };
        }
      }
    } catch (_) {}

    /* 2. Baca hasil Quiz RIASEC (live atau localStorage um_expo_quiz_v1) */
    let qVec = null;
    if (window.__quizResult && Array.isArray(window.__quizResult.uRiasec)) {
      qVec = window.__quizResult.uRiasec;
    } else {
      try {
        const savedQ = JSON.parse(localStorage.getItem("um_expo_quiz_v1") || "null");
        if (savedQ && Array.isArray(savedQ.uRiasec) && savedQ.uRiasec.length === 6) qVec = savedQ.uRiasec;
      } catch (_) {}
    }
    if (qVec) {
      const [R, I, A, S, E, C] = qVec; /* 0..1 */
      const sc = (x) => clamp(34 + x * 62, 34, 96);
      quizAxes = {
        analitis:     sc(I * 0.65 + C * 0.35),
        kreatif:      sc(A * 0.82 + I * 0.18),
        sains:        sc(I * 0.72 + R * 0.28),
        komunikasi:   sc(S * 0.78 + A * 0.22),
        kepemimpinan: sc(E * 0.74 + C * 0.26),
        praktikal:    sc(R * 0.80 + C * 0.20),
      };
    }

    const active = [snbpAxes, utbkAxes, quizAxes].filter(Boolean);
    let blended = null;
    if (active.length) {
      blended = {};
      RADAR_AXES.forEach(({ key }) => {
        blended[key] = Math.round(active.reduce((sum, obj) => sum + obj[key], 0) / active.length);
      });
    }

    return {
      hasSnbp: !!snbpAxes,
      hasUtbk: !!utbkAxes,
      hasQuiz: !!quizAxes,
      hasAny: active.length > 0,
      blended,
    };
  }

  function calcRadarSimilarity(userVec, prodiVec) {
    let dot = 0, nu = 0, np = 0, diffSum = 0;
    RADAR_AXES.forEach(({ key }) => {
      const u = userVec[key];
      const p = prodiVec[key];
      dot += u * p;
      nu += u * u;
      np += p * p;
      diffSum += Math.abs(u - p);
    });
    const cos = nu && np ? dot / Math.sqrt(nu * np) : 0.8;
    const prox = Math.max(0, 1 - (diffSum / (RADAR_AXES.length * 60)));
    const raw = cos * 0.56 + prox * 0.44;
    return Math.round(clamp(48 + raw * 51, 52, 99));
  }

  function initAcademicRadar(catalog) {
    const host = document.getElementById("academic-radar");
    if (!host || !catalog.all.length) return;

    const prodiAxesMap = new Map();
    catalog.all.forEach((e) => prodiAxesMap.set(e.p.id, computeProdiAxes(e)));

    let manualMode = false;
    let manualVec = { ...RADAR_PRESETS.seimbang };
    let activeAxis = "analitis";
    let tunerOpen = false;

    const pickInitialProdi = () => {
      try {
        const wish = window.UMWishlist && window.UMWishlist.get ? window.UMWishlist.get() : [];
        if (wish.length && catalog.byId.has(wish[0])) return wish[0];
      } catch (_) {}
      if (window.__quizResult && window.__quizResult.ranked && window.__quizResult.ranked[0]) {
        const qId = window.__quizResult.ranked[0].id;
        if (qId && catalog.byId.has(qId)) return qId;
      }
      return catalog.byId.has("s1-teknik-informatika") ? "s1-teknik-informatika" : catalog.all[0].p.id;
    };

    let selectedId = pickInitialProdi();

    const getUserVec = (sources) => {
      if (!manualMode && sources.hasAny && sources.blended) return sources.blended;
      return manualVec;
    };

    const polarPoint = (idx, pct, cx, cy, rMax) => {
      const ang = -Math.PI / 2 + (idx * Math.PI * 2) / 6;
      const r = (clamp(pct, 10, 100) / 100) * rMax;
      return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
    };

    const polyPointsStr = (vec, cx, cy, rMax) =>
      RADAR_AXES.map((ax, i) => {
        const [x, y] = polarPoint(i, vec[ax.key], cx, cy, rMax);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(" ");

    const render = () => {
      const sources = readUserSources();
      const userVec = getUserVec(sources);
      const entry = catalog.byId.get(selectedId) || catalog.all[0];
      selectedId = entry.p.id;
      const prodiVec = prodiAxesMap.get(entry.p.id);
      const matchPct = calcRadarSimilarity(userVec, prodiVec);

      const top3 = catalog.all
        .map((e) => ({ e, pct: calcRadarSimilarity(userVec, prodiAxesMap.get(e.p.id)) }))
        .sort((a, b) => b.pct - a.pct)
        .slice(0, 3);

      const cx = 160, cy = 160, rMax = 112;
      const rings = [25, 50, 75, 100].map((lv) => {
        const pts = RADAR_AXES.map((_, i) => {
          const [x, y] = polarPoint(i, lv, cx, cy, rMax);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        }).join(" ");
        return `<polygon class="ah-web" points="${pts}"/>`;
      }).join("");

      const spokes = RADAR_AXES.map((_, i) => {
        const [x, y] = polarPoint(i, 100, cx, cy, rMax);
        return `<line class="ah-spoke" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`;
      }).join("");

      const labelsSvg = RADAR_AXES.map((ax, i) => {
        const [lx, ly] = polarPoint(i, 121, cx, cy, rMax);
        const anchor = Math.abs(lx - cx) < 10 ? "middle" : (lx > cx ? "start" : "end");
        const isAct = activeAxis === ax.key;
        const [nx, ny] = polarPoint(i, userVec[ax.key], cx, cy, rMax);
        return `
          <circle class="ah-node ${isAct ? "is-active" : ""}" cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="4.8" fill="#38BDF8" stroke="#06132E" stroke-width="1.8" data-ah-axis="${ax.key}" data-ah-node="${ax.key}" role="button" tabindex="0" aria-label="${ax.label}: ${userVec[ax.key]}"/>
          <g data-ah-axis="${ax.key}" style="cursor:pointer">
            <text class="ah-lbl ${isAct ? "is-active" : ""}" data-ah-lbl="${ax.key}" x="${lx.toFixed(1)}" y="${(ly - 2).toFixed(1)}" text-anchor="${anchor}">${esc(ax.short)}</text>
            <text class="ah-lbl-val" data-ah-lbl-val="${ax.key}" x="${lx.toFixed(1)}" y="${(ly + 11).toFixed(1)}" text-anchor="${anchor}">${userVec[ax.key]} / ${prodiVec[ax.key]}</text>
          </g>`;
      }).join("");

      const actInfo = RADAR_AXES.find((a) => a.key === activeAxis) || RADAR_AXES[0];
      const uVal = userVec[actInfo.key];
      const pVal = prodiVec[actInfo.key];
      const delta = uVal - pVal;
      const gapText = delta >= 4
        ? `Nilai ${actInfo.label.toLowerCase()}-mu (${uVal}) sudah melampaui karakter ${entry.p.lvl} ${entry.p.n} (${pVal}). Pertahankan jadi modal kuatmu!`
        : delta >= -6
          ? `Skor ${actInfo.label.toLowerCase()}-mu (${uVal}) sudah sangat dekat dengan karakter ${entry.p.lvl} ${entry.p.n} (${pVal}).`
          : `Karakter ${entry.p.lvl} ${entry.p.n} cukup tinggi di ${actInfo.label.toLowerCase()} (${pVal} vs ${uVal}). Bisa kamu asah pelan-pelan lewat latihan dan UKM di UM.`;

      const ringR = 39;
      const ringC = 2 * Math.PI * ringR;
      const ringOff = ringC * (1 - matchPct / 100);
      const facCol = entry.f.color === "#FFFFFF" ? "#7DD3FC" : entry.f.color;

      const matchVerdict = matchPct >= 88
        ? "Sangat selaras! Karakter akademikmu cocok banget buat melesat di prodi ini."
        : matchPct >= 76
          ? "Cukup selaras! Tinggal pertajam 1–2 sumbu kunci biar makin siap bersaing."
          : "Menantang tapi tetap bisa dikejar lewat persiapan terarah dan minat yang kuat.";

      const facOpts = FACULTIES.map((f) =>
        `<option value="${esc(f.id)}" ${f.id === entry.f.id ? "selected" : ""}>${esc(f.short)} · ${esc(f.name)}</option>`
      ).join("");
      const prodiOpts = entry.f.prodi.map((p) =>
        `<option value="${esc(p.id)}" ${p.id === entry.p.id ? "selected" : ""}>${esc(p.lvl)} ${esc(p.n)}</option>`
      ).join("");

      const modeLabel = (!manualMode && sources.hasAny)
        ? "Otomatis dari datamu"
        : "Mode Simulasi Manual";

      host.innerHTML = `
        <div class="ai-shell ai-shell--dark">
          <div class="ai-head">
            <div>
              <span class="ai-kicker"><i aria-hidden="true"></i>Radar Profil Akademik · 6 Sumbu</span>
              <h3 class="ai-title">Peta Kekuatanmu vs Karakter Prodi UM</h3>
              <p class="ai-sub">Otomatis memadukan rapor SNBP, 7 subtes UTBK, dan hasil Quiz minatmu menjadi grafik radar 6 sumbu yang langsung dibandingkan dengan karakter 80 prodi UM.</p>
            </div>
            <div class="ah-sources" role="group" aria-label="Sumber data profil radar">
              <button type="button" class="ah-src ${sources.hasSnbp ? "is-on" : ""}" data-ah-open="finder-snbp">${sources.hasSnbp ? "✓" : "+"} Rapor SNBP</button>
              <button type="button" class="ah-src ${sources.hasUtbk ? "is-on" : ""}" data-ah-open="finder-utbk">${sources.hasUtbk ? "✓" : "+"} 7 Subtes UTBK</button>
              <button type="button" class="ah-src ${sources.hasQuiz ? "is-on" : ""}" data-ah-open="quiz">${sources.hasQuiz ? "✓" : "+"} Quiz Minat</button>
              <button type="button" class="ah-src is-mode" data-ah-toggle-tuner aria-expanded="${tunerOpen}">${tunerOpen ? "Tutup Slider" : "Atur Manual"}</button>
            </div>
          </div>

          <div class="ah-grid">
            <div class="ah-stage">
              <div class="ah-legend">
                <span class="ah-leg-item"><i class="ah-leg-dot ah-leg-dot--user" aria-hidden="true"></i>Profilmu (${esc(modeLabel)})</span>
                <span class="ah-leg-item"><i class="ah-leg-dot ah-leg-dot--prodi" aria-hidden="true"></i>Karakter ${esc(entry.p.lvl)} ${esc(entry.p.n)}</span>
              </div>
              <div class="ah-svg-wrap">
                <svg class="ah-svg" viewBox="0 0 320 320" role="img" aria-label="Grafik radar 6 sumbu profil akademik dibandingkan dengan ${esc(entry.p.lvl)} ${esc(entry.p.n)}">
                  <defs>
                    <linearGradient id="ah-user-grad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.42"/>
                      <stop offset="100%" stop-color="#34D399" stop-opacity="0.28"/>
                    </linearGradient>
                  </defs>
                  ${rings}
                  ${spokes}
                  <polygon class="ah-poly-prodi" points="${polyPointsStr(prodiVec, cx, cy, rMax)}"/>
                  <polygon class="ah-poly-user" points="${polyPointsStr(userVec, cx, cy, rMax)}"/>
                  ${labelsSvg}
                </svg>
              </div>
              <div class="ah-axis-note" aria-live="polite">
                <strong>Sumbu ${esc(actInfo.label)} · Kamu ${uVal} vs Prodi ${pVal}</strong>
                <p>${esc(gapText)}</p>
              </div>
              <div class="ah-tuner" ${tunerOpen ? "" : "hidden"}>
                <div class="ah-tuner__presets">
                  <span class="ah-tuner__lbl">Preset cepat:</span>
                  <button type="button" class="ai-chip" data-ah-preset="ipa">IPA / Teknik</button>
                  <button type="button" class="ai-chip" data-ah-preset="ips">IPS / Bisnis</button>
                  <button type="button" class="ai-chip" data-ah-preset="kreatif">Kreatif / Bahasa</button>
                  <button type="button" class="ai-chip" data-ah-preset="kesehatan">Kesehatan</button>
                  ${sources.hasAny ? `<button type="button" class="ai-chip ${!manualMode ? "is-active" : ""}" data-ah-auto>Sinkron Otomatis</button>` : ""}
                </div>
                <div class="ah-sliders">
                  ${RADAR_AXES.map((ax) => `
                    <label class="ah-sl">
                      <span class="ah-sl__top"><span>${esc(ax.label)}</span><output data-ah-out="${ax.key}">${userVec[ax.key]}</output></span>
                      <input type="range" min="35" max="98" step="1" value="${userVec[ax.key]}" data-ah-range="${ax.key}">
                    </label>
                  `).join("")}
                </div>
              </div>
            </div>

            <div class="ah-panel">
              <div class="ai-pickers">
                <div class="ai-field">
                  <label for="ah-fac-sel">Bandingkan Fakultas</label>
                  <select class="ai-select" id="ah-fac-sel">${facOpts}</select>
                </div>
                <div class="ai-field">
                  <label for="ah-prodi-sel">Target Program Studi UM</label>
                  <select class="ai-select" id="ah-prodi-sel">${prodiOpts}</select>
                </div>
              </div>

              <div class="ah-score-card">
                <div class="ah-ring">
                  <svg viewBox="0 0 94 94" aria-hidden="true">
                    <defs>
                      <linearGradient id="ah-ring-grad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#38BDF8"/>
                        <stop offset="55%" stop-color="#34D399"/>
                        <stop offset="100%" stop-color="#FFD15C"/>
                      </linearGradient>
                    </defs>
                    <circle class="ah-ring__bg" cx="47" cy="47" r="${ringR}"/>
                    <circle class="ah-ring__fg" cx="47" cy="47" r="${ringR}" stroke-dasharray="${ringC.toFixed(1)}" stroke-dashoffset="${ringOff.toFixed(1)}"/>
                  </svg>
                  <div class="ah-ring__txt">
                    <strong>${matchPct}%</strong>
                    <small>Selaras</small>
                  </div>
                </div>
                <div class="ah-score-meta">
                  <span class="ah-score-meta__fac"><i style="background:${facCol}" aria-hidden="true"></i>${esc(entry.f.short)} · Akreditasi ${esc(entry.p.akr || "Unggul")}</span>
                  <h4>${esc(entry.p.lvl)} ${esc(entry.p.n)}</h4>
                  <p>${esc(matchVerdict)}</p>
                </div>
              </div>

              <div class="ah-bars">
                ${RADAR_AXES.map((ax) => {
                  const u = userVec[ax.key];
                  const p = prodiVec[ax.key];
                  return `
                    <div class="ah-bar-item ${activeAxis === ax.key ? "is-active" : ""}" data-ah-axis="${ax.key}" role="button" tabindex="0">
                      <div class="ah-bar-item__top">
                        <span>${esc(ax.label)}</span>
                        <small>Kamu <b>${u}</b> · Prodi <em>${p}</em></small>
                      </div>
                      <div class="ah-track" aria-hidden="true">
                        <span class="ah-track__user" style="width:${u}%"></span>
                        <span class="ah-track__mark" style="left:${p}%" title="Karakter prodi: ${p}"></span>
                      </div>
                    </div>`;
                }).join("")}
              </div>

              <div class="ah-top3">
                <span class="ah-top3__lbl">Top 3 Prodi UM Paling Mirip Profil Radarmu</span>
                <div class="ah-top3__grid">
                  ${top3.map(({ e, pct }) => `
                    <button type="button" class="ah-match-pill ${e.p.id === entry.p.id ? "is-selected" : ""}" data-ah-pick="${esc(e.p.id)}">
                      <span class="ah-match-pill__head">
                        <span class="ah-match-pill__fac">${esc(e.f.short)}</span>
                        <span class="ah-match-pill__pct">${pct}%</span>
                      </span>
                      <strong>${esc(e.p.lvl)} ${esc(e.p.n)}</strong>
                    </button>
                  `).join("")}
                </div>
              </div>

              <div class="ah-actions">
                <button type="button" class="btn btn--accent" data-ah-jump-career="${esc(entry.p.id)}">Lihat Pohon Karier Prodi Ini →</button>
                <button type="button" class="btn btn--glass" data-ah-jump-cost="${esc(entry.p.id)}">Simulasi Biaya 8 Semester</button>
              </div>
            </div>
          </div>
        </div>`;
    };

    host.addEventListener("change", (e) => {
      if (e.target.id === "ah-fac-sel") {
        const f = FACULTIES.find((x) => x.id === e.target.value);
        if (f && f.prodi[0]) {
          selectedId = f.prodi[0].id;
          playGlassTap();
          render();
        }
      } else if (e.target.id === "ah-prodi-sel") {
        selectedId = e.target.value;
        playGlassTap();
        render();
      }
    });

    const syncSliderLive = (changedKey) => {
      const sources = readUserSources();
      const userVec = getUserVec(sources);
      const entry = catalog.byId.get(selectedId) || catalog.all[0];
      const prodiVec = prodiAxesMap.get(entry.p.id);
      const matchPct = calcRadarSimilarity(userVec, prodiVec);
      const cx = 160, cy = 160, rMax = 112;

      const uPoly = host.querySelector(".ah-poly-user");
      if (uPoly) uPoly.setAttribute("points", polyPointsStr(userVec, cx, cy, rMax));

      RADAR_AXES.forEach((ax, i) => {
        const [nx, ny] = polarPoint(i, userVec[ax.key], cx, cy, rMax);
        const nd = host.querySelector(`[data-ah-node="${ax.key}"]`);
        if (nd) {
          nd.setAttribute("cx", nx.toFixed(1));
          nd.setAttribute("cy", ny.toFixed(1));
          nd.classList.toggle("is-active", activeAxis === ax.key);
        }
        const lb = host.querySelector(`[data-ah-lbl="${ax.key}"]`);
        if (lb) lb.classList.toggle("is-active", activeAxis === ax.key);
        const lv = host.querySelector(`[data-ah-lbl-val="${ax.key}"]`);
        if (lv) lv.textContent = `${userVec[ax.key]} / ${prodiVec[ax.key]}`;
        const out = host.querySelector(`[data-ah-out="${ax.key}"]`);
        if (out) out.textContent = String(userVec[ax.key]);
        const bar = host.querySelector(`.ah-bar-item[data-ah-axis="${ax.key}"]`);
        if (bar) {
          bar.classList.toggle("is-active", activeAxis === ax.key);
          const bVal = bar.querySelector("b");
          if (bVal) bVal.textContent = String(userVec[ax.key]);
          const fill = bar.querySelector(".ah-track__user");
          if (fill) fill.style.width = `${userVec[ax.key]}%`;
        }
      });

      const ringR = 39, ringC = 2 * Math.PI * ringR;
      const ringFg = host.querySelector(".ah-ring__fg");
      if (ringFg) ringFg.setAttribute("stroke-dashoffset", (ringC * (1 - matchPct / 100)).toFixed(1));
      const ringStrong = host.querySelector(".ah-ring__txt strong");
      if (ringStrong) ringStrong.textContent = `${matchPct}%`;

      const actInfo = RADAR_AXES.find((a) => a.key === (changedKey || activeAxis)) || RADAR_AXES[0];
      const uVal = userVec[actInfo.key], pVal = prodiVec[actInfo.key], delta = uVal - pVal;
      const note = host.querySelector(".ah-axis-note");
      if (note) {
        const st = note.querySelector("strong"), np = note.querySelector("p");
        if (st) st.textContent = `Sumbu ${actInfo.label} · Kamu ${uVal} vs Prodi ${pVal}`;
        if (np) {
          np.textContent = delta >= 4
            ? `Nilai ${actInfo.label.toLowerCase()}-mu (${uVal}) sudah melampaui karakter ${entry.p.lvl} ${entry.p.n} (${pVal}). Pertahankan jadi modal kuatmu!`
            : delta >= -6
              ? `Skor ${actInfo.label.toLowerCase()}-mu (${uVal}) sudah sangat dekat dengan karakter ${entry.p.lvl} ${entry.p.n} (${pVal}).`
              : `Karakter ${entry.p.lvl} ${entry.p.n} cukup tinggi di ${actInfo.label.toLowerCase()} (${pVal} vs ${uVal}). Bisa kamu asah pelan-pelan lewat latihan dan UKM di UM.`;
        }
      }

      const top3 = catalog.all
        .map((e) => ({ e, pct: calcRadarSimilarity(userVec, prodiAxesMap.get(e.p.id)) }))
        .sort((a, b) => b.pct - a.pct)
        .slice(0, 3);
      const topGrid = host.querySelector(".ah-top3__grid");
      if (topGrid) {
        topGrid.innerHTML = top3.map(({ e, pct }) => `
          <button type="button" class="ah-match-pill ${e.p.id === entry.p.id ? "is-selected" : ""}" data-ah-pick="${esc(e.p.id)}">
            <span class="ah-match-pill__head">
              <span class="ah-match-pill__fac">${esc(e.f.short)}</span>
              <span class="ah-match-pill__pct">${pct}%</span>
            </span>
            <strong>${esc(e.p.lvl)} ${esc(e.p.n)}</strong>
          </button>
        `).join("");
      }
    };

    host.addEventListener("input", (e) => {
      const r = e.target.closest("[data-ah-range]");
      if (!r) return;
      const key = r.dataset.ahRange;
      if (!manualMode) {
        const cur = getUserVec(readUserSources());
        manualVec = { ...cur };
        manualMode = true;
      }
      manualVec[key] = Number(r.value);
      activeAxis = key;
      syncSliderLive(key);
    });

    host.addEventListener("click", (e) => {
      const axisEl = e.target.closest("[data-ah-axis]");
      if (axisEl) {
        activeAxis = axisEl.dataset.ahAxis;
        playGlassTap();
        render();
        return;
      }
      const pick = e.target.closest("[data-ah-pick]");
      if (pick) {
        selectedId = pick.dataset.ahPick;
        playGlassTap();
        render();
        return;
      }
      const preset = e.target.closest("[data-ah-preset]");
      if (preset && RADAR_PRESETS[preset.dataset.ahPreset]) {
        manualVec = { ...RADAR_PRESETS[preset.dataset.ahPreset] };
        manualMode = true;
        playGlassTap();
        render();
        return;
      }
      if (e.target.closest("[data-ah-auto]")) {
        manualMode = false;
        playGlassTap();
        render();
        return;
      }
      if (e.target.closest("[data-ah-toggle-tuner]")) {
        tunerOpen = !tunerOpen;
        playGlassTap();
        render();
        return;
      }
      const openBtn = e.target.closest("[data-ah-open]");
      if (openBtn) {
        const kind = openBtn.dataset.ahOpen;
        playGlassTap();
        if (kind === "quiz") {
          const qBtn = document.querySelector("#quiz-box button");
          if (qBtn) qBtn.click();
        } else if (kind === "finder-utbk") {
          if (window.openScoreFinder) window.openScoreFinder("utbk");
          else { const fBtn = document.querySelector("[data-open-finder]"); if (fBtn) fBtn.click(); }
        } else if (kind === "finder-snbp") {
          if (window.openScoreFinder) window.openScoreFinder("snbp");
          else { const fBtn = document.querySelector("[data-open-finder]"); if (fBtn) fBtn.click(); }
        }
        return;
      }
      const jc = e.target.closest("[data-ah-jump-career]");
      if (jc && window.UMCareerTree) {
        playGlassTap();
        window.UMCareerTree.selectProdi(jc.dataset.ahJumpCareer, true);
        return;
      }
      const jcost = e.target.closest("[data-ah-jump-cost]");
      if (jcost && window.UMCostChart) {
        playGlassTap();
        window.UMCostChart.selectProdi(jcost.dataset.ahJumpCost, true);
      }
    });

    window.addEventListener("um:profile-updated", () => {
      manualMode = false;
      const qTop = window.__quizResult && window.__quizResult.ranked && window.__quizResult.ranked[0];
      if (qTop && qTop.id && catalog.byId.has(qTop.id)) selectedId = qTop.id;
      render();
    });

    window.UMRadar = {
      selectProdi(prodiId, shouldScroll) {
        if (!catalog.byId.has(prodiId)) return;
        selectedId = prodiId;
        render();
        if (shouldScroll) host.scrollIntoView({ behavior: "smooth", block: "start" });
      },
      refresh: render,
    };

    render();
  }

  /* ==========================================================================
     #8. GRAFIK "JALUR PALING HEMAT" 8 SEMESTER (GAYA APPLE SCREEN TIME)
     ========================================================================== */
  const LIVING_TIERS = {
    hemat:  { label: "Hemat",        monthly: 1300000, desc: "Kos standar ~Rp550 rb + makan ~Rp600 rb + buku/transport ~Rp150 rb" },
    nyaman: { label: "Nyaman",       monthly: 1900000, desc: "Kos nyaman ~Rp850 rb + makan ~Rp800 rb + kebutuhan kuliah ~Rp250 rb" },
    plus:   { label: "Mandiri Plus", monthly: 2700000, desc: "Kos AC/KM dalam ~Rp1,35 jt + makan ~Rp1 jt + ekstra ~Rp350 rb" },
  };
  const KIP_MONTHLY_AID = 800000; /* Acuan klaster bantuan biaya hidup KIP-K wilayah Kota Malang */
  const SCHOLARSHIP_BONUS = 12000000; /* Acuan 1 tahun beasiswa aktif (mis. Djarum Plus / GenBI Rp1 jt × 12 bln) */

  function initCostPlanner(catalog) {
    const host = document.getElementById("cost-planner");
    if (!host || !catalog.all.length) return;

    const getInitialCalcId = () => {
      const pSel = document.getElementById("calc-prodi");
      if (pSel && pSel.value && catalog.byId.has(pSel.value)) return pSel.value;
      return catalog.all[0].p.id;
    };

    let selectedId = getInitialCalcId();
    let golIdx = 3; /* Default Golongan 4 (tengah-realistis) */
    let ipiIdx = 0; /* 0 = IPI 1, 1 = IPI 2 */
    let includeLiving = true;
    let livingKey = "hemat";
    let activeCol = "snbp";

    const render = () => {
      const entry = catalog.byId.get(selectedId) || catalog.all[0];
      selectedId = entry.p.id;
      const { f, p } = entry;
      const uktSem = p.ukt[golIdx] || p.ukt[0] || 500000;
      const ukt8 = uktSem * 8;
      const ipiVal = p.ipi[ipiIdx] || p.ipi[0] || 0;
      const tier = LIVING_TIERS[livingKey] || LIVING_TIERS.hemat;
      const live48 = includeLiving ? tier.monthly * 48 : 0;
      const kipLiveOutOfPocket = includeLiving ? Math.max(0, (tier.monthly - KIP_MONTHLY_AID) * 48) : 0;
      const scholReduction = Math.min(ukt8 + live48, SCHOLARSHIP_BONUS);

      const scenarios = [
        {
          id: "kip",
          short: "KIP Kuliah",
          sub: "UKT Rp0 + Bantuan",
          title: "Jalur SNBP/SNBT/Mandiri + KIP Kuliah",
          tag: "Paling Hemat",
          ukt: 0,
          ipi: 0,
          live: kipLiveOutOfPocket,
          total: kipLiveOutOfPocket,
          sem1: includeLiving ? Math.max(0, (tier.monthly - KIP_MONTHLY_AID) * 6) : 0,
          perSem: includeLiving ? Math.max(0, (tier.monthly - KIP_MONTHLY_AID) * 6) : 0,
          tip: includeLiving
            ? "UKT 8 semester ditanggung penuh (Rp0) ditambah bantuan biaya hidup KIP-K (acuan ±Rp800 rb/bln untuk wilayah Malang). Sisa kebutuhan pribadi dihitung setelah dikurangi bantuan tersebut."
            : "Seluruh UKT 8 semester dan IPI ditanggung penuh Rp0 selama masa studi reguler sesuai ketentuan KIP Kuliah.",
        },
        {
          id: "snbp",
          short: "SNBP / SNBT",
          sub: "Bebas IPI",
          title: "Jalur Nasional (SNBP atau UTBK-SNBT)",
          tag: "Bebas Uang Pangkal",
          ukt: ukt8,
          ipi: 0,
          live: live48,
          total: ukt8 + live48,
          sem1: uktSem + (includeLiving ? tier.monthly * 6 : 0),
          perSem: uktSem + (includeLiving ? tier.monthly * 6 : 0),
          tip: `Lolos lewat SNBP atau SNBT membuatmu langsung hemat ${rp(ipiVal)} karena bebas IPI! Kamu cukup membayar UKT Gol. ${golIdx + 1} (${rp(uktSem)}/semester).`,
        },
        {
          id: "beasiswa",
          short: "+ Beasiswa",
          sub: "SNBP/SNBT + GenBI/Djarum",
          title: "SNBP/SNBT + Beasiswa Mahasiswa Aktif",
          tag: "Strategi Cerdas",
          ukt: Math.max(0, ukt8 - scholReduction),
          ipi: 0,
          live: live48,
          total: Math.max(0, ukt8 + live48 - scholReduction),
          sem1: uktSem + (includeLiving ? tier.monthly * 6 : 0),
          perSem: Math.max(0, uktSem - Math.round(scholReduction / 8)) + (includeLiving ? tier.monthly * 6 : 0),
          tip: `Dengan mempertahankan IPK ≥ 3,00 dan aktif organisasi, kamu bisa daftar Djarum Beasiswa Plus / GenBI (Rp1 jt/bln × 12 bln = hemat ${rp(SCHOLARSHIP_BONUS)}) atau BSI/BAZNAS.`,
        },
        {
          id: "mandiri",
          short: "Mandiri",
          sub: `UKT + IPI ${ipiIdx + 1}`,
          title: `Seleksi Mandiri UM (UKT + IPI ${ipiIdx + 1})`,
          tag: "IPI 1× di Awal",
          ukt: ukt8,
          ipi: ipiVal,
          live: live48,
          total: ukt8 + ipiVal + live48,
          sem1: uktSem + ipiVal + (includeLiving ? tier.monthly * 6 : 0),
          perSem: uktSem + (includeLiving ? tier.monthly * 6 : 0),
          tip: `Di jalur Mandiri UM, IPI ${ipiIdx + 1} (${rp(ipiVal)}) hanya dibayarkan satu kali saat registrasi awal. Semester 2 sampai 8 cukup membayar UKT seperti biasa.`,
        },
      ];

      const maxTotal = Math.max(1, ...scenarios.map((s) => s.total));
      const mandiriTotal = scenarios[3].total;
      const snbpTotal = scenarios[1].total;
      const savePct = mandiriTotal > 0 ? Math.round(((mandiriTotal - snbpTotal) / mandiriTotal) * 100) : 0;
      const active = scenarios.find((s) => s.id === activeCol) || scenarios[1];

      const maxChartPx = 172;
      const barsHtml = scenarios.map((sc) => {
        const barH = sc.total <= 0 ? 14 : Math.max(18, Math.round((sc.total / maxTotal) * maxChartPx));
        const uktH = sc.total > 0 ? Math.round((sc.ukt / sc.total) * barH) : 0;
        const ipiH = sc.total > 0 ? Math.round((sc.ipi / sc.total) * barH) : 0;
        const liveH = Math.max(0, barH - uktH - ipiH);
        const isFree = sc.total === 0;
        return `
          <button type="button" class="st-col ${sc.id === active.id ? "is-active" : ""}" data-st-col="${sc.id}" aria-pressed="${sc.id === active.id}">
            ${sc.id === "kip" ? `<span class="st-col__badge">Termurah</span>` : ""}
            <span class="st-col__val">${isFree ? "Rp0" : rpJt(sc.total)}</span>
            <span class="st-stack" style="height:${barH}px" aria-hidden="true">
              ${isFree
                ? `<span class="st-seg-bar st-seg-bar--free" style="height:100%"></span>`
                : `
                  ${uktH > 0 ? `<span class="st-seg-bar st-seg-bar--ukt" style="height:${uktH}px"></span>` : ""}
                  ${ipiH > 0 ? `<span class="st-seg-bar st-seg-bar--ipi" style="height:${ipiH}px"></span>` : ""}
                  ${liveH > 0 ? `<span class="st-seg-bar st-seg-bar--live" style="height:${liveH}px"></span>` : ""}
                `}
            </span>
          </button>`;
      }).join("");

      const xLabelsHtml = scenarios.map((sc) => `
        <button type="button" class="st-xlbl ${sc.id === active.id ? "is-active" : ""}" data-st-col="${sc.id}">
          <strong>${esc(sc.short)}</strong>
          <small>${esc(sc.sub)}</small>
        </button>
      `).join("");

      const isMed = p.id === "s1-kedokteran";

      host.innerHTML = `
        <div class="ai-shell ai-shell--light">
          <div class="ai-head">
            <div>
              <span class="ai-kicker"><i aria-hidden="true"></i>Simulasi Biaya 8 Semester (4 Tahun)</span>
              <h3 class="ai-title">Grafik "Jalur Paling Hemat" · ${esc(p.lvl)} ${esc(p.n)}</h3>
              <p class="ai-sub">Bandingkan langsung estimasi total biaya kuliah 4 tahun antara KIP Kuliah, SNBP/SNBT, strategi beasiswa aktif, dan Seleksi Mandiri. Otomatis sinkron dengan prodi yang kamu pilih di atas.</p>
            </div>
            <span class="badge badge--akr-top">${esc(f.short)} · UKT Gol. ${golIdx + 1}: ${rp(uktSem)}/smt</span>
          </div>

          <div class="st-top-banner">
            <div class="st-save-copy">
              <span>Selisih Jalur Nasional vs Seleksi Mandiri (${esc(p.lvl)} ${esc(p.n)})</span>
              <strong>Lolos lewat SNBP/SNBT hemat <em>${rp(ipiVal)}</em> dibanding Mandiri!</strong>
            </div>
            <div class="st-save-pill">
              Hemat ${savePct}% Total 4 Tahun
            </div>
          </div>

          <div class="st-controls">
            <div class="st-ctrl-box">
              <div class="st-ctrl-head">
                <span>Golongan UKT</span>
                <strong>${rp(uktSem)}/smt</strong>
              </div>
              <div class="st-seg" role="group" aria-label="Pilih golongan UKT 1 sampai 7">
                ${p.ukt.map((_, idx) => `<button type="button" class="st-seg-btn ${idx === golIdx ? "is-active" : ""}" data-st-gol="${idx}">Gol ${idx + 1}</button>`).join("")}
              </div>
            </div>

            <div class="st-ctrl-box">
              <div class="st-ctrl-head">
                <span>Pilihan IPI Mandiri</span>
                <strong>${rp(ipiVal)}</strong>
              </div>
              <div class="st-seg" role="group" aria-label="Pilih kategori IPI Mandiri">
                <button type="button" class="st-seg-btn ${ipiIdx === 0 ? "is-active" : ""}" data-st-ipi="0">IPI 1 (${rpJt(p.ipi[0])})</button>
                <button type="button" class="st-seg-btn ${ipiIdx === 1 ? "is-active" : ""}" data-st-ipi="1">IPI 2 (${rpJt(p.ipi[1])})</button>
              </div>
            </div>

            <div class="st-ctrl-box">
              <div class="st-ctrl-head">
                <label class="st-toggle-lbl">
                  <input type="checkbox" id="st-live-toggle" ${includeLiving ? "checked" : ""}>
                  <span>Kos &amp; Hidup Malang (48 Bln)</span>
                </label>
                <strong>${includeLiving ? rpJt(tier.monthly) + "/bln" : "Off"}</strong>
              </div>
              <div class="st-seg" role="group" aria-label="Pilih gaya hidup kos di Kota Malang">
                ${Object.entries(LIVING_TIERS).map(([k, v]) => `
                  <button type="button" class="st-seg-btn ${includeLiving && livingKey === k ? "is-active" : ""}" data-st-live="${k}" ${includeLiving ? "" : "disabled"}>${esc(v.label)}</button>
                `).join("")}
              </div>
            </div>
          </div>

          <div class="st-board">
            <div class="st-chart-card">
              <div class="st-legend">
                <span><i class="st-sw-ukt" aria-hidden="true"></i>UKT 8 Semester</span>
                <span><i class="st-sw-ipi" aria-hidden="true"></i>IPI Mandiri (1×)</span>
                ${includeLiving ? `<span><i class="st-sw-live" aria-hidden="true"></i>Estimasi Hidup 48 Bln</span>` : ""}
                <span><i class="st-sw-save" aria-hidden="true"></i>Gratis UKT (KIP-K)</span>
              </div>
              <div class="st-bars-area">
                <div class="st-gridlines" aria-hidden="true">
                  <span>${rpJt(maxTotal)}</span>
                  <span>${rpJt(maxTotal / 2)}</span>
                  <span>Rp0</span>
                </div>
                ${barsHtml}
              </div>
              <div class="st-xlabels">${xLabelsHtml}</div>
            </div>

            <div class="st-detail" aria-live="polite">
              <div class="st-detail__head">
                <div>
                  <span class="st-detail__tag">${esc(active.tag)}</span>
                  <h4>${esc(active.title)}</h4>
                </div>
                <div class="st-detail__total">
                  <small>Total 4 Tahun</small>
                  <strong>${active.total === 0 ? "Rp0" : rpJt(active.total)}</strong>
                </div>
              </div>
              <ul class="st-rows">
                <li><span>Total UKT (8 Semester)</span><strong>${rp(active.ukt)}</strong></li>
                <li class="${active.ipi === 0 ? "is-good" : "is-warn"}"><span>IPI / Uang Pangkal (1× Awal)</span><strong>${active.ipi === 0 ? "Rp0 (Gratis)" : rp(active.ipi)}</strong></li>
                ${includeLiving ? `<li><span>Estimasi Kos &amp; Hidup Malang (48 Bln)</span><strong>${rp(active.live)}</strong></li>` : ""}
                <li><span>Perkiraan Pengeluaran Semester 1</span><strong>${rp(active.sem1)}</strong></li>
                <li><span>Rata-rata per Bulan (48 Bln)</span><strong>${rp(Math.round(active.total / 48))}/bln</strong></li>
              </ul>
              <p class="st-tip"><strong>Insight:</strong> ${esc(active.tip)}</p>
            </div>
          </div>

          <p class="st-footnote">
            Tarif UKT &amp; IPI menggunakan tabel resmi UM untuk <strong>${esc(p.lvl)} ${esc(p.n)}</strong>.${includeLiving ? ` Estimasi hidup "${esc(tier.label)}": ${esc(tier.desc)}.` : ""} ${isMed ? "Khusus S1 Kedokteran, simulasi ini mencakup 8 semester tahap Sarjana (sebelum tahap Profesi Dokter/Koas)." : "Nominal biaya hidup & beasiswa bersifat simulasi perencanaan, selalu cek pengumuman resmi di seleksi.um.ac.id."}
          </p>
        </div>`;
    };

    host.addEventListener("click", (e) => {
      const golBtn = e.target.closest("[data-st-gol]");
      if (golBtn) {
        golIdx = Number(golBtn.dataset.stGol);
        playGlassTap();
        render();
        return;
      }
      const ipiBtn = e.target.closest("[data-st-ipi]");
      if (ipiBtn) {
        ipiIdx = Number(ipiBtn.dataset.stIpi);
        playGlassTap();
        render();
        return;
      }
      const lvBtn = e.target.closest("[data-st-live]");
      if (lvBtn && !lvBtn.disabled) {
        livingKey = lvBtn.dataset.stLive;
        playGlassTap();
        render();
        return;
      }
      const colBtn = e.target.closest("[data-st-col]");
      if (colBtn) {
        activeCol = colBtn.dataset.stCol;
        playGlassTap();
        render();
      }
    });

    host.addEventListener("change", (e) => {
      if (e.target.id === "st-live-toggle") {
        includeLiving = e.target.checked;
        playGlassTap();
        render();
      }
    });

    window.addEventListener("um:calc-prodi-change", (e) => {
      const p = e.detail && e.detail.p;
      if (p && catalog.byId.has(p.id) && p.id !== selectedId) {
        selectedId = p.id;
        render();
      }
    });

    window.UMCostChart = {
      selectProdi(prodiId, shouldScroll) {
        if (!catalog.byId.has(prodiId)) return;
        selectedId = prodiId;
        if (window.selectCalcProdi && !shouldScroll) {
          /* sinkron tanpa double-scroll */
        } else if (window.selectCalcProdi) {
          const entry = catalog.byId.get(prodiId);
          const fSel = document.getElementById("calc-fac");
          const pSel = document.getElementById("calc-prodi");
          if (fSel && pSel && entry) {
            fSel.value = entry.f.id;
            fSel.dispatchEvent(new Event("change"));
            pSel.value = entry.p.id;
            pSel.dispatchEvent(new Event("change"));
          }
        }
        render();
        if (shouldScroll) host.scrollIntoView({ behavior: "smooth", block: "start" });
      },
      refresh: render,
    };

    render();
  }

  /* ==========================================================================
     #12. POHON KARIER LULUSAN INTERAKTIF 80 PRODI + REKOMENDASI UKM UM
     ========================================================================== */
  const UKM_BY_DOMAIN = {
    it: [
      { name: "Cakra Riset", cat: "Penalaran", desc: "Mengasah riset teknologi, PKM/PIMNAS, dan lomba inovasi IT seperti GEMASTIK sejak semester awal.", skill: "Riset & Problem Solving" },
      { name: "KOPMA (Koperasi Mahasiswa)", cat: "Kewirausahaan", desc: "Melatih mindset produk digital, bisnis startup, dan manajemen proyek tim lintas fakultas.", skill: "Product & Business" },
      { name: "UKM IPRI", cat: "Public Speaking", desc: "Penting banget untuk latihan pitching ide aplikasi, presentasi klien, dan komunikasi teknis.", skill: "Pitching & Presentasi" },
    ],
    eng: [
      { name: "Cakra Riset", cat: "Penalaran", desc: "Pendampingan inovasi rekayasa, karya tulis ilmiah, dan kolaborasi menuju PIMNAS, KMHE, hingga KMLI.", skill: "Inovasi & Riset Rekayasa" },
      { name: "UKM BHUMI", cat: "Lingkungan", desc: "Cocok buat mengasah perspektif energi terbarukan, bangunan hijau, dan keberlanjutan industri.", skill: "Green Engineering" },
      { name: "KOPMA (Koperasi Mahasiswa)", cat: "Kewirausahaan", desc: "Belajar manajemen rantai pasok, operasional usaha, dan jiwa teknopreneur sejak kuliah.", skill: "Manajemen & Operasi" },
    ],
    arch_des: [
      { name: "SAMIN (Sanggar Minat)", cat: "Seni Rupa & Desain", desc: "Komunitas seni rupa, desain visual, dan pameran karya kreatif untuk memperkaya portofolio sejak semester 1.", skill: "Portofolio & Pameran" },
      { name: "HIMAFO (Fotografi UM)", cat: "Fotografi & Visual", desc: "Melatih komposisi visual, pencahayaan, arah seni (art direction), dan dokumentasi karya.", skill: "Visual & Art Direction" },
      { name: "Cakra Sinema", cat: "Sinematografi", desc: "Belajar storytelling visual, motion, penyutradaraan, dan produksi video kreatif bareng tim.", skill: "Storytelling & Produksi" },
    ],
    sains: [
      { name: "Cakra Riset", cat: "Penalaran", desc: "Jalur cepat membangun publikasi ilmiah, riset laboratorium, dan kontingen PIMNAS UM.", skill: "Riset Ilmiah & Publikasi" },
      { name: "UKM BHUMI", cat: "Lingkungan", desc: "Aksi nyata konservasi alam dan riset lingkungan untuk anak Biologi, Kimia, Fisika, & Geografi.", skill: "Konservasi & Lapangan" },
      { name: "UKM Penulis (UKMP)", cat: "Penulisan", desc: "Mengasah kemampuan menulis artikel ilmiah, esai sains populer, dan komunikasi sains.", skill: "Scientific Writing" },
    ],
    health: [
      { name: "KSR-PMI UM", cat: "Kemanusiaan & Medis", desc: "Latihan langsung pertolongan pertama, tim medis acara kampus, donor darah, dan tanggap bencana.", skill: "Klinis & Tanggap Darurat" },
      { name: "Cakra Riset", cat: "Penalaran", desc: "Membuka jalan riset biomedis, gizi, kesehatan masyarakat, hingga publikasi jurnal ilmiah.", skill: "Riset Kesehatan" },
      { name: "UKM GEMAPEDIA", cat: "Edukasi & Sosial", desc: "Terjun langsung melakukan edukasi gizi, sanitasi, dan penyuluhan kesehatan ke masyarakat.", skill: "Promosi Kesehatan" },
    ],
    psych: [
      { name: "UKM GEMPITA", cat: "Inklusi & Relawan", desc: "Pengalaman nyata mendampingi mahasiswa difabel dan membangun empati konseling inklusif.", skill: "Empati & Inklusi" },
      { name: "UKM GEMAPEDIA", cat: "Edukasi & Sosial", desc: "Praktik mengajar, pendampingan tumbuh kembang anak, dan pemberdayaan komunitas belajar.", skill: "Fasilitasi & Mengajar" },
      { name: "UKM IPRI", cat: "Public Speaking", desc: "Mengasah komunikasi terapeutik, presentasi kelas, dan kepercayaan diri di depan audiens.", skill: "Komunikasi & Retorika" },
    ],
    biz: [
      { name: "KOPMA (Koperasi Mahasiswa)", cat: "Kewirausahaan", desc: "Laboratorium bisnis nyata: kelola unit usaha mahasiswa, pembukuan, dan strategi pemasaran.", skill: "Bisnis & Keuangan" },
      { name: "UKM IPRI", cat: "Public Speaking", desc: "Melatih negosiasi bisnis, pitching investor, debat ekonomi, dan kepemimpinan panggung.", skill: "Negosiasi & Leadership" },
      { name: "Paguyuban Duta Kampus UM", cat: "Representasi", desc: "Membangun personal branding profesional, jejaring luas, dan kemampuan protokoler.", skill: "Branding & Networking" },
    ],
    law_soc: [
      { name: "UKM IPRI", cat: "Debat & Retorika", desc: "Wadah terbaik mengasah argumen hukum, debat konstitusi, dan retorika tajam di depan publik.", skill: "Debat & Argumentasi" },
      { name: "UKM Penulis (UKMP)", cat: "Penulisan", desc: "Melatih penulisan opini, analisis kebijakan publik, dan riset sosial-humaniora.", skill: "Analisis & Opini" },
      { name: "UKM GERMAN / GEMPITA", cat: "Advokasi Sosial", desc: "Pengalaman kampanye sosial, penyuluhan hukum/masyarakat, dan pengabdian lapangan.", skill: "Advokasi & Kebijakan" },
    ],
    comm_tour: [
      { name: "Paguyuban Duta Kampus UM", cat: "Protokoler & PR", desc: "Praktik langsung menjadi wajah kampus, MC acara besar, dan humas resmi universitas.", skill: "Public Relations & MC" },
      { name: "HIMAFO / Cakra Sinema", cat: "Media & Film", desc: "Mengasah produksi konten visual, fotografi wisata, video kampanye, dan sinematografi.", skill: "Produksi Konten Digital" },
      { name: "UKM IPRI", cat: "Public Speaking", desc: "Melatih penyiaran, komunikasi persuasif, hingga pitching event & pariwisata.", skill: "Broadcasting & Pitching" },
    ],
    lang: [
      { name: "UKM Penulis (UKMP)", cat: "Penulisan & Sastra", desc: "Menerbitkan karya sastra, esai, antologi buku, dan aktif di lomba kepenulisan nasional.", skill: "Kepenulisan & Editorial" },
      { name: "Teater Hampa Indonesia", cat: "Seni Peran", desc: "Mengasah penulisan naskah, olah vokal, apresiasi sastra, dan ekspresi panggung.", skill: "Dramaturgi & Ekspresi" },
      { name: "Paguyuban Duta Kampus UM", cat: "Komunikasi Global", desc: "Mempraktikkan kemampuan bahasa dan komunikasi lintas budaya saat menyambut tamu kampus.", skill: "Diplomasi & Komunikasi" },
    ],
    sport: [
      { name: "UABB / UABV / UASB", cat: "Olahraga Tim", desc: "Latihan rutin basket, voli, futsal/sepak bola, plus peluang jadi delegasi POMPROV & POMNAS.", skill: "Performa & Tim Atlet" },
      { name: "MPA Jonggring Salaka", cat: "Pecinta Alam", desc: "Mengasah ketahanan fisik, manajemen ekspedisi alam bebas, dan keselamatan outdoor.", skill: "Ketahanan & Outdoor" },
      { name: "KSR-PMI UM", cat: "Medis & Pertolongan", desc: "Bekal penting pertolongan pertama cedera olahraga dan manajemen tim medis pertandingan.", skill: "Penanganan Cedera" },
    ],
    cul_fash: [
      { name: "SAMIN (Sanggar Minat)", cat: "Desain & Kriya", desc: "Memperkaya rasa estetika, warna, plating, dan tren desain visual untuk karya mode & kuliner.", skill: "Estetika & Tren Desain" },
      { name: "KOPMA (Koperasi Mahasiswa)", cat: "Kewirausahaan", desc: "Belajar membangun brand kuliner/fesyen, hitung HPP, dan pemasaran produk mahasiswa.", skill: "Brand & Wirausaha" },
      { name: "HIMAFO (Fotografi UM)", cat: "Fotografi Visual", desc: "Menguasai food photography & fashion lookbook agar karyamu tampil berkelas di media sosial.", skill: "Food & Fashion Photo" },
    ],
  };

  function buildCareerTreeData(entry) {
    const { f, p, prof } = entry;
    const domObj = (prof && prof.dom) || {};
    const primaryDom = Object.keys(domObj).sort((a, b) => (domObj[b] || 0) - (domObj[a] || 0))[0] || "sains";
    const trk = (prof && prof.trk) || p.trk || "pure";
    const rawRoles = (p.career || "").split(",").map((s) => s.trim()).filter(Boolean);

    const eduRoles = rawRoles.filter((r) => /guru|pengajar|tutor|instruktur|konselor|pelatih|edukator|kurikulum/i.test(r));
    const nonEduRoles = rawRoles.filter((r) => !/guru|pengajar|tutor|instruktur|konselor|pelatih|edukator|kurikulum/i.test(r));

    const branch1Roles = (nonEduRoles.length >= 2 ? nonEduRoles : rawRoles).slice(0, 4);
    const branch2Roles = trk === "edu"
      ? (eduRoles.length ? eduRoles.concat(["PPG Prajabatan & ASN Guru", "Analis/Staf Dinas Pendidikan"]) : ["Guru Profesional (ASN/PPPK)", "Pengembang Kurikulum", "Staf Dinas Pendidikan"]).slice(0, 4)
      : (p.id === "s1-kedokteran" ? ["Dokter RSUD / Puskesmas (ASN)", "Kementerian Kesehatan RI", "Dokter Militer/Polri", "Dosen & Klinisi Akademik"]
        : p.id === "s1-hukum" ? ["Calon Hakim / Jaksa (CPNS)", "Analis Hukum Kementerian", "Legal BUMN & Pemda", "Diplomat / Staf Legislatif"]
        : ["ASN Kementerian & Pemda", "Pegawai BUMN & Lembaga Negara", "Asisten Peneliti Instansi", "Dosen (setelah S2)"]);

    const specialPostgrad = {
      "s1-kedokteran": "Profesi Dokter (Koas) & PPDS Spesialis",
      "s1-keperawatan": "Program Profesi Ners & Perawat Global (Jepang/Eropa)",
      "s1-kebidanan": "Program Profesi Bidan & Spesialis KIA",
      "s1-psikologi": "Profesi Psikolog Klinis/Industri & S2 Riset",
      "s1-hukum": "Magister Kenotariatan (M.Kn.) & Profesi Advokat (PKPA)",
      "s1-arsitektur": "Pendidikan Profesi Arsitek (PPAr) & Studio Global",
      "s1-sains-aktuaria": "Sertifikasi Profesi Aktuaris (ASAI / FSAI)",
      "s1-akuntansi": "Pendidikan Profesi Akuntansi (PPAk) & CPA",
    }[p.id];

    const branch3Roles = [
      specialPostgrad || "Studi Lanjut S2/S3 (LPDP / Beasiswa Luar Negeri)",
      "Peneliti Muda & Publikasi Jurnal Internasional",
      "Student Exchange & KKN Internasional (OIA UM)",
      "Kontingen PIMNAS & Riset Kolaborasi Dosen",
    ];

    const entrepreneurMap = {
      it: ["Founder Startup / SaaS Digital", "Pemilik Software House & Agensi Web/AI", "Konsultan IT & Freelance Global"],
      eng: ["Kontraktor & Konsultan Rekayasa", "Founder Produk Hardware / Energi Hijau", "Jasa Desain CAD/CAM & Manufaktur"],
      arch_des: ["Founder Studio Desain / Animasi", "Art Director & Ilustrator Freelance Global", "Pemilik Brand Kreatif & Merch"],
      sains: ["Founder Produk Edu-Sains / Kosmetik / Pangan", "Konsultan Lab & Lingkungan Mandiri", "Content Creator Sains & STEM"],
      health: ["Pengelola Klinik / Praktik Mandiri (sesuai izin)", "Konsultan Gizi & Wellness Digital", "Founder Produk Kesehatan & Kebugaran"],
      psych: ["Founder Lembaga Bimbel / Daycare / EdTech", "Konsultan SDM & Pelatihan Sekolah", "Kreator Konten Edukasi & Parenting"],
      biz: ["Entrepreneur & Pemilik Brand UMKM/Startup", "Konsultan Bisnis, Pajak & Digital Marketing", "Investor & Financial Planner Mandiri"],
      law_soc: ["Pendiri Kantor Konsultan / Lembaga Riset", "Jurnalis Independen & Media Digital", "Konsultan CSR & Pemberdayaan Komunitas"],
      comm_tour: ["Founder Creative Agency & Event Organizer", "Pengusaha Travel, Wisata & Hospitality", "Kreator Digital & Brand Strategist"],
      lang: ["Pemilik Lembaga Kursus Bahasa / BIPA", "Penerjemah Tersumpah & Penulis Buku", "Content Creator Budaya & Edukasi"],
      sport: ["Pendiri Akademi Olahraga & Klub Kebugaran", "Event Organizer Turnamen Olahraga", "Personal Trainer & Terapis Olahraga"],
      cul_fash: ["Pemilik Brand Kuliner, Kafe & Katering", "Founder Brand Fesyen & Butik Mandiri", "Food/Fashion Stylist & Kreator Konten"],
    };
    const branch4Roles = entrepreneurMap[primaryDom] || entrepreneurMap.biz;

    const branches = [
      {
        id: "industri",
        num: "01",
        icon: "💼",
        title: "Industri & Startup",
        short: branch1Roles[0] || "Profesional Industri",
        roles: branch1Roles,
        roadmap: [
          { sem: "Smt 1–2", txt: `Bangun fondasi kuat mata kuliah inti ${p.lvl} ${p.n} dan mulai dokumentasikan proyek kelas pertama sebagai portofolio.` },
          { sem: "Smt 3–4", txt: `Ikut kompetisi nasional (GEMASTIK, PKM, KMLI, atau lomba bidang ${f.short}) untuk bukti prestasi di CV.` },
          { sem: "Smt 5–6", txt: "Ambil konversi MBKM Magang Industri (hingga 20 SKS) di perusahaan/studio mitra UM agar langsung punya pengalaman kerja nyata." },
          { sem: "Smt 7–8", txt: "Susun tugas akhir / proyek terapan bersama industri dan mulai rekrutmen awal lewat Job Fair Sasana Krida UM." },
        ],
      },
      {
        id: "publik",
        num: "02",
        icon: "🏛️",
        title: trk === "edu" ? "Pendidik & ASN" : "ASN & Sektor Publik",
        short: branch2Roles[0],
        roles: branch2Roles,
        roadmap: [
          { sem: "Smt 1–2", txt: trk === "edu" ? "Latih micro-teaching, komunikasi kelas, dan karakter pendidik modern era digital." : "Pahami regulasi, etika profesi, dan studi kasus kebijakan publik sesuai bidang prodimu." },
          { sem: "Smt 3–4", txt: "Aktif di kegiatan pengabdian masyarakat, relawan edukasi, atau organisasi kemahasiswaan untuk mengasah kepemimpinan." },
          { sem: "Smt 5–6", txt: trk === "edu" ? "Ikuti program Asistensi Mengajar (20 SKS) di sekolah mitra UM hingga peluang SEA-Teacher luar negeri." : "Ikuti magang di instansi pemerintah, BUMN, atau lembaga layanan publik melalui jalur MBKM UM." },
          { sem: "Smt 7–8", txt: trk === "edu" ? "Lulus tepat waktu dan siapkan langkah lanjut PPG Prajabatan / seleksi Guru ASN-PPPK." : "Siapkan berkas sertifikasi kompetensi dan pemetaan formasi CPNS/BUMN sesuai bidang keahlianmu." },
        ],
      },
      {
        id: "global",
        num: "03",
        icon: "🌍",
        title: "Riset, S2 & Global",
        short: specialPostgrad ? specialPostgrad.split("&")[0].trim() : "S2 Global & Riset",
        roles: branch3Roles,
        roadmap: [
          { sem: "Smt 1–2", txt: "Jaga IPK stabil di atas 3,50 sejak semester pertama dan mulai tingkatkan skor bahasa Inggris (TOEFL/IELTS)." },
          { sem: "Smt 3–4", txt: "Gabung kelompok riset dosen atau Cakra Riset untuk tembus pendanaan PKM menuju PIMNAS." },
          { sem: "Smt 5–6", txt: "Daftar program Student Exchange, IISMA, atau KKN Internasional lewat OIA UM (oia.um.ac.id) ke kampus mitra luar negeri." },
          { sem: "Smt 7–8", txt: `Publikasikan artikel ilmiah bereputasi (opsi rekognisi tugas akhir UM) sebagai tiket emas beasiswa LPDP / ${specialPostgrad || "S2 luar negeri"}.` },
        ],
      },
      {
        id: "wirausaha",
        num: "04",
        icon: "🚀",
        title: "Wirausaha & Mandiri",
        short: branch4Roles[0],
        roles: branch4Roles,
        roadmap: [
          { sem: "Smt 1–2", txt: "Eksplorasi skill komersial di bidangmu dan bangun jejaring lintas jurusan (gabung anak bisnis, desain, dan teknologi)." },
          { sem: "Smt 3–4", txt: "Uji ide usaha lewat Program Pembinaan Mahasiswa Wirausaha (P2MW) & KOPMA UM dengan modal hibah kampus." },
          { sem: "Smt 5–6", txt: "Manfaatkan skema MBKM Wirausaha Merdeka (20 SKS) untuk mengembangkan brand, klien pertama, dan legalitas usaha." },
          { sem: "Smt 7–8", txt: "Jadikan bisnis/studio yang sudah berjalan sebagai portofolio karya nyata atau proyek tugas akhir." },
        ],
      },
    ];

    const ukmList = (UKM_BY_DOMAIN[primaryDom] || UKM_BY_DOMAIN.sains).slice(0, 3);
    return { branches, ukmList, primaryDom, trk };
  }

  function initCareerTree(catalog) {
    const host = document.getElementById("career-tree");
    if (!host || !catalog.all.length) return;

    const QUICK_PRODIS = [
      { id: "s1-teknik-informatika", label: "Teknik Informatika" },
      { id: "s1-kedokteran", label: "Kedokteran" },
      { id: "s1-manajemen", label: "Manajemen" },
      { id: "s1-desain-komunikasi-visual", label: "DKV" },
      { id: "s1-pendidikan-guru-sekolah-dasar", label: "PGSD" },
      { id: "d4-animasi", label: "D4 Animasi" },
    ].filter((q) => catalog.byId.has(q.id));

    let selectedId = QUICK_PRODIS[0] ? QUICK_PRODIS[0].id : catalog.all[0].p.id;
    let activeBranchId = "industri";

    const render = () => {
      const entry = catalog.byId.get(selectedId) || catalog.all[0];
      selectedId = entry.p.id;
      const { f, p } = entry;
      const data = buildCareerTreeData(entry);
      const activeBranch = data.branches.find((b) => b.id === activeBranchId) || data.branches[0];
      activeBranchId = activeBranch.id;

      const facCol = f.color === "#FFFFFF" ? "#7DD3FC" : f.color;
      const trkBadge = data.trk === "voc" ? "Vokasi D4 · Praktik" : (data.trk === "edu" ? "S1 Kependidikan" : "S1 Non-Kependidikan");
      const saved = !!(window.UMWishlist && window.UMWishlist.has && window.UMWishlist.has(p.id));

      const facOpts = FACULTIES.map((fac) =>
        `<option value="${esc(fac.id)}" ${fac.id === f.id ? "selected" : ""}>${esc(fac.short)} · ${esc(fac.name)}</option>`
      ).join("");
      const prodiOpts = f.prodi.map((pr) =>
        `<option value="${esc(pr.id)}" ${pr.id === p.id ? "selected" : ""}>${esc(pr.lvl)} ${esc(pr.n)}</option>`
      ).join("");

      /* 4 kurva Bezier dari pusat atas (x=500, y=0) ke 4 kolom bawah (x=125, 375, 625, 875, y=54) */
      const targetsX = [125, 375, 625, 875];
      const svgPaths = data.branches.map((b, idx) => {
        const tx = targetsX[idx];
        const isAct = b.id === activeBranch.id;
        return `<path class="ct-path ${isAct ? "is-active" : ""}" d="M 500 0 C 500 28, ${tx} 24, ${tx} 54"/>`;
      }).join("");

      host.innerHTML = `
        <div class="ai-shell ai-shell--dark">
          <div class="ai-head">
            <div>
              <span class="ai-kicker"><i aria-hidden="true"></i>Pohon Karier Lulusan · 80 Prodi UM</span>
              <h3 class="ai-title">Dari Prodi Pilihanmu Menuju 4 Jalur Masa Depan</h3>
              <p class="ai-sub">Pilih salah satu dari 80 prodi UM untuk melihat cabang karier lulusannya, peta langkah Semester 1 sampai 8, plus rekomendasi UKM UM yang paling pas untuk membangun skill sejak awal.</p>
            </div>
          </div>

          <div class="ct-controls">
            <div class="ai-pickers">
              <div class="ai-field">
                <label for="ct-fac-sel">Pilih Fakultas (10 Fakultas)</label>
                <select class="ai-select" id="ct-fac-sel">${facOpts}</select>
              </div>
              <div class="ai-field">
                <label for="ct-prodi-sel">Pilih Program Studi (80 Prodi)</label>
                <select class="ai-select" id="ct-prodi-sel">${prodiOpts}</select>
              </div>
            </div>
            <div class="ai-chips" role="group" aria-label="Pilih cepat prodi populer">
              ${QUICK_PRODIS.map((q) => `
                <button type="button" class="ai-chip ${q.id === p.id ? "is-active" : ""}" data-ct-quick="${esc(q.id)}">${esc(q.label)}</button>
              `).join("")}
            </div>
          </div>

          <div class="ct-tree-stage">
            <div class="ct-root" style="--ct-fc:${facCol}">
              <div class="ct-root__info">
                <div class="ct-root__meta">
                  <span class="ct-fac-tag"><i aria-hidden="true"></i>${esc(f.short)}</span>
                  <span class="ct-akr-tag">Akreditasi ${esc(p.akr || "Unggul")}</span>
                  <span class="ct-trk-tag">${esc(trkBadge)}</span>
                </div>
                <h4>${esc(p.lvl)} ${esc(p.n)}</h4>
                <small>Daya Tampung 2026: ${p.cap ? p.cap.dt : "-"} kursi · Ketuk salah satu dari 4 cabang karier di bawah</small>
              </div>
              <button type="button" class="wish-btn ${saved ? "is-saved" : ""}" data-wish-toggle="${esc(p.id)}" aria-pressed="${saved}">
                <span class="wish-btn__ic" aria-hidden="true">${saved ? "★" : "☆"}</span>
                <span>${saved ? "Tersimpan" : "Simpan"}</span>
              </button>
            </div>

            <svg class="ct-svg-conn" viewBox="0 0 1000 54" preserveAspectRatio="none" aria-hidden="true">
              ${svgPaths}
            </svg>

            <div class="ct-branches" role="tablist" aria-label="4 cabang karier lulusan">
              ${data.branches.map((b) => `
                <button type="button" class="ct-branch ${b.id === activeBranch.id ? "is-active" : ""}" role="tab" aria-selected="${b.id === activeBranch.id}" data-ct-branch="${b.id}">
                  <div class="ct-branch__top">
                    <span class="ct-branch__ic" aria-hidden="true">${b.icon}</span>
                    <span class="ct-branch__num">JALUR ${b.num}</span>
                  </div>
                  <strong>${esc(b.title)}</strong>
                  <span>${esc(b.short)}</span>
                </button>
              `).join("")}
            </div>
          </div>

          <div class="ct-detail-grid">
            <div class="ct-detail-box" aria-live="polite">
              <div>
                <span class="ct-box-kicker">Cabang ${activeBranch.num} · ${esc(activeBranch.title)}</span>
                <h5>Peluang Profesi &amp; Peta Langkah di UM</h5>
              </div>
              <div class="ct-roles">
                ${activeBranch.roles.map((r) => `<span class="ct-role-pill">${esc(r)}</span>`).join("")}
              </div>
              <ol class="ct-roadmap">
                ${activeBranch.roadmap.map((st) => `
                  <li>
                    <span class="ct-roadmap__sem">${esc(st.sem)}</span>
                    <span class="ct-roadmap__txt">${esc(st.txt)}</span>
                  </li>
                `).join("")}
              </ol>
            </div>

            <div class="ct-ukm-box">
              <div>
                <span class="ct-box-kicker">Booster Skill Sejak Semester 1</span>
                <h5>Rekomendasi UKM UM untuk ${esc(p.lvl)} ${esc(p.n)}</h5>
              </div>
              <div class="ct-ukm-list">
                ${data.ukmList.map((u) => `
                  <article class="ct-ukm-card">
                    <div class="ct-ukm-card__top">
                      <strong>${esc(u.name)}</strong>
                      <span class="ct-ukm-card__cat">${esc(u.cat)}</span>
                    </div>
                    <p>${esc(u.desc)}</p>
                    <small>✦ Skill utama: ${esc(u.skill)}</small>
                  </article>
                `).join("")}
              </div>
              <div class="ct-foot-acts">
                <button type="button" class="btn btn--accent" data-ct-jump-radar="${esc(p.id)}">Cek Radar Kecocokan →</button>
                <button type="button" class="btn btn--glass" data-ct-jump-cost="${esc(p.id)}">Hitung Biaya 8 Smt</button>
                <a class="btn btn--glass" href="#ukm-chips">Lihat Semua UKM ↓</a>
              </div>
            </div>
          </div>
        </div>`;
    };

    host.addEventListener("change", (e) => {
      if (e.target.id === "ct-fac-sel") {
        const fac = FACULTIES.find((x) => x.id === e.target.value);
        if (fac && fac.prodi[0]) {
          selectedId = fac.prodi[0].id;
          playGlassTap();
          render();
        }
      } else if (e.target.id === "ct-prodi-sel") {
        selectedId = e.target.value;
        playGlassTap();
        render();
      }
    });

    host.addEventListener("click", (e) => {
      const qBtn = e.target.closest("[data-ct-quick]");
      if (qBtn) {
        selectedId = qBtn.dataset.ctQuick;
        playGlassTap();
        render();
        return;
      }
      const bBtn = e.target.closest("[data-ct-branch]");
      if (bBtn) {
        activeBranchId = bBtn.dataset.ctBranch;
        playGlassTap();
        render();
        return;
      }
      const jr = e.target.closest("[data-ct-jump-radar]");
      if (jr && window.UMRadar) {
        playGlassTap();
        window.UMRadar.selectProdi(jr.dataset.ctJumpRadar, true);
        return;
      }
      const jc = e.target.closest("[data-ct-jump-cost]");
      if (jc && window.UMCostChart) {
        playGlassTap();
        window.UMCostChart.selectProdi(jc.dataset.ctJumpCost, true);
      }
    });

    /* Tangkap tombol "Pohon Karier ↗" dari dalam pop-up 10 Fakultas */
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-career-prodi]");
      if (!btn) return;
      const pid = btn.dataset.careerProdi;
      const facDlg = document.getElementById("fac-dialog");
      if (facDlg && facDlg.open) facDlg.close();
      playGlassTap();
      window.UMCareerTree.selectProdi(pid, true);
    });

    window.UMCareerTree = {
      selectProdi(prodiId, shouldScroll) {
        if (!catalog.byId.has(prodiId)) return;
        selectedId = prodiId;
        render();
        if (shouldScroll) host.scrollIntoView({ behavior: "smooth", block: "start" });
      },
      refresh: render,
    };

    render();
  }

  /* ==========================================================================
     BOOT SEQUENCE
     ========================================================================== */
  function boot() {
    const catalog = buildCatalog();
    if (!catalog.all.length) return;
    initAcademicRadar(catalog);
    initCostPlanner(catalog);
    initCareerTree(catalog);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 60));
  } else {
    setTimeout(boot, 60);
  }
})();
