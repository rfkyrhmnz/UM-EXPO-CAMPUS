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
  const isLite = () => !!(window.UMPerf && window.UMPerf.isLite) || document.documentElement.classList.contains("is-perf-lite");
  if (REDUCED || isLite()) return;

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
    uniform float uAspect;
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

      /* Inject interactive pointer / tap energy ripple (aspect-exact perfect circles!) */
      if (uDropStrength > 0.001) {
        vec2 pA = vec2(vUv.x * uAspect, vUv.y);
        vec2 dA = vec2(uDropPos.x * uAspect, uDropPos.y);
        vec2 dP = vec2(uDropPrev.x * uAspect, uDropPrev.y);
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
      float hL = getH(vUv - vec2(uTexel.x * 1.25, 0.0));
      float hR = getH(vUv + vec2(uTexel.x * 1.25, 0.0));
      float hD = getH(vUv - vec2(0.0, uTexel.y * 1.25));
      float hU = getH(vUv + vec2(0.0, uTexel.y * 1.25));
      float hC = getH(vUv);

      vec2 grad = vec2(hL - hR, hD - hU) * 2.55;
      float waveEnergy = clamp(length(grad) * 1.15 + abs(hC) * 0.55, 0.0, 1.35);

      /* Flowing domain-warped liquid energy silk field */
      vec2 p = vec2((vUv.x - 0.5) * aspect, vUv.y - 0.5) * (uMode < 0.5 ? 2.1 : 1.45);
      vec2 refractP = p + grad * 0.22;
      float t = uTime * 0.16;

      vec2 q = vec2(
        fbm(refractP + vec2(t * 0.65, -t * 0.35)),
        fbm(refractP + vec2(-t * 0.45 + 3.2, t * 0.55 + 1.4))
      );
      float f = fbm(refractP + 1.45 * q + vec2(t * 0.30, -t * 0.20));

      /* Delicate shimmering silk caustics (rich sapphire + warm satin gold, zero white washout) */
      float ridge = pow(clamp(1.0 - abs(f * 2.0 - 1.0), 0.0, 1.0), 3.4);
      float goldVeins = pow(clamp(1.0 - abs(q.x * 2.0 - 1.0), 0.0, 1.0), 4.4) * smoothstep(0.36, 0.86, f);

      /* Refined 3D Lighting on wave surface (dual key lights: Royal Sapphire + Warm UM Gold) */
      vec3 N = normalize(vec3(grad.x * 1.45, grad.y * 1.45, 1.0));
      vec3 V = vec3(0.0, 0.0, 1.0);
      vec3 L1 = normalize(vec3(0.55, 0.65, 0.88));   /* Warm gold top-right light */
      vec3 L2 = normalize(vec3(-0.65, -0.35, 0.82)); /* Cool cobalt rim light */

      float specGold = pow(max(dot(N, normalize(L1 + V)), 0.0), 34.0);
      float specBlue = pow(max(dot(N, normalize(L2 + V)), 0.0), 22.0);
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.35);

      /* UM Signature Palette: Deep Midnight, Royal Sapphire, Luminous Cyan, Satin UM Gold */
      vec3 cDeepNavy = vec3(0.020, 0.068, 0.195);
      vec3 cSapphire = vec3(0.095, 0.335, 0.820);
      vec3 cCyanGlow = vec3(0.180, 0.600, 0.960);
      vec3 cMoltenGold = vec3(0.980, 0.715, 0.145);
      vec3 cSatinGold = vec3(1.000, 0.840, 0.420);

      /* Combine flowing liquid aurora + physical wave refraction */
      vec3 flowCol = mix(cDeepNavy, cSapphire, smoothstep(0.28, 0.80, f));
      flowCol += cCyanGlow * ridge * 0.28;
      flowCol += cMoltenGold * goldVeins * 0.42;

      /* Interactive wave highlights — sleek liquid sapphire-gold rings (no harsh white glare!) */
      vec3 rippleCol = vec3(0.0);
      rippleCol += cSapphire * waveEnergy * 0.24;
      rippleCol += cCyanGlow * (specBlue * 0.58 + fresnel * 0.38) * clamp(waveEnergy, 0.0, 1.15);
      rippleCol += cMoltenGold * (fresnel * 0.78 + specGold * 0.88) * clamp(waveEnergy, 0.0, 1.2);
      rippleCol += cSatinGold * pow(specGold, 2.5) * clamp(waveEnergy * 0.55, 0.0, 0.65);

      if (uMode < 0.5) {
        /* HERO MODE (screen blend over campus aerial photo):
           Keep left Hero text razor-sharp while letting sleek blue-gold ripples glow over the campus! */
        float openStage = clamp(smoothstep(0.16, 0.66, vUv.x) + smoothstep(0.72, 0.98, vUv.y) * 0.28, 0.0, 1.0);
        float textGuard = mix(0.24, 0.88, openStage);
        vec3 col = clamp((flowCol * 0.34 + rippleCol * 0.86) * textGuard, 0.0, 0.86);
        float alpha = clamp((0.24 + ridge * 0.18 + goldVeins * 0.22 + waveEnergy * 0.58) * textGuard, 0.0, 0.84);
        gl_FragColor = vec4(col, alpha);
      } else {
        /* CLOSING BANNER MODE (deep midnight sapphire silk ocean inside .um-invite):
           Attenuate highlights behind left white copy so typography stays WCAG-crisp! */
        float bannerGuard = mix(0.36, 0.86, smoothstep(0.22, 0.72, vUv.x));
        vec3 base = mix(vec3(0.022, 0.062, 0.165), flowCol * 0.62, 0.66);
        vec3 col = clamp(base + rippleCol * 0.78 * bannerGuard, 0.0, 0.88);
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

    /* Match simulation grid aspect ratio to the actual rendered box so waves propagate as perfect circles! */
    function calcSimSize(wPx, hPx) {
      const asp = wPx && hPx ? wPx / hPx : (mode === 0 ? 1.65 : 5.5);
      const mob = window.innerWidth < 768;
      if (mode === 0) {
        const targetCells = mob ? 16000 : 28000;
        const sh = Math.max(96, Math.min(180, Math.round(Math.sqrt(targetCells / Math.max(asp, 0.4)))));
        const sw = Math.max(96, Math.min(280, Math.round(sh * asp)));
        return { sw, sh };
      }
      const targetCells = mob ? 11000 : 19000;
      const sh = Math.max(48, Math.min(120, Math.round(Math.sqrt(targetCells / Math.max(asp, 0.5)))));
      const sw = Math.max(112, Math.min(360, Math.round(sh * asp)));
      return { sw, sh };
    }
    const initRect = canvasEl.getBoundingClientRect();
    let { sw: simW, sh: simH } = calcSimSize(initRect.width, initRect.height);
    let fboA = createFBO(gl, simW, simH);
    let fboB = createFBO(gl, simW, simH);

    /* Keep drop radius physically consistent (~24px on screen) regardless of Hero vs wide Banner height */
    function pxRadius(px) {
      const h = canvasEl.getBoundingClientRect().height || (mode === 0 ? 700 : 160);
      return Math.max(0.018, Math.min(0.24, px / h));
    }

    const simLoc = {
      aPos: gl.getAttribLocation(simProg, "aPos"),
      uState: gl.getUniformLocation(simProg, "uState"),
      uTexel: gl.getUniformLocation(simProg, "uTexel"),
      uAspect: gl.getUniformLocation(simProg, "uAspect"),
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
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(2, Math.round(rect.width * dpr));
      const h = Math.max(2, Math.round(rect.height * dpr));
      if (canvasEl.width !== w || canvasEl.height !== h) {
        canvasEl.width = w;
        canvasEl.height = h;
      }
      /* Rebuild FBOs if viewport aspect changed noticeably (e.g. orientation change) */
      const newAsp = rect.width / rect.height;
      const curAsp = simW / simH;
      if (Math.abs(newAsp - curAsp) / Math.max(curAsp, 0.1) > 0.22) {
        const next = calcSimSize(rect.width, rect.height);
        gl.deleteTexture(fboA.tex); gl.deleteFramebuffer(fboA.fb);
        gl.deleteTexture(fboB.tex); gl.deleteFramebuffer(fboB.fb);
        simW = next.sw; simH = next.sh;
        fboA = createFBO(gl, simW, simH);
        fboB = createFBO(gl, simW, simH);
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
      st.dropStr = Math.min(0.36, Math.max(st.dropStr, 0.14 + speed * 2.4));
      st.dropRad = pxRadius(e.pointerType === "touch" ? 28 : 20);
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
      /* Sleek golden-sapphire energy ripple on click/tap */
      st.burstQueue.push({ x: uv.x, y: uv.y, r: pxRadius(28), s: 0.48 });
    }, { passive: true });

    function stepAndDraw(now) {
      if (isLite() || !st.visible || document.hidden || document.documentElement.classList.contains("is-modal-open")) {
        st.raf = 0;
        return;
      }
      st.raf = requestAnimationFrame(stepAndDraw);

      /* Gentle ambient drops so liquid surface stays softly alive even without mouse movement */
      if (now - st.lastAmbient > (mode === 0 ? 2400 : 2900)) {
        st.lastAmbient = now;
        const ax = mode === 0 ? 0.48 + Math.random() * 0.44 : 0.20 + Math.random() * 0.68;
        const ay = 0.24 + Math.random() * 0.54;
        st.burstQueue.push({ x: ax, y: ay, r: pxRadius(24), s: 0.26 });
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
      gl.uniform1f(simLoc.uAspect, canvasEl.width / Math.max(canvasEl.height, 1));
      gl.uniform2f(simLoc.uDropPos, dropX, dropY);
      gl.uniform2f(simLoc.uDropPrev, prevX, prevY);
      gl.uniform1f(simLoc.uDropRadius, dRad);
      gl.uniform1f(simLoc.uDropStrength, dStr);
      gl.uniform1f(simLoc.uDamping, 0.976);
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
      if (!isLite() && st.visible && !st.raf && !document.hidden && !document.documentElement.classList.contains("is-modal-open")) {
        resize();
        st.raf = requestAnimationFrame(stepAndDraw);
      }
    }

    /* Trigger initial welcoming ripple when entering view */
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        st.visible = entries.some((e) => e.isIntersecting);
        if (st.visible) {
          st.burstQueue.push({ x: 0.70, y: 0.52, r: pxRadius(28), s: 0.36 });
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
          st.burstQueue.push({ x: 0.72, y: 0.52, r: pxRadius(30), s: 0.44 });
          setTimeout(() => {
            st.burstQueue.push({ x: 0.60, y: 0.36, r: pxRadius(24), s: 0.32 });
            kick();
          }, 320);
          kick();
        }
      });
      introObs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    }

    function destroy() {
      st.visible = false;
      if (st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; }
      try {
        gl.deleteTexture(fboA.tex); gl.deleteFramebuffer(fboA.fb);
        gl.deleteTexture(fboB.tex); gl.deleteFramebuffer(fboB.fb);
        const lose = gl.getExtension("WEBGL_lose_context");
        if (lose) lose.loseContext();
      } catch (e) {}
      if (canvasEl && canvasEl.parentNode) canvasEl.remove();
    }

    canvasEl.classList.add("is-fluid-ready");
    return { kick, destroy };
  }

  function initFluidRipples() {
    if (isLite()) return;
    const instances = [];

    /* 1. Hero (#beranda) — Lapisan energi cair biru-emas di atas backdrop kampus */
    const hero = document.getElementById("beranda");
    const heroBackdrop = hero && hero.querySelector(".hero__backdrop");
    if (hero && heroBackdrop) {
      const cHero = document.createElement("canvas");
      cHero.className = "fluid-canvas fluid-canvas--hero";
      cHero.setAttribute("aria-hidden", "true");
      heroBackdrop.appendChild(cHero);
      const inst = attachFluidSurface(hero, cHero, 0.0);
      if (inst) instances.push(inst);
    }

    /* 2. Banner Penutup Ajakan UM (.um-invite) — Lautan energi cair biru-emas penuh */
    const invite = document.querySelector(".um-invite");
    if (invite) {
      const cInv = document.createElement("canvas");
      cInv.className = "fluid-canvas fluid-canvas--invite";
      cInv.setAttribute("aria-hidden", "true");
      invite.insertBefore(cInv, invite.firstChild);
      const inst = attachFluidSurface(invite, cInv, 1.0);
      if (inst) instances.push(inst);
    }

    if (instances.length) {
      window.addEventListener("um:perf-lite", () => {
        while (instances.length) {
          const inst = instances.pop();
          if (inst && inst.destroy) inst.destroy();
        }
      }, { once: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initFluidRipples);
  else initFluidRipples();
})();
