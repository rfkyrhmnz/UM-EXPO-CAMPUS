/* ============================================================================
   ar-cakra.js — Studio 3D & Augmented Reality (AR) Maskot Cakra UM
   100% gratis (Rp0 selamanya, tanpa server/kredit):
   - Model 3D PBR statis bersih (uint16, 0 degenerate tris, 0 orphans): assets/models/cakra-3d-v10.glb
   - Arsitektur AR 4-Tingkat Otomatis (bebas crash Google Scene Viewer):
       1. iPhone/iPad (Safari): Apple AR Quick Look (konversi USDZ otomatis)
       2. Android ber-ARCore (Chrome): WebXR langsung di dalam Chrome
       3. Android tanpa ARCore (Realme 8, Oppo A, Vivo Y, Redmi, Infinix, dll.):
          8th Wall 6-DoF World-Tracking SLAM (js/ar-slam.js, lazy-loaded) —
          Cakra benar-benar menempel di lantai/meja, ketuk untuk pindah, 1 jari putar, 2 jari zoom, foto!
       4. Fallback otomatis ke Kamera AR Ringan bila SLAM tidak tersedia di perangkat lama.
   ============================================================================ */
(function () {
  "use strict";

  const MODEL_URL = "assets/models/cakra-3d-v10.glb";
  const POSTER_URL = "assets/img/cakra-3d-poster.webp";
  const MV_CDN = "https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js";
  const SLAM_SCRIPT = "js/ar-slam.js?v=20261230s6";

  function detectPlatform() {
    const ua = navigator.userAgent || "";
    const isAndroid = /Android/i.test(ua);
    const isIOS = /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    return { isAndroid, isIOS };
  }

  function buildOpenInChromeUrl() {
    const target = new URL(window.location.href);
    target.hash = "";
    target.searchParams.set("open", "ar");
    const noScheme = target.href.replace(/^https?:\/\//i, "");
    return (
      `intent://${noScheme}` +
      `#Intent;scheme=https;package=com.android.chrome;` +
      `action=android.intent.action.VIEW;` +
      `S.browser_fallback_url=${encodeURIComponent(target.href)};end;`
    );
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

  let slamScriptPromise = null;
  function loadSlamModule() {
    if (window.UMSlamAR) return Promise.resolve(window.UMSlamAR);
    if (slamScriptPromise) return slamScriptPromise;
    slamScriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SLAM_SCRIPT;
      s.async = true;
      s.onload = () => {
        if (window.UMSlamAR) resolve(window.UMSlamAR);
        else {
          slamScriptPromise = null;
          reject(new Error("Modul SLAM tidak tersedia."));
        }
      };
      s.onerror = () => {
        slamScriptPromise = null;
        reject(new Error("Gagal memuat modul AR SLAM."));
      };
      document.head.appendChild(s);
    });
    return slamScriptPromise;
  }

  function getVisitorName() {
    return (window.UMVisitor && typeof window.UMVisitor.get === "function" && window.UMVisitor.get()) || "";
  }

  function initArCakra() {
    const teaser = document.getElementById("ar-teaser");
    const dlg = document.getElementById("ar-dialog");
    if (!teaser || !dlg) return;
    const { $, esc } = UI;

    const platform = detectPlatform();
    const chromeHandoffUrl = buildOpenInChromeUrl();

    const state = {
      autoRotate: false,
      mvMounted: false,
      hasWebXR: false,
      camActive: false,
      slamActive: false,
      slamSession: null,
      facing: "environment", /* environment | user */
      stream: null,
      moveMode: false,
      tx: 0,
      ty: 0,
      scale: 1,
      snapUrl: null,
      snapBlob: null,
    };

    /* Scrim non-top-layer: menggantikan ::backdrop showModal() agar WebXR Android tidak konflik Top Layer */
    let scrim = document.getElementById("ar-scrim");
    if (!scrim) {
      scrim = document.createElement("div");
      scrim.id = "ar-scrim";
      scrim.className = "ar-scrim";
      scrim.hidden = true;
      dlg.parentNode.insertBefore(scrim, dlg);
    }

    function stopCameraStream() {
      if (state.stream) {
        state.stream.getTracks().forEach((t) => {
          try { t.stop(); } catch (e) {}
        });
        state.stream = null;
      }
      if (camVideo) {
        camVideo.srcObject = null;
      }
    }

    function clearSnap() {
      if (state.snapUrl) {
        URL.revokeObjectURL(state.snapUrl);
        state.snapUrl = null;
      }
      state.snapBlob = null;
      if (snapBar) snapBar.hidden = true;
    }

    function exitCameraMode() {
      if (state.slamSession) {
        try { state.slamSession.stop(); } catch (e) {}
        state.slamSession = null;
      }
      state.slamActive = false;
      stopCameraStream();
      clearSnap();
      state.camActive = false;
      state.moveMode = false;
      state.tx = 0;
      state.ty = 0;
      state.scale = 1;
      applyStageTransform();
      dlg.classList.remove("is-cam-ar", "is-slam-ar");
      stageEl.classList.remove("is-cam-live", "is-cam-mirror", "is-move-mode", "is-slam-live");
      if (slamCanvas) slamCanvas.hidden = true;
      if (camHud) camHud.hidden = true;
      if (camDragLayer) camDragLayer.hidden = true;
      if (flipBtn) flipBtn.hidden = false;
      if (recenterBtn) recenterBtn.hidden = true;
      if (moveBtn) {
        moveBtn.hidden = false;
        moveBtn.classList.remove("is-active");
        moveBtn.setAttribute("aria-pressed", "false");
        moveBtn.textContent = "Geser Posisi";
      }
    }

    function closeArDialog() {
      if (state.camActive || state.slamActive) exitCameraMode();
      scrim.hidden = true;
      if (dlg.open) dlg.close();
    }

    scrim.addEventListener("click", closeArDialog);
    dlg.addEventListener("close", () => {
      if (state.camActive || state.slamActive) exitCameraMode();
      scrim.hidden = true;
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && dlg.open) {
        e.preventDefault();
        if (state.camActive || state.slamActive) exitCameraMode();
        else closeArDialog();
      }
    });

    /* 1. Render Teaser Card (senada dengan KTM Virtual; terkunci bersih saat offline) */
    const isOfflineNow = () => !!(window.UMOffline && window.UMOffline.isOffline());

    function renderTeaser() {
      const nm = getVisitorName();
      const offline = isOfflineNow();
      const headline = nm
        ? `Hadirkan Cakra 3D di Mejamu, ${esc(nm)}!`
        : "Hadirkan Maskot Cakra 3D di Mejamu!";
      teaser.classList.toggle("is-offline-locked-card", offline);
      teaser.innerHTML = `
        <div class="ar-teaser__inner">
          <div class="ar-teaser__copy">
            <h3>${headline}</h3>
            <p>${offline
              ? "Studio 3D &amp; AR Cakra memerlukan koneksi internet untuk memuat model 3D dan pelacakan ruang. Sambungkan jaringan untuk membukanya."
              : "Putar figurin 3D Cakra 360° dan hadirkan langsung menempel di meja atau lantaimu lewat AR Quick Look di iPhone maupun AR 6-DoF di semua HP Android!"}</p>
            <div class="ar-teaser__actions">
              <button type="button" class="btn btn--accent${offline ? " is-offline-locked" : ""}" data-open-ar${offline ? ' aria-disabled="true"' : ""}>${offline ? "🔒 Cakra 3D &amp; AR (Butuh Internet)" : "Buka Cakra 3D &amp; AR →"}</button>
            </div>
          </div>
          <div class="ar-teaser__mini${offline ? " is-offline-locked" : ""}" aria-hidden="true" data-open-ar>
            <div class="ar-mini-stage">
              <img class="ar-mini-stage__img" src="${POSTER_URL}" alt="" loading="lazy">
              <span class="ar-mini-stage__pill">${offline ? "🔒 BUTUH INTERNET" : "3D · AR READY"}</span>
            </div>
          </div>
        </div>
      `;
    }
    renderTeaser();
    window.addEventListener("um-visitor-change", renderTeaser);
    window.addEventListener("um:net-change", (e) => {
      renderTeaser();
      if (e && e.detail && e.detail.offline && dlg.open) {
        closeArDialog();
      }
    });

    /* Preload ringan saat kartu AR mendekati layar (hanya saat online) */
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          if (!isOfflineNow()) loadModelViewer().catch(() => {});
          io.disconnect();
        }
      }, { rootMargin: "320px" });
      io.observe(teaser);
    }

    const ctaNoteText = platform.isAndroid
      ? "Menempel langsung di lantai atau meja lewat AR Chrome (WebXR) atau AR 6-DoF SLAM di semua HP Android (Realme, Oppo, Vivo, Redmi, dll.)."
      : platform.isIOS
        ? "Menempel langsung ke lantai atau meja lewat Apple AR Quick Look di Safari iPhone & iPad."
        : "Berjalan di semua HP: Apple AR Quick Look (iPhone) serta WebXR & AR 6-DoF SLAM (semua HP Android).";

    /* 2. Build Modal Dialog 3D & AR Cakra */
    dlg.innerHTML = `
      <div class="ar-dlg__head">
        <div>
          <h3 id="ar-dialog-title">Maskot Cakra UM · 3D &amp; AR</h3>
          <p class="ar-dlg__sub">Geser untuk memutar 360°, cubit untuk zoom, atau tampilkan langsung di ruang nyata</p>
        </div>
        <button type="button" class="dlg__close" data-ar-close aria-label="Tutup studio 3D dan AR Cakra">✕</button>
      </div>
      <div class="ar-dlg__body">
        <div class="ar-grid">
          <div class="ar-stage-col">
            <div class="ar-stage is-navy" id="ar-stage">
              <canvas class="ar-slam-canvas" id="ar-slam-canvas" hidden></canvas>
              <video class="ar-cam-video" id="ar-cam-video" playsinline autoplay muted></video>
              <div class="ar-cam-xform" id="ar-cam-xform">
                <div class="ar-mv-host" id="ar-mv-host">
                  <img class="ar-fallback-poster" src="${POSTER_URL}" alt="Memuat model 3D Cakra UM">
                </div>
              </div>
              <div class="ar-cam-drag" id="ar-cam-drag" hidden aria-label="Seret 1 jari untuk pindah posisi, cubit 2 jari untuk ubah ukuran Cakra"></div>

              <div class="ar-cam-hud" id="ar-cam-hud" hidden>
                <div class="ar-cam-top">
                  <div class="ar-cam-top__left">
                    <button type="button" class="ar-cam-pill" id="ar-cam-recenter" hidden>Posisikan Ulang</button>
                    <button type="button" class="ar-cam-pill" id="ar-cam-flip">Balik Kamera</button>
                    <button type="button" class="ar-cam-pill" id="ar-cam-reset">Reset</button>
                  </div>
                  <button type="button" class="ar-cam-close" id="ar-cam-exit" aria-label="Keluar dari Kamera AR">✕</button>
                </div>

                <p class="ar-cam-hint" id="ar-cam-hint">Geser Cakra untuk putar 360° · Ketuk Geser Posisi untuk pindah &amp; ubah ukuran</p>

                <div class="ar-cam-bottom">
                  <button type="button" class="ar-cam-pill" id="ar-cam-move" aria-pressed="false">Geser Posisi</button>
                  <button type="button" class="ar-cam-shutter" id="ar-cam-shutter" aria-label="Ambil foto bersama Cakra 3D">
                    <span class="ar-cam-shutter__ring"></span>
                  </button>
                  <span class="ar-cam-spacer" aria-hidden="true"></span>
                </div>

                <div class="ar-snap-bar" id="ar-snap-bar" hidden>
                  <img class="ar-snap-thumb" id="ar-snap-thumb" alt="Hasil foto bersama Cakra 3D">
                  <div class="ar-snap-actions">
                    <a class="ar-snap-btn is-primary" id="ar-snap-dl" download="cakra-um-ar.png">Simpan Foto</a>
                    <button type="button" class="ar-snap-btn" id="ar-snap-share" hidden>Bagikan</button>
                    <button type="button" class="ar-snap-btn" id="ar-snap-close">Ulang</button>
                  </div>
                </div>
              </div>
            </div>
            <p class="ar-tip" id="ar-tip" role="status" aria-live="polite">Geser untuk memutar Cakra 360° · Cubit atau scroll untuk perbesar.</p>
          </div>

          <div class="ar-controls">
            <div class="ar-cta-stack">
              <button type="button" class="btn btn--primary ar-big-btn" id="ar-launch-btn">
                Lihat di Dunia Nyata (AR)
              </button>
              <a class="ar-android-alt" id="ar-chrome-handoff" href="${esc(chromeHandoffUrl)}" rel="noopener" hidden>
                Buka di Google Chrome ↗
              </a>
              <p class="ar-cta-note" id="ar-cta-note">${esc(ctaNoteText)}</p>
            </div>

            <div class="ar-field">
              <span class="ar-lbl">Kontrol 3D Cepat</span>
              <div class="ar-toggles">
                <button type="button" class="ar-chip" id="ar-rot-btn" aria-pressed="false">Putar 360°</button>
                <button type="button" class="ar-chip" id="ar-reset-btn">Reset Sudut</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const stageEl = $("#ar-stage", dlg);
    const slamCanvas = $("#ar-slam-canvas", dlg);
    const camVideo = $("#ar-cam-video", dlg);
    const camXform = $("#ar-cam-xform", dlg);
    const camDragLayer = $("#ar-cam-drag", dlg);
    const camHud = $("#ar-cam-hud", dlg);
    const camHint = $("#ar-cam-hint", dlg);
    const recenterBtn = $("#ar-cam-recenter", dlg);
    const flipBtn = $("#ar-cam-flip", dlg);
    const camResetBtn = $("#ar-cam-reset", dlg);
    const camExitBtn = $("#ar-cam-exit", dlg);
    const moveBtn = $("#ar-cam-move", dlg);
    const shutterBtn = $("#ar-cam-shutter", dlg);
    const snapBar = $("#ar-snap-bar", dlg);
    const snapThumb = $("#ar-snap-thumb", dlg);
    const snapDl = $("#ar-snap-dl", dlg);
    const snapShare = $("#ar-snap-share", dlg);
    const snapClose = $("#ar-snap-close", dlg);

    const mvHost = $("#ar-mv-host", dlg);
    const tipEl = $("#ar-tip", dlg);
    const ctaNoteEl = $("#ar-cta-note", dlg);
    const launchBtn = $("#ar-launch-btn", dlg);
    const chromeHandoffLink = $("#ar-chrome-handoff", dlg);
    const rotBtn = $("#ar-rot-btn", dlg);
    const resetBtn = $("#ar-reset-btn", dlg);

    let mvEl = null;

    function applyStageTransform() {
      if (!camXform) return;
      if (!state.camActive) {
        camXform.style.transform = "";
        return;
      }
      camXform.style.transform = `translate3d(${state.tx.toFixed(1)}px, ${state.ty.toFixed(1)}px, 0) scale(${state.scale.toFixed(3)})`;
    }

    /* Deteksi real-time WebXR di Android + preload otomatis engine 6-DoF SLAM jika HP tanpa ARCore */
    async function probeAndroidWebXR() {
      if (!platform.isAndroid) return;
      let ok = false;
      try {
        if (navigator.xr && typeof navigator.xr.isSessionSupported === "function") {
          ok = await navigator.xr.isSessionSupported("immersive-ar");
        }
      } catch (e) {
        ok = false;
      }
      state.hasWebXR = !!ok;
      if (ctaNoteEl) {
        ctaNoteEl.textContent = state.hasWebXR
          ? "HP ini mendukung AR Chrome (WebXR)! Ketuk tombol di atas agar Cakra langsung menempel di lantai atau meja."
          : "Mode AR 6-DoF SLAM siap untuk HP Android ini (tanpa butuh ARCore)! Ketuk tombol di atas agar Cakra langsung menempel di meja atau lantai.";
      }
      if (!state.hasWebXR) {
        /* Preload diam-diam di background saat modal terbuka agar cepat saat tombol AR diketuk */
        loadSlamModule().then((m) => m && m.preload && m.preload()).catch(() => {});
      }
    }

    /* Mode 3: 8th Wall 6-DoF World-Tracking SLAM untuk HP Android tanpa ARCore (Realme 8, Oppo A, Vivo Y, Redmi, dll.) */
    async function enterSlamAr() {
      if (state.slamActive || state.camActive) return;
      launchBtn.disabled = true;
      tipEl.textContent = "Menyiapkan AR 6-DoF SLAM (menempel di meja/lantai)… izinkan kamera & sensor gerak jika diminta.";
      try {
        const slamApi = await loadSlamModule();
        dlg.classList.add("is-cam-ar", "is-slam-ar");
        stageEl.classList.add("is-slam-live");
        slamCanvas.hidden = false;
        camHud.hidden = false;
        camDragLayer.hidden = true;
        flipBtn.hidden = true;
        moveBtn.hidden = true;
        recenterBtn.hidden = false;
        camHint.textContent = "Menyiapkan pelacakan lantai/meja 6-DoF… arahkan kamera ke meja atau lantai yang terang";

        const absModelUrl = new URL(MODEL_URL, window.location.href).href;
        const session = await slamApi.startSlamSession({
          canvas: slamCanvas,
          modelUrl: absModelUrl,
          onStatus: (msg) => {
            if (camHint) camHint.textContent = msg;
          },
          onError: () => {
            /* Jika terjadi kendala runtime di tengah sesi, tetap beri panduan halus */
            if (camHint) camHint.textContent = "Gerakkan HP perlahan di area terang agar pelacakan lantai stabil.";
          },
        });

        state.slamSession = session;
        state.slamActive = true;
        launchBtn.disabled = false;
        if (window.trackEvent) window.trackEvent("ar_cakra_slam_6dof");
      } catch (err) {
        exitCameraMode();
        launchBtn.disabled = false;
        const msg = err && err.message ? String(err.message) : "";
        const name = err && err.name ? String(err.name) : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          tipEl.textContent = "Izin kamera ditolak. Izinkan akses kamera di browser lalu ketuk Lihat di Dunia Nyata (AR) lagi ya.";
          return;
        }
        /* Fallback otomatis ke Kamera AR Ringan jika SLAM gagal inisialisasi pada perangkat lama */
        if (msg !== "CAMERA_FAILED") {
          await enterCameraArFallback();
        } else {
          await enterCameraArFallback();
        }
      }
    }

    /* Mode 4 (Fallback): Kamera AR Ringan Universal */
    async function startCameraStream(facingMode) {
      stopCameraStream();
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
        throw new Error("NO_MEDIA_DEVICES");
      }
      let stream = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch (firstErr) {
        if (firstErr && (firstErr.name === "NotAllowedError" || firstErr.name === "PermissionDeniedError")) {
          throw firstErr;
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      state.stream = stream;
      camVideo.srcObject = stream;
      camVideo.muted = true;
      camVideo.setAttribute("playsinline", "");
      try {
        await camVideo.play();
      } catch (e) {}
      stageEl.classList.toggle("is-cam-mirror", facingMode === "user");
    }

    async function enterCameraArFallback() {
      tipEl.textContent = "Membuka Kamera AR Ringan… izinkan akses kamera jika diminta.";
      try {
        await startCameraStream(state.facing);
      } catch (err) {
        const name = err && err.name ? err.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          tipEl.textContent = "Izin kamera ditolak. Izinkan akses kamera di pengaturan browser lalu ketuk Lihat di Dunia Nyata (AR) lagi ya.";
        } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          tipEl.textContent = "Kamera tidak terdeteksi di perangkat ini. Kamu tetap bisa memutar Cakra 3D 360° di atas.";
        } else {
          if (platform.isAndroid && chromeHandoffLink) {
            chromeHandoffLink.hidden = false;
            chromeHandoffLink.classList.add("is-highlight");
          }
          tipEl.textContent = "Kamera belum bisa dibuka di browser dalam aplikasi ini. Ketuk Buka di Google Chrome di bawah agar Kamera AR berjalan mulus.";
        }
        if (window.notifyCakra) window.notifyCakra("Izinkan kamera atau buka lewat Google Chrome untuk Kamera AR!");
        return;
      }

      state.camActive = true;
      state.moveMode = false;
      state.tx = 0;
      state.ty = 36;
      state.scale = 0.88;
      dlg.classList.add("is-cam-ar");
      dlg.classList.remove("is-slam-ar");
      stageEl.classList.add("is-cam-live");
      stageEl.classList.remove("is-move-mode", "is-slam-live");
      slamCanvas.hidden = true;
      recenterBtn.hidden = true;
      flipBtn.hidden = false;
      moveBtn.hidden = false;
      camHud.hidden = false;
      camDragLayer.hidden = true;
      applyStageTransform();
      if (mvEl) {
        mvEl.cameraOrbit = "8deg 78deg 126%";
      }
      if (camHint) {
        camHint.textContent = "Geser Cakra untuk putar 360° · Ketuk Geser Posisi untuk pindah & ubah ukuran";
      }
      if (window.trackEvent) window.trackEvent("ar_cakra_camera_fallback");
    }

    function showPlatformArHint() {
      if (platform.isAndroid) {
        enterSlamAr();
        return;
      }
      if (platform.isIOS) {
        tipEl.textContent = "AR Quick Look butuh Safari di iPhone/iPad. Jika membuka dari aplikasi (WA/IG), ketuk ikon buka di Safari ya.";
        if (window.notifyCakra) window.notifyCakra("Buka halaman ini di Safari iPhone untuk melihat Cakra lewat AR Quick Look!");
        return;
      }
      tipEl.textContent = "AR dunia nyata berjalan di HP (iPhone & semua Android). Di komputer kamu tetap bisa putar & zoom Cakra 3D 360°!";
      if (window.notifyCakra) window.notifyCakra("Buka halaman ini di iPhone atau Android untuk melihat Cakra di ruang nyata!");
    }

    /* Touch Drag (1 jari) + Pinch Scale (2 jari) untuk mode fallback Geser Posisi */
    (function setupDragAndPinch() {
      const pointers = new Map();
      let startTx = 0;
      let startTy = 0;
      let startScale = 1;
      let startX = 0;
      let startY = 0;
      let startDist = 0;

      function clampPosition() {
        const w = stageEl.clientWidth || window.innerWidth || 360;
        const h = stageEl.clientHeight || window.innerHeight || 640;
        const maxX = w * 0.42;
        const maxY = h * 0.38;
        state.tx = Math.max(-maxX, Math.min(maxX, state.tx));
        state.ty = Math.max(-maxY, Math.min(maxY, state.ty));
        state.scale = Math.max(0.45, Math.min(1.85, state.scale));
      }

      camDragLayer.addEventListener("pointerdown", (e) => {
        if (!state.camActive || !state.moveMode) return;
        camDragLayer.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        startTx = state.tx;
        startTy = state.ty;
        startScale = state.scale;
        if (pointers.size === 1) {
          startX = e.clientX;
          startY = e.clientY;
        } else if (pointers.size === 2) {
          const pts = [...pointers.values()];
          startDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
          startX = (pts[0].x + pts[1].x) * 0.5;
          startY = (pts[0].y + pts[1].y) * 0.5;
        }
      });

      camDragLayer.addEventListener("pointermove", (e) => {
        if (!pointers.has(e.pointerId)) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 1) {
          state.tx = startTx + (e.clientX - startX);
          state.ty = startTy + (e.clientY - startY);
        } else if (pointers.size >= 2) {
          const pts = [...pointers.values()];
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
          const midX = (pts[0].x + pts[1].x) * 0.5;
          const midY = (pts[0].y + pts[1].y) * 0.5;
          state.scale = startScale * (dist / startDist);
          state.tx = startTx + (midX - startX);
          state.ty = startTy + (midY - startY);
        }
        clampPosition();
        applyStageTransform();
      });

      const endPtr = (e) => {
        pointers.delete(e.pointerId);
        if (pointers.size === 1) {
          const [pt] = pointers.values();
          startTx = state.tx;
          startTy = state.ty;
          startScale = state.scale;
          startX = pt.x;
          startY = pt.y;
        }
      };
      camDragLayer.addEventListener("pointerup", endPtr);
      camDragLayer.addEventListener("pointercancel", endPtr);
    })();

    /* Ambil Foto (mendukung baik 8th Wall 6-DoF SLAM maupun Kamera AR Ringan, tanpa watermark) */
    async function captureCameraSnapshot() {
      if (!state.camActive && !state.slamActive) return;
      shutterBtn.disabled = true;
      try {
        let outBlob = null;
        let dlName = "cakra-um-ar.png";

        if (state.slamActive && state.slamSession) {
          outBlob = await state.slamSession.takePhotoBlob();
          dlName = "cakra-um-ar.jpg";
        } else if (state.camActive && mvEl) {
          const sRect = stageEl.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const cw = Math.max(360, Math.round(sRect.width * dpr));
          const ch = Math.max(480, Math.round(sRect.height * dpr));
          const canvas = document.createElement("canvas");
          canvas.width = cw;
          canvas.height = ch;
          const ctx = canvas.getContext("2d");

          const vw = camVideo.videoWidth || 0;
          const vh = camVideo.videoHeight || 0;
          if (vw > 0 && vh > 0) {
            const vRatio = vw / vh;
            const cRatio = cw / ch;
            let sx = 0, sy = 0, sw = vw, sh = vh;
            if (vRatio > cRatio) {
              sw = vh * cRatio;
              sx = (vw - sw) * 0.5;
            } else {
              sh = vw / cRatio;
              sy = (vh - sh) * 0.5;
            }
            ctx.save();
            if (state.facing === "user") {
              ctx.translate(cw, 0);
              ctx.scale(-1, 1);
            }
            ctx.drawImage(camVideo, sx, sy, sw, sh, 0, 0, cw, ch);
            ctx.restore();
          } else {
            ctx.fillStyle = "#081633";
            ctx.fillRect(0, 0, cw, ch);
          }

          const mvDataUrl = typeof mvEl.toDataURL === "function"
            ? mvEl.toDataURL("image/png")
            : URL.createObjectURL(await mvEl.toBlob({ mimeType: "image/png", idealAspect: false }));
          const isObjectUrl = mvDataUrl.startsWith("blob:");
          const mvRect = mvHost.getBoundingClientRect();
          const dx = (mvRect.left - sRect.left) * dpr;
          const dy = (mvRect.top - sRect.top) * dpr;
          const dw = mvRect.width * dpr;
          const dh = mvRect.height * dpr;

          try {
            const img = await new Promise((resolve, reject) => {
              const el = new Image();
              el.onload = () => resolve(el);
              el.onerror = reject;
              el.src = mvDataUrl;
            });
            ctx.drawImage(img, dx, dy, dw, dh);
          } finally {
            if (isObjectUrl) URL.revokeObjectURL(mvDataUrl);
          }

          outBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
        }

        if (!outBlob) throw new Error("Gagal membuat foto");
        clearSnap();
        state.snapBlob = outBlob;
        state.snapUrl = URL.createObjectURL(outBlob);
        snapThumb.src = state.snapUrl;
        snapDl.href = state.snapUrl;
        snapDl.download = dlName;
        const canNativeShare = typeof navigator.share === "function" && typeof File === "function";
        snapShare.hidden = !canNativeShare;
        snapBar.hidden = false;
        if (window.UMSfx) window.UMSfx.star();
      } catch (e) {
        if (camHint) camHint.textContent = "Gagal mengambil foto. Coba ketuk tombol foto sekali lagi ya.";
      } finally {
        shutterBtn.disabled = false;
      }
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
      /* WebXR (Android ber-ARCore) + Apple AR Quick Look (iPhone/iPad); Android non-ARCore otomatis pakai 6-DoF SLAM */
      mvEl.setAttribute("ar-modes", "webxr quick-look");
      mvEl.setAttribute("ar-scale", "auto");
      mvEl.setAttribute("ar-placement", "floor");
      mvEl.setAttribute("camera-controls", "");
      mvEl.setAttribute("touch-action", "pan-y");
      mvEl.setAttribute("rotation-per-second", "22deg");
      mvEl.setAttribute("shadow-intensity", "0.85");
      mvEl.setAttribute("shadow-softness", "0.75");
      mvEl.setAttribute("exposure", "1.06");
      mvEl.setAttribute("environment-image", "neutral");
      mvEl.setAttribute("camera-orbit", "10deg 80deg 122%");
      mvEl.setAttribute("min-camera-orbit", "auto 25deg 72%");
      mvEl.setAttribute("max-camera-orbit", "auto 115deg 185%");
      const hiddenSlot = document.createElement("span");
      hiddenSlot.setAttribute("slot", "ar-button");
      hiddenSlot.hidden = true;
      mvEl.appendChild(hiddenSlot);

      const onMvReady = () => {
        tipEl.textContent = "Cakra 3D siap! Geser untuk memutar 360° atau ketuk Lihat di Dunia Nyata (AR).";
        if (window.UMSfx) window.UMSfx.pop();
      };
      mvEl.addEventListener("load", onMvReady);
      if (mvEl.loaded) onMvReady();

      mvEl.addEventListener("ar-status", (ev) => {
        const st = ev.detail && ev.detail.status;
        if (st === "session-started") {
          tipEl.textContent = "Kamera AR aktif! Gerakkan HP perlahan ke lantai atau meja yang terang.";
        } else if (st === "object-placed") {
          tipEl.textContent = "Cakra sudah menempel di lantai! Cubit 2 jari untuk ubah ukuran atau geser untuk memutar.";
        } else if (st === "failed") {
          showPlatformArHint();
        }
      });

      mvHost.appendChild(mvEl);
      state.mvMounted = true;
      return mvEl;
    }

    /* Event Handlers — 100% SINKRON agar transient user gesture untuk WebXR & iOS Quick Look tetap terjaga */
    launchBtn.addEventListener("click", () => {
      if (!mvEl) {
        tipEl.textContent = "Figurin 3D masih disiapkan, tunggu sebentar lalu ketuk lagi ya.";
        ensureModelViewerMounted();
        return;
      }
      if (mvEl.canActivateAR) {
        tipEl.textContent = platform.isAndroid
          ? "Membuka kamera AR Chrome (WebXR)… arahkan kamera ke lantai atau meja yang terang."
          : "Membuka AR Quick Look… arahkan kamera ke lantai atau meja.";
        try {
          const maybePromise = mvEl.activateAR();
          if (maybePromise && typeof maybePromise.catch === "function") {
            maybePromise.catch(() => showPlatformArHint());
          }
        } catch (e) {
          showPlatformArHint();
        }
        if (window.trackEvent) window.trackEvent("ar_cakra_native_launch");
        return;
      }
      /* Di HP Android tanpa ARCore (Realme 8, Oppo A, Vivo Y, Redmi): langsung luncurkan 8th Wall 6-DoF SLAM! */
      showPlatformArHint();
    });

    recenterBtn.addEventListener("click", () => {
      if (state.slamActive && state.slamSession) {
        state.slamSession.recenter();
        if (window.UMSfx) window.UMSfx.pop();
      }
    });

    flipBtn.addEventListener("click", async () => {
      if (!state.camActive) return;
      state.facing = state.facing === "environment" ? "user" : "environment";
      try {
        await startCameraStream(state.facing);
      } catch (e) {
        state.facing = state.facing === "environment" ? "user" : "environment";
      }
      if (window.UMSfx) window.UMSfx.pop();
    });

    camResetBtn.addEventListener("click", () => {
      if (state.slamActive && state.slamSession) {
        state.slamSession.resetScale();
        if (window.UMSfx) window.UMSfx.pop();
        return;
      }
      state.tx = 0;
      state.ty = 36;
      state.scale = 0.88;
      applyStageTransform();
      if (mvEl) {
        if (typeof mvEl.resetTurntableRotation === "function") mvEl.resetTurntableRotation(0);
        mvEl.cameraOrbit = "8deg 78deg 126%";
        mvEl.fieldOfView = "auto";
      }
      if (window.UMSfx) window.UMSfx.pop();
    });

    moveBtn.addEventListener("click", () => {
      if (!state.camActive) return;
      state.moveMode = !state.moveMode;
      camDragLayer.hidden = !state.moveMode;
      stageEl.classList.toggle("is-move-mode", state.moveMode);
      moveBtn.classList.toggle("is-active", state.moveMode);
      moveBtn.setAttribute("aria-pressed", String(state.moveMode));
      moveBtn.textContent = state.moveMode ? "Putar 360°" : "Geser Posisi";
      if (camHint) {
        camHint.textContent = state.moveMode
          ? "Seret 1 jari untuk geser Cakra · Cubit 2 jari untuk besar/kecilkan"
          : "Geser Cakra untuk putar 360° · Ketuk Geser Posisi untuk pindah & ubah ukuran";
      }
      if (window.UMSfx) window.UMSfx.pop();
    });

    camExitBtn.addEventListener("click", () => {
      exitCameraMode();
      if (window.UMSfx) window.UMSfx.pop();
    });

    shutterBtn.addEventListener("click", captureCameraSnapshot);
    snapClose.addEventListener("click", clearSnap);
    snapShare.addEventListener("click", async () => {
      if (!state.snapBlob || typeof navigator.share !== "function") return;
      try {
        const mime = state.snapBlob.type || "image/png";
        const ext = mime.includes("jpeg") ? "jpg" : "png";
        const file = new File([state.snapBlob], `cakra-um-ar.${ext}`, { type: mime });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: "Maskot Cakra UM 3D" });
        }
      } catch (e) {}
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

    resetBtn.addEventListener("click", () => {
      if (!mvEl) return;
      if (typeof mvEl.resetTurntableRotation === "function") mvEl.resetTurntableRotation(0);
      mvEl.cameraOrbit = "10deg 80deg 122%";
      mvEl.fieldOfView = "auto";
      if (window.UMSfx) window.UMSfx.pop();
    });

    dlg.addEventListener("click", (e) => {
      if (e.target.closest("[data-ar-close]")) {
        closeArDialog();
      }
    });

    async function openArCakra() {
      if (window.UMOffline && !window.UMOffline.requireOnline("Cakra 3D & AR")) return;
      if (window.UMSfx) window.UMSfx.pop();
      scrim.hidden = false;
      if (!dlg.open) {
        if (typeof dlg.show === "function") dlg.show();
        else dlg.setAttribute("open", "");
      }
      probeAndroidWebXR();
      await ensureModelViewerMounted();
      if (window.trackEvent) window.trackEvent("ar_cakra_open");
    }

    window.openArCakra = openArCakra;
    teaser.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-ar]")) openArCakra();
    });

    /* Deep link #ar-cakra atau ?open=ar */
    const shouldAutoOpen =
      location.hash === "#ar-cakra" ||
      new URLSearchParams(location.search).get("open") === "ar";
    if (shouldAutoOpen) {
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
