/* ============================================================================
   ar-cakra.js — Studio 3D & Augmented Reality (AR) Maskot Cakra UM
   100% gratis (Rp0 selamanya, tanpa server/kredit):
   - Model 3D PBR statis bersih (uint16, 0 degenerate tris, 0 orphans): assets/models/cakra-3d-v10.glb
   - Putar 360°, zoom, reset sudut
   - AR Dunia Nyata:
       * Android (Chrome + ARCore): WebXR langsung di dalam Chrome (bebas crash Google App)
       * Android (dari WA/IG Chrome Custom Tab / non-WebXR): tombol 1 ketuk "Buka di Google Chrome"
         + tautan cadangan Google Scene Viewer
       * iPhone/iPad: Apple AR Quick Look (konversi USDZ otomatis di browser)
       * Non-top-layer dialog (.show() + .ar-scrim) agar WebXR Android tidak konflik Top Layer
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
    const isFirefox = /Firefox|FxiOS/i.test(ua);
    const isInAppWebView = /FBAN|FBAV|Instagram|Line\/|MicroMessenger|;\s*wv\)/i.test(ua);
    return { isAndroid, isIOS, isFirefox, isInAppWebView };
  }

  function buildSceneViewerUrls(platform) {
    const absModel = new URL(MODEL_URL, window.location.href).href;
    const baseQuery =
      `file=${encodeURIComponent(absModel)}` +
      `&mode=ar_preferred` +
      `&title=${encodeURIComponent("Maskot Cakra UM")}`;
    const httpsUrl = `https://arvr.google.com/scene-viewer/1.0?${baseQuery}`;
    const intentUrl =
      `intent://arvr.google.com/scene-viewer/1.0?${baseQuery}` +
      `#Intent;scheme=https;package=com.google.android.googlequicksearchbox;` +
      `action=android.intent.action.VIEW;` +
      `S.browser_fallback_url=${encodeURIComponent(httpsUrl)};end;`;
    return {
      httpsUrl,
      intentUrl,
      preferredUrl: (platform.isFirefox || platform.isInAppWebView) ? httpsUrl : intentUrl,
    };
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
    const svUrls = buildSceneViewerUrls(platform);
    const chromeHandoffUrl = buildOpenInChromeUrl();

    const state = {
      autoRotate: false,
      mvMounted: false,
      hasWebXR: false,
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

    function closeArDialog() {
      scrim.hidden = true;
      if (dlg.open) dlg.close();
    }

    scrim.addEventListener("click", closeArDialog);
    dlg.addEventListener("close", () => {
      scrim.hidden = true;
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && dlg.open) {
        e.preventDefault();
        closeArDialog();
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
            <p>Putar figurin 3D Cakra 360° dan hadirkan langsung di lantai atau mejamu lewat AR Quick Look di iPhone maupun AR Chrome di Android!</p>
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
      ? "Jika dibuka dari WA/IG (ada tombol × di kiri atas) atau muncul 'Google keeps stopping', ketuk Buka di Google Chrome di atas agar AR berjalan di Chrome tanpa aplikasi Google. Pastikan Google Play Services for AR terpasang."
      : platform.isIOS
        ? "Menempel langsung ke lantai atau meja lewat Apple AR Quick Look di Safari iPhone & iPad."
        : "Menempel langsung ke lantai atau meja lewat Apple AR Quick Look (iPhone) dan AR Chrome (Android).";

    /* 2. Build Modal Dialog 3D & AR Cakra (ringkas: panggung 3D murni + tombol AR + Putar/Reset) */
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
              <div class="ar-mv-host" id="ar-mv-host">
                <img class="ar-fallback-poster" src="${POSTER_URL}" alt="Memuat model 3D Cakra UM">
              </div>
            </div>
            <p class="ar-tip" id="ar-tip" role="status" aria-live="polite">Geser untuk memutar Cakra 360° · Cubit atau scroll untuk perbesar.</p>
          </div>

          <div class="ar-controls">
            <div class="ar-cta-stack">
              <button type="button" class="btn btn--primary ar-big-btn" id="ar-launch-btn">
                Lihat di Dunia Nyata (AR)
              </button>
              <a class="ar-android-alt" id="ar-chrome-handoff" href="${esc(chromeHandoffUrl)}" rel="noopener"${platform.isAndroid ? "" : " hidden"}>
                Buka di Google Chrome (untuk AR WebXR) ↗
              </a>
              <p class="ar-cta-note" id="ar-cta-note">${esc(ctaNoteText)}</p>
              <a class="ar-sv-sublink" id="ar-android-sv" href="${esc(svUrls.preferredUrl)}" rel="noopener"${platform.isAndroid ? "" : " hidden"}>
                Atau coba Google Scene Viewer ↗
              </a>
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

    const mvHost = $("#ar-mv-host", dlg);
    const tipEl = $("#ar-tip", dlg);
    const ctaNoteEl = $("#ar-cta-note", dlg);
    const launchBtn = $("#ar-launch-btn", dlg);
    const chromeHandoffLink = $("#ar-chrome-handoff", dlg);
    const androidSvLink = $("#ar-android-sv", dlg);
    const rotBtn = $("#ar-rot-btn", dlg);
    const resetBtn = $("#ar-reset-btn", dlg);

    let mvEl = null;

    /* Deteksi real-time WebXR di Android: jika Chrome penuh + ARCore sudah siap WebXR,
       sembunyikan tombol pengalihan Chrome & Scene Viewer agar tampilan makin ringkas! */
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
      if (state.hasWebXR) {
        if (chromeHandoffLink) chromeHandoffLink.hidden = true;
        if (androidSvLink) androidSvLink.hidden = true;
        if (ctaNoteEl) {
          ctaNoteEl.textContent = "AR Chrome (WebXR) siap! Cakra menempel langsung di lantai atau meja tanpa membuka aplikasi Google.";
        }
      } else {
        if (chromeHandoffLink) chromeHandoffLink.hidden = false;
        if (androidSvLink) androidSvLink.hidden = false;
      }
    }

    function showPlatformArHint() {
      if (platform.isAndroid) {
        if (chromeHandoffLink) {
          chromeHandoffLink.hidden = false;
          chromeHandoffLink.classList.add("is-highlight");
        }
        if (androidSvLink) androidSvLink.hidden = false;
        tipEl.textContent = "AR belum aktif di browser ini. Ketuk Buka di Google Chrome di atas (atau pasang/update Google Play Services for AR di Play Store).";
        if (window.notifyCakra) window.notifyCakra("Ketuk 'Buka di Google Chrome' agar AR berjalan lancar lewat WebXR!");
        return;
      }
      if (platform.isIOS) {
        tipEl.textContent = "AR Quick Look butuh Safari di iPhone/iPad. Jika membuka dari aplikasi (WA/IG), ketuk ikon buka di Safari ya.";
        if (window.notifyCakra) window.notifyCakra("Buka halaman ini di Safari iPhone untuk melihat Cakra lewat AR Quick Look!");
        return;
      }
      tipEl.textContent = "AR dunia nyata berjalan di HP (iPhone & Android). Di komputer kamu tetap bisa putar & zoom Cakra 3D 360°!";
      if (window.notifyCakra) window.notifyCakra("Buka halaman ini di iPhone atau Android untuk melihat Cakra di ruang nyata!");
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
      /* Urutan resmi Google <model-viewer>: WebXR (Chrome Android) -> Scene Viewer (Android fallback) -> Quick Look (iPhone/iPad) */
      mvEl.setAttribute("ar-modes", "webxr scene-viewer quick-look");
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
      /* Sembunyikan tombol AR bawaan model-viewer karena kita pakai CTA terpadu sendiri */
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

    /* Event Handlers — 100% SINKRON agar transient user gesture untuk WebXR, Scene Viewer intent://, & iOS Quick Look tidak hilang! */
    launchBtn.addEventListener("click", () => {
      if (!mvEl) {
        tipEl.textContent = "Figurin 3D masih disiapkan, tunggu sebentar lalu ketuk lagi ya.";
        ensureModelViewerMounted();
        return;
      }
      if (mvEl.canActivateAR) {
        tipEl.textContent = platform.isAndroid
          ? (state.hasWebXR
            ? "Membuka kamera AR Chrome (WebXR)… arahkan kamera ke lantai atau meja."
            : "Membuka AR Android… jika muncul 'Google keeps stopping', ketuk Buka di Google Chrome di bawah.")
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
      if (platform.isAndroid && chromeHandoffLink) {
        tipEl.textContent = "Mengalihkan ke Google Chrome untuk AR WebXR…";
        chromeHandoffLink.click();
        if (window.trackEvent) window.trackEvent("ar_cakra_android_chrome_handoff");
        return;
      }
      showPlatformArHint();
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
        /* Gunakan .show() (bukan .showModal()) agar bebas konflik Top Layer dengan WebXR Android */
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

    /* Deep link #ar-cakra atau ?open=ar (dari tombol Buka di Google Chrome Android) */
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
