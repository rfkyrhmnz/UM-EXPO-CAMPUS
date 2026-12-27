/* main.js — render konten, navigasi, animasi, jurusan, jalur, FAQ, kontak, analitik */
(function () {
  "use strict";

  /* ---------- Analitik + API ---------- */
  const sid = (() => { try { return sessionStorage.sid || (sessionStorage.sid = Math.random().toString(36).slice(2)); } catch (e) { return "na"; } })();
  const isLocal = () => /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const apiOn = () => typeof API_BASE === "string" && API_BASE && location.protocol.startsWith("http") && (API_BASE.startsWith("http") || isLocal());
  window.apiPost = function (path, body) {
    if (!apiOn()) return Promise.reject(new Error("API nonaktif"));
    return fetch(API_BASE + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  };
  /* Sambungkan ke GA/Plausible di sini juga */
  window.trackEvent = function (name, params) {
    console.log("[trackEvent]", name, params || {});
    // gtag("event", name, params);  |  plausible(name, { props: params });
    if (apiOn()) {
      const body = JSON.stringify({ name, params: params || {}, sid });
      try { navigator.sendBeacon ? navigator.sendBeacon(API_BASE + "/events", new Blob([body], { type: "application/json" })) : 0; } catch (e) {}
    }
  };

  const ICONS = {
    home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    book: '<path d="M4 4h10a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M4 16a4 4 0 0 1 4-4h10"/>',
    spark: '<path d="M12 3l2.1 5.9L20 11l-5.9 2.1L12 19l-2.1-5.9L4 11l5.9-2.1z"/>',
    path: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.5 7.2L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    building: '<path d="M4 21V5l8-3 8 3v16"/><path d="M9 21v-5h6v5M9 9h.01M15 9h.01M9 13h.01M15 13h.01"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>',
    wind: '<path d="M4 9h11a2 2 0 1 0-2-2"/><path d="M4 13h14a2 2 0 1 1-2 2"/><path d="M4 17h7"/>',
    pin:  '<path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>',
    leaf: '<path d="M5 19c2-9 9-14 15-14 0 6-5 13-14 15"/><path d="M5 19l6-6"/>',
    map:  '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z"/><path d="M9 4v14M15 6v14"/>',
    stage: '<path d="M3 20h18M5 20V9l7-4 7 4v11M9 20v-5h6v5"/>',
    sport: '<circle cx="12" cy="12" r="9"/><path d="M12 3a14 14 0 0 0 0 18M3 12h18"/>',
    dome:  '<path d="M4 20h16M6 20v-7a6 6 0 0 1 12 0v7M12 3v4M9 20v-4a3 3 0 0 1 6 0v4"/>',
    gate:  '<path d="M3 20h18M5 20V8l7-4 7 4v12M9 20v-6a3 3 0 0 1 6 0v6"/>',
    park:  '<path d="M12 21v-6M7 15h10l-3-5h2l-4-6-4 6h2z"/>',
    health:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',
    lab:   '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/><path d="M8 15h8"/>',
  };
  const icon = (n) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ""}</svg>`;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* tampilkan placeholder [ISI_...] dengan penanda kuning */
  const ph = (s) => esc(s).replace(/\[ISI_[A-Z_]+\]|\[TANGGAL\]/g, (m) => `<span class="ph-tag">${m}</span>`);
  window.UI = { $, esc, ph, icon };

  /* ---------- Personalisasi Nama Pengunjung (opsional, tersimpan lokal) ---------- */
  const VISITOR_KEY = "um_expo_visitor_name_v1";
  const cleanVisitorName = (raw) => String(raw || "").replace(/[\u0000-\u001F\u007F<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 24);
  const toFirstWord = (name) => {
    const first = (name || "").split(" ")[0] || "";
    if (!first) return "";
    return first.charAt(0).toUpperCase() + first.slice(1);
  };
  let visitorName = (() => {
    try { return cleanVisitorName(localStorage.getItem(VISITOR_KEY) || ""); }
    catch (e) { return ""; }
  })();

  window.UMVisitor = {
    get: () => visitorName,
    first: () => toFirstWord(visitorName),
    set(raw, source = "ui") {
      const next = cleanVisitorName(raw);
      if (next === visitorName) return next;
      visitorName = next;
      try {
        if (next) localStorage.setItem(VISITOR_KEY, next);
        else localStorage.removeItem(VISITOR_KEY);
      } catch (e) {}
      window.dispatchEvent(new CustomEvent("um:visitor-name", { detail: { name: visitorName, first: toFirstWord(visitorName), source } }));
      return visitorName;
    },
    clear(source = "ui") {
      return this.set("", source);
    },
  };

  function syncVisitorCopy() {
    const first = window.UMVisitor.first();
    const subEl = $("#hero-sub");
    if (subEl && SITE && SITE.hero) {
      subEl.textContent = first ? `Halo ${first}! ${SITE.hero.subtitle}` : SITE.hero.subtitle;
    }
    const invEl = $("#um-invite-title");
    if (invEl) {
      invEl.textContent = first
        ? `Yuk Jadi Bagian dari Keluarga Besar UM 2027, ${first}!`
        : "Yuk Jadi Bagian dari Keluarga Besar UM 2027!";
    }
  }
  window.addEventListener("um:visitor-name", syncVisitorCopy);

  /* ---------- Hero & nav ---------- */
  function renderHero() {
    const h = SITE.hero;
    $("#hero-title").innerHTML = esc(h.title).replace("Jalurmu", "<span>Jalurmu</span>");
    $("#hero-sub").textContent = h.subtitle;
    const im = $("#hero-img"); im.src = IMAGES.hero.src; im.alt = IMAGES.hero.alt; $("#hero-credit").textContent = IMAGES.hero.credit;
    if (IMAGES.logos) {
      document.querySelectorAll("[data-logo]").forEach((el) => {
        const l = IMAGES.logos[el.dataset.logo];
        if (l) { el.src = l.src; el.alt = l.alt; }
      });
    }
    const a = $("#cta-primary"), b = $("#cta-secondary");
    a.textContent = h.ctaPrimary.label; a.href = h.ctaPrimary.href;
    b.textContent = h.ctaSecondary.label; b.href = h.ctaSecondary.href;
    $("#accreditation").textContent = ACCREDITATION;
    $("#last-updated").textContent = "Terakhir diperbarui: " + SITE.lastUpdated;
    syncVisitorCopy();
  }
  function renderNav() {
    $("#bottom-nav").innerHTML = `<span class="bnav__slider" id="bnav-slider" aria-hidden="true"></span>` +
      NAV.map((n) => `<a href="#${n.id}" data-nav="${n.id}" draggable="false">${icon(n.icon)}<span>${n.label}</span></a>`).join("");
    $("#topbar-list").innerHTML = NAV.map((n) => `<li><a class="nav-link" href="#${n.id}" data-nav="${n.id}">${n.label}</a></li>`).join("");
  }
  function setupActiveNav() {
    const links = document.querySelectorAll("[data-nav]");
    const topbar = document.querySelector(".topbar");
    const topNav = topbar ? topbar.querySelector("nav") : null;
    const topSlider = $("#topbar-slider");
    const bnav = $("#bottom-nav");
    const bSlider = $("#bnav-slider");
    let curId = "";
    let spyLockUntil = 0;
    let isScrubbing = false;

    const moveSliders = () => {
      if (topNav && topSlider) {
        const act = topNav.querySelector('a.nav-link[aria-current="true"]');
        if (act && act.offsetWidth > 0) {
          const x = act.getBoundingClientRect().left - topNav.getBoundingClientRect().left;
          topSlider.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
          topSlider.style.width = `${act.offsetWidth.toFixed(1)}px`;
          topSlider.classList.add("is-ready");
        }
      }
      if (bnav && bSlider && !isScrubbing) {
        const act = bnav.querySelector('a[aria-current="true"]');
        if (act && act.offsetWidth > 0) {
          bSlider.style.transform = `translate3d(${act.offsetLeft.toFixed(1)}px, 0, 0)`;
          bSlider.style.width = `${act.offsetWidth.toFixed(1)}px`;
          bSlider.classList.add("is-ready");
        }
      }
    };

    const syncChrome = () => {
      if (topbar) topbar.classList.toggle("is-scrolled", window.scrollY > 44);
    };

    const set = (id) => {
      if (!id) return;
      if (id !== curId) {
        curId = id;
        links.forEach((l) => l.dataset.nav === id ? l.setAttribute("aria-current", "true") : l.removeAttribute("aria-current"));
      }
      moveSliders();
    };

    const revealSectionNow = (sec) => {
      if (!sec) return;
      sec.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
      sec.querySelectorAll("[data-count]").forEach(animateCount);
      if (sec.previousElementSibling) {
        sec.previousElementSibling.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
      }
      if (sec.nextElementSibling) {
        sec.nextElementSibling.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
      }
    };

    const navigateTo = (id) => {
      if (!id) return;
      const wasSame = id === curId;
      spyLockUntil = performance.now() + 920;
      set(id);
      const sec = document.getElementById(id);
      if (!sec) return;
      revealSectionNow(sec);
      /* Jika jari dilepas di tab yang sama dan layar sudah tepat di section itu, cukup snap pil tanpa loncatan scroll */
      if (wasSame && Math.abs(sec.getBoundingClientRect().top) < 120) return;
      const offset = window.innerWidth >= 960 ? 92 : 12;
      const top = Math.max(0, sec.getBoundingClientRect().top + window.scrollY - offset);
      window.scrollTo({ top, behavior: "smooth" });
    };

    let suppressClickUntil = 0;

    /* Klik link navbar desktop/mobile: kunci scroll-spy sesaat agar pil meluncur mulus 1 gerakan tanpa loncat balik */
    links.forEach((a) => {
      a.addEventListener("click", (e) => {
        if (a.closest("#bottom-nav") && performance.now() < suppressClickUntil) {
          e.preventDefault();
          return;
        }
        const id = a.dataset.nav;
        const sec = id && document.getElementById(id);
        if (!sec) return;
        e.preventDefault();
        if (window.UMSfx && window.UMSfx.pop) window.UMSfx.pop();
        navigateTo(id);
      });
    });

    /* iOS 26 Liquid Glass Smooth Draggable / Scrubbable Bottom Navbar
       Memakai Touch Events native (passive:false) khusus iOS Safari/Android + Mouse Events di desktop,
       murni GPU transform-only 60/120fps tanpa layout thrash & tanpa dicuri gestur Safari! */
    if (bnav && bSlider) {
      let activeKind = null; /* "touch" | "mouse" */
      let activeTouchId = null;
      let downX = 0;
      let downY = 0;
      let downLink = null;
      let hoverLink = null;
      let bLinks = [];
      let bRect = null;
      let minX = 5;
      let maxX = 5;
      let pillW = 64;
      let curX = 5;
      let targetX = 5;
      let grabOffset = 0;
      let velSmooth = 0;
      let scrubRaf = 0;

      const pickLinkAt = (relX) => {
        let best = bLinks[0] || null;
        let bestDist = Infinity;
        for (const a of bLinks) {
          const cx = a.offsetLeft + a.offsetWidth * 0.5;
          const d = Math.abs(relX - cx);
          if (d < bestDist) { bestDist = d; best = a; }
        }
        return best;
      };

      const setHover = (next) => {
        if (next === hoverLink) return;
        hoverLink = next;
        bLinks.forEach((a) => a.classList.toggle("is-scrub-hover", a === hoverLink));
        if (hoverLink && navigator.vibrate) {
          try { navigator.vibrate(7); } catch (_) {}
        }
      };

      const stepScrub = () => {
        if (!isScrubbing) { scrubRaf = 0; return; }
        const prevX = curX;
        curX += (targetX - curX) * 0.58;
        const vel = curX - prevX;
        velSmooth += (vel - velSmooth) * 0.45;
        const stretch = Math.min(0.14, Math.abs(velSmooth) * 0.011);
        const sx = 1.04 + stretch;
        const sy = 1.10 - stretch * 0.40;
        bSlider.style.transform = `translate3d(${curX.toFixed(2)}px, 0, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
        scrubRaf = requestAnimationFrame(stepScrub);
      };

      const updateScrubTarget = (clientX) => {
        if (!bRect || !bLinks.length) return;
        grabOffset *= 0.86;
        const relX = clientX - bRect.left - grabOffset;
        const rawX = relX - pillW * 0.5;
        const hiX = maxX - pillW;
        /* 1:1 langsung ikut jari + efek rubber-band halus di ujung kiri/kanan ala iOS */
        if (rawX < minX) targetX = minX + (rawX - minX) * 0.22;
        else if (rawX > hiX) targetX = hiX + (rawX - hiX) * 0.22;
        else targetX = rawX;
        const clampedCenter = Math.max(minX, Math.min(maxX, targetX + pillW * 0.5));
        const picked = pickLinkAt(clampedCenter);
        if (picked) setHover(picked);
      };

      const startTrack = (clientX, clientY, target, kind, touchId) => {
        bLinks = Array.from(bnav.querySelectorAll("a[data-nav]"));
        if (!bLinks.length) return;
        bRect = bnav.getBoundingClientRect();
        const first = bLinks[0];
        const last = bLinks[bLinks.length - 1];
        minX = first.offsetLeft;
        maxX = last.offsetLeft + last.offsetWidth;
        const act = bnav.querySelector('a[aria-current="true"]') || first;
        curX = act.offsetLeft;
        pillW = act.offsetWidth;
        targetX = curX;
        velSmooth = 0;
        const relX = clientX - bRect.left;
        /* Jika jari menyentuh di dalam pil aktif, pertahankan titik pegangan agar tidak lompat */
        grabOffset = (relX >= curX && relX <= curX + pillW) ? (relX - (curX + pillW * 0.5)) : 0;
        activeKind = kind;
        activeTouchId = touchId;
        downX = clientX;
        downY = clientY;
        downLink = (target && target.closest ? target.closest("a[data-nav]") : null) || pickLinkAt(relX);
        hoverLink = act;
      };

      const moveTrack = (clientX, clientY, ev) => {
        if (!activeKind) return;
        const dx = clientX - downX;
        const dy = clientY - downY;
        if (!isScrubbing) {
          if (Math.abs(dx) < 4) return;
          if (Math.abs(dy) > Math.abs(dx) * 1.4 && Math.abs(dx) < 10) return;
          isScrubbing = true;
          bSlider.style.width = `${pillW.toFixed(1)}px`;
          bnav.classList.add("is-scrubbing");
          bSlider.classList.add("is-ready");
          if (!scrubRaf) scrubRaf = requestAnimationFrame(stepScrub);
        }
        if (ev && ev.cancelable) ev.preventDefault();
        updateScrubTarget(clientX);
      };

      const finishScrub = () => {
        if (!activeKind) return;
        const hadScrub = isScrubbing;
        const dest = hoverLink || downLink;
        if (scrubRaf) { cancelAnimationFrame(scrubRaf); scrubRaf = 0; }
        activeKind = null;
        activeTouchId = null;
        isScrubbing = false;
        velSmooth = 0;
        bnav.classList.remove("is-scrubbing");
        bLinks.forEach((a) => a.classList.remove("is-scrub-hover"));
        hoverLink = null;
        if (hadScrub) {
          suppressClickUntil = performance.now() + 420;
          if (dest && dest.dataset.nav) {
            if (window.UMSfx && window.UMSfx.pop) window.UMSfx.pop();
            navigateTo(dest.dataset.nav);
          } else {
            moveSliders();
          }
        }
      };

      /* Touch Events Native (iOS Safari & Android Chrome) */
      bnav.addEventListener("touchstart", (e) => {
        if (activeKind || !e.changedTouches.length) return;
        const t = e.changedTouches[0];
        startTrack(t.clientX, t.clientY, e.target, "touch", t.identifier);
      }, { passive: true });

      bnav.addEventListener("touchmove", (e) => {
        if (activeKind !== "touch") return;
        let t = null;
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === activeTouchId) { t = e.changedTouches[i]; break; }
        }
        if (!t) return;
        /* Kunci Safari sejak awal sentuhan di navbar agar tidak geser halaman / muncul link drag */
        if (e.cancelable) e.preventDefault();
        moveTrack(t.clientX, t.clientY, e);
      }, { passive: false });

      const onTouchEnd = (e) => {
        if (activeKind !== "touch") return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === activeTouchId) { finishScrub(); break; }
        }
      };
      bnav.addEventListener("touchend", onTouchEnd, { passive: true });
      bnav.addEventListener("touchcancel", onTouchEnd, { passive: true });
      window.addEventListener("touchend", onTouchEnd, { passive: true });
      window.addEventListener("touchcancel", onTouchEnd, { passive: true });

      /* Mouse Events Fallback (Desktop / DevTools / Trackpad) */
      bnav.addEventListener("mousedown", (e) => {
        if (activeKind || e.button !== 0) return;
        startTrack(e.clientX, e.clientY, e.target, "mouse", null);
      });
      window.addEventListener("mousemove", (e) => {
        if (activeKind === "mouse") moveTrack(e.clientX, e.clientY, e);
      });
      window.addEventListener("mouseup", () => {
        if (activeKind === "mouse") finishScrub();
      });
      bnav.addEventListener("dragstart", (e) => e.preventDefault());
      bnav.addEventListener("contextmenu", (e) => { if (isScrubbing) e.preventDefault(); });
    }

    const secs = NAV.map((n) => document.getElementById(n.id)).filter(Boolean);
    if (!secs.length) return;
    /* Urutkan berdasarkan posisi aktual di halaman agar scroll-spy selalu akurat */
    const ordered = () => secs.slice().sort((a, b) => a.offsetTop - b.offsetTop);
    const sync = () => {
      syncChrome();
      if (isScrubbing || performance.now() < spyLockUntil) return;
      const list = ordered();
      const docH = document.documentElement.scrollHeight;
      if (window.scrollY + window.innerHeight >= docH - 90) { set(list[list.length - 1].id); return; }
      const probe = window.scrollY + Math.min(220, window.innerHeight * 0.36);
      let active = list[0].id;
      for (const s of list) { if (s.offsetTop <= probe) active = s.id; else break; }
      set(active);
    };
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { ticking = false; sync(); });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => { requestAnimationFrame(moveSliders); }, { passive: true });
    window.addEventListener("um:intro-ready", () => { requestAnimationFrame(moveSliders); });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => requestAnimationFrame(moveSliders));
    }
    sync();
    requestAnimationFrame(moveSliders);
  }

  /* ---------- Strip angka (interaktif — klik langsung lompat ke section terkait) ---------- */
  let introReady = false;
  const STAT_JUMPS = [
    { type: "scroll", value: "jurusan", hint: "Lihat 10 fakultas →" },
    { type: "scroll", value: "jurusan", hint: "Lihat 80 prodi →" },
    { type: "scroll", value: "daftar",  hint: "Cek 3 jalur masuk →" },
    { type: "scroll", value: "kampus",  hint: "Intip suasana kampus →" },
  ];
  function renderStats() {
    const grid = $("#stats-grid");
    grid.innerHTML = STATS.map((s, i) => {
      const jp = STAT_JUMPS[i] || STAT_JUMPS[0];
      return `
      <button type="button" class="card stat stat--link reveal" data-stat-type="${jp.type}" data-stat-val="${jp.value}" style="transition-delay:${i * 80}ms">
        <span class="stat__ico">${icon(s.icon)}</span>
        <div class="stat__num" ${typeof s.value === "number" ? `data-count="${s.value}" data-suffix="${s.suffix || ""}"` : ""}>
          ${typeof s.value === "number" ? "0" : `<span class="ph-tag">${PH}</span>`}</div>
        <div class="stat__label">${esc(s.label)}</div>
        <span class="stat__cue" aria-hidden="true">${esc(jp.hint)}</span>
      </button>`;
    }).join("");
    grid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-stat-type]");
      if (!btn) return;
      if (window.UMSfx) window.UMSfx.tap();
      const el = document.getElementById(btn.dataset.statVal);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      trackEvent("stat_jump", { target: btn.dataset.statVal });
    });
  }
  function animateCount(el) {
    if (el.dataset.counted === "1") return;
    el.dataset.counted = "1";
    const target = +el.dataset.count, suf = el.dataset.suffix || "";
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = target.toLocaleString("id-ID") + suf; return; }
    const t0 = performance.now();
    (function tick(t) {
      const p = Math.min((t - t0) / 1950, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * ease).toLocaleString("id-ID") + suf;
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  function setupReveal() {
    document.querySelectorAll(".section .container > *, .stat").forEach((e) => e.classList.add("reveal"));
    /* Animasi #1: Staggered Reveal untuk kartu di Prestasi, Fakultas, Jalur Masuk, UKT, Beasiswa, Fasilitas & UKM */
    [
      "#ach-track .ach-card",
      ".ach-more .ach-more__item",
      "#fac-grid .fac",
      "#paths .path-tab",
      "#ukt-guide .ug-tab",
      "#schol .schol-tab",
      "#campus-spots .spot",
      "#ukm-chips .ukm-cat",
    ].forEach((sel) => {
      document.querySelectorAll(sel).forEach((card, idx) => {
        card.classList.add("stagger-item");
        card.style.setProperty("--si", String(Math.min(idx, 9)));
      });
    });
    const els = document.querySelectorAll(".reveal");
    const arm = () => {
      if (!("IntersectionObserver" in window)) {
        els.forEach((e) => e.classList.add("is-visible"));
        document.querySelectorAll("[data-count]").forEach(animateCount);
        return;
      }
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-visible");
        e.target.querySelectorAll("[data-count]").forEach(animateCount);
        io.unobserve(e.target);
      }), { threshold: 0.08 });
      els.forEach((e) => io.observe(e));
    };
    /* Tunda reveal & animasi angka 0→target sampai intro pembuka selesai terangkat */
    if (introReady) arm();
    else window.addEventListener("um:intro-ready", arm, { once: true });
  }

  /* ---------- Jurusan: grid 10 fakultas & dialog prodi ---------- */
  const rpShort = (n) => n >= 1e6 ? "Rp" + (n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 2 }) + " jt" : "Rp" + Math.round(n / 1000).toLocaleString("id-ID") + " rb";
  const ketatBadge = (k) => {
    if (typeof k !== "number") return "";
    const cls = k < 10 ? "badge--tight" : k <= 20 ? "badge--med" : "badge--open";
    const lbl = k < 10 ? "Sangat ketat" : k <= 20 ? "Ketat" : "Peluang besar";
    return `<span class="badge ${cls}">Keketatan 2025: ${k.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}% · ${lbl}</span>`;
  };
  const akrBadge = (a) => {
    if (!a) return "";
    const cls = /^(Unggul|A)$/i.test(a) ? "badge--akr-top" : /Baik Sekali/i.test(a) ? "badge--akr-high" : /^(Baik|B|Terakreditasi)$/i.test(a) ? "badge--akr-mid" : "badge--akr-new";
    return `<span class="badge ${cls}">Akreditasi: ${esc(a)}</span>`;
  };
  const fmtDec = (n) => Number(n).toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const qCell = (label, baru, awal) => `<div><span>${label}</span><strong>${baru}</strong>${baru !== awal ? `<small>awal ${awal}</small>` : ""}</div>`;
  const facVars = (f) => {
    const bg = f.bg || [f.color, f.color];
    const glow = f.color.toUpperCase() === "#FFFFFF" ? "#0B3C8C" : f.color;
    return `--fc:${f.color};--fc1:${bg[0]};--fc2:${bg[1]};--fc-on:${f.onBg || "#fff"};--fc-ink:${f.ink || f.color};--fc-glow:${glow}`;
  };
  function prodiCard(p, f) {
    const q = p.cap;
    const uktMin = p.ukt ? rpShort(p.ukt[0]) : PH, uktMax = p.ukt ? rpShort(p.ukt[p.ukt.length - 1]) : PH;
    const ipiTxt = p.ipi ? `${rpShort(p.ipi[0])} / ${rpShort(p.ipi[1])}` : PH;
    const snbp = p.snbpEst, utbk = p.utbkEst;
    return `<li class="prodi" id="prodi-item-${esc(p.id)}" style="${facVars(f)}" ${f.color.toUpperCase() === "#FFFFFF" ? 'data-white="true"' : ""}>
      <div class="prodi__top">
        <div>
          <strong>${esc(p.lvl)} ${esc(p.n)}</strong>
          <span class="meta prodi__fac"><span class="fac__dot" aria-hidden="true"></span>${esc(f.short)} · ${esc(f.name)}</span>
        </div>
        <div class="prodi__badges">
          ${akrBadge(p.akr)}
          ${ketatBadge(p.ketat)}
          ${p.portfolio ? `<span class="badge badge--port">Wajib Portofolio</span>` : ""}
        </div>
      </div>
      ${q ? `<div class="dt-grid" aria-label="Daya tampung 2026">
        <div class="dt-total"><span>DT 2026</span><strong>${q.dt}</strong></div>
        ${qCell("SNBP", q.snbpBaru, q.snbp)}
        ${qCell("SNBT", q.snbtBaru, q.snbt)}
        ${qCell("Mandiri", q.mandiriBaru, q.mandiri)}
      </div>` : `<span class="meta">Daya tampung: ${ph(PH)}</span>`}
      ${snbp && utbk ? `<div class="est-grid" aria-label="Estimasi acuan rapor SNBP dan skor UTBK">
        <div class="est-box">
          <span class="est-box__lbl">Rapor SNBP <em>Estimasi</em></span>
          <strong>${fmtDec(snbp[0])} – ${fmtDec(snbp[1])}</strong>
          <small>Bawah ${fmtDec(snbp[0])} · Atas ${fmtDec(snbp[1])}</small>
        </div>
        <div class="est-box">
          <span class="est-box__lbl">Skor UTBK <em>Estimasi</em></span>
          <strong>${utbk[0]} – ${utbk[1]}</strong>
          <small>Bawah ${utbk[0]} · Atas ${utbk[1]}</small>
        </div>
      </div>` : ""}
      ${(p.snbpMapel || p.portfolio) ? `<div class="prodi__snbp">
        ${p.snbpMapel ? `<div class="prodi__mapel"><span>Mapel pendukung SNBP</span><strong>${esc(p.snbpMapel)}</strong></div>` : ""}
        ${p.portfolio ? `<div class="prodi__port-note"><span>Wajib Portofolio SNBP &amp; SNBT</span><strong>${esc(p.portfolio)}</strong><small>Unggah sesuai template resmi di snpmb.id</small></div>` : ""}
      </div>` : ""}
      ${p.career ? `<div class="prodi__career"><span>Prospek karier</span><p>${esc(p.career)}</p></div>` : ""}
      <div class="prodi__fee">
        <span>UKT Gol. 1–7: <strong>${uktMin} – ${uktMax}</strong>/smt</span>
        <span>IPI Mandiri: <strong>${ipiTxt}</strong></span>
      </div>
      <div class="prodi__acts">
        <button type="button" class="prodi__calc" data-calc-prodi="${esc(p.id)}">Cek UKT &amp; IPI →</button>
        <button type="button" class="prodi__mini-act" data-career-prodi="${esc(p.id)}">Pohon Karier</button>
        <button type="button" class="prodi__mini-act" data-duel-prodi="${esc(p.id)}">Bandingkan VS</button>
        <button type="button" class="wish-btn" data-wish-toggle="${esc(p.id)}" aria-pressed="false"><span class="wish-btn__ic" aria-hidden="true">☆</span><span>Simpan</span></button>
      </div>
    </li>`;
  }
  function renderFaculties() {
    $("#fac-grid").innerHTML = FACULTIES.map((f) => {
      const dtSum = f.prodi.reduce((s, p) => s + (p.cap ? p.cap.dt : 0), 0);
      return `<button type="button" class="fac${f.mascot ? " fac--mascot" : ""}" data-f="${f.id}" ${f.light ? 'data-light="true"' : ""} ${f.color.toUpperCase() === "#FFFFFF" ? 'data-white="true"' : ""} style="${facVars(f)}">
        <span class="fac__wm" aria-hidden="true">${esc(f.short)}</span>
        ${f.mascot ? `<img class="fac__mascot" src="${esc(f.mascot)}" alt="" width="82" height="100" loading="lazy" decoding="async" aria-hidden="true">` : ""}
        <span class="fac__top">
          <span class="fac__pill"><span class="fac__dot" aria-hidden="true"></span><span class="fac__short">${esc(f.short)}</span></span>
          <span class="fac__go" aria-hidden="true">↗</span>
        </span>
        <span class="fac__name">${esc(f.name)}</span>
        <span class="fac__blurb">${esc(f.blurb)}</span>
        <span class="fac__chips"><span>${f.prodi.length} prodi</span><span>DT ${dtSum.toLocaleString("id-ID")}</span></span></button>`;
    }).join("");
  }
  /* ---------- Helper bersama YouTube Embed + sinkronisasi BGM Flashmob UM ---------- */
  let sharedYtApiPromise = null, facYtPlayer = null;
  const isHttpOrigin = location.protocol === "http:" || location.protocol === "https:";
  const loadYtApi = () => {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (sharedYtApiPromise) return sharedYtApiPromise;
    sharedYtApiPromise = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prev === "function") prev();
        resolve(window.YT);
      };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.async = true;
      s.onerror = () => resolve(null);
      document.head.appendChild(s);
    });
    return sharedYtApiPromise;
  };
  const ytEmbedUrl = (vidId) => isHttpOrigin
    ? `https://www.youtube.com/embed/${encodeURIComponent(vidId)}?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`
    : `https://um-expo-campus.vercel.app/player?v=${encodeURIComponent(vidId)}`;
  const handleYtState = (state) => {
    if (state === 1) {
      if (window.pauseBgmForVideo) window.pauseBgmForVideo();
    } else if (state === 0) {
      if (window.resumeBgmFromVideo) window.resumeBgmFromVideo();
    }
  };
  window.addEventListener("message", (ev) => {
    let msg = ev.data;
    if (msg && typeof msg === "object" && typeof msg.umYtState === "number") {
      handleYtState(msg.umYtState);
      return;
    }
    if (!/^https:\/\/www\.youtube(?:-nocookie)?\.com$/.test(ev.origin)) return;
    if (typeof msg === "string") { try { msg = JSON.parse(msg); } catch (e) { return; } }
    if (!msg || typeof msg !== "object") return;
    if (msg.event === "onStateChange" && typeof msg.info === "number") handleYtState(msg.info);
    else if (msg.event === "infoDelivery" && msg.info && typeof msg.info.playerState === "number") handleYtState(msg.info.playerState);
  });

  function stopFacVideo() {
    if (facYtPlayer) {
      try { facYtPlayer.destroy(); } catch (e) {}
      facYtPlayer = null;
    }
    const scr = $("#fac-vid-screen");
    if (scr && scr.querySelector("iframe")) scr.innerHTML = "";
    if (window.resumeBgmFromVideo) window.resumeBgmFromVideo();
  }

  function openFaculty(id, highlightProdiId) {
    const f = FACULTIES.find((x) => x.id === id), d = $("#fac-dialog");
    if (!f || !d) return;
    const dtSum = f.prodi.reduce((s, p) => s + (p.cap ? p.cap.dt : 0), 0);

    const fv = typeof FACULTY_VIDEOS !== "undefined" ? FACULTY_VIDEOS[f.id] : null;
    const facVidHtml = fv ? `
      <div class="fac-vid" id="fac-vid">
        <div class="fac-vid__bar">
          <div>
            <strong>Video Pengenalan ${esc(f.short)}</strong>
            <small>${esc(fv.channel)}${fv.dur ? " · " + esc(fv.dur) : ""}</small>
          </div>
          <a class="fac-vid__yt" href="https://www.youtube.com/watch?v=${encodeURIComponent(fv.id)}" target="_blank" rel="noopener">YouTube ↗</a>
        </div>
        <div class="fac-vid__screen" id="fac-vid-screen">
          <button type="button" class="vid-facade" data-fac-play="${esc(fv.id)}" data-fac-title="${esc(fv.title)}" aria-label="Putar ${esc(fv.title)}">
            <img src="https://i.ytimg.com/vi/${encodeURIComponent(fv.id)}/maxresdefault.jpg" alt="Thumbnail ${esc(fv.title)}" loading="lazy" decoding="async"
              onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='https://i.ytimg.com/vi/${encodeURIComponent(fv.id)}/hqdefault.jpg';}else if(this.dataset.fb==='1'){this.dataset.fb='2';this.src='assets/img/kampus-udara.jpg';}">
            ${fv.dur ? `<span class="vid-dur">${esc(fv.dur)}</span>` : ""}
            <span class="vid-play" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>
            </span>
            <span class="vid-hint">Ketuk untuk putar video pengenalan</span>
          </button>
        </div>
      </div>` : "";
    d.setAttribute("style", facVars(f));
    d.toggleAttribute("data-light", !!f.light);
    d.innerHTML = `<div class="dlg__head${f.mascot ? " dlg__head--mascot" : ""}">
      <div class="dlg__info"><span class="dlg__pill"><span class="fac__dot" aria-hidden="true"></span>${esc(f.short)}${f.flag ? ` · Bendera ${esc(f.flag)}` : ""}</span><h3 id="fac-dialog-title">${esc(f.name)}</h3>
      <span class="dlg__sub">${f.prodi.length} prodi · Total Daya Tampung 2026: ${dtSum.toLocaleString("id-ID")} kursi</span></div>
      <div class="dlg__right">
        ${f.mascot ? (window.renderCakraFacScene ? window.renderCakraFacScene(f, "dlg") : `<figure class="dlg__mascot"><img src="${esc(f.mascot)}" alt="Maskot Cakra ${esc(f.name)}" width="96" height="118" decoding="async"></figure>`) : ""}
        <button class="dlg__close" type="button" aria-label="Tutup" data-close>✕</button>
      </div></div>
      <div class="dlg__body">${facVidHtml}<ul class="prodi-list">${f.prodi.map((p) => prodiCard(p, f)).join("")}</ul>
      <p class="small"><strong>Sumber resmi:</strong> Daya tampung 2026, keketatan 2025, UKT &amp; IPI dari seleksi.um.ac.id; Akreditasi Prodi dari <a href="${typeof AKR_SOURCE_URL !== "undefined" ? AKR_SOURCE_URL : "https://bpm.um.ac.id/akreditasi/"}" target="_blank" rel="noopener">BPM UM (bpm.um.ac.id) ↗</a>.</p>
      <p class="small mt-xs"><strong>Catatan estimasi &amp; SNBP:</strong> ${typeof EST_DISCLAIMER !== "undefined" ? esc(EST_DISCLAIMER) : ""}${typeof SNBP_MAPEL_NOTE !== "undefined" ? " " + esc(SNBP_MAPEL_NOTE) : ""}</p></div>`;
    d.showModal ? d.showModal() : d.setAttribute("open", "");
    if (window.UMSfx) window.UMSfx.fac(f.id);
    if (window.UMWishlist) window.UMWishlist.syncButtons(d);
    if (highlightProdiId) {
      requestAnimationFrame(() => {
        const hit = $("#prodi-item-" + highlightProdiId, d);
        if (hit) {
          hit.scrollIntoView({ behavior: "smooth", block: "center" });
          hit.classList.add("is-focus-hit");
          setTimeout(() => hit.classList.remove("is-focus-hit"), 2400);
        }
      });
    }
    trackEvent("faculty_open", { faculty: f.short, prodi: highlightProdiId || "" });
  }
  window.openFacultyDialog = openFaculty;

  function setupFaculties() {
    renderFaculties();
    const grid = $("#fac-grid");
    grid.addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (b) openFaculty(b.dataset.f); });
    /* Efek sorotan aurora + 3D tilt halus mengikuti pointer di kartu fakultas (desktop fine pointer) */
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches && matchMedia("(hover: hover) and (pointer: fine)").matches) {
      let activeCard = null;
      grid.addEventListener("pointermove", (e) => {
        const card = e.target.closest(".fac");
        if (activeCard && activeCard !== card) {
          activeCard.style.removeProperty("--rx"); activeCard.style.removeProperty("--ry");
        }
        activeCard = card;
        if (!card) return;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        card.style.setProperty("--rx", ((0.5 - py) * 7).toFixed(2) + "deg");
        card.style.setProperty("--ry", ((px - 0.5) * 7).toFixed(2) + "deg");
      });
      grid.addEventListener("pointerleave", () => {
        if (!activeCard) return;
        activeCard.style.removeProperty("--rx"); activeCard.style.removeProperty("--ry");
        activeCard = null;
      });
    }
    const d = $("#fac-dialog");
    d.addEventListener("click", (e) => {
      const playBtn = e.target.closest("[data-fac-play]");
      if (playBtn) {
        const vidId = playBtn.dataset.facPlay, title = playBtn.dataset.facTitle || "Video Profil Fakultas UM";
        const scr = $("#fac-vid-screen", d);
        if (!scr || !vidId) return;
        if (window.pauseBgmForVideo) window.pauseBgmForVideo();
        scr.innerHTML = `<iframe
          id="fac-yt-iframe"
          src="${ytEmbedUrl(vidId)}"
          title="${esc(title)}"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowfullscreen
          referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
        const frame = $("#fac-yt-iframe", scr);
        if (frame && isHttpOrigin) {
          frame.addEventListener("load", () => {
            try {
              frame.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 2, channel: "widget" }), "*");
              frame.contentWindow.postMessage(JSON.stringify({ event: "command", func: "addEventListener", args: ["onStateChange"] }), "*");
            } catch (err) {}
          });
          loadYtApi().then((YT) => {
            if (!YT || !YT.Player || !$("#fac-yt-iframe", scr)) return;
            try {
              facYtPlayer = new YT.Player("fac-yt-iframe", {
                events: { onStateChange: (ev) => handleYtState(ev.data) },
              });
            } catch (err) {}
          });
        }
        trackEvent("faculty_video_play", { video: vidId });
        return;
      }
      if (e.target === d || e.target.closest("[data-close]")) d.close();
    });
    d.addEventListener("close", stopFacVideo);
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-calc-prodi]");
      if (b) {
        document.querySelectorAll("dialog[open]").forEach((m) => m.close());
        if (window.selectCalcProdi) window.selectCalcProdi(b.dataset.calcProdi);
        return;
      }
      const duelBtn = e.target.closest("[data-duel-prodi]");
      if (duelBtn) {
        document.querySelectorAll("dialog[open]").forEach((m) => m.close());
        if (window.compareProdiWith) window.compareProdiWith(duelBtn.dataset.duelProdi);
        return;
      }
      const ktmBtn = e.target.closest("[data-ktm-fac]");
      if (ktmBtn) {
        document.querySelectorAll("dialog[open]").forEach((m) => m.close());
        setTimeout(() => {
          if (window.openKtmBuilder) window.openKtmBuilder(ktmBtn.dataset.ktmFac, ktmBtn.dataset.ktmProdi || "");
        }, 80);
      }
    });
  }

  /* ---------- Jalur masuk (detail tepat di bawah tab aktif di HP, 3-kolom di desktop) + wizard ---------- */
  function renderPaths() {
    $("#adm-note").innerHTML = `<strong>Penting:</strong> ${esc(ADMISSION.note)} Informasi resmi: lihat situs UM.`;
    const tabsEl = $("#paths");
    let activeId = null;

    function renderPanel(cur) {
      const subN = (cur.subItems || []).length;
      const subMod = subN === 5 ? " path-subs--5" : subN === 4 ? " path-subs--4" : " path-subs--3";
      return `
        <div class="path-stage" id="path-stage" role="region" aria-labelledby="ptab-${cur.id}" aria-live="polite" style="--fc:${cur.color}">
          <article class="path-panel">
            <div class="path-hero">
              <div class="path-hero__top">
                <span class="path-hero__cat">${esc(cur.category || cur.name)}</span>
                <span class="path-hero__ipi">${esc(cur.ipiBadge || "")}</span>
              </div>
              <h3>${esc(cur.name)}: ${esc(cur.full)}</h3>
              <p class="path-hero__aud">${esc(cur.audience || cur.basis)}</p>
              ${cur.specs ? `<div class="path-specs">${cur.specs.map((sp) => `
                <div class="path-spec">
                  <span>${esc(sp.l)}</span>
                  <strong>${esc(sp.v)}</strong>
                  <small>${esc(sp.s)}</small>
                </div>`).join("")}</div>` : ""}
            </div>

            <div class="path-body">
              ${subN ? `<div class="path-block">
                <h4 class="path-h">${esc(cur.subTitle || "Detail Jalur")}</h4>
                <div class="path-subs${subMod}">${cur.subItems.map((it) => `
                  <div class="path-sub">
                    <span class="path-sub__badge">${esc(it.badge)}</span>
                    <h5>${esc(it.title)}</h5>
                    <p>${esc(it.desc)}</p>
                  </div>`).join("")}</div>
              </div>` : ""}

              ${cur.prestasiCats && cur.prestasiCats.length ? `<div class="path-block path-prestasi">
                <h4 class="path-h">${esc(cur.prestasiTitle || "Kategori Prestasi & Leadership")}</h4>
                <div class="path-pcats">${cur.prestasiCats.map((pc) => `
                  <div class="path-pcat">
                    <span>${esc(pc.tag)}</span>
                    <strong>${esc(pc.title)}</strong>
                    <p>${esc(pc.desc)}</p>
                  </div>`).join("")}</div>
                ${cur.prestasiNote ? `<p class="small mt-xs">${esc(cur.prestasiNote)}</p>` : ""}
              </div>` : ""}

              <div class="path-cols">
                ${cur.steps && cur.steps.length ? `<div class="path-block">
                  <h4 class="path-h">Alur Pendaftaran</h4>
                  <ol class="path-steps">${cur.steps.map((st, k) => `
                    <li>
                      <span class="path-step__n">${k + 1}</span>
                      <div><strong>${esc(st.t)}</strong><p>${esc(st.d)}</p></div>
                    </li>`).join("")}</ol>
                </div>` : ""}

                <div class="path-block">
                  <h4 class="path-h">Syarat &amp; Ketentuan Utama</h4>
                  <ul class="path-req">${cur.req.map((r) => `<li>${ph(r)}</li>`).join("")}</ul>

                  <h4 class="path-h mt-xs">Jadwal &amp; Linimasa</h4>
                  <ol class="timeline">${cur.dates.map((d) => `<li><span class="tl-l">${esc(d.l)}</span><span>${ph(d.v)}</span></li>`).join("")}</ol>

                  <p class="tip"><strong>Catatan penting:</strong> ${esc(cur.tip)}</p>

                  <div class="path-actions">
                    ${cur.portal ? `<a class="btn btn--primary" href="${cur.portal.href}" target="_blank" rel="noopener">${esc(cur.portal.label)} ↗</a>` : ""}
                    <a class="btn btn--secondary" href="#biaya">Cek Tarif UKT &amp; IPI ↓</a>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>`;
    }

    function draw() {
      const cur = activeId ? ADMISSION.paths.find((x) => x.id === activeId) : null;
      tabsEl.innerHTML = ADMISSION.paths.map((p, idx) => {
        const on = !!(cur && p.id === cur.id);
        return `<button type="button" class="path-tab${on ? " is-active" : ""}" id="ptab-${p.id}" aria-expanded="${on}"${on ? ' aria-controls="path-stage"' : ""} data-pid="${p.id}" style="--fc:${p.color}">
          <span class="path-tab__top">
            <span class="path-tab__num">0${idx + 1}</span>
            <span class="path-tab__ipi">${esc(p.ipiBadge || "")}</span>
          </span>
          <strong class="path-tab__name">${esc(p.name)}</strong>
          <span class="path-tab__tag">${esc(p.tagline || p.full)}</span>
          <span class="path-tab__foot"><span>Kuota 2026: ${esc(p.quotaShort || "")}</span><span class="path-tab__state">${on ? "Tutup detail ↑" : "Lihat detail ↓"}</span></span>
        </button>${on ? renderPanel(cur) : ""}`;
      }).join("");
    }

    const focusActiveTab = (id) => {
      const t = $("#ptab-" + id);
      if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    tabsEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-pid]"); if (!b) return;
      const clicked = b.dataset.pid;
      /* Klik tab yang sedang terbuka untuk menutup detailnya kembali */
      if (clicked === activeId) {
        activeId = null;
        draw();
        trackEvent("admission_tab_close", { path: clicked });
        return;
      }
      activeId = clicked;
      draw();
      /* Di layar HP (stack vertikal), gulir rapi ke kartu jalur yang baru dibuka agar tidak loncat */
      if (window.innerWidth < 640) requestAnimationFrame(() => focusActiveTab(activeId));
      trackEvent("admission_tab", { path: activeId });
    });
    tabsEl.addEventListener("keydown", (e) => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
      if (!e.target.closest("[data-pid]")) return;
      const ids = ADMISSION.paths.map((p) => p.id);
      const curBtn = e.target.closest("[data-pid]");
      let idx = ids.indexOf(curBtn ? curBtn.dataset.pid : activeId);
      if (e.key === "ArrowRight" || e.key === "ArrowDown") idx = (idx + 1) % ids.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") idx = (idx - 1 + ids.length) % ids.length;
      else if (e.key === "Home") idx = 0;
      else if (e.key === "End") idx = ids.length - 1;
      e.preventDefault();
      const focusTab = $("#ptab-" + ids[idx]);
      if (focusTab) focusTab.focus();
    });

    window.selectAdmissionPath = (id) => {
      if (!ADMISSION.paths.some((p) => p.id === id)) return;
      activeId = id;
      draw();
      requestAnimationFrame(() => focusActiveTab(id));
    };

    draw();
  }
  function setupWizard() {
    const box = $("#wizard"); let i = 0, score = { snbp: 0, snbt: 0, mandiri: 0 }, kip = false;
    const keys = ["A", "B", "C", "D"];
    function show() {
      if (i >= ADMISSION.wizard.length) {
        const order = Object.entries(score).sort((a, b) => b[1] - a[1]);
        const best = ADMISSION.paths.find((p) => p.id === order[0][0]), second = ADMISSION.paths.find((p) => p.id === order[1][0]);
        box.innerHTML = `<h3>Jalur yang cocok buat kamu</h3><p class="result-big">${esc(best.name)}</p>
          <p class="wizard__txt">${esc(best.full)}. Cadangan: <strong>${esc(second.name)}</strong>.</p>
          ${kip ? `<p class="wizard__txt">Karena butuh dukungan biaya, cek juga <a class="wizard__link" href="#biaya">KIP Kuliah</a> di bawah.</p>` : ""}
          <p class="small light">Ini saran awal, bukan keputusan resmi.</p>
          <div class="wizard__actions">
            <button class="btn btn--accent" type="button" data-open-path="${esc(best.id)}">Pelajari detail ${esc(best.name)} ↑</button>
            <button class="btn btn--glass" type="button" data-restart>Ulangi pertanyaan</button>
          </div>`;
        trackEvent("path_wizard_result", { path: best.id }); return;
      }
      const w = ADMISSION.wizard[i];
      box.innerHTML = `<p class="step-meta step-meta--dark">Cek Jalur Masuk · Langkah ${i + 1} dari ${ADMISSION.wizard.length}</p><h3>${esc(w.q)}</h3>
        <div class="opts">${w.opts.map((o, k) => `<button type="button" class="opt opt--dark" data-k="${k}"><span class="opt__key">${keys[k]}</span><span>${esc(o.t)}</span></button>`).join("")}</div>`;
    }
    box.addEventListener("click", (e) => {
      const openBtn = e.target.closest("[data-open-path]");
      if (openBtn && window.selectAdmissionPath) { window.selectAdmissionPath(openBtn.dataset.openPath); return; }
      if (e.target.closest("[data-restart]")) { i = 0; score = { snbp: 0, snbt: 0, mandiri: 0 }; kip = false; show(); return; }
      const b = e.target.closest("[data-k]"); if (!b) return;
      const o = ADMISSION.wizard[i].opts[+b.dataset.k];
      for (const k in o.s) score[k] += o.s[k];
      if (o.kip) kip = true;
      i++; show();
    });
    show();
  }

  /* ---------- Panduan Penentuan Golongan UKT & Banding / Keringanan UKT ---------- */
  function renderUktGuide() {
    const root = $("#ukt-guide");
    if (!root || typeof UKT_GUIDE === "undefined" || !UKT_GUIDE.length) return;
    let activeId = null;

    const renderPanel = (g) => `
      <div class="ug-stage" id="ug-panel" role="region" aria-labelledby="ug-tab-${esc(g.id)}" aria-live="polite">
        <div class="ug-panel">
          <div class="ug-cols">
            <div class="ug-col">
              <h4>${esc(g.factorsTitle)}</h4>
              <ul class="ug-list">${g.factors.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
            </div>
            <div class="ug-col">
              <h4>${esc(g.docsTitle)}</h4>
              <ul class="ug-list ug-list--check">${g.docs.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
            </div>
          </div>
          <div class="ug-steps-wrap">
            <h4>${esc(g.stepsTitle)}</h4>
            <ol class="ug-steps">${g.steps.map((st, idx) => `
              <li><span class="ug-step__n">0${idx + 1}</span><div><strong>${esc(st.t)}</strong><p>${esc(st.d)}</p></div></li>`).join("")}</ol>
          </div>
          <p class="ug-note">${esc(g.note)}</p>
          <div class="ug-links">${(g.links || []).map((l) => `<a class="btn btn--secondary" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join("")}</div>
        </div>
      </div>`;

    const draw = () => {
      const cur = activeId ? UKT_GUIDE.find((g) => g.id === activeId) : null;
      root.innerHTML = UKT_GUIDE.map((g) => {
        const on = !!(cur && cur.id === g.id);
        return `<button type="button" class="ug-tab${on ? " is-active" : ""}" id="ug-tab-${esc(g.id)}" data-ugid="${esc(g.id)}" aria-expanded="${on}"${on ? ' aria-controls="ug-panel"' : ""}>
          <span class="ug-tab__top">
            <span class="ug-tab__num">${esc(g.num)}</span>
            <span class="ug-tab__badge">${esc(g.badge)}</span>
          </span>
          <strong class="ug-tab__title">${esc(g.title)}</strong>
          <span class="ug-tab__short">${esc(g.short)}</span>
          <span class="ug-tab__foot"><span>Panduan resmi UM</span><span class="ug-tab__state">${on ? "Tutup detail ↑" : "Baca panduan ↓"}</span></span>
        </button>${on ? renderPanel(cur) : ""}`;
      }).join("");
    };

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ugid]");
      if (!btn) return;
      const clicked = btn.dataset.ugid;
      if (clicked === activeId) {
        activeId = null;
        draw();
        return;
      }
      activeId = clicked;
      draw();
      if (window.innerWidth < 640) {
        requestAnimationFrame(() => {
          const el = $("#ug-tab-" + activeId);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
      trackEvent("ukt_guide_open", { tab: activeId });
    });
    draw();
  }

  /* ---------- Beasiswa (6 kartu simetris eksklusif: klik 1 buka detail rapi, klik lain otomatis tutup) ---------- */
  function renderScholarships() {
    const wrap = $("#schol");
    if (!wrap || typeof SCHOLARSHIPS === "undefined" || !SCHOLARSHIPS.length) return;
    let activeId = null;

    const renderPanel = (s) => `
      <div class="schol-stage" id="schol-panel" role="region" aria-labelledby="stab-${esc(s.id)}" aria-live="polite" style="--sc:${esc(s.color || "#0B3C8C")}">
        <div class="schol-panel">
          <div class="schol-panel__head">
            <div>
              <span class="schol-panel__meta">${esc(s.provider || "Mitra Resmi UM")} · ${esc(s.stage || "")}</span>
              <h4>${esc(s.name)}</h4>
            </div>
            <button type="button" class="schol-panel__close" data-schol-close aria-label="Tutup detail ${esc(s.name)}">Tutup ✕</button>
          </div>
          <div class="schol-panel__cols">
            <div class="schol-panel__col">
              <h5>Gambaran &amp; Manfaat</h5>
              <p class="schol-panel__desc">${esc(s.desc)}</p>
              <div class="schol-panel__ben">
                <span>Manfaat utama</span>
                <p>${ph(s.benefit)}</p>
              </div>
            </div>
            <div class="schol-panel__col">
              <h5>Syarat Utama</h5>
              <ul class="ug-list ug-list--check">${s.req.map((r) => `<li>${ph(r)}</li>`).join("")}</ul>
            </div>
          </div>
          <div class="schol-panel__foot">
            <a class="btn btn--primary" href="${s.link}" target="_blank" rel="noopener">${esc(s.linkLabel)} ↗</a>
            ${s.link !== "https://kemahasiswaan.um.ac.id" ? `<a class="btn btn--secondary" href="https://kemahasiswaan.um.ac.id" target="_blank" rel="noopener">Info Kemahasiswaan UM ↗</a>` : ""}
          </div>
        </div>
      </div>`;

    const draw = () => {
      const cur = activeId ? SCHOLARSHIPS.find((x) => x.id === activeId) : null;
      wrap.innerHTML = SCHOLARSHIPS.map((s) => {
        const on = !!(cur && cur.id === s.id);
        return `<button type="button" class="schol-tab${on ? " is-active" : ""}" id="stab-${esc(s.id)}" data-sid="${esc(s.id)}" aria-expanded="${on}"${on ? ' aria-controls="schol-panel"' : ""} style="--sc:${esc(s.color || "#0B3C8C")}">
          <span class="schol-tab__top">
            <span class="schol-tab__num">${esc(s.num)}</span>
            <span class="schol-tab__stage${s.forMaba ? " schol-tab__stage--maba" : ""}">${esc(s.stage)}</span>
          </span>
          <strong class="schol-tab__name">${esc(s.name)}</strong>
          <span class="schol-tab__prov">${esc(s.provider)}</span>
          <span class="schol-tab__hi">${esc(s.highlight)}</span>
          <span class="schol-tab__foot"><span>Syarat &amp; portal resmi</span><span class="schol-tab__state">${on ? "Tutup ↑" : "Lihat detail ↓"}</span></span>
        </button>${on ? renderPanel(cur) : ""}`;
      }).join("");
    };

    wrap.addEventListener("click", (e) => {
      if (e.target.closest("[data-schol-close]")) {
        activeId = null;
        draw();
        return;
      }
      const btn = e.target.closest("[data-sid]");
      if (!btn) return;
      const clicked = btn.dataset.sid;
      if (clicked === activeId) {
        activeId = null;
        draw();
        return;
      }
      activeId = clicked;
      draw();
      if (window.innerWidth < 640) {
        requestAnimationFrame(() => {
          const el = $("#stab-" + activeId);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
      trackEvent("scholarship_open", { scholarship: activeId });
    });

    draw();

    /* Info singkat beasiswa mitra lain di bawah grid 6 kartu */
    if (!$("#schol-more")) {
      const note = document.createElement("p");
      note.id = "schol-more";
      note.className = "schol-more";
      note.innerHTML = `Selain 6 program utama di atas, UM juga menyalurkan beasiswa mitra lain (seperti Beasiswa BNI, YBM BRILiaN, Beasiswa Pemda, dan penghargaan prestasi mahasiswa). Pantau jadwal terbarunya di <a href="https://kemahasiswaan.um.ac.id" target="_blank" rel="noopener">kemahasiswaan.um.ac.id ↗</a>.`;
      wrap.insertAdjacentElement("afterend", note);
    }
  }

  /* ---------- Kehidupan kampus ---------- */
  function setupCampus() {
    const g = IMAGES.gallery;
    $("#carousel").innerHTML = `<div class="carousel__stage">
        <div class="carousel__track" id="c-track" tabindex="0" aria-label="Geser untuk melihat ${g.length} foto kampus UM">${g.map((p, i) => `
      <figure class="slide lb-trigger" role="group" aria-roledescription="slide" aria-label="Foto ${i + 1} dari ${g.length}" data-lb-group="gallery" data-lb-idx="${i}" tabindex="0">
        <img src="${p.src}" alt="${esc(p.alt)}" loading="lazy" decoding="async">
        ${p.tag ? `<span class="slide__tag">${esc(p.tag)}</span>` : ""}
        <span class="lb-cue" aria-hidden="true">⤢</span>
        <figcaption><strong>${esc(p.caption)}</strong>${p.desc ? `<span class="slide__desc">${esc(p.desc)}</span>` : ""}<span class="small">${esc(p.credit)}</span></figcaption></figure>`).join("")}</div>
        <button type="button" class="carousel__arrow carousel__arrow--prev" id="c-prev" aria-label="Foto sebelumnya">‹</button>
        <button type="button" class="carousel__arrow carousel__arrow--next" id="c-next" aria-label="Foto berikutnya">›</button>
      </div>
      <div class="carousel__bar">
        <div class="carousel__dots" id="c-dots" aria-hidden="true">${g.map((_, i) => `<button type="button" class="c-dot${i === 0 ? " is-on" : ""}" data-ci="${i}" tabindex="-1"></button>`).join("")}</div>
        <span class="carousel__count" id="c-count">1 / ${g.length}</span>
      </div>`;
    const tr = $("#c-track"), slides = [...tr.querySelectorAll(".slide")], dots = [...document.querySelectorAll("#c-dots .c-dot")], cnt = $("#c-count");
    const cPrev = $("#c-prev"), cNext = $("#c-next");
    const slideStep = () => { const s = tr.querySelector(".slide"); return s ? s.offsetWidth + 14 : tr.clientWidth * 0.85; };
    const syncDots = () => {
      const idx = Math.max(0, Math.min(g.length - 1, Math.round(tr.scrollLeft / Math.max(1, slideStep()))));
      const maxScroll = Math.max(0, tr.scrollWidth - tr.clientWidth);
      dots.forEach((d, k) => d.classList.toggle("is-on", k === idx));
      slides.forEach((sl, k) => sl.classList.toggle("is-active", k === idx));
      if (cnt) cnt.textContent = `${idx + 1} / ${g.length}`;
      if (cPrev) cPrev.disabled = tr.scrollLeft <= 4;
      if (cNext) cNext.disabled = maxScroll > 0 && tr.scrollLeft >= maxScroll - 4;
    };
    if (cPrev) cPrev.onclick = () => tr.scrollBy({ left: -slideStep(), behavior: "smooth" });
    if (cNext) cNext.onclick = () => tr.scrollBy({ left: slideStep(), behavior: "smooth" });
    dots.forEach((d) => (d.onclick = () => tr.scrollTo({ left: +d.dataset.ci * slideStep(), behavior: "smooth" })));
    tr.addEventListener("scroll", syncDots, { passive: true });
    window.addEventListener("resize", syncDots, { passive: true });
    syncDots();

    /* Video profil resmi UM */
    if (typeof CAMPUS_VIDEOS !== "undefined" && CAMPUS_VIDEOS.length && $("#campus-video")) {
      const vBox = $("#campus-video");
      let vIdx = 0, ytPlayer = null;

      const bindYtIframe = () => {
        const frame = $("#um-yt-iframe", vBox);
        if (!frame || !isHttpOrigin) return;
        frame.addEventListener("load", () => {
          try {
            frame.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
            frame.contentWindow.postMessage(JSON.stringify({ event: "command", func: "addEventListener", args: ["onStateChange"] }), "*");
          } catch (e) {}
        });
        loadYtApi().then((YT) => {
          if (!YT || !YT.Player || !$("#um-yt-iframe", vBox)) return;
          try {
            ytPlayer = new YT.Player("um-yt-iframe", {
              events: { onStateChange: (e) => handleYtState(e.data) },
            });
          } catch (e) {}
        });
      };

      const drawVid = (autoPlay) => {
        if (!autoPlay && ytPlayer) {
          try { ytPlayer.destroy(); } catch (e) {}
          ytPlayer = null;
        }
        const v = CAMPUS_VIDEOS[vIdx] || CAMPUS_VIDEOS[0];
        const ytUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}`;
        const thumbMax = `https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/maxresdefault.jpg`;
        const thumbHq = `https://i.ytimg.com/vi/${encodeURIComponent(v.id)}/hqdefault.jpg`;
        const embedUrl = ytEmbedUrl(v.id);
        vBox.innerHTML = `
          <div class="vid-player">
            <div class="vid-screen">
              ${autoPlay ? `<iframe
                id="um-yt-iframe"
                src="${embedUrl}"
                title="${esc(v.title)}"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowfullscreen
                referrerpolicy="strict-origin-when-cross-origin"></iframe>` : `
                <button type="button" class="vid-facade" data-vid-play aria-label="Putar video ${esc(v.title)}">
                  <img src="${thumbMax}" alt="Thumbnail ${esc(v.title)}" loading="lazy" decoding="async"
                    onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${thumbHq}';}else if(this.dataset.fb==='1'){this.dataset.fb='2';this.src='assets/img/kampus-udara.jpg';}">
                  <span class="vid-dur">${esc(v.duration)}</span>
                  <span class="vid-play" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>
                  </span>
                  <span class="vid-hint">Ketuk untuk putar video</span>
                </button>`}
            </div>
          </div>
          <div class="vid-side">
            <div class="vid-tabs" role="tablist" aria-label="Pilih video pengenalan UM">
              ${CAMPUS_VIDEOS.map((item, idx) => `
                <button type="button" class="vid-tab${idx === vIdx ? " is-active" : ""}" role="tab" aria-selected="${idx === vIdx}" data-vidx="${idx}">
                  <span class="vid-tab__num">${esc(item.num)}</span>
                  <span class="vid-tab__txt"><strong>${esc(item.short)}</strong><small>${esc(item.duration)}</small></span>
                </button>`).join("")}
            </div>
            <div class="vid-meta">
              <span class="vid-tag">${esc(v.tag)} · ${esc(v.channel)}</span>
              <h4>${esc(v.title)}</h4>
              <p>${esc(v.desc)}</p>
              <p class="vid-bgm-note">Lagu latar Flashmob UM otomatis jeda saat video diputar dan lanjut lagi setelah video selesai.</p>
            </div>
            <div class="vid-actions">
              ${autoPlay ? "" : `<button type="button" class="btn btn--accent" data-vid-play>Putar Video ▶</button>`}
              <a class="btn btn--glass" href="${ytUrl}" target="_blank" rel="noopener">Tonton di YouTube ↗</a>
            </div>
          </div>`;
        if (autoPlay) bindYtIframe();
      };
      vBox.addEventListener("click", (e) => {
        const playBtn = e.target.closest("[data-vid-play]");
        if (playBtn) {
          const v = CAMPUS_VIDEOS[vIdx] || CAMPUS_VIDEOS[0];
          if (window.pauseBgmForVideo) window.pauseBgmForVideo();
          drawVid(true);
          trackEvent("campus_video_play", { video: v.id });
          return;
        }
        const tabBtn = e.target.closest("[data-vidx]");
        if (tabBtn) {
          const next = +tabBtn.dataset.vidx;
          if (next === vIdx || !CAMPUS_VIDEOS[next]) return;
          vIdx = next;
          drawVid(false);
          if (window.resumeBgmFromVideo) window.resumeBgmFromVideo();
          trackEvent("campus_video_select", { video: CAMPUS_VIDEOS[vIdx].id });
        }
      });
      drawVid(false);
    }
    if (typeof CAMPUS_SPOTS !== "undefined" && $("#campus-spots")) {
      const spWrap = $("#campus-spots");
      const spHost = $("#spots-wrap") || spWrap;
      const spTabs = $("#spots-tabs");
      const cats = (typeof CAMPUS_SPOT_CATS !== "undefined" && CAMPUS_SPOT_CATS.length)
        ? CAMPUS_SPOT_CATS
        : [{ id: "all", label: "Semua Fasilitas" }];
      let activeCat = "all";
      let showAllDesktop = false;

      let spBar = $("#spots-bar");
      if (!spBar) {
        spBar = document.createElement("div");
        spBar.id = "spots-bar";
        spBar.className = "carousel__bar spots-bar";
        spHost.insertAdjacentElement("afterend", spBar);
      }
      let spMore = $("#spots-more-wrap");
      if (!spMore) {
        spMore = document.createElement("div");
        spMore.id = "spots-more-wrap";
        spMore.className = "spots-more-wrap";
        spBar.insertAdjacentElement("afterend", spMore);
      }

      const spPrev = $("#sp-prev"), spNext = $("#sp-next");
      let curCount = CAMPUS_SPOTS.length;
      const spStep = () => { const c = spWrap.querySelector(".spot"); return c ? c.offsetWidth + 12 : spWrap.clientWidth * 0.85; };
      const syncSp = () => {
        const spDots = [...spBar.querySelectorAll(".c-dot")];
        const spCnt = $("#sp-count", spBar);
        const i = Math.max(0, Math.min(Math.max(0, curCount - 1), Math.round(spWrap.scrollLeft / Math.max(1, spStep()))));
        const maxScroll = Math.max(0, spWrap.scrollWidth - spWrap.clientWidth);
        spDots.forEach((d, k) => d.classList.toggle("is-on", k === i));
        if (spCnt) spCnt.textContent = `${curCount ? i + 1 : 0} / ${curCount}`;
        if (spPrev) spPrev.disabled = spWrap.scrollLeft <= 4;
        if (spNext) spNext.disabled = maxScroll > 0 && spWrap.scrollLeft >= maxScroll - 4;
      };

      const renderSpotTabs = () => {
        if (!spTabs) return;
        spTabs.innerHTML = cats.map((c) => {
          const cnt = c.id === "all" ? CAMPUS_SPOTS.length : CAMPUS_SPOTS.filter((s) => s.cat === c.id).length;
          const on = c.id === activeCat;
          return `<button type="button" class="spots-tab${on ? " is-active" : ""}" role="tab" aria-selected="${on}" data-spcat="${esc(c.id)}">
            <span>${esc(c.label)}</span><strong>${cnt}</strong>
          </button>`;
        }).join("");
      };

      const renderSpots = () => {
        let photoCounter = 0;
        const indexed = CAMPUS_SPOTS.map((s) => ({ s, photoIdx: s.img ? photoCounter++ : -1 }));
        const filtered = activeCat === "all" ? indexed : indexed.filter(({ s }) => s.cat === activeCat);
        const isDesktop = window.innerWidth >= 720;
        const limitActive = activeCat === "all" && isDesktop && !showAllDesktop && filtered.length > 6;
        const visible = limitActive ? filtered.slice(0, 6) : filtered;
        curCount = visible.length;

        spWrap.innerHTML = visible.map(({ s, photoIdx }) => `
          <article class="card spot${s.img ? "" : " spot--text"}" style="--fc:${s.color}">
            ${s.img ? `<figure class="spot__media lb-trigger" data-lb-group="spots" data-lb-idx="${photoIdx}" tabindex="0" role="button" aria-label="Perbesar foto ${esc(s.title)}">
              <img src="${esc(s.img)}" alt="${esc(s.alt || s.title)}" width="640" height="400" loading="lazy" decoding="async">
              <span class="spot__tag">${esc(s.tag)}</span>
              <span class="lb-cue" aria-hidden="true">⤢</span>
              ${s.credit ? `<figcaption class="spot__credit">${esc(s.credit)}</figcaption>` : ""}
            </figure>` : `<div class="spot__top"><span class="spot__ic">${icon(s.icon)}</span><span class="spot__tag">${esc(s.tag)}</span></div>`}
            <div class="spot__body">
              <h4>${esc(s.title)}</h4>
              <p>${esc(s.desc)}</p>
              <div class="spot__chips">${s.chips.map((c) => `<span>${esc(c)}</span>`).join("")}</div>
            </div>
          </article>`).join("");

        spWrap.scrollLeft = 0;
        spBar.innerHTML = `
          <div class="carousel__dots" id="sp-dots" aria-hidden="true">${visible.map((_, i) => `<button type="button" class="c-dot${i === 0 ? " is-on" : ""}" data-si="${i}" tabindex="-1"></button>`).join("")}</div>
          <span class="carousel__count" id="sp-count">1 / ${visible.length}</span>`;
        spBar.querySelectorAll(".c-dot").forEach((d) => {
          d.onclick = () => spWrap.scrollTo({ left: +d.dataset.si * spStep(), behavior: "smooth" });
        });

        if (activeCat === "all" && isDesktop && filtered.length > 6) {
          spMore.hidden = false;
          spMore.innerHTML = showAllDesktop
            ? `<button type="button" class="spots-more-btn" data-sp-toggle-all>Ringkas Tampilan (6 Sorotan) ↑</button>`
            : `<button type="button" class="spots-more-btn" data-sp-toggle-all>Lihat Semua ${filtered.length} Fasilitas Kampus (+${filtered.length - 6} lainnya) ↓</button>`;
        } else {
          spMore.hidden = true;
          spMore.innerHTML = "";
        }
        syncSp();
      };

      if (spTabs) {
        spTabs.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-spcat]");
          if (!btn) return;
          activeCat = btn.dataset.spcat;
          if (window.UMSfx) window.UMSfx.pop();
          renderSpotTabs();
          renderSpots();
        });
      }
      spMore.addEventListener("click", (e) => {
        if (!e.target.closest("[data-sp-toggle-all]")) return;
        showAllDesktop = !showAllDesktop;
        if (window.UMSfx) window.UMSfx.pop();
        renderSpots();
      });
      if (spPrev) spPrev.onclick = () => spWrap.scrollBy({ left: -spStep(), behavior: "smooth" });
      if (spNext) spNext.onclick = () => spWrap.scrollBy({ left: spStep(), behavior: "smooth" });
      spWrap.addEventListener("scroll", syncSp, { passive: true });
      let lastDesktopMode = window.innerWidth >= 720;
      window.addEventListener("resize", () => {
        const nowDesktop = window.innerWidth >= 720;
        if (nowDesktop !== lastDesktopMode) {
          lastDesktopMode = nowDesktop;
          renderSpots();
        } else {
          syncSp();
        }
      }, { passive: true });

      renderSpotTabs();
      renderSpots();
    }
    /* UKM terstruktur: klik bidang untuk buka tepat di bawahnya, klik lagi untuk tutup */
    let cat = null;
    const ukmWrap = $("#ukm-chips");
    const renderUkmShell = (cur) => `
      <div class="ukm-stage" id="ukm-stage" role="region" aria-labelledby="utab-${esc(cur.id)}" aria-live="polite" style="--fc:${cur.color}">
        <div class="ukm-shell">
          <div class="ukm-head">
            <figure class="ukm-head__fig">
              <img src="${cur.img}" alt="${esc(cur.alt)}" width="720" height="405" loading="lazy" decoding="async">
              <figcaption class="ukm-head__cap">${esc(cur.credit || `Bidang ${cur.cat}`)}</figcaption>
            </figure>
            <div class="ukm-head__txt">
              <span class="ukm-badge" style="background:${cur.color}">${esc(cur.cat)} · ${cur.items.length} UKM</span>
              <h4>Bidang ${esc(cur.cat)}</h4>
              <p>${esc(cur.summary)}</p>
              <span class="ukm-hint">Ketuk nama UKM di bawah untuk melihat rincian kegiatan</span>
            </div>
          </div>
          <div class="ukm-dir">${cur.items.map((u, idx) => `
            <details class="ukm-row" name="ukm-item">
              <summary class="ukm-row__sum">
                <span class="ukm-row__num">${String(idx + 1).padStart(2, "0")}</span>
                <span class="ukm-row__title">
                  <strong>${esc(u.name)}</strong>
                  <small>${esc(u.focus)}</small>
                </span>
                <span class="ukm-row__tog" aria-hidden="true"></span>
              </summary>
              <div class="ukm-row__body">
                <p>${esc(u.desc)}</p>
                <p class="ukm-act"><strong>Kegiatan:</strong> ${esc(u.activities)}</p>
                ${u.ig ? `<a class="ukm-ig" href="https://instagram.com/${esc(u.ig)}" target="_blank" rel="noopener">Instagram @${esc(u.ig)} ↗</a>` : ""}
              </div>
            </details>`).join("")}</div>
        </div>
      </div>`;
    const draw = () => {
      const cur = cat ? UKM.find((u) => u.cat === cat) : null;
      ukmWrap.innerHTML = UKM.map((u, idx) => {
        const on = !!(cur && u.cat === cur.cat);
        return `<button type="button" class="ukm-cat${on ? " is-active" : ""}" id="utab-${esc(u.id)}" data-c="${esc(u.cat)}" aria-expanded="${on}"${on ? ' aria-controls="ukm-stage"' : ""} style="--fc:${u.color}">
          <span class="ukm-cat__top">
            <span class="ukm-cat__num">0${idx + 1}</span>
            <span class="ukm-cat__cnt">${u.items.length} UKM</span>
          </span>
          <strong class="ukm-cat__name">${esc(u.cat)}</strong>
          <span class="ukm-cat__foot"><span>Bidang resmi UM</span><span class="ukm-cat__state">${on ? "Tutup daftar ↑" : "Lihat daftar ↓"}</span></span>
        </button>${on ? renderUkmShell(cur) : ""}`;
      }).join("");
    };
    ukmWrap.addEventListener("click", (e) => {
      const b = e.target.closest("[data-c]"); if (!b) return;
      const clicked = b.dataset.c;
      if (clicked === cat) {
        cat = null;
        draw();
        trackEvent("ukm_category_close", { category: clicked });
        return;
      }
      cat = clicked;
      draw();
      if (window.innerWidth < 640) {
        const hit = UKM.find((u) => u.cat === cat);
        requestAnimationFrame(() => {
          const el = hit ? $("#utab-" + hit.id) : null;
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
      trackEvent("ukm_category", { category: cat });
    });
    /* Eksklusif: saat 1 UKM dibuka, otomatis tutup UKM lain agar tetap ringkas */
    ukmWrap.addEventListener("toggle", (e) => {
      const row = e.target;
      if (!row || !row.classList || !row.classList.contains("ukm-row") || !row.open) return;
      ukmWrap.querySelectorAll(".ukm-row[open]").forEach((other) => {
        if (other !== row) other.open = false;
      });
    }, true);
    draw();
    window.openUkmCategory = (catName) => {
      const hit = UKM.find((u) => u.cat.toLowerCase() === String(catName || "").toLowerCase() || u.id === catName);
      if (!hit) return;
      cat = hit.cat;
      draw();
      requestAnimationFrame(() => {
        const el = $("#utab-" + hit.id) || ukmWrap;
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      if (window.UMSfx) window.UMSfx.pop();
      trackEvent("ukm_category_jump", { category: hit.cat });
    };
    $("#ukm-join").innerHTML = `
      <h4>Cara Gabung UKM di UM</h4>
      <ol class="ukm-steps">${UKM_JOIN.map((s) => `
        <li><span class="ukm-step-num">${esc(s.step)}</span><div><strong>${esc(s.title)}</strong><p>${esc(s.text)}</p></div></li>`).join("")}</ol>
      <p class="small">Info lengkap seluruh organisasi kemahasiswaan tersedia di <a href="https://kemahasiswaan.um.ac.id" target="_blank" rel="noopener">kemahasiswaan.um.ac.id</a> dan Katalog Ormawa saat PKKMB (<a href="https://pkkmb.um.ac.id" target="_blank" rel="noopener">pkkmb.um.ac.id</a>).</p>`;

    const expBox = $("#campus-exp");
    if (expBox && typeof CAMPUS_EXP !== "undefined" && CAMPUS_EXP.length) {
      expBox.innerHTML = CAMPUS_EXP.map((it) => `
        <article class="exp-card" style="--ec:${esc(it.color || "#FFB703")}">
          <span class="exp-card__badge">${esc(it.badge)}</span>
          <h4>${esc(it.title)}</h4>
          <p>${esc(it.desc)}</p>
          <div class="exp-card__chips">${(it.chips || []).map((c) => `<span>${esc(c)}</span>`).join("")}</div>
          ${it.links && it.links.length ? `<div class="exp-card__links">${it.links.map((lk) => `
            <a href="${esc(lk.href)}" target="_blank" rel="noopener">${esc(lk.label)} ↗</a>`).join("")}</div>` : ""}
        </article>`).join("");
    }
  }

  /* ---------- Prestasi Mahasiswa & Kampus UM (6 kartu foto asli setara + sorotan tambahan) ---------- */
  function renderAchievements() {
    const root = $("#achievements");
    if (!root || typeof ACHIEVEMENTS === "undefined") return;
    const items = ACHIEVEMENTS.items || [];
    const highlights = ACHIEVEMENTS.highlights || [];
    root.innerHTML = `
      <div class="ach-stage">
        <div class="ach-grid" id="ach-track" tabindex="0" aria-label="Daftar ${items.length} prestasi mahasiswa dan kampus UM">
          ${items.map((it, i) => `
            <article class="ach-card" style="--ac:${esc(it.color || "#0B3C8C")}">
              <figure class="ach-card__media lb-trigger" data-lb-group="ach" data-lb-idx="${i}" tabindex="0" role="button" aria-label="Perbesar foto ${esc(it.title)}">
                <img src="${esc(it.img)}" alt="${esc(it.alt || it.title)}" width="960" height="600" loading="lazy" decoding="async">
                <span class="ach-card__badge">${esc(it.badge)}</span>
                <span class="lb-cue" aria-hidden="true">⤢</span>
                ${it.credit ? `<figcaption class="ach-card__credit">${esc(it.credit)}</figcaption>` : ""}
              </figure>
              <div class="ach-card__body">
                <div class="ach-card__top-row">
                  <span class="ach-card__cat">${esc(it.cat)}</span>
                  ${it.kpi ? `<span class="ach-card__kpi"><strong>${esc(it.kpi)}</strong>${it.kpiSub ? `<small>${esc(it.kpiSub)}</small>` : ""}</span>` : ""}
                </div>
                <h3>${esc(it.title)}</h3>
                <p>${esc(it.desc)}</p>
                <div class="ach-card__foot">
                  <span class="ach-card__meta">${esc(it.meta)}</span>
                </div>
              </div>
            </article>`).join("")}
        </div>
        <button type="button" class="carousel__arrow carousel__arrow--prev ach-arrow" id="ach-prev" aria-label="Prestasi sebelumnya">‹</button>
        <button type="button" class="carousel__arrow carousel__arrow--next ach-arrow" id="ach-next" aria-label="Prestasi berikutnya">›</button>
      </div>
      <div class="carousel__bar ach-bar" id="ach-bar">
        <div class="carousel__dots" id="ach-dots" aria-hidden="true">${items.map((_, i) => `<button type="button" class="c-dot${i === 0 ? " is-on" : ""}" data-ai="${i}" tabindex="-1"></button>`).join("")}</div>
        <span class="carousel__count" id="ach-count">1 / ${items.length}</span>
      </div>
      ${highlights.length ? `<div class="ach-more">${highlights.map((h) => `
        <div class="ach-more__item">
          <span class="ach-more__tag">${esc(h.tag)}</span>
          <strong>${esc(h.title)}</strong>
          <p>${esc(h.text)}</p>
        </div>`).join("")}</div>` : ""}
      <div class="ach-foot">
        <p>${esc(ACHIEVEMENTS.ctaText)}</p>
        <a class="btn btn--secondary" href="${esc(ACHIEVEMENTS.ctaLink)}" target="_blank" rel="noopener">${esc(ACHIEVEMENTS.ctaLabel)} ↗</a>
      </div>`;

    root.addEventListener("click", (e) => {
      const jb = e.target.closest("[data-ach-type]");
      if (!jb) return;
      const t = jb.dataset.achType, v = jb.dataset.achVal;
      if (t === "fac" && window.openFacultyDialog) window.openFacultyDialog(v);
      else if (t === "ukm" && window.openUkmCategory) window.openUkmCategory(v);
      else if (t === "scroll" && v) {
        const el = document.getElementById(v);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      trackEvent("achievement_jump", { type: t, target: v });
    });

    /* Sinkronisasi carousel mobile (di desktop tampil 3×2 grid penuh) */
    const tr = $("#ach-track", root), dots = [...root.querySelectorAll("#ach-dots .c-dot")], cnt = $("#ach-count", root);
    const prev = $("#ach-prev", root), next = $("#ach-next", root);
    const step = () => { const c = tr.querySelector(".ach-card"); return c ? c.offsetWidth + 14 : tr.clientWidth * 0.86; };
    const sync = () => {
      const i = Math.max(0, Math.min(items.length - 1, Math.round(tr.scrollLeft / Math.max(1, step()))));
      const maxScroll = Math.max(0, tr.scrollWidth - tr.clientWidth);
      dots.forEach((d, k) => d.classList.toggle("is-on", k === i));
      if (cnt) cnt.textContent = `${i + 1} / ${items.length}`;
      if (prev) prev.disabled = tr.scrollLeft <= 4;
      if (next) next.disabled = maxScroll > 0 && tr.scrollLeft >= maxScroll - 4;
    };
    if (prev) prev.onclick = () => tr.scrollBy({ left: -step(), behavior: "smooth" });
    if (next) next.onclick = () => tr.scrollBy({ left: step(), behavior: "smooth" });
    dots.forEach((d) => { d.onclick = () => tr.scrollTo({ left: +d.dataset.ai * step(), behavior: "smooth" }); });
    tr.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync, { passive: true });
    sync();
  }

  /* ---------- FAQ akordeon (aksesibel + smooth height glide + aksi lompat fitur) ---------- */
  function renderFaq() {
    const faqList = $("#faq-list");
    faqList.innerHTML = FAQ.map((f, i) => `<div class="faq__item">
      <h3><button type="button" class="faq__q" aria-expanded="false" aria-controls="fa${i}" id="fq${i}">${esc(f.q)}<span aria-hidden="true">+</span></button></h3>
      <div class="faq__a" id="fa${i}" role="region" aria-labelledby="fq${i}" aria-hidden="true" inert><div class="faq__a-inner"><p>${ph(f.a)}</p>${f.cta ? `<button type="button" class="faq__cta" data-faq-type="${esc(f.cta.type)}" data-faq-val="${esc(f.cta.value || "")}">${esc(f.cta.label)}</button>` : ""}</div></div></div>`).join("");
    const qs = [...faqList.querySelectorAll(".faq__q")];
    const setFaqOpen = (btn, shouldOpen) => {
      btn.setAttribute("aria-expanded", String(shouldOpen));
      const item = btn.closest(".faq__item");
      if (item) item.classList.toggle("is-open", shouldOpen);
      const panel = $("#" + btn.getAttribute("aria-controls"));
      if (panel) {
        panel.classList.toggle("is-open", shouldOpen);
        panel.setAttribute("aria-hidden", String(!shouldOpen));
        if (shouldOpen) panel.removeAttribute("inert");
        else panel.setAttribute("inert", "");
      }
      const ic = btn.querySelector("span");
      if (ic) ic.textContent = shouldOpen ? "−" : "+";
    };
    qs.forEach((b, k) => {
      b.addEventListener("click", () => {
        const open = b.getAttribute("aria-expanded") === "true";
        if (!open) {
          qs.forEach((other) => {
            if (other !== b && other.getAttribute("aria-expanded") === "true") setFaqOpen(other, false);
          });
        }
        setFaqOpen(b, !open);
        if (window.UMSfx) window.UMSfx.tap();
        if (window.setCakraFaq) window.setCakraFaq(open ? -1 : k);
      });
      b.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); qs[(k + 1) % qs.length].focus(); }
        if (e.key === "ArrowUp") { e.preventDefault(); qs[(k - 1 + qs.length) % qs.length].focus(); }
      });
    });
    faqList.addEventListener("click", (e) => {
      const cta = e.target.closest("[data-faq-type]");
      if (!cta) return;
      const t = cta.dataset.faqType, v = cta.dataset.faqVal;
      if (window.UMSfx) window.UMSfx.pop();
      if (t === "filter" && window.filterProdiOmnibox) {
        window.filterProdiOmnibox(v, false);
      } else if (t === "path" && window.selectAdmissionPath) {
        window.selectAdmissionPath(v);
      } else if (t === "quiz") {
        const startBtn = $("#quiz-start") || $("#quiz-reopen");
        if (startBtn) startBtn.click();
        else { const el = $("#quiz"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }
      } else if (t === "scroll" && v) {
        const el = document.getElementById(v);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      trackEvent("faq_cta", { type: t, target: v });
    });
  }

  /* ---------- Kontak & kanal resmi UM ---------- */
  function renderContact() {
    const c = CAMPUS;
    $("#contact-info").innerHTML = `<h3>Helpdesk &amp; Kontak Resmi UM</h3>
      <a class="btn btn--accent wa" href="${OFFICIAL.pmb}" target="_blank" rel="noopener">Buka Portal Pendaftaran seleksi.um.ac.id ↗</a>
      <h4>WhatsApp Helpdesk Seleksi UM</h4>
      <div class="link-tiles">${c.whatsapp.map((w) => `<a class="link-tile" data-wa href="https://wa.me/${w.number}" target="_blank" rel="noopener"><span><strong>${esc(w.display)}</strong><small>${esc(w.label)}</small></span><span aria-hidden="true">↗</span></a>`).join("")}</div>
      <h4>Telepon &amp; Email Resmi</h4>
      <div class="info-strip">
        <div><span>Telepon Kampus</span><strong>${esc(c.phone)}</strong></div>
        ${(c.emails || []).map((em) => `<div><span>${esc(em.label)}</span><a class="info-link" href="mailto:${esc(em.addr)}">${esc(em.addr)}</a></div>`).join("")}
      </div>`;

    const off = $("#contact-official");
    if (off) {
      off.innerHTML = `<h3>Portal &amp; Media Resmi UM</h3>
        <p class="small">Pantau pengumuman resmi jadwal seleksi, akreditasi, beasiswa, dan kegiatan mahasiswa langsung dari kanal resmi UM.</p>
        <div class="link-tiles link-tiles--2 mt-xs">${c.social.map((s) => `<a class="link-tile" href="${s.href}" target="_blank" rel="noopener"><span><strong>${esc(s.label)}</strong><small>${ph(s.text)}</small></span><span aria-hidden="true">↗</span></a>`).join("")}</div>`;
    }

    /* Peta Interaktif Google Maps Kampus 1, 2 & 3 UM */
    const mapBox = $("#campus-maps");
    const list = c.campuses || [];
    if (mapBox && list.length) {
      let curIdx = 0;
      const drawMap = () => {
        const active = list[curIdx] || list[0];
        mapBox.innerHTML = `
          <div class="cmap-head">
            <div>
              <h3>Lokasi Kampus 1, 2 &amp; 3 UM</h3>
            </div>
            <p class="small">Pilih kampus untuk langsung melihat lokasi di Google Maps, detail kawasan, dan buka rute navigasi.</p>
          </div>
          <div class="cmap-layout">
            <div class="cmap-list" role="tablist" aria-label="Pilih lokasi kampus UM">
              ${list.map((k, idx) => {
                const on = idx === curIdx;
                const shortCity = (k.city || "").replace(/^Kota\s+/i, "");
                return `<button type="button" class="cmap-item${on ? " is-active" : ""}" role="tab" aria-selected="${on}" data-cidx="${idx}">
                  <div class="cmap-item__top">
                    <span class="cmap-item__num">0${idx + 1}</span>
                    <span class="cmap-item__city">${esc(k.city || "")}</span>
                  </div>
                  <strong class="cmap-item__full">${esc(k.name)}</strong>
                  <strong class="cmap-item__short">${esc(k.short || ("Kampus " + (idx + 1)))}</strong>
                  <span class="cmap-item__sub">${esc(shortCity)}</span>
                  <span class="cmap-item__addr">${esc(k.addr)}</span>
                  ${k.focus ? `<p class="cmap-item__focus">${esc(k.focus)}</p>` : ""}
                </button>`;
              }).join("")}
            </div>
            <div class="cmap-stage">
              <div class="cmap-frame">
                <iframe
                  title="Peta Google Maps ${esc(active.name)}"
                  src="${esc(active.embedUrl)}"
                  loading="lazy"
                  allowfullscreen
                  referrerpolicy="no-referrer-when-downgrade"></iframe>
              </div>
              <div class="cmap-bar">
                <div class="cmap-bar__info">
                  <div class="cmap-bar__head">
                    <strong>${esc(active.name)}</strong>
                    ${active.city ? `<span class="cmap-bar__city">${esc(active.city)}</span>` : ""}
                  </div>
                  <p class="cmap-bar__addr">${esc(active.addr)}</p>
                  ${active.focus ? `<p class="cmap-bar__focus">${esc(active.focus)}</p>` : ""}
                  ${active.access ? `<p class="cmap-bar__acc">${esc(active.access)}</p>` : ""}
                  ${active.coords ? `<small>Koordinat: ${esc(active.coords)}</small>` : ""}
                </div>
                <div class="cmap-actions">
                  <a class="btn btn--primary" href="${esc(active.dirUrl || active.mapsUrl)}" target="_blank" rel="noopener">Rute Maps →</a>
                  <a class="btn btn--secondary" href="${esc(active.mapsUrl)}" target="_blank" rel="noopener">Buka Peta ↗</a>
                </div>
              </div>
            </div>
          </div>`;
      };
      mapBox.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-cidx]");
        if (!btn) return;
        const idx = +btn.dataset.cidx;
        if (idx === curIdx || !list[idx]) return;
        curIdx = idx;
        drawMap();
        if (window.UMSfx) window.UMSfx.pop();
        const camp = list[idx];
        if (window.notifyCakra && camp) {
          const fn = window.UMVisitor && window.UMVisitor.first();
          const pref = fn ? `Hai ${fn}, ini ` : "";
          const notes = [
            `${pref}Kampus 1 Jl. Semarang · kampus utama dekat area kos & kuliner!`,
            `${pref}Kampus 2 Sawojajar · prodi PGSD & PGPAUD di Malang Timur!`,
            `${pref}Kampus 3 Kota Blitar · suasana tenang buat mahasiswa PGSD!`,
          ];
          window.notifyCakra(notes[idx] || `Menampilkan lokasi ${camp.name}`);
        }
        trackEvent("campus_map_select", { campus: list[idx].id || list[idx].name });
      });
      drawMap();
    }
    document.addEventListener("click", (e) => { const a = e.target.closest("[data-wa]"); if (a) trackEvent("whatsapp_click", { href: a.getAttribute("href") }); });
  }

  /* Konten dari panel admin (jika API aktif) menimpa data.js */
  function applyOverrides() {
    if (!apiOn()) return Promise.resolve();
    return fetch(API_BASE + "/content").then((r) => r.json()).then((o) => {
      const targets = { STATS, FAQ, SCHOLARSHIPS, CAMPUS, SITE, ADMISSION, UKT };
      for (const k in o) {
        const t = targets[k]; if (!t) continue;
        if (Array.isArray(t)) { t.length = 0; t.push(...o[k]); } else Object.assign(t, o[k]);
      }
    }).catch(() => {});
  }

  /* ---------- Audio latar Flashmob UM (mulai tepat saat klik tombol Lanjutkan di intro + looping) ---------- */
  function setupBgm() {
    const audio = $("#bgm-mars"), btn = $("#bgm-toggle");
    if (!audio || !btn) return;
    const cfg = (typeof SITE !== "undefined" && SITE.bgm) || {};
    if (cfg.src && audio.getAttribute("src") !== cfg.src) audio.src = cfg.src;
    const title = cfg.title || "Flashmob UM";
    audio.loop = true;
    audio.volume = typeof cfg.volume === "number" ? cfg.volume : 0.45;
    audio.pause();
    const label = btn.querySelector(".bgm-label");

    let userPaused = false, pausedByVideo = false;

    function setState(st) {
      btn.dataset.state = st;
      btn.setAttribute("aria-pressed", String(st === "playing"));
      if (st === "playing") {
        label.textContent = title;
        btn.setAttribute("aria-label", "Jeda lagu " + title);
      } else if (st === "waiting") {
        label.textContent = "Putar Lagu";
        btn.setAttribute("aria-label", "Putar lagu " + title);
      } else {
        label.textContent = "Lagu · Jeda";
        btn.setAttribute("aria-label", "Putar kembali lagu " + title);
      }
    }

    function tryPlay(fromGesture) {
      const p = audio.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          setState("playing");
          if (fromGesture) trackEvent("bgm_start_intro");
        }).catch(() => {
          if (!userPaused) setState("waiting");
        });
      }
    }

    audio.addEventListener("play", () => { setState("playing"); });
    audio.addEventListener("pause", () => { if (!audio.ended) setState(userPaused || pausedByVideo ? "paused" : "waiting"); });
    audio.addEventListener("ended", () => {
      if (userPaused) return;
      audio.currentTime = 0;
      audio.play().catch(() => {});
    });

    btn.addEventListener("click", () => {
      if (!audio.paused) {
        userPaused = true;
        pausedByVideo = false;
        audio.pause();
        setState("paused");
        trackEvent("bgm_pause");
      } else {
        userPaused = false;
        pausedByVideo = false;
        tryPlay(true);
        trackEvent("bgm_play");
      }
    });

    window.unlockBgmFromGesture = () => {
      if (!userPaused && !pausedByVideo && audio.paused) tryPlay(true);
    };
    window.pauseBgmForVideo = () => {
      if (!audio.paused) {
        pausedByVideo = true;
        audio.pause();
        setState("paused");
      }
    };
    window.resumeBgmFromVideo = () => {
      if (!pausedByVideo) return;
      pausedByVideo = false;
      if (!userPaused) tryPlay(false);
    };

    /* Tunggu tombol Lanjutkan di intro — tidak memutar saat load atau ketukan layar sembarangan */
    setState("waiting");
  }

  /* ---------- Intro Animasi Pembuka Cakra (selesai intro selalu mulai di Beranda paling atas) ---------- */
  function setupIntro() {
    const el = $("#intro-splash");
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const goTop = () => {
      try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }
      catch (e) { window.scrollTo(0, 0); }
    };
    const markIntroReady = () => {
      if (introReady) return;
      introReady = true;
      window.dispatchEvent(new Event("um:intro-ready"));
    };
    goTop();
    if (!el) { document.body.classList.remove("is-intro"); markIntroReady(); return; }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.hidden = true;
      document.body.classList.remove("is-intro");
      markIntroReady();
      return;
    }

    let closed = false, ready = false, readyTimer = null, midTimer = null, tapIdx = 0;
    const goBtn = $("#intro-go");
    const nameIn = $("#intro-name");
    const statusEl = $("#intro-status");
    const barFill = $("#intro-bar-fill");
    const bubbleEl = $("#intro-bubble");
    const cakraImg = $("#intro-cakra");
    const cakraBtn = $("#intro-cakra-btn");

    const setBubble = (text) => {
      if (!bubbleEl) return;
      bubbleEl.textContent = text;
      bubbleEl.classList.remove("is-pop");
      void bubbleEl.offsetWidth;
      bubbleEl.classList.add("is-pop");
    };
    const hopCakra = () => {
      if (!cakraImg) return;
      cakraImg.classList.remove("is-hop");
      void cakraImg.offsetWidth;
      cakraImg.classList.add("is-hop");
    };

    if (nameIn) {
      const savedName = window.UMVisitor ? window.UMVisitor.get() : "";
      if (savedName) {
        nameIn.value = savedName;
        setBubble(`Halo lagi, ${window.UMVisitor.first()}! 👋`);
      }
      nameIn.addEventListener("input", () => {
        if (!window.UMVisitor) return;
        window.UMVisitor.set(nameIn.value, "intro");
        const f = window.UMVisitor.first();
        setBubble(f ? `Hai ${f}! Siap kenalan sama UM? 👋` : "Yuk masuk, klik Lanjutkan!");
      });
      nameIn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && ready) {
          e.preventDefault();
          closeIntro(true);
        }
      });
    }

    midTimer = setTimeout(() => {
      if (!ready && !closed) {
        const f = window.UMVisitor && window.UMVisitor.first();
        setBubble(f ? `Siap jelajah UM, ${f}?` : "Siap kenalan sama UM?");
      }
    }, 1250);

    if (cakraBtn) {
      const taps = [
        "Hehe halo! Semangat ya!",
        "Ada 80 prodi keren di UM!",
        "Yuk gas ke Kota Malang!",
        "Klik Lanjutkan biar makin seru!",
      ];
      cakraBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        hopCakra();
        setBubble(taps[tapIdx % taps.length]);
        tapIdx += 1;
        if (window.UMSfx && window.UMSfx.tap) window.UMSfx.tap();
      });
    }

    function revealContinue() {
      if (ready || closed) return;
      ready = true;
      clearTimeout(readyTimer);
      clearTimeout(midTimer);
      el.classList.add("is-ready");
      if (statusEl) statusEl.textContent = "Siap dijelajahi!";
      const f = window.UMVisitor && window.UMVisitor.first();
      setBubble(f ? `Yuk masuk ${f}, klik Lanjutkan!` : "Yuk masuk, klik Lanjutkan!");
      hopCakra();
      if (goBtn) {
        goBtn.disabled = false;
        goBtn.removeAttribute("aria-hidden");
      }
    }

    function launchCakraFlight() {
      const heroBtn = $("#cakra-hero");
      const heroImg = heroBtn ? heroBtn.querySelector("img") : null;
      if (!heroImg) {
        document.body.classList.add("intro-done");
        setTimeout(() => { markIntroReady(); }, 600);
        return;
      }

      document.documentElement.classList.add("is-cakra-flight");
      document.body.classList.add("is-cakra-flight");
      goTop();
      window.dispatchEvent(new Event("scroll"));

      /* Kunci penuh scroll, geser sentuh, dan tombol navigasi sampai Cakra mendarat di Hero */
      const blockMove = (e) => { e.preventDefault(); };
      const blockKeys = (e) => {
        if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) {
          e.preventDefault();
        }
      };
      const pinTop = () => { if (window.scrollY > 0) goTop(); };
      const unlockFlightScroll = () => {
        document.documentElement.classList.remove("is-cakra-flight");
        document.body.classList.remove("is-cakra-flight");
        window.removeEventListener("wheel", blockMove);
        window.removeEventListener("touchmove", blockMove);
        window.removeEventListener("keydown", blockKeys);
        window.removeEventListener("scroll", pinTop);
      };
      window.addEventListener("wheel", blockMove, { passive: false });
      window.addEventListener("touchmove", blockMove, { passive: false });
      window.addEventListener("keydown", blockKeys);
      window.addEventListener("scroll", pinTop, { passive: true });

      const veil = document.createElement("div");
      veil.id = "cakra-veil";
      veil.className = "cakra-veil";
      veil.setAttribute("aria-hidden", "true");

      const fly = document.createElement("div");
      fly.id = "cakra-fly";
      fly.className = "cakra-fly";
      fly.setAttribute("aria-hidden", "true");
      fly.innerHTML = `<span class="cakra-fly__halo"></span><img src="${esc(heroImg.getAttribute("src") || "assets/img/cakra-welcome.webp")}" alt="" decoding="sync">`;

      const vw = window.innerWidth, vh = window.innerHeight;
      const startW = Math.min(212, Math.max(150, Math.round(vw * 0.40)));
      const startH = Math.round(startW * (138 / 128));
      const startCx = vw / 2, startCy = vh / 2;

      fly.style.left = (startCx - startW / 2).toFixed(1) + "px";
      fly.style.top = (startCy - startH / 2).toFixed(1) + "px";
      fly.style.width = startW + "px";
      fly.style.height = startH + "px";

      document.body.appendChild(veil);
      document.body.appendChild(fly);

      requestAnimationFrame(() => {
        veil.classList.add("is-on");
        fly.classList.add("is-center");
      });

      /* Beri jeda santai di tengah layar, lalu melayang lengkung mulus ke posisi Hero */
      setTimeout(() => {
        goTop();
        window.dispatchEvent(new Event("scroll"));
        const tr = heroImg.getBoundingClientRect();
        if (!tr.width || !tr.height) {
          veil.remove(); fly.remove();
          unlockFlightScroll();
          document.body.classList.add("intro-done");
          markIntroReady();
          return;
        }
        const targetCx = tr.left + tr.width / 2;
        const targetCy = tr.top + tr.height / 2;
        const dx = targetCx - startCx;
        const dy = targetCy - startCy;
        const sc = tr.width / startW;
        const midX = dx * 0.48;
        const midY = dy * 0.48 - Math.min(48, Math.max(26, vh * 0.055));
        const midSc = (1 + sc) * 0.52;
        const lean = dx >= 0 ? -3.5 : 3.5;

        fly.classList.add("is-flying");

        const finishLanding = () => {
          unlockFlightScroll();
          document.body.classList.add("intro-done", "is-cakra-landed");
          veil.classList.remove("is-on");
          fly.classList.add("is-handoff");
          markIntroReady();
          setTimeout(() => {
            veil.remove();
            fly.remove();
          }, 1150);
        };

        if (typeof fly.animate === "function") {
          const anim = fly.animate([
            { transform: "translate3d(0px, 0px, 0) scale(1) rotate(0deg)", offset: 0 },
            { transform: `translate3d(${midX.toFixed(1)}px, ${midY.toFixed(1)}px, 0) scale(${midSc.toFixed(4)}) rotate(${lean}deg)`, offset: 0.48 },
            { transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sc.toFixed(4)}) rotate(0deg)`, offset: 1 },
          ], {
            duration: 1320,
            easing: "cubic-bezier(.25, .8, .25, 1)",
            fill: "forwards",
          });
          anim.onfinish = finishLanding;
        } else {
          fly.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
          setTimeout(finishLanding, 1320);
        }
      }, 1100);
    }

    function closeIntro(fromGesture) {
      if (closed || !ready) return;
      closed = true;
      clearTimeout(readyTimer);
      clearTimeout(midTimer);
      if (fromGesture && window.unlockBgmFromGesture) window.unlockBgmFromGesture();
      trackEvent("intro_complete", { manual: !!fromGesture });

      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        el.hidden = true;
        document.body.classList.remove("is-intro");
        document.body.classList.add("intro-done", "is-cakra-landed");
        goTop();
        window.dispatchEvent(new Event("scroll"));
        markIntroReady();
        return;
      }

      /* 1. OUT: Intro fade gelap halus ke velvet dark, lalu 2. IN: disambut Cakra melayang di tengah -> mendarat ke Hero */
      const darkVeil = document.createElement("div");
      darkVeil.className = "intro-fade-veil";
      darkVeil.setAttribute("aria-hidden", "true");
      document.body.appendChild(darkVeil);
      el.classList.add("is-fading-dark");

      requestAnimationFrame(() => {
        darkVeil.classList.add("is-black");
      });

      setTimeout(() => {
        el.hidden = true;
        document.body.classList.remove("is-intro");
        goTop();
        window.dispatchEvent(new Event("scroll"));
        launchCakraFlight();
        requestAnimationFrame(() => {
          darkVeil.classList.remove("is-black");
          darkVeil.classList.add("is-reveal");
        });
      }, 460);

      setTimeout(() => {
        darkVeil.remove();
      }, 1260);
    }

    if (barFill) {
      barFill.addEventListener("animationend", revealContinue, { once: true });
    }
    /* Tunggu progress bar selesai (~2,6 detik), lalu tampilkan tombol Lanjutkan dan tunggu klik pengguna */
    readyTimer = setTimeout(revealContinue, 2650);

    if (goBtn) goBtn.addEventListener("click", (e) => { e.stopPropagation(); closeIntro(true); });
    document.addEventListener("keydown", function onKey(e) {
      if (closed) { document.removeEventListener("keydown", onKey); return; }
      if (!ready) return;
      const ae = document.activeElement;
      if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA")) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        document.removeEventListener("keydown", onKey);
        closeIntro(true);
      }
    });
  }

  /* ---------- Maskot Cakra Interaktif (Hero, Quiz, FAQ & Footer) ---------- */
  function setupCakra() {
    if (typeof CAKRA === "undefined") return;
    const boop = (el) => {
      if (!el) return;
      el.classList.remove("is-boop");
      void el.offsetWidth;
      el.classList.add("is-boop");
    };
    const popSay = (el, text) => {
      if (!el) return;
      el.textContent = text;
      el.classList.remove("is-pop");
      void el.offsetWidth;
      el.classList.add("is-pop");
    };

    /* Notifikasi toast Cakra kontekstual (Top-Layer popover + mendukung maskot spesifik 10 fakultas) */
    const toast = $("#cakra-toast"), toastTxt = $("#cakra-toast-txt");
    const toastImg = toast ? toast.querySelector("img") : null;
    const defaultToastSrc = (typeof CAKRA !== "undefined" && CAKRA.poses && CAKRA.poses.wave) ? CAKRA.poses.wave : "assets/img/cakra-wave.webp";
    let toastTimer = null, toastHideTimer = null;
    window.notifyCakra = (text, fac) => {
      if (!toast || !toastTxt || !text) return;
      clearTimeout(toastTimer);
      clearTimeout(toastHideTimer);
      toastTxt.textContent = text;
      if (toastImg) {
        const nextSrc = (fac && typeof fac === "object" && (fac.mascot || fac.img)) ? (fac.mascot || fac.img) : defaultToastSrc;
        if (toastImg.getAttribute("src") !== nextSrc) toastImg.setAttribute("src", nextSrc);
        toastImg.alt = fac && fac.short ? `Maskot Cakra ${fac.short}` : "";
        const ring = fac && fac.color ? (fac.color === "#FFFFFF" ? "#FFB703" : fac.color) : "";
        if (ring) {
          toast.style.setProperty("--tc", ring);
          toast.classList.add("has-fac-mascot");
        } else {
          toast.style.removeProperty("--tc");
          toast.classList.remove("has-fac-mascot");
        }
      }
      toast.hidden = false;
      if (typeof toast.showPopover === "function") {
        try { if (toast.matches(":popover-open")) toast.hidePopover(); } catch (e) {}
        try { toast.showPopover(); } catch (e) {}
      }
      toast.classList.remove("is-show");
      void toast.offsetWidth;
      toast.classList.add("is-show");
      toastTimer = setTimeout(() => {
        toast.classList.remove("is-show");
        toastHideTimer = setTimeout(() => {
          if (toast.classList.contains("is-show")) return;
          if (typeof toast.hidePopover === "function") {
            try { if (toast.matches(":popover-open")) toast.hidePopover(); } catch (e) {}
          }
          toast.hidden = true;
        }, 280);
      }, 3400);
    };

    /* 1. Hero Cakra — sapaan otomatis santai, miring ramah mengikuti kursor, & klik percikan emas */
    const heroBtn = $("#cakra-hero"), heroSay = $("#cakra-hero-say");
    const heroSec = $("#beranda");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let hi = 0, heroCycleTimer = null;
    if (heroBtn && heroSay && CAKRA.heroQuotes.length) {
      const formatHeroQuote = (idx) => {
        const f = window.UMVisitor && window.UMVisitor.first();
        const raw = CAKRA.heroQuotes[idx] || CAKRA.heroQuotes[0];
        if (!f) return raw;
        if (idx === 0) return `Halo ${f}! Aku Cakra, yuk kenalan sama UM!`;
        if (idx === 1) return `${f}, tahu nggak? Ada 80 prodi S1 & D4 siap dipilih di UM!`;
        return raw;
      };
      heroSay.textContent = formatHeroQuote(0);
      window.addEventListener("um:visitor-name", () => {
        popSay(heroSay, formatHeroQuote(hi));
      });
      const nextQuote = () => {
        hi = (hi + 1) % CAKRA.heroQuotes.length;
        popSay(heroSay, formatHeroQuote(hi));
      };
      const startAutoCycle = () => {
        if (reduced || heroCycleTimer) return;
        heroCycleTimer = setInterval(() => {
          if (document.hidden || document.querySelector("dialog[open]") || document.body.classList.contains("is-cakra-flight")) return;
          if (window.scrollY > 560) return;
          nextQuote();
        }, 8200);
      };
      if (introReady) startAutoCycle();
      else window.addEventListener("um:intro-ready", startAutoCycle, { once: true });

      heroBtn.addEventListener("click", () => {
        boop(heroBtn);
        if (heroCycleTimer) { clearInterval(heroCycleTimer); heroCycleTimer = null; startAutoCycle(); }
        nextQuote();
        if (window.UMSfx && window.UMSfx.tap) window.UMSfx.tap();
        trackEvent("cakra_tap", { spot: "hero" });
      });

      /* Desktop fine pointer: Cakra condong ramah dan pelan mengikuti kursor di area Hero */
      if (!reduced && heroSec && matchMedia("(hover: hover) and (pointer: fine)").matches) {
        heroSec.addEventListener("pointermove", (e) => {
          const r = heroSec.getBoundingClientRect();
          const nx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
          const ny = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
          heroBtn.style.setProperty("--clx", (nx * 5).toFixed(1) + "px");
          heroBtn.style.setProperty("--cly", (ny * 4).toFixed(1) + "px");
          heroBtn.style.setProperty("--clr", (nx * 3.8).toFixed(2) + "deg");
        }, { passive: true });
        heroSec.addEventListener("pointerleave", () => {
          heroBtn.style.setProperty("--clx", "0px");
          heroBtn.style.setProperty("--cly", "0px");
          heroBtn.style.setProperty("--clr", "0deg");
        });
      }
    }

    /* 2. Quiz Cakra — bereaksi otomatis tiap pertanyaan & merayakan hasil */
    const quizImg = $("#cakra-quiz-img"), quizSay = $("#cakra-quiz-say"), quizCard = $("#cakra-quiz-card");
    const quizAvatar = quizCard ? quizCard.querySelector(".cakra-avatar") : null;
    window.setCakraQuiz = (mode, stepIdx) => {
      const dlgImg = $("#q-dlg-cakra-img"), dlgSay = $("#q-dlg-cakra-say");
      const lines = CAKRA.quizSteps;
      const nextSrc = mode === "done" ? CAKRA.poses.wave : CAKRA.poses.quiz;
      const nextAlt = mode === "done"
        ? "Cakra melompat gembira merayakan hasil quiz"
        : (mode === "step" ? "Cakra sedang menebak minat prodi UM" : "Cakra siap menemani quiz minat prodi UM");
      const f = window.UMVisitor && window.UMVisitor.first();
      const nextTxt = mode === "done"
        ? (f ? `Yeay ${f}! Ini Top 3 prodi UM paling nyambung buat kamu!` : CAKRA.quizDone)
        : (mode === "step" ? (lines[Math.min(stepIdx, lines.length - 1)] || CAKRA.quizStart) : (f ? `Jawab ${QUIZ.length} soal santai bareng Cakra yuk, ${f}!` : CAKRA.quizStart));
      if (quizImg && quizSay) {
        quizImg.src = nextSrc;
        quizImg.alt = nextAlt;
        popSay(quizSay, nextTxt);
        if (mode === "done" || mode === "step") boop(quizAvatar);
      }
      if (dlgImg) { dlgImg.src = nextSrc; dlgImg.alt = nextAlt; }
      if (dlgSay) popSay(dlgSay, nextTxt);
    };
    if (quizAvatar && quizSay) {
      quizAvatar.addEventListener("click", () => {
        boop(quizAvatar);
        trackEvent("cakra_tap", { spot: "quiz" });
      });
    }

    /* 3. FAQ Cakra — bereaksi saat pertanyaan dibuka */
    const faqSay = $("#cakra-faq-say"), faqCard = $("#cakra-faq-card");
    const faqAvatar = faqCard ? faqCard.querySelector(".cakra-avatar") : null;
    let fi = 0;
    window.setCakraFaq = (idx) => {
      if (!faqSay) return;
      popSay(faqSay, idx >= 0 && CAKRA.faqReplies[idx] ? CAKRA.faqReplies[idx] : CAKRA.faqDefault);
      if (idx >= 0) boop(faqAvatar);
    };
    if (faqAvatar && faqSay) {
      faqAvatar.addEventListener("click", () => {
        fi = (fi + 1) % CAKRA.faqReplies.length;
        popSay(faqSay, CAKRA.faqReplies[fi]);
        boop(faqAvatar);
        trackEvent("cakra_tap", { spot: "faq" });
      });
    }

    /* 4. Footer Cakra — melambai & ganti pesan semangat saat disentuh */
    const ftBtn = document.querySelector('[data-cakra="footer"]'), ftSay = $("#cakra-footer-say");
    let fti = 0;
    if (ftBtn && ftSay && CAKRA.footerQuotes.length) {
      ftBtn.addEventListener("click", () => {
        fti = (fti + 1) % CAKRA.footerQuotes.length;
        popSay(ftSay, CAKRA.footerQuotes[fti]);
        boop(ftBtn);
        trackEvent("cakra_tap", { spot: "footer" });
      });
    }
  }

  /* ---------- Kunci scroll halaman belakang saat pop up (<dialog>) terbuka ---------- */
  function setupDialogScrollLock() {
    const syncLock = () => {
      const anyOpen = !!document.querySelector("dialog[open]");
      document.documentElement.classList.toggle("is-modal-open", anyOpen);
      document.body.classList.toggle("is-modal-open", anyOpen);
    };
    const mo = new MutationObserver(syncLock);
    document.querySelectorAll("dialog").forEach((dlg) => {
      mo.observe(dlg, { attributes: true, attributeFilter: ["open"] });
      dlg.addEventListener("close", syncLock);
    });
    const inScrollable = (target) => {
      if (!target || !target.closest) return false;
      if (target.closest('model-viewer, input[type="range"], .ktm-cropper__box, .finder-chips')) return true;
      const box = target.closest(".dlg__body, .wish-dlg__body, .quiz-dlg__body, .finder-dlg__body, .ktm-dlg__body, .ar-dlg__body, .share-dlg__body, .beam-dlg__body");
      if (box && box.scrollHeight > box.clientHeight + 1) return true;
      let el = target.nodeType === 1 ? target : target.parentElement;
      while (el && el !== document.body) {
        if (el.scrollWidth > el.clientWidth + 2) {
          const ox = getComputedStyle(el).overflowX;
          if (ox === "auto" || ox === "scroll") return true;
        }
        el = el.parentElement;
      }
      return false;
    };
    document.addEventListener("wheel", (e) => {
      if (!document.documentElement.classList.contains("is-modal-open")) return;
      if (!inScrollable(e.target)) e.preventDefault();
    }, { passive: false });
    document.addEventListener("touchmove", (e) => {
      if (!document.documentElement.classList.contains("is-modal-open")) return;
      if (!inScrollable(e.target)) e.preventDefault();
    }, { passive: false });
    syncLock();
  }

  /* ---------- Init ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    setupBgm();
    setupIntro();
    setupDialogScrollLock();
    applyOverrides().then(() => {
      renderHero(); renderNav(); renderStats(); setupFaculties(); renderPaths(); setupWizard();
      renderUktGuide(); renderScholarships(); setupCampus(); renderAchievements(); renderFaq(); renderContact(); setupCakra();
      setupActiveNav(); setupReveal();
      if (window.initQuiz) initQuiz();
      if (window.initCalculator) initCalculator();
      if (window.initInteractive) initInteractive();
      trackEvent("page_view", { path: location.pathname });
    });
  });
})();
