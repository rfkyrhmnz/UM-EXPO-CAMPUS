/* ============================================================================
   visual-craft.js — Visual Craft Upgrades (#3, #4, #6) · 100% Rp0 Browser-Native
   - #3 Apple VisionOS Liquid Glass & Prismatic Specular Rim (pointer + proximity + scroll/gyro)
   - #4 WebGL1 Liquid Displacement Wipe Campus Gallery (#carousel -> optical melting transitions)
   - #6 Volumetric Stage Lighting & Kinetic Metallic Shimmer (dark studio depth + satin gold glint)
   ============================================================================ */
(function () {
  "use strict";

  const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FINE = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ==========================================================================
     #4 — WEBGL LIQUID DISPLACEMENT WIPE CAMPUS GALLERY (#carousel)
     ========================================================================== */
  const VERT_SRC = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const LIQUID_FRAG = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uTexA;
    uniform sampler2D uTexB;
    uniform float uAspA;
    uniform float uAspB;
    uniform vec2 uRes;
    uniform float uProg;
    uniform float uDir;
    uniform float uTime;
    uniform vec2 uHover;
    uniform float uHoverAmt;
    uniform float uDrag;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 3; i++) {
        v += a * noise(p);
        p = rot * p * 2.05 + vec2(0.19, -0.13);
        a *= 0.5;
      }
      return v;
    }

    vec2 coverUv(vec2 uv, float imgAsp, float boxAsp) {
      vec2 s = vec2(1.0);
      if (imgAsp > boxAsp) s.x = boxAsp / max(imgAsp, 0.01);
      else s.y = imgAsp / max(boxAsp, 0.01);
      return (uv - 0.5) * s + 0.5;
    }

    void main() {
      float boxAsp = uRes.x / max(uRes.y, 1.0);
      vec2 uv = vUv;

      /* Subtle optical glass lens bend around hover pointer + elastic swipe skew */
      vec2 hp = (uv - uHover) * vec2(boxAsp, 1.0);
      float hd = length(hp);
      vec2 lensOff = -hp * exp(-hd * hd * 11.0) * 0.022 * uHoverAmt;
      vec2 dragOff = vec2(uDrag * (0.045 + 0.03 * sin(uv.y * 5.0)), 0.0);

      /* Flowing organic liquid wavefront across slide */
      vec2 flowP = vec2(uv.x * boxAsp, uv.y) * 2.85;
      float n1 = fbm(flowP + vec2(uTime * 0.45 * uDir, -uTime * 0.28));
      float n2 = fbm(flowP * 1.65 - vec2(uTime * 0.32, uTime * 0.52) + n1 * 0.85);
      float liq = (n1 * 0.6 + n2 * 0.4) - 0.5;

      /* Directional liquid curtain progression */
      float axis = uDir > 0.0 ? uv.x : (1.0 - uv.x);
      float waveFront = uProg * 1.48 - 0.24;
      float m = smoothstep(waveFront - 0.24, waveFront + 0.24, axis + liq * 0.34);
      /* m = 1 -> outgoing image A, m = 0 -> incoming image B */
      float mixB = 1.0 - m;
      float crest = clamp(4.0 * m * mixB, 0.0, 1.0);

      /* Optical liquid displacement along the melting wavefront */
      vec2 waveDir = normalize(vec2(uDir, (n2 - 0.5) * 1.4) + vec2(0.0001));
      vec2 dispA = waveDir * mixB * crest * 0.13 + vec2(liq, n2 - 0.5) * crest * 0.085;
      vec2 dispB = -waveDir * m * crest * 0.13 + vec2(n2 - 0.5, -liq) * crest * 0.085;

      /* Delicate prismatic RGB chromatic split right along the liquid rim */
      float chroma = crest * 0.0085 + abs(uDrag) * 0.004;
      vec2 uvA = clamp(coverUv(uv + lensOff + dragOff + dispA, uAspA, boxAsp), 0.002, 0.998);
      vec2 uvB = clamp(coverUv(uv + lensOff + dragOff + dispB, uAspB, boxAsp), 0.002, 0.998);

      vec3 colA = vec3(
        texture2D(uTexA, clamp(uvA + vec2(chroma, 0.0), 0.002, 0.998)).r,
        texture2D(uTexA, uvA).g,
        texture2D(uTexA, clamp(uvA - vec2(chroma, 0.0), 0.002, 0.998)).b
      );
      vec3 colB = vec3(
        texture2D(uTexB, clamp(uvB + vec2(chroma, 0.0), 0.002, 0.998)).r,
        texture2D(uTexB, uvB).g,
        texture2D(uTexB, clamp(uvB - vec2(chroma, 0.0), 0.002, 0.998)).b
      );

      vec3 col = mix(colA, colB, mixB);

      /* Hair-thin satin-gold & sapphire optical highlight gliding along the melting wave crest */
      float glint = pow(crest, 2.2) * (0.55 + 0.45 * sin((uv.x * 8.0 + uv.y * 6.0) + n2 * 6.28));
      vec3 sheenCol = mix(vec3(0.28, 0.72, 1.0), vec3(1.0, 0.80, 0.28), smoothstep(0.25, 0.85, n1));
      col += sheenCol * glint * 0.34;

      /* Subtle interactive glass cursor shimmer while inspecting photo */
      float spot = exp(-hd * hd * 18.0) * uHoverAmt * 0.085;
      col += vec3(0.75, 0.88, 1.0) * spot;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function initLiquidGallery() {
    const host = document.getElementById("carousel");
    if (!host || host.dataset.lgalInit === "1" || typeof IMAGES === "undefined" || !IMAGES.gallery || !IMAGES.gallery.length) return;
    /* Wait until main.js setupCampus() finishes populating #carousel so it never overwrites our WebGL stage */
    if (!host.querySelector(".carousel__stage")) {
      const mo = new MutationObserver(() => {
        if (host.querySelector(".carousel__stage")) {
          mo.disconnect();
          initLiquidGallery();
        }
      });
      mo.observe(host, { childList: true });
      return;
    }
    host.dataset.lgalInit = "1";
    const slides = IMAGES.gallery;

    host.classList.add("lgal");
    host.innerHTML = `
      <div class="lgal__stage lg-surface" id="lgal-stage" tabindex="0" aria-roledescription="carousel" aria-label="Galeri foto interaktif kampus UM (${slides.length} foto)">
        <canvas class="lgal__canvas" id="lgal-canvas" aria-hidden="true"></canvas>
        <img class="lgal__fallback" id="lgal-fallback" src="${esc(slides[0].src)}" alt="${esc(slides[0].alt || slides[0].caption)}" decoding="async">
        <div class="lgal__scrim" aria-hidden="true"></div>
        <div class="lgal__top">
          <span class="lgal__tag" id="lgal-tag">${esc(slides[0].tag || "Suasana Kampus UM")}</span>
          <div class="lgal__top-r">
            <span class="lgal__count" id="lgal-count">1 / ${slides.length}</span>
            <button type="button" class="lgal__zoom" id="lgal-zoom" aria-label="Perbesar foto layar penuh">⤢</button>
          </div>
        </div>
        <button type="button" class="lgal__arrow lgal__arrow--prev" id="lgal-prev" aria-label="Foto sebelumnya">‹</button>
        <button type="button" class="lgal__arrow lgal__arrow--next" id="lgal-next" aria-label="Foto berikutnya">›</button>
        <div class="lgal__cap" id="lgal-cap" aria-live="polite">
          <strong id="lgal-title">${esc(slides[0].caption)}</strong>
          <p id="lgal-desc">${esc(slides[0].desc || "")}</p>
          <small id="lgal-credit">${esc(slides[0].credit || "")}</small>
        </div>
      </div>
      <div class="lgal__strip" id="lgal-strip" role="tablist" aria-label="Pilih foto kampus UM">
        ${slides.map((p, i) => `
          <button type="button" class="lgal__thumb${i === 0 ? " is-active" : ""}" role="tab" aria-selected="${i === 0}" data-lgi="${i}" aria-label="Foto ${i + 1}: ${esc(p.caption)}">
            <img src="${esc(p.src)}" alt="" width="96" height="60" loading="lazy" decoding="async">
          </button>`).join("")}
      </div>
    `;

    const stage = host.querySelector("#lgal-stage");
    const canvas = host.querySelector("#lgal-canvas");
    const fallbackImg = host.querySelector("#lgal-fallback");
    const tagEl = host.querySelector("#lgal-tag");
    const countEl = host.querySelector("#lgal-count");
    const capEl = host.querySelector("#lgal-cap");
    const titleEl = host.querySelector("#lgal-title");
    const descEl = host.querySelector("#lgal-desc");
    const creditEl = host.querySelector("#lgal-credit");
    const prevBtn = host.querySelector("#lgal-prev");
    const nextBtn = host.querySelector("#lgal-next");
    const zoomBtn = host.querySelector("#lgal-zoom");
    const strip = host.querySelector("#lgal-strip");
    const thumbs = [...strip.querySelectorAll(".lgal__thumb")];

    let curIdx = 0;
    let gl = null;
    let prog = null;
    let loc = null;
    let quad = null;
    let useGL = false;
    const texCache = new Map();

    if (!REDUCED) {
      const opts = { alpha: false, antialias: true, depth: false, stencil: false, powerPreference: "high-performance" };
      gl = canvas.getContext("webgl", opts) || canvas.getContext("experimental-webgl", opts);
      if (gl) {
        const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
        const fs = compileShader(gl, gl.FRAGMENT_SHADER, LIQUID_FRAG);
        if (vs && fs) {
          prog = gl.createProgram();
          gl.attachShader(prog, vs);
          gl.attachShader(prog, fs);
          gl.linkProgram(prog);
          if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            quad = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, quad);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
            loc = {
              aPos: gl.getAttribLocation(prog, "aPos"),
              uTexA: gl.getUniformLocation(prog, "uTexA"),
              uTexB: gl.getUniformLocation(prog, "uTexB"),
              uAspA: gl.getUniformLocation(prog, "uAspA"),
              uAspB: gl.getUniformLocation(prog, "uAspB"),
              uRes: gl.getUniformLocation(prog, "uRes"),
              uProg: gl.getUniformLocation(prog, "uProg"),
              uDir: gl.getUniformLocation(prog, "uDir"),
              uTime: gl.getUniformLocation(prog, "uTime"),
              uHover: gl.getUniformLocation(prog, "uHover"),
              uHoverAmt: gl.getUniformLocation(prog, "uHoverAmt"),
              uDrag: gl.getUniformLocation(prog, "uDrag"),
            };
            useGL = true;
          }
        }
      }
    }

    function loadTex(idx) {
      if (!useGL) return Promise.resolve(null);
      if (texCache.has(idx)) return texCache.get(idx);
      const item = slides[idx];
      const promise = new Promise((resolve) => {
        const im = new Image();
        im.decoding = "async";
        im.onload = () => {
          if (!gl || gl.isContextLost()) return resolve(null);
          const tex = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
          resolve({ tex, asp: (im.naturalWidth || 16) / Math.max(1, im.naturalHeight || 9) });
        };
        im.onerror = () => resolve(null);
        im.src = item.src;
      });
      texCache.set(idx, promise);
      return promise;
    }

    const st = {
      texA: null,
      texB: null,
      prog: 0,
      dir: 1,
      animating: false,
      animStart: 0,
      animDur: 900,
      hoverX: 0.5,
      hoverY: 0.5,
      targetHoverX: 0.5,
      targetHoverY: 0.5,
      hoverAmt: 0,
      targetHoverAmt: 0,
      drag: 0,
      targetDrag: 0,
      visible: false,
      raf: 0,
      t0: performance.now(),
    };

    function resize() {
      if (!useGL) return;
      const r = stage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(2, Math.round(r.width * dpr));
      const h = Math.max(2, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      drawGL(performance.now());
    }

    function drawGL(now) {
      if (!useGL || !st.texA) return;
      const tB = st.texB || st.texA;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(loc.aPos);
      gl.vertexAttribPointer(loc.aPos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, st.texA.tex);
      gl.uniform1i(loc.uTexA, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, tB.tex);
      gl.uniform1i(loc.uTexB, 1);

      gl.uniform1f(loc.uAspA, st.texA.asp);
      gl.uniform1f(loc.uAspB, tB.asp);
      gl.uniform2f(loc.uRes, canvas.width, canvas.height);
      gl.uniform1f(loc.uProg, st.prog);
      gl.uniform1f(loc.uDir, st.dir);
      gl.uniform1f(loc.uTime, (now - st.t0) * 0.001);
      gl.uniform2f(loc.uHover, st.hoverX, st.hoverY);
      gl.uniform1f(loc.uHoverAmt, st.hoverAmt);
      gl.uniform1f(loc.uDrag, st.drag);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function tick(now) {
      if (!useGL || !st.visible || document.hidden || document.documentElement.classList.contains("is-modal-open")) {
        st.raf = 0;
        return;
      }

      let needsMore = false;
      if (st.animating) {
        const raw = Math.min(1, (now - st.animStart) / st.animDur);
        /* Smooth quintic ease-in-out liquid wave */
        st.prog = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
        if (raw >= 1) {
          st.animating = false;
          st.texA = st.texB || st.texA;
          st.texB = null;
          st.prog = 0;
        } else {
          needsMore = true;
        }
      }

      st.hoverX += (st.targetHoverX - st.hoverX) * 0.14;
      st.hoverY += (st.targetHoverY - st.hoverY) * 0.14;
      st.hoverAmt += (st.targetHoverAmt - st.hoverAmt) * 0.12;
      st.drag += (st.targetDrag - st.drag) * 0.18;

      if (
        Math.abs(st.targetHoverAmt - st.hoverAmt) > 0.004 ||
        Math.abs(st.targetHoverX - st.hoverX) > 0.002 ||
        Math.abs(st.targetHoverY - st.hoverY) > 0.002 ||
        Math.abs(st.targetDrag - st.drag) > 0.003 ||
        st.hoverAmt > 0.02
      ) {
        needsMore = true;
      }

      drawGL(now);
      if (needsMore) {
        st.raf = requestAnimationFrame(tick);
      } else {
        st.raf = 0;
      }
    }

    function wake() {
      if (!useGL || st.raf || !st.visible) return;
      st.raf = requestAnimationFrame(tick);
    }

    function syncMeta(idx) {
      const p = slides[idx];
      if (tagEl) tagEl.textContent = p.tag || "Suasana Kampus UM";
      if (countEl) countEl.textContent = `${idx + 1} / ${slides.length}`;
      if (titleEl) titleEl.textContent = p.caption || "";
      if (descEl) descEl.textContent = p.desc || "";
      if (creditEl) creditEl.textContent = p.credit || "";
      if (fallbackImg) {
        fallbackImg.src = p.src;
        fallbackImg.alt = p.alt || p.caption || "";
      }
      capEl.classList.remove("is-swap");
      void capEl.offsetWidth;
      capEl.classList.add("is-swap");

      thumbs.forEach((t, i) => {
        const on = i === idx;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", String(on));
        if (on && st.visible) {
          /* Center active thumb inside filmstrip without moving vertical page scroll */
          const left = t.offsetLeft - strip.clientWidth * 0.5 + t.clientWidth * 0.5;
          strip.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
        }
      });
    }

    function goTo(nextIdx, forcedDir) {
      const target = (nextIdx + slides.length) % slides.length;
      if (target === curIdx && !st.animating) return;
      const dir = forcedDir || (target > curIdx ? 1 : -1);
      const prevIdx = curIdx;
      curIdx = target;
      syncMeta(curIdx);
      if (window.UMSfx) window.UMSfx.tap();

      /* Preload adjacent neighbors for zero-latency liquid wipes */
      loadTex((curIdx + 1) % slides.length);
      loadTex((curIdx - 1 + slides.length) % slides.length);

      if (!useGL) return;
      Promise.all([loadTex(prevIdx), loadTex(curIdx)]).then(([a, b]) => {
        if (!a || !b) return;
        st.texA = st.animating && st.texB ? st.texB : a;
        st.texB = b;
        st.dir = dir;
        st.prog = 0;
        st.animating = true;
        st.animStart = performance.now();
        wake();
      });
    }

    /* Controls: arrows, filmstrip thumbnails, keyboard, zoom lightbox, swipe/drag */
    prevBtn.addEventListener("click", (e) => { e.stopPropagation(); goTo(curIdx - 1, -1); });
    nextBtn.addEventListener("click", (e) => { e.stopPropagation(); goTo(curIdx + 1, 1); });
    zoomBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (window.openGalleryLightbox) window.openGalleryLightbox(curIdx);
    });
    thumbs.forEach((t) => {
      t.addEventListener("click", () => goTo(+t.dataset.lgi));
    });
    stage.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); goTo(curIdx + 1, 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); goTo(curIdx - 1, -1); }
      else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (window.openGalleryLightbox) window.openGalleryLightbox(curIdx);
      }
    });

    /* Interactive hover lens + swipe-to-melt gesture */
    let dragStartX = 0, dragStartY = 0, dragging = false, moved = false;
    stage.addEventListener("pointermove", (e) => {
      const r = stage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (FINE && !dragging) {
        st.targetHoverX = (e.clientX - r.left) / r.width;
        st.targetHoverY = 1.0 - (e.clientY - r.top) / r.height;
        st.targetHoverAmt = 1.0;
        wake();
      }
      if (dragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
          moved = true;
          st.targetDrag = Math.max(-1, Math.min(1, dx / Math.max(120, r.width * 0.45)));
          wake();
        }
      }
    }, { passive: true });

    stage.addEventListener("pointerleave", () => {
      st.targetHoverAmt = 0;
      if (dragging) { dragging = false; st.targetDrag = 0; }
      wake();
    }, { passive: true });

    stage.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button, a")) return;
      dragging = true;
      moved = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
    }, { passive: true });

    stage.addEventListener("pointerup", (e) => {
      if (!dragging) return;
      dragging = false;
      const dx = e.clientX - dragStartX;
      st.targetDrag = 0;
      wake();
      if (Math.abs(dx) > 46) {
        goTo(dx < 0 ? curIdx + 1 : curIdx - 1, dx < 0 ? 1 : -1);
      } else if (!moved && !e.target.closest("button, a")) {
        if (window.openGalleryLightbox) window.openGalleryLightbox(curIdx);
      }
    }, { passive: true });

    /* Boot WebGL gallery lazily when approaching viewport */
    const bootGL = () => {
      if (!useGL) return;
      resize();
      loadTex(0).then((t0) => {
        if (!t0) return;
        st.texA = t0;
        stage.classList.add("is-gl-ready");
        drawGL(performance.now());
        loadTex(1);
      });
    };

    if ("IntersectionObserver" in window) {
      let booted = false;
      const io = new IntersectionObserver((entries) => {
        st.visible = entries.some((e) => e.isIntersecting);
        if (st.visible) {
          if (!booted) { booted = true; bootGL(); }
          else wake();
        }
      }, { rootMargin: "260px" });
      io.observe(host);
    } else {
      st.visible = true;
      bootGL();
    }

    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(stage);
    else window.addEventListener("resize", resize, { passive: true });
  }

  /* ==========================================================================
     #3 — APPLE VISIONOS LIQUID GLASS & PRISMATIC SPECULAR RIM
     ========================================================================== */
  function initLiquidGlass() {
    const selectors = [
      ".topbar", ".bottom-nav", ".stats__dock", ".fac",
      ".campus-map-shell", ".duel-shell", ".calc-shell",
      ".finder-teaser", ".ktm-teaser", ".ar-teaser",
      ".wizard", ".calc__side", ".exp-card", ".ach-more__item",
      ".quiz", ".lgal__stage", ".um-invite",
    ];
    const tagSurfaces = () => {
      document.querySelectorAll(selectors.join(",")).forEach((el) => {
        el.classList.add("lg-surface");
        if (el.classList.contains("fac") && !el.querySelector(":scope > .lg-rim")) {
          const rim = document.createElement("span");
          rim.className = "lg-rim";
          rim.setAttribute("aria-hidden", "true");
          el.appendChild(rim);
        }
      });
    };
    tagSurfaces();
    /* Catch dynamically rendered teasers (ktm, ar, wizard, prodi-omni) */
    setTimeout(tagSurfaces, 500);
    setTimeout(tagSurfaces, 1400);

    if (REDUCED) return;

    if (FINE) {
      let mx = -9999, my = -9999, scheduled = false;
      const updateRim = () => {
        scheduled = false;
        const nodes = document.querySelectorAll(".lg-surface");
        const vh = window.innerHeight || 800;
        for (let i = 0; i < nodes.length; i++) {
          const el = nodes[i];
          const r = el.getBoundingClientRect();
          if (r.bottom < -180 || r.top > vh + 180 || !r.width || !r.height) continue;
          /* Proximity lighting: illuminate edges up to 160px away like VisionOS / Fluent */
          const dx = mx < r.left ? r.left - mx : mx > r.right ? mx - r.right : 0;
          const dy = my < r.top ? r.top - my : my > r.bottom ? my - r.bottom : 0;
          const dist = Math.hypot(dx, dy);
          if (dist < 170) {
            const lx = ((mx - r.left) / r.width) * 100;
            const ly = ((my - r.top) / r.height) * 100;
            const inten = (1 - dist / 170);
            el.style.setProperty("--lgx", lx.toFixed(1) + "%");
            el.style.setProperty("--lgy", ly.toFixed(1) + "%");
            el.style.setProperty("--lg-on", (inten * inten).toFixed(3));
          } else if (el.style.getPropertyValue("--lg-on") !== "0") {
            el.style.setProperty("--lg-on", "0");
          }
        }
      };
      window.addEventListener("pointermove", (e) => {
        mx = e.clientX;
        my = e.clientY;
        if (!scheduled) {
          scheduled = true;
          requestAnimationFrame(updateRim);
        }
      }, { passive: true });
    } else {
      /* Mobile: gentle Gyroscope tilt (Android) + smooth scroll specular sweep (iOS/All) */
      let gx = 50, gy = 30, ticking = false;
      const applyMobileSheen = () => {
        ticking = false;
        document.documentElement.style.setProperty("--lgx", gx.toFixed(1) + "%");
        document.documentElement.style.setProperty("--lgy", gy.toFixed(1) + "%");
      };
      window.addEventListener("scroll", () => {
        const sy = window.scrollY || 0;
        gx = 50 + Math.sin(sy * 0.0045) * 38;
        gy = 35 + Math.cos(sy * 0.0032) * 28;
        if (!ticking) { ticking = true; requestAnimationFrame(applyMobileSheen); }
      }, { passive: true });
      if ("DeviceOrientationEvent" in window && typeof DeviceOrientationEvent.requestPermission !== "function") {
        window.addEventListener("deviceorientation", (e) => {
          if (e.gamma == null || e.beta == null) return;
          gx = Math.max(5, Math.min(95, 50 + e.gamma * 1.4));
          gy = Math.max(5, Math.min(95, 50 + (e.beta - 45) * 1.1));
          if (!ticking) { ticking = true; requestAnimationFrame(applyMobileSheen); }
        }, { passive: true });
      }
    }
  }

  /* ==========================================================================
     #6 — VOLUMETRIC STAGE LIGHTING & KINETIC METALLIC SHIMMER
     ========================================================================== */
  function initVolumetricStage() {
    const darkStages = document.querySelectorAll(".section--video, .section--showcase, .footer__card");
    darkStages.forEach((sec) => {
      if (sec.querySelector(":scope > .vol-stage")) return;
      const layer = document.createElement("div");
      layer.className = "vol-stage";
      layer.setAttribute("aria-hidden", "true");
      layer.innerHTML = '<span class="vol-beam vol-beam--sapphire"></span><span class="vol-beam vol-beam--gold"></span><span class="vol-pool"></span>';
      sec.insertBefore(layer, sec.firstChild);
    });

    if (REDUCED || !FINE) return;
    let px = 50, py = 35, rafId = 0;
    const syncPool = () => {
      rafId = 0;
      const vh = window.innerHeight || 800;
      darkStages.forEach((sec) => {
        const r = sec.getBoundingClientRect();
        if (r.bottom < -40 || r.top > vh + 40 || !r.width || !r.height) return;
        const lx = Math.max(0, Math.min(100, ((px - r.left) / r.width) * 100));
        const ly = Math.max(0, Math.min(100, ((py - r.top) / r.height) * 100));
        sec.style.setProperty("--vx", lx.toFixed(1) + "%");
        sec.style.setProperty("--vy", ly.toFixed(1) + "%");
      });
    };
    window.addEventListener("pointermove", (e) => {
      px = e.clientX;
      py = e.clientY;
      if (!rafId) rafId = requestAnimationFrame(syncPool);
    }, { passive: true });
  }

  /* ==========================================================================
     ADAPTIVE APPLE LIQUID GLASS TOPBAR (Smoked Dark <-> Frosted Daylight)
     ========================================================================== */
  function initAdaptiveTopbar() {
    const bar = document.querySelector(".topbar");
    if (!bar) return;
    const darkSecs = [...document.querySelectorAll(".hero, .section--video, .section--showcase, .footer")];
    if (!darkSecs.length) return;
    let ticking = false;
    const sync = () => {
      ticking = false;
      const probeY = 48;
      let onDark = false;
      for (let i = 0; i < darkSecs.length; i++) {
        const r = darkSecs[i].getBoundingClientRect();
        if (r.top <= probeY && r.bottom >= probeY) {
          onDark = true;
          break;
        }
      }
      bar.classList.toggle("is-on-dark", onDark);
    };
    window.addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(sync); }
    }, { passive: true });
    window.addEventListener("resize", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(sync); }
    }, { passive: true });
    sync();
  }

  function bootAll() {
    /* Wait 1 frame so main.js renderCampus/renderStats finishes mounting DOM */
    requestAnimationFrame(() => {
      initLiquidGallery();
      initLiquidGlass();
      initVolumetricStage();
      initAdaptiveTopbar();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootAll);
  else bootAll();
})();
