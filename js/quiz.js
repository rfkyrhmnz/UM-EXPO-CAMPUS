/* quiz.js — quiz minat RIASEC, kemiripan kosinus, kartu hasil via <canvas> */
window.initQuiz = function () {
  const { $, esc } = UI;
  const box = $("#quiz-box"), DIMS = ["R", "I", "A", "S", "E", "C"];
  let step = 0, answers = [];

  /* Muat aset logo UM, maskot Cakra fakultas, foto kampus & QR (bebas CORS di HTTP/HTTPS maupun file://) */
  const logos = {};
  const isHttp = location.protocol === "http:" || location.protocol === "https:";
  function loadStoryImgs(res) {
    const sa = window.STORY_ASSETS || {};
    const p1 = res && res.ranked && res.ranked[0];
    const srcs = {
      emblem: sa.emblem || (typeof IMAGES !== "undefined" && IMAGES.logos && IMAGES.logos.emblem ? IMAGES.logos.emblem.src : ""),
      brand:  sa.brand  || (typeof IMAGES !== "undefined" && IMAGES.logos && IMAGES.logos.brand  ? IMAGES.logos.brand.src  : ""),
      cakra:  sa.cakra  || (typeof CAKRA  !== "undefined" && CAKRA.poses  && CAKRA.poses.wave    ? CAKRA.poses.wave        : ""),
      qr:     sa.qr     || "assets/img/qr-um-expo.png",
    };
    if (isHttp) {
      srcs.campus = "assets/img/kampus-udara.jpg";
      srcs.gracha = "assets/img/graha-cakrawala.jpg";
      if (p1 && p1.fac && p1.fac.mascot) srcs.facMascot = p1.fac.mascot;
    }
    const jobs = [];
    for (const k in srcs) {
      if (!srcs[k]) continue;
      if (logos[k] && logos[k].dataset && logos[k].dataset.src === srcs[k] && logos[k].complete && logos[k].naturalWidth) continue;
      const im = new Image();
      im.decoding = "async";
      im.dataset.src = srcs[k];
      jobs.push(new Promise((resv) => { im.onload = resv; im.onerror = resv; im.src = srcs[k]; }));
      logos[k] = im;
    }
    return Promise.all(jobs);
  }
  loadStoryImgs();

  function start() {
    step = 0; answers = [];
    if (window.setCakraQuiz) window.setCakraQuiz("start");
    box.innerHTML = `
      <div class="quiz-cover">
        <div class="quiz-cover__meta">
          <span>7 Pertanyaan</span><span>±1 Menit</span><span>Top 3 Prodi UM</span>
        </div>
        <h3 class="quiz__intro">Siap tahu prodi UM yang paling nyambung sama minatmu?</h3>
        <div class="quiz-preview" aria-hidden="true">
          <div class="qp-row"><span>Kecocokan #1</span><div class="qp-bar"><span style="width:92%"></span></div><strong>92%</strong></div>
          <div class="qp-row"><span>Kecocokan #2</span><div class="qp-bar"><span style="width:86%"></span></div><strong>86%</strong></div>
          <div class="qp-row"><span>Kecocokan #3</span><div class="qp-bar"><span style="width:81%"></span></div><strong>81%</strong></div>
        </div>
        <button class="btn btn--primary quiz-cover__btn" type="button" id="quiz-start">Mulai Quiz Sekarang →</button>
      </div>`;
    $("#quiz-start").onclick = () => { trackEvent("quiz_start"); ask(); };
  }
  function ask() {
    const q = QUIZ[step], pct = Math.round((step / QUIZ.length) * 100), keys = ["A", "B", "C", "D"];
    if (window.setCakraQuiz && step > 0) window.setCakraQuiz("step", step - 1);
    box.innerHTML = `
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${QUIZ.length}" aria-valuenow="${step}" aria-label="Progres quiz"><span style="width:${pct}%"></span></div>
      <p class="step-meta">Pertanyaan ${step + 1} dari ${QUIZ.length}</p>
      <h3 id="q-title" tabindex="-1">${esc(q.q)}</h3>
      <div class="opts">${q.opts.map((o, k) => `<button type="button" class="opt ${answers[step] === k ? "sel" : ""}" data-k="${k}"><span class="opt__key">${keys[k]}</span><span>${esc(o.t)}</span></button>`).join("")}</div>
      ${step > 0 ? `<button class="btn btn--ghost" type="button" id="quiz-back">← Kembali</button>` : ""}`;
    $("#q-title").focus({ preventScroll: true });
    box.querySelectorAll(".opt").forEach((b) => (b.onclick = () => { answers[step] = +b.dataset.k; step++; step < QUIZ.length ? ask() : finish(); }));
    const back = $("#quiz-back"); if (back) back.onclick = () => { step--; ask(); };
  }

  /* Vektor minat pengguna dinormalisasi terhadap skor maksimum tiap dimensi */
  function userVector() {
    const sum = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 }, max = { ...sum };
    QUIZ.forEach((q, i) => {
      q.opts.forEach((o) => { for (const d in o.w) max[d] += 0; });
      for (const d in sum) max[d] += Math.max(0, ...q.opts.map((o) => o.w[d] || 0));
      const o = q.opts[answers[i]]; for (const d in o.w) sum[d] += o.w[d];
    });
    return DIMS.map((d) => (max[d] ? sum[d] / max[d] : 0));
  }
  const cosine = (a, b) => {
    let dot = 0, na = 0, nb = 0;
    a.forEach((x, i) => { dot += x * b[i]; na += x * x; nb += b[i] * b[i]; });
    return na && nb ? dot / Math.sqrt(na * nb) : 0;
  };
  function compute() {
    const u = userVector(), top = DIMS.map((d, i) => [d, u[i]]).sort((a, b) => b[1] - a[1]).slice(0, 2);
    const ranked = PRODI_PROFILES.map((p) => {
      const norm = p.v.map((x) => x / 5);
      let fac = null, item = null;
      for (const f of FACULTIES) {
        const hit = f.prodi.find((x) => x.lvl === p.lvl && x.n === p.n);
        if (hit) { fac = f; item = hit; break; }
      }
      /* skala kecocokan: kosinus (0..1) dipetakan agar rentang lebih bermakna */
      const sim = cosine(u, norm);
      return {
        id: item ? item.id : "", lvl: p.lvl, n: p.n, fac, cap: item ? item.cap : null, ketat: item ? item.ketat : null,
        akr: item ? item.akr : "", career: item ? item.career : "", snbpEst: item ? item.snbpEst : null, utbkEst: item ? item.utbkEst : null,
        pct: Math.round(Math.max(0, Math.min(1, (sim - 0.4) / 0.6)) * 100), v: p.v,
      };
    }).sort((a, b) => b.pct - a.pct).slice(0, 3);
    ranked.forEach((r) => {
      const best = DIMS.map((d, i) => [d, r.v[i]]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
      const shared = top.map((t) => t[0]).filter((d) => best.slice(0, 3).includes(d));
      const ds = (shared.length ? shared : top.map((t) => t[0])).slice(0, 2).map((d) => RIASEC[d].toLowerCase());
      r.reason = `Cocok karena kamu cenderung ${ds.join(" dan ")}, dan prodi ini banyak memakai sisi itu.`;
    });
    return { ranked, top };
  }

  function finish() {
    const res = compute(); window.__quizResult = res;
    if (window.setCakraQuiz) window.setCakraQuiz("done");
    if (window.burstConfetti) window.burstConfetti();
    trackEvent("quiz_complete");
    trackEvent("quiz_result", { top3: res.ranked.map((r) => `${r.lvl} ${r.n}:${r.pct}`) });
    apiPost("/quiz-results", { top: res.ranked.map((r) => ({ prodi: `${r.lvl} ${r.n}`, pct: r.pct })), dims: res.top.map((t) => t[0]) }).catch(() => {});
    box.innerHTML = `
      <div class="progress"><span style="width:100%"></span></div>
      <h3 id="q-title" tabindex="-1">Prodi yang paling cocok buat kamu</h3>
      <ol class="results-list">${res.ranked.map((r, i) => `
        <li class="res" style="--fc:${r.fac ? (r.fac.ink || r.fac.color) : "#0B3C8C"};--fc-bar:${r.fac ? (r.fac.color === "#FFFFFF" ? "#0B3C8C" : r.fac.color) : "#0B3C8C"}">
          <span class="res__rank">${i + 1}</span>
          <div><strong>${esc(r.lvl)} ${esc(r.n)}</strong><span class="meta">${r.fac ? esc(r.fac.name) : ""}${r.akr ? ` · Akreditasi <strong>${esc(r.akr)}</strong>` : ""}</span>
            ${r.cap ? `<span class="meta">DT 2026: <strong>${r.cap.dt} kursi</strong> · Keketatan 2025: <strong>${r.ketat.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</strong></span>` : ""}
            ${r.snbpEst && r.utbkEst ? `<span class="meta">Est. Rapor SNBP: <strong>${r.snbpEst[0].toLocaleString("id-ID", { minimumFractionDigits: 1 })}–${r.snbpEst[1].toLocaleString("id-ID", { minimumFractionDigits: 1 })}</strong> · Est. UTBK: <strong>${r.utbkEst[0]}–${r.utbkEst[1]}</strong></span>` : ""}
            ${r.career ? `<span class="meta res__career">Prospek karier: ${esc(r.career)}</span>` : ""}
            <div class="bar" aria-hidden="true"><span style="width:${r.pct}%"></span></div>
            <span class="meta">${esc(r.reason)}</span>
            ${r.id ? `<div class="prodi__acts">
              <button type="button" class="prodi__calc" data-calc-prodi="${esc(r.id)}">Cek UKT &amp; IPI prodi ini →</button>
              <button type="button" class="wish-btn" data-wish-toggle="${esc(r.id)}" aria-pressed="false"><span class="wish-btn__ic" aria-hidden="true">☆</span><span>Simpan</span></button>
            </div>` : ""}</div>
          <span class="res__pct">${r.pct}%</span></li>`).join("")}</ol>
      <div class="hero__cta">
        <button class="btn btn--primary" type="button" id="q-share">Bagikan</button>
        <button class="btn btn--secondary" type="button" id="q-dl">Unduh gambar</button>
        <button class="btn btn--ghost" type="button" id="q-redo">Ulangi Quiz</button></div>
      <p class="small" id="q-msg" role="status"></p>`;
    $("#q-title").focus({ preventScroll: true });
    if (window.UMWishlist) window.UMWishlist.syncButtons(box);
    $("#q-redo").onclick = start;
    $("#q-dl").onclick = () => exportCard((b) => download(b));
    $("#q-share").onclick = share;
  }

  /* Ekspor canvas ke Blob; tunggu font + foto kampus + maskot fakultas + QR siap */
  function exportCard(cb) {
    const fontsReady = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
    Promise.all([loadStoryImgs(window.__quizResult), fontsReady]).then(() => {
      try {
        drawCard(true).toBlob((b) => (b ? cb(b) : drawCard(false).toBlob(cb, "image/png")), "image/png");
      } catch (e) {
        drawCard(false).toBlob(cb, "image/png");
      }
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

  /* Poster Story 1080x1920 bergaya majalah kampus cerah penuh warna: foto asli UM, maskot Cakra fakultas #1, podium Top 3, QR & ajakan kuliah di UM */
  function drawCard(withAssets = true) {
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1920;
    const x = c.getContext("2d");
    const res = window.__quizResult, r = res.ranked, topDims = res.top || [];
    const p1 = r[0];
    const f1 = (p1 && p1.fac) || { short: "UM", name: "Universitas Negeri Malang", color: "#0B3C8C", bg: ["#0B3C8C", "#2563EB"], onBg: "#FFFFFF", ink: "#0B3C8C" };
    const f1Accent = f1.color === "#FFFFFF" ? "#2563EB" : (f1.color || "#0B3C8C");
    const f1Ink = f1.ink || "#0B3C8C";
    const f1Bg0 = f1.bg ? f1.bg[0] : "#0B3C8C";
    const f1Bg1 = f1.bg ? f1.bg[1] : "#1E3A8A";
    const f1On = f1.onBg || "#FFFFFF";

    const okImg = (im) => withAssets && im && im.complete && im.naturalWidth ? im : null;
    const em = okImg(logos.emblem);
    const br = okImg(logos.brand);
    const ck = okImg(logos.cakra);
    const fm = okImg(logos.facMascot) || ck;
    const qr = okImg(logos.qr);
    const campImg = okImg(logos.campus);
    const grachaImg = okImg(logos.gracha);

    /* 1. Kertas Poster Cerah Hangat + Aksen Warna Bendera Fakultas #1 */
    const paper = x.createLinearGradient(0, 0, 1080, 1920);
    paper.addColorStop(0, "#FFFDF7");
    paper.addColorStop(0.55, "#F6F9FF");
    paper.addColorStop(1, "#FFF8E6");
    x.fillStyle = paper; x.fillRect(0, 0, 1080, 1920);

    /* Aksen warna editorial halus di sudut halaman (tanpa grid/orb sci-fi) */
    const softBlob = (cx, cy, rad, col) => {
      const gr = x.createRadialGradient(cx, cy, 20, cx, cy, rad);
      gr.addColorStop(0, col); gr.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.fill();
    };
    softBlob(120, 740, 420, hexAlpha(f1Accent, 0.14));
    softBlob(980, 1180, 420, "rgba(255, 183, 3, 0.16)");
    softBlob(160, 1440, 360, "rgba(11, 60, 140, 0.09)");

    /* Titik motif cetak editorial super halus di latar kertas */
    x.save();
    x.fillStyle = "rgba(11, 60, 140, 0.055)";
    for (let gy = 590; gy < 1470; gy += 34) {
      for (let gx = 46; gx < 1040; gx += 34) {
        x.beginPath(); x.arc(gx, gy, 1.8, 0, Math.PI * 2); x.fill();
      }
    }
    x.restore();

    /* 2. BANNER FOTO ASLI KAMPUS UM YANG CERAH & PENUH WARNA (y = 0..540) */
    x.save();
    x.beginPath();
    x.moveTo(0, 0); x.lineTo(1080, 0); x.lineTo(1080, 496);
    x.quadraticCurveTo(540, 568, 0, 496);
    x.closePath();
    x.clip();

    const heroBase = x.createLinearGradient(0, 0, 1080, 540);
    heroBase.addColorStop(0, "#0A2D78");
    heroBase.addColorStop(0.6, "#1746A2");
    heroBase.addColorStop(1, f1Accent);
    x.fillStyle = heroBase; x.fillRect(0, 0, 1080, 568);

    if (campImg) {
      x.save();
      x.globalAlpha = 0.88;
      drawCover(x, campImg, 0, 0, 1080, 568, 0.42);
      x.restore();
      /* Gradasi bawah & kiri yang hangat agar foto kampus tetap cerah tapi teks super terbaca */
      const shade = x.createLinearGradient(0, 0, 0, 560);
      shade.addColorStop(0, "rgba(8, 28, 78, 0.48)");
      shade.addColorStop(0.38, "rgba(11, 52, 128, 0.24)");
      shade.addColorStop(0.72, "rgba(7, 26, 74, 0.72)");
      shade.addColorStop(1, "rgba(6, 20, 58, 0.90)");
      x.fillStyle = shade; x.fillRect(0, 0, 1080, 568);

      const leftShade = x.createLinearGradient(0, 160, 740, 440);
      leftShade.addColorStop(0, "rgba(6, 22, 64, 0.68)");
      leftShade.addColorStop(0.65, "rgba(6, 22, 64, 0.22)");
      leftShade.addColorStop(1, "rgba(6, 22, 64, 0)");
      x.fillStyle = leftShade; x.fillRect(0, 0, 1080, 568);
    }

    /* Garis lengkung pita emas tipis di dasar banner foto */
    x.strokeStyle = "#FFB703"; x.lineWidth = 10;
    x.beginPath(); x.moveTo(0, 494); x.quadraticCurveTo(540, 566, 1080, 494); x.stroke();
    x.restore();

    /* Konfeti warna-warni ceria di tepi atas kertas poster */
    const bits = [
      { bx: 58, by: 548, w: 22, h: 10, rot: -0.45, col: "#FFB703" },
      { bx: 616, by: 544, w: 18, h: 9, rot: 0.38, col: f1Accent },
      { bx: 1018, by: 556, w: 20, h: 10, rot: -0.35, col: "#0B3C8C" },
      { bx: 992, by: 612, w: 12, h: 12, rot: 0.2, col: "#FFB703", circ: true },
      { bx: 52, by: 1098, w: 16, h: 8, rot: 0.5, col: "#22C55E" },
      { bx: 1024, by: 1088, w: 16, h: 8, rot: -0.5, col: "#EC4899" },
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
      x.fillStyle = "#FFFFFF"; roundRect(x, 64, 54, pw, 74, 20); x.fill();
      x.restore();
      if (em) x.drawImage(em, 78, 64, 54, 54);
      if (em && br) {
        x.fillStyle = "#D6E0F0"; x.fillRect(144, 71, 2, 40);
        x.drawImage(br, 158, 67, bw, 48);
      } else if (br) {
        x.drawImage(br, 78, 67, bw, 48);
      }
      const tx = 64 + pw + 18;
      x.save();
      x.shadowColor = "rgba(4, 14, 40, 0.65)"; x.shadowBlur = 10;
      x.fillStyle = "#FFFFFF"; x.font = "800 23px 'Plus Jakarta Sans', sans-serif";
      x.fillText("Universitas Negeri Malang", tx, 87);
      x.fillStyle = "#E6F0FF"; x.font = "600 17px Inter, sans-serif";
      x.fillText("The Learning University", tx, 113);
      x.restore();
    }

    /* Stempel UM EXPO di kanan atas */
    x.save();
    x.shadowColor = "rgba(6, 20, 51, 0.34)"; x.shadowBlur = 16; x.shadowOffsetY = 5;
    const tagG = x.createLinearGradient(854, 62, 1016, 116);
    tagG.addColorStop(0, "#FFD452"); tagG.addColorStop(1, "#FFB703");
    x.fillStyle = tagG; roundRect(x, 854, 64, 162, 52, 26); x.fill();
    x.restore();
    x.fillStyle = "#061433"; x.font = "800 22px 'Plus Jakarta Sans', sans-serif";
    x.textAlign = "center"; x.fillText("UM EXPO", 935, 98); x.textAlign = "left";

    /* Judul Editorial Cerah di Sisi Kiri Foto Kampus */
    x.save();
    x.shadowColor = "rgba(4, 14, 40, 0.55)"; x.shadowBlur = 14; x.shadowOffsetY = 4;
    x.fillStyle = "#FFE074"; x.font = "800 20px 'Plus Jakarta Sans', sans-serif";
    x.fillText("HASIL QUIZ JURUSAN", 64, 212);

    x.fillStyle = "#FFFFFF"; x.font = "800 72px 'Plus Jakarta Sans', sans-serif";
    x.fillText("Pilihan Jurusanku", 64, 294);
    x.fillStyle = "#FFD452"; x.font = "800 76px 'Plus Jakarta Sans', sans-serif";
    x.fillText("di UM!", 64, 376);
    x.restore();

    /* Garis lengkung kuas emas di bawah "di UM!" */
    x.save();
    x.strokeStyle = "#FFB703"; x.lineWidth = 7; x.lineCap = "round";
    x.beginPath(); x.moveTo(68, 392); x.quadraticCurveTo(184, 382, 292, 396); x.stroke();
    x.restore();

    x.fillStyle = "#EDF4FF"; x.font = "600 23px Inter, sans-serif";
    x.fillText("3 prodi yang paling nyambung sama minatku", 64, 438);

    /* 3. STIKER MASKOT CAKRA BERKOSTUM FAKULTAS #1 (tumpuk kreatif di kanan atas) */
    x.save();
    const mx = 844, my = 382;
    x.translate(mx, my);
    x.rotate(0.055);
    /* Bingkai kartu foto/stiker berwarna bendera fakultas #1 */
    x.shadowColor = "rgba(6, 20, 51, 0.32)"; x.shadowBlur = 28; x.shadowOffsetY = 14;
    x.fillStyle = "#FFFFFF"; roundRect(x, -148, -172, 296, 344, 34); x.fill();
    x.shadowColor = "transparent";
    const cardG = x.createLinearGradient(-134, -158, 134, 108);
    cardG.addColorStop(0, f1Bg0); cardG.addColorStop(1, f1Bg1);
    x.fillStyle = cardG; roundRect(x, -134, -158, 268, 262, 24); x.fill();
    if (f1.color === "#FFFFFF") {
      x.strokeStyle = "#D4E0F4"; x.lineWidth = 2;
      roundRect(x, -134, -158, 268, 262, 24); x.stroke();
    }
    /* Lingkaran cahaya lembut di belakang maskot */
    x.fillStyle = f1.light ? "rgba(255, 255, 255, 0.56)" : "rgba(255, 255, 255, 0.22)";
    x.beginPath(); x.arc(0, -24, 104, 0, Math.PI * 2); x.fill();
    /* Maskot Cakra berkostum fakultas #1 */
    if (fm) {
      const mh = 278, mw = Math.round(mh * (fm.naturalWidth / fm.naturalHeight));
      x.save();
      x.shadowColor = "rgba(6, 20, 51, 0.26)"; x.shadowBlur = 16; x.shadowOffsetY = 8;
      x.drawImage(fm, Math.round(-mw / 2), -174, mw, mh);
      x.restore();
    }
    /* Caption bawah kartu Polaroid */
    x.fillStyle = "#0B2559"; x.font = "800 23px 'Plus Jakarta Sans', sans-serif";
    x.textAlign = "center";
    x.fillText(`Tim ${f1.short} nih!`, 0, 146);
    x.textAlign = "left";
    x.restore();

    /* 4. STRIP KARAKTER MINAT NATURAL (y = 562..634) */
    if (topDims.length) {
      x.fillStyle = "#526382"; x.font = "700 19px 'Plus Jakarta Sans', sans-serif";
      x.fillText("Karakterku:", 64, 601);
      const pillBgs = ["#0B3C8C", "#FFB703"];
      const pillFgs = ["#FFFFFF", "#061433"];
      let px = 186;
      topDims.slice(0, 2).forEach((d, k) => {
        const lbl = RIASEC[d[0]] || d[0];
        x.font = "800 18px 'Plus Jakarta Sans', sans-serif";
        const maxW = k === 0 ? 260 : Math.max(180, 720 - px);
        const tw = Math.min(maxW, x.measureText(lbl).width + 32);
        if (tw < 90) return;
        x.fillStyle = pillBgs[k % 2];
        roundRect(x, px, 573, tw, 42, 21); x.fill();
        x.fillStyle = pillFgs[k % 2];
        x.fillText(lbl, px + 16, 600, tw - 30);
        px += tw + 10;
      });
    }

    /* 5. KARTU #1 PALING COCOK — GAYA TIKET KOLEKTOR FAKULTAS PENUH WARNA (y = 648..1084) */
    if (p1) {
      const y1 = 648, h1 = 436, x1 = 64, w1 = 952;

      /* Bayangan cetak yang tegas & modern */
      x.save();
      x.fillStyle = hexAlpha(f1Accent, 0.22);
      roundRect(x, x1 + 8, y1 + 10, w1, h1, 36); x.fill();
      x.restore();

      x.save();
      roundRect(x, x1, y1, w1, h1, 36); x.clip();
      x.fillStyle = "#FFFFFF"; x.fillRect(x1, y1, w1, h1);

      /* Pita header penuh warna bendera fakultas #1 */
      const hBan = 128;
      const hg1 = x.createLinearGradient(x1, y1, x1 + w1, y1 + hBan);
      hg1.addColorStop(0, f1Bg0); hg1.addColorStop(1, f1Bg1);
      x.fillStyle = hg1; x.fillRect(x1, y1, w1, hBan);

      /* Watermark singkatan fakultas besar di belakang header */
      x.save();
      x.fillStyle = f1.light ? "rgba(11, 37, 89, 0.08)" : "rgba(255, 255, 255, 0.14)";
      x.font = "900 132px 'Plus Jakarta Sans', sans-serif";
      x.fillText(f1.short, x1 + 490, y1 + 114);
      x.restore();

      if (f1.color === "#FFFFFF") {
        x.fillStyle = "#DCE6F7"; x.fillRect(x1, y1 + hBan - 2, w1, 2);
      }
      x.restore();

      /* Bingkai luar bersih */
      x.strokeStyle = f1.color === "#FFFFFF" ? "#C5D5EE" : hexAlpha(f1Accent, 0.42);
      x.lineWidth = 2.5;
      roundRect(x, x1, y1, w1, h1, 36); x.stroke();

      /* Badge #1 Paling Cocok + Bendera Fakultas di header */
      x.fillStyle = "#061433"; roundRect(x, x1 + 32, y1 + 26, 224, 40, 20); x.fill();
      x.fillStyle = "#FFD452"; x.font = "800 18px 'Plus Jakarta Sans', sans-serif";
      x.fillText("★  #1 PALING COCOK", x1 + 50, y1 + 52);

      x.fillStyle = f1On; x.font = "800 22px 'Plus Jakarta Sans', sans-serif";
      const facSubtitle = f1.flag ? `${f1.short} · ${f1.name} (Bendera ${f1.flag})` : `${f1.short} · ${f1.name}`;
      x.fillText(facSubtitle, x1 + 34, y1 + 102, 660);

      /* Stempel Persentase Besar & Jelas di Kanan */
      const sx = x1 + w1 - 114, sy = y1 + 124, sr = 76;
      x.save();
      x.shadowColor = "rgba(6, 20, 51, 0.22)"; x.shadowBlur = 22; x.shadowOffsetY = 8;
      x.fillStyle = "#FFFFFF"; x.beginPath(); x.arc(sx, sy, sr, 0, Math.PI * 2); x.fill();
      x.restore();
      x.strokeStyle = "#FFB703"; x.lineWidth = 8;
      x.beginPath(); x.arc(sx, sy, sr - 6, 0, Math.PI * 2); x.stroke();
      x.fillStyle = "#061433"; x.font = "800 50px 'Plus Jakarta Sans', sans-serif";
      x.textAlign = "center"; x.fillText(p1.pct + "%", sx, sy + 11);
      x.fillStyle = f1Ink; x.font = "800 15px 'Plus Jakarta Sans', sans-serif";
      x.fillText("COCOK", sx, sy + 36);
      x.textAlign = "left";

      /* Nama Prodi #1 */
      x.fillStyle = "#071A4B"; x.font = "800 44px 'Plus Jakarta Sans', sans-serif";
      const lines1 = wrapCount(x, `${p1.lvl} ${p1.n}`, x1 + 34, y1 + 186, 686, 52, 2);
      const afterTitleY = y1 + 186 + (lines1 - 1) * 52;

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

      /* Kotak Prospek Karier #1 (2 baris penuh tanpa terpotong di tengah kata) */
      const carY = chipY + 50;
      const carH = lines1 > 1 ? 76 : 96;
      if (p1.career && carY + carH < y1 + h1 - 54) {
        x.fillStyle = hexAlpha(f1Accent, 0.08);
        roundRect(x, x1 + 34, carY, w1 - 68, carH, 16); x.fill();
        x.fillStyle = f1Accent; roundRect(x, x1 + 34, carY, 7, carH, 4); x.fill();
        x.fillStyle = f1Ink; x.font = "800 15px 'Plus Jakarta Sans', sans-serif";
        x.fillText("PROSPEK KARIER", x1 + 56, carY + 25);
        x.fillStyle = "#1E293B"; x.font = "600 19px Inter, sans-serif";
        wrapEllipsis(x, p1.career, x1 + 56, carY + 53, w1 - 110, 26, lines1 > 1 ? 1 : 2);
      }

      /* Alasan natural lengkap (maks 2 baris rapi) */
      x.fillStyle = "#475569"; x.font = "500 18.5px Inter, sans-serif";
      wrapEllipsis(x, p1.reason || "", x1 + 34, y1 + h1 - 44, w1 - 68, 25, 2);
    }

    /* 6. KARTU #2 & #3 BERSEBELAHAN — PENUH WARNA BENDERA FAKULTAS MASING-MASING (y = 1112..1452) */
    [r[1], r[2]].forEach((p, idx) => {
      if (!p) return;
      const bx = idx === 0 ? 64 : 556, by = 1112, bw = 460, bh = 340;
      const fac = p.fac || {};
      const bg1 = fac.bg ? fac.bg[0] : "#0B3C8C", bg2 = fac.bg ? fac.bg[1] : "#1E2984";
      const onBg = fac.onBg || "#FFFFFF", ink = fac.ink || "#0B3C8C";
      const accent = fac.color && fac.color !== "#FFFFFF" ? fac.color : "#0B3C8C";

      /* Bayangan cetak lembut */
      x.save();
      x.fillStyle = hexAlpha(accent, 0.18);
      roundRect(x, bx + 6, by + 8, bw, bh, 30); x.fill();
      x.restore();

      x.save();
      roundRect(x, bx, by, bw, bh, 30); x.clip();
      x.fillStyle = "#FFFFFF"; x.fillRect(bx, by, bw, bh);

      const hg = x.createLinearGradient(bx, by, bx + bw, by + 102);
      hg.addColorStop(0, bg1); hg.addColorStop(1, bg2);
      x.fillStyle = hg; x.fillRect(bx, by, bw, 102);
      x.save();
      const wmTxt = fac.short || "UM";
      const wmSize = wmTxt.length > 4 ? 44 : (wmTxt.length > 3 ? 54 : 68);
      x.fillStyle = fac.light ? "rgba(11, 37, 89, 0.08)" : "rgba(255, 255, 255, 0.14)";
      x.font = `900 ${wmSize}px 'Plus Jakarta Sans', sans-serif`;
      x.textAlign = "center";
      x.fillText(wmTxt, bx + 230, by + 68, 150);
      x.textAlign = "left";
      x.restore();
      if (fac.color === "#FFFFFF") {
        x.fillStyle = "#DCE6F7"; x.fillRect(bx, by + 100, bw, 2);
      }
      x.restore();

      x.strokeStyle = fac.color === "#FFFFFF" ? "#C5D5EE" : hexAlpha(accent, 0.34);
      x.lineWidth = 2;
      roundRect(x, bx, by, bw, bh, 30); x.stroke();

      /* Badge peringkat #2 / #3 + persentase */
      x.fillStyle = fac.light ? "rgba(16, 32, 63, 0.12)" : "rgba(255, 255, 255, 0.24)";
      roundRect(x, bx + 24, by + 28, 122, 38, 19); x.fill();
      x.fillStyle = onBg; x.font = "800 18px 'Plus Jakarta Sans', sans-serif";
      x.fillText(`Pilihan #${idx + 2}`, bx + 42, by + 53);

      x.fillStyle = onBg; x.font = "800 50px 'Plus Jakarta Sans', sans-serif";
      x.textAlign = "right"; x.fillText(p.pct + "%", bx + bw - 24, by + 68);
      x.font = "700 14px 'Plus Jakarta Sans', sans-serif"; x.globalAlpha = 0.88;
      x.fillText("COCOK", bx + bw - 24, by + 88);
      x.globalAlpha = 1; x.textAlign = "left";

      /* Nama Prodi #2 / #3 */
      x.fillStyle = "#071A4B"; x.font = "800 30px 'Plus Jakarta Sans', sans-serif";
      const ln = wrapCount(x, `${p.lvl} ${p.n}`, bx + 24, by + 146, bw - 48, 36, 2);
      const afterN = by + 146 + (ln - 1) * 36;

      /* Fakultas */
      const fTxt = fac.short ? `${fac.short} · ${fac.name}` : "";
      x.fillStyle = ink; x.font = "700 18px 'Plus Jakarta Sans', sans-serif";
      x.fillText(fTxt, bx + 24, afterN + 32, bw - 48);

      /* Chip Akreditasi & Kuota */
      let cx2 = bx + 24;
      const cy2 = by + 256;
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

      /* Progress bar warna fakultas */
      x.fillStyle = "#E8EFFB"; roundRect(x, bx + 24, by + 304, bw - 48, 12, 6); x.fill();
      const barG = x.createLinearGradient(bx + 24, 0, bx + bw - 24, 0);
      barG.addColorStop(0, accent); barG.addColorStop(1, "#FFB703");
      x.fillStyle = barG; roundRect(x, bx + 24, by + 304, Math.max(24, (bw - 48) * p.pct / 100), 12, 6); x.fill();
    });

    /* 7. BANNER AJAKAN HANGAT KE UM + QR CODE + FOTO GRAHA CAKRAWALA (y = 1482..1836) */
    const fy = 1482, fh = 352, fx = 64, fw = 952;
    x.save();
    x.shadowColor = "rgba(6, 20, 51, 0.24)"; x.shadowBlur = 28; x.shadowOffsetY = 12;
    roundRect(x, fx, fy, fw, fh, 36); x.fillStyle = "#082058"; x.fill();
    x.restore();

    x.save();
    roundRect(x, fx, fy, fw, fh, 36); x.clip();
    const dockBg = x.createLinearGradient(fx, fy, fx + fw, fy + fh);
    dockBg.addColorStop(0, "#081F56"); dockBg.addColorStop(0.55, "#0B3C8C"); dockBg.addColorStop(1, "#1D3B94");
    x.fillStyle = dockBg; x.fillRect(fx, fy, fw, fh);
    if (grachaImg) {
      x.save();
      x.globalAlpha = 0.22;
      drawCover(x, grachaImg, fx, fy, fw, fh, 0.35);
      x.restore();
      const gShade = x.createLinearGradient(fx, fy, fx + fw, fy);
      gShade.addColorStop(0, "rgba(7, 24, 68, 0.88)");
      gShade.addColorStop(0.55, "rgba(11, 52, 128, 0.72)");
      gShade.addColorStop(1, "rgba(8, 28, 80, 0.84)");
      x.fillStyle = gShade; x.fillRect(fx, fy, fw, fh);
    }
    /* Strip aksen emas di puncak banner ajakan */
    const topStrip = x.createLinearGradient(fx, fy, fx + fw, fy);
    topStrip.addColorStop(0, "#FFB703"); topStrip.addColorStop(0.5, "#FFE074"); topStrip.addColorStop(1, f1Accent);
    x.fillStyle = topStrip; x.fillRect(fx, fy, fw, 9);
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
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "prodi-cocok-um.png";
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    trackEvent("quiz_download");
  }
  function share() {
    exportCard((b) => {
      const file = new File([b], "prodi-cocok-um.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: "Prodi cocok buat aku di UM" }).catch(() => {});
      } else { download(b); $("#q-msg").textContent = "Gambar diunduh. Unggah ke Instagram Story ya!"; }
      trackEvent("quiz_share");
    });
  }
  start();
};
