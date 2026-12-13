/* interactive.js — Adu 2 Prodi UM, Mitos vs Fakta 3D Flip, Paspor Calon Maba, Confetti, Marquee & Scroll Progress */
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
     3. CANVAS CONFETTI CELEBRATION BURST (Zero idle CPU)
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
    const palette = ["#FFB703", "#0B3C8C", "#38BDF8", "#10B981", "#F43F5E", "#FFE082", "#FFFFFF"];
    const parts = Array.from({ length: 68 }, () => {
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
        decay: 0.011 + Math.random() * 0.008,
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
     4. PASPOR CALON MABA UM (Gamifikasi 4 Stempel Misi)
     ========================================================== */
  const STORE_KEY = "um_expo_missions_v1";
  const loadDone = () => {
    try { const a = JSON.parse(sessionStorage.getItem(STORE_KEY) || "[]"); return Array.isArray(a) ? new Set(a) : new Set(); }
    catch (e) { return new Set(); }
  };
  const saveDone = (set) => {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify([...set])); } catch (e) {}
  };

  function setupPassport() {
    const fab = $("#passport-fab"), dlg = $("#passport-dialog"), toast = $("#xp-toast");
    if (!fab || !dlg || typeof MISSIONS === "undefined") return;
    const done = loadDone();
    let toastTimer = null;

    function showToast(msg, gold) {
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.toggle("is-gold", !!gold);
      toast.classList.add("is-show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove("is-show"), 3200);
    }

    function renderFab() {
      const n = done.size, total = MISSIONS.length, full = n >= total;
      fab.classList.toggle("is-complete", full);
      fab.innerHTML = `<span class="pass-fab__ic" aria-hidden="true">${full ? "★" : "✦"}</span><span class="pass-fab__txt">${full ? "Siap UM!" : "Misi"} <strong>${n}/${total}</strong></span>`;
      fab.setAttribute("aria-label", `Buka Paspor Calon Maba UM (${n} dari ${total} misi selesai)`);
    }

    function renderDialog() {
      const n = done.size, total = MISSIONS.length, pct = Math.round((n / total) * 100), full = n >= total;
      dlg.innerHTML = `
        <div class="pass-head">
          <div class="pass-head__info">
            <span class="pass-pill">${full ? "★ PASPOR LENGKAP" : "✦ PASPOR CALON MABA"}</span>
            <h3 id="passport-title">${full ? "Kamu Siap Jadi Maba UM!" : "Kumpulkan 4 Stempel Expo"}</h3>
            <p>${full ? "Keren! Kamu sudah mencoba semua fitur interaktif UM Expo." : "Coba fitur seru di web ini untuk membuka seluruh stempel."}</p>
          </div>
          <button type="button" class="dlg__close" data-close aria-label="Tutup paspor">✕</button>
        </div>
        <div class="pass-body">
          <div class="pass-prog">
            <div class="pass-prog__top"><span>Progres Penjelajahan</span><strong>${n} / ${total} Stempel (${pct}%)</strong></div>
            <div class="pass-prog__bar"><span style="width:${pct}%"></span></div>
          </div>
          <ul class="pass-list">${MISSIONS.map((m, idx) => {
            const ok = done.has(m.id);
            return `<li class="pass-item${ok ? " is-done" : ""}">
              <span class="pass-stamp" aria-hidden="true">${ok ? "✓" : "0" + (idx + 1)}</span>
              <div class="pass-item__txt">
                <strong>${esc(m.title)}</strong>
                <small>${esc(m.desc)}</small>
              </div>
              ${ok ? `<span class="pass-ok">Tercapai</span>` : `<a class="pass-go" href="${m.href}" data-pass-jump>${esc(m.cta)} →</a>`}
            </li>`;
          }).join("")}</ul>
        </div>`;
    }

    window.unlockMission = function (id) {
      const m = MISSIONS.find((x) => x.id === id);
      if (!m || done.has(id)) return;
      done.add(id);
      saveDone(done);
      renderFab();
      fab.classList.remove("is-pop"); void fab.offsetWidth; fab.classList.add("is-pop");
      if (done.size >= MISSIONS.length) {
        showToast("★ Paspor Lengkap 4/4! Kamu Siap Jadi Maba UM!", true);
        if (window.burstConfetti) window.burstConfetti();
      } else {
        showToast(`✦ Stempel Terbuka: ${m.title} (${done.size}/${MISSIONS.length})`, false);
      }
      trackEvent("mission_unlock", { mission: id, total: done.size });
    };

    fab.addEventListener("click", () => {
      renderDialog();
      dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
      trackEvent("passport_open", { done: done.size });
    });
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.closest("[data-close]") || e.target.closest("[data-pass-jump]")) {
        if (dlg.open) dlg.close();
      }
    });
    renderFab();
  }

  /* ==========================================================
     5. ADU 2 PRODI UM (Head-to-Head Official Data Comparison)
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
        <div>
          <span class="eyebrow">Interaktif · Bandingkan Prodi</span>
          <h3>Adu 2 Prodi UM</h3>
          <p class="duel-lead">Bingung pilih di antara dua jurusan? Adu langsung Daya Tampung 2026, Keketatan 2025, UKT, dan IPI Mandiri resminya di sini.</p>
        </div>
        <button type="button" class="btn btn--accent duel-rand" id="duel-rand">Acak Duel 🎲</button>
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
      /* Semakin kecil % keketatan = semakin ketat persaingan; semakin besar = peluang lebih longgar */
      const kNote = A.p.ketat === B.p.ketat ? "Tingkat persaingan setara"
        : (A.p.ketat < B.p.ketat ? `${A.p.n} lebih ketat · ${B.p.n} peluang lebih longgar` : `${B.p.n} lebih ketat · ${A.p.n} peluang lebih longgar`);

      const uktMaxA = A.p.ukt[A.p.ukt.length - 1], uktMaxB = B.p.ukt[B.p.ukt.length - 1];
      const uMax = Math.max(1, uktMaxA, uktMaxB);

      const cardSide = (item, col, side) => `
        <div class="duel-card" style="--dc:${col}">
          <div class="duel-card__top">
            <span class="duel-side-tag">PRODI ${side}</span>
            <span class="duel-fac-tag">${esc(item.f.short)}</span>
          </div>
          <h4>${esc(item.p.lvl)} ${esc(item.p.n)}</h4>
          <p class="duel-fac-name">${esc(item.f.name)}</p>
          <div class="duel-mini-q">
            <div><span>SNBP</span><strong>${item.p.cap.snbpBaru}</strong></div>
            <div><span>SNBT</span><strong>${item.p.cap.snbtBaru}</strong></div>
            <div><span>Mandiri</span><strong>${item.p.cap.mandiriBaru}</strong></div>
          </div>
          <button type="button" class="duel-ukt-btn" data-calc-prodi="${esc(item.p.id)}">Lihat UKT &amp; IPI →</button>
        </div>`;

      board.innerHTML = `
        <div class="duel-cards">
          ${cardSide(A, colA, "A")}
          ${cardSide(B, colB, "B")}
        </div>

        <div class="duel-metrics">
          <div class="duel-row">
            <div class="duel-row__head">
              <strong>Daya Tampung 2026</strong>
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
              <strong>Keketatan 2025 <small>(makin kecil % makin ketat)</small></strong>
              <span class="duel-badge duel-badge--warm">${esc(kNote)}</span>
            </div>
            <div class="duel-bars">
              <div class="duel-bar-item" style="--dc:${colA}">
                <div class="duel-bar-lbl"><span>A · ${esc(A.p.n)}</span><strong>${A.p.ketat.toLocaleString("id-ID", { minimumFractionDigits: 1 })}%</strong></div>
                <div class="duel-track"><span style="width:${kPctA}%"></span></div>
              </div>
              <div class="duel-bar-item" style="--dc:${colB}">
                <div class="duel-bar-lbl"><span>B · ${esc(B.p.n)}</span><strong>${B.p.ketat.toLocaleString("id-ID", { minimumFractionDigits: 1 })}%</strong></div>
                <div class="duel-track"><span style="width:${kPctB}%"></span></div>
              </div>
            </div>
          </div>

          <div class="duel-row">
            <div class="duel-row__head">
              <strong>Tarif UKT Gol. 1–7 &amp; IPI Mandiri</strong>
              <span class="duel-badge">SNBP &amp; SNBT Bebas IPI</span>
            </div>
            <div class="duel-bars">
              <div class="duel-bar-item" style="--dc:${colA}">
                <div class="duel-bar-lbl"><span>A · UKT ${rpShort(A.p.ukt[0])} – ${rpShort(uktMaxA)}/smt</span><strong>IPI: ${rpShort(A.p.ipi[0])} / ${rpShort(A.p.ipi[1])}</strong></div>
                <div class="duel-track"><span style="width:${Math.round((uktMaxA / uMax) * 100)}%"></span></div>
              </div>
              <div class="duel-bar-item" style="--dc:${colB}">
                <div class="duel-bar-lbl"><span>B · UKT ${rpShort(B.p.ukt[0])} – ${rpShort(uktMaxB)}/smt</span><strong>IPI: ${rpShort(B.p.ipi[0])} / ${rpShort(B.p.ipi[1])}</strong></div>
                <div class="duel-track"><span style="width:${Math.round((uktMaxB / uMax) * 100)}%"></span></div>
              </div>
            </div>
          </div>
        </div>`;

      syncPresetState();
      if (isUserAction) {
        if (window.unlockMission) window.unlockMission("duel");
        trackEvent("prodi_duel", { a: A.p.n, b: B.p.n });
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

    renderBoard(false);
  }

  /* ==========================================================
     6. MINI-GAME "MITOS vs FAKTA UM" (3D Flip Cards + Skor)
     ========================================================== */
  function setupMythGame() {
    const box = $("#myth-game");
    if (!box || typeof MYTHS === "undefined" || !MYTHS.length) return;

    let idx = 0, score = 0, answered = false, results = [];

    function render() {
      const total = MYTHS.length;
      if (idx >= total) {
        const rank = score >= 5 ? "Pakar Kampus UM!" : score >= 3 ? "Calon Maba Keren!" : "Makin Kenal UM!";
        box.innerHTML = `
          <div class="myth-done">
            <img class="myth-done__cakra" src="assets/img/cakra-wave.webp" alt="Cakra merayakan hasil tebak Mitos vs Fakta" width="112" height="109" loading="lazy" decoding="async">
            <span class="eyebrow eyebrow--dark">Selesai · Mitos vs Fakta UM</span>
            <h3>${esc(rank)}</h3>
            <p class="myth-score-big">${score}<span> / ${total} Tepat</span></p>
            <p class="myth-done__sub">Sekarang kamu makin paham fakta asli kuliah di Universitas Negeri Malang — nol salah paham lagi!</p>
            <div class="myth-done__dots" aria-hidden="true">${results.map((ok) => `<span class="${ok ? "is-ok" : "is-no"}">${ok ? "✓" : "×"}</span>`).join("")}</div>
            <div class="myth-done__actions">
              <button type="button" class="btn btn--accent" id="myth-replay">Main Lagi ↻</button>
              <a class="btn btn--glass" href="#quiz">Lanjut ke Quiz Minat →</a>
            </div>
          </div>`;
        if (window.unlockMission) window.unlockMission("myth");
        if (window.burstConfetti) window.burstConfetti();
        trackEvent("myth_game_complete", { score, total });
        return;
      }

      const m = MYTHS[idx];
      answered = false;
      box.innerHTML = `
        <div class="myth-top">
          <div class="myth-dots" aria-hidden="true">${MYTHS.map((_, k) => {
            const cls = k < idx ? (results[k] ? "is-ok" : "is-no") : (k === idx ? "is-cur" : "");
            return `<span class="${cls}"></span>`;
          }).join("")}</div>
          <span class="myth-score">Skor: <strong>${score}/${total}</strong></span>
        </div>

        <div class="myth-scene">
          <div class="myth-card" id="myth-card">
            <div class="myth-face myth-front">
              <div class="myth-front__head">
                <span class="myth-step">Kartu ${idx + 1} dari ${total}</span>
                <span class="myth-tag">Tebak yuk!</span>
              </div>
              <p class="myth-q">"${esc(m.q)}"</p>
              <div class="myth-btns">
                <button type="button" class="myth-btn myth-btn--myth" data-pick="false">
                  <span aria-hidden="true">✕</span> MITOS
                </button>
                <button type="button" class="myth-btn myth-btn--fact" data-pick="true">
                  <span aria-hidden="true">✓</span> FAKTA
                </button>
              </div>
            </div>

            <div class="myth-face myth-back" id="myth-back" aria-live="polite"></div>
          </div>
        </div>`;
    }

    box.addEventListener("click", (e) => {
      if (e.target.closest("#myth-replay")) {
        idx = 0; score = 0; results = []; render();
        return;
      }
      if (e.target.closest("#myth-next")) {
        idx++; render();
        return;
      }
      const btn = e.target.closest("[data-pick]");
      if (!btn || answered) return;
      answered = true;
      const pick = btn.dataset.pick === "true";
      const m = MYTHS[idx];
      const right = pick === m.isFact;
      if (right) score++;
      results.push(right);

      const back = $("#myth-back", box), card = $("#myth-card", box);
      if (back) {
        back.innerHTML = `
          <div class="myth-verdict ${right ? "is-right" : "is-wrong"}">
            <span>${right ? "✓ TEPAT SEKALI!" : "✦ HAMPIR TEPAT!"}</span>
            <strong class="myth-stamp ${m.isFact ? "is-fact" : "is-myth"}">${m.isFact ? "FAKTA" : "MITOS"}</strong>
          </div>
          <p class="myth-ans">${esc(m.ans)}</p>
          <button type="button" class="btn btn--accent myth-next" id="myth-next">
            ${idx + 1 < MYTHS.length ? "Kartu Berikutnya →" : "Lihat Skor Akhir →"}
          </button>`;
      }
      if (card) card.classList.add("is-flipped");
      if (right && window.burstConfetti) {
        const r = btn.getBoundingClientRect();
        window.burstConfetti(r.left + r.width / 2, r.top);
      }
      trackEvent("myth_answer", { idx: idx + 1, right });
    });

    render();
  }

  /* ==========================================================
     7. POINTER SPOTLIGHT GLOW ON CARDS (Desktop hover only)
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
  setupPassport();
  setupProdiDuel();
  setupMythGame();
  setupSpotlightHover();
};
