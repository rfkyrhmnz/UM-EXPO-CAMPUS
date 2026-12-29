/* ============================================================================
   ar-cakra.js — Studio 3D & Augmented Reality (AR) Maskot Cakra UM
   100% gratis (Rp0 selamanya, tanpa server/kredit):
   - Model 3D PBR + animasi melambai: assets/models/cakra-3d.glb
   - Joystick analog Liquid Glass (HP & mouse) + kontrol keyboard WASD & Spasi
   - Gerak 3D luwes (putar hadap otomatis, langkah memantul, lompat & putar ceria)
   - Putar 360°, zoom, ganti latar studio, sapaan interaktif Cakra 2027
   - AR Dunia Nyata lewat Apple AR Quick Look (iPhone) & Google Scene Viewer/WebXR (Android)
   - Mode Kamera Live "Foto Bareng Cakra 3D" (berfungsi di HP maupun webcam laptop)
   ============================================================================ */
(function () {
  "use strict";

  const MODEL_URL = "assets/models/cakra-3d.glb?v=20261229r";
  const POSTER_URL = "assets/img/cakra-3d-poster.webp";
  const MV_CDN = "https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js";
  const SITE_AR_URL = "https://um-expo-campus.vercel.app/#ar-cakra";

  const QUOTES = {
    sapa: [
      "Halo calon Maba UM 2027! Ajak aku jalan pakai joystick atau WASD, atau hadirkan aku di mejamu lewat AR ya!",
      "Hai pejuang PTN 2027! Cakra siap nemenin persiapanmu menembus Universitas Negeri Malang!",
    ],
    semangat: [
      "Bismillah SNBP, SNBT, atau Mandiri 2027 lolos prodi impianmu di UM! Semangat terus ya!",
      "Jangan ragu pilih UM! 10 fakultas, 80 prodi, dan akreditasi Unggul siap jadi rumah belajarmu!",
    ],
    fakta: [
      "Fun fact: UM berdiri sejak 1954 dan dijuluki The Learning University dengan 3 kampus di Malang & Blitar!",
      "Di UM tersedia puluhan UKM aktif, fasilitas Graha Cakrawala (Gracak), sampai peluang exchange ke luar negeri!",
    ],
  };

  function wrapDeg(deg) {
    let a = ((deg + 180) % 360 + 360) % 360 - 180;
    return a;
  }

  /* Utilitas Quaternion 3D untuk Kunci Lantai Giroskop 60 Hz bebas gimbal-lock */
  const DEG2RAD = Math.PI / 180;
  function qMul(a, b) {
    const [ax, ay, az, aw] = a, [bx, by, bz, bw] = b;
    return [
      aw * bx + ax * bw + ay * bz - az * by,
      aw * by - ax * bz + ay * bw + az * bx,
      aw * bz + ax * by - ay * bx + az * bw,
      aw * bw - ax * bx - ay * by - az * bz,
    ];
  }
  function qConj(q) { return [-q[0], -q[1], -q[2], q[3]]; }
  function qAxis(ax, ay, az, rad) {
    const s = Math.sin(rad * 0.5);
    return [ax * s, ay * s, az * s, Math.cos(rad * 0.5)];
  }
  function qRot(q, v) {
    const [x, y, z] = v, [qx, qy, qz, qw] = q;
    const ix = qw * x + qy * z - qz * y;
    const iy = qw * y + qz * x - qx * z;
    const iz = qw * z + qx * y - qy * x;
    const iw = -qx * x - qy * y - qz * z;
    return [
      ix * qw + iw * -qx + iy * -qz - iz * -qy,
      iy * qw + iw * -qy + iz * -qx - ix * -qz,
      iz * qw + iw * -qz + ix * -qy - iy * -qx,
    ];
  }
  function qSlerp(a, b, t) {
    let bx = b[0], by = b[1], bz = b[2], bw = b[3];
    let dot = a[0] * bx + a[1] * by + a[2] * bz + a[3] * bw;
    if (dot < 0) { dot = -dot; bx = -bx; by = -by; bz = -bz; bw = -bw; }
    let rx = a[0] + (bx - a[0]) * t;
    let ry = a[1] + (by - a[1]) * t;
    let rz = a[2] + (bz - a[2]) * t;
    let rw = a[3] + (bw - a[3]) * t;
    const inv = 1 / (Math.hypot(rx, ry, rz, rw) || 1);
    return [rx * inv, ry * inv, rz * inv, rw * inv];
  }
  function deviceQuat(alphaDeg, betaDeg, gammaDeg) {
    const screenAngle = (window.screen && window.screen.orientation && typeof window.screen.orientation.angle === "number")
      ? window.screen.orientation.angle
      : (typeof window.orientation === "number" ? window.orientation : 0);
    const qZ = qAxis(0, 0, 1, alphaDeg * DEG2RAD);
    const qX = qAxis(1, 0, 0, betaDeg * DEG2RAD);
    const qY = qAxis(0, 1, 0, gammaDeg * DEG2RAD);
    const qS = qAxis(0, 0, 1, -screenAngle * DEG2RAD);
    return qMul(qMul(qMul(qZ, qX), qY), qS);
  }
  function computePhiFromQuat(q) {
    const fwd = qRot(q, [0, 0, -1]);
    const cl = Math.max(-1, Math.min(1, fwd[2]));
    return 90 + Math.asin(cl) / DEG2RAD;
  }

  let mvPromise = null;
  function loadModelViewer() {
    if (customElements.get("model-viewer")) return Promise.resolve();
    if (mvPromise) return mvPromise;
    mvPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.type = "module";
      s.src = MV_CDN;
      s.onload = () => customElements.whenDefined("model-viewer").then(resolve);
      s.onerror = () => {
        mvPromise = null;
        reject(new Error("Gagal memuat mesin 3D viewer."));
      };
      document.head.appendChild(s);
    });
    return mvPromise;
  }

  function getVisitorName() {
    return (window.UMVisitor && typeof window.UMVisitor.get === "function" && window.UMVisitor.get()) || "";
  }

  function initArCakra() {
    const teaser = document.getElementById("ar-teaser");
    const dlg = document.getElementById("ar-dialog");
    if (!teaser || !dlg) return;
    const { $, esc } = UI;

    const state = {
      animPlaying: false,
      autoRotate: false,
      joyVisible: true,
      theme: "navy",       /* navy | light | gold */
      camOn: false,
      camFs: false,
      gyroOn: false,
      camFacing: "environment",
      camStream: null,
      lastBlob: null,
      quoteIdx: 0,
      mvMounted: false,
    };

    /* 1. Render Teaser Card (senada dengan KTM Virtual) */
    function renderTeaser() {
      const nm = getVisitorName();
      const headline = nm
        ? `Hadirkan Cakra 3D di Mejamu, ${esc(nm)}!`
        : "Hadirkan Maskot Cakra 3D di Mejamu!";
      teaser.innerHTML = `
        <div class="ar-teaser__inner">
          <div class="ar-teaser__copy">
            <h3>${headline}</h3>
            <p>Gerakkan figurin 3D Cakra jalan &amp; lompat pakai joystick atau tombol WASD, munculkan langsung di mejamu lewat AR iPhone &amp; Android, atau foto bareng lewat kamera live!</p>
            <div class="ar-teaser__actions">
              <button type="button" class="btn btn--accent" data-open-ar>Buka Cakra 3D &amp; AR →</button>
            </div>
          </div>
          <div class="ar-teaser__mini" aria-hidden="true" data-open-ar>
            <div class="ar-mini-stage">
              <img class="ar-mini-stage__img" src="${POSTER_URL}" alt="" loading="lazy">
              <span class="ar-mini-stage__pill">3D · AR READY</span>
            </div>
          </div>
        </div>
      `;
    }
    renderTeaser();
    window.addEventListener("um-visitor-change", renderTeaser);

    /* Preload ringan saat kartu AR mendekati layar */
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          loadModelViewer().catch(() => {});
          io.disconnect();
        }
      }, { rootMargin: "320px" });
      io.observe(teaser);
    }

    /* 2. Build Modal Dialog 3D & AR Cakra */
    dlg.innerHTML = `
      <div class="ar-dlg__head">
        <div>
          <h3 id="ar-dialog-title">Maskot Cakra UM · 3D &amp; AR Interaktif</h3>
          <p class="ar-dlg__sub">Gerakkan Cakra pakai joystick atau tombol WASD, geser untuk putar 360°, atau tampilkan di ruang nyata</p>
        </div>
        <button type="button" class="dlg__close" data-ar-close aria-label="Tutup studio 3D dan AR Cakra">✕</button>
      </div>
      <div class="ar-dlg__body">
        <div class="ar-grid">
          <div class="ar-stage-col">
            <div class="ar-stage is-navy" id="ar-stage">
              <video class="ar-cam-bg" id="ar-cam-video" playsinline autoplay muted hidden></video>
              <div class="ar-mv-host" id="ar-mv-host">
                <img class="ar-fallback-poster" src="${POSTER_URL}" alt="Memuat model 3D Cakra UM">
              </div>
              <div class="ar-bubble" id="ar-bubble" aria-live="polite">
                Halo calon Maba UM 2027! Ajak aku jalan pakai joystick atau WASD ya!
              </div>

              <!-- HUD Joystick Analog Liquid Glass (HP & Mouse) + Aksi Lompat/Putar + Indikator WASD -->
              <div class="ar-joy-hud" id="ar-joy-hud" aria-label="Kontrol gerak Cakra 3D">
                <div class="ar-joy" id="ar-joy-pad" role="application" aria-label="Joystick gerak Cakra depan, belakang, kiri, kanan">
                  <span class="ar-joy__glow" id="ar-joy-glow" aria-hidden="true"></span>
                  <span class="ar-joy__arrows" aria-hidden="true">
                    <i class="ar-joy__arr ar-joy__arr--u"></i>
                    <i class="ar-joy__arr ar-joy__arr--d"></i>
                    <i class="ar-joy__arr ar-joy__arr--l"></i>
                    <i class="ar-joy__arr ar-joy__arr--r"></i>
                  </span>
                  <span class="ar-joy__knob" id="ar-joy-knob" aria-hidden="true"></span>
                </div>

                <div class="ar-joy-side">
                  <div class="ar-wasd-hint" id="ar-wasd-hint" aria-hidden="true">
                    <span class="ar-key" data-key="up">W</span>
                    <span class="ar-wasd-row">
                      <span class="ar-key" data-key="left">A</span>
                      <span class="ar-key" data-key="down">S</span>
                      <span class="ar-key" data-key="right">D</span>
                    </span>
                  </div>
                  <div class="ar-joy-acts">
                    <button type="button" class="ar-act-btn ar-act-btn--twirl" id="ar-twirl-btn" aria-label="Putar ceria Cakra" title="Putar Ceria (E)">
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>
                      <span>Putar</span>
                    </button>
                    <button type="button" class="ar-act-btn ar-act-btn--jump" id="ar-jump-btn" aria-label="Buat Cakra melompat" title="Lompat (Spasi)">
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><polyline points="6 11 12 5 18 11"/></svg>
                      <span>Lompat</span>
                    </button>
                  </div>
                </div>
              </div>

              <div class="ar-stage-bar ar-cam-top" id="ar-cam-top" hidden>
                <div class="ar-cam-top__left">
                  <button type="button" class="ar-glass-pill" id="ar-gyro-btn" aria-pressed="false" hidden>Kunci Lantai</button>
                  <button type="button" class="ar-glass-pill" id="ar-fs-reset-btn" aria-label="Taruh ulang posisi Cakra">Taruh Ulang</button>
                  <button type="button" class="ar-glass-pill" id="ar-flip-btn" aria-label="Balik kamera depan atau belakang">Balik</button>
                </div>
                <button type="button" class="ar-glass-circle" id="ar-cam-stop" aria-label="Tutup mode layar penuh">✕</button>
              </div>

              <button type="button" class="ar-shutter" id="ar-snap-btn" aria-label="Jepret foto bareng Cakra 3D" hidden>
                <span class="ar-shutter__core" aria-hidden="true"></span>
              </button>

              <div class="ar-fs-snap" id="ar-fs-snap" hidden>
                <img id="ar-fs-thumb" alt="Hasil jepretan bareng Cakra 3D">
                <div class="ar-fs-snap__acts">
                  <button type="button" class="ar-glass-pill ar-glass-pill--gold" id="ar-fs-dl-btn">Unduh</button>
                  <button type="button" class="ar-glass-pill" id="ar-fs-share-btn">Bagikan</button>
                  <button type="button" class="ar-glass-circle ar-glass-circle--sm" id="ar-fs-snap-close" aria-label="Tutup pratinjau jepretan">✕</button>
                </div>
              </div>
              <div class="ar-cam-flash" id="ar-cam-flash" aria-hidden="true"></div>
            </div>
            <p class="ar-tip" id="ar-tip" role="status" aria-live="polite">Gerakkan Cakra lewat joystick (atau tombol W A S D + Spasi di komputer) · Geser panggung untuk putar 360°.</p>

            <div class="ar-snap-bar" id="ar-snap-bar" hidden>
              <img id="ar-snap-thumb" alt="Hasil jepretan bareng Cakra 3D">
              <div class="ar-snap-bar__acts">
                <button type="button" class="btn btn--primary" id="ar-dl-btn">Unduh PNG</button>
                <button type="button" class="btn btn--accent" id="ar-share-btn">Bagikan</button>
              </div>
            </div>
          </div>

          <div class="ar-controls">
            <div class="ar-cta-stack">
              <button type="button" class="btn btn--primary ar-big-btn" id="ar-launch-btn">
                Lihat di Dunia Nyata (AR)
              </button>
              <button type="button" class="btn btn--secondary ar-big-btn" id="ar-cam-btn">
                Kamera Live + Joystick (Layar Penuh)
              </button>
              <p class="ar-cta-note">Di iPhone: <strong>Lihat di Dunia Nyata (AR)</strong> menempel presisi ke lantai (ARKit), sedangkan <strong>Kamera Live + Joystick</strong> untuk jalan &amp; lompat langsung di Safari (di Android Chrome, joystick otomatis tampil di kedua mode).</p>
            </div>

            <div class="ar-field">
              <span class="ar-lbl">Kontrol 3D Cepat</span>
              <div class="ar-toggles">
                <button type="button" class="ar-chip is-active" id="ar-joy-toggle" aria-pressed="true">Joystick</button>
                <button type="button" class="ar-chip" id="ar-fs-btn" aria-pressed="false">Layar Penuh</button>
                <button type="button" class="ar-chip" id="ar-anim-btn" aria-pressed="false">Animasi Ceria</button>
                <button type="button" class="ar-chip" id="ar-rot-btn" aria-pressed="false">Putar 360°</button>
                <button type="button" class="ar-chip" id="ar-reset-btn">Reset Posisi</button>
              </div>
            </div>

            <div class="ar-field">
              <span class="ar-lbl">Suasana Latar 3D</span>
              <div class="ar-seg" role="group" aria-label="Pilih warna suasana latar 3D">
                <button type="button" class="ar-seg__btn is-active" data-ar-theme="navy">Studio UM</button>
                <button type="button" class="ar-seg__btn" data-ar-theme="light">Terang</button>
                <button type="button" class="ar-seg__btn" data-ar-theme="gold">Emas Expo</button>
              </div>
            </div>

            <div class="ar-field">
              <span class="ar-lbl">Ajak Cakra Menyapa</span>
              <div class="ar-toggles">
                <button type="button" class="ar-chip" data-ar-say="sapa">Sapa Maba 2027</button>
                <button type="button" class="ar-chip" data-ar-say="semangat">Semangat Lolos</button>
                <button type="button" class="ar-chip" data-ar-say="fakta">Fakta Seru UM</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const stageEl = $("#ar-stage", dlg);
    const mvHost = $("#ar-mv-host", dlg);
    const bubbleEl = $("#ar-bubble", dlg);
    const tipEl = $("#ar-tip", dlg);
    const launchBtn = $("#ar-launch-btn", dlg);
    const camBtn = $("#ar-cam-btn", dlg);
    const camVideo = $("#ar-cam-video", dlg);
    const camTop = $("#ar-cam-top", dlg);
    const snapBtn = $("#ar-snap-btn", dlg);
    const gyroBtn = $("#ar-gyro-btn", dlg);
    const flipBtn = $("#ar-flip-btn", dlg);
    const fsResetBtn = $("#ar-fs-reset-btn", dlg);
    const camStopBtn = $("#ar-cam-stop", dlg);
    const fsSnap = $("#ar-fs-snap", dlg);
    const fsThumb = $("#ar-fs-thumb", dlg);
    const fsDlBtn = $("#ar-fs-dl-btn", dlg);
    const fsShareBtn = $("#ar-fs-share-btn", dlg);
    const fsSnapClose = $("#ar-fs-snap-close", dlg);
    const camFlash = $("#ar-cam-flash", dlg);
    const snapBar = $("#ar-snap-bar", dlg);
    const snapThumb = $("#ar-snap-thumb", dlg);
    const dlBtn = $("#ar-dl-btn", dlg);
    const shareBtn = $("#ar-share-btn", dlg);
    const joyToggleBtn = $("#ar-joy-toggle", dlg);
    const fsBtn = $("#ar-fs-btn", dlg);
    const animBtn = $("#ar-anim-btn", dlg);
    const rotBtn = $("#ar-rot-btn", dlg);
    const resetBtn = $("#ar-reset-btn", dlg);

    const joyHud = $("#ar-joy-hud", dlg);
    const joyPad = $("#ar-joy-pad", dlg);
    const joyKnob = $("#ar-joy-knob", dlg);
    const joyGlow = $("#ar-joy-glow", dlg);
    const jumpBtn = $("#ar-jump-btn", dlg);
    const twirlBtn = $("#ar-twirl-btn", dlg);
    const wasdHint = $("#ar-wasd-hint", dlg);

    let mvEl = null;

    /* ========================================================================
       Mesin Fisika & Animasi Chibi Cakra 3D (Joystick Analog + Keyboard WASD)
       ======================================================================== */
    const motion = {
      ready: false,
      baseTarget: { x: 0, y: 0.165, z: 0 },
      modelH: 0.33,
      arenaR: 0.145,
      maxSpeed: 0.30,
      /* Posisi dunia Cakra relatif terhadap titik awal (meter) */
      px: 0,
      pz: 0,
      vx: 0,
      vz: 0,
      /* Lompat & gravitasi */
      jumpY: 0,
      jumpVy: 0,
      /* Rotasi luwes (derajat) */
      yaw: 0,
      yawVel: 0,
      pitch: 0,
      roll: 0,
      /* Fase langkah & squash-stretch pegas */
      walkPhase: 0,
      squash: 0,
      squashVel: 0,
      /* Emote putar 360° & klip animasi tulang aktif */
      twirlLeft: 0,
      activeClip: "Idle",
      idlePauseTimer: 0,
      /* Mode WebXR Android (berjalan langsung di atas lantai dunia nyata) */
      inWebXR: false,
      xrX: 0,
      xrZ: 0,
      /* Giroskop + Pelacak Visual Optical-Flow 64x112 Sub-Piksel (Kunci Lantai 1:1 di iPhone & Android) */
      gyroListening: false,
      gyroHasData: false,
      gyroRawQ: [0, 0, 0, 1],
      gyroSmoothQ: [0, 0, 0, 1],
      gyroAnchorFwd: [0, 0, -1],
      gyroNeedsAnchor: true,
      gyroOffRight: 0,
      gyroOffUp: 0,
      gyroPhiRad: 1.43,
      gyroLastPhi: 82,
      visAccX: 0,
      visAccY: 0,
      visHasPrev: false,
      visLastMs: 0,
      visFrameTick: 0,
      visLastTick: -1,
      visRvfcId: 0,
      /* Status reset mulus */
      resetting: false,
      /* Input aktif */
      joyActive: false,
      joyPointerId: null,
      joyX: 0, /* -1 kiri .. +1 kanan */
      joyY: 0, /* -1 bawah .. +1 atas */
      keys: { up: false, down: false, left: false, right: false },
      /* Loop & cache string agar hemat CPU */
      rafId: 0,
      lastTime: 0,
      lastTargetStr: "",
      lastOrientStr: "",
      lastScaleStr: "",
    };

    function pauseAutoRotateForControl() {
      if (!mvEl || !state.autoRotate) return;
      mvEl.removeAttribute("auto-rotate");
      state.autoRotate = false;
      rotBtn.classList.remove("is-active");
      rotBtn.setAttribute("aria-pressed", "false");
    }

    function syncWasdVisuals() {
      if (!wasdHint) return;
      wasdHint.querySelectorAll("[data-key]").forEach((el) => {
        const k = el.dataset.key;
        el.classList.toggle("is-pressed", !!motion.keys[k]);
      });
    }

    function updateJoystickVisual(nx, ny, active) {
      const maxPx = joyPad ? Math.max(22, (joyPad.clientWidth * 0.31)) : 28;
      const dx = nx * maxPx;
      const dy = -ny * maxPx;
      joyKnob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${active ? 1.07 : 1})`;
      joyPad.classList.toggle("is-active", active);
      const mag = Math.min(1, Math.hypot(nx, ny));
      if (mag > 0.08) {
        const deg = (Math.atan2(nx, ny) * 180) / Math.PI;
        joyGlow.style.opacity = String(Math.min(1, mag * 1.15).toFixed(2));
        joyGlow.style.transform = `rotate(${deg.toFixed(1)}deg)`;
      } else {
        joyGlow.style.opacity = "0";
      }
    }

    function getCombinedInput() {
      let ix = motion.joyX;
      let iy = motion.joyY;
      const kx = (motion.keys.right ? 1 : 0) - (motion.keys.left ? 1 : 0);
      const ky = (motion.keys.up ? 1 : 0) - (motion.keys.down ? 1 : 0);
      if (kx !== 0 || ky !== 0) {
        ix += kx;
        iy += ky;
      }
      const len = Math.hypot(ix, iy);
      if (len > 1) {
        ix /= len;
        iy /= len;
      }
      return { ix, iy, mag: Math.min(1, len) };
    }

    function clearIdlePauseTimer() {
      if (motion.idlePauseTimer) {
        clearTimeout(motion.idlePauseTimer);
        motion.idlePauseTimer = 0;
      }
    }

    function syncSkeletonClip(desiredClip, desiredTimeScale, restartIfSame) {
      if (!mvEl || !motion.ready) return;
      const available = mvEl.availableAnimations || [];
      const target = available.includes(desiredClip) ? desiredClip : (available[0] || desiredClip);
      if (!target) return;

      if (target !== "Idle") {
        /* Saat jalan, lompat, atau putar -> jalankan animasi tulang penuh */
        clearIdlePauseTimer();
        if (motion.activeClip !== target) {
          motion.activeClip = target;
          mvEl.animationName = target;
          if (target === "Jump" || target === "Twirl") {
            try { mvEl.currentTime = 0; } catch (_) {}
          }
          try { mvEl.play(); } catch (_) {}
        } else if (restartIfSame) {
          try { mvEl.currentTime = 0; } catch (_) {}
          try { mvEl.play(); } catch (_) {}
        } else if (mvEl.paused) {
          try { mvEl.play(); } catch (_) {}
        }
      } else {
        /* Saat berhenti / tidak digerakkan -> kembali ke berdiri tegak lalu diam tenang (kecuali Animasi Ceria dinyalakan) */
        const wasMovingClip = motion.activeClip !== "Idle";
        if (wasMovingClip) {
          motion.activeClip = "Idle";
          mvEl.animationName = target;
          if (state.animPlaying) {
            clearIdlePauseTimer();
            try { mvEl.play(); } catch (_) {}
          } else {
            /* Biarkan crossfade 180 ms menyatukan kedua kaki ke lantai, lalu diam di frame awal */
            clearIdlePauseTimer();
            try { mvEl.play(); } catch (_) {}
            motion.idlePauseTimer = setTimeout(() => {
              motion.idlePauseTimer = 0;
              if (motion.activeClip === "Idle" && !state.animPlaying && mvEl) {
                try { mvEl.currentTime = 0; mvEl.pause(); } catch (_) {}
              }
            }, 210);
          }
        } else if (!state.animPlaying && !motion.idlePauseTimer && !mvEl.paused) {
          try { mvEl.currentTime = 0; mvEl.pause(); } catch (_) {}
        }
      }
      if (typeof mvEl.timeScale === "number" && typeof desiredTimeScale === "number") {
        mvEl.timeScale += (desiredTimeScale - mvEl.timeScale) * 0.25;
      }
    }

    function getWebXRSceneRefs() {
      if (!mvEl) return null;
      try {
        const syms = Object.getOwnPropertySymbols(mvEl);
        for (const s of syms) {
          const val = mvEl[s];
          if (!val || typeof val !== "object") continue;
          const sc = val.isScene ? val : (val.scene && val.scene.isScene ? val.scene : null);
          if (sc && typeof sc.getObjectByName === "function") {
            return {
              scene: sc,
              root: sc.getObjectByName("CakraRoot") || null,
              cam: sc.camera || val.camera || null,
            };
          }
        }
      } catch (_) {}
      return null;
    }

    function getWebXRCameraTheta(refs) {
      try {
        const cam = refs && refs.cam;
        if (cam && typeof cam.getWorldDirection === "function") {
          const dir = cam.getWorldDirection({ x: 0, y: 0, z: -1, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }, copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }, normalize() { const l = Math.hypot(this.x, this.y, this.z) || 1; this.x /= l; this.y /= l; this.z /= l; return this; }, applyQuaternion(q) { const x = this.x, y = this.y, z = this.z; const qx = q.x, qy = q.y, qz = q.z, qw = q.w; const ix = qw*x + qy*z - qz*y; const iy = qw*y + qz*x - qx*z; const iz = qw*z + qx*y - qy*x; const iw = -qx*x - qy*y - qz*z; this.x = ix*qw + iw*-qx + iy*-qz - iz*-qy; this.y = iy*qw + iw*-qy + iz*-qx - ix*-qz; this.z = iz*qw + iw*-qz + ix*-qy - iy*-qx; return this; } });
          if (dir && Number.isFinite(dir.x) && Number.isFinite(dir.z)) {
            /* Forward = (dir.x, dir.z), maka toCam = (-dir.x, -dir.z) -> azimuth = atan2(-dir.x, -dir.z) */
            const turntable = typeof mvEl.turntableRotation === "number" ? mvEl.turntableRotation : 0;
            return Math.atan2(-dir.x, -dir.z) - turntable;
          }
        }
      } catch (_) {}
      return 0;
    }

    /* ========================================================================
       Pelacak Visual Optical-Flow Ringan (64x112 Coarse-to-Fine Median SAD + Sub-Pixel)
       Mengukur pergeseran nyata piksel lantai langsung dari camVideo (< 0.3 ms/frame)
       ======================================================================== */
    const VIS_W = 64;
    const VIS_H = 112;
    const VIS_PATCHES = [
      [16, 26], [32, 26], [48, 26],
      [16, 46], [32, 46], [48, 46],
      [16, 66], [32, 66], [48, 66],
      [16, 86], [32, 86], [48, 86],
    ];
    let visCanvas = null;
    let visCtx = null;
    let visPrev = new Uint8Array(VIS_W * VIS_H);
    let visCurr = new Uint8Array(VIS_W * VIS_H);

    function resetVisualAnchor() {
      motion.visAccX = 0;
      motion.visAccY = 0;
      motion.visHasPrev = false;
      motion.visLastMs = 0;
      motion.visLastTick = -1;
    }

    function stopVideoFrameHook() {
      if (motion.visRvfcId && camVideo && typeof camVideo.cancelVideoFrameCallback === "function") {
        try { camVideo.cancelVideoFrameCallback(motion.visRvfcId); } catch (_) {}
      }
      motion.visRvfcId = 0;
    }

    function startVideoFrameHook() {
      stopVideoFrameHook();
      if (!camVideo || typeof camVideo.requestVideoFrameCallback !== "function") return;
      const onFrame = () => {
        if (!state.camOn) { motion.visRvfcId = 0; return; }
        motion.visFrameTick++;
        if (state.gyroOn && !motion.inWebXR) wakeMotion();
        motion.visRvfcId = camVideo.requestVideoFrameCallback(onFrame);
      };
      motion.visRvfcId = camVideo.requestVideoFrameCallback(onFrame);
    }

    function computePatchSad(prevBuf, currBuf, px, py, dx, dy) {
      let sad = 0;
      for (let ry = -3; ry <= 3; ry++) {
        const pRow = (py + ry) * VIS_W + px;
        const cRow = (py + dy + ry) * VIS_W + (px + dx);
        for (let rx = -3; rx <= 3; rx++) {
          const diff = prevBuf[pRow + rx] - currBuf[cRow + rx];
          sad += diff < 0 ? -diff : diff;
        }
      }
      return sad;
    }

    function stepVisualFlow(now) {
      if (!state.camOn || !camVideo || camVideo.readyState < 2 || !camVideo.videoWidth || !camVideo.videoHeight) {
        return false;
      }
      /* Di iOS Safari, camVideo.currentTime pada MediaStream sering diam di 0 — pakai requestVideoFrameCallback atau timer now */
      const hasRvfc = typeof camVideo.requestVideoFrameCallback === "function";
      if (hasRvfc && motion.visRvfcId) {
        if (motion.visFrameTick === motion.visLastTick) return false;
        motion.visLastTick = motion.visFrameTick;
      } else {
        const tNow = now || performance.now();
        if (tNow - motion.visLastMs < 28) return false;
        motion.visLastMs = tNow;
      }

      if (!visCanvas) {
        visCanvas = document.createElement("canvas");
        visCanvas.width = VIS_W;
        visCanvas.height = VIS_H;
        visCtx = visCanvas.getContext("2d", { willReadFrequently: true });
      }
      if (!visCtx) return false;

      /* Terapkan crop object-fit: cover yang SAMA PERSIS dengan tampilan video di layar */
      const vw = camVideo.videoWidth;
      const vh = camVideo.videoHeight;
      const swStage = stageEl.clientWidth || 390;
      const shStage = stageEl.clientHeight || 844;
      const videoAspect = vw / vh;
      const stageAspect = swStage / Math.max(1, shStage);
      let sx = 0, sy = 0, sw = vw, sh = vh;
      if (videoAspect > stageAspect) {
        sw = vh * stageAspect;
        sx = (vw - sw) * 0.5;
      } else {
        sh = vw / stageAspect;
        sy = (vh - sh) * 0.5;
      }

      try {
        visCtx.drawImage(camVideo, sx, sy, sw, sh, 0, 0, VIS_W, VIS_H);
        const rgba = visCtx.getImageData(0, 0, VIS_W, VIS_H).data;
        for (let i = 0, p = 0; i < VIS_W * VIS_H; i++, p += 4) {
          visCurr[i] = (rgba[p] * 77 + rgba[p + 1] * 150 + rgba[p + 2] * 29) >> 8;
        }
      } catch (_) {
        return false;
      }

      if (!motion.visHasPrev) {
        /* Pastikan frame awal bukan frame hitam startup kamera iOS */
        let sumLuma = 0;
        for (let i = 0; i < VIS_W * VIS_H; i += 32) sumLuma += visCurr[i];
        if (sumLuma < 800) return false;
        const tmp = visPrev; visPrev = visCurr; visCurr = tmp;
        motion.visHasPrev = true;
        return true;
      }

      /* Lewati frame duplikat identik (ketika refresh layar 120Hz > fps kamera 30fps) */
      let diffSample = 0;
      for (let i = 13; i < VIS_W * VIS_H; i += 64) {
        const d0 = visCurr[i] - visPrev[i];
        diffSample += d0 < 0 ? -d0 : d0;
      }
      if (diffSample < 12) return false;

      const SR = 9;
      const dxs = [];
      const dys = [];
      for (let k = 0; k < VIS_PATCHES.length; k++) {
        const px = VIS_PATCHES[k][0];
        const py = VIS_PATCHES[k][1];
        /* Cek kontras patch supaya tidak melacak area polos/gelap total */
        let mn = 255, mx = 0;
        for (let ry = -3; ry <= 3; ry += 2) {
          const row = (py + ry) * VIS_W + px;
          for (let rx = -3; rx <= 3; rx += 2) {
            const v = visPrev[row + rx];
            if (v < mn) mn = v;
            if (v > mx) mx = v;
          }
        }
        if (mx - mn < 16) continue;

        /* Tahap 1: Pencarian kasar (step 2) */
        let bestSad = 1e9, cbx = 0, cby = 0;
        for (let dy = -SR; dy <= SR; dy += 2) {
          if (py + dy - 3 < 0 || py + dy + 3 >= VIS_H) continue;
          for (let dx = -SR; dx <= SR; dx += 2) {
            if (px + dx - 3 < 0 || px + dx + 3 >= VIS_W) continue;
            const sad = computePatchSad(visPrev, visCurr, px, py, dx, dy);
            if (sad < bestSad) { bestSad = sad; cbx = dx; cby = dy; }
          }
        }
        /* Tahap 2: Pencarian halus (+-1 di sekitar titik terbaik) */
        let bx = cbx, by = cby;
        for (let dy = cby - 1; dy <= cby + 1; dy++) {
          if (dy < -SR || dy > SR || py + dy - 3 < 0 || py + dy + 3 >= VIS_H) continue;
          for (let dx = cbx - 1; dx <= cbx + 1; dx++) {
            if (dx < -SR || dx > SR || px + dx - 3 < 0 || px + dx + 3 >= VIS_W) continue;
            const sad = computePatchSad(visPrev, visCurr, px, py, dx, dy);
            if (sad < bestSad) { bestSad = sad; bx = dx; by = dy; }
          }
        }
        /* Tolak kecocokan yang sangat buruk (gerakan ekstrem / blur total) */
        if (bestSad > 49 * 36) continue;

        /* Interpolasi parabola sub-piksel untuk meniadakan drift pembulatan piksel */
        let subX = bx, subY = by;
        if (px + bx - 4 >= 0 && px + bx + 4 < VIS_W) {
          const sL = computePatchSad(visPrev, visCurr, px, py, bx - 1, by);
          const sR = computePatchSad(visPrev, visCurr, px, py, bx + 1, by);
          const denomX = 2 * (sL - 2 * bestSad + sR);
          if (denomX > 4) subX += Math.max(-0.5, Math.min(0.5, (sL - sR) / denomX));
        }
        if (py + by - 4 >= 0 && py + by + 4 < VIS_H) {
          const sU = computePatchSad(visPrev, visCurr, px, py, bx, by - 1);
          const sD = computePatchSad(visPrev, visCurr, px, py, bx, by + 1);
          const denomY = 2 * (sU - 2 * bestSad + sD);
          if (denomY > 4) subY += Math.max(-0.5, Math.min(0.5, (sU - sD) / denomY));
        }
        dxs.push(subX);
        dys.push(subY);
      }

      const tmp = visPrev; visPrev = visCurr; visCurr = tmp;

      if (dxs.length >= 2) {
        dxs.sort((a, b) => a - b);
        dys.sort((a, b) => a - b);
        const mid = dxs.length >> 1;
        let mdx = dxs.length % 2 ? dxs[mid] : (dxs[mid - 1] + dxs[mid]) * 0.5;
        const mdy = dys.length % 2 ? dys[mid] : (dys[mid - 1] + dys[mid]) * 0.5;
        if (state.camFacing === "user") mdx = -mdx;
        const maxX = VIS_W * 1.45;
        const maxY = VIS_H * 1.25;
        motion.visAccX = Math.max(-maxX, Math.min(maxX, motion.visAccX + mdx));
        motion.visAccY = Math.max(-maxY, Math.min(maxY, motion.visAccY + mdy));
      }
      return true;
    }

    function applyTransforms(hopY, strideSquash, cosT, sinT, phiRad, instantCamera) {
      if (!mvEl || !motion.ready) return;

      const py = motion.jumpY + hopY;
      if (motion.inWebXR) {
        /* Di sesi WebXR Android, geser node CakraRoot langsung di atas lantai dunia nyata */
        const refs = getWebXRSceneRefs();
        if (refs && refs.root && refs.root.position) {
          refs.root.position.set(motion.xrX, py, motion.xrZ);
        }
      } else {
        /* 1. Posisi 3D X / Y / Z lewat pergeseran cameraTarget (+ bidang kamera ortonormal untuk Giroskop 3-DoF) */
        const cT = cosT !== undefined ? cosT : 1;
        const sT = sinT !== undefined ? sinT : 0;
        const pR = phiRad !== undefined ? phiRad : motion.gyroPhiRad;
        const sinP = Math.sin(pR);
        const cosP = Math.cos(pR);
        /* mvRight = (cT, 0, -sT), mvUp = (-cosP*sT, sinP, -cosP*cT) */
        const gx = motion.gyroOffRight * cT + motion.gyroOffUp * (-cosP * sT);
        const gy = motion.gyroOffUp * sinP;
        const gz = motion.gyroOffRight * (-sT) + motion.gyroOffUp * (-cosP * cT);
        const tx = motion.baseTarget.x - (motion.px + gx);
        const ty = motion.baseTarget.y - (py + gy);
        const tz = motion.baseTarget.z - (motion.pz + gz);
        const targetStr = `${tx.toFixed(4)}m ${ty.toFixed(4)}m ${tz.toFixed(4)}m`;
        if (targetStr !== motion.lastTargetStr) {
          mvEl.cameraTarget = targetStr;
          motion.lastTargetStr = targetStr;
        }
        if (instantCamera && typeof mvEl.jumpCameraToGoal === "function") {
          mvEl.jumpCameraToGoal();
        }
      }

      /* 2. Orientasi 3D: model-viewer menggunakan urutan "roll pitch yaw"
            (Yaw diputar pertama terhadap Y, Pitch kedua terhadap lokal X, Roll terakhir terhadap lokal Z) */
      const orientStr = `${motion.roll.toFixed(2)}deg ${motion.pitch.toFixed(2)}deg ${motion.yaw.toFixed(2)}deg`;
      if (orientStr !== motion.lastOrientStr) {
        mvEl.orientation = orientStr;
        motion.lastOrientStr = orientStr;
      }

      /* 3. Squash & Stretch 3D volume-preserving */
      const totalStretch = Math.max(-0.2, Math.min(0.22, motion.squash + strideSquash));
      const sy = 1 + totalStretch;
      const sxz = 1 / Math.sqrt(Math.max(0.65, sy));
      const scaleStr = `${sxz.toFixed(3)} ${sy.toFixed(3)} ${sxz.toFixed(3)}`;
      if (scaleStr !== motion.lastScaleStr) {
        mvEl.scale = scaleStr;
        motion.lastScaleStr = scaleStr;
      }
    }

    function stepMotion(now) {
      if ((!dlg.open && !motion.inWebXR) || !mvEl || !motion.ready) {
        motion.rafId = 0;
        motion.lastTime = 0;
        return;
      }

      const dt = motion.lastTime ? Math.min(0.05, Math.max(0.001, (now - motion.lastTime) / 1000)) : 0.016;
      motion.lastTime = now;

      const { ix, iy, mag } = getCombinedInput();
      const hasInput = mag > 0.04;

      if (hasInput) {
        motion.resetting = false;
        pauseAutoRotateForControl();
        if (!motion.inWebXR && mvEl.interpolationDecay !== 30) mvEl.interpolationDecay = 30;
      }

      /* Arah gerak mengikuti sudut pandang kamera relatif terhadap turntable model (camera-relative XZ) */
      let theta = 0;
      let orbit = null;
      if (motion.inWebXR) {
        theta = getWebXRCameraTheta(getWebXRSceneRefs());
      } else {
        orbit = mvEl.getCameraOrbit();
        const turntable = typeof mvEl.turntableRotation === "number" ? mvEl.turntableRotation : 0;
        theta = (orbit ? orbit.theta : 0) - turntable;
      }
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      let curPhiRad = orbit && typeof orbit.phi === "number" ? orbit.phi : (82 * DEG2RAD);

      /* Kunci Lantai Hibrid: Pelacak Visual Optical-Flow 1:1 per piksel + Giroskop kemiringan phi */
      const lockActive = state.gyroOn && state.camOn && !motion.inWebXR;
      if (lockActive) {
        stepVisualFlow(now);

        /* 1. Selaraskan sudut vertikal 3D (phi) mengikuti kemiringan fisik HP jika giroskop aktif */
        if (motion.gyroHasData) {
          const gf = 1 - Math.exp(-22 * dt);
          motion.gyroSmoothQ = qSlerp(motion.gyroSmoothQ, motion.gyroRawQ, gf);
          const desiredPhi = Math.max(24, Math.min(106, computePhiFromQuat(motion.gyroSmoothQ)));
          curPhiRad = desiredPhi * DEG2RAD;
          motion.gyroPhiRad = curPhiRad;
          if (orbit) {
            const curThetaDeg = (orbit.theta * 180) / Math.PI;
            const curRadius = orbit.radius || 0.72;
            mvEl.cameraOrbit = `${curThetaDeg.toFixed(2)}deg ${desiredPhi.toFixed(2)}deg ${curRadius.toFixed(4)}m`;
            motion.gyroLastPhi = desiredPhi;
          }
        } else {
          motion.gyroPhiRad = curPhiRad;
        }

        /* 2. Pemetaan 1:1 persis dari pergeseran piksel video -> meter bidang kamera <model-viewer> */
        const vFovDeg = typeof mvEl.getFieldOfView === "function" ? mvEl.getFieldOfView() : 58;
        const vFovRad = (Number.isFinite(vFovDeg) && vFovDeg > 5 ? vFovDeg : 58) * DEG2RAD;
        const R = (orbit && orbit.radius) ? orbit.radius : 0.72;
        const depthWalk = -(motion.px * sinT + motion.pz * cosT);
        const effR = Math.max(0.32, R + Math.max(0, depthWalk));
        const halfH = effR * Math.tan(vFovRad * 0.5);
        const aspect = (stageEl.clientWidth || 390) / Math.max(1, stageEl.clientHeight || 844);
        const halfW = halfH * aspect;

        const normX = motion.visAccX / (VIS_W * 0.5);
        const normY = -motion.visAccY / (VIS_H * 0.5);
        motion.gyroOffRight = normX * halfW;
        motion.gyroOffUp = normY * halfH;
        const outOfView = Math.abs(normX) > 2.3 || Math.abs(normY) > 2.0;
        mvEl.style.opacity = outOfView ? "0" : "1";
      } else {
        if (mvEl.style.opacity === "0") mvEl.style.opacity = "1";
        motion.gyroPhiRad = curPhiRad;
        if (Math.abs(motion.gyroOffRight) > 0.0005 || Math.abs(motion.gyroOffUp) > 0.0005) {
          const df = 1 - Math.exp(-10 * dt);
          motion.gyroOffRight *= (1 - df);
          motion.gyroOffUp *= (1 - df);
          if (Math.abs(motion.gyroOffRight) < 0.0005) motion.gyroOffRight = 0;
          if (Math.abs(motion.gyroOffUp) < 0.0005) motion.gyroOffUp = 0;
        }
      }

      /* Kecepatan & batas jalan jauh: di Layar Penuh / Kamera AR Cakra bisa jalan sampai 2,2 meter menjauh! */
      const activeMaxSpeed = motion.inWebXR ? 0.68 : (state.camFs ? 0.54 : motion.maxSpeed);
      const activeArenaR = motion.inWebXR ? 2.40 : motion.arenaR;

      /* Kanan layar = (cosT, -sinT), Depan masuk layar = (-sinT, -cosT) */
      const targetVx = hasInput ? (ix * cosT - iy * sinT) * activeMaxSpeed : 0;
      const targetVz = hasInput ? (-ix * sinT - iy * cosT) * activeMaxSpeed : 0;

      const prevSpeed = Math.hypot(motion.vx, motion.vz);

      if (motion.resetting) {
        const rf = 1 - Math.exp(-8.5 * dt);
        motion.px += (0 - motion.px) * rf;
        motion.pz += (0 - motion.pz) * rf;
        motion.xrX += (0 - motion.xrX) * rf;
        motion.xrZ += (0 - motion.xrZ) * rf;
        motion.vx = 0;
        motion.vz = 0;
        const yawDiff = wrapDeg(0 - motion.yaw);
        motion.yaw += yawDiff * rf;
        if (Math.hypot(motion.px, motion.pz) < 0.0015 && Math.hypot(motion.xrX, motion.xrZ) < 0.002 && Math.abs(yawDiff) < 0.4) {
          motion.px = 0;
          motion.pz = 0;
          motion.xrX = 0;
          motion.xrZ = 0;
          motion.yaw = 0;
          motion.resetting = false;
        }
      } else {
        const rate = hasInput ? 12.5 : 9.5;
        const blend = 1 - Math.exp(-rate * dt);
        motion.vx += (targetVx - motion.vx) * blend;
        motion.vz += (targetVz - motion.vz) * blend;

        if (motion.inWebXR) {
          motion.xrX += motion.vx * dt;
          motion.xrZ += motion.vz * dt;
          const dist = Math.hypot(motion.xrX, motion.xrZ);
          if (dist > activeArenaR) {
            const r = activeArenaR / dist;
            motion.xrX *= r;
            motion.xrZ *= r;
          }
        } else {
          motion.px += motion.vx * dt;
          motion.pz += motion.vz * dt;

          /* Batas frustum perspektif kamera: makin jauh Cakra berjalan, makin lebar area kiri-kanan! */
          let side = motion.px * cosT - motion.pz * sinT;
          let depth = -(motion.px * sinT + motion.pz * cosT); /* positif = menjauh ke dalam, negatif = mendekat */
          const minDepth = state.camFs ? -0.24 : -0.14;
          const maxDepth = state.camFs ? 2.20 : 0.28;
          const maxSide = state.camFs
            ? (0.38 + Math.max(0, depth) * 0.58)
            : (motion.arenaR + Math.max(0, depth) * 0.35);

          let clamped = false;
          if (depth < minDepth) { depth = minDepth; clamped = true; }
          else if (depth > maxDepth) { depth = maxDepth; clamped = true; }
          if (side < -maxSide) { side = -maxSide; clamped = true; }
          else if (side > maxSide) { side = maxSide; clamped = true; }

          if (clamped) {
            motion.px = side * cosT - depth * sinT;
            motion.pz = -side * sinT - depth * cosT;
          }
        }
      }

      const speed = Math.hypot(motion.vx, motion.vz);
      const speedNorm = Math.min(1, speed / activeMaxSpeed);

      /* Putar hadap Cakra dengan mulus ke arah jalan + efek putar ceria (twirl) */
      let turnBank = 0;
      if (motion.twirlLeft > 0) {
        const stepSpin = Math.min(motion.twirlLeft, 680 * dt);
        motion.yaw = wrapDeg(motion.yaw + stepSpin);
        motion.twirlLeft -= stepSpin;
      } else if (speed > 0.025 && !motion.resetting) {
        const desiredYaw = (Math.atan2(motion.vx, motion.vz) * 180) / Math.PI;
        const deltaYaw = wrapDeg(desiredYaw - motion.yaw);
        const turnStep = deltaYaw * (1 - Math.exp(-12.5 * dt));
        motion.yaw = wrapDeg(motion.yaw + turnStep);
        turnBank = Math.max(-9, Math.min(9, -(deltaYaw / 45) * 6.5 * speedNorm));
      }

      /* Fisika lompat parabola + pantulan pendaratan (squash & stretch) */
      const gravity = -motion.modelH * 7.6;
      if (motion.jumpY > 0 || motion.jumpVy !== 0) {
        motion.jumpY += motion.jumpVy * dt;
        motion.jumpVy += gravity * dt;
        if (motion.jumpY <= 0) {
          motion.jumpY = 0;
          const impact = Math.min(1, Math.abs(motion.jumpVy) / (motion.modelH * 2.2));
          motion.jumpVy = 0;
          motion.squash = -0.15 * impact;
          motion.squashVel = -0.8 * impact;
          if (impact > 0.3 && window.UMSfx) {
            if (window.UMSfx.glassTap) window.UMSfx.glassTap();
            else if (window.UMSfx.tap) window.UMSfx.tap();
          }
        }
      }

      /* Pegas squash & stretch (damped harmonic oscillator) */
      const kSpring = 155;
      const cDamp = 15;
      const squashAcc = -kSpring * motion.squash - cDamp * motion.squashVel;
      motion.squashVel += squashAcc * dt;
      motion.squash += motion.squashVel * dt;

      /* Siklus tulang asli (Idle / Walk / Jump / Twirl) + sedikit momentum tubuh */
      const inAir = motion.jumpY > 0.012;
      const isTwirling = motion.twirlLeft > 12;
      const isWalking = !inAir && !isTwirling && (speedNorm > 0.08 || hasInput);

      if (isTwirling) {
        syncSkeletonClip("Twirl", 1.18, false);
      } else if (inAir) {
        syncSkeletonClip("Jump", 1.05, false);
      } else if (isWalking) {
        syncSkeletonClip("Walk", 0.78 + speedNorm * 0.92, false);
      } else {
        syncSkeletonClip("Idle", 1.0, false);
      }

      /* Skeleton Walk sudah membawa langkah kaki & ayunan pinggul asli, jadi cukup condong momentum halus */
      const braking = Math.max(0, prevSpeed - speed) / Math.max(0.016, dt);
      let targetPitch = speedNorm * 4.5 - Math.min(3.5, braking * 0.85);
      if (inAir) {
        targetPitch = motion.jumpVy > 0 ? -7.5 : 5.5;
      }
      const targetRoll = turnBank * 0.75;

      const attBlend = 1 - Math.exp(-13 * dt);
      motion.pitch += (targetPitch - motion.pitch) * attBlend;
      motion.roll += (targetRoll - motion.roll) * attBlend;

      applyTransforms(0, 0, cosT, sinT, curPhiRad, lockActive);

      /* Lanjutkan rAF hanya selama masih ada gerak / pegas / input / kunci lantai aktif */
      const stillMoving =
        hasInput ||
        lockActive ||
        motion.resetting ||
        motion.twirlLeft > 0.1 ||
        speed > 0.0025 ||
        motion.jumpY > 0.0008 ||
        Math.abs(motion.jumpVy) > 0.004 ||
        Math.abs(motion.pitch) > 0.08 ||
        Math.abs(motion.roll) > 0.08 ||
        Math.abs(motion.squash) > 0.002 ||
        Math.abs(motion.squashVel) > 0.01 ||
        Math.abs(motion.gyroOffRight) > 0.0005 ||
        Math.abs(motion.gyroOffUp) > 0.0005;

      if (stillMoving) {
        motion.rafId = requestAnimationFrame(stepMotion);
      } else {
        motion.vx = 0;
        motion.vz = 0;
        motion.pitch = 0;
        motion.roll = 0;
        motion.squash = 0;
        motion.squashVel = 0;
        applyTransforms(0, 0, cosT, sinT, curPhiRad, false);
        syncSkeletonClip("Idle", 1.0, false);
        if (typeof mvEl.timeScale === "number") mvEl.timeScale = 1;
        if (!state.animPlaying && !motion.idlePauseTimer) {
          try { mvEl.currentTime = 0; mvEl.pause(); } catch (_) {}
        }
        motion.rafId = 0;
        motion.lastTime = 0;
      }
    }

    function wakeMotion() {
      if ((!dlg.open && !motion.inWebXR) || !mvEl || !motion.ready) return;
      if (!motion.rafId) {
        motion.lastTime = 0;
        motion.rafId = requestAnimationFrame(stepMotion);
      }
    }

    function stopMotionLoop() {
      clearIdlePauseTimer();
      if (motion.rafId) {
        cancelAnimationFrame(motion.rafId);
        motion.rafId = 0;
      }
      motion.lastTime = 0;
      motion.joyActive = false;
      motion.joyPointerId = null;
      motion.joyX = 0;
      motion.joyY = 0;
      motion.keys.up = motion.keys.down = motion.keys.left = motion.keys.right = false;
      updateJoystickVisual(0, 0, false);
      syncWasdVisuals();
    }

    function triggerJump() {
      if (!mvEl || !motion.ready) return;
      motion.resetting = false;
      pauseAutoRotateForControl();
      if (mvEl.interpolationDecay !== 30) mvEl.interpolationDecay = 30;
      if (motion.jumpY <= 0.012) {
        motion.jumpVy = motion.modelH * 2.25;
        motion.squash = 0.14;
        motion.squashVel = 0.9;
        syncSkeletonClip("Jump", 1.08, true);
        if (window.UMSfx) window.UMSfx.pop();
      } else if (motion.twirlLeft <= 0) {
        /* Tap lompat lagi di udara -> putaran udara ceria! */
        motion.twirlLeft = 360;
        motion.jumpVy = Math.max(motion.jumpVy, motion.modelH * 1.1);
        syncSkeletonClip("Twirl", 1.2, true);
        if (window.UMSfx) window.UMSfx.star();
      }
      jumpBtn.classList.remove("is-tap");
      void jumpBtn.offsetWidth;
      jumpBtn.classList.add("is-tap");
      wakeMotion();
    }

    function triggerTwirl() {
      if (!mvEl || !motion.ready) return;
      motion.resetting = false;
      pauseAutoRotateForControl();
      if (mvEl.interpolationDecay !== 30) mvEl.interpolationDecay = 30;
      motion.twirlLeft = Math.min(720, motion.twirlLeft + 360);
      if (motion.jumpY <= 0.012) {
        motion.jumpVy = motion.modelH * 1.45;
        motion.squash = 0.11;
        motion.squashVel = 0.7;
      }
      syncSkeletonClip("Twirl", 1.18, true);
      twirlBtn.classList.remove("is-tap");
      void twirlBtn.offsetWidth;
      twirlBtn.classList.add("is-tap");
      if (window.UMSfx) window.UMSfx.star();
      wakeMotion();
    }

    /* Handler Pointer Joystick Analog (Touch HP & Mouse Desktop) */
    function handleJoyPoint(clientX, clientY) {
      const rect = joyPad.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = Math.max(24, rect.width * 0.36);
      let dx = (clientX - cx) / maxR;
      let dy = (cy - clientY) / maxR; /* atas = positif */
      const mag = Math.hypot(dx, dy);
      if (mag > 1) {
        dx /= mag;
        dy /= mag;
      }
      /* Deadzone halus agar tidak goyang saat disentuh ringan */
      if (mag < 0.08) {
        motion.joyX = 0;
        motion.joyY = 0;
      } else {
        motion.joyX = dx;
        motion.joyY = dy;
      }
      updateJoystickVisual(dx, dy, true);
      wakeMotion();
    }

    joyPad.addEventListener("pointerdown", (e) => {
      if (motion.joyActive && motion.joyPointerId !== e.pointerId) return;
      e.preventDefault();
      e.stopPropagation();
      motion.joyActive = true;
      motion.joyPointerId = e.pointerId;
      try { joyPad.setPointerCapture(e.pointerId); } catch (_) {}
      handleJoyPoint(e.clientX, e.clientY);
    });

    joyPad.addEventListener("pointermove", (e) => {
      if (!motion.joyActive || e.pointerId !== motion.joyPointerId) return;
      e.preventDefault();
      e.stopPropagation();
      handleJoyPoint(e.clientX, e.clientY);
    });

    function releaseJoy(e) {
      if (!motion.joyActive) return;
      if (e && e.pointerId !== undefined && e.pointerId !== motion.joyPointerId) return;
      motion.joyActive = false;
      motion.joyPointerId = null;
      motion.joyX = 0;
      motion.joyY = 0;
      updateJoystickVisual(0, 0, false);
      wakeMotion();
    }
    joyPad.addEventListener("pointerup", releaseJoy);
    joyPad.addEventListener("pointercancel", releaseJoy);
    joyPad.addEventListener("lostpointercapture", releaseJoy);
    /* Cegah drag mouse/sentuhan dari joystick meneruskan event orbit atau WebXR select ke model-viewer */
    joyHud.addEventListener("pointerdown", (e) => e.stopPropagation());
    joyHud.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true });
    joyHud.addEventListener("beforexrselect", (e) => e.preventDefault());

    jumpBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      triggerJump();
    });
    twirlBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      triggerTwirl();
    });

    /* Handler Keyboard Desktop (W A S D, Tombol Panah, Spasi, E) */
    function mapKeyDirection(e) {
      switch (e.code) {
        case "KeyW": case "ArrowUp": return "up";
        case "KeyS": case "ArrowDown": return "down";
        case "KeyA": case "ArrowLeft": return "left";
        case "KeyD": case "ArrowRight": return "right";
        default: return null;
      }
    }

    function isTypingTarget(el) {
      if (!el) return false;
      const tag = el.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
    }

    window.addEventListener("keydown", (e) => {
      if (!dlg.open || !motion.ready) return;
      if (e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(document.activeElement)) return;

      const dir = mapKeyDirection(e);
      if (dir) {
        e.preventDefault();
        if (!motion.keys[dir]) {
          motion.keys[dir] = true;
          syncWasdVisuals();
          /* Gerakkan indikator knob joystick pelan saat pakai keyboard agar responsif */
          if (!motion.joyActive) {
            const { ix, iy } = getCombinedInput();
            updateJoystickVisual(ix * 0.85, iy * 0.85, ix !== 0 || iy !== 0);
          }
          wakeMotion();
        }
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) triggerJump();
        return;
      }
      if (e.code === "KeyE" && !e.repeat) {
        e.preventDefault();
        triggerTwirl();
      }
    });

    window.addEventListener("keyup", (e) => {
      if (!dlg.open) return;
      if (e.code === "Space" && !isTypingTarget(document.activeElement)) {
        e.preventDefault();
        return;
      }
      const dir = mapKeyDirection(e);
      if (dir && motion.keys[dir]) {
        motion.keys[dir] = false;
        syncWasdVisuals();
        if (!motion.joyActive) {
          const { ix, iy } = getCombinedInput();
          updateJoystickVisual(ix * 0.85, iy * 0.85, ix !== 0 || iy !== 0);
        }
        wakeMotion();
      }
    });

    window.addEventListener("blur", () => {
      if (dlg.open) stopMotionLoop();
    });

    function onDeviceOrientation(e) {
      if (e.alpha == null || e.beta == null || e.gamma == null) return;
      /* Gunakan pure 60 Hz MEMS gyro (alpha/beta/gamma -> 3D Quaternion), bebas gangguan kompas/besi */
      const q = deviceQuat(e.alpha, e.beta, e.gamma);
      motion.gyroRawQ = q;
      if (!motion.gyroHasData || motion.gyroNeedsAnchor) {
        motion.gyroSmoothQ = q;
        motion.gyroAnchorFwd = qRot(q, [0, 0, -1]);
        motion.gyroHasData = true;
        motion.gyroNeedsAnchor = false;
      }
      if (state.gyroOn && state.camOn && !motion.inWebXR) wakeMotion();
    }

    function syncGyroBtnUI() {
      gyroBtn.classList.toggle("is-active", state.gyroOn);
      gyroBtn.setAttribute("aria-pressed", String(state.gyroOn));
      gyroBtn.textContent = state.gyroOn ? "Lantai Terkunci" : "Kunci Lantai";
    }

    async function requestGyroPermission() {
      if (typeof window.DeviceOrientationEvent === "undefined") return false;
      if (typeof window.DeviceOrientationEvent.requestPermission === "function") {
        try {
          const res = await window.DeviceOrientationEvent.requestPermission();
          return res === "granted";
        } catch (_) {
          return false;
        }
      }
      return true;
    }

    function enableGyroLock(withGyroSensor = true) {
      if (withGyroSensor && !motion.gyroListening && typeof window.DeviceOrientationEvent !== "undefined") {
        window.addEventListener("deviceorientation", onDeviceOrientation, true);
        motion.gyroListening = true;
      }
      state.gyroOn = true;
      motion.gyroNeedsAnchor = true;
      motion.gyroOffRight = 0;
      motion.gyroOffUp = 0;
      resetVisualAnchor();
      if (mvEl) mvEl.interpolationDecay = 20;
      syncGyroBtnUI();
      wakeMotion();
    }

    function disableGyroLock() {
      state.gyroOn = false;
      if (motion.gyroListening) {
        window.removeEventListener("deviceorientation", onDeviceOrientation, true);
        motion.gyroListening = false;
      }
      motion.gyroHasData = false;
      motion.gyroNeedsAnchor = true;
      resetVisualAnchor();
      syncGyroBtnUI();
      wakeMotion();
    }

    function setBubble(text) {
      bubbleEl.textContent = text;
      bubbleEl.classList.remove("is-pop");
      void bubbleEl.offsetWidth;
      bubbleEl.classList.add("is-pop");
    }

    async function ensureModelViewerMounted() {
      if (state.mvMounted && mvEl) return mvEl;
      tipEl.textContent = "Memuat figurin 3D Cakra UM…";
      try {
        await loadModelViewer();
      } catch (e) {
        tipEl.textContent = "Mesin 3D gagal dimuat. Pastikan koneksi internet aktif lalu coba buka ulang ya.";
        return null;
      }
      if (mvEl) return mvEl;

      mvHost.innerHTML = "";
      mvEl = document.createElement("model-viewer");
      mvEl.id = "cakra-mv";
      mvEl.setAttribute("src", MODEL_URL);
      mvEl.setAttribute("poster", POSTER_URL);
      mvEl.setAttribute("alt", "Maskot Cakra 3D Universitas Negeri Malang");
      mvEl.setAttribute("ar", "");
      mvEl.setAttribute("ar-modes", "webxr scene-viewer quick-look");
      mvEl.setAttribute("ar-scale", "auto");
      mvEl.setAttribute("ar-placement", "floor");
      mvEl.setAttribute("camera-controls", "");
      mvEl.setAttribute("touch-action", "pan-y");
      mvEl.setAttribute("rotation-per-second", "22deg");
      mvEl.setAttribute("animation-name", "Idle");
      mvEl.setAttribute("animation-crossfade-duration", "180");
      mvEl.setAttribute("shadow-intensity", "0.85");
      mvEl.setAttribute("shadow-softness", "0.75");
      mvEl.setAttribute("exposure", "1.06");
      mvEl.setAttribute("environment-image", "neutral");
      mvEl.setAttribute("camera-orbit", "8deg 82deg 132%");
      mvEl.setAttribute("min-camera-orbit", "auto 22deg 55%");
      mvEl.setAttribute("max-camera-orbit", "auto 115deg 220%");
      mvEl.setAttribute("max-field-of-view", "65deg");
      /* Sembunyikan tombol AR bawaan model-viewer karena kita pakai CTA terpadu sendiri */
      const hiddenSlot = document.createElement("span");
      hiddenSlot.setAttribute("slot", "ar-button");
      hiddenSlot.hidden = true;
      mvEl.appendChild(hiddenSlot);

      /* Pindahkan HUD joystick KE DALAM <model-viewer> agar tampil di WebXR DOM Overlay Android Chrome */
      const xrPill = document.createElement("div");
      xrPill.className = "ar-xr-pill";
      xrPill.setAttribute("aria-live", "polite");
      xrPill.textContent = "Geser joystick untuk ajak Cakra jalan & lompat";
      xrPill.addEventListener("beforexrselect", (e) => e.preventDefault());
      mvEl.appendChild(xrPill);
      mvEl.appendChild(joyHud);

      const onMvReady = () => {
        if (motion.ready) return;
        const tgt = typeof mvEl.getCameraTarget === "function" ? mvEl.getCameraTarget() : null;
        const dim = typeof mvEl.getDimensions === "function" ? mvEl.getDimensions() : null;
        if (tgt) motion.baseTarget = { x: tgt.x, y: tgt.y, z: tgt.z };
        if (dim && dim.y > 0.05) {
          motion.modelH = dim.y;
          motion.arenaR = Math.max(0.13, dim.y * 0.44);
          motion.maxSpeed = Math.max(0.24, dim.y * 0.92);
        }
        motion.ready = true;
        motion.lastTargetStr = "";
        motion.lastOrientStr = "";
        motion.lastScaleStr = "";
        if (!state.animPlaying) {
          try { mvEl.currentTime = 0; mvEl.pause(); } catch (_) {}
        }
        stageEl.classList.add("is-ready");
        tipEl.textContent = "Cakra 3D siap! Gerakkan pakai joystick (atau W A S D + Spasi), geser untuk putar 360°.";
        if (window.UMSfx) window.UMSfx.pop();
      };
      mvEl.addEventListener("load", onMvReady);
      if (mvEl.loaded) onMvReady();
      mvEl.addEventListener("ar-status", (ev) => {
        const st = ev.detail && ev.detail.status;
        if (st === "failed") {
          motion.inWebXR = false;
          showDesktopArHint();
          return;
        }
        const entering = st === "session-started" || st === "object-placed";
        if (entering && !motion.inWebXR) {
          motion.inWebXR = true;
          motion.xrX = 0;
          motion.xrZ = 0;
          motion.vx = 0;
          motion.vz = 0;
          motion.jumpY = 0;
          motion.jumpVy = 0;
          if (!state.joyVisible) {
            state.joyVisible = true;
            stageEl.classList.remove("is-joy-hidden");
            joyToggleBtn.classList.add("is-active");
            joyToggleBtn.setAttribute("aria-pressed", "true");
          }
        } else if (!entering && motion.inWebXR) {
          motion.inWebXR = false;
          motion.xrX = 0;
          motion.xrZ = 0;
          const refs = getWebXRSceneRefs();
          if (refs && refs.root && refs.root.position) refs.root.position.set(0, 0, 0);
          resetCakraPose(false);
        }
      });

      mvHost.appendChild(mvEl);
      state.mvMounted = true;
      return mvEl;
    }

    function showDesktopArHint() {
      const msg = "AR Sistem hanya berjalan di HP (iPhone & Android). Di komputer kamu bisa langsung coba Kamera AR + Joystick atau Layar Penuh!";
      tipEl.textContent = msg;
      if (window.notifyCakra) window.notifyCakra("AR Sistem aktif di HP, di komputer coba Kamera AR atau Layar Penuh!");
    }

    function resetCakraPose(playSfx = true) {
      if (!mvEl) return;
      pauseAutoRotateForControl();
      if (typeof mvEl.resetTurntableRotation === "function") mvEl.resetTurntableRotation(0);
      mvEl.interpolationDecay = state.gyroOn ? 30 : 65;
      if (state.camOn && state.gyroOn) {
        /* Taruh ulang Cakra tepat di tengah arah kamera HP sekarang & reset pelacak visual */
        resetVisualAnchor();
        motion.gyroOffRight = 0;
        motion.gyroOffUp = 0;
        if (motion.gyroHasData) {
          motion.gyroAnchorFwd = qRot(motion.gyroSmoothQ, [0, 0, -1]);
          const phiNow = Math.max(24, Math.min(106, computePhiFromQuat(motion.gyroSmoothQ)));
          mvEl.cameraOrbit = `0deg ${phiNow.toFixed(1)}deg 82%`;
          motion.gyroLastPhi = phiNow;
        } else {
          mvEl.cameraOrbit = "0deg 72deg 82%";
        }
        mvEl.style.opacity = "1";
      } else {
        mvEl.cameraOrbit = state.camOn ? "0deg 72deg 82%" : "8deg 82deg 132%";
        mvEl.fieldOfView = state.camOn ? "58deg" : "auto";
      }
      motion.vx = 0;
      motion.vz = 0;
      motion.jumpY = 0;
      motion.jumpVy = 0;
      motion.twirlLeft = 0;
      motion.resetting = true;
      wakeMotion();
      if (playSfx && window.UMSfx) window.UMSfx.pop();
    }

    function setFullScreenUI(on, withCam) {
      state.camFs = !!on;
      dlg.classList.toggle("is-cam-fs", state.camFs);
      stageEl.classList.toggle("is-cam-fs", state.camFs);
      camTop.hidden = !state.camFs;
      gyroBtn.hidden = !withCam;
      flipBtn.hidden = !withCam;
      snapBtn.hidden = !withCam;
      fsResetBtn.textContent = withCam ? "Taruh Ulang" : "Reset";
      if (!state.camFs) fsSnap.hidden = true;
      fsBtn.classList.toggle("is-active", state.camFs && !withCam);
      fsBtn.setAttribute("aria-pressed", String(state.camFs && !withCam));
      if (state.camFs && !state.joyVisible) {
        state.joyVisible = true;
        stageEl.classList.remove("is-joy-hidden");
        joyToggleBtn.classList.add("is-active");
        joyToggleBtn.setAttribute("aria-pressed", "true");
      }
    }

    function applyCamLighting(camMode) {
      if (!mvEl) return;
      if (camMode) {
        /* Bayangan kontak tegas + FOV 58deg setara lensa 1x HP agar kunci lantai 1:1 dengan video kamera */
        mvEl.setAttribute("shadow-intensity", "1.75");
        mvEl.setAttribute("shadow-softness", "0.52");
        mvEl.setAttribute("exposure", "1.02");
        mvEl.fieldOfView = "58deg";
        mvEl.cameraOrbit = "0deg 72deg 82%";
        if (typeof mvEl.jumpCameraToGoal === "function") mvEl.jumpCameraToGoal();
      } else {
        mvEl.style.opacity = "1";
        mvEl.setAttribute("shadow-intensity", "0.85");
        mvEl.setAttribute("shadow-softness", "0.75");
        mvEl.setAttribute("exposure", "1.06");
        mvEl.fieldOfView = "auto";
        mvEl.cameraOrbit = "8deg 82deg 132%";
      }
    }

    function stopCamera() {
      stopVideoFrameHook();
      if (state.camStream) {
        state.camStream.getTracks().forEach((t) => t.stop());
        state.camStream = null;
      }
      disableGyroLock();
      applyCamLighting(false);
      camVideo.srcObject = null;
      camVideo.hidden = true;
      stageEl.classList.remove("is-cam");
      state.camOn = false;
      setFullScreenUI(false, false);
      camBtn.textContent = "Kamera Live + Joystick (Layar Penuh)";
    }

    async function startCamera(facing, gyroPermPromise) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        tipEl.textContent = "Kamera browser tidak tersedia di perangkat ini. Kamu bisa tetap pakai tombol Layar Penuh untuk main 3D full-screen.";
        return;
      }
      stopVideoFrameHook();
      if (state.camStream) {
        state.camStream.getTracks().forEach((t) => t.stop());
        state.camStream = null;
      }
      state.camFacing = facing || state.camFacing;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: state.camFacing }, width: { ideal: 1080 }, height: { ideal: 1920 } },
          audio: false,
        });
        state.camStream = stream;
        camVideo.srcObject = stream;
        camVideo.hidden = false;
        camVideo.classList.toggle("is-mirror", state.camFacing === "user");
        try { await camVideo.play(); } catch (_) {}
        stageEl.classList.add("is-cam");
        state.camOn = true;
        setFullScreenUI(true, true);
        applyCamLighting(true);
        startVideoFrameHook();
        camBtn.textContent = "Matikan Kamera Live";
        tipEl.textContent = "Arahkan kamera ke lantai/meja, ketuk Taruh Ulang untuk kunci titik, lalu gerakkan Cakra pakai joystick!";
        pauseAutoRotateForControl();
        /* Kunci Lantai visual optical-flow selalu aktif otomatis begitu kamera menyala (+ giroskop jika diizinkan) */
        const gyroOk = gyroPermPromise ? await gyroPermPromise : state.gyroOn;
        if (state.camOn) enableGyroLock(!!gyroOk);
      } catch (err) {
        /* Fallback jika kamera belakang tidak tersedia (misalnya webcam laptop) */
        if (state.camFacing === "environment") {
          startCamera("user", gyroPermPromise);
          return;
        }
        stopCamera();
        tipEl.textContent = "Izin kamera ditolak atau kamera sedang dipakai aplikasi lain. Kamu tetap bisa pakai tombol Layar Penuh untuk 3D.";
      }
    }

    async function captureLivePhoto() {
      if (!mvEl || !state.camOn || !camVideo.videoWidth) return;
      snapBtn.disabled = true;
      snapBtn.classList.add("is-busy");
      camFlash.classList.remove("is-flash");
      void camFlash.offsetWidth;
      camFlash.classList.add("is-flash");
      try {
        const sr = stageEl.getBoundingClientRect();
        const aspect = sr.width > 0 ? sr.height / sr.width : 1.25;
        const W = 1080;
        const H = Math.max(1350, Math.min(1920, Math.round(W * aspect)));
        const c = document.createElement("canvas");
        c.width = W; c.height = H;
        const ctx = c.getContext("2d");

        /* 1. Gambar frame kamera live (cover penuh sesuai layar) */
        const vw = camVideo.videoWidth, vh = camVideo.videoHeight;
        const sc = Math.max(W / vw, H / vh);
        const dw = vw * sc, dh = vh * sc;
        ctx.save();
        if (state.camFacing === "user") {
          ctx.translate(W, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(camVideo, (W - dw) / 2, (H - dh) / 2, dw, dh);
        ctx.restore();

        /* 2. Gambar model 3D Cakra transparan dari WebGL <model-viewer> */
        const mvBlob = await mvEl.toBlob({ mimeType: "image/png", idealAspect: false });
        const mvUrl = URL.createObjectURL(mvBlob);
        const mvImg = await new Promise((resolve, reject) => {
          const im = new Image();
          im.onload = () => resolve(im);
          im.onerror = reject;
          im.src = mvUrl;
        });
        URL.revokeObjectURL(mvUrl);
        const ms = Math.min(W / mvImg.width, H / mvImg.height);
        const mw = mvImg.width * ms, mh = mvImg.height * ms;
        ctx.drawImage(mvImg, (W - mw) / 2, (H - mh) / 2, mw, mh);

        /* 3. Badge tipis pojok bawah (tanpa handle kreator) */
        ctx.save();
        const bw = 420, bh = 54;
        const bx = (W - bw) / 2, by = H - bh - 38;
        ctx.fillStyle = "rgba(8, 24, 56, 0.84)";
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 27) : ctx.rect(bx, by, bw, bh);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 200, 61, 0.75)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#FFD15C";
        ctx.font = "800 22px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("CAKRA 3D · CALON MABA UM 2027", W / 2, by + bh / 2);
        ctx.restore();

        const outBlob = await new Promise((r) => c.toBlob(r, "image/png"));
        if (!outBlob) throw new Error("Gagal membuat PNG");
        state.lastBlob = outBlob;
        if (snapThumb.dataset.objUrl) URL.revokeObjectURL(snapThumb.dataset.objUrl);
        const thumbUrl = URL.createObjectURL(outBlob);
        snapThumb.dataset.objUrl = thumbUrl;
        snapThumb.src = thumbUrl;
        snapBar.hidden = false;
        fsThumb.src = thumbUrl;
        if (state.camFs) fsSnap.hidden = false;
        tipEl.textContent = "Berhasil dijepret! Kamu bisa langsung Unduh PNG atau Bagikan.";
        if (window.UMSfx) window.UMSfx.star();
        if (window.trackEvent) window.trackEvent("ar_cakra_snap");
      } catch (e) {
        tipEl.textContent = "Gagal mengambil foto dari kamera live. Coba tekan tombol jepret sekali lagi ya.";
      } finally {
        snapBtn.disabled = false;
        snapBtn.classList.remove("is-busy");
      }
    }

    function downloadLastSnap() {
      if (!state.lastBlob) return;
      const url = URL.createObjectURL(state.lastBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "foto-bareng-cakra-3d-um.png";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 6000);
      if (window.UMSfx) window.UMSfx.star();
      if (window.notifyCakra) window.notifyCakra("Foto bareng Cakra 3D berhasil disimpan!");
    }

    function shareLastSnap() {
      if (!state.lastBlob || !window.openShareSheet) return;
      if (state.camFs) stopCamera();
      window.openShareSheet({
        title: "Bagikan Foto Bareng Cakra 3D UM",
        filename: "foto-bareng-cakra-3d-um.png",
        blob: state.lastBlob,
        caption: "Seru banget! Aku barusan hadirin Maskot Cakra 3D Universitas Negeri Malang lewat AR. Yuk coba juga & kenalan sama 80 prodi UM di:\nhttps://um-expo-campus.vercel.app/#ar-cakra",
        url: SITE_AR_URL,
      });
    }

    /* Event Handlers */
    launchBtn.addEventListener("click", async () => {
      const mv = await ensureModelViewerMounted();
      if (!mv) return;
      if (window.UMSfx) window.UMSfx.pop();
      if (mv.canActivateAR) {
        stopCamera();
        mv.activateAR();
        if (window.trackEvent) window.trackEvent("ar_cakra_native_launch");
      } else {
        showDesktopArHint();
      }
    });

    camBtn.addEventListener("click", async () => {
      if (state.camOn) {
        stopCamera();
        tipEl.textContent = "Kamera AR dimatikan. Gerakkan Cakra pakai joystick atau geser untuk putar 360°.";
        return;
      }
      /* Minta izin giroskop langsung di dalam user-gesture click (wajib untuk iOS Safari) */
      const gyroPermPromise = requestGyroPermission();
      await ensureModelViewerMounted();
      startCamera("environment", gyroPermPromise);
    });

    gyroBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (state.gyroOn) {
        disableGyroLock();
        if (window.UMSfx) window.UMSfx.pop();
        return;
      }
      const ok = await requestGyroPermission();
      enableGyroLock(ok);
      if (window.UMSfx) window.UMSfx.star();
    });

    fsBtn.addEventListener("click", async () => {
      await ensureModelViewerMounted();
      if (state.camOn) {
        stopCamera();
        return;
      }
      setFullScreenUI(!state.camFs, false);
      if (window.UMSfx) window.UMSfx.pop();
    });

    flipBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const next = state.camFacing === "environment" ? "user" : "environment";
      startCamera(next);
    });
    fsResetBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      resetCakraPose(true);
    });
    camStopBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (state.camOn) {
        stopCamera();
        tipEl.textContent = "Kamera AR dimatikan.";
      } else {
        setFullScreenUI(false, false);
      }
      if (window.UMSfx) window.UMSfx.pop();
    });
    snapBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      captureLivePhoto();
    });

    dlBtn.addEventListener("click", downloadLastSnap);
    shareBtn.addEventListener("click", shareLastSnap);
    fsDlBtn.addEventListener("click", (e) => { e.stopPropagation(); downloadLastSnap(); });
    fsShareBtn.addEventListener("click", (e) => { e.stopPropagation(); shareLastSnap(); });
    fsSnapClose.addEventListener("click", (e) => { e.stopPropagation(); fsSnap.hidden = true; });

    joyToggleBtn.addEventListener("click", () => {
      state.joyVisible = !state.joyVisible;
      stageEl.classList.toggle("is-joy-hidden", !state.joyVisible);
      joyToggleBtn.classList.toggle("is-active", state.joyVisible);
      joyToggleBtn.setAttribute("aria-pressed", String(state.joyVisible));
      if (window.UMSfx) window.UMSfx.pop();
    });

    animBtn.addEventListener("click", () => {
      if (!mvEl) return;
      state.animPlaying = !state.animPlaying;
      clearIdlePauseTimer();
      if (state.animPlaying) {
        mvEl.animationName = motion.activeClip || "Idle";
        try { mvEl.play(); } catch (_) {}
      } else if (motion.activeClip === "Idle") {
        try { mvEl.currentTime = 0; mvEl.pause(); } catch (_) {}
      }
      animBtn.classList.toggle("is-active", state.animPlaying);
      animBtn.setAttribute("aria-pressed", String(state.animPlaying));
      if (window.UMSfx) window.UMSfx.pop();
    });

    rotBtn.addEventListener("click", () => {
      if (!mvEl) return;
      state.autoRotate = !state.autoRotate;
      if (state.autoRotate) mvEl.setAttribute("auto-rotate", "");
      else mvEl.removeAttribute("auto-rotate");
      rotBtn.classList.toggle("is-active", state.autoRotate);
      rotBtn.setAttribute("aria-pressed", String(state.autoRotate));
      if (window.UMSfx) window.UMSfx.pop();
    });

    resetBtn.addEventListener("click", () => resetCakraPose(true));

    /* Tekan Escape saat layar penuh keluar dari layar penuh dulu, bukan langsung menutup dialog */
    dlg.addEventListener("cancel", (e) => {
      if (state.camFs) {
        e.preventDefault();
        if (state.camOn) stopCamera();
        else setFullScreenUI(false, false);
      }
    });

    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.closest("[data-ar-close]")) {
        stopCamera();
        stopMotionLoop();
        dlg.close();
        return;
      }
      const thBtn = e.target.closest("[data-ar-theme]");
      if (thBtn) {
        const th = thBtn.dataset.arTheme;
        state.theme = th;
        stageEl.classList.remove("is-navy", "is-light", "is-gold");
        stageEl.classList.add(`is-${th}`);
        dlg.querySelectorAll("[data-ar-theme]").forEach((b) => b.classList.toggle("is-active", b === thBtn));
        if (window.UMSfx) window.UMSfx.pop();
        return;
      }
      const sayBtn = e.target.closest("[data-ar-say]");
      if (sayBtn) {
        const key = sayBtn.dataset.arSay;
        const pool = QUOTES[key] || QUOTES.sapa;
        state.quoteIdx = (state.quoteIdx + 1) % pool.length;
        const nm = getVisitorName();
        let line = pool[state.quoteIdx];
        if (nm && key === "sapa") line = `Halo ${nm}! Ajak aku jalan pakai joystick atau WASD, atau hadirkan aku di mejamu lewat AR ya!`;
        setBubble(line);
        if (window.UMSfx) window.UMSfx.star();
      }
    });

    dlg.addEventListener("close", () => {
      stopCamera();
      stopMotionLoop();
    });

    async function openArCakra() {
      if (window.UMSfx) window.UMSfx.pop();
      const nm = getVisitorName();
      if (nm) setBubble(`Halo ${nm}! Ajak aku jalan pakai joystick atau WASD, atau hadirkan di mejamu lewat AR ya!`);
      if (!dlg.open) dlg.showModal();
      await ensureModelViewerMounted();
      if (window.trackEvent) window.trackEvent("ar_cakra_open");
    }

    window.openArCakra = openArCakra;
    teaser.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-ar]")) openArCakra();
    });

    /* Deep link #ar-cakra (saat scan QR dari laptop langsung buka AR Studio di HP) */
    if (location.hash === "#ar-cakra") {
      setTimeout(() => {
        if (!document.body.classList.contains("is-intro")) openArCakra();
        else {
          const onIntroDone = () => {
            if (!document.body.classList.contains("is-intro")) {
              obs.disconnect();
              setTimeout(openArCakra, 600);
            }
          };
          const obs = new MutationObserver(onIntroDone);
          obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
        }
      }, 400);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initArCakra);
  else initArCakra();
})();
