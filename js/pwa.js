/* UM Expo PWA Registration, Offline Status Toast, and Discreet Footer Install Button */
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

  // Subtle offline / online notification using the existing #cakra-toast pill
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

  window.addEventListener("offline", function () {
    document.documentElement.classList.add("is-offline");
    showNetToast("Mode offline aktif — 80 prodi, Quiz & UKT tetap bisa dibuka!");
  });

  window.addEventListener("online", function () {
    document.documentElement.classList.remove("is-offline");
    showNetToast("Koneksi kembali online!");
  });

  // Discreet footer install button (only shown when browser supports install prompt)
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
    var btn = document.getElementById("pwa-install-btn");
    if (!btn) return;
    syncInstallBtn();
    btn.addEventListener("click", function () {
      if (!deferredPrompt) return;
      var promptEvt = deferredPrompt;
      deferredPrompt = null;
      syncInstallBtn();
      promptEvt.prompt();
      promptEvt.userChoice.catch(function () {});
    });
  });
})();
