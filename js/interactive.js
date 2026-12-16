/* interactive.js — Bandingkan 2 Prodi UM, Scroll Progress, Confetti Quiz & Spotlight */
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
     2. CANVAS CONFETTI CELEBRATION BURST (untuk hasil Quiz Minat)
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
      <optgroup label="${esc(f.short)} (${esc(f.name)})">
        ${f.prodi.map((p) => `<option value="${esc(p.id)}">${esc(p.lvl)} ${esc(p.n)}</option>`).join("")}
      </optgroup>`).join("");

    const presets = typeof DUEL_PRESETS !== "undefined" ? DUEL_PRESETS : [];
    root.innerHTML = `
      <div class="duel-head">
        <div class="duel-head__top">
          <div>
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
          <div class="duel-acts">
            <button type="button" class="duel-ukt-btn" data-calc-prodi="${esc(item.p.id)}">Cek UKT &amp; IPI →</button>
            <button type="button" class="wish-btn wish-btn--sm" data-wish-toggle="${esc(item.p.id)}" aria-pressed="false" aria-label="Simpan ${esc(item.p.lvl)} ${esc(item.p.n)}"><span class="wish-btn__ic" aria-hidden="true">☆</span><span>Simpan</span></button>
          </div>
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
      if (window.UMWishlist) window.UMWishlist.syncButtons(board);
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

    window.compareProdiPair = (idA, idB) => {
      selA.value = byId(idA).p.id;
      selB.value = byId(idB).p.id;
      root.classList.add("is-duel-live");
      renderBoard(true);
      root.scrollIntoView({ behavior: "smooth", block: "start" });
      if (window.notifyCakra) window.notifyCakra("Siap! Yuk bandingkan langsung 2 prodi incaranmu!");
    };

    renderBoard(false);

    /* Animasi #3: Bar perbandingan mulai memanjang saat Bandingkan 2 Prodi masuk layar */
    if (reducedMotion() || !("IntersectionObserver" in window)) {
      root.classList.add("is-duel-live");
    } else {
      const io = new IntersectionObserver((es) => {
        if (es.some((x) => x.isIntersecting)) {
          root.classList.add("is-duel-live");
          io.disconnect();
        }
      }, { threshold: 0.16 });
      io.observe(root);
    }
  }

  /* ==========================================================
     5. POINTER SPOTLIGHT GLOW & 3D TILT HALUS DI KARTU PRESTASI (Desktop hover)
     ========================================================== */
  function setupSpotlightHover() {
    if (reducedMotion() || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let activeAch = null;
    document.addEventListener("pointermove", (e) => {
      const card = e.target.closest(".spot, .schol__card, .duel-card");
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--sx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
        card.style.setProperty("--sy", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
      }
      const ach = e.target.closest(".ach-card");
      if (activeAch && activeAch !== ach) {
        activeAch.style.removeProperty("--rx");
        activeAch.style.removeProperty("--ry");
      }
      activeAch = ach;
      if (ach) {
        const r = ach.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        ach.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        ach.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        ach.style.setProperty("--rx", ((0.5 - py) * 5.2).toFixed(2) + "deg");
        ach.style.setProperty("--ry", ((px - 0.5) * 5.2).toFixed(2) + "deg");
      }
    }, { passive: true });
    document.addEventListener("pointerleave", () => {
      if (!activeAch) return;
      activeAch.style.removeProperty("--rx");
      activeAch.style.removeProperty("--ry");
      activeAch = null;
    });
  }

  /* ==========================================================
     6. PARALLAX DEPTH HALUS DI HERO & SHOWCASE GELAP (Animasi #4)
     ========================================================== */
  function setupParallax() {
    if (reducedMotion()) return;
    const secs = [...document.querySelectorAll(".hero, .section--video, .section--showcase")];
    if (!secs.length) return;
    let ticking = false;
    const update = () => {
      const vh = window.innerHeight || 800;
      for (const s of secs) {
        const r = s.getBoundingClientRect();
        if (r.bottom < -60 || r.top > vh + 60) continue;
        const progress = ((r.top + r.height * 0.5) - vh * 0.5) / (vh + r.height);
        const shift = Math.max(-22, Math.min(22, progress * 34));
        s.style.setProperty("--sec-py", shift.toFixed(1) + "px");
      }
    };
    window.addEventListener("scroll", () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { ticking = false; update(); });
    }, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  /* ==========================================================
     7. SIMPAN PRODI INCARAN / WISHLIST (Fitur Interaktif #2)
     ========================================================== */
  function setupWishlist() {
    if (typeof FACULTIES === "undefined") return;
    const KEY = "um_expo_wishlist_v1";
    const MAX = 6;
    const allMap = new Map();
    FACULTIES.forEach((f) => f.prodi.forEach((p) => allMap.set(p.id, { f, p })));

    let ids = [];
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(raw)) ids = raw.filter((id) => allMap.has(id)).slice(0, MAX);
    } catch (e) { ids = []; }

    const fab = $("#wish-fab");
    const dlg = $("#wish-dialog");
    const inlineBtn = $("#wish-open-inline");

    const persist = () => {
      try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch (e) {}
    };

    const syncCounts = () => {
      document.querySelectorAll("[data-wish-count]").forEach((el) => { el.textContent = String(ids.length); });
      if (fab) {
        const wasHidden = fab.hidden;
        fab.hidden = ids.length === 0;
        if (!fab.hidden && wasHidden) {
          fab.classList.remove("is-pop");
          void fab.offsetWidth;
          fab.classList.add("is-pop");
        }
      }
      if (inlineBtn) inlineBtn.classList.toggle("has-items", ids.length > 0);
    };

    const syncButtons = (scope = document) => {
      scope.querySelectorAll("[data-wish-toggle]").forEach((btn) => {
        const saved = ids.includes(btn.dataset.wishToggle);
        btn.setAttribute("aria-pressed", String(saved));
        btn.classList.toggle("is-saved", saved);
        const ic = btn.querySelector(".wish-btn__ic");
        const lbl = btn.querySelector("span:last-child");
        if (ic) ic.textContent = saved ? "★" : "☆";
        if (lbl && lbl !== ic) lbl.textContent = saved ? "Tersimpan" : "Simpan";
      });
    };

    const renderDialog = () => {
      if (!dlg) return;
      const list = ids.map((id) => allMap.get(id)).filter(Boolean);
      dlg.innerHTML = `
        <div class="wish-dlg__head">
          <div>
            <span class="wish-dlg__pill">★ Daftar Incaran · ${list.length}/${MAX}</span>
            <h3 id="wish-dialog-title">Prodi Incaranmu di UM</h3>
            <p class="wish-dlg__sub">Tersimpan otomatis di perangkat ini buat diskusi bareng orang tua atau langsung dibandingin.</p>
          </div>
          <button type="button" class="dlg__close wish-dlg__close" data-wish-close aria-label="Tutup daftar incaran">✕</button>
        </div>
        <div class="wish-dlg__body">
          ${list.length ? `<ul class="wish-list">${list.map(({ f, p }) => {
            const col = f.ink || (f.color === "#FFFFFF" ? "#0B3C8C" : f.color);
            const uktMin = p.ukt ? rpShort(p.ukt[0]) : "";
            const uktMax = p.ukt ? rpShort(p.ukt[p.ukt.length - 1]) : "";
            return `<li class="wish-item" style="--wc:${col}">
              <div class="wish-item__main">
                <div class="wish-item__top">
                  <span class="wish-item__fac">${esc(f.short)}</span>
                  ${p.akr ? `<span class="wish-item__akr">${esc(p.akr)}</span>` : ""}
                </div>
                <strong>${esc(p.lvl)} ${esc(p.n)}</strong>
                <div class="wish-item__meta">
                  <span>DT 2026: <b>${p.cap ? p.cap.dt : "-"}</b></span>
                  <span>Keketatan: <b>${typeof p.ketat === "number" ? p.ketat.toLocaleString("id-ID", { minimumFractionDigits: 1 }) + "%" : "-"}</b></span>
                  ${uktMax ? `<span>UKT: <b>${uktMin}–${uktMax}</b></span>` : ""}
                </div>
              </div>
              <div class="wish-item__acts">
                <button type="button" class="wish-item__btn" data-wish-calc="${esc(p.id)}">Cek UKT →</button>
                <button type="button" class="wish-item__del" data-wish-remove="${esc(p.id)}" aria-label="Hapus ${esc(p.lvl)} ${esc(p.n)}">Hapus</button>
              </div>
            </li>`;
          }).join("")}</ul>` : `
            <div class="wish-empty">
              <img src="assets/img/cakra-guide.webp" alt="Cakra membawa buku panduan" width="84" height="108" loading="lazy">
              <h4>Belum ada prodi yang disimpan</h4>
              <p>Buka salah satu dari 10 fakultas, coba Quiz Minat Prodi, atau klik tombol <strong>☆ Simpan</strong> di Bandingkan 2 Prodi untuk mulai menyusun incaranmu.</p>
              <a class="btn btn--primary" href="#jurusan" data-wish-close>Jelajahi 10 Fakultas ↓</a>
            </div>`}
        </div>
        ${list.length ? `<div class="wish-dlg__foot">
          ${list.length >= 2 ? `<button type="button" class="btn btn--accent" data-wish-compare>Bandingkan 2 Prodi Teratas →</button>` : `<span class="wish-dlg__hint">Simpan 1 prodi lagi untuk langsung dibandingkan berdampingan.</span>`}
          <button type="button" class="btn btn--ghost wish-dlg__clear" data-wish-clear>Kosongkan</button>
        </div>` : ""}`;
    };

    const open = () => {
      if (!dlg) return;
      renderDialog();
      if (!dlg.open) dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
      trackEvent("wishlist_open", { count: ids.length });
    };

    const toggle = (id) => {
      const hit = allMap.get(id);
      if (!hit) return;
      const idx = ids.indexOf(id);
      if (idx >= 0) {
        ids.splice(idx, 1);
        persist();
        syncCounts();
        syncButtons(document);
        if (dlg && dlg.open) renderDialog();
        if (window.notifyCakra) window.notifyCakra(`${hit.p.lvl} ${hit.p.n} dihapus dari daftar incaran.`);
        trackEvent("wishlist_remove", { prodi: hit.p.n });
        return;
      }
      if (ids.length >= MAX) {
        if (window.notifyCakra) window.notifyCakra(`Maksimal ${MAX} prodi incaran. Hapus salah satu dulu ya!`);
        open();
        return;
      }
      ids.unshift(id);
      persist();
      syncCounts();
      syncButtons(document);
      if (fab) {
        fab.classList.remove("is-pop");
        void fab.offsetWidth;
        fab.classList.add("is-pop");
      }
      if (dlg && dlg.open) renderDialog();
      if (window.notifyCakra) window.notifyCakra(`${hit.p.lvl} ${hit.p.n} disimpan ke Incaran (${ids.length}/${MAX})!`);
      trackEvent("wishlist_add", { prodi: hit.p.n, count: ids.length });
    };

    document.addEventListener("click", (e) => {
      const tog = e.target.closest("[data-wish-toggle]");
      if (tog) {
        e.stopPropagation();
        const wasSaved = ids.includes(tog.dataset.wishToggle);
        toggle(tog.dataset.wishToggle);
        if (!wasSaved && ids.includes(tog.dataset.wishToggle) && window.spawnGoldSparks) {
          const r = tog.getBoundingClientRect();
          window.spawnGoldSparks(r.left + r.width / 2, r.top + r.height / 2);
        }
        return;
      }
      if (e.target.closest("#wish-fab") || e.target.closest("#wish-open-inline")) {
        open();
      }
    });

    if (dlg) {
      dlg.addEventListener("click", (e) => {
        if (e.target === dlg || e.target.closest("[data-wish-close]")) {
          dlg.close();
          return;
        }
        const rem = e.target.closest("[data-wish-remove]");
        if (rem) { toggle(rem.dataset.wishRemove); return; }
        const calc = e.target.closest("[data-wish-calc]");
        if (calc) {
          dlg.close();
          if (window.selectCalcProdi) window.selectCalcProdi(calc.dataset.wishCalc);
          return;
        }
        if (e.target.closest("[data-wish-compare]") && ids.length >= 2) {
          dlg.close();
          if (window.compareProdiPair) window.compareProdiPair(ids[0], ids[1]);
          return;
        }
        if (e.target.closest("[data-wish-clear]")) {
          ids = [];
          persist();
          syncCounts();
          syncButtons(document);
          renderDialog();
          if (window.notifyCakra) window.notifyCakra("Daftar prodi incaran sudah dikosongkan.");
          trackEvent("wishlist_clear");
        }
      });
    }

    window.UMWishlist = { get: () => ids.slice(), has: (id) => ids.includes(id), toggle, open, syncButtons };
    syncCounts();
    syncButtons(document);
  }

  /* ==========================================================
     8. LIGHTBOX FOTO LAYAR PENUH (Fitur Interaktif #3: Galeri, Fasilitas & Prestasi)
     ========================================================== */
  function setupLightbox() {
    const dlg = $("#lightbox-dialog");
    if (!dlg) return;

    const getGroup = (name) => {
      if (name === "gallery" && typeof IMAGES !== "undefined" && IMAGES.gallery) {
        return IMAGES.gallery.map((g) => ({
          src: g.src, alt: g.alt, tag: g.tag || "Suasana Kampus UM",
          title: g.caption, desc: g.desc || "", credit: g.credit || "",
        }));
      }
      if (name === "spots" && typeof CAMPUS_SPOTS !== "undefined") {
        return CAMPUS_SPOTS.map((s) => ({
          src: s.img, alt: s.alt || s.title, tag: s.tag || "Fasilitas UM",
          title: s.title, desc: s.desc || "", credit: s.credit || "",
        }));
      }
      if (name === "ach" && typeof ACHIEVEMENTS !== "undefined" && ACHIEVEMENTS.items) {
        return ACHIEVEMENTS.items.map((a) => ({
          src: a.img, alt: a.alt || a.title, tag: a.badge || a.cat || "Prestasi UM",
          title: a.title, desc: a.desc || "", credit: a.credit || "",
        }));
      }
      return [];
    };

    let items = [], idx = 0, touchStartX = 0;

    const draw = () => {
      const it = items[idx];
      if (!it) return;
      dlg.innerHTML = `
        <div class="lb-shell">
          <div class="lb-top">
            <span class="lb-pill">${esc(it.tag)}</span>
            <span class="lb-cnt">${idx + 1} / ${items.length}</span>
            <button type="button" class="lb-close" data-lb-close aria-label="Tutup pratinjau foto">✕</button>
          </div>
          <div class="lb-stage">
            <button type="button" class="lb-nav lb-nav--prev" data-lb-prev aria-label="Foto sebelumnya"${items.length <= 1 ? " hidden" : ""}>‹</button>
            <img class="lb-img" src="${esc(it.src)}" alt="${esc(it.alt)}" decoding="async">
            <button type="button" class="lb-nav lb-nav--next" data-lb-next aria-label="Foto berikutnya"${items.length <= 1 ? " hidden" : ""}>›</button>
          </div>
          <div class="lb-cap">
            <strong>${esc(it.title)}</strong>
            ${it.desc ? `<p>${esc(it.desc)}</p>` : ""}
            ${it.credit ? `<small>${esc(it.credit)}</small>` : ""}
          </div>
        </div>`;
    };

    const open = (groupName, startIdx) => {
      items = getGroup(groupName);
      if (!items.length) return;
      idx = Math.max(0, Math.min(items.length - 1, +startIdx || 0));
      draw();
      if (!dlg.open) dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
      trackEvent("lightbox_open", { group: groupName, index: idx });
    };

    const step = (delta) => {
      if (!items.length) return;
      idx = (idx + delta + items.length) % items.length;
      draw();
    };

    document.addEventListener("click", (e) => {
      const trig = e.target.closest("[data-lb-group]");
      if (!trig) return;
      if (e.target.closest("a, button")) return;
      open(trig.dataset.lbGroup, trig.dataset.lbIdx);
    });
    document.addEventListener("keydown", (e) => {
      if (dlg.open) {
        if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
        else if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
        return;
      }
      if (e.key !== "Enter" && e.key !== " ") return;
      const trig = e.target.closest("[data-lb-group]");
      if (!trig) return;
      e.preventDefault();
      open(trig.dataset.lbGroup, trig.dataset.lbIdx);
    });

    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.closest("[data-lb-close]")) { dlg.close(); return; }
      if (e.target.closest("[data-lb-prev]")) { step(-1); return; }
      if (e.target.closest("[data-lb-next]")) { step(1); }
    });
    dlg.addEventListener("touchstart", (e) => {
      if (e.touches && e.touches.length === 1) touchStartX = e.touches[0].clientX;
    }, { passive: true });
    dlg.addEventListener("touchend", (e) => {
      if (!touchStartX || !e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      touchStartX = 0;
      if (Math.abs(dx) > 46) step(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  /* ==========================================================
     9. SOFT TOUCH RIPPLE & GOLDEN MICRO-SPARKS (Hidup, Taktil & Santai)
     ========================================================== */
  function setupSoftRipple() {
    if (reducedMotion()) return;
    const SEL = ".btn, .fac, .path-tab, .ug-tab, .schol-tab, .ukm-cat, .opt, .duel-preset";
    const DARK_RIPPLE = ".btn--secondary, .btn--ghost, .path-tab:not(.is-active), .ug-tab:not(.is-active), .schol-tab:not(.is-active), .ukm-cat:not(.is-active), .opt, .duel-preset:not([aria-pressed='true']), .fac[data-light='true']";
    document.addEventListener("pointerdown", (e) => {
      if (e.button && e.button !== 0) return;
      const el = e.target.closest(SEL);
      if (!el || el.disabled) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const size = Math.max(r.width, r.height) * 1.55;
      const sp = document.createElement("span");
      sp.className = "ui-ripple" + (el.matches(DARK_RIPPLE) ? " ui-ripple--dark" : "");
      sp.setAttribute("aria-hidden", "true");
      sp.style.width = size.toFixed(0) + "px";
      sp.style.height = size.toFixed(0) + "px";
      sp.style.left = (e.clientX - r.left - size / 2).toFixed(1) + "px";
      sp.style.top = (e.clientY - r.top - size / 2).toFixed(1) + "px";
      el.appendChild(sp);
      const clean = () => { if (sp.parentNode) sp.remove(); };
      sp.addEventListener("animationend", clean, { once: true });
      setTimeout(clean, 820);
    }, { passive: true });
  }

  window.spawnGoldSparks = function (x, y) {
    if (reducedMotion()) return;
    const host = document.createElement("div");
    host.className = "gold-sparks";
    host.setAttribute("aria-hidden", "true");
    if (typeof host.showPopover === "function") host.setAttribute("popover", "manual");
    const count = 9;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const dist = 28 + Math.random() * 34;
      const dx = (Math.cos(ang) * dist).toFixed(1);
      const dy = (Math.sin(ang) * dist - 8).toFixed(1);
      const sz = (5 + Math.random() * 4.5).toFixed(1);
      const dl = (Math.random() * 90).toFixed(0);
      const sp = document.createElement("span");
      sp.className = "gold-spark" + (i % 3 === 0 ? " gold-spark--star" : "");
      sp.style.left = x.toFixed(1) + "px";
      sp.style.top = y.toFixed(1) + "px";
      sp.style.setProperty("--sx", dx + "px");
      sp.style.setProperty("--sy", dy + "px");
      sp.style.setProperty("--sz", sz + "px");
      sp.style.setProperty("--dl", dl + "ms");
      host.appendChild(sp);
    }
    document.body.appendChild(host);
    if (typeof host.showPopover === "function") {
      try { host.showPopover(); } catch (e) {}
    }
    setTimeout(() => {
      if (typeof host.hidePopover === "function") {
        try { if (host.matches(":popover-open")) host.hidePopover(); } catch (e) {}
      }
      host.remove();
    }, 1020);
  };

  setupScrollProgress();
  setupWishlist();
  setupProdiDuel();
  setupSpotlightHover();
  setupParallax();
  setupLightbox();
  setupSoftRipple();
};
