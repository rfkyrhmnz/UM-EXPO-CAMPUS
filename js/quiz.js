/* quiz.js — quiz minat RIASEC, kemiripan kosinus, kartu hasil via <canvas> */
window.initQuiz = function () {
  const { $, esc } = UI;
  const box = $("#quiz-box"), DIMS = ["R", "I", "A", "S", "E", "C"];
  let step = 0, answers = [];

  /* Muat aset logo UM & Cakra dari Data URI (STORY_ASSETS) agar 100% bebas CORS walau dibuka via file:// */
  const logos = {};
  function loadStoryImgs() {
    const sa = window.STORY_ASSETS || {};
    const srcs = {
      emblem: sa.emblem || (typeof IMAGES !== "undefined" && IMAGES.logos && IMAGES.logos.emblem ? IMAGES.logos.emblem.src : ""),
      brand:  sa.brand  || (typeof IMAGES !== "undefined" && IMAGES.logos && IMAGES.logos.brand  ? IMAGES.logos.brand.src  : ""),
      cakra:  sa.cakra  || (typeof CAKRA  !== "undefined" && CAKRA.poses  && CAKRA.poses.wave    ? CAKRA.poses.wave        : ""),
      qr:     sa.qr     || "assets/img/qr-um-expo.png",
    };
    const jobs = [];
    for (const k in srcs) {
      if (!srcs[k]) continue;
      if (logos[k] && logos[k].dataset && logos[k].dataset.src === srcs[k] && logos[k].complete && logos[k].naturalWidth) continue;
      const im = new Image();
      im.decoding = "async";
      im.dataset.src = srcs[k];
      jobs.push(new Promise((res) => { im.onload = res; im.onerror = res; im.src = srcs[k]; }));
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
            ${r.id ? `<button type="button" class="prodi__calc" data-calc-prodi="${esc(r.id)}">Cek UKT &amp; IPI prodi ini →</button>` : ""}</div>
          <span class="res__pct">${r.pct}%</span></li>`).join("")}</ol>
      <div class="hero__cta">
        <button class="btn btn--primary" type="button" id="q-share">Bagikan</button>
        <button class="btn btn--secondary" type="button" id="q-dl">Unduh gambar</button>
        <button class="btn btn--ghost" type="button" id="q-redo">Ulangi Quiz</button></div>
      <p class="small" id="q-msg" role="status"></p>`;
    $("#q-title").focus({ preventScroll: true });
    $("#q-redo").onclick = start;
    $("#q-dl").onclick = () => exportCard((b) => download(b));
    $("#q-share").onclick = share;
  }

  /* Ekspor canvas ke Blob; tunggu font + aset Data URI siap (bebas CORS di file:// maupun HTTP) */
  function exportCard(cb) {
    const fontsReady = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
    Promise.all([loadStoryImgs(), fontsReady]).then(() => {
      try {
        drawCard(true).toBlob((b) => (b ? cb(b) : drawCard(false).toBlob(cb, "image/png")), "image/png");
      } catch (e) {
        drawCard(false).toBlob(cb, "image/png");
      }
    });
  }

  /* Poster Story 1080x1920 bergaya futuristik glass-holografik: orbital Cakra, podium Top 3, QR web ini & kanal kampus */
  function drawCard(withAssets = true) {
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1920;
    const x = c.getContext("2d");
    const res = window.__quizResult, r = res.ranked, topDims = res.top || [];
    const p1 = r[0], p1Glow = p1 && p1.fac && p1.fac.color !== "#FFFFFF" ? p1.fac.color : "#38BDF8";

    /* 1. Latar Futuristik Deep-Space UM + Cahaya Aurora Holografik */
    const bg = x.createLinearGradient(0, 0, 1080, 1920);
    bg.addColorStop(0, "#03091F");
    bg.addColorStop(0.32, "#0A266E");
    bg.addColorStop(0.68, "#162473");
    bg.addColorStop(1, "#040A20");
    x.fillStyle = bg; x.fillRect(0, 0, 1080, 1920);

    const orb = (cx, cy, rad, col) => {
      const gr = x.createRadialGradient(cx, cy, 8, cx, cy, rad);
      gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.fill();
    };
    orb(860, 330, 520, "rgba(255, 183, 3, 0.30)");
    orb(160, 200, 460, "rgba(56, 189, 248, 0.28)");
    orb(130, 960, 520, hexAlpha(p1Glow, 0.24));
    orb(960, 1580, 500, "rgba(56, 189, 248, 0.22)");
    orb(220, 1740, 440, "rgba(255, 183, 3, 0.20)");

    /* Grid arsitektural futuristik halus + kurva cahaya mengalir */
    x.save();
    x.strokeStyle = "rgba(125, 180, 255, 0.065)";
    x.lineWidth = 1;
    for (let gx = 68; gx <= 1012; gx += 68) {
      x.beginPath(); x.moveTo(gx, 28); x.lineTo(gx, 1892); x.stroke();
    }
    for (let gy = 68; gy <= 1860; gy += 68) {
      x.beginPath(); x.moveTo(28, gy); x.lineTo(1052, gy); x.stroke();
    }
    x.restore();

    const drawWave = (y0, amp, col1, col2) => {
      x.save();
      const wg = x.createLinearGradient(0, y0 - amp, 1080, y0 + amp * 2);
      wg.addColorStop(0, col1); wg.addColorStop(1, col2);
      x.fillStyle = wg;
      x.beginPath();
      x.moveTo(-40, y0);
      x.bezierCurveTo(280, y0 - amp, 620, y0 + amp * 1.15, 1120, y0 - amp * 0.45);
      x.lineTo(1120, y0 + 250);
      x.bezierCurveTo(720, y0 + 210 + amp * 0.8, 340, y0 + 170 - amp * 0.6, -40, y0 + 230);
      x.closePath();
      x.fill();
      x.restore();
    };
    drawWave(290, 145, "rgba(56, 189, 248, 0.13)", "rgba(255, 183, 3, 0.09)");
    drawWave(1020, 165, "rgba(255, 255, 255, 0.055)", "rgba(56, 189, 248, 0.07)");
    drawWave(1500, 125, "rgba(255, 183, 3, 0.09)", "rgba(56, 189, 248, 0.08)");

    /* Bingkai kaca futuristik luar + sudut HUD tipis */
    x.save();
    const frameG = x.createLinearGradient(28, 28, 1052, 1892);
    frameG.addColorStop(0, "rgba(56, 189, 248, 0.36)");
    frameG.addColorStop(0.5, "rgba(255, 255, 255, 0.14)");
    frameG.addColorStop(1, "rgba(255, 183, 3, 0.42)");
    x.strokeStyle = frameG; x.lineWidth = 2;
    roundRect(x, 28, 28, 1024, 1864, 44); x.stroke();
    x.restore();

    /* 2. Masthead Atas: Pill Logo UM + Tag Futuristik UM EXPO */
    const em = withAssets && logos.emblem && logos.emblem.complete && logos.emblem.naturalWidth ? logos.emblem : null;
    const br = withAssets && logos.brand  && logos.brand.complete  && logos.brand.naturalWidth  ? logos.brand  : null;
    const ck = withAssets && logos.cakra  && logos.cakra.complete  && logos.cakra.naturalWidth  ? logos.cakra  : null;
    const qr = withAssets && logos.qr     && logos.qr.complete     && logos.qr.naturalWidth     ? logos.qr     : null;

    if (em || br) {
      const bw = br ? Math.round(52 * (br.naturalWidth / br.naturalHeight)) : 0;
      const pw = em && br ? 124 + bw : (em ? 96 : 40 + bw);
      x.save();
      x.shadowColor = "rgba(3, 10, 32, 0.40)"; x.shadowBlur = 24; x.shadowOffsetY = 8;
      x.fillStyle = "#FFFFFF"; roundRect(x, 68, 66, pw, 80, 22); x.fill();
      x.restore();
      if (em) x.drawImage(em, 83, 77, 58, 58);
      if (em && br) {
        x.fillStyle = "#D6E0F0"; x.fillRect(156, 84, 2, 44);
        x.drawImage(br, 172, 80, bw, 52);
      } else if (br) {
        x.drawImage(br, 83, 80, bw, 52);
      }
      const tx = 68 + pw + 22;
      x.fillStyle = "#FFFFFF"; x.font = "800 23px 'Plus Jakarta Sans', sans-serif";
      x.fillText("Universitas Negeri Malang", tx, 101);
      x.fillStyle = "#B8CEF5"; x.font = "600 18px Inter, sans-serif";
      x.fillText("The Learning University", tx, 128);
    }

    /* Pill kaca futuristik UM EXPO di kanan atas */
    const pillG = x.createLinearGradient(834, 80, 1012, 132);
    pillG.addColorStop(0, "rgba(56, 189, 248, 0.16)");
    pillG.addColorStop(1, "rgba(255, 183, 3, 0.18)");
    x.fillStyle = pillG;
    x.strokeStyle = "rgba(255, 220, 120, 0.42)"; x.lineWidth = 1.6;
    roundRect(x, 834, 80, 178, 50, 25); x.fill(); x.stroke();
    x.fillStyle = "#FFB703"; x.beginPath(); x.arc(862, 105, 6.5, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#FFFFFF"; x.font = "800 20px 'Plus Jakarta Sans', sans-serif";
    x.fillText("UM EXPO", 882, 112);

    /* 3. Hero Editorial Futuristik + Portal Orbital Maskot Cakra yang Lucu */
    x.fillStyle = "rgba(255, 183, 3, 0.14)";
    x.strokeStyle = "rgba(255, 183, 3, 0.44)"; x.lineWidth = 1.5;
    roundRect(x, 68, 192, 344, 40, 20); x.fill(); x.stroke();
    x.fillStyle = "#FFD66B"; x.font = "800 18px 'Plus Jakarta Sans', sans-serif";
    x.fillText("✦  PROFIL MINAT · RIASEC MATCH", 90, 218);

    x.fillStyle = "#FFFFFF"; x.font = "800 74px 'Plus Jakarta Sans', sans-serif";
    x.fillText("Jalur Kuliahku", 68, 310);
    const tg = x.createLinearGradient(68, 330, 340, 412);
    tg.addColorStop(0, "#FFF0B3"); tg.addColorStop(0.5, "#FFB703"); tg.addColorStop(1, "#38BDF8");
    x.fillStyle = tg; x.font = "800 76px 'Plus Jakarta Sans', sans-serif";
    x.fillText("di UM.", 68, 392);

    x.fillStyle = "#CBE0FF"; x.font = "500 23px Inter, sans-serif";
    x.fillText("Top 3 prodi yang paling cocok sama minatku", 68, 438);

    /* 2 Pill Karakter Minat bergaya frosted-glass */
    if (topDims.length) {
      const dotCols = ["#FFB703", "#38BDF8"];
      let cx = 68, cy = 474;
      topDims.slice(0, 2).forEach((d, k) => {
        const lbl = RIASEC[d[0]] || d[0];
        x.font = "700 20px 'Plus Jakarta Sans', sans-serif";
        const tw = Math.min(310, x.measureText(lbl).width + 54);
        if (cx + tw > 650) { cx = 68; cy += 54; }
        x.fillStyle = "rgba(255, 255, 255, 0.11)";
        x.strokeStyle = "rgba(165, 210, 255, 0.30)"; x.lineWidth = 1.5;
        roundRect(x, cx, cy, tw, 44, 22); x.fill(); x.stroke();
        x.fillStyle = dotCols[k % 2];
        x.beginPath(); x.arc(cx + 22, cy + 22, 5.5, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#FFFFFF";
        x.fillText(lbl, cx + 38, cy + 29, tw - 50);
        cx += tw + 12;
      });
    }

    /* Portal Orbital 3D Futuristik + Maskot Cakra Melambai Lucu di Kanan */
    x.save();
    const scx = 842, scy = 368;
    const halo = x.createRadialGradient(scx, scy, 16, scx, scy, 204);
    halo.addColorStop(0, "rgba(255, 198, 66, 0.62)");
    halo.addColorStop(0.48, "rgba(56, 189, 248, 0.28)");
    halo.addColorStop(1, "rgba(56, 189, 248, 0)");
    x.fillStyle = halo; x.beginPath(); x.arc(scx, scy, 204, 0, Math.PI * 2); x.fill();

    /* Cincin orbital miring futuristik */
    x.save();
    x.translate(scx, scy);
    x.rotate(-0.28);
    x.strokeStyle = "rgba(56, 189, 248, 0.42)"; x.lineWidth = 2.4;
    x.beginPath(); x.ellipse(0, 12, 186, 62, 0, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = "rgba(255, 183, 3, 0.46)"; x.lineWidth = 2;
    x.setLineDash([12, 10]);
    x.beginPath(); x.ellipse(0, 12, 160, 152, 0, 0, Math.PI * 2); x.stroke();
    x.setLineDash([]);
    /* Titik komet emas di cincin orbit */
    x.fillStyle = "#FFD15C";
    x.shadowColor = "#FFB703"; x.shadowBlur = 16;
    x.beginPath(); x.arc(178, 22, 8.5, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#38BDF8";
    x.shadowColor = "#38BDF8"; x.shadowBlur = 14;
    x.beginPath(); x.arc(-176, -2, 6.5, 0, Math.PI * 2); x.fill();
    x.restore();

    /* Kilau bintang kecil di sekitar Cakra */
    const drawSpark = (sx, sy, sz, col) => {
      x.save(); x.fillStyle = col; x.translate(sx, sy);
      x.beginPath();
      x.moveTo(0, -sz); x.quadraticCurveTo(0, 0, sz, 0);
      x.quadraticCurveTo(0, 0, 0, sz); x.quadraticCurveTo(0, 0, -sz, 0);
      x.quadraticCurveTo(0, 0, 0, -sz); x.fill(); x.restore();
    };
    drawSpark(694, 246, 15, "#FFE082");
    drawSpark(988, 256, 12, "#7DD3FC");
    drawSpark(972, 492, 14, "#FFD15C");

    if (ck) {
      const ch = 354, cw = Math.round(ch * (ck.naturalWidth / ck.naturalHeight));
      const dx = Math.round(scx - cw / 2), dy = Math.round(scy - ch / 2 + 2);
      x.shadowColor = "rgba(3, 10, 32, 0.48)"; x.shadowBlur = 32; x.shadowOffsetY = 18;
      x.drawImage(ck, dx, dy, cw, ch);
      x.shadowColor = "transparent";
    }
    x.restore();

    /* 4. PODIUM SPOTLIGHT: #1 Kartu Utama Futuristik + #2 & #3 Bento Kembar */
    if (p1) {
      const y1 = 582, h1 = 428;
      const ink1 = p1.fac ? (p1.fac.ink || p1.fac.color) : "#0B3C8C";
      const strip1 = p1.fac && p1.fac.color !== "#FFFFFF" ? p1.fac.color : "#0B3C8C";

      x.save();
      x.shadowColor = "rgba(3, 10, 32, 0.48)"; x.shadowBlur = 46; x.shadowOffsetY = 20;
      x.fillStyle = "#FFFFFF"; roundRect(x, 68, y1, 944, h1, 40); x.fill();
      x.restore();

      x.save();
      roundRect(x, 68, y1, 944, h1, 40); x.clip();
      const cg1 = x.createLinearGradient(68, y1, 1012, y1 + h1);
      cg1.addColorStop(0, "#FFFFFF"); cg1.addColorStop(1, "#EEF4FF");
      x.fillStyle = cg1; x.fillRect(68, y1, 944, h1);
      const glow1 = x.createRadialGradient(930, y1 + 88, 20, 930, y1 + 88, 330);
      glow1.addColorStop(0, hexAlpha(strip1, 0.18)); glow1.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = glow1; x.fillRect(68, y1, 944, h1);
      const topBar = x.createLinearGradient(68, y1, 1012, y1);
      topBar.addColorStop(0, strip1); topBar.addColorStop(0.55, "#2563EB"); topBar.addColorStop(1, "#FFB703");
      x.fillStyle = topBar; x.fillRect(68, y1, 944, 12);
      x.restore();

      x.strokeStyle = "rgba(255, 255, 255, 0.92)"; x.lineWidth = 2;
      roundRect(x, 68, y1, 944, h1, 40); x.stroke();

      /* Pill #1 + Badge Akreditasi */
      x.fillStyle = "#061433"; roundRect(x, 108, y1 + 38, 224, 42, 21); x.fill();
      x.fillStyle = "#FFB703"; x.beginPath(); x.arc(132, y1 + 59, 6, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#FFFFFF"; x.font = "800 18px 'Plus Jakarta Sans', sans-serif";
      x.fillText("01 · TOP MATCH", 150, y1 + 65);

      if (p1.akr) {
        const akrTxt = "Akreditasi " + p1.akr;
        const isTop = /^(Unggul|A)$/i.test(p1.akr), isHigh = /Baik Sekali/i.test(p1.akr), isMid = /^(Baik|B|Terakreditasi)$/i.test(p1.akr);
        const aBg = isTop ? "#DCFCE7" : isHigh ? "#E0F2FE" : isMid ? "#FEF3C7" : "#EDE9FE";
        const aFg = isTop ? "#166534" : isHigh ? "#075985" : isMid ? "#92400E" : "#5B21B6";
        x.font = "800 17px 'Plus Jakarta Sans', sans-serif";
        const aw = Math.min(310, x.measureText(akrTxt).width + 32);
        x.fillStyle = aBg; roundRect(x, 344, y1 + 38, aw, 42, 21); x.fill();
        x.fillStyle = aFg; x.fillText(akrTxt, 360, y1 + 65, aw - 30);
      }

      /* Gauge Lingkaran Futuristik dengan Aura */
      const gx = 860, gy = y1 + 216, gr = 100;
      x.fillStyle = "#FFFFFF"; x.beginPath(); x.arc(gx, gy, gr - 10, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "#E4ECF9"; x.lineWidth = 18;
      x.beginPath(); x.arc(gx, gy, gr, 0, Math.PI * 2); x.stroke();
      const arcG = x.createLinearGradient(gx - gr, gy - gr, gx + gr, gy + gr);
      arcG.addColorStop(0, ink1); arcG.addColorStop(0.55, "#38BDF8"); arcG.addColorStop(1, "#FFB703");
      x.strokeStyle = arcG; x.lineWidth = 18; x.lineCap = "round";
      x.beginPath(); x.arc(gx, gy, gr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (p1.pct / 100)); x.stroke();
      x.lineCap = "butt";
      x.fillStyle = "#071A4B"; x.font = "800 62px 'Plus Jakarta Sans', sans-serif";
      x.textAlign = "center"; x.fillText(p1.pct + "%", gx, gy + 14);
      x.fillStyle = "#64748B"; x.font = "700 17px 'Plus Jakarta Sans', sans-serif";
      x.fillText("MATCH", gx, gy + 44);
      x.textAlign = "left";

      /* Nama prodi #1 */
      x.fillStyle = "#071A4B"; x.font = "800 45px 'Plus Jakarta Sans', sans-serif";
      const lines1 = wrapCount(x, `${p1.lvl} ${p1.n}`, 108, y1 + 138, 604, 53, 2);
      const afterTitleY = y1 + 138 + (lines1 - 1) * 53;

      /* Pill fakultas */
      const fLabel = p1.fac ? `${p1.fac.short} · ${p1.fac.name}` : "";
      x.font = "700 21px 'Plus Jakarta Sans', sans-serif";
      const fw = Math.min(600, x.measureText(fLabel).width + 52);
      x.fillStyle = hexAlpha(strip1, 0.12); roundRect(x, 108, afterTitleY + 20, fw, 40, 20); x.fill();
      x.fillStyle = strip1; x.beginPath(); x.arc(130, afterTitleY + 40, 7, 0, Math.PI * 2); x.fill();
      x.fillStyle = ink1; x.fillText(fLabel, 146, afterTitleY + 47, fw - 44);

      /* Chip DT 2026 & Keketatan 2025 */
      if (p1.cap) {
        const c1 = `DT 2026: ${p1.cap.dt} kursi`;
        const c2 = `Keketatan: ${p1.ketat.toLocaleString("id-ID", { minimumFractionDigits: 1 })}%`;
        x.font = "700 20px Inter, sans-serif";
        const w1 = x.measureText(c1).width + 30, w2 = x.measureText(c2).width + 30;
        x.fillStyle = "#EEF4FF"; roundRect(x, 108, afterTitleY + 76, w1, 38, 12); x.fill();
        x.fillStyle = "#0F1E3D"; x.fillText(c1, 123, afterTitleY + 102);
        x.fillStyle = "#FFF4D4"; roundRect(x, 108 + w1 + 12, afterTitleY + 76, w2, 38, 12); x.fill();
        x.fillStyle = "#7C4A03"; x.fillText(c2, 123 + w1 + 12, afterTitleY + 102);
      }

      /* Alasan singkat personal */
      x.fillStyle = "#3D4B68"; x.font = "500 20px Inter, sans-serif";
      wrapCount(x, p1.reason || "", 108, Math.min(y1 + 362, afterTitleY + 148), 604, 29, 2);
    }

    /* Kartu #2 & #3 bersebelahan (Futuristic Bento Twins) */
    [r[1], r[2]].forEach((p, idx) => {
      if (!p) return;
      const bx = idx === 0 ? 68 : 556, by = 1040, bw = 456, bh = 392;
      const fac = p.fac || {};
      const bg1 = fac.bg ? fac.bg[0] : "#0B3C8C", bg2 = fac.bg ? fac.bg[1] : "#1E2984";
      const onBg = fac.onBg || "#FFFFFF", ink = fac.ink || "#0B3C8C";
      const strip = fac.color && fac.color !== "#FFFFFF" ? fac.color : "#0B3C8C";

      x.save();
      x.shadowColor = "rgba(3, 10, 32, 0.44)"; x.shadowBlur = 36; x.shadowOffsetY = 16;
      x.fillStyle = "#FFFFFF"; roundRect(x, bx, by, bw, bh, 34); x.fill();
      x.restore();

      x.save();
      roundRect(x, bx, by, bw, bh, 34); x.clip();
      x.fillStyle = "#FFFFFF"; x.fillRect(bx, by, bw, bh);

      const hg = x.createLinearGradient(bx, by, bx + bw, by + 118);
      hg.addColorStop(0, bg1); hg.addColorStop(1, bg2);
      x.fillStyle = hg; x.fillRect(bx, by, bw, 118);
      x.fillStyle = fac.light ? "rgba(16, 32, 63, 0.06)" : "rgba(255, 255, 255, 0.14)";
      x.beginPath(); x.arc(bx + bw - 34, by + 18, 92, 0, Math.PI * 2); x.fill();
      if (fac.color === "#FFFFFF") {
        x.fillStyle = "#E2E8F5"; x.fillRect(bx, by + 116, bw, 2);
      }
      x.restore();

      x.fillStyle = fac.light ? "rgba(16, 32, 63, 0.12)" : "rgba(255, 255, 255, 0.22)";
      roundRect(x, bx + 26, by + 34, 112, 40, 20); x.fill();
      x.fillStyle = onBg; x.font = "800 20px 'Plus Jakarta Sans', sans-serif";
      x.fillText(`TOP 0${idx + 2}`, bx + 45, by + 61);

      x.fillStyle = onBg; x.font = "800 58px 'Plus Jakarta Sans', sans-serif";
      x.textAlign = "right"; x.fillText(p.pct + "%", bx + bw - 26, by + 79);
      x.font = "700 15px 'Plus Jakarta Sans', sans-serif"; x.globalAlpha = 0.84;
      x.fillText("MATCH", bx + bw - 26, by + 101);
      x.globalAlpha = 1; x.textAlign = "left";

      x.fillStyle = "#071A4B"; x.font = "800 32px 'Plus Jakarta Sans', sans-serif";
      const ln = wrapCount(x, `${p.lvl} ${p.n}`, bx + 28, by + 166, bw - 56, 39, 2);
      const afterN = by + 166 + (ln - 1) * 39;

      const fTxt = fac.short ? `${fac.short} · ${fac.name}` : "";
      x.font = "700 19px 'Plus Jakarta Sans', sans-serif";
      const fpw = Math.min(bw - 56, x.measureText(fTxt).width + 42);
      x.fillStyle = hexAlpha(strip, 0.12); roundRect(x, bx + 28, afterN + 16, fpw, 36, 18); x.fill();
      x.fillStyle = strip; x.beginPath(); x.arc(bx + 46, afterN + 34, 6, 0, Math.PI * 2); x.fill();
      x.fillStyle = ink; x.fillText(fTxt, bx + 60, afterN + 40, fpw - 38);

      if (p.cap) {
        const dtTxt = `DT 2026: ${p.cap.dt}`;
        const ktTxt = `Keketatan ${p.ketat.toLocaleString("id-ID", { minimumFractionDigits: 1 })}%`;
        x.font = "700 18px Inter, sans-serif";
        const dw = x.measureText(dtTxt).width + 24, kw = x.measureText(ktTxt).width + 24;
        x.fillStyle = "#EEF4FF"; roundRect(x, bx + 28, by + 304, dw, 34, 10); x.fill();
        x.fillStyle = "#0F1E3D"; x.fillText(dtTxt, bx + 40, by + 327);
        x.fillStyle = "#FFF4D4"; roundRect(x, bx + 28 + dw + 8, by + 304, Math.min(kw, bw - 64 - dw), 34, 10); x.fill();
        x.fillStyle = "#7C4A03"; x.fillText(ktTxt, bx + 40 + dw + 8, by + 327, Math.max(40, bw - 88 - dw));
      }

      x.fillStyle = "#E8EFFB"; roundRect(x, bx + 28, by + 354, bw - 56, 12, 6); x.fill();
      const barG = x.createLinearGradient(bx + 28, 0, bx + bw - 28, 0);
      barG.addColorStop(0, ink); barG.addColorStop(0.6, "#38BDF8"); barG.addColorStop(1, "#FFB703");
      x.fillStyle = barG; roundRect(x, bx + 28, by + 354, Math.max(20, (bw - 56) * p.pct / 100), 12, 6); x.fill();
    });

    /* 5. Footer Dock Futuristik + QR Code Web Ini (Jelas & Jujur — Tanpa Klaim Web Resmi UM) */
    const fy = 1468, fh = 342;
    x.save();
    x.shadowColor = "rgba(3, 10, 32, 0.42)"; x.shadowBlur = 34; x.shadowOffsetY = 14;
    const dockBg = x.createLinearGradient(68, fy, 1012, fy + fh);
    dockBg.addColorStop(0, "rgba(7, 20, 56, 0.88)");
    dockBg.addColorStop(1, "rgba(16, 36, 94, 0.84)");
    x.fillStyle = dockBg;
    roundRect(x, 68, fy, 944, fh, 38); x.fill();
    x.restore();
    const dockStroke = x.createLinearGradient(68, fy, 1012, fy + fh);
    dockStroke.addColorStop(0, "rgba(56, 189, 248, 0.44)");
    dockStroke.addColorStop(0.5, "rgba(255, 255, 255, 0.22)");
    dockStroke.addColorStop(1, "rgba(255, 183, 3, 0.46)");
    x.strokeStyle = dockStroke; x.lineWidth = 2;
    roundRect(x, 68, fy, 944, fh, 38); x.stroke();

    const soc = (typeof CAMPUS !== "undefined" && Array.isArray(CAMPUS.social)) ? CAMPUS.social : [];
    const igHandle = (soc.find((s) => /instagram um/i.test(s.label)) || {}).text || "@universitasnegerimalang";
    const igSel    = (soc.find((s) => /instagram seleksi/i.test(s.label)) || {}).text || "@simaba_um";
    const webUrl   = (typeof OFFICIAL !== "undefined" && OFFICIAL.site) ? OFFICIAL.site.replace(/^https?:\/\//, "") : "um.ac.id";
    const pmbUrl   = (typeof OFFICIAL !== "undefined" && OFFICIAL.pmb)  ? OFFICIAL.pmb.replace(/^https?:\/\//, "")  : "seleksi.um.ac.id";

    /* Kiri: Kartu QR Code Tajam (Bebas Distorsi untuk Akses Web Expo Ini) */
    const qx = 98, qy = fy + 36, qw = 256, qh = 270;
    x.save();
    x.shadowColor = "rgba(3, 10, 32, 0.36)"; x.shadowBlur = 22; x.shadowOffsetY = 8;
    x.fillStyle = "#FFFFFF"; roundRect(x, qx, qy, qw, qh, 28); x.fill();
    x.restore();
    if (qr) {
      x.save();
      x.imageSmoothingEnabled = false;
      x.drawImage(qr, qx + 24, qy + 16, 208, 208);
      x.restore();
    }
    x.fillStyle = "#061433"; x.font = "800 15px 'Plus Jakarta Sans', sans-serif";
    x.textAlign = "center";
    x.fillText("SCAN COBA QUIZ", qx + qw / 2, qy + 246);
    x.textAlign = "left";

    /* Kanan: 2 Tile Terpisah — Web Expo Ini vs Portal Informasi Kampus UM */
    const rx = 378, rw = 604;
    x.fillStyle = "#7DD3FC"; x.font = "800 18px 'Plus Jakarta Sans', sans-serif";
    x.fillText("✦  COBA QUIZ VERSIMU & JELAJAH UM", rx + 4, qy + 20);

    /* Tile 1: Tautan Web UM Expo Ini (Tanpa kata 'resmi') */
    const r1y = qy + 38, rh = 108;
    x.fillStyle = "rgba(56, 189, 248, 0.11)";
    x.strokeStyle = "rgba(56, 189, 248, 0.36)"; x.lineWidth = 1.6;
    roundRect(x, rx, r1y, rw, rh, 22); x.fill(); x.stroke();
    drawSparkIcon(x, rx + 22, r1y + 24, 60);
    x.fillStyle = "#FFE082"; x.font = "800 15px 'Plus Jakarta Sans', sans-serif";
    x.fillText("WEB QUIZ & INFO PRODI UM EXPO", rx + 100, r1y + 35);
    x.fillStyle = "#FFFFFF"; x.font = "800 24px 'Plus Jakarta Sans', sans-serif";
    x.fillText("um-expo-campus.vercel.app", rx + 100, r1y + 66, rw - 120);
    x.fillStyle = "#CBE0FF"; x.font = "600 17px Inter, sans-serif";
    x.fillText("Quiz Minat · 80 Prodi · Daya Tampung · UKT", rx + 100, r1y + 93, rw - 120);

    /* Tile 2: Portal & Instagram Kampus UM (Terpisah jelas dari web expo ini) */
    const r2y = r1y + rh + 16;
    x.fillStyle = "rgba(255, 255, 255, 0.07)";
    x.strokeStyle = "rgba(255, 255, 255, 0.18)"; x.lineWidth = 1.6;
    roundRect(x, rx, r2y, rw, rh, 22); x.fill(); x.stroke();
    drawIgIcon(x, rx + 22, r2y + 24, 60);
    x.fillStyle = "#FFD15C"; x.font = "800 15px 'Plus Jakarta Sans', sans-serif";
    x.fillText("PORTAL & MEDIA KAMPUS UM", rx + 100, r2y + 35);
    x.fillStyle = "#FFFFFF"; x.font = "800 22px 'Plus Jakarta Sans', sans-serif";
    x.fillText(`${igHandle}  ·  ${igSel}`, rx + 100, r2y + 66, rw - 120);
    x.fillStyle = "#C9DCF8"; x.font = "600 18px Inter, sans-serif";
    x.fillText(`Situs kampus: ${webUrl}  ·  ${pmbUrl}`, rx + 100, r2y + 93, rw - 120);

    /* Catatan kaki disclaimer transparan */
    x.fillStyle = "#B8CBEB"; x.font = "500 19px Inter, sans-serif";
    x.textAlign = "center";
    x.fillText("Panduan awal minat (RIASEC) · Bukan tes psikologi resmi · UM Expo", 540, 1864);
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
