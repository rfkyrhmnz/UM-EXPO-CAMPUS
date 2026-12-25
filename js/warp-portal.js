/* ============================================================================
   warp-portal.js — WebGL Light-Speed Warp Tunnel Portal Menuju UM 2027
   100% GPU WebGL1 (Rp0 selamanya, dengan fallback Canvas 2D otomatis):
   - Lorong bintang & nebula cahaya biru-emas 3D (60 FPS) yang bereaksi ke kursor/usapan jari
   - Menembus 4 linimasa: SNBP 2027 -> UTBK-SNBT 2027 -> PKKMB & Almet UM -> Gerbang UM 2027
   - Tombol "Tahan untuk Percepat" (atau Spasi) memacu Warp hingga 5.8x + haptic ringan di HP
   - Meledak jadi kilau emas saat tiba di UM 2027 dengan pintasan Quiz, KTM 2027, dan 80 Prodi
   ============================================================================ */
(function () {
  "use strict";

  const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const STAGES = [
    {
      id: "snbp",
      short: "SNBP",
      tag: "FEB 2027 · JALUR PRESTASI",
      title: "Lolos Tanpa Tes Lewat SNBP",
      desc: "Andalkan nilai rapor & prestasi sekolahmu. Lulus jalur SNBP di UM 100% bebas uang pangkal (IPI)!",
      warp: 1.8,
      phase: 0.0,
    },
    {
      id: "snbt",
      short: "SNBT",
      tag: "MEI 2027 · UTBK-SNBT",
      title: "80 Prodi S1 & D4 Terbuka Lebar",
      desc: "Dari Teknik, Kedokteran, Psikologi, Ekonomi, sampai Pendidikan di 10 fakultas berakreditasi Unggul.",
      warp: 3.1,
      phase: 0.38,
    },
    {
      id: "pkkmb",
      short: "PKKMB",
      tag: "AGU 2027 · GRAHA CAKRAWALA",
      title: "Resmi Kenakan Almamater UM",
      desc: "Rasakan euforia PKKMB, Flashmob UM, dan hawa sejuk Kota Malang bersama ribuan mahasiswa baru.",
      warp: 4.5,
      phase: 0.74,
    },
    {
      id: "arrive",
      short: "UM 2027",
      tag: "GERBANG KAMPUS · ANGKATAN 2027",
      title: "Selamat Datang di UM 2027!",
      desc: "Langkah besarmu dimulai dari sini. Pilih prodi incaranmu, cek kecocokan lewat quiz, atau cetak KTM 2027 sekarang.",
      warp: 0.45,
      phase: 1.0,
    },
  ];

  const VERT_SRC = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  /* True 3D Volumetric Warp Tunnel + Multi-Layer Light-Speed Star Streaks (WebGL1) */
  const WARP_FRAG = `
    precision highp float;
    varying vec2 vUv;
    uniform vec2 uRes;
    uniform float uTravel;
    uniform float uSpeed;
    uniform float uPhase;
    uniform vec2 uSteer;
    uniform float uFlash;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    /* Polar hyperspace star streak layer */
    vec3 starLayer(vec2 p, float r, float ang, float travel, float seed, float streakScale) {
      float sectors = 42.0;
      float sId = floor((ang / 6.2831853 + 0.5) * sectors);
      float sLocal = fract((ang / 6.2831853 + 0.5) * sectors) - 0.5;

      float invR = 1.0 / max(r, 0.045);
      float zFlow = invR * 0.85 - travel * (1.25 + seed * 0.55);
      float zId = floor(zFlow);
      float zLocal = fract(zFlow) - 0.5;

      float rnd = hash(vec2(sId + seed * 19.3, zId + seed * 7.1));
      if (rnd < 0.42) return vec3(0.0);

      float rndOff = (hash(vec2(sId * 2.1, zId + 11.4)) - 0.5) * 0.62;
      float angWidth = mix(0.095, 0.042, clamp(r * 1.4, 0.0, 1.0));
      float dAng = abs(sLocal - rndOff) / angWidth;

      float streakLen = clamp(0.11 + streakScale * 0.12, 0.11, 0.48);
      float dZ = abs(zLocal) / streakLen;

      float core = exp(-(dAng * dAng * 2.2 + dZ * dZ * 1.6));
      float depthFade = smoothstep(0.02, 0.24, r) * smoothstep(1.9, 0.35, r);

      /* Star tint shifts dynamically from sapphire/cyan to molten gold as phase climbs */
      float goldPick = step(mix(0.68, 0.36, uPhase), hash(vec2(sId, zId + 3.7)));
      vec3 cBlue = vec3(0.32, 0.72, 1.00);
      vec3 cGold = vec3(1.00, 0.80, 0.28);
      vec3 cWhite = vec3(0.95, 0.98, 1.00);
      vec3 tint = mix(mix(cBlue, cWhite, 0.35), cGold, goldPick);

      return tint * core * depthFade * (0.65 + rnd * 0.9);
    }

    void main() {
      vec2 p = (vUv - 0.5) * vec2(uRes.x / max(uRes.y, 1.0), 1.0) * 2.0;
      p -= uSteer;

      float r = length(p);
      float ang = atan(p.y, p.x);

      /* Deep space midnight UM navy base */
      vec3 col = vec3(0.014, 0.036, 0.098);

      /* Volumetric swirling energy tunnel walls — 100% seamless 360° periodic coordinates (zero ±π seam!) */
      float invR = 1.0 / max(r, 0.08);
      vec2 dir = p / max(r, 0.001);
      float twist = ang * 3.0 + invR * 0.55 - uTravel * 0.65;
      float ct = cos(uTravel * 0.22);
      float st = sin(uTravel * 0.22);
      vec2 rotDir = vec2(dir.x * ct - dir.y * st, dir.x * st + dir.y * ct);
      float n1 = noise(rotDir * 2.4 + vec2(invR * 0.9 - uTravel * 1.15, -invR * 0.7 + uTravel * 0.85));
      float n2 = noise(rotDir * 4.6 - vec2(invR * 1.4 - uTravel * 1.85, invR * 1.1 - uTravel * 1.55));
      float ribbon = pow(clamp(n1 * 0.62 + n2 * 0.56, 0.0, 1.0), 2.25);
      float swirl = 0.5 + 0.5 * sin(twist);

      vec3 cDeepBlue = vec3(0.04, 0.18, 0.52);
      vec3 cCyan = vec3(0.14, 0.56, 0.96);
      vec3 cGold = vec3(0.98, 0.72, 0.14);

      vec3 wallCol = mix(cDeepBlue, cCyan, swirl * 0.65);
      wallCol = mix(wallCol, cGold, clamp(uPhase * 0.72 + ribbon * 0.35, 0.0, 0.88));
      float tunnelMask = smoothstep(0.08, 0.55, r) * (0.45 + 0.55 * clamp(uSpeed * 0.22, 0.0, 1.2));
      col += wallCol * ribbon * tunnelMask * 0.62;

      /* Three parallax light-speed star streak layers */
      float stScale = clamp(uSpeed, 0.4, 6.2);
      col += starLayer(p, r, ang, uTravel, 1.0, stScale) * 1.15;
      col += starLayer(p, r, ang + 0.37, uTravel * 1.38 + 4.2, 2.0, stScale * 1.15) * 0.92;
      col += starLayer(p, r, ang - 0.51, uTravel * 0.78 + 9.7, 3.0, stScale * 0.85) * 0.72;

      /* Central portal glow & golden arrival ring */
      float portalCore = exp(-r * r * mix(6.5, 3.2, clamp(uSpeed * 0.18, 0.0, 1.0)));
      vec3 coreCol = mix(vec3(0.24, 0.66, 1.0), vec3(1.0, 0.82, 0.34), clamp(uPhase * 0.9 + uFlash, 0.0, 1.0));
      col += coreCol * portalCore * (0.58 + uSpeed * 0.10 + uFlash * 0.95);

      /* Expanding golden shockwave ring right on Arrival */
      float ringR = mix(0.06, 1.45, 1.0 - uFlash);
      float ring = exp(-pow((r - ringR) * 14.0, 2.0)) * uFlash;
      col += vec3(1.0, 0.84, 0.36) * ring * 1.35;

      /* Subtle edge vignette so HUD remains razor crisp */
      float vig = smoothstep(1.85, 0.35, r);
      col *= mix(0.55, 1.0, vig);

      /* Soft arrival supernova bloom */
      col += vec3(1.0, 0.88, 0.56) * uFlash * 0.38;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createWebGLRenderer(canvas) {
    const gl =
      canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }) ||
      canvas.getContext("experimental-webgl", { alpha: false, antialias: false, depth: false });
    if (!gl) return null;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl, gl.FRAGMENT_SHADER, WARP_FRAG);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const loc = {
      aPos: gl.getAttribLocation(prog, "aPos"),
      uRes: gl.getUniformLocation(prog, "uRes"),
      uTravel: gl.getUniformLocation(prog, "uTravel"),
      uSpeed: gl.getUniformLocation(prog, "uSpeed"),
      uPhase: gl.getUniformLocation(prog, "uPhase"),
      uSteer: gl.getUniformLocation(prog, "uSteer"),
      uFlash: gl.getUniformLocation(prog, "uFlash"),
    };

    return {
      isWebGL: true,
      draw(w, h, state) {
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, w, h);
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        gl.enableVertexAttribArray(loc.aPos);
        gl.vertexAttribPointer(loc.aPos, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(loc.uRes, w, h);
        gl.uniform1f(loc.uTravel, state.travel);
        gl.uniform1f(loc.uSpeed, state.speed);
        gl.uniform1f(loc.uPhase, state.phase);
        gl.uniform2f(loc.uSteer, state.steerX, state.steerY);
        gl.uniform1f(loc.uFlash, state.flash);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
    };
  }

  /* Graceful Canvas 2D 3D Starfield Fallback if WebGL unavailable */
  function create2DRenderer(canvas) {
    const ctx = canvas.getContext("2d");
    const stars = Array.from({ length: 180 }, () => ({
      x: (Math.random() - 0.5) * 2.4,
      y: (Math.random() - 0.5) * 2.4,
      z: Math.random() * 1.8 + 0.1,
      gold: Math.random() < 0.42,
    }));
    return {
      isWebGL: false,
      draw(w, h, state) {
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        ctx.fillStyle = "#040B1F";
        ctx.fillRect(0, 0, w, h);
        const cx = w * 0.5 + state.steerX * w * 0.25;
        const cy = h * 0.5 - state.steerY * h * 0.25;
        const dz = 0.012 * state.speed;
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const prevZ = s.z;
          s.z -= dz;
          if (s.z <= 0.06) {
            s.x = (Math.random() - 0.5) * 2.4;
            s.y = (Math.random() - 0.5) * 2.4;
            s.z = 1.9;
            continue;
          }
          const x1 = cx + (s.x / prevZ) * w * 0.42;
          const y1 = cy + (s.y / prevZ) * h * 0.42;
          const x2 = cx + (s.x / s.z) * w * 0.42;
          const y2 = cy + (s.y / s.z) * h * 0.42;
          ctx.strokeStyle = s.gold ? "rgba(255,204,61,.85)" : "rgba(86,184,255,.85)";
          ctx.lineWidth = Math.max(1, (1 - s.z / 2) * 3);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      },
    };
  }

  function initWarpPortal() {
    const dlg = document.getElementById("warp-dialog");
    if (!dlg) return;

    dlg.innerHTML = `
      <div class="warp-dlg__inner">
        <canvas class="warp-dlg__canvas" id="warp-canvas" aria-hidden="true"></canvas>

        <div class="warp-hud warp-hud--top">
          <div class="warp-tel">
            <span class="warp-tel__dot" aria-hidden="true"></span>
            <span class="warp-tel__yr" id="warp-year">2026 → 2027</span>
            <span class="warp-tel__sep" aria-hidden="true">·</span>
            <span class="warp-tel__spd" id="warp-spd">WARP 1.8×</span>
          </div>
          <button type="button" class="warp-close" id="warp-close" aria-label="Tutup Portal 2027">✕</button>
        </div>

        <div class="warp-stage" id="warp-stage" aria-live="polite">
          <span class="warp-stage__tag" id="warp-tag"></span>
          <h2 class="warp-stage__title" id="warp-title"></h2>
          <p class="warp-stage__desc" id="warp-desc"></p>

          <div class="warp-arrive" id="warp-arrive" hidden>
            <div class="warp-arrive__mascot">
              <span class="warp-arrive__aura" aria-hidden="true"></span>
              <img src="assets/img/cakra-welcome.webp" alt="Cakra menyambut calon maba UM 2027" width="118" height="128">
            </div>
            <div class="warp-arrive__actions">
              <button type="button" class="btn btn--accent" data-warp-go="quiz">Mulai Quiz Prodi →</button>
              <button type="button" class="btn btn--glass" data-warp-go="ktm">Bikin KTM 2027</button>
              <button type="button" class="btn btn--glass" data-warp-go="jurusan">Lihat 80 Prodi</button>
              <button type="button" class="warp-replay" id="warp-replay">Ulangi Warp ↻</button>
            </div>
          </div>
        </div>

        <div class="warp-hud warp-hud--bot">
          <div class="warp-rail" role="tablist" aria-label="Linimasa menuju UM 2027">
            ${STAGES.map((s, i) => `
              <button type="button" class="warp-node${i === 0 ? " is-active" : ""}" role="tab" aria-selected="${i === 0}" data-wstage="${i}">
                <span class="warp-node__dot" aria-hidden="true"></span>
                <span class="warp-node__lbl">${s.short}</span>
              </button>
            `).join("")}
            <span class="warp-rail__bar" aria-hidden="true"><i id="warp-bar-fill"></i></span>
          </div>

          <div class="warp-ctrl" id="warp-ctrl">
            <button type="button" class="warp-boost" id="warp-boost">
              <span class="warp-boost__bolt" aria-hidden="true">⚡</span>
              <span>Tahan untuk Percepat</span>
            </button>
            <span class="warp-ctrl__hint">Geser layar untuk arahkan lorong bintang</span>
          </div>
        </div>
      </div>
    `;

    const canvas = dlg.querySelector("#warp-canvas");
    const yearEl = dlg.querySelector("#warp-year");
    const spdEl = dlg.querySelector("#warp-spd");
    const tagEl = dlg.querySelector("#warp-tag");
    const titleEl = dlg.querySelector("#warp-title");
    const descEl = dlg.querySelector("#warp-desc");
    const stageEl = dlg.querySelector("#warp-stage");
    const arriveEl = dlg.querySelector("#warp-arrive");
    const ctrlEl = dlg.querySelector("#warp-ctrl");
    const barFill = dlg.querySelector("#warp-bar-fill");
    const boostBtn = dlg.querySelector("#warp-boost");
    const closeBtn = dlg.querySelector("#warp-close");
    const replayBtn = dlg.querySelector("#warp-replay");
    const nodes = [...dlg.querySelectorAll(".warp-node")];

    let renderer = null;
    let raf = 0;
    let lastTs = 0;
    let open = false;
    let boosting = false;
    let progress = 0; // 0..1 across stages 0..3
    let activeStage = -1;
    let arrived = false;

    const st = {
      travel: 0,
      speed: 1.8,
      phase: 0,
      steerX: 0,
      steerY: 0,
      targetSteerX: 0,
      targetSteerY: 0,
      flash: 0,
    };

    function getVisitorFirst() {
      return window.UMVisitor && typeof window.UMVisitor.first === "function" ? window.UMVisitor.first() : "";
    }

    function applyStage(idx) {
      if (idx === activeStage) return;
      activeStage = idx;
      const item = STAGES[idx];
      const first = getVisitorFirst();

      nodes.forEach((n, i) => {
        n.classList.toggle("is-active", i === idx);
        n.classList.toggle("is-done", i < idx);
        n.setAttribute("aria-selected", i === idx ? "true" : "false");
      });

      stageEl.classList.remove("is-pop");
      void stageEl.offsetWidth;
      stageEl.classList.add("is-pop");

      tagEl.textContent = item.tag;
      if (idx === 3) {
        titleEl.textContent = first ? `Selamat Datang di UM 2027, ${first}!` : item.title;
        descEl.textContent = item.desc;
        arriveEl.hidden = false;
        ctrlEl.hidden = true;
        stageEl.classList.add("is-arrived");
        if (!arrived) {
          arrived = true;
          st.flash = 1.0;
          if (window.UMSfx && typeof window.UMSfx.star === "function") window.UMSfx.star();
          if (navigator.vibrate) try { navigator.vibrate([22, 40, 32]); } catch (_) {}
          if (window.trackEvent) trackEvent("warp_portal_arrived", {});
        }
      } else {
        titleEl.textContent = item.title;
        descEl.textContent = item.desc;
        arriveEl.hidden = true;
        ctrlEl.hidden = false;
        stageEl.classList.remove("is-arrived");
      }

      if (yearEl) {
        yearEl.textContent = idx === 3 ? "TIBA · UM 2027" : idx === 0 ? "2026 → FEB 2027" : idx === 1 ? "FEB → MEI 2027" : "MEI → AGU 2027";
      }
    }

    function resetJourney(startIdx) {
      arrived = false;
      boosting = false;
      boostBtn.classList.remove("is-boosting");
      progress = startIdx ? startIdx / 3 : 0;
      st.flash = 0;
      activeStage = -1;
      applyStage(startIdx || 0);
      if (barFill) barFill.style.width = `${Math.round(progress * 100)}%`;
    }

    function tick(now) {
      if (!open) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(tick);

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) * 0.001));
      lastTs = now;

      if (!REDUCED) {
        if (progress < 1) {
          const rate = boosting ? 0.34 : 0.112; // ~8.9s auto-cruise, ~2.9s full boost
          progress = Math.min(1, progress + dt * rate);
        }
        const stageIdx = progress >= 0.995 ? 3 : Math.min(2, Math.floor(progress * 3));
        applyStage(stageIdx);

        const targetSpd = arrived
          ? 0.42
          : boosting
            ? 5.8
            : STAGES[stageIdx].warp;
        st.speed += (targetSpd - st.speed) * Math.min(1, dt * 6.5);
        st.phase += (STAGES[stageIdx].phase - st.phase) * Math.min(1, dt * 3.8);
        st.travel += dt * st.speed;
        st.steerX += (st.targetSteerX - st.steerX) * Math.min(1, dt * 5.2);
        st.steerY += (st.targetSteerY - st.steerY) * Math.min(1, dt * 5.2);
        st.flash = Math.max(0, st.flash - dt * 1.15);
      } else {
        st.speed = 0.4;
        st.travel = 1.2;
      }

      if (barFill) barFill.style.width = `${Math.round(progress * 100)}%`;
      if (spdEl) spdEl.textContent = arrived ? "ARRIVED · 2027" : `WARP ${st.speed.toFixed(1)}×`;

      if (renderer) {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const w = Math.max(2, Math.round(dlg.clientWidth * dpr));
        const h = Math.max(2, Math.round(dlg.clientHeight * dpr));
        renderer.draw(w, h, st);
      }
    }

    function openPortal() {
      if (dlg.open) return;
      if (!renderer) {
        renderer = createWebGLRenderer(canvas) || create2DRenderer(canvas);
      }
      dlg.showModal();
      open = true;
      st.steerX = 0;
      st.steerY = 0;
      st.targetSteerX = 0;
      st.targetSteerY = 0;
      resetJourney(REDUCED ? 3 : 0);
      lastTs = performance.now();
      raf = requestAnimationFrame(tick);
      if (window.trackEvent) trackEvent("warp_portal_open", {});
    }

    function closePortal() {
      open = false;
      boosting = false;
      boostBtn.classList.remove("is-boosting");
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      if (dlg.open) dlg.close();
    }

    /* Steering the 3D warp tunnel with pointer/finger parallax */
    dlg.addEventListener("pointermove", (e) => {
      if (!open) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 0.48;
      const ny = (0.5 - e.clientY / Math.max(1, window.innerHeight)) * 0.42;
      st.targetSteerX = nx;
      st.targetSteerY = ny;
    }, { passive: true });

    /* Boost hold button + keyboard Spacebar */
    const startBoost = (e) => {
      if (arrived) return;
      if (e && e.cancelable) e.preventDefault();
      boosting = true;
      boostBtn.classList.add("is-boosting");
      if (navigator.vibrate) try { navigator.vibrate(18); } catch (_) {}
    };
    const endBoost = () => {
      boosting = false;
      boostBtn.classList.remove("is-boosting");
    };
    boostBtn.addEventListener("pointerdown", startBoost);
    window.addEventListener("pointerup", endBoost, { passive: true });
    window.addEventListener("pointercancel", endBoost, { passive: true });

    dlg.addEventListener("keydown", (e) => {
      if (e.code === "Space" && !e.repeat && !arrived) {
        e.preventDefault();
        startBoost();
      }
    });
    dlg.addEventListener("keyup", (e) => {
      if (e.code === "Space") endBoost();
    });

    /* Milestone direct-jump pills */
    nodes.forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = +btn.dataset.wstage;
        if (idx === 3) {
          progress = 1;
          arrived = false;
          applyStage(3);
        } else {
          arrived = false;
          progress = idx / 3 + 0.01;
          activeStage = -1;
          applyStage(idx);
        }
        if (barFill) barFill.style.width = `${Math.round(progress * 100)}%`;
      });
    });

    replayBtn.addEventListener("click", () => {
      resetJourney(0);
      if (window.trackEvent) trackEvent("warp_portal_replay", {});
    });

    closeBtn.addEventListener("click", closePortal);
    dlg.addEventListener("close", () => {
      open = false;
      boosting = false;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });

    /* Arrival quick-jump CTAs */
    dlg.addEventListener("click", (e) => {
      const goBtn = e.target.closest("[data-warp-go]");
      if (!goBtn) return;
      const target = goBtn.dataset.warpGo;
      closePortal();
      setTimeout(() => {
        if (target === "ktm") {
          if (typeof window.openKtmBuilder === "function") {
            window.openKtmBuilder();
            return;
          }
          const ktmSec = document.getElementById("ktm-teaser");
          if (ktmSec) ktmSec.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          const el = document.getElementById(target);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 120);
    });

    /* Global trigger delegation for any [data-open-warp] button on the page */
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-warp]")) {
        e.preventDefault();
        openPortal();
      }
    });

    window.openWarpPortal = openPortal;
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initWarpPortal);
  else initWarpPortal();
})();
