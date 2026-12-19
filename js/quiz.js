/* quiz.js — quiz minat hybrid (Bidang Minat × Jalur Kuliah × RIASEC), kartu hasil via <canvas> */
window.initQuiz = function () {
  const { $, esc } = UI;
  const box = $("#quiz-box"), dlg = $("#quiz-dialog"), DIMS = ["R", "I", "A", "S", "E", "C"];
  const DOM_KEYS = Object.keys(typeof QUIZ_DOMAINS !== "undefined" ? QUIZ_DOMAINS : {});
  const TRK_KEYS = ["edu", "pure", "voc"];
  let step = 0, answers = [];

  /* Muat & decode semua aset poster (logo UM, foto kampus, Graha Cakrawala, QR, dan maskot Cakra tiap fakultas Top 3) */
  const imgCache = new Map();
  const isHttp = location.protocol === "http:" || location.protocol === "https:";
  let exporting = false;
  let previewUrl = "";
  let previewBlob = null;
  let previewForRes = null;
  let previewPromise = null;

  function loadImgOnce(src) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.decoding = "sync";
      im.onload = () => {
        if (!im.naturalWidth) return reject(new Error("empty-img"));
        if (typeof im.decode === "function") {
          im.decode().then(() => resolve(im), () => resolve(im));
        } else {
          resolve(im);
        }
      };
      im.onerror = () => reject(new Error("load-img"));
      im.src = src;
    });
  }

  function loadImg(src) {
    if (!src) return Promise.resolve(null);
    const cached = imgCache.get(src);
    if (cached && cached.img && cached.img.complete && cached.img.naturalWidth) return Promise.resolve(cached.img);
    if (cached && cached.promise) return cached.promise;

    const p = loadImgOnce(src)
      .catch(() => {
        if (!isHttp || src.startsWith("data:")) return null;
        return fetch(src, { cache: "reload" })
          .then((r) => (r.ok ? r.blob() : null))
          .then((b) => {
            if (!b) return null;
            const u = URL.createObjectURL(b);
            return loadImgOnce(u).catch(() => { URL.revokeObjectURL(u); return null; });
          })
          .catch(() => null);
      })
      .then((im) => {
        if (im && im.naturalWidth) {
          imgCache.set(src, { img: im });
          return im;
        }
        imgCache.delete(src);
        return null;
      });
    imgCache.set(src, { promise: p });
    return p;
  }

  function getStorySrcs(res) {
    const sa = window.STORY_ASSETS || {};
    const ranked = (res && res.ranked) || [];
    const srcs = {
      emblem: sa.emblem || (typeof IMAGES !== "undefined" && IMAGES.logos && IMAGES.logos.emblem ? IMAGES.logos.emblem.src : "assets/img/logo-um.png"),
      brand:  sa.brand  || (typeof IMAGES !== "undefined" && IMAGES.logos && IMAGES.logos.brand  ? IMAGES.logos.brand.src  : "assets/img/logo-um-tlu.png"),
      cakra:  sa.cakra  || (typeof CAKRA  !== "undefined" && CAKRA.poses  && CAKRA.poses.wave    ? CAKRA.poses.wave        : "assets/img/cakra-wave.webp"),
      qr:     sa.qr     || "assets/img/qr-um-expo.png",
    };
    if (isHttp) {
      srcs.campus = "assets/img/kampus-udara.jpg";
      srcs.gracha = "assets/img/graha-cakrawala.jpg";
      ranked.slice(0, 3).forEach((item, idx) => {
        if (item && item.fac && item.fac.mascot) srcs["facMascot" + idx] = item.fac.mascot;
      });
    }
    return srcs;
  }

  function loadStoryImgs(res) {
    const srcs = getStorySrcs(res);
    const entries = Object.entries(srcs);
    return Promise.all(entries.map(([k, s]) => loadImg(s).then((im) => [k, im]))).then((pairs) => {
      const out = {};
      pairs.forEach(([k, im]) => { out[k] = im; });
      return out;
    });
  }
  loadStoryImgs();

  function ensureDialog() {
    if (!dlg) return box;
    if (!dlg.querySelector("#quiz-dlg-body")) {
      const cakraSrc = (typeof CAKRA !== "undefined" && CAKRA.poses && CAKRA.poses.quiz) ? CAKRA.poses.quiz : "assets/img/cakra-quiz.webp";
      const cakraSay = (typeof CAKRA !== "undefined" && CAKRA.quizStart) ? CAKRA.quizStart : `Jawab ${QUIZ.length} soal santai bareng Cakra yuk!`;
      dlg.innerHTML = `
        <div class="quiz-dlg__head">
          <div class="quiz-dlg__lead">
            <img id="q-dlg-cakra-img" class="quiz-dlg__cakra" src="${cakraSrc}" alt="Cakra menemani quiz" width="52" height="62" decoding="async">
            <div>
              <span class="quiz-dlg__pill">Quiz Minat Prodi UM · ${QUIZ.length} Soal</span>
              <h3 id="quiz-dialog-title">Temukan Jurusanmu di UM</h3>
              <p class="quiz-dlg__say" id="q-dlg-cakra-say">${esc(cakraSay)}</p>
            </div>
          </div>
          <button type="button" class="dlg__close quiz-dlg__close" data-quiz-close aria-label="Tutup pop up quiz">✕</button>
        </div>
        <div class="quiz-dlg__tabs" id="quiz-dlg-tabs" role="tablist" aria-label="Tampilan hasil quiz" hidden></div>
        <div class="quiz-dlg__body" id="quiz-dlg-body" aria-live="polite"></div>
        <div class="quiz-dlg__foot" id="quiz-dlg-foot" hidden></div>`;
      dlg.addEventListener("click", (e) => {
        if (e.target === dlg || e.target.closest("[data-quiz-close]")) dlg.close();
      });
    }
    if (!dlg.open) dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
    return $("#quiz-dlg-body", dlg) || box;
  }

  function renderCover(lastRes) {
    const p1 = lastRes && lastRes.ranked && lastRes.ranked[0];
    box.innerHTML = `
      <div class="quiz-cover">
        <div class="quiz-cover__meta">
          <span>${QUIZ.length} Pertanyaan</span><span>±2 Menit</span><span>80 Prodi · 10 Fakultas</span>
        </div>
        <h3 class="quiz__intro">Siap tahu prodi UM yang paling nyambung sama minatmu?</h3>
        ${p1 ? `
          <div class="quiz-done-bar">
            <div class="quiz-done-bar__txt">
              <span>Hasil terakhirmu</span>
              <strong>#1 ${esc(p1.lvl)} ${esc(p1.n)} (${p1.pct}% cocok)</strong>
            </div>
            <div class="quiz-done-bar__acts">
              <button class="btn btn--primary" type="button" id="quiz-reopen">Lihat Hasil &amp; Poster →</button>
              <button class="btn btn--secondary" type="button" id="quiz-start">Ulangi Quiz</button>
            </div>
          </div>` : `
          <div class="quiz-preview" aria-hidden="true">
            <div class="qp-row"><span>Kecocokan #1</span><div class="qp-bar"><span style="width:94%"></span></div><strong>94%</strong></div>
            <div class="qp-row"><span>Kecocokan #2</span><div class="qp-bar"><span style="width:88%"></span></div><strong>88%</strong></div>
            <div class="qp-row"><span>Kecocokan #3</span><div class="qp-bar"><span style="width:83%"></span></div><strong>83%</strong></div>
          </div>
          <button class="btn btn--primary quiz-cover__btn" type="button" id="quiz-start">Mulai Quiz Sekarang →</button>`}
      </div>`;
    const startBtn = $("#quiz-start", box);
    if (startBtn) startBtn.onclick = () => { step = 0; answers = []; trackEvent("quiz_start"); ask(); };
    const reopenBtn = $("#quiz-reopen", box);
    if (reopenBtn && lastRes) reopenBtn.onclick = () => renderResultModal(lastRes, false);
  }

  function start(openModal = false) {
    step = 0; answers = [];
    if (window.setCakraQuiz) window.setCakraQuiz("start");
    renderCover(window.__quizResult);
    if (openModal) { trackEvent("quiz_start"); ask(); }
  }

  function ask() {
    const host = ensureDialog();
    if (dlg) dlg.classList.remove("is-result");
    const tabsEl = dlg ? $("#quiz-dlg-tabs", dlg) : null;
    if (tabsEl) { tabsEl.hidden = true; tabsEl.innerHTML = ""; }
    const foot = dlg ? $("#quiz-dlg-foot", dlg) : null;
    if (foot) { foot.hidden = true; foot.innerHTML = ""; }
    const q = QUIZ[step], pct = Math.round((step / QUIZ.length) * 100), keys = ["A", "B", "C", "D", "E", "F"];
    if (window.setCakraQuiz) window.setCakraQuiz(step > 0 ? "step" : "start", Math.max(0, step - 1));
    host.innerHTML = `
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${QUIZ.length}" aria-valuenow="${step}" aria-label="Progres quiz"><span style="width:${pct}%"></span></div>
      <p class="step-meta">Pertanyaan ${step + 1} dari ${QUIZ.length}</p>
      <h3 id="q-title" tabindex="-1">${esc(q.q)}</h3>
      <div class="opts${q.grid === 2 ? " opts--grid" : ""}">${q.opts.map((o, k) => `<button type="button" class="opt ${answers[step] === k ? "sel" : ""}" data-k="${k}"><span class="opt__key">${keys[k] || k + 1}</span><span>${esc(o.t)}</span></button>`).join("")}</div>
      ${step > 0 ? `<button class="btn btn--ghost" type="button" id="quiz-back">← Kembali</button>` : ""}`;
    host.scrollTop = 0;
    const qt = $("#q-title", host);
    if (qt) qt.focus({ preventScroll: true });
    host.querySelectorAll(".opt").forEach((b) => (b.onclick = () => {
      if (window.UMSfx) window.UMSfx.pop();
      answers[step] = +b.dataset.k;
      step++;
      step < QUIZ.length ? ask() : finish();
    }));
    const back = $("#quiz-back", host); if (back) back.onclick = () => { if (window.UMSfx) window.UMSfx.pop(); step--; ask(); };
  }

  /* Mesin skoring hybrid: Bidang Minat (54%) + Jalur Kuliah (24%) + RIASEC (22%) */
  function userProfile() {
    const rSum = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
    const rMax = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
    const dSum = {};
    DOM_KEYS.forEach((k) => { dSum[k] = 0; });
    const tSum = { edu: 0, pure: 0, voc: 0 };

    QUIZ.forEach((q, i) => {
      for (const d in rSum) rMax[d] += Math.max(0, ...q.opts.map((o) => (o.w && o.w[d]) || 0));
      const o = q.opts[answers[i]];
      if (!o) return;
      if (o.w) for (const d in o.w) rSum[d] += o.w[d];
      if (o.dom) for (const k in o.dom) dSum[k] = (dSum[k] || 0) + o.dom[k];
      if (o.avoidDom) for (const k in o.avoidDom) dSum[k] = (dSum[k] || 0) + o.avoidDom[k];
      if (o.trk) for (const k in o.trk) tSum[k] = (tSum[k] || 0) + o.trk[k];
    });

    const uRiasec = DIMS.map((d) => (rMax[d] ? rSum[d] / rMax[d] : 0));

    let dPeak = 0;
    DOM_KEYS.forEach((k) => { if (dSum[k] > dPeak) dPeak = dSum[k]; });
    const dNorm = {};
    DOM_KEYS.forEach((k) => {
      dNorm[k] = dSum[k] < 0 ? -0.18 : (dPeak > 0 ? dSum[k] / dPeak : 0);
    });

    const tVals = TRK_KEYS.map((k) => tSum[k]);
    const tMax = Math.max(...tVals), tMin = Math.min(...tVals), tSpread = tMax - tMin;
    const tNorm = {};
    let chosenTrack = "flex";
    if (tSpread < 2.2) {
      TRK_KEYS.forEach((k) => { tNorm[k] = 0.88; });
    } else {
      TRK_KEYS.forEach((k) => { tNorm[k] = 0.04 + 0.96 * ((tSum[k] - tMin) / tSpread); });
      chosenTrack = TRK_KEYS.slice().sort((a, b) => tSum[b] - tSum[a])[0];
    }

    const topDom = DOM_KEYS.slice().sort((a, b) => (dSum[b] || 0) - (dSum[a] || 0))[0] || "";
    return { uRiasec, dSum, dNorm, tSum, tNorm, chosenTrack, topDom };
  }

  const cosine = (a, b) => {
    let dot = 0, na = 0, nb = 0;
    a.forEach((x, i) => { dot += x * b[i]; na += x * x; nb += b[i] * b[i]; });
    return na && nb ? dot / Math.sqrt(na * nb) : 0;
  };

  function compute() {
    const prof = userProfile();
    const u = prof.uRiasec;
    const top = DIMS.map((d, i) => [d, u[i]]).sort((a, b) => b[1] - a[1]).slice(0, 2);
    const domLabels = typeof QUIZ_DOMAINS !== "undefined" ? QUIZ_DOMAINS : {};
    const trkLabels = typeof QUIZ_TRACKS !== "undefined" ? QUIZ_TRACKS : {};

    const ranked = PRODI_PROFILES.map((p) => {
      const norm = p.v.map((x) => x / 5);
      let fac = null, item = null;
      for (const f of FACULTIES) {
        const hit = f.prodi.find((x) => x.lvl === p.lvl && x.n === p.n);
        if (hit) { fac = f; item = hit; break; }
      }
      let dTot = 0, dW = 0, bestDomKey = "", bestDomContrib = -1;
      const pDom = p.dom || {};
      for (const k in pDom) {
        const contrib = (prof.dNorm[k] || 0) * pDom[k];
        dTot += contrib;
        dW += pDom[k];
        if (contrib > bestDomContrib) { bestDomContrib = contrib; bestDomKey = k; }
      }
      const domScore = dW > 0 ? Math.max(0, dTot / dW) : 0;
      const trkScore = prof.tNorm[p.trk || "pure"] ?? 0.85;
      const rScore = cosine(u, norm);
      const raw = dW > 0 ? (0.54 * domScore + 0.24 * trkScore + 0.22 * rScore) : rScore;
      const pct = Math.round(Math.max(40, Math.min(99, ((raw - 0.06) / 0.94) * 100)));
      return {
        id: item ? item.id : "", lvl: p.lvl, n: p.n, fac, cap: item ? item.cap : null, ketat: item ? item.ketat : null,
        akr: item ? item.akr : "", career: item ? item.career : "", snbpEst: item ? item.snbpEst : null, utbkEst: item ? item.utbkEst : null,
        portfolio: item ? item.portfolio : "", snbpMapel: item ? item.snbpMapel : "",
        pct, raw, v: p.v, trk: p.trk || "pure", bestDomKey,
      };
    }).sort((a, b) => b.raw - a.raw).slice(0, 3);

    ranked.forEach((r) => {
      const best = DIMS.map((d, i) => [d, r.v[i]]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
      const shared = top.map((t) => t[0]).filter((d) => best.slice(0, 3).includes(d));
      const ds = (shared.length ? shared : top.map((t) => t[0])).slice(0, 2).map((d) => RIASEC[d].toLowerCase());
      const domPhrase = domLabels[r.bestDomKey] || "";
      const trkHint = r.trk === "voc" ? "jalur praktik Vokasi D4" : (r.trk === "edu" ? "jalur kependidikan" : "jalur S1 non-kependidikan");
      r.reason = domPhrase
        ? `Pas dengan minatmu di ${domPhrase} (${trkHint}) dan karaktermu yang ${ds.join(" serta ")}.`
        : `Cocok karena kamu cenderung ${ds.join(" dan ")}, dan prodi ini banyak memakai sisi itu.`;
    });

    return {
      ranked,
      top,
      trackKey: prof.chosenTrack,
      trackLabel: trkLabels[prof.chosenTrack] || "Fleksibel (S1 / D4)",
      topDomLabel: domLabels[prof.topDom] || "",
    };
  }

  function finish() {
    const res = compute(); window.__quizResult = res;
    if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = ""; }
    previewBlob = null; previewForRes = null; previewPromise = null;
    trackEvent("quiz_complete");
    trackEvent("quiz_result", { top3: res.ranked.map((r) => `${r.lvl} ${r.n}:${r.pct}`) });
    apiPost("/quiz-results", { top: res.ranked.map((r) => ({ prodi: `${r.lvl} ${r.n}`, pct: r.pct })), dims: res.top.map((t) => t[0]) }).catch(() => {});
    renderCover(res);
    renderResultModal(res, true);
  }

  function renderResultModal(res, celebrate) {
    const host = ensureDialog();
    if (dlg) dlg.classList.add("is-result");
    const tabsEl = dlg ? $("#quiz-dlg-tabs", dlg) : null;
    const foot = dlg ? $("#quiz-dlg-foot", dlg) : null;
    const p1 = res.ranked && res.ranked[0];
    if (window.setCakraQuiz) window.setCakraQuiz("done");
    if (celebrate && window.burstConfetti) window.burstConfetti();
    if (celebrate && window.UMSfx) window.UMSfx.fanfare();

    const tabsMarkup = `
      <button type="button" class="quiz-res-tab is-active" role="tab" aria-selected="true" data-qrtab="poster">
        <span class="quiz-res-tab__dot" aria-hidden="true"></span>Poster Hasil
      </button>
      <button type="button" class="quiz-res-tab" role="tab" aria-selected="false" data-qrtab="details">
        Detail Top 3 <b>3</b>
      </button>`;

    if (tabsEl) {
      tabsEl.innerHTML = tabsMarkup;
      tabsEl.hidden = false;
    }

    const traitPills = (res.top || []).map((t) => `<span class="quiz-prof__pill">${esc(RIASEC[t[0]] || t[0])}</span>`).join("");

    host.innerHTML = `
      <div class="quiz-res-views" id="quiz-res-views" data-tab="poster">
        <div class="quiz-res-poster-view" id="q-title" tabindex="-1">
          <figure class="quiz-poster-full${previewUrl && previewForRes === res ? "" : " is-loading"}" id="q-poster-wrap">
            <img id="q-poster-img" alt="Poster hasil quiz jurusan UM ukuran penuh"${previewUrl && previewForRes === res ? ` src="${previewUrl}"` : ""}>
          </figure>
          <button type="button" class="quiz-poster-switch" data-goto-details>
            Lihat detail poin, estimasi rapor/UTBK &amp; cek UKT →
          </button>
        </div>

        <div class="quiz-res-details">
          <div class="quiz-prof">
            <div class="quiz-prof__row">
              <span class="quiz-prof__lbl">Karakter &amp; Arahmu</span>
              <div class="quiz-prof__pills">
                ${traitPills}
                ${res.trackLabel ? `<span class="quiz-prof__pill quiz-prof__pill--track">${esc(res.trackLabel)}</span>` : ""}
              </div>
            </div>
            ${res.topDomLabel ? `<p class="quiz-prof__dom">Minat paling kuat: <strong>${esc(res.topDomLabel)}</strong></p>` : ""}
          </div>

          <ol class="results-list">${res.ranked.map((r, i) => `
            <li class="res-card" style="--fc:${r.fac ? (r.fac.ink || r.fac.color) : "#0B3C8C"};--fc-bar:${r.fac ? (r.fac.color === "#FFFFFF" ? "#0B3C8C" : r.fac.color) : "#0B3C8C"}">
              <div class="res-card__head">
                <span class="res-card__rank">#${i + 1}</span>
                <div class="res-card__title">
                  <strong>${esc(r.lvl)} ${esc(r.n)}</strong>
                  <span>${r.fac ? `${esc(r.fac.short)} · ${esc(r.fac.name)}` : ""}</span>
                </div>
                <div class="res-card__score">
                  <b>${r.pct}%</b>
                  <small>Cocok</small>
                </div>
              </div>
              <div class="bar" aria-hidden="true"><span style="width:${r.pct}%"></span></div>
              <div class="res-stats">
                ${r.akr ? `<div class="res-stat"><span>Akreditasi</span><strong>${esc(r.akr)}</strong></div>` : ""}
                ${r.cap ? `<div class="res-stat"><span>Kuota 2026 &amp; Keketatan</span><strong>${r.cap.dt} kursi · ${r.ketat.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</strong></div>` : ""}
                ${r.snbpEst ? `<div class="res-stat"><span>Est. Rapor SNBP</span><strong>${r.snbpEst[0].toLocaleString("id-ID", { minimumFractionDigits: 1 })}–${r.snbpEst[1].toLocaleString("id-ID", { minimumFractionDigits: 1 })}</strong></div>` : ""}
                ${r.utbkEst ? `<div class="res-stat"><span>Est. Skor UTBK</span><strong>${r.utbkEst[0]}–${r.utbkEst[1]}</strong></div>` : ""}
                ${r.snbpMapel ? `<div class="res-stat res-stat--full"><span>Mapel Pendukung SNBP</span><strong>${esc(r.snbpMapel)}</strong></div>` : ""}
              </div>
              ${r.portfolio ? `<p class="res-port"><b>Wajib Portofolio SNBP &amp; SNBT:</b> ${esc(r.portfolio)} (template resmi snpmb.id)</p>` : ""}
              <p class="res-reason">${esc(r.reason)}</p>
              ${r.career ? `<p class="res-career"><b>Prospek karier:</b> ${esc(r.career)}</p>` : ""}
              ${r.id ? `<div class="prodi__acts">
                <button type="button" class="prodi__calc" data-calc-prodi="${esc(r.id)}">Cek UKT &amp; IPI →</button>
                <button type="button" class="wish-btn wish-btn--sm" data-wish-toggle="${esc(r.id)}" aria-pressed="false"><span class="wish-btn__ic" aria-hidden="true">☆</span><span>Simpan</span></button>
              </div>` : ""}
            </li>`).join("")}</ol>
        </div>
      </div>`;

    const actContainer = foot || host;
    const actMarkup = `
      <div class="quiz-dlg__acts">
        <button class="btn btn--primary" type="button" id="q-share">Bagikan</button>
        <button class="btn btn--secondary" type="button" id="q-dl">Unduh Poster</button>
        <button class="btn btn--ghost" type="button" id="q-redo">Ulangi</button>
      </div>
      <p class="small quiz-dlg__msg" id="q-msg" role="status"></p>`;
    if (foot) {
      foot.innerHTML = actMarkup;
      foot.hidden = false;
    } else {
      host.insertAdjacentHTML("beforeend", actMarkup);
    }

    host.scrollTop = 0;
    const qt = $("#q-title", host);
    if (qt) qt.focus({ preventScroll: true });
    if (window.UMWishlist) window.UMWishlist.syncButtons(host);

    /* Tab switch instan (Poster Hasil Full <-> Detail Top 3) */
    const viewsEl = $("#quiz-res-views", host);
    const tabRoot = tabsEl || host;
    const setTab = (next) => {
      if (viewsEl) viewsEl.dataset.tab = next;
      tabRoot.querySelectorAll("[data-qrtab]").forEach((b) => {
        const on = b.dataset.qrtab === next;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      host.scrollTop = 0;
    };
    tabRoot.querySelectorAll("[data-qrtab]").forEach((tb) => {
      tb.onclick = () => setTab(tb.dataset.qrtab);
    });
    const gotoDet = $("[data-goto-details]", host);
    if (gotoDet) gotoDet.onclick = () => setTab("details");

    /* Render poster penuh tajam langsung begitu hasil quiz muncul (sekaligus cache instan untuk tombol Unduh) */
    const posterWrap = $("#q-poster-wrap", host), posterImg = $("#q-poster-img", host);
    if (!(previewUrl && previewForRes === res)) {
      buildPosterBlob(res).then((blob) => {
        if (!blob || window.__quizResult !== res || !posterImg || !posterImg.isConnected) return;
        previewUrl = URL.createObjectURL(blob);
        posterImg.onload = () => { if (posterWrap) posterWrap.classList.remove("is-loading"); };
        posterImg.src = previewUrl;
      }).catch(() => { if (posterWrap) posterWrap.classList.remove("is-loading"); });
    }

    $("#q-redo", actContainer).onclick = () => start(true);
    $("#q-dl", actContainer).onclick = () => exportCard((b) => {
      download(b);
      const msg = $("#q-msg", actContainer);
      if (msg) msg.textContent = "Poster hasil quiz berhasil diunduh!";
      if (window.notifyCakra) window.notifyCakra("Poster hasil quizmu berhasil diunduh! Siap masuk Story!", p1 && p1.fac);
    });
    $("#q-share", actContainer).onclick = share;
  }

  function dataUrlToBlob(url) {
    const parts = url.split(",");
    const mime = (parts[0].match(/:(.*?);/) || [])[1] || "image/png";
    const bin = atob(parts[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  function canvasToPngBlob(canvas) {
    return new Promise((resolve, reject) => {
      try {
        canvas.toBlob((b) => {
          if (b) return resolve(b);
          try { resolve(dataUrlToBlob(canvas.toDataURL("image/png"))); }
          catch (err) { reject(err); }
        }, "image/png");
      } catch (err) {
        try { resolve(dataUrlToBlob(canvas.toDataURL("image/png"))); }
        catch (err2) { reject(err2); }
      }
    });
  }

  function buildPosterBlob(res) {
    if (!res) return Promise.resolve(null);
    if (previewBlob && previewForRes === res) return Promise.resolve(previewBlob);
    if (previewPromise && previewForRes === res) return previewPromise;

    previewForRes = res;
    const fontsReady = document.fonts
      ? Promise.all([
          document.fonts.ready.catch(() => {}),
          document.fonts.load("800 48px 'Plus Jakarta Sans'").catch(() => {}),
          document.fonts.load("600 20px Inter").catch(() => {}),
        ])
      : Promise.resolve();

    previewPromise = Promise.all([loadStoryImgs(res), fontsReady])
      .then(([assets]) => canvasToPngBlob(drawCard(assets, true))
        .catch(() => canvasToPngBlob(drawCard(assets, false))))
      .then((blob) => {
        if (previewForRes === res && blob) previewBlob = blob;
        return blob;
      });
    return previewPromise;
  }

  /* Ekspor canvas ke Blob; langsung pakai cache pratinjau jika sudah siap agar unduh terasa instan */
  function exportCard(cb) {
    if (exporting) return;
    exporting = true;
    const dlBtn = $("#q-dl"), shBtn = $("#q-share"), msg = $("#q-msg");
    if (dlBtn) dlBtn.disabled = true;
    if (shBtn) shBtn.disabled = true;
    if (msg && !(previewBlob && previewForRes === window.__quizResult)) {
      msg.textContent = "Menyiapkan poster hasil quiz...";
    }

    buildPosterBlob(window.__quizResult)
      .then((blob) => { if (blob) cb(blob); })
      .catch(() => { if (msg) msg.textContent = "Gagal membuat gambar, coba tekan Unduh lagi ya."; })
      .finally(() => {
        exporting = false;
        if (dlBtn) dlBtn.disabled = false;
        if (shBtn) shBtn.disabled = false;
      });
  }

  /* Gambar foto dengan mode object-fit: cover di dalam kotak (x, y, w, h) */
  function drawCover(x, img, dx, dy, dw, dh, alignY = 0.5) {
    const ir = img.naturalWidth / img.naturalHeight, br = dw / dh;
    let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
    if (ir > br) {
      sw = Math.round(img.naturalHeight * br);
      sx = Math.round((img.naturalWidth - sw) / 2);
    } else {
      sh = Math.round(img.naturalWidth / br);
      sy = Math.round((img.naturalHeight - sh) * alignY);
    }
    x.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  /* Poster Story 1080x1920 seragam & konsisten untuk SEMUA fakultas UM:
     Foto udara Kampus 1 UM, stiker maskot Cakra fakultas #1, kartu #1/#2/#3 bergaya biru-emas UM seragam
     lengkap dengan maskot Cakra fakultas masing-masing, foto Graha Cakrawala yang jelas, QR & ajakan ke UM */
  function drawCard(assets = {}, withAssets = true) {
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1920;
    const x = c.getContext("2d");
    const res = window.__quizResult, r = res.ranked, topDims = res.top || [];
    const p1 = r[0];
    const f1 = (p1 && p1.fac) || { short: "UM", name: "Universitas Negeri Malang", color: "#0B3C8C", flag: "Biru" };

    /* Palet seragam UM (identik untuk seluruh 10 fakultas agar tidak ada hasil yang tampak polos/pudar) */
    const UM_DARK = "#061945";
    const UM_BLUE = "#0B3C8C";
    const UM_MID  = "#184FB8";
    const UM_GOLD = "#FFB703";
    const UM_GOLD_LIGHT = "#FFD452";

    const okImg = (im) => (withAssets && im && im.complete && im.naturalWidth > 0 && im.naturalHeight > 0 ? im : null);
    const em = okImg(assets.emblem);
    const br = okImg(assets.brand);
    const ck = okImg(assets.cakra);
    const fm0 = okImg(assets.facMascot0) || ck;
    const qr = okImg(assets.qr);
    const campImg = okImg(assets.campus);
    const grachaImg = okImg(assets.gracha);

    /* 1. Kertas Poster Cerah Hangat Seragam UM */
    const paper = x.createLinearGradient(0, 0, 1080, 1920);
    paper.addColorStop(0, "#FFFDF7");
    paper.addColorStop(0.52, "#F3F7FF");
    paper.addColorStop(1, "#FFF7E2");
    x.fillStyle = paper; x.fillRect(0, 0, 1080, 1920);

    const softBlob = (cx, cy, rad, col) => {
      const gr = x.createRadialGradient(cx, cy, 20, cx, cy, rad);
      gr.addColorStop(0, col); gr.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.fill();
    };
    softBlob(120, 760, 420, "rgba(11, 60, 140, 0.10)");
    softBlob(980, 1140, 420, "rgba(255, 183, 3, 0.16)");
    softBlob(140, 1440, 360, "rgba(24, 79, 184, 0.09)");

    /* Titik cetak editorial super halus di latar kertas */
    x.save();
    x.fillStyle = "rgba(11, 60, 140, 0.05)";
    for (let gy = 560; gy < 1470; gy += 34) {
      for (let gx = 46; gx < 1040; gx += 34) {
        x.beginPath(); x.arc(gx, gy, 1.8, 0, Math.PI * 2); x.fill();
      }
    }
    x.restore();

    /* 2. BANNER FOTO ASLI KAMPUS 1 UM YANG CERAH & SERAGAM (y = 0..532) */
    x.save();
    x.beginPath();
    x.moveTo(0, 0); x.lineTo(1080, 0); x.lineTo(1080, 486);
    x.quadraticCurveTo(540, 554, 0, 486);
    x.closePath();
    x.clip();

    const heroBase = x.createLinearGradient(0, 0, 1080, 530);
    heroBase.addColorStop(0, UM_DARK);
    heroBase.addColorStop(0.55, UM_BLUE);
    heroBase.addColorStop(1, UM_MID);
    x.fillStyle = heroBase; x.fillRect(0, 0, 1080, 554);

    if (campImg) {
      x.save();
      x.globalAlpha = 0.92;
      drawCover(x, campImg, 0, 0, 1080, 554, 0.42);
      x.restore();
      const shade = x.createLinearGradient(0, 0, 0, 548);
      shade.addColorStop(0, "rgba(6, 22, 64, 0.44)");
      shade.addColorStop(0.36, "rgba(11, 52, 128, 0.20)");
      shade.addColorStop(0.72, "rgba(6, 24, 68, 0.68)");
      shade.addColorStop(1, "rgba(6, 20, 58, 0.86)");
      x.fillStyle = shade; x.fillRect(0, 0, 1080, 554);

      const leftShade = x.createLinearGradient(0, 150, 720, 440);
      leftShade.addColorStop(0, "rgba(6, 20, 58, 0.68)");
      leftShade.addColorStop(0.64, "rgba(6, 20, 58, 0.22)");
      leftShade.addColorStop(1, "rgba(6, 20, 58, 0)");
      x.fillStyle = leftShade; x.fillRect(0, 0, 1080, 554);
    }

    /* Pita lengkung emas tipis di dasar banner foto */
    x.strokeStyle = UM_GOLD; x.lineWidth = 10;
    x.beginPath(); x.moveTo(0, 484); x.quadraticCurveTo(540, 552, 1080, 484); x.stroke();
    x.restore();

    /* Konfeti editorial warna UM di tepi poster */
    const bits = [
      { bx: 54, by: 536, w: 22, h: 10, rot: -0.45, col: UM_GOLD },
      { bx: 626, by: 534, w: 18, h: 9, rot: 0.36, col: UM_MID },
      { bx: 1022, by: 544, w: 20, h: 10, rot: -0.35, col: UM_BLUE },
      { bx: 996, by: 598, w: 12, h: 12, rot: 0.2, col: UM_GOLD, circ: true },
      { bx: 48, by: 1072, w: 16, h: 8, rot: 0.48, col: UM_GOLD },
      { bx: 1028, by: 1066, w: 16, h: 8, rot: -0.48, col: UM_BLUE },
    ];
    bits.forEach((b) => {
      x.save(); x.translate(b.bx, b.by); x.rotate(b.rot); x.fillStyle = b.col;
      if (b.circ) { x.beginPath(); x.arc(0, 0, b.w / 2, 0, Math.PI * 2); x.fill(); }
      else { roundRect(x, -b.w / 2, -b.h / 2, b.w, b.h, 4); x.fill(); }
      x.restore();
    });

    /* Masthead Atas: Pill Logo UM + Stempel UM EXPO Emas */
    if (em || br) {
      const bw = br ? Math.round(48 * (br.naturalWidth / br.naturalHeight)) : 0;
      const pw = em && br ? 114 + bw : (em ? 88 : 36 + bw);
      x.save();
      x.shadowColor = "rgba(6, 20, 51, 0.34)"; x.shadowBlur = 18; x.shadowOffsetY = 6;
      x.fillStyle = "#FFFFFF"; roundRect(x, 64, 50, pw, 74, 20); x.fill();
      x.restore();
      if (em) x.drawImage(em, 78, 60, 54, 54);
      if (em && br) {
        x.fillStyle = "#D6E0F0"; x.fillRect(144, 67, 2, 40);
        x.drawImage(br, 158, 63, bw, 48);
      } else if (br) {
        x.drawImage(br, 78, 63, bw, 48);
      }
      const tx = 64 + pw + 18;
      x.save();
      x.shadowColor = "rgba(4, 14, 40, 0.65)"; x.shadowBlur = 10;
      x.fillStyle = "#FFFFFF"; x.font = "800 23px 'Plus Jakarta Sans', sans-serif";
      x.fillText("Universitas Negeri Malang", tx, 83);
      x.fillStyle = "#E6F0FF"; x.font = "600 17px Inter, sans-serif";
      x.fillText("The Learning University", tx, 109);
      x.restore();
    }

    /* Stempel UM EXPO di kanan atas */
    x.save();
    x.shadowColor = "rgba(6, 20, 51, 0.34)"; x.shadowBlur = 16; x.shadowOffsetY = 5;
    const tagG = x.createLinearGradient(854, 58, 1016, 112);
    tagG.addColorStop(0, UM_GOLD_LIGHT); tagG.addColorStop(1, UM_GOLD);
    x.fillStyle = tagG; roundRect(x, 854, 60, 162, 52, 26); x.fill();
    x.restore();
    x.fillStyle = "#061433"; x.font = "800 22px 'Plus Jakarta Sans', sans-serif";
    x.textAlign = "center"; x.fillText("UM EXPO", 935, 94); x.textAlign = "left";

    /* Judul Editorial Cerah di Sisi Kiri Foto Kampus */
    x.save();
    x.shadowColor = "rgba(4, 14, 40, 0.56)"; x.shadowBlur = 14; x.shadowOffsetY = 4;
    x.fillStyle = "#FFE074"; x.font = "800 20px 'Plus Jakarta Sans', sans-serif";
    x.fillText("HASIL QUIZ JURUSAN", 64, 204);

    x.fillStyle = "#FFFFFF"; x.font = "800 68px 'Plus Jakarta Sans', sans-serif";
    x.fillText("Pilihan Jurusanku", 64, 282);
    x.fillStyle = UM_GOLD_LIGHT; x.font = "800 72px 'Plus Jakarta Sans', sans-serif";
    x.fillText("di UM!", 64, 360);
    x.restore();

    /* Garis lengkung kuas emas di bawah "di UM!" */
    x.save();
    x.strokeStyle = UM_GOLD; x.lineWidth = 7; x.lineCap = "round";
    x.beginPath(); x.moveTo(68, 376); x.quadraticCurveTo(182, 366, 286, 380); x.stroke();
    x.restore();

    x.fillStyle = "#EDF4FF"; x.font = "600 22.5px Inter, sans-serif";
    x.fillText("3 prodi yang paling nyambung sama minatku", 64, 424);

    /* 3. STIKER POLAROID MASKOT CAKRA FAKULTAS #1 — LATAR BIRU-EMAS UM SERAGAM (SEMUA FAKULTAS KONTRAS & HIDUP) */
    x.save();
    const mx = 848, my = 368;
    x.translate(mx, my);
    x.rotate(0.048);
    x.shadowColor = "rgba(6, 20, 51, 0.34)"; x.shadowBlur = 28; x.shadowOffsetY = 14;
    x.fillStyle = "#FFFFFF"; roundRect(x, -146, -168, 292, 336, 32); x.fill();
    x.shadowColor = "transparent";

    /* Latar dalam Polaroid seragam Biru Royal UM + pendar emas agar kostum Cakra (termasuk putih FIP) tetap kontras */
    const cardG = x.createLinearGradient(-132, -154, 132, 104);
    cardG.addColorStop(0, UM_DARK);
    cardG.addColorStop(0.55, UM_BLUE);
    cardG.addColorStop(1, UM_MID);
    x.fillStyle = cardG; roundRect(x, -132, -154, 264, 254, 22); x.fill();

    /* Sorot pendar emas-putih lembut di belakang Cakra */
    const halo = x.createRadialGradient(0, -24, 14, 0, -24, 118);
    halo.addColorStop(0, "rgba(255, 224, 116, 0.42)");
    halo.addColorStop(0.55, "rgba(255, 255, 255, 0.14)");
    halo.addColorStop(1, "rgba(255, 255, 255, 0)");
    x.fillStyle = halo; x.beginPath(); x.arc(0, -24, 118, 0, Math.PI * 2); x.fill();

    if (fm0) {
      const mh = 264, mw = Math.round(mh * (fm0.naturalWidth / fm0.naturalHeight));
      x.save();
      x.shadowColor = "rgba(4, 14, 40, 0.34)"; x.shadowBlur = 16; x.shadowOffsetY = 8;
      x.drawImage(fm0, Math.round(-mw / 2), -166, mw, mh);
      x.restore();
    }

    /* Caption bawah kartu Polaroid + titik warna bendera fakultas mungil */
    const capTxt = `Tim ${f1.short} nih!`;
    x.font = "800 22px 'Plus Jakarta Sans', sans-serif";
    const capW = x.measureText(capTxt).width;
    const dotR = 7, startX = -(capW + dotR * 2 + 10) / 2;
    x.fillStyle = f1.color || UM_BLUE;
    x.beginPath(); x.arc(startX + dotR, 134, dotR, 0, Math.PI * 2); x.fill();
    x.strokeStyle = "#CBD5E1"; x.lineWidth = 1.6; x.stroke();
    x.fillStyle = "#071A4B";
    x.fillText(capTxt, startX + dotR * 2 + 10, 142);
    x.restore();

    /* 4. STRIP KARAKTER MINAT NATURAL (y = 548..616) */
    if (topDims.length) {
      x.fillStyle = "#526382"; x.font = "700 19px 'Plus Jakarta Sans', sans-serif";
      x.fillText("Karakterku:", 64, 588);
      const pillBgs = [UM_BLUE, UM_GOLD];
      const pillFgs = ["#FFFFFF", "#061433"];
      let px = 186;
      topDims.slice(0, 2).forEach((d, k) => {
        const lbl = RIASEC[d[0]] || d[0];
        x.font = "800 18px 'Plus Jakarta Sans', sans-serif";
        const maxW = k === 0 ? 245 : Math.max(170, 684 - px);
        const tw = Math.min(maxW, x.measureText(lbl).width + 32);
        if (tw < 86) return;
        x.fillStyle = pillBgs[k % 2];
        roundRect(x, px, 560, tw, 42, 21); x.fill();
        x.fillStyle = pillFgs[k % 2];
        x.fillText(lbl, px + 16, 587, tw - 30);
        px += tw + 10;
      });
    }

    /* 5. KARTU #1 PALING COCOK — DESAIN BIRU-EMAS UM SERAGAM UNTUK SEMUA FAKULTAS (y = 630..1058) */
    if (p1) {
      const y1 = 630, h1 = 428, x1 = 64, w1 = 952;

      x.save();
      x.fillStyle = "rgba(11, 60, 140, 0.15)";
      roundRect(x, x1 + 8, y1 + 10, w1, h1, 34); x.fill();
      x.restore();

      x.save();
      roundRect(x, x1, y1, w1, h1, 34); x.clip();
      x.fillStyle = "#FFFFFF"; x.fillRect(x1, y1, w1, h1);

      /* Pita header seragam Biru Royal UM + strip emas tipis */
      const hBan = 122;
      const hg1 = x.createLinearGradient(x1, y1, x1 + w1, y1 + hBan);
      hg1.addColorStop(0, UM_DARK); hg1.addColorStop(0.55, UM_BLUE); hg1.addColorStop(1, UM_MID);
      x.fillStyle = hg1; x.fillRect(x1, y1, w1, hBan);

      /* Watermark singkatan fakultas halus di belakang header */
      x.save();
      x.fillStyle = "rgba(255, 255, 255, 0.10)";
      x.font = "900 124px 'Plus Jakarta Sans', sans-serif";
      x.fillText(f1.short, x1 + 492, y1 + 108);
      x.restore();

      const goldLine = x.createLinearGradient(x1, 0, x1 + w1, 0);
      goldLine.addColorStop(0, UM_GOLD); goldLine.addColorStop(0.6, UM_GOLD_LIGHT); goldLine.addColorStop(1, UM_GOLD);
      x.fillStyle = goldLine; x.fillRect(x1, y1 + hBan - 4, w1, 4);
      x.restore();

      /* Bingkai luar bersih */
      x.strokeStyle = "rgba(11, 60, 140, 0.24)";
      x.lineWidth = 2.5;
      roundRect(x, x1, y1, w1, h1, 34); x.stroke();

      /* Badge #1 Paling Cocok + Nama Fakultas dengan titik bendera kecil */
      x.fillStyle = UM_GOLD; roundRect(x, x1 + 32, y1 + 22, 224, 38, 19); x.fill();
      x.fillStyle = "#061433"; x.font = "800 18px 'Plus Jakarta Sans', sans-serif";
      x.fillText("★  #1 PALING COCOK", x1 + 50, y1 + 47);

      x.save();
      x.fillStyle = f1.color || UM_GOLD_LIGHT;
      x.beginPath(); x.arc(x1 + 42, y1 + 91, 7.5, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "rgba(255, 255, 255, 0.85)"; x.lineWidth = 2; x.stroke();
      x.restore();
      x.fillStyle = "#FFFFFF"; x.font = "800 22px 'Plus Jakarta Sans', sans-serif";
      const facSubtitle = `${f1.short} · ${f1.name}`;
      x.fillText(facSubtitle, x1 + 60, y1 + 98, 636);

      /* Stempel Persentase Besar & Jelas di Kanan */
      const sx = x1 + w1 - 110, sy = y1 + 118, sr = 74;
      x.save();
      x.shadowColor = "rgba(6, 20, 51, 0.24)"; x.shadowBlur = 22; x.shadowOffsetY = 8;
      x.fillStyle = "#FFFFFF"; x.beginPath(); x.arc(sx, sy, sr, 0, Math.PI * 2); x.fill();
      x.restore();
      x.strokeStyle = UM_GOLD; x.lineWidth = 8;
      x.beginPath(); x.arc(sx, sy, sr - 6, 0, Math.PI * 2); x.stroke();
      x.fillStyle = "#061433"; x.font = "800 48px 'Plus Jakarta Sans', sans-serif";
      x.textAlign = "center"; x.fillText(p1.pct + "%", sx, sy + 10);
      x.fillStyle = UM_BLUE; x.font = "800 15px 'Plus Jakarta Sans', sans-serif";
      x.fillText("COCOK", sx, sy + 35);
      x.textAlign = "left";

      /* Nama Prodi #1 */
      x.fillStyle = "#071A4B"; x.font = "800 42px 'Plus Jakarta Sans', sans-serif";
      const lines1 = wrapCount(x, `${p1.lvl} ${p1.n}`, x1 + 34, y1 + 178, 684, 50, 2);
      const afterTitleY = y1 + 178 + (lines1 - 1) * 50;

      /* Baris Chip Akreditasi + Kuota 2026 + Keketatan 2025 */
      let cx = x1 + 34;
      const chipY = afterTitleY + 18;
      if (p1.akr) {
        const aTxt = "Akreditasi " + p1.akr;
        const isTop = /^(Unggul|A)$/i.test(p1.akr), isHigh = /Baik Sekali/i.test(p1.akr), isMid = /^(Baik|B|Terakreditasi)$/i.test(p1.akr);
        const aBg = isTop ? "#DCFCE7" : isHigh ? "#E0F2FE" : isMid ? "#FEF3C7" : "#EDE9FE";
        const aFg = isTop ? "#166534" : isHigh ? "#075985" : isMid ? "#92400E" : "#5B21B6";
        x.font = "800 18px 'Plus Jakarta Sans', sans-serif";
        const aw = Math.min(265, x.measureText(aTxt).width + 30);
        x.fillStyle = aBg; roundRect(x, cx, chipY, aw, 38, 19); x.fill();
        x.fillStyle = aFg; x.fillText(aTxt, cx + 15, chipY + 25, aw - 28);
        cx += aw + 10;
      }
      if (p1.cap) {
        const dtTxt = `Kuota 2026: ${p1.cap.dt} kursi`;
        const ktTxt = `Keketatan: ${p1.ketat.toLocaleString("id-ID", { minimumFractionDigits: 1 })}%`;
        x.font = "700 18px Inter, sans-serif";
        const dw = x.measureText(dtTxt).width + 28, kw = x.measureText(ktTxt).width + 28;
        x.fillStyle = "#EEF4FF"; roundRect(x, cx, chipY, dw, 38, 19); x.fill();
        x.fillStyle = "#0B2559"; x.fillText(dtTxt, cx + 14, chipY + 25);
        cx += dw + 10;
        if (cx + kw <= x1 + w1 - 28) {
          x.fillStyle = "#FFF4D4"; roundRect(x, cx, chipY, kw, 38, 19); x.fill();
          x.fillStyle = "#7C4A03"; x.fillText(ktTxt, cx + 14, chipY + 25);
        }
      }

      /* Kotak Prospek Karier #1 */
      const carY = chipY + 50;
      const carH = lines1 > 1 ? 74 : 94;
      if (p1.career && carY + carH < y1 + h1 - 52) {
        x.fillStyle = "#EFF5FF";
        roundRect(x, x1 + 34, carY, w1 - 68, carH, 16); x.fill();
        x.fillStyle = UM_BLUE; roundRect(x, x1 + 34, carY, 7, carH, 4); x.fill();
        x.fillStyle = UM_BLUE; x.font = "800 15px 'Plus Jakarta Sans', sans-serif";
        x.fillText("PROSPEK KARIER", x1 + 56, carY + 25);
        x.fillStyle = "#1E293B"; x.font = "600 19px Inter, sans-serif";
        wrapEllipsis(x, p1.career, x1 + 56, carY + 53, w1 - 110, 26, lines1 > 1 ? 1 : 2);
      }

      /* Alasan natural lengkap */
      x.fillStyle = "#475569"; x.font = "500 18.5px Inter, sans-serif";
      wrapEllipsis(x, p1.reason || "", x1 + 34, y1 + h1 - 42, w1 - 68, 25, 2);
    }

    /* 6. KARTU #2 & #3 BERSEBELAHAN — DESAIN BIRU-EMAS UM SERAGAM + MASKOT CAKRA FAKULTAS MASING-MASING (y = 1084..1454) */
    [r[1], r[2]].forEach((p, idx) => {
      if (!p) return;
      const bx = idx === 0 ? 64 : 556, by = 1084, bw = 460, bh = 370;
      const fac = p.fac || {};
      const fmCard = okImg(assets["facMascot" + (idx + 1)]) || ck;

      x.save();
      x.fillStyle = "rgba(11, 60, 140, 0.14)";
      roundRect(x, bx + 6, by + 8, bw, bh, 30); x.fill();
      x.restore();

      x.save();
      roundRect(x, bx, by, bw, bh, 30); x.clip();
      x.fillStyle = "#FFFFFF"; x.fillRect(bx, by, bw, bh);

      /* Header Biru Royal UM Seragam + strip emas */
      const hBan2 = 116;
      const hg = x.createLinearGradient(bx, by, bx + bw, by + hBan2);
      hg.addColorStop(0, UM_DARK); hg.addColorStop(0.55, UM_BLUE); hg.addColorStop(1, UM_MID);
      x.fillStyle = hg; x.fillRect(bx, by, bw, hBan2);

      /* Sorot lingkaran lembut & Maskot Cakra fakultas #2 / #3 di kanan header */
      const mcx = bx + bw - 78, mcy = by + 62;
      const mHalo = x.createRadialGradient(mcx, mcy, 8, mcx, mcy, 62);
      mHalo.addColorStop(0, "rgba(255, 224, 116, 0.36)");
      mHalo.addColorStop(0.6, "rgba(255, 255, 255, 0.14)");
      mHalo.addColorStop(1, "rgba(255, 255, 255, 0)");
      x.fillStyle = mHalo; x.beginPath(); x.arc(mcx, mcy, 62, 0, Math.PI * 2); x.fill();

      if (fmCard) {
        const mh2 = 106, mw2 = Math.round(mh2 * (fmCard.naturalWidth / fmCard.naturalHeight));
        x.save();
        x.shadowColor = "rgba(4, 14, 40, 0.34)"; x.shadowBlur = 10; x.shadowOffsetY = 4;
        x.drawImage(fmCard, Math.round(mcx - mw2 / 2), by + 6, mw2, mh2);
        x.restore();
      }

      x.fillStyle = UM_GOLD; x.fillRect(bx, by + hBan2 - 3.5, bw, 3.5);
      x.restore();

      x.strokeStyle = "rgba(11, 60, 140, 0.22)";
      x.lineWidth = 2;
      roundRect(x, bx, by, bw, bh, 30); x.stroke();

      /* Badge Pilihan #2 / #3 + persentase di sisi kiri header */
      x.fillStyle = "rgba(255, 212, 82, 0.20)";
      x.strokeStyle = "rgba(255, 212, 82, 0.55)"; x.lineWidth = 1.5;
      roundRect(x, bx + 22, by + 18, 126, 34, 17); x.fill(); x.stroke();
      x.fillStyle = "#FFE074"; x.font = "800 17px 'Plus Jakarta Sans', sans-serif";
      x.fillText(`Pilihan #${idx + 2}`, bx + 42, by + 41);

      const pctTxt = p.pct + "%";
      x.fillStyle = "#FFFFFF"; x.font = "800 44px 'Plus Jakarta Sans', sans-serif";
      x.fillText(pctTxt, bx + 22, by + 98);
      const pctW = x.measureText(pctTxt).width;
      x.fillStyle = "#CFE0FF"; x.font = "800 14px 'Plus Jakarta Sans', sans-serif";
      x.fillText("COCOK", bx + 28 + pctW, by + 95);

      /* Nama Prodi #2 / #3 */
      x.fillStyle = "#071A4B"; x.font = "800 29px 'Plus Jakarta Sans', sans-serif";
      const ln = wrapCount(x, `${p.lvl} ${p.n}`, bx + 24, by + 158, bw - 48, 36, 2);
      const afterN = by + 158 + (ln - 1) * 36;

      /* Fakultas + titik warna bendera mungil */
      const fTxt = fac.short ? `${fac.short} · ${fac.name}` : "";
      if (fTxt) {
        x.save();
        x.fillStyle = fac.color || UM_BLUE;
        x.beginPath(); x.arc(bx + 31, afterN + 26, 6, 0, Math.PI * 2); x.fill();
        x.strokeStyle = "#CBD5E1"; x.lineWidth = 1.4; x.stroke();
        x.restore();
        x.fillStyle = UM_BLUE; x.font = "700 18px 'Plus Jakarta Sans', sans-serif";
        x.fillText(fTxt, bx + 46, afterN + 32, bw - 70);
      }

      /* Chip Akreditasi & Kuota */
      let cx2 = bx + 24;
      const cy2 = by + 278;
      if (p.akr) {
        const ak = p.akr.length > 14 ? p.akr.split(" ")[0] : p.akr;
        x.font = "800 16px 'Plus Jakarta Sans', sans-serif";
        const akw = x.measureText(ak).width + 24;
        x.fillStyle = "#DCFCE7"; roundRect(x, cx2, cy2, akw, 32, 16); x.fill();
        x.fillStyle = "#166534"; x.fillText(ak, cx2 + 12, cy2 + 22);
        cx2 += akw + 8;
      }
      if (p.cap) {
        const dtTxt = `Kuota ${p.cap.dt} · ${p.ketat.toLocaleString("id-ID", { minimumFractionDigits: 1 })}%`;
        x.font = "700 16px Inter, sans-serif";
        const dw = Math.min(bw - 24 - (cx2 - bx), x.measureText(dtTxt).width + 24);
        x.fillStyle = "#EEF4FF"; roundRect(x, cx2, cy2, dw, 32, 16); x.fill();
        x.fillStyle = "#0B2559"; x.fillText(dtTxt, cx2 + 12, cy2 + 22, dw - 20);
      }

      /* Progress bar seragam Biru-Emas UM */
      x.fillStyle = "#E8EFFB"; roundRect(x, bx + 24, by + 330, bw - 48, 12, 6); x.fill();
      const barG = x.createLinearGradient(bx + 24, 0, bx + bw - 24, 0);
      barG.addColorStop(0, UM_BLUE); barG.addColorStop(1, UM_GOLD);
      x.fillStyle = barG; roundRect(x, bx + 24, by + 330, Math.max(24, (bw - 48) * p.pct / 100), 12, 6); x.fill();
    });

    /* 7. BANNER AJAKAN HANGAT KE UM + QR CODE + FOTO GRAHA CAKRAWALA JELAS (y = 1482..1836) */
    const fy = 1482, fh = 352, fx = 64, fw = 952;
    x.save();
    x.shadowColor = "rgba(6, 20, 51, 0.24)"; x.shadowBlur = 28; x.shadowOffsetY = 12;
    roundRect(x, fx, fy, fw, fh, 36); x.fillStyle = UM_DARK; x.fill();
    x.restore();

    x.save();
    roundRect(x, fx, fy, fw, fh, 36); x.clip();
    const dockBg = x.createLinearGradient(fx, fy, fx + fw, fy + fh);
    dockBg.addColorStop(0, UM_DARK); dockBg.addColorStop(0.55, UM_BLUE); dockBg.addColorStop(1, UM_MID);
    x.fillStyle = dockBg; x.fillRect(fx, fy, fw, fh);
    if (grachaImg) {
      x.save();
      x.globalAlpha = 0.62;
      drawCover(x, grachaImg, fx, fy, fw, fh, 0.36);
      x.restore();
      const gShade = x.createLinearGradient(fx, fy, fx + fw, fy);
      gShade.addColorStop(0, "rgba(6, 22, 64, 0.72)");
      gShade.addColorStop(0.52, "rgba(11, 48, 122, 0.56)");
      gShade.addColorStop(1, "rgba(6, 22, 64, 0.78)");
      x.fillStyle = gShade; x.fillRect(fx, fy, fw, fh);
    }
    /* Strip aksen emas seragam di puncak banner ajakan */
    const topStrip = x.createLinearGradient(fx, fy, fx + fw, fy);
    topStrip.addColorStop(0, UM_GOLD); topStrip.addColorStop(0.5, UM_GOLD_LIGHT); topStrip.addColorStop(1, UM_GOLD);
    x.fillStyle = topStrip; x.fillRect(fx, fy, fw, 8);
    x.restore();

    /* Kiri: Kartu QR Code Tajam & Jelas */
    const qx = fx + 30, qy = fy + 40, qw = 252, qh = 276;
    x.save();
    x.shadowColor = "rgba(4, 14, 40, 0.36)"; x.shadowBlur = 18; x.shadowOffsetY = 8;
    x.fillStyle = "#FFFFFF"; roundRect(x, qx, qy, qw, qh, 26); x.fill();
    x.restore();
    if (qr) {
      x.save();
      x.imageSmoothingEnabled = false;
      x.drawImage(qr, qx + 22, qy + 18, 208, 208);
      x.restore();
    }
    x.fillStyle = "#061433"; x.font = "800 16px 'Plus Jakarta Sans', sans-serif";
    x.textAlign = "center";
    x.fillText("Scan buat coba quiz", qx + qw / 2, qy + 252);
    x.textAlign = "left";

    /* Kanan: Kalimat Ajakan Natural ke UM + Tautan Web & Media Kampus UM */
    const soc = (typeof CAMPUS !== "undefined" && Array.isArray(CAMPUS.social)) ? CAMPUS.social : [];
    const igHandle = (soc.find((s) => /instagram um/i.test(s.label)) || {}).text || "@universitasnegerimalang";
    const igSel    = (soc.find((s) => /instagram seleksi/i.test(s.label)) || {}).text || "@simaba_um";
    const webUrl   = (typeof OFFICIAL !== "undefined" && OFFICIAL.site) ? OFFICIAL.site.replace(/^https?:\/\//, "") : "um.ac.id";
    const pmbUrl   = (typeof OFFICIAL !== "undefined" && OFFICIAL.pmb)  ? OFFICIAL.pmb.replace(/^https?:\/\//, "")  : "seleksi.um.ac.id";

    const rx = qx + qw + 30, rw = fw - (rx - fx) - 30;
    x.fillStyle = "#FFD452"; x.font = "800 32px 'Plus Jakarta Sans', sans-serif";
    x.fillText("Yuk kuliah bareng di UM!", rx, qy + 34);
    x.fillStyle = "#E6F0FF"; x.font = "500 20px Inter, sans-serif";
    wrapCount(x, "Coba quiz versimu, cek 80 prodi, daya tampung, sampai tarif UKT di web UM Expo ini:", rx, qy + 68, rw - 6, 27, 2);

    /* Kotak tautan web UM Expo ini (jujur, terpisah dari portal resmi UM) */
    const r1y = qy + 114, r1h = 64;
    x.fillStyle = "#FFB703";
    roundRect(x, rx, r1y, rw - 92, r1h, 18); x.fill();
    x.fillStyle = "#061433"; x.font = "800 23px 'Plus Jakarta Sans', sans-serif";
    x.fillText("um-expo-campus.vercel.app", rx + 20, r1y + 40, rw - 130);

    /* Kotak info portal & IG kampus UM (terpisah jelas) */
    const r2y = r1y + r1h + 14, r2h = 84;
    x.fillStyle = "rgba(255, 255, 255, 0.11)";
    x.strokeStyle = "rgba(255, 255, 255, 0.24)"; x.lineWidth = 1.5;
    roundRect(x, rx, r2y, rw - 92, r2h, 18); x.fill(); x.stroke();
    drawIgIcon(x, rx + 14, r2y + 16, 52);
    x.fillStyle = "#FFFFFF"; x.font = "700 18px 'Plus Jakarta Sans', sans-serif";
    x.fillText(`${igHandle} · ${igSel}`, rx + 78, r2y + 37, rw - 182);
    x.fillStyle = "#CBE0FF"; x.font = "600 17px Inter, sans-serif";
    x.fillText(`Portal kampus: ${webUrl} · ${pmbUrl}`, rx + 78, r2y + 64, rw - 182);

    /* Cakra melambai mungil di pojok kanan bawah banner ajakan */
    if (ck) {
      const ch = 128, cw = Math.round(ch * (ck.naturalWidth / ck.naturalHeight));
      x.save();
      x.shadowColor = "rgba(4, 14, 40, 0.35)"; x.shadowBlur = 14; x.shadowOffsetY = 6;
      x.drawImage(ck, fx + fw - cw - 12, fy + fh - ch - 12, cw, ch);
      x.restore();
    }

    /* Catatan kaki jujur & natural */
    x.fillStyle = "#526382"; x.font = "600 18px Inter, sans-serif";
    x.textAlign = "center";
    x.fillText("Panduan awal berdasarkan minat, bukan tes psikologi resmi · UM Expo", 540, 1882);
    x.textAlign = "left";
    return c;
  }

  function hexAlpha(hex, a) {
    const h = String(hex || "#0B3C8C").replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }
  function wrapCount(x, t, px, py, mw, lh, maxL) {
    let line = "", n = 0;
    for (const w of String(t).split(" ")) {
      const test = line + w + " ";
      if (x.measureText(test).width > mw && line) {
        x.fillText(line.trim(), px, py + n * lh);
        line = w + " ";
        if (++n >= maxL) return n;
      } else line = test;
    }
    if (line.trim()) { x.fillText(line.trim(), px, py + n * lh); n++; }
    return Math.max(1, n);
  }
  function wrapEllipsis(x, t, px, py, mw, lh, maxL) {
    const words = String(t || "").trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = "";
    for (let i = 0; i < words.length; i++) {
      const cand = cur ? cur + " " + words[i] : words[i];
      if (x.measureText(cand).width > mw && cur) {
        lines.push(cur);
        cur = words[i];
        if (lines.length === maxL - 1) {
          let rest = words.slice(i).join(" ");
          if (x.measureText(rest).width > mw) {
            while (rest.length > 3 && x.measureText(rest + "…").width > mw) rest = rest.slice(0, -1).trimEnd();
            rest += "…";
          }
          lines.push(rest);
          cur = "";
          break;
        }
      } else cur = cand;
    }
    if (cur && lines.length < maxL) lines.push(cur);
    lines.forEach((ln, idx) => x.fillText(ln, px, py + idx * lh));
    return Math.max(1, lines.length);
  }

  /* Ikon vektor Spark & Instagram untuk kartu Story */
  function drawSparkIcon(x, ix, iy, sz) {
    x.save();
    const g = x.createLinearGradient(ix, iy, ix + sz, iy + sz);
    g.addColorStop(0, "#0B3C8C"); g.addColorStop(0.55, "#2563EB"); g.addColorStop(1, "#38BDF8");
    x.fillStyle = g; roundRect(x, ix, iy, sz, sz, 16); x.fill();
    const cx = ix + sz / 2, cy = iy + sz / 2, r = sz * 0.30;
    x.fillStyle = "#FFD15C";
    x.beginPath();
    x.moveTo(cx, cy - r); x.quadraticCurveTo(cx, cy, cx + r, cy);
    x.quadraticCurveTo(cx, cy, cx, cy + r); x.quadraticCurveTo(cx, cy, cx - r, cy);
    x.quadraticCurveTo(cx, cy, cx, cy - r); x.fill();
    x.restore();
  }
  function drawIgIcon(x, ix, iy, sz) {
    x.save();
    const g = x.createLinearGradient(ix, iy + sz, ix + sz, iy);
    g.addColorStop(0, "#FEDA75"); g.addColorStop(0.35, "#FA7E1E");
    g.addColorStop(0.68, "#D62976"); g.addColorStop(1, "#4F5BD5");
    x.fillStyle = g; roundRect(x, ix, iy, sz, sz, 16); x.fill();
    x.strokeStyle = "#FFFFFF"; x.lineWidth = 3.8;
    roundRect(x, ix + 11, iy + 11, sz - 22, sz - 22, 11); x.stroke();
    x.beginPath(); x.arc(ix + sz / 2, iy + sz / 2, sz * 0.16, 0, Math.PI * 2); x.stroke();
    x.fillStyle = "#FFFFFF";
    x.beginPath(); x.arc(ix + sz * 0.72, iy + sz * 0.28, 3.4, 0, Math.PI * 2); x.fill();
    x.restore();
  }
  function drawWebIcon(x, ix, iy, sz) {
    x.save();
    const g = x.createLinearGradient(ix, iy, ix + sz, iy + sz);
    g.addColorStop(0, "#0B3C8C"); g.addColorStop(1, "#2563EB");
    x.fillStyle = g; roundRect(x, ix, iy, sz, sz, 16); x.fill();
    const cx = ix + sz / 2, cy = iy + sz / 2, rad = sz * 0.31;
    x.strokeStyle = "#FFD15C"; x.lineWidth = 3.2;
    x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.ellipse(cx, cy, rad * 0.48, rad, 0, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.moveTo(cx - rad, cy); x.lineTo(cx + rad, cy); x.stroke();
    x.beginPath(); x.moveTo(cx - rad * 0.85, cy - rad * 0.45); x.lineTo(cx + rad * 0.85, cy - rad * 0.45); x.stroke();
    x.beginPath(); x.moveTo(cx - rad * 0.85, cy + rad * 0.45); x.lineTo(cx + rad * 0.85, cy + rad * 0.45); x.stroke();
    x.restore();
  }
  function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function wrap(x, t, px, py, mw, lh, maxL) {
    let line = "", n = 0;
    for (const w of t.split(" ")) {
      const test = line + w + " ";
      if (x.measureText(test).width > mw && line) { x.fillText(line, px, py + n * lh); line = w + " "; if (++n >= maxL) return; } else line = test;
    }
    x.fillText(line, px, py + n * lh);
  }
  function download(blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "prodi-cocok-um.png"; a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    trackEvent("quiz_download");
  }
  function share() {
    exportCard((b) => {
      const file = new File([b], "prodi-cocok-um.png", { type: "image/png" });
      const msg = $("#q-msg");
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: "Prodi cocok buat aku di UM" })
          .then(() => { if (msg) msg.textContent = "Poster siap dibagikan!"; })
          .catch(() => { if (msg) msg.textContent = ""; });
      } else {
        download(b);
        if (msg) msg.textContent = "Gambar diunduh. Unggah ke Instagram Story ya!";
      }
      trackEvent("quiz_share");
    });
  }
  start();
};
