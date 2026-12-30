/* ============================================================================
   ar-cakra.js — Studio 3D & Augmented Reality (AR) Maskot Cakra UM
   100% gratis (Rp0 selamanya, tanpa server/kredit):
   - Model 3D PBR statis bersih (uint16, 0 degenerate tris, 0 orphans): assets/models/cakra-3d-v10.glb
   - Arsitektur AR 3-Tingkat Otomatis (bebas crash Google Scene Viewer):
       1. iPhone/iPad (Safari): Apple AR Quick Look (konversi USDZ otomatis)
       2. Android ber-ARCore (Chrome): WebXR langsung di dalam Chrome
       3. Android tanpa ARCore (Realme 8, Oppo A, Vivo Y, Redmi, Infinix, dll.):
          Kamera AR Ringan universal (kamera belakang/depan live + Cakra 3D transparan,
          putar 360°, geser posisi & skala 2 jari, balik kamera, dan tombol foto PNG)
   ============================================================================ */
(function () {
  "use strict";

  const MODEL_URL = "assets/models/cakra-3d-v10.glb";
  const POSTER_URL = "assets/img/cakra-3d-poster.webp";
  const MV_CDN = "https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js";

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
      facing: "environment", /* environment | user */
      stream: null,
      moveMode: false, /* false = putar 360°, true = geser posisi & cubit ukuran */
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
      stopCameraStream();
      clearSnap();
      state.camActive = false;
      state.moveMode = false;
      state.tx = 0;
      state.ty = 0;
      state.scale = 1;
      applyStageTransform();
      dlg.classList.remove("is-cam-ar");
      stageEl.classList.remove("is-cam-live", "is-cam-mirror", "is-move-mode");
      if (camHud) camHud.hidden = true;
      if (camDragLayer) camDragLayer.hidden = true;
      if (camShadow) camShadow.hidden = true;
      if (moveBtn) {
        moveBtn.classList.remove("is-active");
        moveBtn.setAttribute("aria-pressed", "false");
        moveBtn.textContent = "Geser Posisi";
      }
    }

    function closeArDialog() {
      if (state.camActive) exitCameraMode();
      scrim.hidden = true;
      if (dlg.open) dlg.close();
    }

    scrim.addEventListener("click", closeArDialog);
    dlg.addEventListener("close", () => {
      if (state.camActive) exitCameraMode();
      scrim.hidden = true;
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && dlg.open) {
        e.preventDefault();
        if (state.camActive) exitCameraMode();
        else closeArDialog();
      }
    });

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
            <p>Putar figurin 3D Cakra 360° dan hadirkan langsung di mejamu lewat AR Quick Look di iPhone maupun AR &amp; Kamera AR Ringan di semua HP Android!</p>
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

    const ctaNoteText = platform.isAndroid
      ? "Otomatis menyesuaikan HP Android kamu: pakai AR Chrome (WebXR) jika mendukung ARCore, atau Kamera AR Ringan untuk semua tipe HP Android (Realme, Oppo, Vivo, Redmi, dll.)."
      : platform.isIOS
        ? "Menempel langsung ke lantai atau meja lewat Apple AR Quick Look di Safari iPhone & iPad."
        : "Berjalan di semua HP: Apple AR Quick Look (iPhone) serta WebXR / Kamera AR Ringan (semua HP Android).";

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
              <video class="ar-cam-video" id="ar-cam-video" playsinline autoplay muted></video>
              <div class="ar-cam-xform" id="ar-cam-xform">
                <div class="ar-cam-shadow" id="ar-cam-shadow" hidden aria-hidden="true"></div>
                <div class="ar-mv-host" id="ar-mv-host">
                  <img class="ar-fallback-poster" src="${POSTER_URL}" alt="Memuat model 3D Cakra UM">
                </div>
              </div>
              <div class="ar-cam-drag" id="ar-cam-drag" hidden aria-label="Seret 1 jari untuk pindah posisi, cubit 2 jari untuk ubah ukuran Cakra"></div>

              <div class="ar-cam-hud" id="ar-cam-hud" hidden>
                <div class="ar-cam-top">
                  <div class="ar-cam-top__left">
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
    const camVideo = $("#ar-cam-video", dlg);
    const camXform = $("#ar-cam-xform", dlg);
    const camShadow = $("#ar-cam-shadow", dlg);
    const camDragLayer = $("#ar-cam-drag", dlg);
    const camHud = $("#ar-cam-hud", dlg);
    const camHint = $("#ar-cam-hint", dlg);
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

    /* Deteksi real-time WebXR di Android (info saja — tombol AR otomatis memilih WebXR atau Kamera AR Ringan) */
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
          : "Mode Kamera AR Ringan siap untuk HP Android ini! Ketuk tombol di atas untuk langsung memunculkan Cakra 3D lewat kamera (bisa putar, geser posisi, & foto).";
      }
    }

    /* Kamera AR Ringan Universal untuk semua HP Android tanpa ARCore (Realme 8, Oppo A, Vivo Y, Redmi, dll.) */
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
        /* Fallback universal tanpa constraint resolusi/facing jika driver multi-kamera menolak */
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
        if (window.notifyCakra) window.notifyCakra("Izinkan kamera atau buka lewat Google Chrome untuk Kamera AR Ringan!");
        return;
      }

      state.camActive = true;
      state.moveMode = false;
      state.tx = 0;
      state.ty = 36; /* Posisi natural agak bawah di lantai/meja */
      state.scale = 0.88;
      dlg.classList.add("is-cam-ar");
      stageEl.classList.add("is-cam-live");
      stageEl.classList.remove("is-move-mode");
      camHud.hidden = false;
      camDragLayer.hidden = true;
      camShadow.hidden = false;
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
        enterCameraArFallback();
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

    /* Touch Drag (1 jari) + Pinch Scale (2 jari) untuk mode Geser Posisi di Kamera AR Ringan */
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

    /* Ambil Foto Kamera + Cakra 3D Statis (tanpa watermark, komposit akurat via mvEl.toBlob) */
    async function captureCameraSnapshot() {
      if (!state.camActive || !mvEl) return;
      shutterBtn.disabled = true;
      try {
        const sRect = stageEl.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cw = Math.max(360, Math.round(sRect.width * dpr));
        const ch = Math.max(480, Math.round(sRect.height * dpr));
        const canvas = document.createElement("canvas");
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext("2d");

        /* 1. Gambar frame kamera sesuai object-fit: cover */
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

        /* 2. Gambar bayangan kontak lembut di bawah sepatu Cakra */
        const shRect = camShadow.getBoundingClientRect();
        if (shRect.width > 0 && shRect.height > 0) {
          const cx = ((shRect.left - sRect.left) + shRect.width * 0.5) * dpr;
          const cy = ((shRect.top - sRect.top) + shRect.height * 0.5) * dpr;
          const rx = (shRect.width * 0.5) * dpr;
          const ry = (shRect.height * 0.5) * dpr;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(1, ry / Math.max(1, rx));
          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
          grad.addColorStop(0, "rgba(0, 0, 0, 0.44)");
          grad.addColorStop(0.65, "rgba(0, 0, 0, 0.18)");
          grad.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        /* 3. Gambar Cakra 3D transparan di posisi & skala akurat */
        const mvBlob = await mvEl.toBlob({ idealAspect: false });
        const mvRect = mvHost.getBoundingClientRect();
        const dx = (mvRect.left - sRect.left) * dpr;
        const dy = (mvRect.top - sRect.top) * dpr;
        const dw = mvRect.width * dpr;
        const dh = mvRect.height * dpr;

        const imgUrl = URL.createObjectURL(mvBlob);
        try {
          const img = await new Promise((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = reject;
            el.src = imgUrl;
          });
          ctx.drawImage(img, dx, dy, dw, dh);
        } finally {
          URL.revokeObjectURL(imgUrl);
        }

        const outBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
        if (!outBlob) throw new Error("Gagal membuat foto");
        clearSnap();
        state.snapBlob = outBlob;
        state.snapUrl = URL.createObjectURL(outBlob);
        snapThumb.src = state.snapUrl;
        snapDl.href = state.snapUrl;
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
      /* WebXR (Android ber-ARCore) + Apple AR Quick Look (iPhone/iPad); Android non-ARCore jatuh mulus ke Kamera AR Ringan */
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
      /* Di HP Android tanpa ARCore (mis. Realme 8, Oppo A, Vivo Y, Redmi): langsung buka Kamera AR Ringan! */
      showPlatformArHint();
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
        const file = new File([state.snapBlob], "cakra-um-ar.png", { type: "image/png" });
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
