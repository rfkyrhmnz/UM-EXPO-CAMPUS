/* interactive.js — Bandingkan 2 Prodi UM, Scroll Progress, Confetti Quiz & Spotlight */
window.initInteractive = function () {
  "use strict";
  const { $, esc } = UI;
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rpShort = (n) => n >= 1e6
    ? "Rp" + (n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 2 }) + " jt"
    : "Rp" + Math.round(n / 1000).toLocaleString("id-ID") + " rb";

  /* Helper B.6: Smooth Number Rolling (cubic-out) agar perubahan angka mengalir halus */
  const rollRafMap = new WeakMap();
  window.animateNumber = function (el, from, to, fmt, dur = 540) {
    if (!el) return;
    const prevRaf = rollRafMap.get(el);
    if (prevRaf) cancelAnimationFrame(prevRaf);
    if (reducedMotion() || !isFinite(from) || !isFinite(to) || Math.abs(to - from) < 0.001) {
      el.textContent = fmt(to);
      return;
    }
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * ease);
      if (p < 1) rollRafMap.set(el, requestAnimationFrame(tick));
      else rollRafMap.delete(el);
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
                <div class="duel-bar-lbl"><span>A · ${esc(A.p.n)}</span><strong data-roll="dtA">${A.p.cap.dt} kursi</strong></div>
                <div class="duel-track"><span data-bar="dtA" style="width:${pm ? pm.dtPctA : dtPctA}%"></span></div>
              </div>
              <div class="duel-bar-item" style="--dc:${colB}">
                <div class="duel-bar-lbl"><span>B · ${esc(B.p.n)}</span><strong data-roll="dtB">${B.p.cap.dt} kursi</strong></div>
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
                <div class="duel-bar-lbl"><span>A · ${esc(A.p.n)}</span><strong data-roll="kA">${esc(oddsText(A.p.ketat))}</strong></div>
                <div class="duel-track"><span data-bar="kA" style="width:${pm ? pm.kPctA : kPctA}%"></span></div>
              </div>
              <div class="duel-bar-item" style="--dc:${colB}">
                <div class="duel-bar-lbl"><span>B · ${esc(B.p.n)}</span><strong data-roll="kB">${esc(oddsText(B.p.ketat))}</strong></div>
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
                <div class="duel-bar-lbl"><span data-roll="uA">A · UKT s.d. ${rpShort(uktMaxA)}</span><strong>IPI ${rpShort(A.p.ipi[0])} / ${rpShort(A.p.ipi[1])}</strong></div>
                <div class="duel-track"><span data-bar="uA" style="width:${pm ? pm.uPctA : uPctA}%"></span></div>
              </div>
              <div class="duel-bar-item" style="--dc:${colB}">
                <div class="duel-bar-lbl"><span data-roll="uB">B · UKT s.d. ${rpShort(uktMaxB)}</span><strong>IPI ${rpShort(B.p.ipi[0])} / ${rpShort(B.p.ipi[1])}</strong></div>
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
        requestAnimationFrame(() => {
          const targets = { dtA: dtPctA, dtB: dtPctB, kA: kPctA, kB: kPctB, uA: uPctA, uB: uPctB };
          Object.entries(targets).forEach(([k, pct]) => {
            const sp = board.querySelector(`[data-bar="${k}"]`);
            if (sp) sp.style.width = pct + "%";
          });
        });
        window.animateNumber(board.querySelector('[data-roll="dtA"]'), pm.dtA, A.p.cap.dt, (v) => `${Math.round(v)} kursi`, 520);
        window.animateNumber(board.querySelector('[data-roll="dtB"]'), pm.dtB, B.p.cap.dt, (v) => `${Math.round(v)} kursi`, 520);
        window.animateNumber(board.querySelector('[data-roll="kA"]'), pm.kA, A.p.ketat, (v) => oddsText(Math.max(0.1, v)), 560);
        window.animateNumber(board.querySelector('[data-roll="kB"]'), pm.kB, B.p.ketat, (v) => oddsText(Math.max(0.1, v)), 560);
        window.animateNumber(board.querySelector('[data-roll="uA"]'), pm.uA, uktMaxA, (v) => `A · UKT s.d. ${rpShort(v)}`, 560);
        window.animateNumber(board.querySelector('[data-roll="uB"]'), pm.uB, uktMaxB, (v) => `B · UKT s.d. ${rpShort(v)}`, 560);
      }
      prevMetrics = { dtA: A.p.cap.dt, dtB: B.p.cap.dt, kA: A.p.ketat, kB: B.p.ketat, uA: uktMaxA, uB: uktMaxB, dtPctA, dtPctB, kPctA, kPctB, uPctA, uPctB };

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
      const hitA = byId(idA);
      selA.value = hitA.p.id;
      selB.value = byId(idB).p.id;
      root.classList.add("is-duel-live");
      renderBoard(true);
      root.scrollIntoView({ behavior: "smooth", block: "start" });
      if (window.notifyCakra) window.notifyCakra("Siap! Yuk bandingkan langsung 2 prodi incaranmu!", hitA.f);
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
     4B. FILTER PINTAR: CEK PELUANG CEPAT RAPOR SNBP & SKOR UTBK (Pop-up Modal)
     ========================================================== */
  function setupScoreFinder() {
    const teaser = $("#score-finder");
    const dlg = $("#finder-dialog");
    if (!teaser || !dlg || typeof FACULTIES === "undefined") return;

    const all = [];
    FACULTIES.forEach((f) => f.prodi.forEach((p) => all.push({ f, p })));
    const interests = typeof INTERESTS !== "undefined" ? INTERESTS : [];
    const fmtDec = (n) => Number(n).toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const akrCls = (a) => /^(Unggul|A)$/i.test(a) ? "badge--akr-top" : /Baik Sekali/i.test(a) ? "badge--akr-high" : /^(Baik|B|Terakreditasi)$/i.test(a) ? "badge--akr-mid" : "badge--akr-new";

    let mode = "snbp";
    let snbpVal = 87.5;
    let utbkVal = 605;
    let tag = "all";
    let zone = "aman";
    let mounted = false;

    /* Kartu ringkas di halaman Jurusan agar tetap bersih dan rapi */
    teaser.innerHTML = `
      <div class="finder-teaser__copy">
        <span class="finder-teaser__pill">Cek Peluang Cepat · 80 Prodi UM</span>
        <h3>Rapor atau Skor UTBK-ku Cocok di Prodi Mana?</h3>
        <p>Masukkan nilai rata-rata rapor SNBP atau target skor UTBK untuk melihat pemetaan 80 prodi UM di zona Aman, Kompetitif, dan Tantangan.</p>
      </div>
      <div class="finder-teaser__acts">
        <button type="button" class="btn btn--accent" data-open-finder="snbp">Cek Peluang Sekarang →</button>
      </div>`;

    let rangeEl, valEl, lblEl, subEl, ticksEl, listEl, bodyEl;

    const syncSliderMeta = () => {
      if (!rangeEl) return;
      if (mode === "snbp") {
        rangeEl.min = "78"; rangeEl.max = "96"; rangeEl.step = "0.5"; rangeEl.value = String(snbpVal);
        lblEl.textContent = "Rata-rata Nilai Rapor (Semester 1–5)";
        subEl.textContent = "Skala 78,0 – 96,0";
        ticksEl.innerHTML = "<span>78</span><span>84</span><span>90</span><span>96</span>";
        valEl.textContent = fmtDec(snbpVal);
      } else {
        rangeEl.min = "480"; rangeEl.max = "740"; rangeEl.step = "5"; rangeEl.value = String(utbkVal);
        lblEl.textContent = "Target Skor UTBK–SNBT";
        subEl.textContent = "Skala 480 – 740";
        ticksEl.innerHTML = "<span>480</span><span>565</span><span>650</span><span>740</span>";
        valEl.textContent = String(utbkVal);
      }
      const pct = ((Number(rangeEl.value) - Number(rangeEl.min)) / (Number(rangeEl.max) - Number(rangeEl.min))) * 100;
      rangeEl.style.setProperty("--fpct", pct.toFixed(1) + "%");
    };

    const classify = (item, val) => {
      const est = mode === "snbp" ? (item.p.snbpEst || [82, 87]) : (item.p.utbkEst || [540, 595]);
      const [lo, hi] = est;
      const safeLine = lo + (hi - lo) * 0.62;
      const margin = mode === "snbp" ? 1.5 : 22;
      if (val >= safeLine) return { z: "aman", est, dist: Math.abs(val - hi) };
      if (val >= lo - margin) return { z: "kompetitif", est, dist: Math.abs(val - (lo + hi) / 2) };
      return { z: "tantangan", est, dist: lo - val };
    };

    const render = () => {
      if (!listEl) return;
      const val = mode === "snbp" ? snbpVal : utbkVal;
      const filtered = tag === "all" ? all : all.filter((x) => x.p.tags && x.p.tags.includes(tag));
      const buckets = { aman: [], kompetitif: [], tantangan: [] };
      filtered.forEach((item) => {
        const info = classify(item, val);
        buckets[info.z].push({ ...item, ...info });
      });
      buckets.aman.sort((a, b) => a.p.ketat - b.p.ketat);
      buckets.kompetitif.sort((a, b) => a.dist - b.dist);
      buckets.tantangan.sort((a, b) => a.dist - b.dist);

      $("#fz-cnt-aman", dlg).textContent = String(buckets.aman.length);
      $("#fz-cnt-kompetitif", dlg).textContent = String(buckets.kompetitif.length);
      $("#fz-cnt-tantangan", dlg).textContent = String(buckets.tantangan.length);

      let curList = buckets[zone] || [];
      if (!curList.length) {
        const fallback = ["aman", "kompetitif", "tantangan"].find((k) => buckets[k].length);
        if (fallback && fallback !== zone) {
          zone = fallback;
          dlg.querySelectorAll("[data-fzone]").forEach((b) => {
            const on = b.dataset.fzone === zone;
            b.classList.toggle("is-active", on);
            b.setAttribute("aria-selected", String(on));
          });
          curList = buckets[zone];
        }
      }

      const zMeta = {
        aman: { lbl: "Peluang Aman", cls: "finder-tag--aman" },
        kompetitif: { lbl: "Kompetitif", cls: "finder-tag--komp" },
        tantangan: { lbl: "Tantangan", cls: "finder-tag--tant" },
      }[zone];

      if (!curList.length) {
        listEl.innerHTML = `<p class="finder-empty">Belum ada prodi di kategori ini. Coba geser skor atau pilih "Semua Bidang".</p>`;
      } else {
        listEl.innerHTML = curList.map(({ f, p, est }) => {
          const col = f.ink || (f.color === "#FFFFFF" ? "#0B3C8C" : f.color);
          const estTxt = mode === "snbp" ? `Rapor ${fmtDec(est[0])}–${fmtDec(est[1])}` : `UTBK ${est[0]}–${est[1]}`;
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
              <div class="finder-item__meta">
                <span>Est. <b>${estTxt}</b></span>
                <span>DT 2026: <b>${p.cap.dt}</b></span>
                <span>Keketatan: <b>${fmtDec(p.ketat)}%</b></span>
                ${p.snbpMapel ? `<span>Mapel SNBP: <b>${esc(p.snbpMapel)}</b></span>` : ""}
              </div>
              <div class="finder-item__acts">
                <button type="button" class="prodi__calc" data-calc-prodi="${esc(p.id)}">Cek UKT &amp; IPI →</button>
                <button type="button" class="wish-btn wish-btn--sm" data-wish-toggle="${esc(p.id)}" aria-pressed="false"><span class="wish-btn__ic" aria-hidden="true">☆</span><span>Simpan</span></button>
              </div>
            </article>`;
        }).join("");
      }

      if (window.UMWishlist) window.UMWishlist.syncButtons(listEl);
    };

    const mountModal = () => {
      if (mounted) return;
      mounted = true;
      dlg.innerHTML = `
        <div class="finder-dlg__head">
          <div>
            <span class="finder-dlg__pill">Cek Peluang Cepat · 80 Prodi UM</span>
            <h3 id="finder-dialog-title">Rapor atau Skor UTBK-ku Cocok di Mana?</h3>
          </div>
          <div class="finder-dlg__head-r">
            <div class="finder-modes" role="tablist" aria-label="Pilih mode skor">
              <button type="button" class="finder-mode is-active" role="tab" aria-selected="true" data-fmode="snbp">Rapor SNBP</button>
              <button type="button" class="finder-mode" role="tab" aria-selected="false" data-fmode="utbk">Skor UTBK</button>
            </div>
            <button type="button" class="dlg__close finder-dlg__close" data-finder-close aria-label="Tutup cek peluang">✕</button>
          </div>
        </div>
        <div class="finder-dlg__top">
          <div class="finder-ctrl">
            <div class="finder-slider-row">
              <div class="finder-slider-lbl">
                <label for="finder-range" id="finder-range-lbl">Rata-rata Nilai Rapor (Semester 1–5)</label>
                <small id="finder-range-sub">Skala 78,0 – 96,0</small>
              </div>
              <output class="finder-val" id="finder-val" for="finder-range">87,5</output>
            </div>
            <input type="range" class="finder-range" id="finder-range" min="78" max="96" step="0.5" value="87.5">
            <div class="finder-ticks" id="finder-ticks" aria-hidden="true">
              <span>78</span><span>84</span><span>90</span><span>96</span>
            </div>
          </div>
          <div class="finder-chips" id="finder-chips" aria-label="Saring berdasarkan bidang minat">
            <button type="button" class="finder-chip is-active" data-ftag="all" aria-pressed="true">Semua Bidang</button>
            ${interests.map((t) => `<button type="button" class="finder-chip" data-ftag="${esc(t.id)}" aria-pressed="false">${esc(t.label)}</button>`).join("")}
          </div>
          <div class="finder-zones" role="tablist" aria-label="Zona peluang prodi">
            <button type="button" class="finder-zone finder-zone--aman is-active" role="tab" aria-selected="true" data-fzone="aman">
              <span class="finder-zone__dot" aria-hidden="true"></span>
              <span>Aman</span>
              <strong id="fz-cnt-aman">0</strong>
            </button>
            <button type="button" class="finder-zone finder-zone--komp" role="tab" aria-selected="false" data-fzone="kompetitif">
              <span class="finder-zone__dot" aria-hidden="true"></span>
              <span>Kompetitif</span>
              <strong id="fz-cnt-kompetitif">0</strong>
            </button>
            <button type="button" class="finder-zone finder-zone--tant" role="tab" aria-selected="false" data-fzone="tantangan">
              <span class="finder-zone__dot" aria-hidden="true"></span>
              <span>Tantangan</span>
              <strong id="fz-cnt-tantangan">0</strong>
            </button>
          </div>
        </div>
        <div class="finder-dlg__body" id="finder-dlg-body">
          <div class="finder-list" id="finder-list" aria-live="polite"></div>
          <p class="small finder-note"><strong>Catatan jujur:</strong> Pemetaan ini estimasi awal berbasis daya tampung 2026 &amp; keketatan historis 2025, bukan batas resmi atau jaminan lolos SNPMB/UM.</p>
        </div>`;

      rangeEl = $("#finder-range", dlg);
      valEl = $("#finder-val", dlg);
      lblEl = $("#finder-range-lbl", dlg);
      subEl = $("#finder-range-sub", dlg);
      ticksEl = $("#finder-ticks", dlg);
      listEl = $("#finder-list", dlg);
      bodyEl = $("#finder-dlg-body", dlg);

      rangeEl.addEventListener("input", () => {
        if (mode === "snbp") snbpVal = Number(rangeEl.value);
        else utbkVal = Number(rangeEl.value);
        syncSliderMeta();
        render();
      });

      dlg.addEventListener("click", (e) => {
        if (e.target === dlg || e.target.closest("[data-finder-close]")) {
          dlg.close();
          return;
        }
        const mBtn = e.target.closest("[data-fmode]");
        if (mBtn && mBtn.dataset.fmode !== mode) {
          mode = mBtn.dataset.fmode;
          dlg.querySelectorAll("[data-fmode]").forEach((b) => {
            const on = b.dataset.fmode === mode;
            b.classList.toggle("is-active", on);
            b.setAttribute("aria-selected", String(on));
          });
          syncSliderMeta();
          render();
          if (bodyEl) bodyEl.scrollTop = 0;
          trackEvent("score_finder_mode", { mode });
          return;
        }
        const cBtn = e.target.closest("[data-ftag]");
        if (cBtn) {
          tag = cBtn.dataset.ftag;
          dlg.querySelectorAll("[data-ftag]").forEach((b) => {
            const on = b.dataset.ftag === tag;
            b.classList.toggle("is-active", on);
            b.setAttribute("aria-pressed", String(on));
          });
          render();
          if (bodyEl) bodyEl.scrollTop = 0;
          return;
        }
        const zBtn = e.target.closest("[data-fzone]");
        if (zBtn) {
          zone = zBtn.dataset.fzone;
          dlg.querySelectorAll("[data-fzone]").forEach((b) => {
            const on = b.dataset.fzone === zone;
            b.classList.toggle("is-active", on);
            b.setAttribute("aria-selected", String(on));
          });
          render();
          if (bodyEl) bodyEl.scrollTop = 0;
        }
      });
    };

    const openFinder = (startMode) => {
      mountModal();
      if (startMode === "snbp" || startMode === "utbk") {
        mode = startMode;
        dlg.querySelectorAll("[data-fmode]").forEach((b) => {
          const on = b.dataset.fmode === mode;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", String(on));
        });
      }
      syncSliderMeta();
      render();
      if (!dlg.open) dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
      if (bodyEl) bodyEl.scrollTop = 0;
      trackEvent("score_finder_open", { mode });
    };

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
     6. PARALLAX DEPTH HALUS DI HERO, MOTES & GALERI KAMPUS (B.7)
     ========================================================== */
  function setupParallax() {
    if (reducedMotion()) return;
    const secs = [...document.querySelectorAll(".hero, .section--video, .section--showcase")];
    const heroFrame = $(".hero__frame");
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
        ${list.length ? `<div class="wish-dlg__share">
          <button type="button" class="btn btn--primary wish-dlg__wa" data-wish-wa>Kirim ke WhatsApp ↗</button>
          <button type="button" class="btn btn--secondary wish-dlg__dl" data-wish-dl>Unduh Kartu Incaran</button>
        </div>
        <div class="wish-dlg__foot">
          ${list.length >= 2 ? `<button type="button" class="btn btn--accent" data-wish-compare>Bandingkan 2 Prodi Teratas →</button>` : `<span class="wish-dlg__hint">Simpan 1 prodi lagi untuk langsung dibandingkan berdampingan.</span>`}
          <button type="button" class="btn btn--ghost wish-dlg__clear" data-wish-clear>Kosongkan</button>
        </div>` : ""}`;
    };

    /* A.4: Kirim ringkasan rapi ke WhatsApp (buat diskusi dengan orang tua / guru BK) */
    const shareWhatsApp = () => {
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

        /* Latar kertas cerah hangat seragam UM */
        const bg = x.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, "#FFFDF7"); bg.addColorStop(0.55, "#F3F7FF"); bg.addColorStop(1, "#FFF7E2");
        x.fillStyle = bg; x.fillRect(0, 0, W, H);

        /* Banner foto Kampus 1 UM di atas */
        x.save();
        x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(W, headerH - 22);
        x.quadraticCurveTo(W / 2, headerH + 22, 0, headerH - 22); x.closePath(); x.clip();
        const hb = x.createLinearGradient(0, 0, W, headerH);
        hb.addColorStop(0, "#061945"); hb.addColorStop(0.55, "#0B3C8C"); hb.addColorStop(1, "#184FB8");
        x.fillStyle = hb; x.fillRect(0, 0, W, headerH + 24);
        if (A.campus) {
          x.save(); x.globalAlpha = 0.82; drawCover(x, A.campus, 0, 0, W, headerH + 24, 0.42); x.restore();
          const sh = x.createLinearGradient(0, 0, 0, headerH + 24);
          sh.addColorStop(0, "rgba(6,22,64,0.52)"); sh.addColorStop(0.6, "rgba(8,30,84,0.68)"); sh.addColorStop(1, "rgba(6,20,58,0.88)");
          x.fillStyle = sh; x.fillRect(0, 0, W, headerH + 24);
        }
        x.strokeStyle = "#FFB703"; x.lineWidth = 8;
        x.beginPath(); x.moveTo(0, headerH - 24); x.quadraticCurveTo(W / 2, headerH + 20, W, headerH - 24); x.stroke();
        x.restore();

        /* Masthead logo UM + UM EXPO */
        if (A.emblem || A.brand) {
          const bw = A.brand ? Math.round(42 * (A.brand.naturalWidth / A.brand.naturalHeight)) : 0;
          const pw = A.emblem && A.brand ? 102 + bw : (A.emblem ? 78 : 34 + bw);
          x.fillStyle = "#FFFFFF"; rr(x, 60, 42, pw, 66, 18); x.fill();
          if (A.emblem) x.drawImage(A.emblem, 72, 51, 48, 48);
          if (A.emblem && A.brand) {
            x.fillStyle = "#D6E0F0"; x.fillRect(130, 56, 2, 36);
            x.drawImage(A.brand, 144, 54, bw, 42);
          } else if (A.brand) { x.drawImage(A.brand, 72, 54, bw, 42); }
        }
        x.fillStyle = "#FFB703"; rr(x, W - 212, 48, 152, 48, 24); x.fill();
        x.fillStyle = "#061433"; x.font = "800 20px 'Plus Jakarta Sans', sans-serif";
        x.textAlign = "center"; x.fillText("UM EXPO", W - 136, 79); x.textAlign = "left";

        x.fillStyle = "#FFE074"; x.font = "800 18px 'Plus Jakarta Sans', sans-serif";
        x.fillText(`★ DAFTAR INCARAN · ${list.length} PRODI PILIHAN`, 60, 162);
        x.fillStyle = "#FFFFFF"; x.font = "800 54px 'Plus Jakarta Sans', sans-serif";
        x.fillText("Prodi Incaranku di UM", 60, 224);
        x.fillStyle = "#E2EEFF"; x.font = "500 21px Inter, sans-serif";
        x.fillText("Ringkasan pilihan jurusan untuk diskusi bareng orang tua & guru BK", 60, 266);

        /* Daftar Kartu Prodi Incaran (dengan maskot Cakra tiap fakultas!) */
        let cy = headerH + 28;
        list.forEach(({ f, p }, i) => {
          const cx = 60, cw = W - 120;
          x.save();
          x.fillStyle = "rgba(11,60,140,0.10)"; rr(x, cx + 6, cy + 7, cw, rowH, 26); x.fill();
          x.restore();
          x.fillStyle = "#FFFFFF"; rr(x, cx, cy, cw, rowH, 26); x.fill();
          x.strokeStyle = "rgba(11,60,140,0.20)"; x.lineWidth = 2; rr(x, cx, cy, cw, rowH, 26); x.stroke();

          /* Pita samping kiri biru royal UM + nomor */
          x.save(); rr(x, cx, cy, cw, rowH, 26); x.clip();
          const bar = x.createLinearGradient(cx, cy, cx, cy + rowH);
          bar.addColorStop(0, "#071D52"); bar.addColorStop(1, "#184FB8");
          x.fillStyle = bar; x.fillRect(cx, cy, 86, rowH);
          x.fillStyle = "#FFB703"; x.fillRect(cx + 82, cy, 4, rowH);
          x.restore();

          x.fillStyle = "#FFE074"; x.font = "800 32px 'Plus Jakarta Sans', sans-serif";
          x.textAlign = "center"; x.fillText(String(i + 1), cx + 42, cy + 100); x.textAlign = "left";

          /* Info prodi */
          const tx = cx + 112;
          x.fillStyle = f.color || "#0B3C8C";
          x.beginPath(); x.arc(tx + 7, cy + 34, 7, 0, Math.PI * 2); x.fill();
          x.strokeStyle = "#CBD5E1"; x.lineWidth = 1.4; x.stroke();
          x.fillStyle = "#0B3C8C"; x.font = "800 18px 'Plus Jakarta Sans', sans-serif";
          x.fillText(`${f.short} · ${f.name}`, tx + 22, cy + 40, cw - 290);

          if (p.akr) {
            const ak = "Akreditasi " + p.akr;
            x.font = "800 16px 'Plus Jakarta Sans', sans-serif";
            const aw = Math.min(220, x.measureText(ak).width + 24);
            x.fillStyle = "#DCFCE7"; rr(x, cx + cw - 134 - aw, cy + 18, aw, 32, 16); x.fill();
            x.fillStyle = "#166534"; x.fillText(ak, cx + cw - 122 - aw, cy + 40, aw - 20);
          }

          x.fillStyle = "#071A4B"; x.font = "800 30px 'Plus Jakarta Sans', sans-serif";
          x.fillText(`${p.lvl} ${p.n}`, tx, cy + 88, cw - 245);

          const uktMin = p.ukt ? rpShort(p.ukt[0]) : "-", uktMax = p.ukt ? rpShort(p.ukt[p.ukt.length - 1]) : "-";
          x.fillStyle = "#334155"; x.font = "700 18px Inter, sans-serif";
          x.fillText(`DT 2026: ${p.cap ? p.cap.dt : "-"} kursi  ·  Keketatan: ${typeof p.ketat === "number" ? fmtDec(p.ketat) + "%" : "-"}  ·  UKT: ${uktMin}–${uktMax}`, tx, cy + 122, cw - 245);

          if (p.snbpEst && p.utbkEst) {
            x.fillStyle = "#526382"; x.font = "600 17px Inter, sans-serif";
            x.fillText(`Est. Rapor SNBP: ${fmtDec(p.snbpEst[0])}–${fmtDec(p.snbpEst[1])}  ·  Est. Skor UTBK: ${p.utbkEst[0]}–${p.utbkEst[1]}`, tx, cy + 150, cw - 245);
          }

          /* Maskot Cakra fakultas di sisi kanan kartu */
          const fm = A["m" + i] || A.cakra;
          if (fm) {
            const mh = 132, mw = Math.round(mh * (fm.naturalWidth / fm.naturalHeight));
            x.save();
            x.fillStyle = "#EFF5FF"; x.beginPath(); x.arc(cx + cw - 68, cy + rowH / 2, 54, 0, Math.PI * 2); x.fill();
            x.drawImage(fm, Math.round(cx + cw - 68 - mw / 2), cy + Math.round((rowH - mh) / 2), mw, mh);
            x.restore();
          }
          cy += rowH + rowGap;
        });

        /* Footer banner dengan QR Code */
        const fy = cy + 10, fx = 60, fw = W - 120, fh = 226;
        const fb = x.createLinearGradient(fx, fy, fx + fw, fy + fh);
        fb.addColorStop(0, "#061945"); fb.addColorStop(0.55, "#0B3C8C"); fb.addColorStop(1, "#184FB8");
        x.fillStyle = fb; rr(x, fx, fy, fw, fh, 30); x.fill();

        x.fillStyle = "#FFFFFF"; rr(x, fx + 26, fy + 24, 178, 178, 20); x.fill();
        if (A.qr) {
          x.save(); x.imageSmoothingEnabled = false;
          x.drawImage(A.qr, fx + 38, fy + 36, 154, 154);
          x.restore();
        }
        const rx = fx + 228;
        x.fillStyle = "#FFD452"; x.font = "800 30px 'Plus Jakarta Sans', sans-serif";
        x.fillText("Siap melangkah ke UM!", rx, fy + 64);
        x.fillStyle = "#E6F0FF"; x.font = "500 19px Inter, sans-serif";
        x.fillText("Scan QR atau buka web ini untuk cek UKT, jalur masuk & quiz:", rx, fy + 98, fw - 375);
        x.fillStyle = "#FFB703"; rr(x, rx, fy + 118, 380, 52, 16); x.fill();
        x.fillStyle = "#061433"; x.font = "800 22px 'Plus Jakarta Sans', sans-serif";
        x.fillText("um-expo-campus.vercel.app", rx + 20, fy + 151);
        x.fillStyle = "#CBE0FF"; x.font = "600 16px Inter, sans-serif";
        x.fillText("Portal resmi kampus: um.ac.id · seleksi.um.ac.id", rx, fy + 196);

        if (A.cakra) {
          const ch = 122, cw = Math.round(ch * (A.cakra.naturalWidth / A.cakra.naturalHeight));
          x.drawImage(A.cakra, fx + fw - cw - 18, fy + fh - ch - 14, cw, ch);
        }

        x.fillStyle = "#526382"; x.font = "600 17px Inter, sans-serif"; x.textAlign = "center";
        x.fillText("Catatan diskusi calon maba · Bukan situs resmi penerimaan UM · UM Expo", W / 2, fy + fh + 38);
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
        if (window.notifyCakra) window.notifyCakra(`${hit.p.lvl} ${hit.p.n} dihapus dari daftar incaran.`, hit.f);
        trackEvent("wishlist_remove", { prodi: hit.p.n });
        return;
      }
      if (ids.length >= MAX) {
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

  setupScrollProgress();
  setupWishlist();
  setupScoreFinder();
  setupProdiDuel();
  setupSpotlightHover();
  setupParallax();
  setupLightbox();
  setupSoftRipple();
};
