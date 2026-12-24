/* ============================================================================
   fluid-ripple.js — GPU WebGL Interactive Blue-Gold Liquid Energy Ripple Shader
   100% browser-native WebGL (Rp0 selamanya, kompatibel iOS Safari & Android):
   - Simulasi persamaan gelombang 2D (ping-pong FBO 8-bit standar, nol ekstensi rapuh)
   - Normal permukaan 3D real-time + kaustik energi cair biru safir & emas cair UM
   - Bereaksi mulus ke gerak kursor (desktop) & sentuhan/usapan jari (mobile) + burst klik
   - Otomatis pause saat keluar layar (IntersectionObserver), tab tersembunyi, atau modal buka
   ============================================================================ */
(function () {
  "use strict";

  const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (REDUCED) return;

  const VERT_SRC = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  /* Pass 1: 16-bit Fixed-Point 2D Wave PDE Simulation (RGBA UNSIGNED_BYTE: RG = h, BA = hPrev)
     65,280 precision levels with exact zero at (127, 128) — zero float extensions, silky long waves! */
  const SIM_FRAG = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uState;
    uniform vec2 uTexel;
    uniform vec2 uDropPos;
    uniform vec2 uDropPrev;
    uniform float uDropRadius;
    uniform float uDropStrength;
    uniform float uDamping;

    vec2 pack16(float h) {
      float u = clamp(h * 0.5 + 0.5, 0.0, 1.0);
      float s = floor(u * 65280.0 + 0.5);
      float hi = floor(s / 256.0);
      float lo = s - hi * 256.0;
      return vec2(hi / 255.0, lo / 255.0);
    }
    float unpack16(vec2 hl) {
      float hi = floor(hl.x * 255.0 + 0.5);
      float lo = floor(hl.y * 255.0 + 0.5);
      float u = (hi * 256.0 + lo) / 65280.0;
      return (u - 0.5) * 2.0;
    }

    /* Distance from point p to line segment a-b for silky continuous wakes even on fast sweeps */
    float segDist(vec2 p, vec2 a, vec2 b) {
      vec2 ab = b - a;
      float l2 = dot(ab, ab);
      if (l2 < 1e-6) return length(p - a);
      float t = clamp(dot(p - a, ab) / l2, 0.0, 1.0);
      return length(p - (a + ab * t));
    }

    void main() {
      vec4 c = texture2D(uState, vUv);
      float hPrev = unpack16(c.ba);

      float n = unpack16(texture2D(uState, vUv + vec2(0.0, uTexel.y)).rg);
      float s = unpack16(texture2D(uState, vUv - vec2(0.0, uTexel.y)).rg);
      float e = unpack16(texture2D(uState, vUv + vec2(uTexel.x, 0.0)).rg);
      float w = unpack16(texture2D(uState, vUv - vec2(uTexel.x, 0.0)).rg);

      /* Classic stable 2D wave PDE with soft edge absorption */
      float avg = (n + s + e + w) * 0.25;
      float hNext = (avg * 2.0 - hPrev) * uDamping;

      /* Absorb gently at screen boundaries so waves fade organically without hard reflections */
      vec2 edge = min(vUv, 1.0 - vUv);
      float edgeFade = smoothstep(0.0, 0.04, min(edge.x, edge.y));
      hNext *= mix(0.86, 1.0, edgeFade);

      /* Inject interactive pointer / tap energy ripple */
      if (uDropStrength > 0.001) {
        float aspect = uTexel.y / max(uTexel.x, 1e-5);
        vec2 pA = vec2(vUv.x * aspect, vUv.y);
        vec2 dA = vec2(uDropPos.x * aspect, uDropPos.y);
        vec2 dP = vec2(uDropPrev.x * aspect, uDropPrev.y);
        float dist = segDist(pA, dP, dA);
        float drop = exp(-(dist * dist) / max(uDropRadius * uDropRadius, 1e-5));
        hNext += drop * uDropStrength;
      }

      hNext = clamp(hNext, -0.98, 0.98);
      gl_FragColor = vec4(pack16(hNext), c.rg);
    }
  `;

  /* Pass 2: Render Liquid Sapphire-Gold Energy Surface with Smooth Bilinear 16-bit Normals & Caustics */
  const RENDER_FRAG = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uState;
    uniform vec2 uTexel;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uMode; /* 0.0 = Hero blend overlay, 1.0 = Full-surface dark banner */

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
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = rot * p * 2.05 + vec2(0.17, -0.11);
        a *= 0.5;
      }
      return v;
    }

    float unpack16(vec2 hl) {
      float hi = floor(hl.x * 255.0 + 0.5);
      float lo = floor(hl.y * 255.0 + 0.5);
      return ((hi * 256.0 + lo) / 65280.0 - 0.5) * 2.0;
    }

    /* Manual bilinear interpolation over 16-bit packed NEAREST FBO for butter-smooth wave normals */
    float getH(vec2 uv) {
      vec2 cUv = clamp(uv, uTexel, 1.0 - uTexel);
      vec2 grid = cUv / uTexel - 0.5;
      vec2 i = floor(grid);
      vec2 f = fract(grid);
      vec2 uv00 = (i + 0.5) * uTexel;
      float h00 = unpack16(texture2D(uState, uv00).rg);
      float h10 = unpack16(texture2D(uState, uv00 + vec2(uTexel.x, 0.0)).rg);
      float h01 = unpack16(texture2D(uState, uv00 + vec2(0.0, uTexel.y)).rg);
      float h11 = unpack16(texture2D(uState, uv00 + uTexel).rg);
      return mix(mix(h00, h10, f.x), mix(h01, h11, f.x), f.y);
    }

    void main() {
      float aspect = uResolution.x / max(uResolution.y, 1.0);

      /* Sample smooth 3D wave surface normal from live 16-bit heightfield */
      float hL = getH(vUv - vec2(uTexel.x * 1.4, 0.0));
      float hR = getH(vUv + vec2(uTexel.x * 1.4, 0.0));
      float hD = getH(vUv - vec2(0.0, uTexel.y * 1.4));
      float hU = getH(vUv + vec2(0.0, uTexel.y * 1.4));
      float hC = getH(vUv);

      vec2 grad = vec2(hL - hR, hD - hU) * 4.2;
      float waveEnergy = clamp(length(grad) * 1.45 + abs(hC) * 0.95, 0.0, 2.0);

      /* Flowing domain-warped liquid energy silk field */
      vec2 p = vec2((vUv.x - 0.5) * aspect, vUv.y - 0.5) * 2.15;
      vec2 refractP = p + grad * 0.30;
      float t = uTime * 0.19;

      vec2 q = vec2(
        fbm(refractP + vec2(t * 0.7, -t * 0.4)),
        fbm(refractP + vec2(-t * 0.5 + 3.2, t * 0.6 + 1.4))
      );
      float f = fbm(refractP + 1.55 * q + vec2(t * 0.35, -t * 0.25));

      /* Sharp shimmering caustic ridges */
      float ridge = pow(clamp(1.0 - abs(f * 2.0 - 1.0), 0.0, 1.0), 3.0);
      float goldVeins = pow(clamp(1.0 - abs(q.x * 2.0 - 1.0), 0.0, 1.0), 3.8) * smoothstep(0.30, 0.84, f);

      /* 3D Lighting on wave surface (dual key lights: Royal Sapphire + Molten UM Gold) */
      vec3 N = normalize(vec3(grad.x * 1.8, grad.y * 1.8, 1.0));
      vec3 V = vec3(0.0, 0.0, 1.0);
      vec3 L1 = normalize(vec3(0.55, 0.65, 0.85));   /* Warm gold top-right light */
      vec3 L2 = normalize(vec3(-0.65, -0.35, 0.80)); /* Cool cobalt rim light */

      float specGold = pow(max(dot(N, normalize(L1 + V)), 0.0), 24.0);
      float specBlue = pow(max(dot(N, normalize(L2 + V)), 0.0), 16.0);
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.0);

      /* UM Signature Palette: Midnight Navy, Electric Sapphire, Satin Gold, Warm Champagne */
      vec3 cDeepNavy = vec3(0.025, 0.090, 0.250);
      vec3 cSapphire = vec3(0.115, 0.385, 0.880);
      vec3 cCyanGlow = vec3(0.240, 0.690, 1.000);
      vec3 cMoltenGold = vec3(1.000, 0.775, 0.215);
      vec3 cBrightGold = vec3(1.000, 0.935, 0.660);

      /* Combine flowing liquid aurora + physical wave refraction */
      vec3 flowCol = mix(cDeepNavy, cSapphire, smoothstep(0.24, 0.78, f));
      flowCol += cCyanGlow * ridge * 0.38;
      flowCol += cMoltenGold * goldVeins * 0.62;

      /* Interactive wave highlights — liquid mercury blue-gold shimmer! */
      vec3 rippleCol = vec3(0.0);
      rippleCol += cCyanGlow * (specBlue * 0.85 + fresnel * 0.45) * clamp(waveEnergy, 0.0, 1.5);
      rippleCol += cMoltenGold * (fresnel * 1.15 + specGold * 1.45) * clamp(waveEnergy * 1.15, 0.0, 1.6);
      rippleCol += cBrightGold * pow(specGold, 2.0) * clamp(waveEnergy * 1.7, 0.0, 1.6);

      if (uMode < 0.5) {
        /* HERO MODE (screen blend over campus aerial photo):
           Keep left-center typography crisp while letting liquid gold-blue glow richly on ripples & right/top! */
        float textGuard = mix(0.42, 1.0, clamp(smoothstep(0.10, 0.66, vUv.x) + smoothstep(0.66, 0.96, vUv.y) * 0.35, 0.0, 1.0));
        vec3 col = clamp(flowCol * 0.44 * textGuard + rippleCol * 1.15, 0.0, 1.0);
        float alpha = clamp((0.30 + ridge * 0.24 + goldVeins * 0.30) * textGuard + waveEnergy * 0.78, 0.0, 0.94);
        gl_FragColor = vec4(col, alpha);
      } else {
        /* CLOSING BANNER MODE (rich dark midnight liquid ocean inside .um-invite) */
        vec3 base = mix(vec3(0.022, 0.068, 0.175), flowCol * 0.76, 0.74);
        vec3 col = clamp(base + rippleCol * 1.15, 0.0, 1.0);
        gl_FragColor = vec4(col, 0.98);
      }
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

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  function createFBO(gl, w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    /* NEAREST is mandatory so 16-bit hi/lo byte packing has zero interpolation bleed */
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    /* Initialize exact neutral 0.0 height -> (127, 128) in both RG and BA channels */
    const init = new Uint8Array(w * h * 4);
    for (let i = 0; i < init.length; i += 4) {
      init[i] = 127;
      init[i + 1] = 128;
      init[i + 2] = 127;
      init[i + 3] = 128;
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, init);

    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fb, tex, w, h };
  }

  function attachFluidSurface(hostEl, canvasEl, mode) {
    if (!hostEl || !canvasEl) return null;
    const ctxOpts = {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    };
    const gl =
      canvasEl.getContext("webgl", ctxOpts) ||
      canvasEl.getContext("experimental-webgl", ctxOpts);
    if (!gl) return null;

    const simProg = createProgram(gl, VERT_SRC, SIM_FRAG);
    const rndProg = createProgram(gl, VERT_SRC, RENDER_FRAG);
    if (!simProg || !rndProg) return null;

    /* Fullscreen quad */
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const isMobile = window.innerWidth < 768;
    const simW = isMobile ? 144 : 208;
    const simH = mode === 0 ? (isMobile ? 112 : 132) : (isMobile ? 72 : 96);
    let fboA = createFBO(gl, simW, simH);
    let fboB = createFBO(gl, simW, simH);

    const simLoc = {
      aPos: gl.getAttribLocation(simProg, "aPos"),
      uState: gl.getUniformLocation(simProg, "uState"),
      uTexel: gl.getUniformLocation(simProg, "uTexel"),
      uDropPos: gl.getUniformLocation(simProg, "uDropPos"),
      uDropPrev: gl.getUniformLocation(simProg, "uDropPrev"),
      uDropRadius: gl.getUniformLocation(simProg, "uDropRadius"),
      uDropStrength: gl.getUniformLocation(simProg, "uDropStrength"),
      uDamping: gl.getUniformLocation(simProg, "uDamping"),
    };
    const rndLoc = {
      aPos: gl.getAttribLocation(rndProg, "aPos"),
      uState: gl.getUniformLocation(rndProg, "uState"),
      uTexel: gl.getUniformLocation(rndProg, "uTexel"),
      uResolution: gl.getUniformLocation(rndProg, "uResolution"),
      uTime: gl.getUniformLocation(rndProg, "uTime"),
      uMode: gl.getUniformLocation(rndProg, "uMode"),
    };

    const st = {
      visible: false,
      raf: 0,
      t0: performance.now(),
      lastAmbient: 0,
      hasPointer: false,
      px: 0.5, py: 0.5,
      prevX: 0.5, prevY: 0.5,
      dropStr: 0.0,
      dropRad: 0.045,
      burstQueue: [],
    };

    function resize() {
      const rect = canvasEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(2, Math.round(rect.width * dpr));
      const h = Math.max(2, Math.round(rect.height * dpr));
      if (canvasEl.width !== w || canvasEl.height !== h) {
        canvasEl.width = w;
        canvasEl.height = h;
      }
    }
    resize();
    if ("ResizeObserver" in window) {
      new ResizeObserver(resize).observe(canvasEl);
    } else {
      window.addEventListener("resize", resize, { passive: true });
    }

    function getUv(clientX, clientY) {
      const r = canvasEl.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      const x = (clientX - r.left) / r.width;
      const y = 1.0 - (clientY - r.top) / r.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) return null;
      return { x, y };
    }

    hostEl.addEventListener("pointermove", (e) => {
      const uv = getUv(e.clientX, e.clientY);
      if (!uv) return;
      if (!st.hasPointer) {
        st.prevX = uv.x;
        st.prevY = uv.y;
        st.hasPointer = true;
      }
      st.px = uv.x;
      st.py = uv.y;
      const speed = Math.hypot(st.px - st.prevX, st.py - st.prevY);
      st.dropStr = Math.min(0.62, Math.max(st.dropStr, 0.22 + speed * 4.2));
      st.dropRad = e.pointerType === "touch" ? 0.058 : 0.042;
    }, { passive: true });

    hostEl.addEventListener("pointerleave", () => {
      st.hasPointer = false;
    }, { passive: true });

    hostEl.addEventListener("pointerdown", (e) => {
      const uv = getUv(e.clientX, e.clientY);
      if (!uv) return;
      st.prevX = uv.x;
      st.prevY = uv.y;
      st.px = uv.x;
      st.py = uv.y;
      st.hasPointer = true;
      /* Dramatic golden energy pulse on click/tap */
      st.burstQueue.push({ x: uv.x, y: uv.y, r: 0.068, s: 0.85 });
    }, { passive: true });

    function stepAndDraw(now) {
      if (!st.visible || document.hidden || document.documentElement.classList.contains("is-modal-open")) {
        st.raf = 0;
        return;
      }
      st.raf = requestAnimationFrame(stepAndDraw);

      /* Gentle ambient drops so liquid surface stays softly alive even without mouse movement */
      if (now - st.lastAmbient > (mode === 0 ? 2200 : 2800)) {
        st.lastAmbient = now;
        const ax = mode === 0 ? 0.42 + Math.random() * 0.50 : 0.14 + Math.random() * 0.72;
        const ay = 0.22 + Math.random() * 0.56;
        st.burstQueue.push({ x: ax, y: ay, r: 0.055, s: 0.36 });
      }

      let dropX = st.px, dropY = st.py, prevX = st.prevX, prevY = st.prevY;
      let dStr = st.dropStr, dRad = st.dropRad;
      if (st.burstQueue.length) {
        const b = st.burstQueue.shift();
        dropX = prevX = b.x;
        dropY = prevY = b.y;
        dRad = b.r;
        dStr = b.s;
      }

      /* 1. Simulation Pass (write into fboB reading fboA) */
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboB.fb);
      gl.viewport(0, 0, simW, simH);
      gl.useProgram(simProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(simLoc.aPos);
      gl.vertexAttribPointer(simLoc.aPos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fboA.tex);
      gl.uniform1i(simLoc.uState, 0);
      gl.uniform2f(simLoc.uTexel, 1.0 / simW, 1.0 / simH);
      gl.uniform2f(simLoc.uDropPos, dropX, dropY);
      gl.uniform2f(simLoc.uDropPrev, prevX, prevY);
      gl.uniform1f(simLoc.uDropRadius, dRad);
      gl.uniform1f(simLoc.uDropStrength, dStr);
      gl.uniform1f(simLoc.uDamping, 0.978);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      /* Swap ping-pong buffers & decay pointer energy */
      const tmp = fboA;
      fboA = fboB;
      fboB = tmp;
      st.prevX = st.px;
      st.prevY = st.py;
      st.dropStr *= 0.45;
      if (st.dropStr < 0.008) st.dropStr = 0.0;

      /* 2. Render Pass (screen) */
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvasEl.width, canvasEl.height);
      gl.useProgram(rndProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(rndLoc.aPos);
      gl.vertexAttribPointer(rndLoc.aPos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fboA.tex);
      gl.uniform1i(rndLoc.uState, 0);
      gl.uniform2f(rndLoc.uTexel, 1.0 / simW, 1.0 / simH);
      gl.uniform2f(rndLoc.uResolution, canvasEl.width, canvasEl.height);
      gl.uniform1f(rndLoc.uTime, (now - st.t0) * 0.001);
      gl.uniform1f(rndLoc.uMode, mode);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function kick() {
      if (st.visible && !st.raf && !document.hidden && !document.documentElement.classList.contains("is-modal-open")) {
        resize();
        st.raf = requestAnimationFrame(stepAndDraw);
      }
    }

    /* Trigger initial welcoming ripple when entering view */
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        st.visible = entries.some((e) => e.isIntersecting);
        if (st.visible) {
          st.burstQueue.push({ x: 0.68, y: 0.52, r: 0.075, s: 0.58 });
          kick();
        }
      }, { rootMargin: "120px" });
      io.observe(hostEl);
    } else {
      st.visible = true;
      kick();
    }

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) kick();
    });

    /* Resume smoothly when any <dialog> closes */
    const mo = new MutationObserver(() => {
      if (!document.documentElement.classList.contains("is-modal-open")) kick();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    /* Fire a lush welcoming gold-sapphire ripple right as the user exits the intro screen */
    if (mode === 0 && document.body && document.body.classList.contains("is-intro")) {
      const introObs = new MutationObserver(() => {
        if (!document.body.classList.contains("is-intro")) {
          introObs.disconnect();
          st.burstQueue.push({ x: 0.72, y: 0.50, r: 0.082, s: 0.72 });
          setTimeout(() => {
            st.burstQueue.push({ x: 0.56, y: 0.38, r: 0.068, s: 0.52 });
            kick();
          }, 320);
          kick();
        }
      });
      introObs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    }

    canvasEl.classList.add("is-fluid-ready");
    return { kick };
  }

  function initFluidRipples() {
    /* 1. Hero (#beranda) — Lapisan energi cair biru-emas di atas backdrop kampus */
    const hero = document.getElementById("beranda");
    const heroBackdrop = hero && hero.querySelector(".hero__backdrop");
    if (hero && heroBackdrop) {
      const cHero = document.createElement("canvas");
      cHero.className = "fluid-canvas fluid-canvas--hero";
      cHero.setAttribute("aria-hidden", "true");
      heroBackdrop.appendChild(cHero);
      attachFluidSurface(hero, cHero, 0.0);
    }

    /* 2. Banner Penutup Ajakan UM (.um-invite) — Lautan energi cair biru-emas penuh */
    const invite = document.querySelector(".um-invite");
    if (invite) {
      const cInv = document.createElement("canvas");
      cInv.className = "fluid-canvas fluid-canvas--invite";
      cInv.setAttribute("aria-hidden", "true");
      invite.insertBefore(cInv, invite.firstChild);
      attachFluidSurface(invite, cInv, 1.0);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initFluidRipples);
  else initFluidRipples();
})();
