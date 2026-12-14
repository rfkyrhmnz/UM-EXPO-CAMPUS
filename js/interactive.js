/* interactive.js — Bandingkan 2 Prodi UM, Marquee Sorotan Resmi, Scroll Progress, Confetti Quiz & Spotlight */
window.initInteractive = function () {
  "use strict";
  const { $, esc } = UI;
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rpShort = (n) => n >= 1e6
    ? "Rp" + (n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 2 }) + " jt"
    : "Rp" + Math.round(n / 1000).toLocaleString("id-ID") + " rb";

  /* ==========================================================
     1. TOP SCROLL PROGRESS BAR
     ========================================================== */
  function setupScrollProgress() {
    const bar = $("#scroll-bar");
    if (!bar) return;
    let ticking = false;
    const sync = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / max));
      bar.style.transform = `scaleX(${p.toFixed(4)})`;
    };
    window.addEventListener("scroll", () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { ticking = false; sync(); });
    }, { passive: true });
    sync();
  }

  /* ==========================================================
     2. DYNAMIC EDITORIAL MARQUEE RIBBON
     ========================================================== */
  function setupMarquee() {
    const track = $("#marquee-track");
    if (!track || typeof MARQUEE_ITEMS === "undefined" || !MARQUEE_ITEMS.length) return;
    const one = MARQUEE_ITEMS.map((t) => `<span class="marquee__item"><i aria-hidden="true">✦</i>${esc(t)}</span>`).join("");
    track.innerHTML = `<div class="marquee__group">${one}</div><div class="marquee__group" aria-hidden="true">${one}</div>`;
  }

  /* ==========================================================
     3. CANVAS CONFETTI CELEBRATION BURST (untuk hasil Quiz Minat)
     ========================================================== */
  let confettiRaf = null;
  window.burstConfetti = function (ox, oy) {
    if (reducedMotion()) return;
    let cv = $("#fx-confetti");
    if (!cv) {
      cv = document.createElement("canvas");
      cv.id = "fx-confetti";
      cv.className = "fx-confetti";
      cv.setAttribute("aria-hidden", "true");
      document.body.appendChild(cv);
    }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth, H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = typeof ox === "number" ? ox : W / 2;
    const cy = typeof oy === "number" ? oy : Math.min(H * 0.42, 340);
    const palette = ["#FFB703", "#0B3C8C", "#38BDF8", "#10B981", "#FFE082", "#FFFFFF"];
    const parts = Array.from({ length: 64 }, () => {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      const spd = 5 + Math.random() * 11;
      return {
        x: cx + (Math.random() - 0.5) * 40,
        y: cy + (Math.random() - 0.5) * 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2.5,
        w: 7 + Math.random() * 7,
        h: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.28,
        col: palette[Math.floor(Math.random() * palette.length)],
        life: 1,
        decay: 0.012 + Math.random() * 0.008,
      };
    });

    if (confettiRaf) cancelAnimationFrame(confettiRaf);
    function frame() {
      ctx.clearRect(0, 0, W, H);
      let alive = false;
      for (const p of parts) {
        if (p.life <= 0) continue;
        alive = true;
        p.x += p.vx; p.y += p.vy;
        p.vy += 0.34; p.vx *= 0.985;
        p.rot += p.vr; p.life -= p.decay;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.col;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive) confettiRaf = requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, W, H); confettiRaf = null; }
    }
    confettiRaf = requestAnimationFrame(frame);
  };

  /* ==========================================================
     4. BANDINGKAN 2 PRODI UM (Data Resmi Transparan & Detail)
     ========================================================== */
  function setupProdiDuel() {
    const root = $("#prodi-duel");
    if (!root || typeof FACULTIES === "undefined") return;

    const all = [];
    FACULTIES.forEach((f) => f.prodi.forEach((p) => all.push({ f, p })));
    const byId = (id) => all.find((x) => x.p.id === id) || all[0];

    const optsHtml = FACULTIES.map((f) => `
      <optgroup label="${esc(f.short)} — ${esc(f.name)}">
        ${f.prodi.map((p) => `<option value="${esc(p.id)}">${esc(p.lvl)} ${esc(p.n)}</option>`).join("")}
      </optgroup>`).join("");

    const presets = typeof DUEL_PRESETS !== "undefined" ? DUEL_PRESETS : [];
    root.innerHTML = `
      <div class="duel-head">
        <div class="duel-head__top">
          <div>
            <span class="eyebrow">80 Prodi Resmi UM</span>
            <h3>Bandingkan 2 Prodi UM</h3>
          </div>
          <button type="button" class="btn btn--secondary duel-rand" id="duel-rand">Acak ↻</button>
        </div>
        <p class="duel-lead">Bandingkan langsung Daya Tampung 2026, keketatan 2025, estimasi rapor SNBP &amp; UTBK, hingga tarif UKT &amp; IPI secara berdampingan.</p>
      </div>
      ${presets.length ? `<div class="duel-presets" aria-label="Contoh perbandingan cepat">${presets.map((pr, idx) => `
        <button type="button" class="duel-preset" data-da="${esc(pr.a)}" data-db="${esc(pr.b)}"${idx === 0 ? ' aria-pressed="true"' : ""}>${esc(pr.label)}</button>`).join("")}</div>` : ""}
      <div class="duel-pickers">
        <div class="duel-pick duel-pick--a">
          <label for="duel-a">Prodi A</label>
          <select id="duel-a" class="input">${optsHtml}</select>
        </div>
        <span class="duel-vs" aria-hidden="true">VS</span>
        <div class="duel-pick duel-pick--b">
          <label for="duel-b">Prodi B</label>
          <select id="duel-b" class="input">${optsHtml}</select>
        </div>
      </div>
      <div class="duel-board" id="duel-board" aria-live="polite"></div>`;

    const selA = $("#duel-a", root), selB = $("#duel-b", root), board = $("#duel-board", root);
    const defA = presets[0] ? presets[0].a : all[0].p.id;
    const defB = presets[0] ? presets[0].b : (all[1] ? all[1].p.id : all[0].p.id);
    selA.value = byId(defA).p.id;
    selB.value = byId(defB).p.id;

    function syncPresetState() {
      root.querySelectorAll(".duel-preset").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.da === selA.value && b.dataset.db === selB.value));
      });
    }

    const oddsText = (k) => {
      if (!k || k <= 0) return "";
      const ratio = Math.max(1, Math.round(100 / k));
      return `${k.toLocaleString("id-ID", { minimumFractionDigits: 1 })}% (1:${ratio})`;
    };
    const fmtDec = (n) => Number(n).toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const akrCls = (a) => /^(Unggul|A)$/i.test(a) ? "badge--akr-top" : /Baik Sekali/i.test(a) ? "badge--akr-high" : /^(Baik|B|Terakreditasi)$/i.test(a) ? "badge--akr-mid" : "badge--akr-new";
    /* Posisi range bar pada skala 75–100 (Rapor) dan 450–800 (UTBK) */
    const rangeStyle = (lo, hi, minS, maxS) => {
      const span = maxS - minS;
      const left = Math.max(0, Math.min(92, ((lo - minS) / span) * 100));
      const width = Math.max(8, Math.min(100 - left, ((hi - lo) / span) * 100));
      return `left:${left.toFixed(1)}%;width:${width.toFixed(1)}%`;
    };

    function renderBoard(isUserAction) {
      const A = byId(selA.value), B = byId(selB.value);
      const colA = A.f.ink || (A.f.color === "#FFFFFF" ? "#0B3C8C" : A.f.color);
      const colB = B.f.ink || (B.f.color === "#FFFFFF" ? "#0B3C8C" : B.f.color);

      const dtMax = Math.max(1, A.p.cap.dt, B.p.cap.dt);
      const dtPctA = Math.round((A.p.cap.dt / dtMax) * 100);
      const dtPctB = Math.round((B.p.cap.dt / dtMax) * 100);
      const dtWin = A.p.cap.dt === B.p.cap.dt ? "Kuota sama" : (A.p.cap.dt > B.p.cap.dt ? `${A.p.n} +${A.p.cap.dt - B.p.cap.dt} kursi` : `${B.p.n} +${B.p.cap.dt - A.p.cap.dt} kursi`);

      const kMax = Math.max(1, A.p.ketat, B.p.ketat);
      const kPctA = Math.max(8, Math.round((A.p.ketat / kMax) * 100));
      const kPctB = Math.max(8, Math.round((B.p.ketat / kMax) * 100));
      const kNote = A.p.ketat === B.p.ketat ? "Persaingan setara"
        : (A.p.ketat < B.p.ketat ? `${A.p.n} lebih ketat` : `${B.p.n} lebih ketat`);

      const uktMaxA = A.p.ukt[A.p.ukt.length - 1], uktMaxB = B.p.ukt[B.p.ukt.length - 1];
      const uMax = Math.max(1, uktMaxA, uktMaxB);
      const sA = A.p.snbpEst || [82, 87], sB = B.p.snbpEst || [82, 87];
      const uA = A.p.utbkEst || [540, 595], uB = B.p.utbkEst || [540, 595];

      const cardSide = (item, col, side) => `
        <div class="duel-card" style="--dc:${col}">
          <div class="duel-card__top">
            <span class="duel-side-tag">PRODI ${side}</span>
            <div class="duel-card__tags">
              ${item.p.akr ? `<span class="badge ${akrCls(item.p.akr)}">${esc(item.p.akr)}</span>` : ""}
              <span class="duel-fac-tag">${esc(item.f.short)}</span>
            </div>
          </div>
          <h4>${esc(item.p.lvl)} ${esc(item.p.n)}</h4>
          <p class="duel-fac-name">${esc(item.f.name)}</p>
          <div class="duel-mini-q">
            <div><span>SNBP</span><strong>${item.p.cap.snbpBaru}</strong></div>
            <div><span>SNBT</span><strong>${item.p.cap.snbtBaru}</strong></div>
            <div><span>Mdr</span><strong>${item.p.cap.mandiriBaru}</strong></div>
          </div>
          <button type="button" class="duel-ukt-btn" data-calc-prodi="${esc(item.p.id)}">Cek UKT &amp; IPI →</button>
        </div>`;

      board.innerHTML = `
        <div class="duel-cards">
          ${cardSide(A, colA, "A")}
          ${cardSide(B, colB, "B")}
        </div>

        <div class="duel-metrics">
          <div class="duel-row">
            <div class="duel-row__head">
              <div class="duel-row__title"><strong>Daya Tampung 2026</strong></div>
              <span class="duel-badge">${esc(dtWin)}</span>
            </div>
            <div class="duel-bars">
              <div class="duel-bar-item" style="--dc:${colA}">
                <div class="duel-bar-lbl"><span>A · ${esc(A.p.n)}</span><strong>${A.p.cap.dt} kursi</strong></div>
                <div class="duel-track"><span style="width:${dtPctA}%"></span></div>
              </div>
              <div class="duel-bar-item" style="--dc:${colB}">
                <div class="duel-bar-lbl"><span>B · ${esc(B.p.n)}</span><strong>${B.p.cap.dt} kursi</strong></div>
                <div class="duel-track"><span style="width:${dtPctB}%"></span></div>
              </div>
            </div>
          </div>

          <div class="duel-row">
            <div class="duel-row__head">
              <div class="duel-row__title"><strong>Keketatan 2025</strong><small>Makin kecil %, makin ketat</small></div>
              <span class="duel-badge duel-badge--warm">${esc(kNote)}</span>
            </div>
            <div class="duel-bars">
              <div class="duel-bar-item" style="--dc:${colA}">
                <div class="duel-bar-lbl"><span>A · ${esc(A.p.n)}</span><strong>${esc(oddsText(A.p.ketat))}</strong></div>
                <div class="duel-track"><span style="width:${kPctA}%"></span></div>
              </div>
              <div class="duel-bar-item" style="--dc:${colB}">
                <div class="duel-bar-lbl"><span>B · ${esc(B.p.n)}</span><strong>${esc(oddsText(B.p.ketat))}</strong></div>
                <div class="duel-track"><span style="width:${kPctB}%"></span></div>
              </div>
            </div>
          </div>

          <div class="duel-row">
            <div class="duel-row__head">
              <div class="duel-row__title"><strong>Rata-rata Rapor SNBP</strong><small>Rentang bawah – atas</small></div>
              <span class="duel-badge duel-badge--warm">Estimasi</span>
            </div>
            <div class="duel-bars">
              <div class="duel-bar-item" style="--dc:${colA}">
                <div class="duel-bar-lbl"><span>A · ${esc(A.p.n)}</span><strong>${fmtDec(sA[0])} – ${fmtDec(sA[1])}</strong></div>
                <div class="duel-range"><span style="${rangeStyle(sA[0], sA[1], 75, 100)}"></span></div>
              </div>
              <div class="duel-bar-item" style="--dc:${colB}">
                <div class="duel-bar-lbl"><span>B · ${esc(B.p.n)}</span><strong>${fmtDec(sB[0])} – ${fmtDec(sB[1])}</strong></div>
                <div class="duel-range"><span style="${rangeStyle(sB[0], sB[1], 75, 100)}"></span></div>
              </div>
            </div>
          </div>

          <div class="duel-row">
            <div class="duel-row__head">
              <div class="duel-row__title"><strong>Skor UTBK–SNBT</strong><small>Rentang bawah – atas (skala 1000)</small></div>
              <span class="duel-badge duel-badge--warm">Estimasi</span>
            </div>
            <div class="duel-bars">
              <div class="duel-bar-item" style="--dc:${colA}">
                <div class="duel-bar-lbl"><span>A · ${esc(A.p.n)}</span><strong>${uA[0]} – ${uA[1]}</strong></div>
                <div class="duel-range"><span style="${rangeStyle(uA[0], uA[1], 450, 800)}"></span></div>
              </div>
              <div class="duel-bar-item" style="--dc:${colB}">
                <div class="duel-bar-lbl"><span>B · ${esc(B.p.n)}</span><strong>${uB[0]} – ${uB[1]}</strong></div>
                <div class="duel-range"><span style="${rangeStyle(uB[0], uB[1], 450, 800)}"></span></div>
              </div>
            </div>
          </div>

          <div class="duel-row">
            <div class="duel-row__head">
              <div class="duel-row__title"><strong>UKT Gol. 1–7 &amp; IPI Mandiri</strong><small>SNBP &amp; SNBT bebas IPI</small></div>
              <span class="duel-badge">Tarif Resmi</span>
            </div>
            <div class="duel-bars">
              <div class="duel-bar-item" style="--dc:${colA}">
                <div class="duel-bar-lbl"><span>A · UKT s.d. ${rpShort(uktMaxA)}</span><strong>IPI ${rpShort(A.p.ipi[0])} / ${rpShort(A.p.ipi[1])}</strong></div>
                <div class="duel-track"><span style="width:${Math.round((uktMaxA / uMax) * 100)}%"></span></div>
              </div>
              <div class="duel-bar-item" style="--dc:${colB}">
                <div class="duel-bar-lbl"><span>B · UKT s.d. ${rpShort(uktMaxB)}</span><strong>IPI ${rpShort(B.p.ipi[0])} / ${rpShort(B.p.ipi[1])}</strong></div>
                <div class="duel-track"><span style="width:${Math.round((uktMaxB / uMax) * 100)}%"></span></div>
              </div>
            </div>
          </div>

          ${(A.p.career || B.p.career) ? `<div class="duel-row">
            <div class="duel-row__head">
              <div class="duel-row__title"><strong>Prospek Karier Lulusan</strong><small>Gambaran profesi setelah lulus</small></div>
              <span class="duel-badge">Karier</span>
            </div>
            <div class="duel-careers">
              <div class="duel-career" style="--dc:${colA}"><span>A · ${esc(A.p.n)}</span><p>${esc(A.p.career || "-")}</p></div>
              <div class="duel-career" style="--dc:${colB}"><span>B · ${esc(B.p.n)}</span><p>${esc(B.p.career || "-")}</p></div>
            </div>
          </div>` : ""}
        </div>
        <p class="small mt-xs"><strong>Catatan:</strong> ${typeof EST_DISCLAIMER !== "undefined" ? esc(EST_DISCLAIMER) : ""} Cek status SK akreditasi terbaru di <a href="${typeof AKR_SOURCE_URL !== "undefined" ? AKR_SOURCE_URL : "https://bpm.um.ac.id/akreditasi/"}" target="_blank" rel="noopener">bpm.um.ac.id/akreditasi ↗</a>.</p>`;

      syncPresetState();
      if (isUserAction) trackEvent("prodi_compare", { a: A.p.n, b: B.p.n });
    }

    selA.addEventListener("change", () => renderBoard(true));
    selB.addEventListener("change", () => renderBoard(true));
    root.addEventListener("click", (e) => {
      const pr = e.target.closest(".duel-preset");
      if (pr) {
        selA.value = byId(pr.dataset.da).p.id;
        selB.value = byId(pr.dataset.db).p.id;
        renderBoard(true);
        return;
      }
      if (e.target.closest("#duel-rand")) {
        const i = Math.floor(Math.random() * all.length);
        let j = Math.floor(Math.random() * all.length);
        if (j === i) j = (i + 7) % all.length;
        selA.value = all[i].p.id;
        selB.value = all[j].p.id;
        renderBoard(true);
      }
    });

    renderBoard(false);
  }

  /* ==========================================================
     5. POINTER SPOTLIGHT GLOW ON CARDS (Desktop hover only)
     ========================================================== */
  function setupSpotlightHover() {
    if (reducedMotion() || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    document.addEventListener("pointermove", (e) => {
      const card = e.target.closest(".spot, .schol__card, .duel-card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--sx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
      card.style.setProperty("--sy", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
    }, { passive: true });
  }

  setupScrollProgress();
  setupMarquee();
  setupProdiDuel();
  setupSpotlightHover();
};
