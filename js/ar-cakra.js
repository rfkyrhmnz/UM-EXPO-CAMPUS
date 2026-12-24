/* ============================================================================
   ar-cakra.js — Studio 3D & Augmented Reality (AR) Maskot Cakra UM
   100% gratis (Rp0 selamanya, tanpa server/kredit):
   - Model 3D PBR + animasi melambai: assets/models/cakra-3d.glb
   - Putar 360°, zoom, ganti latar studio, sapaan interaktif Cakra 2027
   - AR Dunia Nyata lewat Apple AR Quick Look (iPhone) & Google Scene Viewer/WebXR (Android)
   - Mode Kamera Live "Foto Bareng Cakra 3D" (berfungsi di HP maupun webcam laptop)
   ============================================================================ */
(function () {
  "use strict";

  const MODEL_URL = "assets/models/cakra-3d.glb?v=20261224d";
  const POSTER_URL = "assets/img/cakra-3d-poster.webp";
  const MV_CDN = "https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js";
  const SITE_AR_URL = "https://um-expo-campus.vercel.app/#ar-cakra";

  const QUOTES = {
    sapa: [
      "Halo calon Maba UM 2027! Putar aku 360° atau hadirkan aku langsung di mejamu pakai AR ya!",
      "Hai pejuang PTN 2027! Cakra siap nemenin persiapanmu menembus Universitas Negeri Malang!",
    ],
    semangat: [
      "Bismillah SNBP, SNBT, atau Mandiri 2027 lolos prodi impianmu di UM! Semangat terus ya!",
      "Jangan ragu pilih UM! 10 fakultas, 80 prodi, dan akreditasi Unggul siap jadi rumah belajarmu!",
    ],
    fakta: [
      "Fun fact: UM berdiri sejak 1954 dan dijuluki The Learning University dengan 3 kampus di Malang & Blitar!",
      "Di UM tersedia puluhan UKM aktif, fasilitas Graha Cakrawala, sampai peluang exchange ke luar negeri!",
    ],
  };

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
      animPlaying: true,
      autoRotate: true,
      theme: "navy",       /* navy | light | gold */
      camOn: false,
      camFacing: "environment",
      camStream: null,
      lastBlob: null,
      quoteIdx: 0,
      mvMounted: false,
    };

    /* 1. Render Teaser Card (senada dengan KTM Virtual & Foto Almet AI) */
    function renderTeaser() {
      const nm = getVisitorName();
      const headline = nm
        ? `Hadirkan Cakra 3D di Mejamu, ${esc(nm)}!`
        : "Hadirkan Maskot Cakra 3D di Mejamu!";
      teaser.innerHTML = `
        <div class="ar-teaser__inner">
          <div class="ar-teaser__copy">
            <h3>${headline}</h3>
            <p>Putar figurin 3D Cakra 360°, munculkan langsung di atas meja atau kamarmu lewat AR iPhone &amp; Android, atau foto bareng lewat kamera live!</p>
            <div class="ar-teaser__actions">
              <button type="button" class="btn btn--primary" data-open-ar>Buka Cakra 3D &amp; AR →</button>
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
          <p class="ar-dlg__sub">Geser untuk memutar 360°, cubit untuk zoom, atau tampilkan langsung di ruang nyata</p>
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
                Halo calon Maba UM 2027! Putar aku 360° atau hadirkan di mejamu pakai AR ya!
              </div>
              <div class="ar-stage-bar" id="ar-cam-bar" hidden>
                <button type="button" class="btn btn--accent" id="ar-snap-btn">Jepret Foto</button>
                <button type="button" class="btn btn--glass" id="ar-flip-btn">Balik Kamera</button>
                <button type="button" class="btn btn--glass" id="ar-cam-stop">Tutup</button>
              </div>
            </div>
            <p class="ar-tip" id="ar-tip" role="status" aria-live="polite">Geser jari/mouse untuk memutar Cakra 360° · Scroll atau cubit untuk perbesar.</p>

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
                Lihat di Dunia Nyata (AR) ✦
              </button>
              <button type="button" class="btn btn--secondary ar-big-btn" id="ar-cam-btn">
                Mode Kamera Live (Foto Bareng Cakra)
              </button>
            </div>

            <div class="ar-qr-card" id="ar-qr-card" hidden>
              <div class="ar-qr-card__img">
                <img id="ar-qr-img" alt="QR Code buka AR Cakra UM di HP" width="112" height="112">
              </div>
              <div class="ar-qr-card__txt">
                <strong>Buka AR di HP-mu!</strong>
                <p>AR dunia nyata (Quick Look / Scene Viewer) berjalan di iPhone &amp; Android. Scan QR ini lewat kamera HP, atau pakai <em>Mode Kamera Live</em> di laptop ini.</p>
              </div>
            </div>

            <div class="ar-field">
              <span class="ar-lbl">Kontrol 3D Cepat</span>
              <div class="ar-toggles">
                <button type="button" class="ar-chip is-active" id="ar-anim-btn" aria-pressed="true">Animasi Ceria</button>
                <button type="button" class="ar-chip is-active" id="ar-rot-btn" aria-pressed="true">Putar 360°</button>
                <button type="button" class="ar-chip" id="ar-reset-btn">Reset Sudut</button>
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
    const camBar = $("#ar-cam-bar", dlg);
    const snapBtn = $("#ar-snap-btn", dlg);
    const flipBtn = $("#ar-flip-btn", dlg);
    const camStopBtn = $("#ar-cam-stop", dlg);
    const snapBar = $("#ar-snap-bar", dlg);
    const snapThumb = $("#ar-snap-thumb", dlg);
    const dlBtn = $("#ar-dl-btn", dlg);
    const shareBtn = $("#ar-share-btn", dlg);
    const qrCard = $("#ar-qr-card", dlg);
    const qrImg = $("#ar-qr-img", dlg);
    const animBtn = $("#ar-anim-btn", dlg);
    const rotBtn = $("#ar-rot-btn", dlg);
    const resetBtn = $("#ar-reset-btn", dlg);

    let mvEl = null;

    function getQRUrl() {
      return `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=6&color=081838&bgcolor=ffffff&data=${encodeURIComponent(SITE_AR_URL)}`;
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
      mvEl.setAttribute("auto-rotate", "");
      mvEl.setAttribute("rotation-per-second", "22deg");
      mvEl.setAttribute("autoplay", "");
      mvEl.setAttribute("shadow-intensity", "0.85");
      mvEl.setAttribute("shadow-softness", "0.75");
      mvEl.setAttribute("exposure", "1.06");
      mvEl.setAttribute("environment-image", "neutral");
      mvEl.setAttribute("camera-orbit", "12deg 80deg 114%");
      mvEl.setAttribute("min-camera-orbit", "auto 25deg 72%");
      mvEl.setAttribute("max-camera-orbit", "auto 115deg 185%");
      /* Sembunyikan tombol AR bawaan model-viewer karena kita pakai CTA terpadu sendiri */
      const hiddenSlot = document.createElement("span");
      hiddenSlot.setAttribute("slot", "ar-button");
      hiddenSlot.hidden = true;
      mvEl.appendChild(hiddenSlot);

      mvEl.addEventListener("load", () => {
        tipEl.textContent = "Cakra 3D siap! Geser untuk memutar 360° atau klik Lihat di Dunia Nyata (AR).";
        if (window.UMSfx) window.UMSfx.pop();
      });
      mvEl.addEventListener("ar-status", (ev) => {
        if (ev.detail && ev.detail.status === "failed") {
          showDesktopQRHint();
        }
      });

      mvHost.appendChild(mvEl);
      state.mvMounted = true;
      return mvEl;
    }

    function showDesktopQRHint() {
      if (!qrImg.src) qrImg.src = getQRUrl();
      qrCard.hidden = false;
      tipEl.textContent = "Scan QR di samping pakai kamera HP untuk AR ruang nyata, atau coba Mode Kamera Live!";
    }

    function stopCamera() {
      if (state.camStream) {
        state.camStream.getTracks().forEach((t) => t.stop());
        state.camStream = null;
      }
      camVideo.srcObject = null;
      camVideo.hidden = true;
      camBar.hidden = true;
      stageEl.classList.remove("is-cam");
      state.camOn = false;
      camBtn.textContent = "Mode Kamera Live (Foto Bareng Cakra)";
    }

    async function startCamera(facing) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        tipEl.textContent = "Kamera browser tidak tersedia di perangkat ini.";
        return;
      }
      stopCamera();
      state.camFacing = facing || state.camFacing;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: state.camFacing }, width: { ideal: 1080 }, height: { ideal: 1440 } },
          audio: false,
        });
        state.camStream = stream;
        camVideo.srcObject = stream;
        camVideo.hidden = false;
        camVideo.classList.toggle("is-mirror", state.camFacing === "user");
        camBar.hidden = false;
        stageEl.classList.add("is-cam");
        state.camOn = true;
        camBtn.textContent = "Matikan Kamera Live";
        tipEl.textContent = "Arahkan kamera, putar/zoom Cakra 3D sesuai selera, lalu klik Jepret Foto!";
        if (mvEl) {
          mvEl.removeAttribute("auto-rotate");
          state.autoRotate = false;
          rotBtn.classList.remove("is-active");
          rotBtn.setAttribute("aria-pressed", "false");
        }
      } catch (err) {
        /* Fallback jika kamera belakang tidak tersedia (misalnya webcam laptop) */
        if (state.camFacing === "environment") {
          startCamera("user");
          return;
        }
        tipEl.textContent = "Izin kamera ditolak atau kamera sedang dipakai aplikasi lain.";
      }
    }

    async function captureLivePhoto() {
      if (!mvEl || !state.camOn || !camVideo.videoWidth) return;
      snapBtn.disabled = true;
      snapBtn.textContent = "Menjepret…";
      try {
        const W = 1080, H = 1350;
        const c = document.createElement("canvas");
        c.width = W; c.height = H;
        const ctx = c.getContext("2d");

        /* 1. Gambar frame kamera live (cover 4:5) */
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
        const padX = 28, padY = 14, bw = 420, bh = 54;
        const bx = (W - bw) / 2, by = H - bh - 34;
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
        tipEl.textContent = "Berhasil dijepret! Kamu bisa langsung Unduh PNG atau Bagikan.";
        if (window.UMSfx) window.UMSfx.star();
        if (window.trackEvent) window.trackEvent("ar_cakra_snap");
      } catch (e) {
        tipEl.textContent = "Gagal mengambil foto dari kamera live. Coba klik Jepret sekali lagi ya.";
      } finally {
        snapBtn.disabled = false;
        snapBtn.textContent = "Jepret Foto";
      }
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
        showDesktopQRHint();
      }
    });

    camBtn.addEventListener("click", async () => {
      await ensureModelViewerMounted();
      if (state.camOn) {
        stopCamera();
        tipEl.textContent = "Kamera live dimatikan. Geser Cakra 3D untuk memutar 360°.";
      } else {
        qrCard.hidden = true;
        startCamera("environment");
      }
    });

    flipBtn.addEventListener("click", () => {
      const next = state.camFacing === "environment" ? "user" : "environment";
      startCamera(next);
    });
    camStopBtn.addEventListener("click", () => {
      stopCamera();
      tipEl.textContent = "Kamera live dimatikan.";
    });
    snapBtn.addEventListener("click", captureLivePhoto);

    dlBtn.addEventListener("click", () => {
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
    });

    shareBtn.addEventListener("click", () => {
      if (!state.lastBlob || !window.openShareSheet) return;
      window.openShareSheet({
        title: "Bagikan Foto Bareng Cakra 3D UM",
        filename: "foto-bareng-cakra-3d-um.png",
        blob: state.lastBlob,
        caption: "Seru banget! Aku barusan hadirin Maskot Cakra 3D Universitas Negeri Malang lewat AR. Yuk coba juga & kenalan sama 80 prodi UM di:\nhttps://um-expo-campus.vercel.app/#ar-cakra",
        url: SITE_AR_URL,
      });
    });

    animBtn.addEventListener("click", () => {
      if (!mvEl) return;
      state.animPlaying = !state.animPlaying;
      if (state.animPlaying) mvEl.play();
      else mvEl.pause();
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

    resetBtn.addEventListener("click", () => {
      if (!mvEl) return;
      mvEl.cameraOrbit = "12deg 80deg 114%";
      mvEl.fieldOfView = "auto";
      if (window.UMSfx) window.UMSfx.pop();
    });

    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.closest("[data-ar-close]")) {
        stopCamera();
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
        if (nm && key === "sapa") line = `Halo ${nm}! Putar aku 360° atau hadirkan aku langsung di mejamu pakai AR ya!`;
        setBubble(line);
        if (window.UMSfx) window.UMSfx.star();
      }
    });

    dlg.addEventListener("close", stopCamera);

    async function openArCakra() {
      if (window.UMSfx) window.UMSfx.pop();
      const nm = getVisitorName();
      if (nm) setBubble(`Halo ${nm}! Putar aku 360° atau hadirkan langsung di mejamu lewat AR ya!`);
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
