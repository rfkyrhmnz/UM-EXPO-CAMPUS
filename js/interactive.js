/* interactive.js — Bandingkan 2 Prodi UM, Scroll Progress, Confetti Quiz & Spotlight */
window.initInteractive = function () {
  "use strict";
  const { $, esc } = UI;
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rpShort = (n) => n >= 1e6
    ? "Rp" + (n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 2 }) + " jt"
    : "Rp" + Math.round(n / 1000).toLocaleString("id-ID") + " rb";

  /* Helper B.6: Smooth Number & Range Rolling (quartic-out + tabular-nums + kilau halus saat mendarat) */
  const rollRafMap = new WeakMap();
  window.animateNumber = function (el, from, to, fmt, dur = 620) {
    if (!el) return;
    const prevRaf = rollRafMap.get(el);
    if (prevRaf) cancelAnimationFrame(prevRaf);
    if (reducedMotion() || !isFinite(from) || !isFinite(to) || Math.abs(to - from) < 0.001) {
      el.textContent = fmt(to);
      return;
    }
    el.classList.add("is-rolling");
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(from + (to - from) * ease);
      if (p < 1) {
        rollRafMap.set(el, requestAnimationFrame(tick));
      } else {
        rollRafMap.delete(el);
        el.classList.remove("is-rolling");
        el.classList.add("is-roll-done");
        setTimeout(() => el.classList.remove("is-roll-done"), 360);
      }
    };
    rollRafMap.set(el, requestAnimationFrame(tick));
  };

  window.animateRange = function (el, fromLo, fromHi, toLo, toHi, fmt, dur = 620) {
    if (!el) return;
    const prevRaf = rollRafMap.get(el);
    if (prevRaf) cancelAnimationFrame(prevRaf);
    if (reducedMotion() || !isFinite(fromLo) || !isFinite(fromHi) || (Math.abs(toLo - fromLo) < 0.001 && Math.abs(toHi - fromHi) < 0.001)) {
      el.textContent = fmt(toLo, toHi);
      return;
    }
    el.classList.add("is-rolling");
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(fromLo + (toLo - fromLo) * ease, fromHi + (toHi - fromHi) * ease);
      if (p < 1) {
        rollRafMap.set(el, requestAnimationFrame(tick));
      } else {
        rollRafMap.delete(el);
        el.classList.remove("is-rolling");
        el.classList.add("is-roll-done");
        setTimeout(() => el.classList.remove("is-roll-done"), 360);
      }
    };
    rollRafMap.set(el, requestAnimationFrame(tick));
  };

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
      if (typeof cv.showPopover === "function") cv.setAttribute("popover", "manual");
      document.body.appendChild(cv);
    }
    if (typeof cv.showPopover === "function") {
      try { if (cv.matches(":popover-open")) cv.hidePopover(); } catch (e) {}
      try { cv.showPopover(); } catch (e) {}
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
      else {
        ctx.clearRect(0, 0, W, H);
        confettiRaf = null;
        if (typeof cv.hidePopover === "function") {
          try { if (cv.matches(":popover-open")) cv.hidePopover(); } catch (e) {}
        }
      }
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
        <p class="duel-lead">Galau milih antara dua prodi di UM? Bandingin langsung daya tampung 2026, keketatan 2025, perkiraan rapor &amp; UTBK, sampai tarif UKT-nya biar makin mantap pilih UM!</p>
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

    let prevMetrics = null;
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
      const uPctA = Math.round((uktMaxA / uMax) * 100);
      const uPctB = Math.round((uktMaxB / uMax) * 100);
      const sA = A.p.snbpEst || [82, 87], sB = B.p.snbpEst || [82, 87];
      const uA = A.p.utbkEst || [540, 595], uB = B.p.utbkEst || [540, 595];
      const pm = isUserAction && !reducedMotion() ? prevMetrics : null;

      const cardSide = (item, col, side) => `
        <div class="duel-card" style="--dc:${col}">
          <div class="duel-card__top">
            <span class="duel-side-tag">PRODI ${side}</span>
            <div class="duel-card__tags">
              ${item.p.akr ? `<span class="badge ${akrCls(item.p.akr)}">${esc(item.p.akr)}</span>` : ""}
              ${item.p.portfolio ? `<span class="badge badge--port">Portofolio</span>` : ""}
              <span class="duel-fac-tag">${esc(item.f.short)}</span>
            </div>
          </div>
          <h4>${esc(item.p.lvl)} ${esc(item.p.n)}</h4>
          <p class="duel-fac-name">${esc(item.f.name)}</p>
          <div class="duel-mini-q">
            <div><span>SNBP</span><strong data-roll="qSnbp${side}">${pm ? (side === "A" ? pm.qSnbpA : pm.qSnbpB) : item.p.cap.snbpBaru}</strong></div>
            <div><span>SNBT</span><strong data-roll="qSnbt${side}">${pm ? (side === "A" ? pm.qSnbtA : pm.qSnbtB) : item.p.cap.snbtBaru}</strong></div>
            <div><span>Mdr</span><strong data-roll="qMdr${side}">${pm ? (side === "A" ? pm.qMdrA : pm.qMdrB) : item.p.cap.mandiriBaru}</strong></div>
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
                <div class="duel-bar-lbl"><span>A · ${esc(A.p.n)}</span><strong data-roll="dtA">${pm ? pm.dtA : A.p.cap.dt} kursi</strong></div>
                <div class="duel-track"><span data-bar="dtA" style="width:${pm ? pm.dtPctA : dtPctA}%"></span></div>
              </div>
              <div class="duel-bar-item" style="--dc:${colB}">
                <div class="duel-bar-lbl"><span>B · ${esc(B.p.n)}</span><strong data-roll="dtB">${pm ? pm.dtB : B.p.cap.dt} kursi</strong></div>
                <div class="duel-track"><span data-bar="dtB" style="width:${pm ? pm.dtPctB : dtPctB}%"></span></div>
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
                <div class="duel-bar-lbl"><span>A · ${esc(A.p.n)}</span><strong data-roll="kA">${esc(oddsText(pm ? pm.kA : A.p.ketat))}</strong></div>
                <div class="duel-track"><span data-bar="kA" style="width:${pm ? pm.kPctA : kPctA}%"></span></div>
              </div>
              <div class="duel-bar-item" style="--dc:${colB}">
                <div class="duel-bar-lbl"><span>B · ${esc(B.p.n)}</span><strong data-roll="kB">${esc(oddsText(pm ? pm.kB : B.p.ketat))}</strong></div>
                <div class="duel-track"><span data-bar="kB" style="width:${pm ? pm.kPctB : kPctB}%"></span></div>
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
                <div class="duel-bar-lbl"><span>A · ${esc(A.p.n)}</span><strong data-roll="sA">${fmtDec(pm ? pm.sA[0] : sA[0])} – ${fmtDec(pm ? pm.sA[1] : sA[1])}</strong></div>
                <div class="duel-range"><span data-rbar="sA" style="${rangeStyle(pm ? pm.sA[0] : sA[0], pm ? pm.sA[1] : sA[1], 75, 100)}"></span></div>
              </div>
              <div class="duel-bar-item" style="--dc:${colB}">
                <div class="duel-bar-lbl"><span>B · ${esc(B.p.n)}</span><strong data-roll="sB">${fmtDec(pm ? pm.sB[0] : sB[0])} – ${fmtDec(pm ? pm.sB[1] : sB[1])}</strong></div>
                <div class="duel-range"><span data-rbar="sB" style="${rangeStyle(pm ? pm.sB[0] : sB[0], pm ? pm.sB[1] : sB[1], 75, 100)}"></span></div>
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
                <div class="duel-bar-lbl"><span>A · ${esc(A.p.n)}</span><strong data-roll="utA">${pm ? pm.uA[0] : uA[0]} – ${pm ? pm.uA[1] : uA[1]}</strong></div>
                <div class="duel-range"><span data-rbar="utA" style="${rangeStyle(pm ? pm.uA[0] : uA[0], pm ? pm.uA[1] : uA[1], 450, 800)}"></span></div>
              </div>
              <div class="duel-bar-item" style="--dc:${colB}">
                <div class="duel-bar-lbl"><span>B · ${esc(B.p.n)}</span><strong data-roll="utB">${pm ? pm.uB[0] : uB[0]} – ${pm ? pm.uB[1] : uB[1]}</strong></div>
                <div class="duel-range"><span data-rbar="utB" style="${rangeStyle(pm ? pm.uB[0] : uB[0], pm ? pm.uB[1] : uB[1], 450, 800)}"></span></div>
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
                <div class="duel-bar-lbl"><span data-roll="uA">A · UKT s.d. ${rpShort(pm ? pm.uAVal : uktMaxA)}</span><strong data-roll="ipiA">IPI ${rpShort(pm ? pm.ipiA[0] : A.p.ipi[0])} / ${rpShort(pm ? pm.ipiA[1] : A.p.ipi[1])}</strong></div>
                <div class="duel-track"><span data-bar="uA" style="width:${pm ? pm.uPctA : uPctA}%"></span></div>
              </div>
              <div class="duel-bar-item" style="--dc:${colB}">
                <div class="duel-bar-lbl"><span data-roll="uB">B · UKT s.d. ${rpShort(pm ? pm.uBVal : uktMaxB)}</span><strong data-roll="ipiB">IPI ${rpShort(pm ? pm.ipiB[0] : B.p.ipi[0])} / ${rpShort(pm ? pm.ipiB[1] : B.p.ipi[1])}</strong></div>
                <div class="duel-track"><span data-bar="uB" style="width:${pm ? pm.uPctB : uPctB}%"></span></div>
              </div>
            </div>
          </div>

          ${(A.p.snbpMapel || B.p.snbpMapel || A.p.portfolio || B.p.portfolio) ? `<div class="duel-row">
            <div class="duel-row__head">
              <div class="duel-row__title"><strong>Mapel Pendukung SNBP &amp; Portofolio</strong><small>Acuan Kepmendikbudristek 345/M/2022 &amp; SNPMB</small></div>
              <span class="duel-badge">SNBP / SNBT</span>
            </div>
            <div class="duel-careers">
              <div class="duel-career" style="--dc:${colA}"><span>A · ${esc(A.p.n)}</span><p>${esc(A.p.snbpMapel || "-")}${A.p.portfolio ? `<br><strong class="duel-port-flag">Wajib Portofolio: ${esc(A.p.portfolio)}</strong>` : ""}</p></div>
              <div class="duel-career" style="--dc:${colB}"><span>B · ${esc(B.p.n)}</span><p>${esc(B.p.snbpMapel || "-")}${B.p.portfolio ? `<br><strong class="duel-port-flag">Wajib Portofolio: ${esc(B.p.portfolio)}</strong>` : ""}</p></div>
            </div>
          </div>` : ""}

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

      if (pm) {
        /* Force reflow lalu geser semua bar & range pill dengan mulus */
        void board.offsetWidth;
        requestAnimationFrame(() => {
          const targets = { dtA: dtPctA, dtB: dtPctB, kA: kPctA, kB: kPctB, uA: uPctA, uB: uPctB };
          Object.entries(targets).forEach(([k, pct]) => {
            const sp = board.querySelector(`[data-bar="${k}"]`);
            if (sp) sp.style.width = pct + "%";
          });
          const ranges = {
            sA: rangeStyle(sA[0], sA[1], 75, 100),
            sB: rangeStyle(sB[0], sB[1], 75, 100),
            utA: rangeStyle(uA[0], uA[1], 450, 800),
            utB: rangeStyle(uB[0], uB[1], 450, 800),
          };
          Object.entries(ranges).forEach(([k, st]) => {
            const sp = board.querySelector(`[data-rbar="${k}"]`);
            if (sp) sp.setAttribute("style", st);
          });
        });
        window.animateNumber(board.querySelector('[data-roll="qSnbpA"]'), pm.qSnbpA, A.p.cap.snbpBaru, (v) => String(Math.round(v)), 520);
        window.animateNumber(board.querySelector('[data-roll="qSnbtA"]'), pm.qSnbtA, A.p.cap.snbtBaru, (v) => String(Math.round(v)), 540);
        window.animateNumber(board.querySelector('[data-roll="qMdrA"]'), pm.qMdrA, A.p.cap.mandiriBaru, (v) => String(Math.round(v)), 560);
        window.animateNumber(board.querySelector('[data-roll="qSnbpB"]'), pm.qSnbpB, B.p.cap.snbpBaru, (v) => String(Math.round(v)), 520);
        window.animateNumber(board.querySelector('[data-roll="qSnbtB"]'), pm.qSnbtB, B.p.cap.snbtBaru, (v) => String(Math.round(v)), 540);
        window.animateNumber(board.querySelector('[data-roll="qMdrB"]'), pm.qMdrB, B.p.cap.mandiriBaru, (v) => String(Math.round(v)), 560);

        window.animateNumber(board.querySelector('[data-roll="dtA"]'), pm.dtA, A.p.cap.dt, (v) => `${Math.round(v)} kursi`, 600);
        window.animateNumber(board.querySelector('[data-roll="dtB"]'), pm.dtB, B.p.cap.dt, (v) => `${Math.round(v)} kursi`, 600);
        window.animateNumber(board.querySelector('[data-roll="kA"]'), pm.kA, A.p.ketat, (v) => oddsText(Math.max(0.1, v)), 640);
        window.animateNumber(board.querySelector('[data-roll="kB"]'), pm.kB, B.p.ketat, (v) => oddsText(Math.max(0.1, v)), 640);
        window.animateRange(board.querySelector('[data-roll="sA"]'), pm.sA[0], pm.sA[1], sA[0], sA[1], (lo, hi) => `${fmtDec(lo)} – ${fmtDec(hi)}`, 620);
        window.animateRange(board.querySelector('[data-roll="sB"]'), pm.sB[0], pm.sB[1], sB[0], sB[1], (lo, hi) => `${fmtDec(lo)} – ${fmtDec(hi)}`, 620);
        window.animateRange(board.querySelector('[data-roll="utA"]'), pm.uA[0], pm.uA[1], uA[0], uA[1], (lo, hi) => `${Math.round(lo)} – ${Math.round(hi)}`, 640);
        window.animateRange(board.querySelector('[data-roll="utB"]'), pm.uB[0], pm.uB[1], uB[0], uB[1], (lo, hi) => `${Math.round(lo)} – ${Math.round(hi)}`, 640);
        window.animateNumber(board.querySelector('[data-roll="uA"]'), pm.uAVal, uktMaxA, (v) => `A · UKT s.d. ${rpShort(v)}`, 650);
        window.animateNumber(board.querySelector('[data-roll="uB"]'), pm.uBVal, uktMaxB, (v) => `B · UKT s.d. ${rpShort(v)}`, 650);
        window.animateRange(board.querySelector('[data-roll="ipiA"]'), pm.ipiA[0], pm.ipiA[1], A.p.ipi[0], A.p.ipi[1], (a, b) => `IPI ${rpShort(a)} / ${rpShort(b)}`, 660);
        window.animateRange(board.querySelector('[data-roll="ipiB"]'), pm.ipiB[0], pm.ipiB[1], B.p.ipi[0], B.p.ipi[1], (a, b) => `IPI ${rpShort(a)} / ${rpShort(b)}`, 660);
      }
      prevMetrics = {
        dtA: A.p.cap.dt, dtB: B.p.cap.dt,
        kA: A.p.ketat, kB: B.p.ketat,
        uAVal: uktMaxA, uBVal: uktMaxB,
        sA: sA.slice(), sB: sB.slice(),
        uA: uA.slice(), uB: uB.slice(),
        ipiA: A.p.ipi.slice(), ipiB: B.p.ipi.slice(),
        qSnbpA: A.p.cap.snbpBaru, qSnbtA: A.p.cap.snbtBaru, qMdrA: A.p.cap.mandiriBaru,
        qSnbpB: B.p.cap.snbpBaru, qSnbtB: B.p.cap.snbtBaru, qMdrB: B.p.cap.mandiriBaru,
        dtPctA, dtPctB, kPctA, kPctB, uPctA, uPctB,
      };

      syncPresetState();
      if (window.UMWishlist) window.UMWishlist.syncButtons(board);
      if (isUserAction) {
        if (window.UMSfx) window.UMSfx.pop();
        trackEvent("prodi_compare", { a: A.p.n, b: B.p.n });
      }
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
      const hitA = byId(idA);
      selA.value = hitA.p.id;
      selB.value = byId(idB).p.id;
      root.classList.add("is-duel-live");
      renderBoard(true);
      root.scrollIntoView({ behavior: "smooth", block: "start" });
      if (window.notifyCakra) window.notifyCakra("Siap! Yuk bandingkan langsung 2 prodi incaranmu!", hitA.f);
    };

    window.compareProdiWith = (idA) => {
      const hitA = byId(idA);
      let pickB = selB.value && selB.value !== hitA.p.id ? byId(selB.value) : null;
      if (!pickB || pickB.p.id === hitA.p.id) {
        const sameTag = all.find((x) => x.p.id !== hitA.p.id && (x.p.tags || []).some((t) => (hitA.p.tags || []).includes(t)));
        pickB = sameTag || all.find((x) => x.p.id !== hitA.p.id) || hitA;
      }
      window.compareProdiPair(hitA.p.id, pickB.p.id);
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
     4B. CEK PELUANG CERDAS: INPUT NILAI PER MAPEL (SNBP) & 7 SUBTES (UTBK)
     ========================================================== */
  function setupScoreFinder() {
    const teaser = $("#score-finder");
    const dlg = $("#finder-dialog");
    if (!teaser || !dlg || typeof FACULTIES === "undefined") return;

    const STORAGE_KEY = "um_expo_scores_v2";
    const all = [];
    FACULTIES.forEach((f) => f.prodi.forEach((p) => all.push({ f, p })));
    const interests = typeof INTERESTS !== "undefined" ? INTERESTS : [];
    const fmtDec = (n) => Number(n).toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const akrCls = (a) => /^(Unggul|A)$/i.test(a) ? "badge--akr-top" : /Baik Sekali/i.test(a) ? "badge--akr-high" : /^(Baik|B|Terakreditasi)$/i.test(a) ? "badge--akr-mid" : "badge--akr-new";

    /* Daftar Mata Pelajaran Rapor SNBP (Umum & Pilihan Kurikulum Merdeka / K13 / SMK) */
    const SNBP_SUBJECTS = [
      { id: "bind",     label: "Bahasa Indonesia",       short: "B. Indonesia", group: "core", ph: "88" },
      { id: "bing",     label: "Bahasa Inggris",         short: "B. Inggris",   group: "core", ph: "87" },
      { id: "mat",      label: "Matematika (Wajib)",     short: "Matematika",   group: "core", ph: "86" },
      { id: "ppkn",     label: "Pendidikan Pancasila",   short: "PPKn",         group: "core", ph: "89" },
      { id: "sej",      label: "Sejarah",                short: "Sejarah",      group: "core", ph: "86" },
      { id: "seni",     label: "Seni Budaya",            short: "Seni Budaya",  group: "core", ph: "88" },
      { id: "pjok",     label: "PJOK",                   short: "PJOK",         group: "core", ph: "89" },
      { id: "prakarya", label: "Prakarya / Kejuruan",    short: "Prakarya",     group: "core", ph: "88" },

      { id: "mat_lanj", label: "Matematika Lanjut",      short: "Mat. Lanjut",  group: "elective", ph: "85" },
      { id: "fis",      label: "Fisika",                 short: "Fisika",       group: "elective", ph: "85" },
      { id: "kim",      label: "Kimia",                  short: "Kimia",        group: "elective", ph: "86" },
      { id: "bio",      label: "Biologi",                short: "Biologi",      group: "elective", ph: "88" },
      { id: "inf",      label: "Informatika",            short: "Informatika",  group: "elective", ph: "89" },
      { id: "eko",      label: "Ekonomi",                short: "Ekonomi",      group: "elective", ph: "87" },
      { id: "sos",      label: "Sosiologi",              short: "Sosiologi",    group: "elective", ph: "88" },
      { id: "geo",      label: "Geografi",               short: "Geografi",     group: "elective", ph: "87" },
      { id: "b_asing",  label: "B. Asing (Arab/Jerman/Mandarin)", short: "B. Asing", group: "elective", ph: "86" },
    ];
    const SUBJ_MAP = new Map(SNBP_SUBJECTS.map((s) => [s.id, s]));

    /* 7 Subtes Resmi UTBK-SNBT (SNPMB) */
    const UTBK_SUBTESTS = [
      { id: "pu",  code: "PU",  label: "Penalaran Umum",                 group: "tps", ph: "620" },
      { id: "ppu", code: "PPU", label: "Pengetahuan & Pemahaman Umum",   group: "tps", ph: "605" },
      { id: "pbm", code: "PBM", label: "Pemahaman Bacaan & Menulis",     group: "tps", ph: "610" },
      { id: "pk",  code: "PK",  label: "Pengetahuan Kuantitatif",        group: "tps", ph: "615" },
      { id: "lbi", code: "LBI", label: "Literasi Bahasa Indonesia",      group: "lit", ph: "635" },
      { id: "lbe", code: "LBE", label: "Literasi Bahasa Inggris",        group: "lit", ph: "610" },
      { id: "pm",  code: "PM",  label: "Penalaran Matematika",           group: "lit", ph: "625" },
    ];
    const UTBK_MAP = new Map(UTBK_SUBTESTS.map((s) => [s.id, s]));

    /* Preset Contoh Cepat agar pengunjung bisa langsung mencoba atau mengedit */
    const SNBP_PRESETS = {
      ipa: { bind: 88, bing: 87, mat: 89, ppkn: 88, sej: 85, seni: 86, pjok: 88, prakarya: 87, mat_lanj: 88, fis: 87, kim: 89, bio: 91, inf: 88 },
      ips: { bind: 90, bing: 89, mat: 86, ppkn: 90, sej: 89, seni: 87, pjok: 88, prakarya: 87, eko: 91, sos: 92, geo: 88 },
      bahasa: { bind: 92, bing: 93, mat: 84, ppkn: 89, sej: 88, seni: 92, pjok: 87, prakarya: 88, sos: 89, b_asing: 90 },
      vokasi: { bind: 87, bing: 86, mat: 87, ppkn: 88, sej: 85, seni: 89, pjok: 88, prakarya: 92, inf: 90, fis: 87 },
    };
    const UTBK_PRESETS = {
      saintek: { pu: 635, ppu: 595, pbm: 600, pk: 665, lbi: 625, lbe: 615, pm: 675 },
      soshum:  { pu: 640, ppu: 645, pbm: 655, pk: 585, lbi: 670, lbe: 660, pm: 590 },
      seimbang:{ pu: 620, ppu: 615, pbm: 620, pk: 615, lbi: 630, lbe: 620, pm: 615 },
    };

    /* Parser resmi teks Mapel Pendukung (Kepmendikbudristek 345/M/2022) -> slot AND/OR */
    const mapTokenToId = (raw) => {
      const t = String(raw || "").trim().toLowerCase();
      if (!t) return null;
      if (t.includes("matematika tingkat lanjut")) return "mat_lanj";
      if (t.includes("matematika")) return "mat";
      if (t.includes("bahasa indonesia")) return "bind";
      if (t.includes("bahasa inggris")) return "bing";
      if (t.includes("pancasila") || t.includes("ppkn")) return "ppkn";
      if (t.includes("sejarah")) return "sej";
      if (t.includes("seni")) return "seni";
      if (t.includes("pjok")) return "pjok";
      if (t.includes("prakarya")) return "prakarya";
      if (t.includes("fisika")) return "fis";
      if (t.includes("kimia")) return "kim";
      if (t.includes("biologi")) return "bio";
      if (t.includes("informatika")) return "inf";
      if (t.includes("ekonomi")) return "eko";
      if (t.includes("sosiologi")) return "sos";
      if (t.includes("geografi")) return "geo";
      if (t.includes("arab") || t.includes("jerman") || t.includes("mandarin")) return "b_asing";
      return null;
    };

    const parseMapelSlots = (str) => {
      if (!str) return [];
      return String(str).split("&").map((part) => {
        const alts = part
          .replace(/,\s*atau\s+/gi, "/")
          .replace(/\s+atau\s+/gi, "/")
          .replace(/,\s*/g, "/")
          .split("/")
          .map(mapTokenToId)
          .filter(Boolean);
        return [...new Set(alts)];
      }).filter((arr) => arr.length > 0);
    };

    /* Pemetaan 2 Subtes Kunci UTBK yang paling berpengaruh sesuai karakter prodi */
    const getUtbkKeySubtests = (f, p) => {
      const id = p.id || "";
      const tags = p.tags || [];
      if (/inggris|jerman|mandarin|pariwisata/.test(id)) return ["lbe", "ppu"];
      if (/bahasa|sastra|perpustakaan-digital|perpustakaan/.test(id) && !/digital/.test(id)) return ["lbi", "pbm"];
      if (/kedokteran|keperawatan|kebidanan|gizi|kesehatan-masyarakat/.test(id) || tags.includes("kesehatan")) return ["pu", "pm"];
      if (/psikologi|bimbingan-dan-konseling/.test(id)) return ["pu", "lbi"];
      if (/hukum|komunikasi|sosiologi|sejarah|pancasila|ips/.test(id)) return ["lbi", "pu"];
      if (/aktuaria|matematika|informatika|fisika|kimia|bioteknologi|teknik|rekayasa|arsitektur/.test(id) || tags.includes("teknologi") || tags.includes("sains")) return ["pm", "pk"];
      if (tags.includes("bisnis")) return ["pk", "pu"];
      if (tags.includes("seni") || tags.includes("olahraga")) return ["pu", "ppu"];
      return ["lbi", "pu"];
    };

    all.forEach((item) => {
      item.slots = parseMapelSlots(item.p.snbpMapel);
      item.utbkKeys = getUtbkKeySubtests(item.f, item.p);
    });

    /* State utama + persistensi localStorage agar tidak perlu input ulang */
    const loadSaved = () => {
      try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
        if (raw && typeof raw === "object") return raw;
      } catch (_) {}
      return null;
    };
    const saved = loadSaved();
    let mode = "snbp";
    let stepView = "input"; /* "input" | "results" */
    let inputKind = "detail"; /* "detail" (1-1 per mapel/subtes) | "quick" (slider cepat) */
    let snbpScores = (saved && saved.snbpScores && typeof saved.snbpScores === "object") ? { ...saved.snbpScores } : {};
    let utbkScores = (saved && saved.utbkScores && typeof saved.utbkScores === "object") ? { ...saved.utbkScores } : {};
    let snbpQuick = (saved && typeof saved.snbpQuick === "number") ? saved.snbpQuick : 87.5;
    let utbkQuick = (saved && typeof saved.utbkQuick === "number") ? saved.utbkQuick : 615;
    let onlyMatchedMapel = true;
    let tag = "all";
    let zone = "aman";
    let mounted = false;

    const persist = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ snbpScores, utbkScores, snbpQuick, utbkQuick }));
      } catch (_) {}
      window.dispatchEvent(new CustomEvent("um:profile-updated"));
    };

    /* Kartu ringkas di halaman Jurusan */
    teaser.innerHTML = `
      <div class="finder-teaser__copy">
        <span class="finder-teaser__pill">Analisis Nilai · 80 Prodi UM</span>
        <h3>Cek Jurusan UM dari Nilai Rapor per Mapel &amp; 7 Subtes UTBK</h3>
        <p>Isi nilai rapormu satu per satu untuk menghitung rata-rata otomatis sekaligus mencocokkan mapel pendukung tiap prodi, atau masukkan 7 skor subtes UTBK-SNBT!</p>
      </div>
      <div class="finder-teaser__acts">
        <button type="button" class="btn btn--accent" data-open-finder="snbp">Hitung &amp; Cek Peluang →</button>
      </div>`;

    /* Helper numerik & ringkasan profil user (abaikan angka 1 digit saat user masih mengetik) */
    const getFilledEntries = (obj, list, minVal, maxVal) =>
      list.map((meta) => {
        const v = Number(obj[meta.id]);
        return (obj[meta.id] !== "" && obj[meta.id] != null && Number.isFinite(v) && v >= minVal && v <= maxVal) ? { ...meta, val: v } : null;
      }).filter(Boolean);

    const summarizeSnbp = () => {
      if (inputKind === "quick") {
        return { ready: true, avg: snbpQuick, count: 0, electivesCount: 0, top3: [], isQuick: true };
      }
      const filled = getFilledEntries(snbpScores, SNBP_SUBJECTS, 40, 100);
      const electives = filled.filter((x) => x.group === "elective");
      if (!filled.length) return { ready: false, avg: 0, count: 0, electivesCount: 0, top3: [], isQuick: false };
      const avg = filled.reduce((s, x) => s + x.val, 0) / filled.length;
      const top3 = filled.slice().sort((a, b) => b.val - a.val).slice(0, 3);
      return { ready: filled.length >= 3, avg, count: filled.length, electivesCount: electives.length, top3, isQuick: false };
    };

    const summarizeUtbk = () => {
      if (inputKind === "quick") {
        return { ready: true, avg: utbkQuick, count: 0, top2: [], strengthNote: "", isQuick: true };
      }
      const filled = getFilledEntries(utbkScores, UTBK_SUBTESTS, 100, 1000);
      if (!filled.length) return { ready: false, avg: 0, count: 0, top2: [], strengthNote: "", isQuick: false };
      const avg = filled.reduce((s, x) => s + x.val, 0) / filled.length;
      const top2 = filled.slice().sort((a, b) => b.val - a.val).slice(0, 2);
      const quantArr = [utbkScores.pk, utbkScores.pm].map(Number).filter((v) => Number.isFinite(v) && v >= 100 && v <= 1000);
      const litArr = [utbkScores.lbi, utbkScores.lbe, utbkScores.pbm, utbkScores.ppu].map(Number).filter((v) => Number.isFinite(v) && v >= 100 && v <= 1000);
      let strengthNote = "Profil skor seimbang di semua bidang.";
      if (quantArr.length && litArr.length) {
        const qAvg = quantArr.reduce((a, b) => a + b, 0) / quantArr.length;
        const lAvg = litArr.reduce((a, b) => a + b, 0) / litArr.length;
        if (qAvg - lAvg >= 22) strengthNote = "Kuat di Kuantitatif & Matematika (unggul untuk Teknik, MIPA, Bisnis).";
        else if (lAvg - qAvg >= 22) strengthNote = "Kuat di Literasi & Verbal (unggul untuk Bahasa, Hukum, Sosial, Pendidikan).";
      }
      return { ready: filled.length >= 3, avg, count: filled.length, top2, strengthNote, isQuick: false };
    };

    /* Evaluasi 1 prodi terhadap nilai detail user */
    const evaluateProdi = (item, summary) => {
      const est = mode === "snbp" ? (item.p.snbpEst || [82, 87]) : (item.p.utbkEst || [540, 595]);
      const [lo, hi] = est;
      const safeLine = lo + (hi - lo) * 0.62;
      const margin = mode === "snbp" ? 1.5 : 22;

      if (mode === "snbp") {
        if (summary.isQuick) {
          const score = summary.avg;
          const z = score >= safeLine ? "aman" : score >= lo - margin ? "kompetitif" : "tantangan";
          return { z, est, score, matchLevel: "quick", slotDetails: [], supportAvg: null, missingLabels: [], dist: Math.abs(score - hi) };
        }
        const slots = item.slots || [];
        let matched = 0;
        let softFallback = 0;
        const slotDetails = [];
        const missingLabels = [];
        const slotVals = [];

        slots.forEach((alts) => {
          let bestId = null;
          let bestVal = -1;
          alts.forEach((sid) => {
            const v = Number(snbpScores[sid]);
            if (snbpScores[sid] !== "" && snbpScores[sid] != null && Number.isFinite(v) && v >= 40 && v <= 100 && v > bestVal) {
              bestVal = v;
              bestId = sid;
            }
          });
          if (bestId) {
            matched++;
            slotVals.push(bestVal);
            const meta = SUBJ_MAP.get(bestId);
            slotDetails.push({ label: meta ? meta.short : bestId, val: bestVal, ok: true });
          } else if (alts.includes("mat_lanj") && Number(snbpScores.mat) >= 40) {
            /* Siswa belum isi Mat. Lanjut tapi ada Mat. Wajib -> jadikan estimasi lunak agar tetap informatif */
            softFallback++;
            const mv = Number(snbpScores.mat);
            slotVals.push(Math.max(60, mv - 3.0));
            slotDetails.push({ label: "Mat. Lanjut (belum diisi)", val: null, ok: false });
            missingLabels.push("Mat. Lanjut");
          } else {
            const names = alts.map((sid) => (SUBJ_MAP.get(sid) ? SUBJ_MAP.get(sid).short : sid)).join("/");
            slotDetails.push({ label: names, val: null, ok: false });
            missingLabels.push(names);
          }
        });

        const totalSlots = slots.length || 1;
        const matchLevel = matched === totalSlots ? "full" : (matched > 0 || softFallback > 0) ? "partial" : "none";
        const filledSlotScores = slotDetails.filter((d) => d.ok).map((d) => d.val);
        const supportAvg = filledSlotScores.length ? (filledSlotScores.reduce((a, b) => a + b, 0) / filledSlotScores.length) : null;

        /* Rumus SNBP: 55% rata-rata seluruh rapor + 45% rata-rata mapel pendukung (atau penalti jika mapel pendukung belum diambil) */
        let effSupport;
        if (matchLevel === "full") {
          effSupport = slotVals.reduce((a, b) => a + b, 0) / slotVals.length;
        } else if (matchLevel === "partial") {
          const penaltyVal = Math.max(60, summary.avg - 4.5);
          const allVals = slotVals.slice();
          while (allVals.length < totalSlots) allVals.push(penaltyVal);
          effSupport = allVals.reduce((a, b) => a + b, 0) / allVals.length;
        } else {
          effSupport = Math.max(60, summary.avg - 6.0);
        }

        const score = summary.avg * 0.55 + effSupport * 0.45;
        const z = score >= safeLine ? "aman" : score >= lo - margin ? "kompetitif" : "tantangan";
        return {
          z, est, score, matchLevel, slotDetails, supportAvg, missingLabels,
          rankScore: (matchLevel === "full" ? 200 : matchLevel === "partial" ? 100 : 0) + (score - lo) * 3 - item.p.ketat * 0.12,
          dist: Math.abs(score - (lo + hi) / 2),
        };
      } else {
        /* Mode UTBK */
        if (summary.isQuick) {
          const score = summary.avg;
          const z = score >= safeLine ? "aman" : score >= lo - margin ? "kompetitif" : "tantangan";
          return { z, est, score, delta: 0, keyDetails: [], matchLevel: "quick", rankScore: score - lo, dist: Math.abs(score - (lo + hi) / 2) };
        }
        const keyDetails = (item.utbkKeys || []).map((kid) => {
          const meta = UTBK_MAP.get(kid);
          const v = Number(utbkScores[kid]);
          const ok = utbkScores[kid] !== "" && utbkScores[kid] != null && Number.isFinite(v) && v >= 100 && v <= 1000;
          return { code: meta ? meta.code : kid.toUpperCase(), label: meta ? meta.label : kid, val: ok ? v : null, ok };
        });
        const filledKeys = keyDetails.filter((k) => k.ok).map((k) => k.val);
        const keyAvg = filledKeys.length ? filledKeys.reduce((a, b) => a + b, 0) / filledKeys.length : summary.avg;
        const score = Math.round(summary.avg * 0.72 + keyAvg * 0.28);
        const delta = Math.round(score - summary.avg);
        const z = score >= safeLine ? "aman" : score >= lo - margin ? "kompetitif" : "tantangan";
        return {
          z, est, score, delta, keyDetails, matchLevel: "full",
          rankScore: (score - lo) + delta * 0.6,
          dist: Math.abs(score - (lo + hi) / 2),
        };
      }
    };

    const computeBuckets = () => {
      const summary = mode === "snbp" ? summarizeSnbp() : summarizeUtbk();
      const buckets = { aman: [], kompetitif: [], tantangan: [] };
      if (!summary.ready) return { summary, buckets, totalMatched: 0, totalAll: all.length };

      let base = tag === "all" ? all : all.filter((x) => x.p.tags && x.p.tags.includes(tag));
      const evaluated = base.map((item) => ({ ...item, ...evaluateProdi(item, summary) }));
      const matchedCount = evaluated.filter((x) => x.matchLevel === "full").length;

      let displayList = evaluated;
      if (mode === "snbp" && !summary.isQuick && onlyMatchedMapel && matchedCount > 0) {
        displayList = evaluated.filter((x) => x.matchLevel === "full");
      }

      displayList.forEach((x) => buckets[x.z].push(x));

      const sortBest = (a, b) => {
        if (b.rankScore !== a.rankScore) return b.rankScore - a.rankScore;
        return a.p.ketat - b.p.ketat;
      };
      buckets.aman.sort(sortBest);
      buckets.kompetitif.sort(sortBest);
      buckets.tantangan.sort((a, b) => a.dist - b.dist);

      return { summary, buckets, totalMatched: matchedCount, totalAll: evaluated.length };
    };

    let bodyEl, footEl;

    const syncHeaderControls = () => {
      dlg.querySelectorAll("[data-fmode]").forEach((b) => {
        const on = b.dataset.fmode === mode;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      dlg.querySelectorAll("[data-fstep]").forEach((b) => {
        const on = b.dataset.fstep === stepView;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
    };

    /* Update live ringkasan & tombol CTA tanpa merusak fokus input yang sedang diketik */
    const updateLiveSummary = () => {
      const { summary, buckets, totalMatched } = computeBuckets();
      const avgOut = $("#f-live-avg", dlg);
      const subOut = $("#f-live-sub", dlg);
      const topOut = $("#f-live-top", dlg);
      const goBtn = $("#f-go-results", dlg);
      const resBadge = $("#f-res-tab-cnt", dlg);

      if (resBadge) {
        resBadge.textContent = summary.ready ? String(buckets.aman.length + buckets.kompetitif.length) : "–";
      }

      if (avgOut) {
        if (!summary.count && !summary.isQuick) avgOut.textContent = "—";
        else avgOut.textContent = mode === "snbp" ? fmtDec(summary.avg) : String(Math.round(summary.avg));
      }

      if (subOut) {
        if (summary.isQuick) {
          subOut.textContent = mode === "snbp" ? "Mode rata-rata cepat (skala 78–96)" : "Mode rata-rata cepat (skala 480–740)";
        } else if (!summary.count) {
          subOut.textContent = mode === "snbp"
            ? "Isi min. 3 nilai mapel (atau pakai contoh cepat di bawah)"
            : "Isi min. 3 skor subtes UTBK (skala 200–1000)";
        } else if (!summary.ready) {
          subOut.textContent = `Baru ${summary.count} terisi · isi ${3 - summary.count} lagi agar akurat`;
        } else if (mode === "snbp") {
          subOut.textContent = `Rata-rata dari ${summary.count} mapel · ${totalMatched} prodi cocok mapelmu`;
        } else {
          subOut.textContent = `Rata-rata dari ${summary.count}/7 subtes · ${summary.strengthNote}`;
        }
      }

      if (topOut) {
        if (mode === "snbp" && summary.top3 && summary.top3.length) {
          topOut.hidden = false;
          topOut.innerHTML = `<span class="f-sum__top-lbl">Terkuat:</span>` +
            summary.top3.map((x) => `<span class="f-sum__pill">${esc(x.short)} <b>${fmtDec(x.val)}</b></span>`).join("");
        } else if (mode === "utbk" && summary.top2 && summary.top2.length) {
          topOut.hidden = false;
          topOut.innerHTML = `<span class="f-sum__top-lbl">Subtes Terkuat:</span>` +
            summary.top2.map((x) => `<span class="f-sum__pill">${esc(x.code)} <b>${Math.round(x.val)}</b></span>`).join("");
        } else {
          topOut.hidden = true;
          topOut.innerHTML = "";
        }
      }

      if (goBtn) {
        goBtn.disabled = !summary.ready;
        if (!summary.ready) {
          goBtn.textContent = mode === "snbp" ? "Isi Min. 3 Mapel untuk Cek Rekomendasi" : "Isi Min. 3 Subtes untuk Cek Rekomendasi";
        } else {
          const amanN = buckets.aman.length;
          const kompN = buckets.kompetitif.length;
          goBtn.textContent = amanN > 0
            ? `Lihat Rekomendasi Prodi (${amanN} Aman · ${kompN} Kompetitif) →`
            : `Lihat Rekomendasi Prodi (${kompN} Kompetitif) →`;
        }
      }
    };

    const renderInputView = () => {
      const isSnbp = mode === "snbp";
      const renderScoreInput = (s, valObj, isUtbk) => {
        const raw = valObj[s.id];
        const valStr = raw !== undefined && raw !== null && raw !== "" ? String(raw) : "";
        return `
          <label class="f-inp-card ${valStr ? "is-filled" : ""}" for="fi-${s.id}">
            <span class="f-inp-card__lbl">
              ${isUtbk ? `<em class="f-inp-card__code">${esc(s.code)}</em>` : ""}
              <span>${esc(s.label)}</span>
            </span>
            <input
              id="fi-${s.id}"
              class="f-inp-card__num"
              type="number"
              inputmode="${isUtbk ? "numeric" : "decimal"}"
              min="${isUtbk ? 200 : 50}"
              max="${isUtbk ? 1000 : 100}"
              step="${isUtbk ? 1 : 0.1}"
              placeholder="${s.ph}"
              value="${esc(valStr)}"
              data-score-id="${s.id}"
              autocomplete="off"
            >
          </label>`;
      };

      const quickBlock = () => {
        const min = isSnbp ? 78 : 480;
        const max = isSnbp ? 96 : 740;
        const step = isSnbp ? 0.5 : 5;
        const cur = isSnbp ? snbpQuick : utbkQuick;
        const pct = ((cur - min) / (max - min)) * 100;
        return `
          <div class="finder-ctrl">
            <div class="finder-slider-row">
              <div class="finder-slider-lbl">
                <label for="finder-range">${isSnbp ? "Rata-rata Rapor Cepat (Semester 1–5)" : "Perkiraan Rata-rata Skor UTBK"}</label>
                <small>${isSnbp ? "Skala 78,0 – 96,0 (tanpa analisis mapel pendukung)" : "Skala 480 – 740 (tanpa bobot per subtes)"}</small>
              </div>
              <output class="finder-val" id="finder-quick-val">${isSnbp ? fmtDec(cur) : String(cur)}</output>
            </div>
            <input type="range" class="finder-range" id="finder-range" min="${min}" max="${max}" step="${step}" value="${cur}" style="--fpct:${pct.toFixed(1)}%">
            <div class="finder-ticks" aria-hidden="true">
              ${isSnbp ? "<span>78</span><span>84</span><span>90</span><span>96</span>" : "<span>480</span><span>565</span><span>650</span><span>740</span>"}
            </div>
          </div>`;
      };

      const detailBlock = isSnbp ? `
        <div class="f-presets" role="group" aria-label="Contoh isi cepat nilai rapor">
          <span class="f-presets__lbl">Isi contoh cepat:</span>
          <button type="button" class="f-preset" data-preset="ipa">Profil IPA</button>
          <button type="button" class="f-preset" data-preset="ips">Profil IPS</button>
          <button type="button" class="f-preset" data-preset="bahasa">Bahasa/Seni</button>
          <button type="button" class="f-preset" data-preset="vokasi">SMK/Vokasi</button>
          <button type="button" class="f-preset f-preset--clear" data-preset="clear">Kosongkan</button>
        </div>
        <div class="f-group">
          <div class="f-group__head">
            <h4>Mapel Umum (Rapor Sem. 1–5)</h4>
            <small>Skala 50–100 · kosongkan bila tidak ada</small>
          </div>
          <div class="f-inp-grid">
            ${SNBP_SUBJECTS.filter((s) => s.group === "core").map((s) => renderScoreInput(s, snbpScores, false)).join("")}
          </div>
        </div>
        <div class="f-group">
          <div class="f-group__head">
            <h4>Mapel Pilihan / Peminatanmu</h4>
            <small>Isi mapel yang kamu ambil saja untuk cek kecocokan prodi</small>
          </div>
          <div class="f-inp-grid">
            ${SNBP_SUBJECTS.filter((s) => s.group === "elective").map((s) => renderScoreInput(s, snbpScores, false)).join("")}
          </div>
        </div>` : `
        <div class="f-presets" role="group" aria-label="Contoh isi cepat skor 7 subtes UTBK">
          <span class="f-presets__lbl">Isi contoh cepat:</span>
          <button type="button" class="f-preset" data-preset="saintek">Kuat Kuantitatif</button>
          <button type="button" class="f-preset" data-preset="soshum">Kuat Literasi</button>
          <button type="button" class="f-preset" data-preset="seimbang">Seimbang</button>
          <button type="button" class="f-preset f-preset--clear" data-preset="clear">Kosongkan</button>
        </div>
        <div class="f-group">
          <div class="f-group__head">
            <h4>Tes Potensi Skolastik (TPS · 4 Subtes)</h4>
            <small>Skala 200–1000 sesuai sertifikat / tryout UTBK</small>
          </div>
          <div class="f-inp-grid f-inp-grid--utbk">
            ${UTBK_SUBTESTS.filter((s) => s.group === "tps").map((s) => renderScoreInput(s, utbkScores, true)).join("")}
          </div>
        </div>
        <div class="f-group">
          <div class="f-group__head">
            <h4>Literasi &amp; Penalaran Matematika (3 Subtes)</h4>
            <small>Subtes kunci menentukan bobot kecocokan bidang prodi</small>
          </div>
          <div class="f-inp-grid f-inp-grid--utbk">
            ${UTBK_SUBTESTS.filter((s) => s.group === "lit").map((s) => renderScoreInput(s, utbkScores, true)).join("")}
          </div>
        </div>`;

      bodyEl.innerHTML = `
        <div class="f-summary">
          <div class="f-summary__main">
            <div>
              <span class="f-summary__kicker">${isSnbp ? "Rata-rata Rapor Otomatis" : "Rata-rata 7 Subtes UTBK"}</span>
              <p class="f-summary__sub" id="f-live-sub"></p>
            </div>
            <output class="finder-val f-summary__val" id="f-live-avg">—</output>
          </div>
          <div class="f-summary__top" id="f-live-top" hidden></div>
        </div>
        <div class="f-kind-row">
          <div class="f-kind-seg" role="tablist" aria-label="Cara memasukkan nilai">
            <button type="button" class="f-kind-btn ${inputKind === "detail" ? "is-active" : ""}" data-fkind="detail">${isSnbp ? "Isi per Mapel (Akurat)" : "Isi 7 Subtes (Akurat)"}</button>
            <button type="button" class="f-kind-btn ${inputKind === "quick" ? "is-active" : ""}" data-fkind="quick">Geser Rata-rata Cepat</button>
          </div>
        </div>
        ${inputKind === "detail" ? detailBlock : quickBlock()}
        <p class="small finder-note"><strong>Tips:</strong> Nilai tersimpan otomatis di perangkatmu saja (tidak dikirim ke server mana pun). Rumus SNBP memadukan <strong>55% rata-rata rapor + 45% mapel pendukung resmi</strong> prodi.</p>`;

      footEl.hidden = false;
      footEl.innerHTML = `<button type="button" class="btn btn--accent f-go-btn" id="f-go-results"></button>`;

      /* Wire input listeners */
      if (inputKind === "detail") {
        bodyEl.querySelectorAll("[data-score-id]").forEach((inp) => {
          inp.addEventListener("input", () => {
            const sid = inp.dataset.scoreId;
            const raw = inp.value.trim();
            const card = inp.closest(".f-inp-card");
            if (raw === "") {
              if (isSnbp) delete snbpScores[sid]; else delete utbkScores[sid];
              if (card) card.classList.remove("is-filled");
            } else {
              let num = Number(raw.replace(",", "."));
              if (Number.isFinite(num)) {
                const hi = isSnbp ? 100 : 1000;
                if (num > hi) { num = hi; inp.value = String(hi); }
                if (isSnbp) snbpScores[sid] = num; else utbkScores[sid] = num;
                if (card) card.classList.add("is-filled");
              }
            }
            persist();
            updateLiveSummary();
          });
        });
      } else {
        const range = $("#finder-range", bodyEl);
        const qVal = $("#finder-quick-val", bodyEl);
        if (range) {
          range.addEventListener("input", () => {
            const v = Number(range.value);
            if (isSnbp) snbpQuick = v; else utbkQuick = v;
            const pct = ((v - Number(range.min)) / (Number(range.max) - Number(range.min))) * 100;
            range.style.setProperty("--fpct", pct.toFixed(1) + "%");
            if (qVal) qVal.textContent = isSnbp ? fmtDec(v) : String(v);
            persist();
            updateLiveSummary();
          });
        }
      }

      updateLiveSummary();
    };

    const renderResultsView = () => {
      const isSnbp = mode === "snbp";
      const { summary, buckets, totalMatched } = computeBuckets();
      const resBadge = $("#f-res-tab-cnt", dlg);
      if (resBadge) resBadge.textContent = summary.ready ? String(buckets.aman.length + buckets.kompetitif.length) : "–";

      if (!summary.ready) {
        bodyEl.innerHTML = `
          <div class="f-empty-box">
            <h4>Belum cukup nilai untuk dianalisis</h4>
            <p>${isSnbp ? "Isi minimal 3 nilai mata pelajaran rapormu dulu agar sistem bisa menghitung rata-rata dan mencocokkan mapel pendukung tiap prodi UM." : "Isi minimal 3 skor subtes UTBK-mu dulu agar sistem bisa menghitung rata-rata dan rekomendasi prodi UM."}</p>
            <button type="button" class="btn btn--accent" data-fstep="input">← Isi Nilai Sekarang</button>
          </div>`;
        footEl.hidden = true;
        footEl.innerHTML = "";
        return;
      }

      let curList = buckets[zone] || [];
      if (!curList.length) {
        const fallback = ["aman", "kompetitif", "tantangan"].find((k) => buckets[k].length);
        if (fallback) { zone = fallback; curList = buckets[zone]; }
      }

      const zMeta = {
        aman: { lbl: "Peluang Aman", cls: "finder-tag--aman" },
        kompetitif: { lbl: "Kompetitif", cls: "finder-tag--komp" },
        tantangan: { lbl: "Tantangan", cls: "finder-tag--tant" },
      }[zone];

      const topSummaryTxt = isSnbp
        ? (summary.isQuick
          ? `Rata-rata Cepat: <b>${fmtDec(summary.avg)}</b>`
          : `Rata-rata Rapor: <b>${fmtDec(summary.avg)}</b> (${summary.count} mapel) · Terkuat: ${summary.top3.map((x) => `<b>${esc(x.short)}</b>`).join(", ")}`)
        : (summary.isQuick
          ? `Skor UTBK Cepat: <b>${Math.round(summary.avg)}</b>`
          : `Rata-rata UTBK: <b>${Math.round(summary.avg)}</b> (${summary.count}/7 subtes) · Terkuat: ${summary.top2.map((x) => `<b>${esc(x.code)} ${Math.round(x.val)}</b>`).join(", ")}`);

      const cardsHtml = curList.length ? curList.map((item) => {
        const { f, p, est, score, matchLevel, slotDetails, supportAvg, keyDetails, delta } = item;
        const col = f.ink || (f.color === "#FFFFFF" ? "#0B3C8C" : f.color);
        const estTxt = isSnbp ? `Est. ${fmtDec(est[0])}–${fmtDec(est[1])}` : `Est. ${est[0]}–${est[1]}`;

        let matchBox = "";
        if (isSnbp && !summary.isQuick) {
          const pills = slotDetails.map((d) =>
            d.ok
              ? `<span class="f-mpill is-ok">✓ ${esc(d.label)} <b>${fmtDec(d.val)}</b></span>`
              : `<span class="f-mpill is-miss">! ${esc(d.label)}</span>`
          ).join("");
          const effBadge = `<span class="f-eff-score">Skor Gabungan: <b>${fmtDec(score)}</b></span>`;
          matchBox = `
            <div class="f-match-box is-${matchLevel}">
              <div class="f-match-box__top">
                <span>${matchLevel === "full" ? "✓ Mapel Pendukung Cocok" : matchLevel === "partial" ? "Sebagian Mapel Terisi" : "Mapel Pendukung Belum Diisi"}</span>
                ${effBadge}
              </div>
              <div class="f-match-pills">${pills}</div>
            </div>`;
        } else if (!isSnbp && !summary.isQuick && keyDetails && keyDetails.length) {
          const pills = keyDetails.map((k) =>
            k.ok
              ? `<span class="f-mpill is-ok">${esc(k.code)} <b>${Math.round(k.val)}</b></span>`
              : `<span class="f-mpill is-miss">${esc(k.code)} kosong</span>`
          ).join("");
          const deltaTxt = delta > 0 ? `+${delta}` : delta < 0 ? `${delta}` : "±0";
          matchBox = `
            <div class="f-match-box is-full">
              <div class="f-match-box__top">
                <span>Subtes Kunci Prodi</span>
                <span class="f-eff-score">Skor Efektif: <b>${Math.round(score)}</b> <em>(${deltaTxt})</em></span>
              </div>
              <div class="f-match-pills">${pills}</div>
            </div>`;
        }

        return `
          <article class="finder-item" style="--fc:${col}">
            <div class="finder-item__top">
              <span class="finder-item__fac"><i style="background:${f.color}" aria-hidden="true"></i>${esc(f.short)}</span>
              <div class="finder-item__badges">
                ${p.akr ? `<span class="badge ${akrCls(p.akr)}">${esc(p.akr)}</span>` : ""}
                ${p.portfolio ? `<span class="badge badge--port">Portofolio</span>` : ""}
                <span class="finder-tag ${zMeta.cls}">${zMeta.lbl}</span>
              </div>
            </div>
            <h4>${esc(p.lvl)} ${esc(p.n)}</h4>
            ${matchBox}
            <div class="finder-item__meta">
              <span><b>${estTxt}</b></span>
              <span>DT 2026: <b>${p.cap.dt}</b></span>
              <span>Keketatan: <b>${fmtDec(p.ketat)}%</b></span>
              ${(isSnbp && summary.isQuick && p.snbpMapel) ? `<span>Mapel SNBP: <b>${esc(p.snbpMapel)}</b></span>` : ""}
            </div>
            <div class="finder-item__acts">
              <button type="button" class="prodi__calc" data-calc-prodi="${esc(p.id)}">Cek UKT &amp; IPI →</button>
              <button type="button" class="wish-btn wish-btn--sm" data-wish-toggle="${esc(p.id)}" aria-pressed="false"><span class="wish-btn__ic" aria-hidden="true">☆</span><span>Simpan</span></button>
            </div>
          </article>`;
      }).join("") : `<p class="finder-empty">Belum ada prodi di kategori ini. Coba ubah bidang minat, matikan filter mapel, atau ubah nilaimu.</p>`;

      bodyEl.innerHTML = `
        <div class="f-res-bar">
          <div class="f-res-bar__txt">${topSummaryTxt}</div>
          <button type="button" class="f-edit-btn" data-fstep="input">Ubah Nilai ✎</button>
        </div>
        ${(isSnbp && !summary.isQuick && totalMatched > 0) ? `
          <div class="f-match-toggle-row">
            <button type="button" class="f-match-toggle ${onlyMatchedMapel ? "is-on" : ""}" data-toggle-match aria-pressed="${onlyMatchedMapel}">
              <span>${onlyMatchedMapel ? "✓" : "○"} Fokus Prodi yang Cocok Mapelku (${totalMatched})</span>
            </button>
          </div>` : ""}
        <div class="finder-chips" id="finder-chips" aria-label="Saring berdasarkan bidang minat">
          <button type="button" class="finder-chip ${tag === "all" ? "is-active" : ""}" data-ftag="all" aria-pressed="${tag === "all"}">Semua Bidang</button>
          ${interests.map((t) => `<button type="button" class="finder-chip ${tag === t.id ? "is-active" : ""}" data-ftag="${esc(t.id)}" aria-pressed="${tag === t.id}">${esc(t.label)}</button>`).join("")}
        </div>
        <div class="finder-zones" role="tablist" aria-label="Zona peluang prodi">
          <button type="button" class="finder-zone finder-zone--aman ${zone === "aman" ? "is-active" : ""}" role="tab" aria-selected="${zone === "aman"}" data-fzone="aman">
            <span class="finder-zone__dot" aria-hidden="true"></span><span>Aman</span><strong>${buckets.aman.length}</strong>
          </button>
          <button type="button" class="finder-zone finder-zone--komp ${zone === "kompetitif" ? "is-active" : ""}" role="tab" aria-selected="${zone === "kompetitif"}" data-fzone="kompetitif">
            <span class="finder-zone__dot" aria-hidden="true"></span><span>Kompetitif</span><strong>${buckets.kompetitif.length}</strong>
          </button>
          <button type="button" class="finder-zone finder-zone--tant ${zone === "tantangan" ? "is-active" : ""}" role="tab" aria-selected="${zone === "tantangan"}" data-fzone="tantangan">
            <span class="finder-zone__dot" aria-hidden="true"></span><span>Tantangan</span><strong>${buckets.tantangan.length}</strong>
          </button>
        </div>
        <div class="finder-list" id="finder-list" aria-live="polite">${cardsHtml}</div>
        <p class="small finder-note"><strong>Catatan:</strong> Analisis ini adalah simulasi acuan belajar dari data daya tampung 2026, keketatan 2025, dan Kepmendikbudristek No. 345/M/2022, bukan batas resmi kelulusan SNPMB/UM.</p>`;

      footEl.hidden = true;
      footEl.innerHTML = "";
      if (window.UMWishlist) window.UMWishlist.syncButtons(bodyEl);
    };

    const renderView = () => {
      syncHeaderControls();
      if (stepView === "input") renderInputView();
      else renderResultsView();
    };

    const mountModal = () => {
      if (mounted) return;
      mounted = true;
      dlg.innerHTML = `
        <div class="finder-dlg__head">
          <div>
            <span class="finder-dlg__pill">Analisis Nilai · 80 Prodi UM</span>
            <h3 id="finder-dialog-title">Cek Peluang &amp; Kecocokan Prodi</h3>
          </div>
          <div class="finder-dlg__head-r">
            <div class="finder-modes" role="tablist" aria-label="Pilih jalur seleksi">
              <button type="button" class="finder-mode is-active" role="tab" aria-selected="true" data-fmode="snbp">Rapor SNBP</button>
              <button type="button" class="finder-mode" role="tab" aria-selected="false" data-fmode="utbk">Skor UTBK</button>
            </div>
            <button type="button" class="dlg__close finder-dlg__close" data-finder-close aria-label="Tutup cek peluang">✕</button>
          </div>
        </div>
        <div class="finder-step-tabs" role="tablist" aria-label="Tahap cek peluang">
          <button type="button" class="finder-step-tab is-active" role="tab" aria-selected="true" data-fstep="input">1. Isi Nilai</button>
          <button type="button" class="finder-step-tab" role="tab" aria-selected="false" data-fstep="results">2. Hasil Prodi <b id="f-res-tab-cnt">–</b></button>
        </div>
        <div class="finder-dlg__body" id="finder-dlg-body"></div>
        <div class="finder-dlg__foot" id="finder-dlg-foot" hidden></div>`;

      bodyEl = $("#finder-dlg-body", dlg);
      footEl = $("#finder-dlg-foot", dlg);

      dlg.addEventListener("click", (e) => {
        if (e.target === dlg || e.target.closest("[data-finder-close]")) {
          dlg.close();
          return;
        }
        const mBtn = e.target.closest("[data-fmode]");
        if (mBtn && mBtn.dataset.fmode !== mode) {
          mode = mBtn.dataset.fmode;
          UMSfx.pop();
          renderView();
          if (bodyEl) bodyEl.scrollTop = 0;
          trackEvent("score_finder_mode", { mode });
          return;
        }
        const sBtn = e.target.closest("[data-fstep]");
        if (sBtn) {
          const next = sBtn.dataset.fstep;
          if (next !== stepView) {
            stepView = next;
            UMSfx.pop();
            renderView();
            if (bodyEl) bodyEl.scrollTop = 0;
          }
          return;
        }
        if (e.target.closest("#f-go-results")) {
          stepView = "results";
          UMSfx.pop();
          renderView();
          if (bodyEl) bodyEl.scrollTop = 0;
          trackEvent("score_finder_analyze", { mode, inputKind });
          return;
        }
        const kBtn = e.target.closest("[data-fkind]");
        if (kBtn && kBtn.dataset.fkind !== inputKind) {
          inputKind = kBtn.dataset.fkind;
          UMSfx.pop();
          renderView();
          return;
        }
        const pBtn = e.target.closest("[data-preset]");
        if (pBtn) {
          const key = pBtn.dataset.preset;
          UMSfx.pop();
          if (key === "clear") {
            if (mode === "snbp") snbpScores = {};
            else utbkScores = {};
          } else if (mode === "snbp" && SNBP_PRESETS[key]) {
            snbpScores = { ...SNBP_PRESETS[key] };
          } else if (mode === "utbk" && UTBK_PRESETS[key]) {
            utbkScores = { ...UTBK_PRESETS[key] };
          }
          persist();
          renderView();
          return;
        }
        if (e.target.closest("[data-toggle-match]")) {
          onlyMatchedMapel = !onlyMatchedMapel;
          UMSfx.pop();
          renderResultsView();
          return;
        }
        const cBtn = e.target.closest("[data-ftag]");
        if (cBtn) {
          tag = cBtn.dataset.ftag;
          renderResultsView();
          return;
        }
        const zBtn = e.target.closest("[data-fzone]");
        if (zBtn) {
          zone = zBtn.dataset.fzone;
          renderResultsView();
          return;
        }
      });
    };

    const openFinder = (startMode) => {
      mountModal();
      if (startMode === "snbp" || startMode === "utbk") mode = startMode;
      stepView = "input";
      renderView();
      if (!dlg.open) dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
      if (bodyEl) bodyEl.scrollTop = 0;
      trackEvent("score_finder_open", { mode });
    };

    window.openScoreFinder = openFinder;

    teaser.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-open-finder]");
      if (btn) openFinder(btn.dataset.openFinder);
    });
  }

  /* ==========================================================
     5. POINTER SPOTLIGHT GLOW & 3D TILT HALUS DI KARTU PRESTASI (Desktop hover)
     ========================================================== */
  function setupSpotlightHover() {
    if (reducedMotion() || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let activeAch = null;
    document.addEventListener("pointermove", (e) => {
      const card = e.target.closest(".spot, .schol-tab, .duel-card");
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
        const tilt = r.width > 720 ? 1.6 : 4.2;
        ach.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        ach.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        ach.style.setProperty("--rx", ((0.5 - py) * tilt).toFixed(2) + "deg");
        ach.style.setProperty("--ry", ((px - 0.5) * tilt).toFixed(2) + "deg");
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
     6. PARALLAX DEPTH HALUS DI HERO, MOTES & GALERI KAMPUS (B.7)
     ========================================================== */
  function setupParallax() {
    if (reducedMotion()) return;
    const secs = [...document.querySelectorAll(".hero, .section--video, .section--showcase")];
    const heroFrame = $(".hero__frame") || $(".hero__backdrop");
    const heroMotes = $(".hero__motes");
    const galEl = $("#gallery");
    if (!secs.length && !heroFrame && !galEl) return;
    let ticking = false;
    const update = () => {
      const vh = window.innerHeight || 800;
      const sy = window.scrollY || 0;
      for (const s of secs) {
        const r = s.getBoundingClientRect();
        if (r.bottom < -60 || r.top > vh + 60) continue;
        const progress = ((r.top + r.height * 0.5) - vh * 0.5) / (vh + r.height);
        const shift = Math.max(-22, Math.min(22, progress * 34));
        s.style.setProperty("--sec-py", shift.toFixed(1) + "px");
      }
      if (heroFrame && sy < vh * 1.3) {
        heroFrame.style.setProperty("--hero-py", Math.min(24, sy * 0.045).toFixed(1) + "px");
      }
      if (heroMotes && sy < vh * 1.3) {
        heroMotes.style.setProperty("--mote-py", Math.min(34, sy * 0.075).toFixed(1) + "px");
      }
      if (galEl) {
        const gr = galEl.getBoundingClientRect();
        if (gr.bottom > -40 && gr.top < vh + 40) {
          const gp = ((gr.top + gr.height * 0.5) - vh * 0.5) / (vh + gr.height);
          galEl.style.setProperty("--gal-py", Math.max(-12, Math.min(12, gp * 24)).toFixed(1) + "px");
        }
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
        ${list.length ? (() => {
          const off = !!(window.UMOffline && window.UMOffline.isOffline());
          return `<div class="wish-dlg__share">
            <button type="button" class="btn btn--primary wish-dlg__wa${off ? " is-offline-locked" : ""}" data-wish-wa${off ? ' aria-disabled="true"' : ""}>${off ? "🔒 Kirim ke WhatsApp (Online)" : "Kirim ke WhatsApp ↗"}</button>
            <button type="button" class="btn btn--secondary wish-dlg__dl${off ? " is-offline-locked" : ""}" data-wish-dl${off ? ' aria-disabled="true"' : ""}>${off ? "🔒 Unduh Kartu (Online)" : "Unduh Kartu Incaran"}</button>
          </div>
          ${off ? `<p class="offline-lock-note">Mode offline: daftar incaran tetap tersimpan, tapi Kirim ke WhatsApp &amp; Unduh Kartu aktif saat online.</p>` : ""}
          <div class="wish-dlg__foot">
            ${list.length >= 2 ? `<button type="button" class="btn btn--accent" data-wish-compare>Bandingkan 2 Prodi Teratas →</button>` : `<span class="wish-dlg__hint">Simpan 1 prodi lagi untuk langsung dibandingkan berdampingan.</span>`}
            <button type="button" class="btn btn--ghost wish-dlg__clear" data-wish-clear>Kosongkan</button>
          </div>`;
        })() : ""}`;
    };

    /* A.4: Kirim ringkasan rapi ke WhatsApp (buat diskusi dengan orang tua / guru BK) */
    const shareWhatsApp = () => {
      if (window.UMOffline && !window.UMOffline.requireOnline("Kirim ke WhatsApp")) return;
      const list = ids.map((id) => allMap.get(id)).filter(Boolean);
      if (!list.length) return;
      const fmtDec = (n) => Number(n).toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      const lines = [
        "*Daftar Prodi Incaranku di Universitas Negeri Malang (UM)*",
        "",
      ];
      list.forEach(({ f, p }, i) => {
        const uktMin = p.ukt ? rpShort(p.ukt[0]) : "-";
        const uktMax = p.ukt ? rpShort(p.ukt[p.ukt.length - 1]) : "-";
        const est = p.snbpEst && p.utbkEst ? `Est. Rapor ${fmtDec(p.snbpEst[0])}–${fmtDec(p.snbpEst[1])} | UTBK ${p.utbkEst[0]}–${p.utbkEst[1]}` : "";
        lines.push(`${i + 1}. *${p.lvl} ${p.n}* (${f.short}${p.akr ? " · Akreditasi " + p.akr : ""})`);
        lines.push(`   DT 2026: ${p.cap ? p.cap.dt : "-"} kursi | Keketatan: ${typeof p.ketat === "number" ? fmtDec(p.ketat) + "%" : "-"} | UKT: ${uktMin}–${uktMax}`);
        if (est) lines.push(`   ${est}`);
      });
      lines.push("", "Cek info prodi, UKT & jalur masuk UM di:", "https://um-expo-campus.vercel.app");
      const url = "https://wa.me/?text=" + encodeURIComponent(lines.join("\n"));
      window.open(url, "_blank", "noopener");
      if (window.notifyCakra) window.notifyCakra("Ringkasan prodi incaran siap dikirim ke WhatsApp!", list[0].f);
      trackEvent("wishlist_whatsapp", { count: list.length });
    };

    /* A.4: Ekspor Kartu Shortlist Prodi Incaran PNG (desain seragam biru-emas UM + maskot tiap prodi + QR) */
    const loadWishImg = (src) => new Promise((resolve) => {
      if (!src) return resolve(null);
      const im = new Image();
      im.decoding = "sync";
      im.onload = () => {
        if (!im.naturalWidth) return resolve(null);
        if (typeof im.decode === "function") im.decode().then(() => resolve(im), () => resolve(im));
        else resolve(im);
      };
      im.onerror = () => resolve(null);
      im.src = src;
    });

    const rr = (ctx, x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    };

    const drawCover = (ctx, img, dx, dy, dw, dh, alignY = 0.45) => {
      const ir = img.naturalWidth / img.naturalHeight, br = dw / dh;
      let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
      if (ir > br) { sw = Math.round(img.naturalHeight * br); sx = Math.round((img.naturalWidth - sw) / 2); }
      else { sh = Math.round(img.naturalWidth / br); sy = Math.round((img.naturalHeight - sh) * alignY); }
      ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    };

    let wishExporting = false;
    const exportWishCard = (btn) => {
      if (window.UMOffline && !window.UMOffline.requireOnline("Unduh Kartu Incaran")) return;
      const list = ids.map((id) => allMap.get(id)).filter(Boolean);
      if (!list.length || wishExporting) return;
      wishExporting = true;
      const origTxt = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = "Menyiapkan kartu..."; }

      const sa = window.STORY_ASSETS || {};
      const isHttp = location.protocol === "http:" || location.protocol === "https:";
      const jobs = {
        emblem: loadWishImg(sa.emblem || "assets/img/logo-um.png"),
        brand: loadWishImg(sa.brand || "assets/img/logo-um-tlu.png"),
        qr: loadWishImg(sa.qr || "assets/img/qr-um-expo.png"),
        cakra: loadWishImg(sa.cakra || "assets/img/cakra-wave.webp"),
        campus: isHttp ? loadWishImg("assets/img/kampus-udara.jpg") : Promise.resolve(null),
      };
      list.forEach(({ f }, i) => {
        jobs["m" + i] = isHttp && f.mascot ? loadWishImg(f.mascot) : Promise.resolve(null);
      });

      const fontsReady = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
      const keys = Object.keys(jobs);
      Promise.all([Promise.all(keys.map((k) => jobs[k])), fontsReady]).then(([vals]) => {
        const A = {};
        keys.forEach((k, i) => { A[k] = vals[i]; });
        const fmtDec = (n) => Number(n).toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
        const rowH = 176, rowGap = 18;
        const W = 1080, headerH = 336, footH = 278;
        const H = headerH + 34 + list.length * (rowH + rowGap) + footH + 46;
        const cv = document.createElement("canvas");
        cv.width = W; cv.height = H;
        const x = cv.getContext("2d");

        /* Latar Off-White Bersih Senada Tema Web Sekarang */
        x.fillStyle = "#FAF9F6"; x.fillRect(0, 0, W, H);

        /* Header Arsitektural Foto Udara Kampus 1 UM (Lurus Rapi + Garis Emas Tipis) */
        x.save();
        x.beginPath(); x.rect(0, 0, W, headerH); x.clip();
        const hb = x.createLinearGradient(0, 0, W, headerH);
        hb.addColorStop(0, "#07142E"); hb.addColorStop(0.6, "#0D2454"); hb.addColorStop(1, "#07142E");
        x.fillStyle = hb; x.fillRect(0, 0, W, headerH);
        if (A.campus) {
          x.save(); x.globalAlpha = 0.80; drawCover(x, A.campus, 0, 0, W, headerH, 0.40); x.restore();
          const sh = x.createLinearGradient(0, 0, 0, headerH);
          sh.addColorStop(0, "rgba(5,14,34,0.62)"); sh.addColorStop(0.55, "rgba(7,20,46,0.58)"); sh.addColorStop(1, "rgba(5,14,34,0.92)");
          x.fillStyle = sh; x.fillRect(0, 0, W, headerH);
        }
        x.fillStyle = "#FFC83D"; x.fillRect(0, headerH - 6, W, 6);
        x.restore();

        /* Masthead 2 Logo UM Bersih (tanpa pill teks tambahan, senada Intro & Hero) */
        if (A.emblem || A.brand) {
          const bw = A.brand ? Math.round(40 * (A.brand.naturalWidth / A.brand.naturalHeight)) : 0;
          const pw = A.emblem && A.brand ? 100 + bw : (A.emblem ? 76 : 34 + bw);
          x.fillStyle = "#FAF9F6"; rr(x, 60, 42, pw, 64, 32); x.fill();
          if (A.emblem) x.drawImage(A.emblem, 72, 50, 46, 46);
          if (A.emblem && A.brand) {
            x.fillStyle = "rgba(11,25,54,0.20)"; x.fillRect(128, 56, 2, 34);
            x.drawImage(A.brand, 142, 54, bw, 40);
          } else if (A.brand) { x.drawImage(A.brand, 72, 54, bw, 40); }
        }

        x.fillStyle = "#FFC83D"; x.font = "800 18px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
        x.fillText(`★ DAFTAR INCARAN · ${list.length} PRODI PILIHAN`, 60, 158);
        x.fillStyle = "#FFFFFF"; x.font = "800 54px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
        x.fillText("Prodi Incaranku di UM", 60, 220);
        x.fillStyle = "rgba(232,240,255,0.88)"; x.font = "500 21px 'DM Sans', system-ui, sans-serif";
        x.fillText("Daftar prodi incaranku di UM buat persiapan masuk kuliah 2027", 60, 264);

        /* Daftar Kartu Prodi Incaran (Bersih Hairline + Maskot Cakra Tiap Fakultas) */
        let cy = headerH + 28;
        list.forEach(({ f, p }, i) => {
          const cx = 60, cw = W - 120;
          x.save();
          x.fillStyle = "rgba(7,20,46,0.06)"; rr(x, cx + 4, cy + 6, cw, rowH, 22); x.fill();
          x.restore();
          x.fillStyle = "#FFFFFF"; rr(x, cx, cy, cw, rowH, 22); x.fill();
          x.strokeStyle = "rgba(11,25,54,0.14)"; x.lineWidth = 2; rr(x, cx, cy, cw, rowH, 22); x.stroke();

          /* Pita samping kiri Deep Midnight UM + garis emas */
          x.save(); rr(x, cx, cy, cw, rowH, 22); x.clip();
          x.fillStyle = "#07142E"; x.fillRect(cx, cy, 84, rowH);
          x.fillStyle = "#FFC83D"; x.fillRect(cx + 80, cy, 4, rowH);
          x.restore();

          x.fillStyle = "#FFC83D"; x.font = "800 32px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
          x.textAlign = "center"; x.fillText(String(i + 1), cx + 40, cy + 100); x.textAlign = "left";

          /* Info prodi */
          const tx = cx + 110;
          x.fillStyle = f.color || "#0B3C8C";
          x.beginPath(); x.arc(tx + 7, cy + 34, 7, 0, Math.PI * 2); x.fill();
          x.strokeStyle = "#CBD5E1"; x.lineWidth = 1.4; x.stroke();
          x.fillStyle = "#0B1936"; x.font = "800 18px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
          x.fillText(`${f.short} · ${f.name}`, tx + 22, cy + 40, cw - 290);

          if (p.akr) {
            const ak = "Akreditasi " + p.akr;
            x.font = "800 16px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
            const aw = Math.min(220, x.measureText(ak).width + 24);
            x.fillStyle = "#DCFCE7"; rr(x, cx + cw - 134 - aw, cy + 18, aw, 32, 16); x.fill();
            x.fillStyle = "#166534"; x.fillText(ak, cx + cw - 122 - aw, cy + 40, aw - 20);
          }

          x.fillStyle = "#0B1936"; x.font = "800 30px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
          x.fillText(`${p.lvl} ${p.n}`, tx, cy + 88, cw - 245);

          const uktMin = p.ukt ? rpShort(p.ukt[0]) : "-", uktMax = p.ukt ? rpShort(p.ukt[p.ukt.length - 1]) : "-";
          x.fillStyle = "#334155"; x.font = "700 18px 'DM Sans', system-ui, sans-serif";
          x.fillText(`DT 2026: ${p.cap ? p.cap.dt : "-"} kursi  ·  Keketatan: ${typeof p.ketat === "number" ? fmtDec(p.ketat) + "%" : "-"}  ·  UKT: ${uktMin}–${uktMax}`, tx, cy + 122, cw - 245);

          if (p.snbpEst && p.utbkEst) {
            x.fillStyle = "#475569"; x.font = "600 17px 'DM Sans', system-ui, sans-serif";
            x.fillText(`Est. Rapor SNBP: ${fmtDec(p.snbpEst[0])}–${fmtDec(p.snbpEst[1])}  ·  Est. Skor UTBK: ${p.utbkEst[0]}–${p.utbkEst[1]}`, tx, cy + 150, cw - 245);
          }

          /* Maskot Cakra fakultas di sisi kanan kartu */
          const fm = A["m" + i] || A.cakra;
          if (fm) {
            const mh = 130, mw = Math.round(mh * (fm.naturalWidth / fm.naturalHeight));
            x.save();
            x.fillStyle = "#F2F1EC"; x.beginPath(); x.arc(cx + cw - 68, cy + rowH / 2, 54, 0, Math.PI * 2); x.fill();
            x.drawImage(fm, Math.round(cx + cw - 68 - mw / 2), cy + Math.round((rowH - mh) / 2), mw, mh);
            x.restore();
          }
          cy += rowH + rowGap;
        });

        /* Footer banner Deep Midnight dengan QR Code */
        const fy = cy + 10, fx = 60, fw = W - 120, fh = 226;
        x.fillStyle = "#07142E"; rr(x, fx, fy, fw, fh, 26); x.fill();

        x.fillStyle = "#FAF9F6"; rr(x, fx + 26, fy + 24, 178, 178, 18); x.fill();
        if (A.qr) {
          x.save(); x.imageSmoothingEnabled = false;
          x.drawImage(A.qr, fx + 38, fy + 36, 154, 154);
          x.restore();
        }
        const rx = fx + 228;
        x.fillStyle = "#FFC83D"; x.font = "800 30px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
        x.fillText("Yuk kuliah di UM bareng!", rx, fy + 64);
        x.fillStyle = "rgba(232,240,255,0.88)"; x.font = "500 19px 'DM Sans', system-ui, sans-serif";
        x.fillText("Scan QR atau buka web ini buat cek 80 prodi, UKT, jalur masuk & quiz:", rx, fy + 98, fw - 375);
        x.fillStyle = "#FFB703"; rr(x, rx, fy + 118, 380, 52, 26); x.fill();
        x.fillStyle = "#0B1936"; x.font = "800 22px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
        x.fillText("um-expo-campus.vercel.app", rx + 22, fy + 151);
        x.fillStyle = "rgba(203,218,245,0.82)"; x.font = "600 16px 'DM Sans', system-ui, sans-serif";
        x.fillText("Portal resmi kampus: um.ac.id · seleksi.um.ac.id", rx, fy + 196);

        if (A.cakra) {
          const ch = 122, cw = Math.round(ch * (A.cakra.naturalWidth / A.cakra.naturalHeight));
          x.drawImage(A.cakra, fx + fw - cw - 18, fy + fh - ch - 14, cw, ch);
        }

        x.fillStyle = "#475569"; x.font = "600 17px 'DM Sans', system-ui, sans-serif"; x.textAlign = "center";
        x.fillText("Target Kuliah Universitas Negeri Malang 2027 · um-expo-campus.vercel.app", W / 2, fy + fh + 38);
        x.textAlign = "left";

        const finishDl = (blob) => {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url; a.download = "prodi-incaran-um.png"; a.style.display = "none";
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
          if (window.notifyCakra) window.notifyCakra("Kartu Prodi Incaran berhasil diunduh!", list[0].f);
          trackEvent("wishlist_download", { count: list.length });
        };

        cv.toBlob((blob) => {
          if (blob) { finishDl(blob); return; }
          try {
            const parts = cv.toDataURL("image/png").split(",");
            const bin = atob(parts[1]);
            const arr = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            finishDl(new Blob([arr], { type: "image/png" }));
          } catch (e) {}
        }, "image/png");
      }).finally(() => {
        wishExporting = false;
        if (btn && btn.isConnected) { btn.disabled = false; btn.textContent = origTxt; }
      });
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
        if (window.UMSfx) window.UMSfx.unstar();
        if (window.notifyCakra) window.notifyCakra(`${hit.p.lvl} ${hit.p.n} dihapus dari daftar incaran.`, hit.f);
        trackEvent("wishlist_remove", { prodi: hit.p.n });
        return;
      }
      if (ids.length >= MAX) {
        if (window.UMSfx) window.UMSfx.pop();
        if (window.notifyCakra) window.notifyCakra(`Maksimal ${MAX} prodi incaran. Hapus salah satu dulu ya!`, hit.f);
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
      if (window.UMSfx) window.UMSfx.star();
      if (window.notifyCakra) window.notifyCakra(`${hit.p.lvl} ${hit.p.n} disimpan ke Incaran (${ids.length}/${MAX})!`, hit.f);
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
      window.openCustomLightbox = (src, title, desc) => {
      if (!src) return;
      items = [{ src, alt: title || "Pratinjau gambar", tag: "Poster Story UM Expo", title: title || "", desc: desc || "", credit: "" }];
      idx = 0;
      draw();
      if (!dlg.open) dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
    };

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
        if (e.target.closest("[data-wish-wa]")) {
          shareWhatsApp();
          return;
        }
        const dlBtn = e.target.closest("[data-wish-dl]");
        if (dlBtn) {
          exportWishCard(dlBtn);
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
      window.addEventListener("um:net-change", () => {
        if (dlg && dlg.open) renderDialog();
      });
    }

    const addMany = (newIds) => {
      let added = 0;
      (newIds || []).forEach((id) => {
        if (allMap.has(id) && !ids.includes(id) && ids.length < MAX) {
          ids.push(id);
          added++;
        }
      });
      if (added > 0) {
        persist();
        syncCounts();
        syncButtons(document);
        if (dlg && dlg.open) renderDialog();
      }
      return added;
    };

    window.UMWishlist = { get: () => ids.slice(), has: (id) => ids.includes(id), toggle, addMany, open, syncButtons };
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
        return CAMPUS_SPOTS.filter((s) => !!s.img).map((s) => ({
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
    window.openGalleryLightbox = (i) => open("gallery", i);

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

    window.openCustomLightbox = (src, title, desc) => {
      if (!src) return;
      items = [{ src, alt: title || "Pratinjau gambar", tag: "Poster Story UM Expo", title: title || "", desc: desc || "", credit: "" }];
      idx = 0;
      draw();
      if (!dlg.open) dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
    };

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
    const SEL = ".btn, .fac, .path-tab, .ug-tab, .schol-tab, .ukm-cat, .opt, .duel-preset, .finder-mode, .finder-zone, .finder-chip";
    const DARK_RIPPLE = ".btn--secondary, .btn--ghost, .path-tab:not(.is-active), .ug-tab:not(.is-active), .schol-tab:not(.is-active), .ukm-cat:not(.is-active), .opt, .duel-preset:not([aria-pressed='true']), .fac[data-light='true'], .finder-mode:not(.is-active), .finder-zone, .finder-chip:not(.is-active)";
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

  /* ==========================================================
     10. MICRO-SOUND FX LEMBUT (Web Audio API — Tanpa File Audio Tambahan)
     ========================================================== */
  const UMSfx = (() => {
    let ctx = null, lastTs = 0;
    const ensure = () => {
      if (ctx) {
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        return ctx;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
      return ctx;
    };
    const isMuted = () => {
      const btn = $("#bgm-toggle");
      return !!(btn && (btn.dataset.state === "paused" || btn.dataset.sfxMuted === "1"));
    };
    const tone = (freq, dur, type = "sine", vol = 0.045, delay = 0, slideTo = 0) => {
      if (isMuted()) return;
      const ac = ensure();
      if (!ac) return;
      try {
        const now = ac.currentTime + delay;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (e) {}
    };
    const gate = (ms = 45) => {
      const t = performance.now();
      if (t - lastTs < ms) return false;
      lastTs = t;
      return true;
    };
    const FAC_PITCH = { fip: 523, fs: 554, fmipa: 587, feb: 622, ft: 659, fik: 698, fis: 740, fpsi: 784, fv: 831, fk: 880 };
    return {
      pop() {
        if (!gate(40)) return;
        tone(440, 0.075, "sine", 0.042, 0, 620);
      },
      tap() {
        if (!gate(40)) return;
        tone(587.33, 0.08, "triangle", 0.042, 0, 783.99);
      },
      easter() {
        if (!gate(160)) return;
        [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98].forEach((f, idx) => {
          tone(f, idx === 5 ? 0.44 : 0.16, idx % 2 === 0 ? "triangle" : "sine", 0.052, idx * 0.068);
        });
      },
      star() {
        if (!gate(50)) return;
        tone(784, 0.14, "triangle", 0.048, 0);
        tone(1046.5, 0.22, "sine", 0.052, 0.065);
      },
      unstar() {
        if (!gate(50)) return;
        tone(520, 0.11, "sine", 0.036, 0, 360);
      },
      fac(fid) {
        if (!gate(55)) return;
        const f = FAC_PITCH[fid] || 600;
        tone(f, 0.13, "triangle", 0.042, 0);
        tone(f * 1.25, 0.19, "sine", 0.04, 0.07);
      },
      fanfare() {
        if (!gate(120)) return;
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          tone(f, idx === 3 ? 0.34 : 0.16, idx === 3 ? "sine" : "triangle", 0.05, idx * 0.075);
        });
      },
    };
  })();
  window.UMSfx = UMSfx;

  /* ==========================================================
     11. ANIMASI UNIK TRANSPARAN 10 MASKOT CAKRA FAKULTAS + PANGGUNG INTERAKTIF
     ========================================================== */
  const FAC_SVGS = {
    /* FK: Stetoskop lembut + gelombang detak jantung EKG hidup + palang medis & hati */
    fk: `<svg class="cakra-fx" viewBox="0 0 180 180" fill="none" aria-hidden="true">
      <g class="fx-ecg">
        <rect x="94" y="18" width="76" height="34" rx="10" fill="rgba(6,24,52,.78)" stroke="#4ADE80" stroke-width="1.8"/>
        <path class="fx-ecg-line" d="M101 35 H114 L119 25 L125 44 L132 21 L138 40 L143 35 H163" stroke="#4ADE80" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        <circle class="fx-ecg-dot" cx="163" cy="35" r="3" fill="#BBF7D0"/>
      </g>
      <g class="fx-stetho">
        <path d="M22 46 C22 66 36 74 44 62 C52 50 48 34 38 30" stroke="#E2E8F0" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="22" cy="44" r="8" fill="#0EA5E9" stroke="#FFFFFF" stroke-width="2.2"/>
        <circle cx="22" cy="44" r="3" fill="#E0F2FE"/>
      </g>
      <g class="fx-float-a">
        <rect x="138" y="64" width="22" height="22" rx="6" fill="#FFFFFF" stroke="#22C55E" stroke-width="1.8"/>
        <path d="M149 69 V81 M143 75 H155" stroke="#16A34A" stroke-width="3" stroke-linecap="round"/>
      </g>
      <path class="fx-heart" d="M31 102 C31 96 22 95 22 102 C22 108 31 114 31 114 C31 114 40 108 40 102 C40 95 31 96 31 102 Z" fill="#FB7185" stroke="#FFFFFF" stroke-width="1.6"/>
    </svg>`,

    /* FT: Dua roda gigi berputar berlawanan + simbol coding </> + percikan las emas */
    ft: `<svg class="cakra-fx" viewBox="0 0 180 180" fill="none" aria-hidden="true">
      <g class="fx-gear-cw" transform-origin="34px 44px">
        <circle cx="34" cy="44" r="14" stroke="#FFB703" stroke-width="5" stroke-dasharray="6 4.8"/>
        <circle cx="34" cy="44" r="7" fill="#0B3C8C" stroke="#FFE074" stroke-width="2"/>
      </g>
      <g class="fx-gear-ccw" transform-origin="54px 66px">
        <circle cx="54" cy="66" r="10" stroke="#38BDF8" stroke-width="4" stroke-dasharray="4.5 3.6"/>
        <circle cx="54" cy="66" r="4.5" fill="#061433" stroke="#BAE6FD" stroke-width="1.6"/>
      </g>
      <g class="fx-code">
        <rect x="114" y="22" width="54" height="28" rx="9" fill="rgba(6,20,51,.84)" stroke="#38BDF8" stroke-width="1.8"/>
        <text x="141" y="41" text-anchor="middle" fill="#7DD3FC" font-size="14" font-weight="800" font-family="monospace">&lt;/&gt;</text>
      </g>
      <path class="fx-spark-a" d="M148 74 L151 82 L159 85 L151 88 L148 96 L145 88 L137 85 L145 82 Z" fill="#FFD452"/>
      <path class="fx-spark-b" d="M28 110 L30 115 L35 117 L30 119 L28 124 L26 119 L21 117 L26 115 Z" fill="#38BDF8"/>
    </svg>`,

    /* FMIPA: Orbit atom 3D berputar + labu Erlenmeyer bergelembung + simbol pi/sigma */
    fmipa: `<svg class="cakra-fx" viewBox="0 0 180 180" fill="none" aria-hidden="true">
      <g class="fx-orbit-a" transform-origin="90px 92px">
        <ellipse cx="90" cy="92" rx="72" ry="24" transform="rotate(-22 90 92)" stroke="#34D399" stroke-width="2" stroke-dasharray="5 4" opacity=".88"/>
        <circle cx="156" cy="66" r="4.5" fill="#FFD452" stroke="#FFFFFF" stroke-width="1.4"/>
      </g>
      <g class="fx-orbit-b" transform-origin="90px 92px">
        <ellipse cx="90" cy="92" rx="70" ry="22" transform="rotate(24 90 92)" stroke="#38BDF8" stroke-width="1.8" opacity=".78"/>
        <circle cx="24" cy="66" r="4" fill="#38BDF8" stroke="#FFFFFF" stroke-width="1.4"/>
      </g>
      <g class="fx-flask">
        <path d="M138 112 H152 M141 112 V122 L131 140 C129 144 132 148 136 148 H154 C158 148 161 144 159 140 L149 122 V112" fill="rgba(255,255,255,.88)" stroke="#059669" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M135 135 H155 L158 141 C159 144 157 146 154 146 H136 C133 146 131 144 132 141 Z" fill="#10B981"/>
        <circle class="fx-bub-1" cx="143" cy="106" r="3" fill="#6EE7B7" stroke="#059669" stroke-width="1.2"/>
        <circle class="fx-bub-2" cx="150" cy="96" r="2.4" fill="#A7F3D0" stroke="#059669" stroke-width="1.1"/>
      </g>
      <text class="fx-float-a" x="24" y="42" fill="#065F46" stroke="#FFFFFF" stroke-width="3" paint-order="stroke" font-size="22" font-weight="800" font-family="serif">π</text>
      <text class="fx-float-b" x="148" y="46" fill="#0B3C8C" stroke="#FFFFFF" stroke-width="3" paint-order="stroke" font-size="20" font-weight="800" font-family="serif">∑ </text>
    </svg>`,

    /* FIP: Bohlam ide menyala hangat + badge A+ + bintang edukasi */
    fip: `<svg class="cakra-fx" viewBox="0 0 180 180" fill="none" aria-hidden="true">
      <g class="fx-bulb">
        <path d="M36 20 V12 M18 28 L12 22 M54 28 L60 22" stroke="#F59E0B" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M26 38 C26 31 31 26 36 26 C41 26 46 31 46 38 C46 42 43 45 41 49 H31 C29 45 26 42 26 38 Z" fill="#FFE074" stroke="#B45309" stroke-width="2"/>
        <rect x="31" y="50" width="10" height="5" rx="2" fill="#0B3C8C"/>
      </g>
      <g class="fx-float-a">
        <rect x="124" y="24" width="42" height="28" rx="9" fill="#0B3C8C" stroke="#FFD452" stroke-width="2"/>
        <text x="145" y="43" text-anchor="middle" fill="#FFE074" font-size="14" font-weight="800" font-family="sans-serif">A+</text>
      </g>
      <path class="fx-spark-a" d="M144 92 L147 99 L154 102 L147 105 L144 112 L141 105 L134 102 L141 99 Z" fill="#FFB703"/>
      <path class="fx-spark-b" d="M26 112 L28 117 L33 119 L28 121 L26 126 L24 121 L19 119 L24 117 Z" fill="#2563EB"/>
    </svg>`,

    /* FS: Kuas melukis berayun + percikan cat warna + not balok musik + ikon bahasa */
    fs: `<svg class="cakra-fx" viewBox="0 0 180 180" fill="none" aria-hidden="true">
      <g class="fx-brush" transform-origin="34px 58px">
        <path d="M20 72 L46 34" stroke="#92400E" stroke-width="5" stroke-linecap="round"/>
        <path d="M44 36 C49 26 57 25 58 31 C59 37 51 42 44 36 Z" fill="#EC4899" stroke="#FFFFFF" stroke-width="1.5"/>
        <circle cx="58" cy="22" r="3.5" fill="#38BDF8"/>
        <circle cx="65" cy="31" r="2.8" fill="#FFB703"/>
      </g>
      <g class="fx-note-1">
        <text x="136" y="46" fill="#0B3C8C" stroke="#FFFFFF" stroke-width="3" paint-order="stroke" font-size="24" font-weight="800">♪</text>
      </g>
      <g class="fx-note-2">
        <text x="152" y="72" fill="#D946EF" stroke="#FFFFFF" stroke-width="3" paint-order="stroke" font-size="20" font-weight="800">♫</text>
      </g>
      <g class="fx-float-b">
        <rect x="118" y="102" width="48" height="26" rx="13" fill="#FFFFFF" stroke="#B45309" stroke-width="1.8"/>
        <text x="142" y="120" text-anchor="middle" fill="#0B3C8C" font-size="12" font-weight="800" font-family="sans-serif">Aa·文</text>
      </g>
    </svg>`,

    /* FEB: Grafik batang bertumbuh + panah tren naik + koin emas berputar */
    feb: `<svg class="cakra-fx" viewBox="0 0 180 180" fill="none" aria-hidden="true">
      <g class="fx-chart">
        <rect x="116" y="20" width="54" height="44" rx="10" fill="rgba(6,20,51,.84)" stroke="#FFD452" stroke-width="1.8"/>
        <rect class="fx-bar-1" x="125" y="46" width="8" height="12" rx="2" fill="#38BDF8"/>
        <rect class="fx-bar-2" x="139" y="38" width="8" height="20" rx="2" fill="#60A5FA"/>
        <rect class="fx-bar-3" x="153" y="29" width="8" height="29" rx="2" fill="#FFB703"/>
        <path class="fx-trend" d="M124 44 L140 35 L158 25" stroke="#4ADE80" stroke-width="2.2" stroke-linecap="round"/>
      </g>
      <g class="fx-coin" transform-origin="34px 48px">
        <circle cx="34" cy="48" r="14" fill="#FFB703" stroke="#FFFFFF" stroke-width="2.2"/>
        <circle cx="34" cy="48" r="10" fill="#FFE074"/>
        <text x="34" y="53" text-anchor="middle" fill="#78350F" font-size="11" font-weight="900" font-family="sans-serif">Rp</text>
      </g>
      <path class="fx-spark-a" d="M150 86 L152.5 92 L158.5 94.5 L152.5 97 L150 103 L147.5 97 L141.5 94.5 L147.5 92 Z" fill="#FFD452"/>
    </svg>`,

    /* FIK: Bola olahraga memantul + garis kecepatan atletik + stopwatch */
    fik: `<svg class="cakra-fx" viewBox="0 0 180 180" fill="none" aria-hidden="true">
      <g class="fx-ball">
        <circle cx="146" cy="118" r="15" fill="#F97316" stroke="#FFFFFF" stroke-width="2.2"/>
        <path d="M132 118 H160 M146 104 V132 M136 108 C142 114 142 122 136 128 M156 108 C150 114 150 122 156 128" stroke="#7C2D12" stroke-width="1.6"/>
      </g>
      <ellipse class="fx-ball-sh" cx="146" cy="148" rx="13" ry="3.5" fill="rgba(6,20,51,.32)"/>
      <g class="fx-speed">
        <path d="M14 48 H38 M18 60 H34 M12 72 H30" stroke="#FFD452" stroke-width="3" stroke-linecap="round"/>
      </g>
      <g class="fx-float-a">
        <circle cx="144" cy="42" r="14" fill="#FFFFFF" stroke="#0284C7" stroke-width="2.4"/>
        <path d="M140 24 H148 M144 42 V34 M144 42 L150 45" stroke="#0284C7" stroke-width="2.4" stroke-linecap="round"/>
      </g>
    </svg>`,

    /* FIS: Neraca timbangan keadilan berayun + gelombang siaran komunikasi + pin peta */
    fis: `<svg class="cakra-fx" viewBox="0 0 180 180" fill="none" aria-hidden="true">
      <g class="fx-scale" transform-origin="144px 36px">
        <path d="M144 24 V60 M122 36 H166" stroke="#FFD452" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M122 36 L116 50 H128 Z M166 36 L160 50 H172 Z" fill="rgba(255,212,82,.25)" stroke="#FFD452" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M134 60 H154" stroke="#FFD452" stroke-width="2.8" stroke-linecap="round"/>
      </g>
      <g class="fx-wave">
        <circle cx="30" cy="42" r="4" fill="#F472B6"/>
        <path class="fx-wave-1" d="M21 33 A13 13 0 0 1 39 33 M21 51 A13 13 0 0 0 39 51" stroke="#F9A8D4" stroke-width="2.2" stroke-linecap="round"/>
        <path class="fx-wave-2" d="M15 27 A21 21 0 0 1 45 27 M15 57 A21 21 0 0 0 45 57" stroke="#FBCFE8" stroke-width="1.8" stroke-linecap="round"/>
      </g>
      <path class="fx-spark-a" d="M148 96 L150.5 102 L156.5 104.5 L150.5 107 L148 113 L145.5 107 L139.5 104.5 L145.5 102 Z" fill="#FDE047"/>
    </svg>`,

    /* FPsi: Gelombang empati lembut + awan pikiran berhati hangat + simbol Psi */
    fpsi: `<svg class="cakra-fx" viewBox="0 0 180 180" fill="none" aria-hidden="true">
      <circle class="fx-ripple-1" cx="90" cy="90" r="46" stroke="#F9A8D4" stroke-width="2" opacity=".7"/>
      <circle class="fx-ripple-2" cx="90" cy="90" r="64" stroke="#FBCFE8" stroke-width="1.6" opacity=".5"/>
      <g class="fx-cloud">
        <path d="M122 50 H156 C162 50 166 46 166 41 C166 36 162 32 157 32 C156 24 148 20 140 22 C134 23 130 27 129 32 C123 32 118 36 118 42 C118 47 120 50 122 50 Z" fill="#FFFFFF" stroke="#EC4899" stroke-width="1.8"/>
        <path class="fx-heart" d="M142 36 C142 32 135 31 135 36 C135 40 142 44 142 44 C142 44 149 40 149 36 C149 31 142 32 142 36 Z" fill="#EC4899"/>
      </g>
      <text class="fx-float-a" x="26" y="48" fill="#FFFFFF" stroke="#BE185D" stroke-width="3" paint-order="stroke" font-size="24" font-weight="800" font-family="serif">Ψ</text>
    </svg>`,

    /* FV: Kunci pas berayun kerja lapangan + percikan emas + badge karya D4 */
    fv: `<svg class="cakra-fx" viewBox="0 0 180 180" fill="none" aria-hidden="true">
      <g class="fx-wrench" transform-origin="36px 56px">
        <path d="M22 68 L44 46 C42 40 45 32 52 30 C56 29 59 31 59 31 L52 38 L56 42 L63 35 C63 35 65 38 64 42 C62 49 54 52 48 50 L26 72 C24 74 20 70 22 68 Z" fill="#FFFFFF" stroke="#9A3412" stroke-width="2.2" stroke-linejoin="round"/>
      </g>
      <g class="fx-float-a">
        <rect x="122" y="24" width="44" height="28" rx="9" fill="#061433" stroke="#F97316" stroke-width="2"/>
        <text x="144" y="43" text-anchor="middle" fill="#FFD452" font-size="14" font-weight="800" font-family="sans-serif">D4</text>
      </g>
      <path class="fx-spark-a" d="M148 82 L151 89 L158 92 L151 95 L148 102 L145 95 L138 92 L145 89 Z" fill="#FFFFFF"/>
      <path class="fx-spark-b" d="M32 108 L34 113 L39 115 L34 117 L32 122 L30 117 L25 115 L30 113 Z" fill="#FFD452"/>
    </svg>`,
  };

  window.renderCakraFacScene = function (fac) {
    if (!fac || !fac.mascot) return "";
    const acts = (typeof CAKRA !== "undefined" && CAKRA.facultyActs) ? CAKRA.facultyActs : {};
    const info = acts[fac.id] || { action: fac.short };
    const svg = FAC_SVGS[fac.id] || "";
    return `
      <button type="button" class="cakra-scene cakra-scene--dlg cakra-scene--${esc(fac.id)}" data-cakra-scene="${esc(fac.id)}" aria-label="Animasi Cakra ${esc(fac.name)}: ${esc(info.action)}">
        <span class="cakra-scene__aura" aria-hidden="true"></span>
        ${svg}
        <img class="cakra-scene__img" src="${esc(fac.mascot)}" alt="Maskot Cakra ${esc(fac.name)}" width="128" height="148" decoding="async">
      </button>`;
  };

  document.addEventListener("click", (e) => {
    const sc = e.target.closest("[data-cakra-scene]");
    if (!sc) return;
    sc.classList.remove("is-boop");
    void sc.offsetWidth;
    sc.classList.add("is-boop");
    UMSfx.fac(sc.dataset.cakraScene);
    const r = sc.getBoundingClientRect();
    if (window.spawnGoldSparks) window.spawnGoldSparks(r.left + r.width * 0.5, r.top + r.height * 0.38);
    /* Hidupkan pergantian fakta fakultas di gelembung bicara Cakra */
    const dlg = sc.closest("#fac-dialog");
    if (dlg && Array.isArray(dlg._cakraFacts) && dlg._cakraFacts.length) {
      dlg._cakraIdx = ((dlg._cakraIdx || 0) + 1) % dlg._cakraFacts.length;
      const sayEl = dlg.querySelector("#fac-cakra-say");
      const bubEl = dlg.querySelector("#fac-cakra-bubble");
      if (sayEl) sayEl.textContent = dlg._cakraFacts[dlg._cakraIdx];
      if (bubEl) {
        bubEl.classList.remove("is-pop");
        void bubEl.offsetWidth;
        bubEl.classList.add("is-pop");
      }
    }
  });

  /* ==========================================================
     12. CAKRA SCROLL COMPANION (Otomatis Muncul Tiap Pindah Sesi Halaman)
     ========================================================== */
  function setupCakraCompanion() {
    const el = $("#cakra-comp");
    const items = (typeof CAKRA !== "undefined" && Array.isArray(CAKRA.companion)) ? CAKRA.companion : [];
    if (!el || !items.length) return;

    const isMobileView = () => window.innerWidth < 960;
    let curSec = "", minimized = isMobileView(), userDismissed = false, visible = false, tuckTimer = 0;
    const avatarSrc = (typeof CAKRA !== "undefined" && CAKRA.poses && CAKRA.poses.wave) ? CAKRA.poses.wave : "assets/img/cakra-wave.webp";

    const clearTuck = () => {
      if (tuckTimer) { clearTimeout(tuckTimer); tuckTimer = 0; }
    };

    const render = (item) => {
      if (!item) return;
      const fn = window.UMVisitor && window.UMVisitor.first();
      const bodyMsg = /^[A-Z]{2,}\b/.test(item.msg)
        ? item.msg
        : (item.msg.charAt(0).toLowerCase() + item.msg.slice(1));
      const personalizedMsg = fn
        ? (item.sec === "lokasi" || item.sec === "quiz" || item.sec === "daftar"
          ? `${fn}, ${bodyMsg}`
          : item.msg)
        : item.msg;
      el.classList.toggle("is-min", minimized);
      el.innerHTML = minimized
        ? `<button type="button" class="cakra-comp__mini" data-comp-expand aria-label="Tampilkan tips Cakra">
            <img src="${avatarSrc}" alt="" width="34" height="34">
            <span class="cakra-comp__dot" aria-hidden="true"></span>
          </button>`
        : `<div class="cakra-comp__card">
            <button type="button" class="cakra-comp__ava" data-comp-boop aria-label="Sapa Cakra">
              <img src="${avatarSrc}" alt="" width="40" height="40">
            </button>
            <div class="cakra-comp__body">
              <span class="cakra-comp__tag">${esc(item.tag)}</span>
              <p>${esc(personalizedMsg)}</p>
              ${item.cta ? `<button type="button" class="cakra-comp__cta" data-comp-go="${esc(item.action || item.href || "")}">${esc(item.cta)} →</button>` : ""}
            </div>
            <button type="button" class="cakra-comp__x" data-comp-min aria-label="Perkecil Cakra">✕</button>
          </div>`;
    };

    /* Di layar HP, jika user mengetuk Cakra untuk membuka tips, lipat otomatis lagi setelah ~5.5 detik agar baca lega */
    const scheduleTuck = () => {
      clearTuck();
      if (!isMobileView()) return;
      tuckTimer = setTimeout(() => {
        if (minimized || !visible) return;
        minimized = true;
        render(items.find((x) => x.sec === curSec) || items[0]);
      }, 5500);
    };

    const setSec = (secId) => {
      const item = items.find((x) => x.sec === secId);
      if (!item) return;
      if (secId !== curSec) {
        curSec = secId;
        /* Di HP mulai tetap ringkas (ikon Cakra) dan jika user sudah klik tutup, jangan buka paksa lagi */
        if (isMobileView() || userDismissed) {
          minimized = true;
          render(item);
        } else {
          minimized = false;
          render(item);
          scheduleTuck();
        }
        el.classList.remove("is-bump");
        void el.offsetWidth;
        el.classList.add("is-bump");
      }
    };

    const syncVisibility = () => {
      const introActive = document.body.classList.contains("is-intro") || document.body.classList.contains("is-cakra-flight");
      const show = !introActive && window.scrollY > 340;
      if (show !== visible) {
        visible = show;
        el.hidden = !show;
        if (show) {
          requestAnimationFrame(() => el.classList.add("is-show"));
        } else {
          el.classList.remove("is-show");
          clearTuck();
          curSec = "";
        }
      }
      if (!show) return;
      const mid = window.innerHeight * 0.48;
      let active = items[0].sec;
      for (const it of items) {
        const sec = document.getElementById(it.sec);
        if (!sec) continue;
        const r = sec.getBoundingClientRect();
        if (r.top <= mid) active = it.sec;
      }
      setSec(active);
    };

    el.addEventListener("pointerenter", clearTuck);
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-comp-min]")) {
        clearTuck();
        userDismissed = true;
        minimized = true;
        UMSfx.pop();
        render(items.find((x) => x.sec === curSec) || items[0]);
        return;
      }
      if (e.target.closest("[data-comp-expand]")) {
        userDismissed = false;
        minimized = false;
        UMSfx.pop();
        render(items.find((x) => x.sec === curSec) || items[0]);
        scheduleTuck();
        return;
      }
      if (e.target.closest("[data-comp-boop]")) {
        UMSfx.star();
        const r = el.getBoundingClientRect();
        if (window.spawnGoldSparks) window.spawnGoldSparks(r.left + 26, r.top + 22);
        return;
      }
      const go = e.target.closest("[data-comp-go]");
      if (go) {
        clearTuck();
        const act = go.dataset.compGo;
        UMSfx.pop();
        if (act === "open-finder") {
          const btn = document.querySelector("[data-open-finder]");
          if (btn) btn.click();
        } else if (act === "open-quiz") {
          const btn = $("#quiz-start") || $("#quiz-reopen");
          if (btn) btn.click();
          else { const q = $("#quiz"); if (q) q.scrollIntoView({ behavior: "smooth" }); }
        } else if (act && act.startsWith("#")) {
          const tgt = document.querySelector(act);
          if (tgt) tgt.scrollIntoView({ behavior: "smooth" });
        }
      }
    });

    let raf = 0;
    window.addEventListener("scroll", () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; syncVisibility(); });
    }, { passive: true });
    window.addEventListener("um:intro-done", () => setTimeout(syncVisibility, 400));
    window.addEventListener("um:visitor-name", () => {
      if (visible && curSec) render(items.find((x) => x.sec === curSec) || items[0]);
    });
    setTimeout(syncVisibility, 900);
  }

  setupScrollProgress();
  setupWishlist();
  setupScoreFinder();
  setupProdiDuel();
  /* ==========================================================
     13. AKSEN WARNA FAKULTAS HIDUP (#jurusan) & EASTER EGG CAKRA 5x TAP
     ========================================================== */
  function setupFacultyAtmosphere() {
    const sec = $("#jurusan");
    const grid = $("#fac-grid");
    if (!sec || !grid || typeof FACULTIES === "undefined") return;
    const facMap = new Map(FACULTIES.map((f) => [f.id, f]));
    let activeId = null;

    const pickColor = (f) => {
      if (!f) return "";
      const c = String(f.color || "").toUpperCase();
      if (c === "#FFFFFF") return "#0B3C8C";
      if (c === "#FFF100") return "#D99B00";
      return f.color || (f.bg && f.bg[0]) || "#0B3C8C";
    };
    const applyTint = (fid) => {
      const f = fid ? facMap.get(fid) : null;
      if (!f) {
        activeId = null;
        sec.classList.remove("has-fac-tint");
        sec.style.removeProperty("--fac-live");
        return;
      }
      if (activeId === fid) return;
      activeId = fid;
      sec.style.setProperty("--fac-live", pickColor(f));
      sec.classList.add("has-fac-tint");
    };

    grid.addEventListener("pointerover", (e) => {
      const card = e.target.closest(".fac[data-f]");
      if (card) applyTint(card.dataset.f);
    });
    grid.addEventListener("focusin", (e) => {
      const card = e.target.closest(".fac[data-f]");
      if (card) applyTint(card.dataset.f);
    });
    grid.addEventListener("pointerleave", () => {
      if (!document.querySelector("#fac-dialog[open]")) applyTint(null);
    });
    grid.addEventListener("click", (e) => {
      const card = e.target.closest(".fac[data-f]");
      if (card) applyTint(card.dataset.f);
    });
    const dlg = $("#fac-dialog");
    if (dlg) {
      dlg.addEventListener("close", () => applyTint(null));
    }
  }

  /* ==========================================================
     14. TOMBOL MAGNETIK HALUS (Desktop Fine Pointer) + PANTULAN ELASTIS
     ========================================================== */
  function setupMagneticButtons() {
    if (reducedMotion() || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const SEL = ".btn--accent, .btn--primary, .btn--glass, .intro__go, .wish-inline, .duel-preset, .footer__top";
    let activeEl = null;

    const reset = (el) => {
      if (!el) return;
      el.classList.remove("is-mag-hover");
      el.style.removeProperty("--mx");
      el.style.removeProperty("--my");
    };

    document.addEventListener("pointermove", (e) => {
      const hit = e.target && e.target.closest ? e.target.closest(SEL) : null;
      if (activeEl && activeEl !== hit) {
        reset(activeEl);
        activeEl = null;
      }
      if (!hit || hit.disabled) return;
      activeEl = hit;
      const r = hit.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      hit.classList.add("is-mag-hover");
      hit.style.setProperty("--mx", (nx * 4.5).toFixed(2) + "px");
      hit.style.setProperty("--my", (ny * 3.5).toFixed(2) + "px");
    }, { passive: true });

    document.addEventListener("pointerdown", () => {
      if (activeEl) { reset(activeEl); activeEl = null; }
    }, { passive: true });

    window.addEventListener("blur", () => {
      if (activeEl) { reset(activeEl); activeEl = null; }
    });
  }

  /* ==========================================================
     15. SHARE SHEET INTERAKTIF (Pilih Tujuan Bagikan + Edit Kalimat Ajakan UM)
     ========================================================== */
  function setupShareSheet() {
    const dlg = $("#share-dialog");
    if (!dlg) return;
    let curUrl = "", curBlob = null, curName = "um-expo.png", curShareUrl = "https://um-expo-campus.vercel.app";

    const revoke = () => {
      if (curUrl) { URL.revokeObjectURL(curUrl); curUrl = ""; }
    };
    dlg.addEventListener("close", revoke);

    const canNativeFiles = (blob, name) => {
      if (!blob || !navigator.canShare || typeof File === "undefined") return false;
      try { return navigator.canShare({ files: [new File([blob], name, { type: "image/png" })] }); }
      catch (e) { return false; }
    };

    const canCopyImage = () => !!(navigator.clipboard && typeof navigator.clipboard.write === "function" && typeof window.ClipboardItem === "function");

    window.openShareSheet = function (opts = {}) {
      if (window.UMOffline && !window.UMOffline.requireOnline(opts.title || "Bagikan")) return;
      revoke();
      curBlob = opts.blob || null;
      curName = opts.filename || "um-expo.png";
      curShareUrl = opts.url || "https://um-expo-campus.vercel.app";
      curUrl = curBlob ? URL.createObjectURL(curBlob) : "";
      const nativeOk = canNativeFiles(curBlob, curName);
      const copyImgOk = canCopyImage();

      dlg.innerHTML = `
        <div class="share-dlg__head">
          <div>
            <h3 id="share-dialog-title">${esc(opts.title || "Bagikan ke Temanmu")}</h3>
            <p class="share-dlg__sub">Edit caption dan pilih tujuan bagikan</p>
          </div>
          <button type="button" class="dlg__close" data-share-close aria-label="Tutup jendela bagikan">✕</button>
        </div>
        <div class="share-dlg__body">
          <div class="share-preview-row">
            ${curUrl ? `<figure class="share-thumb"><img src="${curUrl}" alt="Pratinjau gambar siap dibagikan"></figure>` : ""}
            <div class="share-cap-box">
              <div class="share-cap-head">
                <label for="share-caption">Caption</label>
                <button type="button" class="share-mini-copy" id="share-copy-txt">Salin Teks</button>
              </div>
              <textarea id="share-caption" class="share-textarea" rows="4">${esc(opts.caption || "")}</textarea>
            </div>
          </div>

          <div class="share-sec">
            <span class="share-sec__lbl">Bagikan ke Aplikasi</span>
            <div class="share-grid">
              ${nativeOk ? `<button type="button" class="share-app share-app--native" data-share-act="native">
                <span class="share-app__ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg></span>
                <strong>IG Story / Aplikasi HP</strong>
                <small>Kirim gambar + caption</small>
              </button>` : ""}
              <button type="button" class="share-app share-app--wa" data-share-act="wa">
                <span class="share-app__ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.79 14.01c-.24.68-1.42 1.3-1.97 1.38-.5.08-1.15.11-1.85-.11-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.29-5.06-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.84 2.05.91 2.2.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.45.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.13 1.01 2.09 1.33 2.39 1.48.3.15.47.12.65-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.35.07.12.07.72-.17 1.4z"/></svg></span>
                <strong>WhatsApp</strong>
                <small>Kirim ke chat / grup</small>
              </button>
              <button type="button" class="share-app share-app--tg" data-share-act="tg">
                <span class="share-app__ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M21.9 4.2c.2-.8-.5-1.4-1.2-1.1L2.6 10.2c-.8.3-.8 1.5.1 1.8l4.5 1.4 1.7 5.3c.2.7 1.1.9 1.6.4l2.5-2.5 4.8 3.5c.6.4 1.5.1 1.7-.7L21.9 4.2zM8.4 13.1l9.2-5.8-7.4 7.1-.3 2.9-1.5-4.2z"/></svg></span>
                <strong>Telegram</strong>
                <small>Bagikan ke teman</small>
              </button>
              <button type="button" class="share-app share-app--x" data-share-act="x">
                <span class="share-app__ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></span>
                <strong>X / Twitter</strong>
                <small>Posting caption</small>
              </button>
              ${copyImgOk && curBlob ? `<button type="button" class="share-app" data-share-act="copy-img">
                <span class="share-app__ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></span>
                <strong>Salin Gambar</strong>
                <small>Tempel ke WA / IG Web</small>
              </button>` : ""}
              ${curBlob ? `<button type="button" class="share-app share-app--dl${copyImgOk ? " share-app--wide" : ""}" data-share-act="download">
                <span class="share-app__ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></span>
                <strong>Simpan PNG</strong>
                <small>Simpan ke galeri untuk IG Story / Status WA</small>
              </button>` : ""}
            </div>
          </div>
          <p class="share-status" id="share-status" role="status" aria-live="polite"></p>
        </div>
      `;

      const capEl = $("#share-caption", dlg);
      const statusEl = $("#share-status", dlg);
      let statusTimer = 0;
      const setStatus = (t, autoClear = true) => {
        if (!statusEl) return;
        clearTimeout(statusTimer);
        statusEl.textContent = t;
        if (t && autoClear) {
          statusTimer = setTimeout(() => { statusEl.textContent = ""; }, 2800);
        }
      };
      const getCaption = () => (capEl ? capEl.value.trim() : "") || (opts.caption || "");

      const copyText = async () => {
        const txt = getCaption();
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(txt);
          } else {
            capEl.select();
            document.execCommand("copy");
          }
          setStatus("Caption tersalin.");
          if (window.UMSfx) window.UMSfx.star();
        } catch (e) {
          setStatus("Silakan salin teks secara manual.", false);
        }
      };

      const copyBtn = $("#share-copy-txt", dlg);
      if (copyBtn) copyBtn.onclick = copyText;

      dlg.onclick = async (e) => {
        if (e.target === dlg || e.target.closest("[data-share-close]")) {
          if (window.UMSfx) window.UMSfx.pop();
          dlg.close();
          return;
        }
        const btn = e.target.closest("[data-share-act]");
        if (!btn) return;
        const act = btn.dataset.shareAct;
        const txt = getCaption();
        if (window.UMSfx) window.UMSfx.pop();

        if (act === "native" && curBlob) {
          try {
            const file = new File([curBlob], curName, { type: "image/png" });
            await navigator.share({ files: [file], title: opts.title || "UM Expo 2027", text: txt });
            setStatus("Berhasil dibagikan.");
            if (window.UMSfx) window.UMSfx.star();
          } catch (err) {
            if (err && err.name !== "AbortError") setStatus("Gagal membuka menu bagikan perangkat.", false);
          }
          return;
        }
        if (act === "wa") {
          setStatus("");
          window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank", "noopener");
          return;
        }
        if (act === "tg") {
          setStatus("");
          window.open("https://t.me/share/url?url=" + encodeURIComponent(curShareUrl) + "&text=" + encodeURIComponent(txt.replace(curShareUrl, "").trim()), "_blank", "noopener");
          return;
        }
        if (act === "x") {
          setStatus("");
          window.open("https://twitter.com/intent/tweet?text=" + encodeURIComponent(txt), "_blank", "noopener");
          return;
        }
        if (act === "copy-img" && curBlob) {
          try {
            await navigator.clipboard.write([new window.ClipboardItem({ "image/png": curBlob })]);
            setStatus("Gambar tersalin ke clipboard.");
            if (window.UMSfx) window.UMSfx.star();
          } catch (err) {
            setStatus("Salin gambar tidak didukung browser ini. Gunakan Simpan PNG.", false);
          }
          return;
        }
        if (act === "download" && curBlob) {
          const dlUrl = URL.createObjectURL(curBlob);
          const a = document.createElement("a");
          a.href = dlUrl;
          a.download = curName;
          a.style.display = "none";
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(dlUrl), 8000);
          setStatus("Gambar berhasil disimpan.");
          if (window.UMSfx) window.UMSfx.star();
        }
      };

      if (window.UMSfx) window.UMSfx.pop();
      if (!dlg.open) dlg.showModal();
    };
  }

  setupFacultyAtmosphere();
  setupMagneticButtons();
  setupShareSheet();
  window.addEventListener("um:net-change", (e) => {
    const sd = $("#share-dialog");
    if (e && e.detail && e.detail.offline && sd && sd.open) sd.close();
  });
  setupCakraCompanion();
  setupSpotlightHover();
  setupParallax();
  setupLightbox();
  setupSoftRipple();
};
