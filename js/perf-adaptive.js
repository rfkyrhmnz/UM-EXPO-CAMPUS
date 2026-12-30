/* ============================================================================
   perf-adaptive.js — Deteksi Otomatis HP Low-Spec (Adaptive Performance Tier)
   Berjalan ringan di <head> sebelum paint pertama (0 FOUC, 0 perubahan visual
   di iPhone, HP Android menengah-atas/flagship, dan Desktop/Laptop).
   - Mendeteksi HP low-spec via kombinasi:
       1. Mode Hemat Data / jaringan 2G (saveData / effectiveType)
       2. RAM <= 4 GB pada Android (deviceMemory) atau CPU <= 4 core pada mobile
       3. GPU entry-level Android (PowerVR, Mali-G31/G51/G52/T/4xx, Adreno 3xx-5xx/610/612)
       4. Watchdog FPS runtime ringan (aktif sebentar di mobile jika FPS drop < ~29 fps)
   - Saat aktif, menambahkan class `html.is-perf-lite` + event `um:perf-lite`
     untuk mematikan shader WebGL berat, blur orb latar, dan backdrop-filter
     berlapis pada kartu yang di-scroll agar scroll tetap licin & responsif.
   ============================================================================ */
(function () {
  "use strict";

  const root = document.documentElement;
  const ua = navigator.userAgent || "";
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isMobile = isAndroid || isIOS || /Mobile/i.test(ua);
  const STORAGE_KEY = "um_perf_lite_v1";

  let isLite = false;
  let reason = "full";
  let forcedFull = false;

  function applyLite(why, persist) {
    if (forcedFull) return;
    if (isLite) return;
    isLite = true;
    reason = why || "auto";
    root.classList.add("is-perf-lite");
    root.dataset.perfTier = "lite";
    root.dataset.perfReason = reason;
    if (persist) {
      try { sessionStorage.setItem(STORAGE_KEY, reason); } catch (e) {}
    }
    try {
      window.dispatchEvent(new CustomEvent("um:perf-lite", { detail: { reason } }));
    } catch (e) {}
  }

  /* 1. Cek override URL (?perf=lite / ?perf=full) untuk pengujian */
  try {
    const sp = new URLSearchParams(location.search);
    const q = (sp.get("perf") || "").toLowerCase();
    if (q === "lite") {
      applyLite("query-lite", false);
    } else if (q === "full") {
      forcedFull = true;
      root.dataset.perfTier = "full";
      root.dataset.perfReason = "query-full";
    }
  } catch (e) {}

  /* 2. Cek memori sesi dari watchdog sebelumnya */
  if (!isLite && !forcedFull) {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) applyLite("session:" + saved, false);
    } catch (e) {}
  }

  /* 3. Cek sinyal hardware & jaringan secara sinkron sebelum paint pertama */
  if (!isLite && !forcedFull) {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const saveData = !!(conn && conn.saveData);
    const slowNet = !!(conn && (conn.effectiveType === "slow-2g" || conn.effectiveType === "2g"));
    const mem = typeof navigator.deviceMemory === "number" ? navigator.deviceMemory : 0;
    const cores = typeof navigator.hardwareConcurrency === "number" ? navigator.hardwareConcurrency : 0;

    if (saveData || slowNet) {
      applyLite("save-data", false);
    } else if (isMobile && cores > 0 && cores <= 4) {
      applyLite("low-cpu", false);
    } else if (isAndroid && mem > 0 && mem <= 4) {
      applyLite("low-ram", false);
    } else if (isAndroid) {
      /* Deteksi GPU Android entry-level (termasuk HP RAM 6GB dengan GPU Helio G35/G85/Unisoc/SD680) */
      try {
        const c = document.createElement("canvas");
        c.width = 1;
        c.height = 1;
        const gl = c.getContext("webgl", { failIfMajorPerformanceCaveat: false }) || c.getContext("experimental-webgl");
        if (gl) {
          const ext = gl.getExtension("WEBGL_debug_renderer_info");
          const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "") : "";
          const lose = gl.getExtension("WEBGL_lose_context");
          if (lose) lose.loseContext();
          if (/PowerVR|Mali-G31|Mali-G51|Mali-G52|Mali-T\d|Mali-4\d\d|Adreno\s*\(TM\)\s*(3\d\d|4\d\d|5\d\d|61[02])|IMG\s/i.test(renderer)) {
            applyLite("low-gpu", true);
          }
        }
      } catch (e) {}
    }
  }

  if (!isLite) {
    root.dataset.perfTier = "full";
  }

  /* 4. Runtime FPS Watchdog ringan khusus mobile (jaring pengaman bila HP tetap patah-patah saat dipakai) */
  function startFpsWatchdog() {
    if (isLite || forcedFull || !isMobile) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let samplesDone = 0;
    let running = false;

    const measureWindow = (targetFrames, label) => {
      if (isLite || running || document.hidden) return;
      running = true;
      let count = 0;
      let slowFrames = 0;
      let prev = 0;
      const slowThresholdMs = isIOS ? 56 : 46;
      const step = (ts) => {
        if (isLite || document.hidden) { running = false; return; }
        if (prev > 0) {
          const dt = ts - prev;
          /* Abaikan jeda ekstrem > 250ms (mis. pindah tab/dialog sistem);
             ambang 46ms (~21fps) / 56ms di iOS aman dari Low Power Mode 30fps iPhone */
          if (dt > slowThresholdMs && dt < 250) slowFrames += 1;
          count += 1;
        }
        prev = ts;
        if (count >= targetFrames) {
          running = false;
          samplesDone += 1;
          if (slowFrames / Math.max(1, count) >= 0.5) {
            applyLite("fps-" + label, true);
          }
          return;
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const scheduleAfterIntro = () => {
      setTimeout(() => {
        if (!isLite && !document.hidden) measureWindow(28, "idle");
      }, 900);

      const onFirstScroll = () => {
        window.removeEventListener("scroll", onFirstScroll);
        if (!isLite && samplesDone < 2) {
          measureWindow(24, "scroll");
        }
      };
      window.addEventListener("scroll", onFirstScroll, { passive: true });
    };

    const waitIntro = () => {
      if (!document.body) return;
      if (!document.body.classList.contains("is-intro")) {
        scheduleAfterIntro();
        return;
      }
      const mo = new MutationObserver(() => {
        if (!document.body.classList.contains("is-intro")) {
          mo.disconnect();
          scheduleAfterIntro();
        }
      });
      mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", waitIntro, { once: true });
    } else {
      waitIntro();
    }
  }

  startFpsWatchdog();

  window.UMPerf = {
    get isLite() { return isLite; },
    get reason() { return reason; },
    isMobile,
    isAndroid,
    isIOS,
    activateLite: (why) => applyLite(why || "manual", true),
  };
})();
