/* UM Expo PWA Controller: Eager SW Registration, Offline Feature Gate & Discreet Install */
(function () {
  "use strict";

  var isLocal =
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1";
  var canRegister =
    "serviceWorker" in navigator &&
    (location.protocol === "https:" || isLocal);

  if (canRegister) {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then(function (reg) {
        if (reg && typeof reg.update === "function") reg.update().catch(function () {});
      })
      .catch(function () {});
  }

  function isOffline() {
    return navigator.onLine === false;
  }

  var toastTimer = null;
  function showNetToast(msg) {
    var toast = document.getElementById("cakra-toast");
    var txt = document.getElementById("cakra-toast-txt");
    if (!toast || !txt) return;
    txt.textContent = msg;
    toast.hidden = false;
    try {
      if (typeof toast.showPopover === "function" && !toast.matches(":popover-open")) {
        toast.showPopover();
      }
    } catch (_) {}
    toast.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("is-show");
      setTimeout(function () {
        try {
          if (typeof toast.hidePopover === "function" && toast.matches(":popover-open")) {
            toast.hidePopover();
          }
        } catch (_) {}
        toast.hidden = true;
      }, 260);
    }, 4200);
  }

  function requireOnline(featureName) {
    if (!isOffline()) return true;
    var label = featureName || "Fitur ini";
    showNetToast(label + " terkunci saat offline — sambungkan internet untuk membukanya!");
    if (window.UMSfx && typeof window.UMSfx.tap === "function") {
      try { window.UMSfx.tap(); } catch (_) {}
    }
    return false;
  }

  function ensureOfflinePill() {
    if (!document.body) return null;
    var pill = document.getElementById("offline-mode-pill");
    if (!pill) {
      pill = document.createElement("div");
      pill.id = "offline-mode-pill";
      pill.className = "offline-pill";
      pill.setAttribute("role", "status");
      pill.setAttribute("aria-live", "polite");
      pill.innerHTML =
        '<span class="offline-pill__dot" aria-hidden="true"></span>' +
        '<span><strong>Mode Offline</strong> · AR, unduh &amp; bagikan aktif saat online</span>';
      document.body.appendChild(pill);
    }
    pill.hidden = !isOffline();
    return pill;
  }

  function syncNetState(notify) {
    var off = isOffline();
    document.documentElement.classList.toggle("is-offline", off);
    ensureOfflinePill();
    window.dispatchEvent(new CustomEvent("um:net-change", { detail: { offline: off } }));
    if (notify) {
      if (off) {
        showNetToast("Mode offline aktif — 80 prodi, Quiz & UKT tetap jalan. AR, unduh & bagikan dikunci dulu.");
      } else {
        showNetToast("Koneksi kembali online — AR, unduh & bagikan aktif kembali!");
      }
    }
  }

  window.UMOffline = {
    isOffline: isOffline,
    requireOnline: requireOnline,
    sync: function () { syncNetState(false); }
  };

  /* Apply class immediately before first paint if opened already offline */
  document.documentElement.classList.toggle("is-offline", isOffline());

  /* iOS Safari Viewport & Gesture Lock:
     - Mencegah double-tap zoom & 2-jari pinch zoom di halaman (kecuali di 3D/AR Cakra, Cropper KTM, & Lightbox)
     - Mencegah halaman bergeser horizontal sendiri di iOS Safari (rubber-band / keyboard dismiss drift) */
  (function initIOSViewportLock() {
    var ZOOM_EXEMPT = ".ar-stage, model-viewer, .ktm-cropper__box, #lightbox-dialog";
    var CLICKABLE = "button, a, input, select, textarea, label, summary, [role='button'], [role='tab'], .opt, .fac, .spot, .ukm-row__sum, .bottom-nav, .topbar";

    function isZoomExempt(target) {
      return !!(target && target.closest && target.closest(ZOOM_EXEMPT));
    }

    /* 1. Blokir Safari proprietary pinch/gesture zoom di luar AR/Cropper */
    ["gesturestart", "gesturechange", "gestureend"].forEach(function (evName) {
      document.addEventListener(
        evName,
        function (e) {
          if (!isZoomExempt(e.target)) e.preventDefault();
        },
        { passive: false }
      );
    });

    /* 2. Blokir multi-touch pinch zoom (2+ jari) di luar AR/Cropper/Lightbox */
    document.addEventListener(
      "touchmove",
      function (e) {
        if (e.touches && e.touches.length > 1 && !isZoomExempt(e.target)) {
          e.preventDefault();
        }
      },
      { passive: false }
    );

    /* 3. Cadangan anti double-tap zoom pada area kosong/teks/gambar di iOS Safari lama
          (elemen klik/tombol sudah ditangani touch-action: manipulation agar tap cepat tetap responsif) */
    var lastTapTime = 0;
    var lastTapX = 0;
    var lastTapY = 0;
    var touchStartX = 0;
    var touchStartY = 0;

    document.addEventListener(
      "touchstart",
      function (e) {
        if (e.touches && e.touches.length === 1) {
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }
      },
      { passive: true }
    );

    document.addEventListener(
      "touchend",
      function (e) {
        if (!e.changedTouches || e.changedTouches.length !== 1) return;
        if (e.touches && e.touches.length > 0) return;
        var t = e.changedTouches[0];
        var moved = Math.hypot(t.clientX - touchStartX, t.clientY - touchStartY);
        if (moved > 12) return;

        var now = Date.now();
        var dt = now - lastTapTime;
        var dist = Math.hypot(t.clientX - lastTapX, t.clientY - lastTapY);
        lastTapTime = now;
        lastTapX = t.clientX;
        lastTapY = t.clientY;

        if (dt > 0 && dt < 320 && dist < 38) {
          if (isZoomExempt(e.target)) return;
          if (e.target && e.target.closest && e.target.closest(CLICKABLE)) return;
          e.preventDefault();
        }
      },
      { passive: false }
    );

    /* 4. Kunci posisi horizontal window agar halaman tidak pernah nyangkut tergeser ke kanan/kiri */
    var snapRaf = 0;
    function snapHorizontalZero() {
      if (snapRaf) return;
      snapRaf = requestAnimationFrame(function () {
        snapRaf = 0;
        if (window.scrollX !== 0 || document.documentElement.scrollLeft !== 0) {
          window.scrollTo(0, window.scrollY || window.pageYOffset || 0);
          document.documentElement.scrollLeft = 0;
        }
      });
    }
    window.addEventListener("scroll", function () {
      if (window.scrollX !== 0) snapHorizontalZero();
    }, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", snapHorizontalZero, { passive: true });
      window.visualViewport.addEventListener("scroll", snapHorizontalZero, { passive: true });
    }
  })();

  window.addEventListener("offline", function () { syncNetState(true); });
  window.addEventListener("online", function () { syncNetState(true); });

  /* Discreet footer install button (only shown when browser supports install prompt) */
  var deferredPrompt = null;
  var isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  function syncInstallBtn() {
    var btn = document.getElementById("pwa-install-btn");
    if (!btn) return;
    btn.hidden = !deferredPrompt || isStandalone;
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    syncInstallBtn();
  });

  window.addEventListener("appinstalled", function () {
    deferredPrompt = null;
    isStandalone = true;
    syncInstallBtn();
    showNetToast("UM Expo berhasil dipasang di layar utama!");
  });

  document.addEventListener("DOMContentLoaded", function () {
    ensureOfflinePill();
    syncInstallBtn();
    var btn = document.getElementById("pwa-install-btn");
    if (btn) {
      btn.addEventListener("click", function () {
        if (!deferredPrompt) return;
        var promptEvt = deferredPrompt;
        deferredPrompt = null;
        syncInstallBtn();
        promptEvt.prompt();
        promptEvt.userChoice.catch(function () {});
      });
    }
  });
})();
