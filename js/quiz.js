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
    const fn = window.UMVisitor && window.UMVisitor.first();
    const introH = fn
      ? `Masih bingung pilih prodi apa di UM, ${esc(fn)}? Yuk cek cocoknya di sini!`
      : "Masih bingung pilih prodi apa di UM? Yuk cek cocoknya di sini!";
    box.innerHTML = `
      <div class="quiz-cover">
        <div class="quiz-cover__meta">
          <span>${QUIZ.length} Pertanyaan</span><span>±2 Menit</span><span>80 Prodi · 10 Fakultas</span>
        </div>
        <h3 class="quiz__intro">${introH}</h3>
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
        ? `Cocok sama minatmu di bidang ${domPhrase} (${trkHint}) dan karaktermu yang ${ds.join(" dan ")}.`
        : `Cocok karena kamu cenderung ${ds.join(" dan ")}, dan prodi ini banyak memakai sisi itu.`;
    });

    return {
      ranked,
      top,
      uRiasec: prof.uRiasec,
      trackKey: prof.chosenTrack,
      trackLabel: trkLabels[prof.chosenTrack] || "Fleksibel (S1 / D4)",
      topDomKey: prof.topDom || "",
      topDomLabel: domLabels[prof.topDom] || "",
    };
  }

  function finish() {
    const res = compute(); window.__quizResult = res;
    try {
      localStorage.setItem("um_expo_quiz_v1", JSON.stringify({ uRiasec: res.uRiasec, topId: res.ranked[0] ? res.ranked[0].id : "" }));
    } catch (_) {}
    window.dispatchEvent(new CustomEvent("um:profile-updated"));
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
    const p2 = res.ranked && res.ranked[1];

    /* Pemetaan Rekomendasi UKM UM berdasarkan domain minat & RIASEC pemenang */
    function pickQuizUkm() {
      if (typeof UKM === "undefined" || !UKM.length) return null;
      const domToCat = {
        it: "Penalaran", sains: "Penalaran", eng: "Minat Khusus",
        arch_des: "Kesenian", lang: "Kesenian", cul_fash: "Kesenian",
        sport: "Olahraga", health: "Sosial", psych: "Sosial",
        comm_tour: "Penalaran", law_soc: "Penalaran", biz: "Minat Khusus",
      };
      const riasecToCat = { R: "Olahraga", I: "Penalaran", A: "Kesenian", S: "Sosial", E: "Minat Khusus", C: "Penalaran" };
      const topR = res.top && res.top[0] ? res.top[0][0] : "I";
      const targetCat = domToCat[res.topDomKey] || riasecToCat[topR] || "Penalaran";
      const hit = UKM.find((u) => u.cat === targetCat) || UKM[0];
      return { cat: hit.cat, color: hit.color, items: (hit.items || []).slice(0, 3) };
    }
    const ukmPick = pickQuizUkm();

    host.innerHTML = `
      <div class="quiz-res-views" id="quiz-res-views" data-tab="poster">
        <div class="quiz-res-poster-view" id="q-title" tabindex="-1">
          <figure class="quiz-poster-full${previewUrl && previewForRes === res ? "" : " is-loading"}" id="q-poster-wrap">
            <img id="q-poster-img" alt="Poster hasil quiz jurusan UM ukuran penuh"${previewUrl && previewForRes === res ? ` src="${previewUrl}"` : ""}>
          </figure>
          <button type="button" class="quiz-poster-switch" data-goto-details>
            Lihat detail poin, estimasi rapor/UTBK &amp; cek UKT →
          </button>
          ${p1 ? `<div class="quiz-next-bar">
            ${p2 && p1.id && p2.id ? `<button type="button" class="quiz-next-btn" data-q-duel="${esc(p1.id)}" data-q-duel-b="${esc(p2.id)}">Bandingkan #1 vs #2 →</button>` : ""}
            ${p1.fac ? `<button type="button" class="quiz-next-btn quiz-next-btn--gold" data-q-ktm-fac="${esc(p1.fac.id)}" data-q-ktm-prodi="${esc(p1.lvl + " " + p1.n)}">Bikin KTM ${esc(p1.lvl)} ${esc(p1.n)} →</button>` : ""}
          </div>` : ""}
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

          ${p1 ? `<div class="quiz-next-bar quiz-next-bar--det">
            ${p2 && p1.id && p2.id ? `<button type="button" class="quiz-next-btn" data-q-duel="${esc(p1.id)}" data-q-duel-b="${esc(p2.id)}">Bandingkan #1 vs #2 →</button>` : ""}
            ${p1.fac ? `<button type="button" class="quiz-next-btn quiz-next-btn--gold" data-q-ktm-fac="${esc(p1.fac.id)}" data-q-ktm-prodi="${esc(p1.lvl + " " + p1.n)}">Bikin KTM Prodi #1 →</button>` : ""}
          </div>` : ""}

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
                ${r.fac ? `<button type="button" class="prodi__mini-act" data-q-ktm-fac="${esc(r.fac.id)}" data-q-ktm-prodi="${esc(r.lvl + " " + r.n)}">KTM 2027</button>` : ""}
                <button type="button" class="wish-btn wish-btn--sm" data-wish-toggle="${esc(r.id)}" aria-pressed="false"><span class="wish-btn__ic" aria-hidden="true">☆</span><span>Simpan</span></button>
              </div>` : ""}
            </li>`).join("")}</ol>

          ${ukmPick ? `<div class="quiz-ukm" style="--uc:${esc(ukmPick.color)}">
            <div class="quiz-ukm__head">
              <div>
                <span class="quiz-ukm__tag">Rekomendasi UKM UM buat Kamu</span>
                <strong>Bidang ${esc(ukmPick.cat)}</strong>
              </div>
              <button type="button" class="quiz-ukm__go" data-q-ukm="${esc(ukmPick.cat)}">Jelajahi UKM →</button>
            </div>
            <div class="quiz-ukm__chips">${ukmPick.items.map((u) => `<span><strong>${esc(u.name)}</strong><small>${esc(u.focus)}</small></span>`).join("")}</div>
          </div>` : ""}
        </div>
      </div>`;

    const actContainer = foot || host;
    const actMarkup = `
      <div class="quiz-dlg__acts">
        <button class="btn btn--primary" type="button" id="q-share">Bagikan</button>
        <button class="btn btn--secondary" type="button" id="q-dl">Unduh Poster</button>
        <button class="btn btn--ghost" type="button" id="q-redo">Ulangi</button>
      </div>
      <p class="offline-lock-note" id="q-offline-note" hidden>Mode offline: hasil kecocokan prodi tetap bisa dilihat, tapi Bagikan &amp; Unduh Poster aktif saat online.</p>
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

    /* Aksi ekosistem langsung dari hasil Quiz (Bandingkan #1 vs #2, Bikin KTM Prodi #1, & UKM UM) */
    host.onclick = (ev) => {
      const duelBtn = ev.target.closest("[data-q-duel]");
      if (duelBtn) {
        if (dlg && dlg.open) dlg.close();
        setTimeout(() => {
          if (window.compareProdiPair) window.compareProdiPair(duelBtn.dataset.qDuel, duelBtn.dataset.qDuelB);
        }, 90);
        return;
      }
      const ktmBtn = ev.target.closest("[data-q-ktm-fac]");
      if (ktmBtn) {
        if (dlg && dlg.open) dlg.close();
        setTimeout(() => {
          if (window.openKtmBuilder) window.openKtmBuilder(ktmBtn.dataset.qKtmFac, ktmBtn.dataset.qKtmProdi || "");
        }, 90);
        return;
      }
      const ukmBtn = ev.target.closest("[data-q-ukm]");
      if (ukmBtn) {
        if (dlg && dlg.open) dlg.close();
        setTimeout(() => {
          if (window.openUkmCategory) window.openUkmCategory(ukmBtn.dataset.qUkm);
        }, 90);
      }
    };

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

    function syncQuizOffline() {
      const off = !!(window.UMOffline && window.UMOffline.isOffline());
      const shEl = $("#q-share", actContainer);
      const dlEl = $("#q-dl", actContainer);
      const noteEl = $("#q-offline-note", actContainer);
      if (shEl) {
        shEl.classList.toggle("is-offline-locked", off);
        shEl.setAttribute("aria-disabled", String(off));
        shEl.textContent = off ? "🔒 Bagikan (Online)" : "Bagikan";
      }
      if (dlEl) {
        dlEl.classList.toggle("is-offline-locked", off);
        dlEl.setAttribute("aria-disabled", String(off));
        dlEl.textContent = off ? "🔒 Unduh Poster (Online)" : "Unduh Poster";
      }
      if (noteEl) noteEl.hidden = !off;
    }
    syncQuizOffline();
    if (dlg) dlg._syncQuizOffline = syncQuizOffline;

    $("#q-redo", actContainer).onclick = () => start(true);
    $("#q-dl", actContainer).onclick = () => {
      if (window.UMOffline && !window.UMOffline.requireOnline("Unduh Poster Quiz")) return;
      exportCard((b) => {
        download(b);
        const msg = $("#q-msg", actContainer);
        if (msg) msg.textContent = "Poster hasil quiz berhasil diunduh!";
        if (window.notifyCakra) window.notifyCakra("Poster hasil quizmu berhasil diunduh! Siap masuk Story!", p1 && p1.fac);
      });
    };
    $("#q-share", actContainer).onclick = () => {
      if (window.UMOffline && !window.UMOffline.requireOnline("Bagikan Hasil Quiz")) return;
      share();
    };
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

    /* Palet seragam dengan tema web sekarang (Off-White #FAF9F6, Deep UM Midnight #07142E, Emas #FFC83D) */
    const UM_DARK = "#07142E";
    const UM_BLUE = "#0B1936";
    const UM_MID  = "#0D2454";
    const UM_GOLD = "#FFB703";
    const UM_GOLD_LIGHT = "#FFC83D";

    const okImg = (im) => (withAssets && im && im.complete && im.naturalWidth > 0 && im.naturalHeight > 0 ? im : null);
    const em = okImg(assets.emblem);
    const br = okImg(assets.brand);
    const ck = okImg(assets.cakra);
    const fm0 = okImg(assets.facMascot0) || ck;
    const qr = okImg(assets.qr);
    const campImg = okImg(assets.campus);
    const grachaImg = okImg(assets.gracha);

    /* 1. Kertas Off-White Bersih Senada Halaman Web (tanpa blob pelangi / dot-grid) */
    x.fillStyle = "#FAF9F6";
    x.fillRect(0, 0, 1080, 1920);

    /* 2. HEADER ARSITEKTURAL FOTO UDARA KAMPUS 1 UM (y = 0..508, lurus rapi + garis emas tipis) */
    x.save();
    x.beginPath();
    x.rect(0, 0, 1080, 508);
    x.clip();

    const heroBase = x.createLinearGradient(0, 0, 1080, 508);
    heroBase.addColorStop(0, UM_DARK);
    heroBase.addColorStop(0.6, UM_MID);
    heroBase.addColorStop(1, UM_DARK);
    x.fillStyle = heroBase; x.fillRect(0, 0, 1080, 508);

    if (campImg) {
      x.save();
      x.globalAlpha = 0.88;
      drawCover(x, campImg, 0, 0, 1080, 508, 0.40);
      x.restore();
      const shade = x.createLinearGradient(0, 0, 0, 508);
      shade.addColorStop(0, "rgba(5, 14, 34, 0.62)");
      shade.addColorStop(0.45, "rgba(7, 20, 46, 0.44)");
      shade.addColorStop(1, "rgba(5, 14, 34, 0.90)");
      x.fillStyle = shade; x.fillRect(0, 0, 1080, 508);

      const leftShade = x.createLinearGradient(0, 120, 740, 440);
      leftShade.addColorStop(0, "rgba(5, 14, 34, 0.72)");
      leftShade.addColorStop(0.66, "rgba(7, 20, 46, 0.24)");
      leftShade.addColorStop(1, "rgba(7, 20, 46, 0)");
      x.fillStyle = leftShade; x.fillRect(0, 0, 1080, 508);
    }

    /* Garis aksen emas bersih di tepi bawah header */
    x.fillStyle = UM_GOLD_LIGHT;
    x.fillRect(0, 502, 1080, 6);
    x.restore();

    /* Masthead Atas: Pill 2 Logo UM Bersih (Senada Intro & Hero) */
    if (em || br) {
      const bw = br ? Math.round(44 * (br.naturalWidth / br.naturalHeight)) : 0;
      const pw = em && br ? 110 + bw : (em ? 84 : 36 + bw);
      x.save();
      x.shadowColor = "rgba(4, 12, 32, 0.32)"; x.shadowBlur = 16; x.shadowOffsetY = 6;
      x.fillStyle = "#FAF9F6"; roundRect(x, 64, 48, pw, 70, 35); x.fill();
      x.restore();
      if (em) x.drawImage(em, 78, 58, 50, 50);
      if (em && br) {
        x.fillStyle = "rgba(11, 25, 54, 0.20)"; x.fillRect(140, 65, 2, 36);
        x.drawImage(br, 154, 61, bw, 44);
      } else if (br) {
        x.drawImage(br, 78, 61, bw, 44);
      }
    }

    /* Judul Display Tegas Senada Hero Web */
    const vName = window.UMVisitor ? window.UMVisitor.get() : "";
    const vFirst = window.UMVisitor ? window.UMVisitor.first() : "";
    const topEyebrow = vName ? `HASIL QUIZ · UNTUK ${vName.toUpperCase()}` : "HASIL QUIZ MINAT PRODI";
    const topSub = vFirst ? `3 prodi UM yang paling pas buat ${vFirst}` : "3 prodi UM yang paling pas sama minatku";
    x.save();
    x.shadowColor = "rgba(4, 12, 32, 0.56)"; x.shadowBlur = 14; x.shadowOffsetY = 4;
    x.fillStyle = "#FFC83D"; x.font = "800 19px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    x.fillText(topEyebrow, 64, 198);

    x.fillStyle = "#FFFFFF"; x.font = "800 68px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    x.fillText("Pilihan Jurusanku", 64, 276);
    x.fillStyle = UM_GOLD_LIGHT; x.font = "800 72px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    x.fillText("di UM!", 64, 354);
    x.restore();

    x.fillStyle = "rgba(240, 244, 255, 0.90)"; x.font = "500 22px 'DM Sans', system-ui, sans-serif";
    x.fillText(topSub, 64, 412);

    /* 3. KARTU MASKOT CAKRA FAKULTAS #1 — BERSIH TANPA MIRING BERLEBIH */
    x.save();
    const mx = 850, my = 356;
    x.translate(mx, my);
    x.shadowColor = "rgba(4, 12, 32, 0.34)"; x.shadowBlur = 26; x.shadowOffsetY = 12;
    x.fillStyle = "#FFFFFF"; roundRect(x, -142, -160, 284, 322, 26); x.fill();
    x.shadowColor = "transparent";

    const cardG = x.createLinearGradient(-128, -146, 128, 98);
    cardG.addColorStop(0, UM_DARK);
    cardG.addColorStop(1, UM_MID);
    x.fillStyle = cardG; roundRect(x, -128, -146, 256, 244, 18); x.fill();

    const halo = x.createRadialGradient(0, -24, 12, 0, -24, 110);
    halo.addColorStop(0, "rgba(255, 200, 61, 0.34)");
    halo.addColorStop(1, "rgba(255, 255, 255, 0)");
    x.fillStyle = halo; x.beginPath(); x.arc(0, -24, 110, 0, Math.PI * 2); x.fill();

    if (fm0) {
      const mh = 250, mw = Math.round(mh * (fm0.naturalWidth / fm0.naturalHeight));
      x.save();
      x.shadowColor = "rgba(4, 12, 32, 0.34)"; x.shadowBlur = 14; x.shadowOffsetY = 6;
      x.drawImage(fm0, Math.round(-mw / 2), -154, mw, mh);
      x.restore();
    }

    const capTxt = `Tim ${f1.short} nih!`;
    x.font = "800 21px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    const capW = x.measureText(capTxt).width;
    const dotR = 7, startX = -(capW + dotR * 2 + 10) / 2;
    x.fillStyle = f1.color || UM_BLUE;
    x.beginPath(); x.arc(startX + dotR, 128, dotR, 0, Math.PI * 2); x.fill();
    x.strokeStyle = "#CBD5E1"; x.lineWidth = 1.6; x.stroke();
    x.fillStyle = "#0B1936";
    x.fillText(capTxt, startX + dotR * 2 + 10, 136);
    x.restore();

    /* 4. STRIP KARAKTER MINAT NATURAL (y = 548..616) */
    if (topDims.length) {
      x.fillStyle = "#475569"; x.font = "700 19px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
      x.fillText("Karakterku:", 64, 588);
      const pillBgs = [UM_DARK, UM_GOLD];
      const pillFgs = ["#FFFFFF", "#0B1936"];
      let px = 186;
      topDims.slice(0, 2).forEach((d, k) => {
        const lbl = RIASEC[d[0]] || d[0];
        x.font = "800 18px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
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

      /* Pita header seragam Deep Midnight UM + garis emas tipis */
      const hBan = 122;
      x.fillStyle = UM_DARK; x.fillRect(x1, y1, w1, hBan);

      /* Watermark singkatan fakultas halus di belakang header */
      x.save();
      x.fillStyle = "rgba(255, 255, 255, 0.08)";
      x.font = "800 124px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
      x.fillText(f1.short, x1 + 492, y1 + 108);
      x.restore();

      x.fillStyle = UM_GOLD_LIGHT; x.fillRect(x1, y1 + hBan - 4, w1, 4);
      x.restore();

      /* Bingkai luar bersih hairline */
      x.strokeStyle = "rgba(11, 25, 54, 0.16)";
      x.lineWidth = 2;
      roundRect(x, x1, y1, w1, h1, 28); x.stroke();

      /* Badge #1 Paling Cocok + Nama Fakultas dengan titik bendera kecil */
      x.fillStyle = UM_GOLD; roundRect(x, x1 + 32, y1 + 22, 224, 38, 19); x.fill();
      x.fillStyle = "#0B1936"; x.font = "800 18px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
      x.fillText("★  #1 PALING COCOK", x1 + 50, y1 + 47);

      x.save();
      x.fillStyle = f1.color || UM_GOLD_LIGHT;
      x.beginPath(); x.arc(x1 + 42, y1 + 91, 7.5, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "rgba(255, 255, 255, 0.85)"; x.lineWidth = 2; x.stroke();
      x.restore();
      x.fillStyle = "#FFFFFF"; x.font = "800 22px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
      const facSubtitle = `${f1.short} · ${f1.name}`;
      x.fillText(facSubtitle, x1 + 60, y1 + 98, 636);

      /* Stempel Persentase Besar & Jelas di Kanan */
      const sx = x1 + w1 - 110, sy = y1 + 118, sr = 74;
      x.save();
      x.shadowColor = "rgba(7, 20, 46, 0.20)"; x.shadowBlur = 20; x.shadowOffsetY = 8;
      x.fillStyle = "#FFFFFF"; x.beginPath(); x.arc(sx, sy, sr, 0, Math.PI * 2); x.fill();
      x.restore();
      x.strokeStyle = UM_GOLD; x.lineWidth = 8;
      x.beginPath(); x.arc(sx, sy, sr - 6, 0, Math.PI * 2); x.stroke();
      x.fillStyle = "#0B1936"; x.font = "800 48px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
      x.textAlign = "center"; x.fillText(p1.pct + "%", sx, sy + 10);
      x.fillStyle = "#475569"; x.font = "800 15px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
      x.fillText("COCOK", sx, sy + 35);
      x.textAlign = "left";

      /* Nama Prodi #1 */
      x.fillStyle = "#0B1936"; x.font = "800 42px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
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
        x.font = "800 18px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
        const aw = Math.min(265, x.measureText(aTxt).width + 30);
        x.fillStyle = aBg; roundRect(x, cx, chipY, aw, 38, 19); x.fill();
        x.fillStyle = aFg; x.fillText(aTxt, cx + 15, chipY + 25, aw - 28);
        cx += aw + 10;
      }
      if (p1.cap) {
        const dtTxt = `Kuota 2026: ${p1.cap.dt} kursi`;
        const ktTxt = `Keketatan: ${p1.ketat.toLocaleString("id-ID", { minimumFractionDigits: 1 })}%`;
        x.font = "700 18px 'DM Sans', system-ui, sans-serif";
        const dw = x.measureText(dtTxt).width + 28, kw = x.measureText(ktTxt).width + 28;
        x.fillStyle = "#F2F1EC"; roundRect(x, cx, chipY, dw, 38, 19); x.fill();
        x.fillStyle = "#0B1936"; x.fillText(dtTxt, cx + 14, chipY + 25);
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
        x.fillStyle = "#FAF9F6";
        roundRect(x, x1 + 34, carY, w1 - 68, carH, 16); x.fill();
        x.fillStyle = UM_DARK; roundRect(x, x1 + 34, carY, 6, carH, 3); x.fill();
        x.fillStyle = UM_DARK; x.font = "800 15px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
        x.fillText("PROSPEK KARIER", x1 + 56, carY + 25);
        x.fillStyle = "#1E293B"; x.font = "600 19px 'DM Sans', system-ui, sans-serif";
        wrapEllipsis(x, p1.career, x1 + 56, carY + 53, w1 - 110, 26, lines1 > 1 ? 1 : 2);
      }

      /* Alasan natural lengkap */
      x.fillStyle = "#475569"; x.font = "500 18.5px 'DM Sans', system-ui, sans-serif";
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

      /* Header Deep Midnight Seragam + garis emas tipis */
      const hBan2 = 116;
      x.fillStyle = UM_DARK; x.fillRect(bx, by, bw, hBan2);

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

      x.strokeStyle = "rgba(11, 25, 54, 0.16)";
      x.lineWidth = 2;
      roundRect(x, bx, by, bw, bh, 26); x.stroke();

      /* Badge Pilihan #2 / #3 + persentase di sisi kiri header */
      x.fillStyle = "rgba(255, 200, 61, 0.18)";
      x.strokeStyle = "rgba(255, 200, 61, 0.55)"; x.lineWidth = 1.5;
      roundRect(x, bx + 22, by + 18, 126, 34, 17); x.fill(); x.stroke();
      x.fillStyle = "#FFC83D"; x.font = "800 17px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
      x.fillText(`Pilihan #${idx + 2}`, bx + 42, by + 41);

      const pctTxt = p.pct + "%";
      x.fillStyle = "#FFFFFF"; x.font = "800 44px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
      x.fillText(pctTxt, bx + 22, by + 98);
      const pctW = x.measureText(pctTxt).width;
      x.fillStyle = "rgba(226, 236, 255, 0.80)"; x.font = "800 14px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
      x.fillText("COCOK", bx + 28 + pctW, by + 95);

      /* Nama Prodi #2 / #3 */
      x.fillStyle = "#0B1936"; x.font = "800 29px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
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
        x.fillStyle = "#475569"; x.font = "700 18px 'DM Sans', system-ui, sans-serif";
        x.fillText(fTxt, bx + 46, afterN + 32, bw - 70);
      }

      /* Chip Akreditasi & Kuota */
      let cx2 = bx + 24;
      const cy2 = by + 278;
      if (p.akr) {
        const ak = p.akr.length > 14 ? p.akr.split(" ")[0] : p.akr;
        x.font = "800 16px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
        const akw = x.measureText(ak).width + 24;
        x.fillStyle = "#DCFCE7"; roundRect(x, cx2, cy2, akw, 32, 16); x.fill();
        x.fillStyle = "#166534"; x.fillText(ak, cx2 + 12, cy2 + 22);
        cx2 += akw + 8;
      }
      if (p.cap) {
        const dtTxt = `Kuota ${p.cap.dt} · ${p.ketat.toLocaleString("id-ID", { minimumFractionDigits: 1 })}%`;
        x.font = "700 16px 'DM Sans', system-ui, sans-serif";
        const dw = Math.min(bw - 24 - (cx2 - bx), x.measureText(dtTxt).width + 24);
        x.fillStyle = "#F2F1EC"; roundRect(x, cx2, cy2, dw, 32, 16); x.fill();
        x.fillStyle = "#0B1936"; x.fillText(dtTxt, cx2 + 12, cy2 + 22, dw - 20);
      }

      /* Progress bar seragam Deep Midnight-Emas */
      x.fillStyle = "#F2F1EC"; roundRect(x, bx + 24, by + 330, bw - 48, 10, 5); x.fill();
      const barG = x.createLinearGradient(bx + 24, 0, bx + bw - 24, 0);
      barG.addColorStop(0, UM_DARK); barG.addColorStop(1, UM_GOLD);
      x.fillStyle = barG; roundRect(x, bx + 24, by + 330, Math.max(24, (bw - 48) * p.pct / 100), 10, 5); x.fill();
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
    dockBg.addColorStop(0, UM_DARK); dockBg.addColorStop(1, UM_MID);
    x.fillStyle = dockBg; x.fillRect(fx, fy, fw, fh);
    if (grachaImg) {
      x.save();
      x.globalAlpha = 0.42;
      drawCover(x, grachaImg, fx, fy, fw, fh, 0.36);
      x.restore();
      const gShade = x.createLinearGradient(fx, fy, fx + fw, fy);
      gShade.addColorStop(0, "rgba(7, 20, 46, 0.84)");
      gShade.addColorStop(0.55, "rgba(7, 20, 46, 0.72)");
      gShade.addColorStop(1, "rgba(7, 20, 46, 0.88)");
      x.fillStyle = gShade; x.fillRect(fx, fy, fw, fh);
    }
    x.fillStyle = UM_GOLD_LIGHT; x.fillRect(fx, fy, fw, 6);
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
    x.fillStyle = "#FFD452"; x.font = "800 32px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    x.fillText("Yuk gabung kuliah di UM!", rx, qy + 34);
    x.fillStyle = "#E6F0FF"; x.font = "500 20px 'DM Sans', system-ui, sans-serif";
    wrapCount(x, "Coba quiz minat versimu, cek 80 prodi, daya tampung, sampai tarif UKT UM di sini:", rx, qy + 68, rw - 6, 27, 2);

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

    /* Catatan kaki jujur & seragam dengan footer web */
    x.fillStyle = "#475569"; x.font = "600 18px 'DM Sans', system-ui, sans-serif";
    x.textAlign = "center";
    x.fillText("Rekomendasi awal sesuai minat · um-expo-campus.vercel.app", 540, 1882);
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
    if (window.UMOffline && !window.UMOffline.requireOnline("Unduh Poster Quiz")) return;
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
    if (window.UMOffline && !window.UMOffline.requireOnline("Bagikan Hasil Quiz")) return;
    exportCard((b) => {
      const res = window.__quizResult;
      const p1 = res && res.ranked && res.ranked[0];
      const prodiTxt = p1 ? `${p1.lvl} ${p1.n}` : "prodi impianku";
      const pctTxt = p1 ? ` (${p1.pct}% cocok)` : "";
      const caption = `Barusan coba quiz jurusan UM, ternyata aku paling cocok masuk prodi ${prodiTxt}${pctTxt}! Yuk cek jurusan yang pas buat kamu di Universitas Negeri Malang:\nhttps://um-expo-campus.vercel.app`;
      const msg = $("#q-msg");
      if (window.openShareSheet) {
        window.openShareSheet({
          title: "Bagikan Poster Hasil Quiz",
          filename: "prodi-cocok-um.png",
          blob: b,
          caption,
          url: "https://um-expo-campus.vercel.app",
        });
        if (msg) msg.textContent = "";
      } else {
        download(b);
      }
      trackEvent("quiz_share");
    });
  }
  /* Hidupkan 6 tombol dimensi RIASEC di info quiz */
  const riasecWrap = $("#riasec-pills");
  const riasecTip = $("#riasec-tip");
  if (riasecWrap && riasecTip && typeof RIASEC !== "undefined") {
    const RIASEC_DESC = {
      R: "Realistic (Praktis & teknis): suka praktik langsung, alat, bengkel, lab, atau lapangan.",
      I: "Investigative (Analitis & penasaran): suka riset, eksperimen, data, logika, dan memecahkan masalah.",
      A: "Artistic (Kreatif & ekspresif): suka desain, seni, bahasa, musik, menulis, atau karya visual.",
      S: "Social (Peduli & suka membantu): suka mengajar, membimbing, konseling, atau dunia kesehatan.",
      E: "Enterprising (Pemimpin & penggerak): suka bisnis, komunikasi, organisasi, negosiasi, dan manajemen.",
      C: "Conventional (Teliti & terstruktur): suka sistem rapi, angka, keuangan, hukum, atau administrasi.",
    };
    const showDim = (btn) => {
      const dim = btn.dataset.rdim;
      riasecWrap.querySelectorAll("[data-rdim]").forEach((b) => b.classList.toggle("is-active", b === btn));
      riasecTip.textContent = RIASEC_DESC[dim] || RIASEC[dim] || "";
      riasecTip.classList.add("is-lit");
    };
    riasecWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-rdim]");
      if (!btn) return;
      if (window.UMSfx) window.UMSfx.tap();
      showDim(btn);
    });
    riasecWrap.addEventListener("pointerenter", (e) => {
      const btn = e.target.closest("[data-rdim]");
      if (btn) showDim(btn);
    }, true);
  }

  start();
  window.addEventListener("um:net-change", () => {
    if (dlg && typeof dlg._syncQuizOffline === "function") dlg._syncQuizOffline();
  });
  window.addEventListener("um:visitor-name", () => {
    const h = box && box.querySelector(".quiz__intro");
    if (h) {
      const fn = window.UMVisitor && window.UMVisitor.first();
      h.textContent = fn
        ? `Masih bingung pilih prodi apa di UM, ${fn}? Yuk cek cocoknya di sini!`
        : "Masih bingung pilih prodi apa di UM? Yuk cek cocoknya di sini!";
    }
  });
};
