/* ============================================================================
   particle-morph.js — Interactive Magnetic Particle Morphing Stage (UM 2027)
   100% browser-native Canvas 2D + pre-rendered luminous glow sprites (Rp0 selamanya):
   - Ribuan partikel cahaya biru safir & emas menyusun formasi: UM 2027, 80 PRODI, 10 FAKULTAS, Bintang
   - Kursor / usapan jari mendorong & memutar partikel secara fisika lalu menyatu kembali
   - Klik / tap memicu gelombang kejut emas (shockwave) yang memantulkan semua partikel
   - Otomatis pause saat keluar viewport, tab tersembunyi, atau modal/dialog terbuka
   ============================================================================ */
(function () {
  "use strict";

  const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const SHAPES = [
    { id: "um2027", label: "UM 2027", caption: "Angkatan 2027 · Siap kuliah di Kota Malang?" },
    { id: "prodi80", label: "80 Prodi", caption: "80 pilihan prodi S1 & D4 terakreditasi Unggul" },
    { id: "fak10", label: "10 Fakultas", caption: "Saintek, pendidikan, ekonomi, psikologi, hingga kedokteran" },
    { id: "star", label: "★ Cakra", caption: "Geser kursor atau tap layar buat pecahkan partikelnya!" },
  ];

  /* Pre-render 4 luminous radial-glow sprites (sapphire, cyan, molten gold, warm champagne) */
  function makeGlowSprite(inner, mid, outer) {
    const s = document.createElement("canvas");
    s.width = 32;
    s.height = 32;
    const g = s.getContext("2d");
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.32, mid);
    grad.addColorStop(0.72, outer);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 32, 32);
    return s;
  }

  function buildSprites() {
    return [
      makeGlowSprite("rgba(255,244,205,1)", "rgba(255,198,61,.85)", "rgba(255,168,0,.12)"),   // 0: Satin Gold
      makeGlowSprite("rgba(255,250,230,1)", "rgba(255,220,115,.90)", "rgba(255,190,45,.15)"), // 1: Champagne Gold
      makeGlowSprite("rgba(215,242,255,1)", "rgba(56,189,248,.85)", "rgba(29,115,245,.14)"),  // 2: Electric Cyan
      makeGlowSprite("rgba(180,218,255,1)", "rgba(59,130,246,.82)", "rgba(18,64,178,.14)"),   // 3: Royal Sapphire
    ];
  }

  /* Rasterize crisp target coordinates + color index for each formation */
  function sampleShape(shapeId, w, h, maxCount) {
    const off = document.createElement("canvas");
    const cw = Math.max(320, Math.round(w));
    const ch = Math.max(180, Math.round(h));
    off.width = cw;
    off.height = ch;
    const ctx = off.getContext("2d", { willReadFrequently: true });
    ctx.clearRect(0, 0, cw, ch);

    const isNarrow = cw < 560;
    const cx = cw * 0.5;
    const cy = isNarrow ? ch * 0.41 : ch * 0.48;
    const fontFamily = '"Bricolage Grotesque", "Plus Jakarta Sans", system-ui, sans-serif';

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    /* Color encoding via RGB channels on sampling mask:
       Red dominant (#FF4400) -> Gold particle (0/1)
       Blue dominant (#0066FF) -> Sapphire/Cyan particle (2/3) */
    if (shapeId === "um2027") {
      if (isNarrow) {
        const fs1 = Math.round(Math.min(cw * 0.26, ch * 0.26));
        const fs2 = Math.round(Math.min(cw * 0.22, ch * 0.22));
        ctx.font = `800 ${fs1}px ${fontFamily}`;
        ctx.fillStyle = "#0088FF";
        ctx.fillText("UM", cx, cy - fs2 * 0.48);
        ctx.font = `800 ${fs2}px ${fontFamily}`;
        ctx.fillStyle = "#FF8800";
        ctx.fillText("2027", cx, cy + fs1 * 0.44);
      } else {
        const fs = Math.round(Math.min(cw * 0.19, ch * 0.56));
        ctx.font = `800 ${fs}px ${fontFamily}`;
        const umW = ctx.measureText("UM").width;
        const yrW = ctx.measureText("2027").width;
        const gap = fs * 0.26;
        const total = umW + gap + yrW;
        const startX = cx - total * 0.5;
        ctx.textAlign = "left";
        ctx.fillStyle = "#0088FF";
        ctx.fillText("UM", startX, cy);
        ctx.fillStyle = "#FF8800";
        ctx.fillText("2027", startX + umW + gap, cy);

        /* Tiny luminous separator diamond */
        ctx.fillStyle = "#FF8800";
        const dx = startX + umW + gap * 0.5;
        const dr = Math.max(5, fs * 0.065);
        ctx.beginPath();
        ctx.moveTo(dx, cy - dr);
        ctx.lineTo(dx + dr, cy);
        ctx.lineTo(dx, cy + dr);
        ctx.lineTo(dx - dr, cy);
        ctx.closePath();
        ctx.fill();
      }
    } else if (shapeId === "prodi80") {
      const fsBig = Math.round(Math.min(cw * (isNarrow ? 0.25 : 0.22), ch * (isNarrow ? 0.25 : 0.50)));
      const fsSub = Math.round(fsBig * (isNarrow ? 0.54 : 0.62));
      if (isNarrow) {
        ctx.font = `800 ${fsBig}px ${fontFamily}`;
        ctx.fillStyle = "#FF8800";
        ctx.fillText("80", cx, cy - fsSub * 0.52);
        ctx.font = `800 ${fsSub}px ${fontFamily}`;
        ctx.fillStyle = "#0088FF";
        ctx.fillText("PRODI", cx, cy + fsBig * 0.42);
      } else {
        ctx.font = `800 ${fsBig}px ${fontFamily}`;
        const w1 = ctx.measureText("80").width;
        ctx.font = `800 ${fsSub}px ${fontFamily}`;
        const w2 = ctx.measureText("PRODI").width;
        const gap = fsSub * 0.32;
        const startX = cx - (w1 + gap + w2) * 0.5;
        ctx.textAlign = "left";
        ctx.font = `800 ${fsBig}px ${fontFamily}`;
        ctx.fillStyle = "#FF8800";
        ctx.fillText("80", startX, cy);
        ctx.font = `800 ${fsSub}px ${fontFamily}`;
        ctx.fillStyle = "#0088FF";
        ctx.fillText("PRODI", startX + w1 + gap, cy + fsBig * 0.04);
      }
    } else if (shapeId === "fak10") {
      const fsBig = Math.round(Math.min(cw * (isNarrow ? 0.24 : 0.20), ch * (isNarrow ? 0.24 : 0.46)));
      const fsSub = Math.round(Math.min(cw * (isNarrow ? 0.125 : 0.11), ch * (isNarrow ? 0.14 : 0.32)));
      if (isNarrow) {
        ctx.font = `800 ${fsBig}px ${fontFamily}`;
        ctx.fillStyle = "#FF8800";
        ctx.fillText("10", cx, cy - fsSub * 0.62);
        ctx.font = `800 ${fsSub}px ${fontFamily}`;
        ctx.fillStyle = "#0088FF";
        ctx.fillText("FAKULTAS", cx, cy + fsBig * 0.42);
      } else {
        ctx.font = `800 ${fsBig}px ${fontFamily}`;
        const w1 = ctx.measureText("10").width;
        ctx.font = `800 ${fsSub}px ${fontFamily}`;
        const w2 = ctx.measureText("FAKULTAS").width;
        const gap = fsSub * 0.34;
        const startX = cx - (w1 + gap + w2) * 0.5;
        ctx.textAlign = "left";
        ctx.font = `800 ${fsBig}px ${fontFamily}`;
        ctx.fillStyle = "#FF8800";
        ctx.fillText("10", startX, cy);
        ctx.font = `800 ${fsSub}px ${fontFamily}`;
        ctx.fillStyle = "#0088FF";
        ctx.fillText("FAKULTAS", startX + w1 + gap, cy + fsBig * 0.04);
      }
    } else {
      /* Sculpted 5-pointed Cakra Star + Orbital Constellation Ring */
      const outerR = Math.min(cw, ch) * (isNarrow ? 0.24 : 0.31);
      const innerR = outerR * 0.43;

      /* Outer sapphire orbital ring */
      ctx.strokeStyle = "#0088FF";
      ctx.lineWidth = Math.max(4, outerR * 0.09);
      ctx.beginPath();
      ctx.ellipse(cx, cy, outerR * 1.48, outerR * 0.56, -0.24, 0, Math.PI * 2);
      ctx.stroke();

      /* Crisp 5-pointed golden Cakra star */
      ctx.fillStyle = "#FF8800";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? outerR : innerR;
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      /* Accent satellite sparkles */
      const sat = [
        [cx - outerR * 1.68, cy - outerR * 0.38, outerR * 0.13],
        [cx + outerR * 1.72, cy + outerR * 0.30, outerR * 0.15],
        [cx + outerR * 1.15, cy - outerR * 0.72, outerR * 0.10],
      ];
      ctx.fillStyle = "#FF8800";
      sat.forEach(([sx, sy, sr]) => {
        ctx.beginPath();
        ctx.moveTo(sx, sy - sr);
        ctx.lineTo(sx + sr * 0.42, sy - sr * 0.42);
        ctx.lineTo(sx + sr, sy);
        ctx.lineTo(sx + sr * 0.42, sy + sr * 0.42);
        ctx.lineTo(sx, sy + sr);
        ctx.lineTo(sx - sr * 0.42, sy + sr * 0.42);
        ctx.lineTo(sx - sr, sy);
        ctx.lineTo(sx - sr * 0.42, sy - sr * 0.42);
        ctx.closePath();
        ctx.fill();
      });
    }

    const img = ctx.getImageData(0, 0, cw, ch).data;
    const pts = [];
    const step = cw < 560 ? 3 : 4;
    for (let y = 0; y < ch; y += step) {
      for (let x = 0; x < cw; x += step) {
        const idx = (y * cw + x) * 4;
        if (img[idx + 3] > 110) {
          const isGold = img[idx] > img[idx + 2];
          pts.push({
            x: x + (Math.random() - 0.5) * 1.6,
            y: y + (Math.random() - 0.5) * 1.6,
            gold: isGold,
          });
        }
      }
    }

    /* Uniformly downsample if more points than maxCount while keeping crisp edges */
    if (pts.length > maxCount) {
      for (let i = pts.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        const tmp = pts[i];
        pts[i] = pts[j];
        pts[j] = tmp;
      }
      pts.length = maxCount;
    }
    return pts;
  }

  function initParticleStage() {
    const root = document.getElementById("particle-stage");
    if (!root) return;

    root.innerHTML = `
      <div class="pstage__frame">
        <canvas class="pstage__canvas" id="pstage-canvas" aria-hidden="true"></canvas>
        <div class="pstage__hud pstage__hud--top">
          <div class="pstage__tabs" role="tablist" aria-label="Pilih bentuk partikel UM 2027">
            ${SHAPES.map((s, i) => `<button type="button" class="pstage__tab${i === 0 ? " is-active" : ""}" role="tab" aria-selected="${i === 0}" data-pshape="${i}">${s.label}</button>`).join("")}
          </div>
          <span class="pstage__hint" aria-hidden="true">Geser atau tap area partikel</span>
        </div>
        <div class="pstage__hud pstage__hud--bot">
          <p class="pstage__cap" id="pstage-cap">${SHAPES[0].caption}</p>
          <button type="button" class="btn btn--accent pstage__warp-btn" data-open-warp>
            <span class="pstage__warp-spark" aria-hidden="true">✦</span>
            <span>Masuk Portal 2027</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    `;

    const canvas = root.querySelector("#pstage-canvas");
    const capEl = root.querySelector("#pstage-cap");
    const tabs = [...root.querySelectorAll(".pstage__tab")];
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const sprites = buildSprites();
    let width = 960;
    let height = 340;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    let activeIdx = 0;
    let particles = [];
    let ambient = [];
    let shockwaves = [];
    let visible = false;
    let raf = 0;
    let autoTimer = 0;
    let lastInteract = 0;

    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };

    function maxParticles() {
      return width < 560 ? 780 : 1280;
    }

    function initAmbient() {
      const count = width < 560 ? 34 : 58;
      ambient = [];
      for (let i = 0; i < count; i++) {
        ambient.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.28,
          vy: -0.08 - Math.random() * 0.24,
          r: 3 + Math.random() * 6,
          sp: Math.random() < 0.35 ? 0 : 3,
          a: 0.16 + Math.random() * 0.30,
          ph: Math.random() * Math.PI * 2,
        });
      }
    }

    function assignShape(idx, explode) {
      activeIdx = idx;
      tabs.forEach((b, i) => {
        b.classList.toggle("is-active", i === idx);
        b.setAttribute("aria-selected", i === idx ? "true" : "false");
      });
      if (capEl) capEl.textContent = SHAPES[idx].caption;

      const pts = sampleShape(SHAPES[idx].id, width, height, maxParticles());
      const count = pts.length;
      if (!count) return;

      /* Shuffle existing particles so morph flows organically instead of linearly */
      if (particles.length > 1) {
        for (let i = particles.length - 1; i > 0; i--) {
          const j = (Math.random() * (i + 1)) | 0;
          const t = particles[i];
          particles[i] = particles[j];
          particles[j] = t;
        }
      }

      const cx = width * 0.5;
      const cy = height * 0.5;
      const next = new Array(count);

      for (let i = 0; i < count; i++) {
        const pt = pts[i];
        const prev = particles[i % Math.max(1, particles.length)];
        const startX = prev ? prev.x : cx + (Math.random() - 0.5) * width * 0.85;
        const startY = prev ? prev.y : cy + (Math.random() - 0.5) * height * 0.85;
        let vx = prev ? prev.vx * 0.6 : 0;
        let vy = prev ? prev.vy * 0.6 : 0;

        if (explode && !REDUCED) {
          const ang = Math.atan2(startY - cy, startX - cx) + (Math.random() - 0.5) * 0.9;
          const spd = 2.6 + Math.random() * 4.2;
          vx += Math.cos(ang) * spd;
          vy += Math.sin(ang) * spd;
        }

        const sp = pt.gold
          ? (Math.random() < 0.68 ? 0 : 1)
          : (Math.random() < 0.58 ? 2 : 3);

        next[i] = {
          x: REDUCED ? pt.x : startX,
          y: REDUCED ? pt.y : startY,
          tx: pt.x,
          ty: pt.y,
          vx,
          vy,
          sp,
          size: (width < 560 ? 5.6 : 7.0) + Math.random() * 4.4,
          spring: 0.052 + Math.random() * 0.032,
          drag: 0.84 + Math.random() * 0.045,
          ph: Math.random() * Math.PI * 2,
          amp: 0.65 + Math.random() * 1.15,
        };
      }
      particles = next;
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nw = Math.round(rect.width);
      const nh = Math.round(rect.height);
      if (nw === width && nh === height && canvas.width > 0) return;
      width = nw;
      height = nh;
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      initAmbient();
      assignShape(activeIdx, false);
      if (REDUCED) renderFrame(performance.now());
    }

    function renderFrame(now) {
      const t = now * 0.001;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      /* Deep subtle aura glow centered behind morphing sculpture */
      const bgGrad = ctx.createRadialGradient(width * 0.5, height * 0.5, 10, width * 0.5, height * 0.5, Math.max(width, height) * 0.56);
      bgGrad.addColorStop(0, "rgba(26, 86, 219, 0.16)");
      bgGrad.addColorStop(0.55, "rgba(10, 32, 84, 0.08)");
      bgGrad.addColorStop(1, "rgba(4, 12, 32, 0)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      ctx.globalCompositeOperation = "lighter";

      /* Ambient stardust motes */
      for (let i = 0; i < ambient.length; i++) {
        const a = ambient[i];
        if (!REDUCED) {
          a.x += a.vx;
          a.y += a.vy;
          if (a.y < -12) { a.y = height + 12; a.x = Math.random() * width; }
          if (a.x < -12) a.x = width + 12;
          if (a.x > width + 12) a.x = -12;
        }
        const tw = a.a * (0.65 + 0.35 * Math.sin(t * 2.1 + a.ph));
        ctx.globalAlpha = tw;
        ctx.drawImage(sprites[a.sp], a.x - a.r, a.y - a.r, a.r * 2, a.r * 2);
      }

      /* Expanding golden shockwaves on click/tap */
      for (let s = shockwaves.length - 1; s >= 0; s--) {
        const sw = shockwaves[s];
        sw.r += 11.5;
        sw.life *= 0.91;
        if (sw.life < 0.03) {
          shockwaves.splice(s, 1);
          continue;
        }
        ctx.globalAlpha = sw.life * 0.52;
        ctx.strokeStyle = "#FFC83D";
        ctx.lineWidth = 2.2 * sw.life + 0.6;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      const repR = width < 560 ? 84 : 118;
      const repR2 = repR * repR;

      /* Main morphing particle swarm */
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!REDUCED) {
          const bx = p.tx + Math.cos(t * 1.65 + p.ph) * p.amp;
          const by = p.ty + Math.sin(t * 1.45 + p.ph * 1.3) * p.amp;

          p.vx += (bx - p.x) * p.spring;
          p.vy += (by - p.y) * p.spring;

          /* Magnetic repulsion + swirl under cursor or finger */
          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const d2 = dx * dx + dy * dy;
            if (d2 > 0.5 && d2 < repR2) {
              const d = Math.sqrt(d2);
              const f = (1 - d / repR);
              const push = f * f * 10.5;
              const nx = dx / d;
              const ny = dy / d;
              /* Radial push + gentle magnetic vortex curl */
              p.vx += nx * push - ny * push * 0.28 + pointer.vx * f * 0.22;
              p.vy += ny * push + nx * push * 0.28 + pointer.vy * f * 0.22;
            }
          }

          /* Shockwave ring kick */
          for (let s = 0; s < shockwaves.length; s++) {
            const sw = shockwaves[s];
            const dx = p.x - sw.x;
            const dy = p.y - sw.y;
            const d = Math.hypot(dx, dy);
            const band = Math.abs(d - sw.r);
            if (d > 1 && band < 28) {
              const kick = (1 - band / 28) * sw.life * 8.2;
              p.vx += (dx / d) * kick;
              p.vy += (dy / d) * kick;
            }
          }

          p.vx *= p.drag;
          p.vy *= p.drag;
          p.x += p.vx;
          p.y += p.vy;
        }

        const spd = Math.hypot(p.vx, p.vy);
        const sz = p.size + Math.min(4.5, spd * 0.55);
        ctx.globalAlpha = Math.min(1, 0.72 + Math.sin(t * 2.8 + p.ph) * 0.16 + spd * 0.06);
        ctx.drawImage(sprites[p.sp], p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
      }

      /* Pointer soft golden magnetic halo */
      if (pointer.active && !REDUCED) {
        ctx.globalAlpha = 0.22;
        ctx.drawImage(sprites[0], pointer.x - 42, pointer.y - 42, 84, 84);
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      pointer.vx *= 0.72;
      pointer.vy *= 0.72;
    }

    function loop(now) {
      if (!visible || document.hidden || document.documentElement.classList.contains("is-modal-open")) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(loop);
      renderFrame(now);

      /* Gentle auto-morph every 6.5s when user isn't actively playing */
      if (!REDUCED && !pointer.active && now - lastInteract > 6500 && now - autoTimer > 6500) {
        autoTimer = now;
        assignShape((activeIdx + 1) % SHAPES.length, true);
      }
    }

    function kick() {
      if (REDUCED) {
        resize();
        renderFrame(performance.now());
        return;
      }
      if (visible && !raf && !document.hidden && !document.documentElement.classList.contains("is-modal-open")) {
        resize();
        autoTimer = performance.now();
        raf = requestAnimationFrame(loop);
      }
    }

    /* Pointer & Touch Physics Interaction */
    const frame = root.querySelector(".pstage__frame");
    function setPtr(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      const nx = clientX - r.left;
      const ny = clientY - r.top;
      if (pointer.active) {
        pointer.vx = Math.max(-24, Math.min(24, nx - pointer.x));
        pointer.vy = Math.max(-24, Math.min(24, ny - pointer.y));
      }
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;
      lastInteract = performance.now();
    }

    frame.addEventListener("pointermove", (e) => {
      setPtr(e.clientX, e.clientY);
    }, { passive: true });

    frame.addEventListener("pointerleave", () => {
      pointer.active = false;
    }, { passive: true });

    frame.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button, a")) return;
      setPtr(e.clientX, e.clientY);
      shockwaves.push({ x: pointer.x, y: pointer.y, r: 8, life: 1.0 });
      if (navigator.vibrate) try { navigator.vibrate(12); } catch (_) {}
      if (e.pointerType === "touch") {
        setTimeout(() => { pointer.active = false; }, 420);
      }
    }, { passive: true });

    /* Formation switcher pills */
    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = +btn.dataset.pshape;
        lastInteract = performance.now();
        autoTimer = lastInteract;
        assignShape(idx, true);
        if (window.trackEvent) trackEvent("particle_morph_switch", { shape: SHAPES[idx].id });
      });
    });

    /* Wait for webfont ready so Bricolage Grotesque typography samples razor-sharp */
    const boot = () => {
      resize();
      if ("ResizeObserver" in window) {
        new ResizeObserver(resize).observe(canvas);
      } else {
        window.addEventListener("resize", resize, { passive: true });
      }
      if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver((entries) => {
          visible = entries.some((e) => e.isIntersecting);
          if (visible) kick();
        }, { rootMargin: "120px" });
        io.observe(root);
      } else {
        visible = true;
        kick();
      }
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(boot);
    } else {
      boot();
    }

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) kick();
    });
    const mo = new MutationObserver(() => {
      if (!document.documentElement.classList.contains("is-modal-open")) kick();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initParticleStage);
  else initParticleStage();
})();
