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
      <p class="eyebrow">Pertanyaan ${step + 1} dari ${QUIZ.length}</p>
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
        akr: item ? item.akr : "", snbpEst: item ? item.snbpEst : null, utbkEst: item ? item.utbkEst : null,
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

  /* Poster Story 1080x1920 bergaya editorial modern & dinamis: aurora halus, logo resmi UM, Cakra & QR */
  function drawCard(withAssets = true) {
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1920;
    const x = c.getContext("2d");
    const res = window.__quizResult, r = res.ranked, topDims = res.top || [];
    const p1 = r[0], p1Glow = p1 && p1.fac && p1.fac.color !== "#FFFFFF" ? p1.fac.color : "#38BDF8";

    /* 1. Latar gradien dalam + aurora organik mengalir (halus & modern, tidak kaku) */
    const bg = x.createLinearGradient(0, 0, 1080, 1920);
    bg.addColorStop(0, "#040D28");
    bg.addColorStop(0.36, "#0B2C7A");
    bg.addColorStop(0.72, "#19267B");
    bg.addColorStop(1, "#050E2A");
    x.fillStyle = bg; x.fillRect(0, 0, 1080, 1920);

    const orb = (cx, cy, rad, col) => {
      const gr = x.createRadialGradient(cx, cy, 8, cx, cy, rad);
      gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.fill();
    };
    orb(860, 340, 520, "rgba(255, 183, 3, 0.28)");
    orb(180, 220, 440, "rgba(56, 189, 248, 0.22)");
    orb(150, 1080, 520, hexAlpha(p1Glow, 0.22));
    orb(940, 1600, 480, "rgba(255, 183, 3, 0.20)");

    /* Gelombang sutra aurora organik (fluid bezier waves) */
    const drawWave = (y0, amp, col1, col2) => {
      x.save();
      const wg = x.createLinearGradient(0, y0 - amp, 1080, y0 + amp * 2);
      wg.addColorStop(0, col1); wg.addColorStop(1, col2);
      x.fillStyle = wg;
      x.beginPath();
      x.moveTo(-40, y0);
      x.bezierCurveTo(280, y0 - amp, 620, y0 + amp * 1.15, 1120, y0 - amp * 0.45);
      x.lineTo(1120, y0 + 260);
      x.bezierCurveTo(720, y0 + 220 + amp * 0.8, 340, y0 + 180 - amp * 0.6, -40, y0 + 240);
      x.closePath();
      x.fill();
      x.restore();
    };
    drawWave(310, 150, "rgba(56, 189, 248, 0.11)", "rgba(255, 183, 3, 0.08)");
    drawWave(980, 170, "rgba(255, 255, 255, 0.05)", "rgba(56, 189, 248, 0.06)");
    drawWave(1520, 120, "rgba(255, 183, 3, 0.08)", "rgba(37, 99, 235, 0.06)");

    /* Titik halus bertekstur editorial di area atas */
    x.save();
    x.fillStyle = "rgba(255, 255, 255, 0.055)";
    for (let gx = 44; gx < 1060; gx += 38) {
      for (let gy = 44; gy < 620; gy += 38) {
        x.beginPath(); x.arc(gx, gy, 1.3, 0, Math.PI * 2); x.fill();
      }
    }
    x.restore();

    /* 2. Masthead Atas: Pill Kaca Bersih 2 Logo Resmi UM + Tag Minimal UM EXPO '26 */
    const em = withAssets && logos.emblem && logos.emblem.complete && logos.emblem.naturalWidth ? logos.emblem : null;
    const br = withAssets && logos.brand  && logos.brand.complete  && logos.brand.naturalWidth  ? logos.brand  : null;
    const ck = withAssets && logos.cakra  && logos.cakra.complete  && logos.cakra.naturalWidth  ? logos.cakra  : null;
    const qr = withAssets && logos.qr     && logos.qr.complete     && logos.qr.naturalWidth     ? logos.qr     : null;

    if (em || br) {
      const bw = br ? Math.round(54 * (br.naturalWidth / br.naturalHeight)) : 0;
      const pw = em && br ? 128 + bw : (em ? 98 : 40 + bw);
      x.save();
      x.shadowColor = "rgba(4, 14, 38, 0.34)"; x.shadowBlur = 24; x.shadowOffsetY = 8;
      x.fillStyle = "#FFFFFF"; roundRect(x, 68, 66, pw, 84, 24); x.fill();
      x.restore();
      if (em) x.drawImage(em, 84, 78, 60, 60);
      if (em && br) {
        x.fillStyle = "#D6E0F0"; x.fillRect(160, 86, 2, 44);
        x.drawImage(br, 176, 81, bw, 54);
      } else if (br) {
        x.drawImage(br, 84, 81, bw, 54);
      }
      const tx = 68 + pw + 22;
      x.fillStyle = "#FFFFFF"; x.font = "800 23px 'Plus Jakarta Sans', sans-serif";
      x.fillText("Universitas Negeri Malang", tx, 102);
      x.fillStyle = "#B8CEF5"; x.font = "600 18px Inter, sans-serif";
      x.fillText("The Learning University", tx, 130);
    }

    /* Pill kaca elegan di kanan atas */
    x.fillStyle = "rgba(255, 255, 255, 0.10)";
    x.strokeStyle = "rgba(255, 255, 255, 0.24)"; x.lineWidth = 1.6;
    roundRect(x, 836, 82, 176, 50, 25); x.fill(); x.stroke();
    x.fillStyle = "#FFB703"; x.beginPath(); x.arc(864, 107, 6.5, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#FFFFFF"; x.font = "800 20px 'Plus Jakarta Sans', sans-serif";
    x.fillText("UM EXPO", 884, 114);

    /* 3. Hero Editorial Modern + Cakra dalam Aura Bercahaya (tanpa balon alay) */
    x.fillStyle = "#FFD15C"; x.font = "800 19px 'Plus Jakarta Sans', sans-serif";
    x.fillText("PROFIL MINAT  ·  RIASEC MATCH", 68, 224);

    x.fillStyle = "#FFFFFF"; x.font = "800 74px 'Plus Jakarta Sans', sans-serif";
    x.fillText("Jalur Kuliahku", 68, 308);
    const tg = x.createLinearGradient(68, 330, 320, 410);
    tg.addColorStop(0, "#FFE499"); tg.addColorStop(0.55, "#FFB703"); tg.addColorStop(1, "#FF9E00");
    x.fillStyle = tg; x.font = "800 74px 'Plus Jakarta Sans', sans-serif";
    x.fillText("di UM.", 68, 388);

    x.fillStyle = "#CBE0FF"; x.font = "500 23px Inter, sans-serif";
    x.fillText("Top 3 prodi yang paling nyambung sama minatku", 68, 434);

    /* 2 Pill Karakter Minat bergaya frosted-glass rapi & modern */
    if (topDims.length) {
      const dotCols = ["#FFB703", "#38BDF8"];
      let cx = 68, cy = 472;
      topDims.slice(0, 2).forEach((d, k) => {
        const lbl = RIASEC[d[0]] || d[0];
        x.font = "700 21px 'Plus Jakarta Sans', sans-serif";
        const tw = Math.min(310, x.measureText(lbl).width + 54);
        if (cx + tw > 650) { cx = 68; cy += 56; }
        x.fillStyle = "rgba(255, 255, 255, 0.12)";
        x.strokeStyle = "rgba(255, 255, 255, 0.26)"; x.lineWidth = 1.6;
        roundRect(x, cx, cy, tw, 46, 23); x.fill(); x.stroke();
        x.fillStyle = dotCols[k % 2];
        x.beginPath(); x.arc(cx + 22, cy + 23, 6, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#FFFFFF";
        x.fillText(lbl, cx + 38, cy + 30, tw - 52);
        cx += tw + 14;
      });
    }

    /* Aura kaca + Maskot Cakra melayang ringan & keren di kanan */
    x.save();
    const scx = 846, scy = 374;
    const halo = x.createRadialGradient(scx, scy, 18, scx, scy, 198);
    halo.addColorStop(0, "rgba(255, 198, 66, 0.56)");
    halo.addColorStop(0.55, "rgba(56, 189, 248, 0.24)");
    halo.addColorStop(1, "rgba(56, 189, 248, 0)");
    x.fillStyle = halo; x.beginPath(); x.arc(scx, scy, 198, 0, Math.PI * 2); x.fill();

    /* Lingkaran kaca transparan tipis (subtle depth) */
    x.strokeStyle = "rgba(255, 255, 255, 0.16)"; x.lineWidth = 2;
    x.beginPath(); x.arc(scx, scy, 146, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = "rgba(255, 183, 3, 0.22)"; x.lineWidth = 1.5;
    x.beginPath(); x.arc(scx, scy, 174, 0, Math.PI * 2); x.stroke();

    if (ck) {
      const ch = 352, cw = Math.round(ch * (ck.naturalWidth / ck.naturalHeight));
      const dx = Math.round(scx - cw / 2), dy = Math.round(scy - ch / 2 + 4);
      x.shadowColor = "rgba(4, 14, 38, 0.45)"; x.shadowBlur = 32; x.shadowOffsetY = 18;
      x.drawImage(ck, dx, dy, cw, ch);
      x.shadowColor = "transparent";
    }
    x.restore();

    /* 4. PODIUM SPOTLIGHT: #1 Kartu Utama Elegan + #2 & #3 Bento Kembar */
    if (p1) {
      const y1 = 588, h1 = 428;
      const ink1 = p1.fac ? (p1.fac.ink || p1.fac.color) : "#0B3C8C";
      const strip1 = p1.fac && p1.fac.color !== "#FFFFFF" ? p1.fac.color : "#0B3C8C";

      /* Soft floating elevation shadow (halus, tidak kaku seperti kotak kartun) */
      x.save();
      x.shadowColor = "rgba(3, 10, 32, 0.46)"; x.shadowBlur = 46; x.shadowOffsetY = 20;
      x.fillStyle = "#FFFFFF"; roundRect(x, 68, y1, 944, h1, 40); x.fill();
      x.restore();

      /* Badan kartu #1 dengan aksen aura warna fakultas */
      x.save();
      roundRect(x, 68, y1, 944, h1, 40); x.clip();
      const cg1 = x.createLinearGradient(68, y1, 1012, y1 + h1);
      cg1.addColorStop(0, "#FFFFFF"); cg1.addColorStop(1, "#F2F6FF");
      x.fillStyle = cg1; x.fillRect(68, y1, 944, h1);
      const glow1 = x.createRadialGradient(930, y1 + 90, 20, 930, y1 + 90, 320);
      glow1.addColorStop(0, hexAlpha(strip1, 0.18)); glow1.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = glow1; x.fillRect(68, y1, 944, h1);
      const topBar = x.createLinearGradient(68, y1, 1012, y1);
      topBar.addColorStop(0, strip1); topBar.addColorStop(0.65, "#2563EB"); topBar.addColorStop(1, "#FFB703");
      x.fillStyle = topBar; x.fillRect(68, y1, 944, 12);
      x.restore();

      /* Garis tepi halus kartu */
      x.strokeStyle = "rgba(255, 255, 255, 0.9)"; x.lineWidth = 2;
      roundRect(x, 68, y1, 944, h1, 40); x.stroke();

      /* Pill peringkat modern & bersih */
      x.fillStyle = "#061433"; roundRect(x, 108, y1 + 38, 220, 42, 21); x.fill();
      x.fillStyle = "#FFB703"; x.beginPath(); x.arc(132, y1 + 59, 6, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#FFFFFF"; x.font = "800 19px 'Plus Jakarta Sans', sans-serif";
      x.fillText("01 · TOP MATCH", 150, y1 + 66);

      /* Gauge lingkaran persentase besar & sleek di kanan */
      const gx = 860, gy = y1 + 216, gr = 100;
      x.fillStyle = "#FFFFFF"; x.beginPath(); x.arc(gx, gy, gr - 10, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "#E4ECF9"; x.lineWidth = 18;
      x.beginPath(); x.arc(gx, gy, gr, 0, Math.PI * 2); x.stroke();
      const arcG = x.createLinearGradient(gx - gr, gy - gr, gx + gr, gy + gr);
      arcG.addColorStop(0, ink1); arcG.addColorStop(1, "#FFB703");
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

    /* Kartu #2 & #3 bersebelahan (Soft Elevated Bento Twins) */
    [r[1], r[2]].forEach((p, idx) => {
      if (!p) return;
      const bx = idx === 0 ? 68 : 556, by = 1048, bw = 456, bh = 392;
      const fac = p.fac || {};
      const bg1 = fac.bg ? fac.bg[0] : "#0B3C8C", bg2 = fac.bg ? fac.bg[1] : "#1E2984";
      const onBg = fac.onBg || "#FFFFFF", ink = fac.ink || "#0B3C8C";
      const strip = fac.color && fac.color !== "#FFFFFF" ? fac.color : "#0B3C8C";

      /* Soft ambient elevation shadow */
      x.save();
      x.shadowColor = "rgba(3, 10, 32, 0.42)"; x.shadowBlur = 36; x.shadowOffsetY = 16;
      x.fillStyle = "#FFFFFF"; roundRect(x, bx, by, bw, bh, 34); x.fill();
      x.restore();

      /* Clip kartu */
      x.save();
      roundRect(x, bx, by, bw, bh, 34); x.clip();
      x.fillStyle = "#FFFFFF"; x.fillRect(bx, by, bw, bh);

      /* Header blok warna bendera fakultas */
      const hg = x.createLinearGradient(bx, by, bx + bw, by + 118);
      hg.addColorStop(0, bg1); hg.addColorStop(1, bg2);
      x.fillStyle = hg; x.fillRect(bx, by, bw, 118);
      x.fillStyle = fac.light ? "rgba(16, 32, 63, 0.06)" : "rgba(255, 255, 255, 0.14)";
      x.beginPath(); x.arc(bx + bw - 34, by + 18, 92, 0, Math.PI * 2); x.fill();
      if (fac.color === "#FFFFFF") {
        x.fillStyle = "#E2E8F5"; x.fillRect(bx, by + 116, bw, 2);
      }
      x.restore();

      /* Pill peringkat di kiri header */
      x.fillStyle = fac.light ? "rgba(16, 32, 63, 0.12)" : "rgba(255, 255, 255, 0.22)";
      roundRect(x, bx + 26, by + 34, 112, 40, 20); x.fill();
      x.fillStyle = onBg; x.font = "800 20px 'Plus Jakarta Sans', sans-serif";
      x.fillText(`TOP 0${idx + 2}`, bx + 45, by + 61);

      /* Persentase besar di kanan header */
      x.fillStyle = onBg; x.font = "800 58px 'Plus Jakarta Sans', sans-serif";
      x.textAlign = "right"; x.fillText(p.pct + "%", bx + bw - 26, by + 79);
      x.font = "700 15px 'Plus Jakarta Sans', sans-serif"; x.globalAlpha = 0.84;
      x.fillText("MATCH", bx + bw - 26, by + 101);
      x.globalAlpha = 1; x.textAlign = "left";

      /* Isi kartu: Nama Prodi + Pill Fakultas dinamis + 2 Chip Stat + Bar */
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

      /* Mini bar proporsional */
      x.fillStyle = "#E8EFFB"; roundRect(x, bx + 28, by + 354, bw - 56, 12, 6); x.fill();
      const barG = x.createLinearGradient(bx + 28, 0, bx + bw - 28, 0);
      barG.addColorStop(0, ink); barG.addColorStop(1, "#FFB703");
      x.fillStyle = barG; roundRect(x, bx + 28, by + 354, Math.max(20, (bw - 56) * p.pct / 100), 12, 6); x.fill();
    });

    /* 5. Footer Dock Resmi UM + QR Code Scan-Ready (Clean Frosted Glass) */
    const fy = 1484, fh = 330;
    x.save();
    x.shadowColor = "rgba(3, 10, 32, 0.36)"; x.shadowBlur = 32; x.shadowOffsetY = 12;
    const dockBg = x.createLinearGradient(68, fy, 1012, fy + fh);
    dockBg.addColorStop(0, "rgba(8, 22, 58, 0.82)");
    dockBg.addColorStop(1, "rgba(15, 38, 96, 0.78)");
    x.fillStyle = dockBg;
    roundRect(x, 68, fy, 944, fh, 38); x.fill();
    x.restore();
    x.strokeStyle = "rgba(255, 255, 255, 0.22)"; x.lineWidth = 2;
    roundRect(x, 68, fy, 944, fh, 38); x.stroke();

    const soc = (typeof CAMPUS !== "undefined" && Array.isArray(CAMPUS.social)) ? CAMPUS.social : [];
    const igHandle = (soc.find((s) => /instagram um/i.test(s.label)) || {}).text || "@universitasnegerimalang";
    const igSel    = (soc.find((s) => /instagram seleksi/i.test(s.label)) || {}).text || "@simaba_um";
    const webUrl   = (typeof OFFICIAL !== "undefined" && OFFICIAL.site) ? OFFICIAL.site.replace(/^https?:\/\//, "") : "um.ac.id";
    const pmbUrl   = (typeof OFFICIAL !== "undefined" && OFFICIAL.pmb)  ? OFFICIAL.pmb.replace(/^https?:\/\//, "")  : "seleksi.um.ac.id";

    /* Kiri: Kartu QR Code Putih Tajam (bebas distorsi agar 100% mudah di-scan) */
    const qx = 98, qy = fy + 38, qw = 250, qh = 254;
    x.save();
    x.shadowColor = "rgba(4, 14, 38, 0.32)"; x.shadowBlur = 22; x.shadowOffsetY = 8;
    x.fillStyle = "#FFFFFF"; roundRect(x, qx, qy, qw, qh, 28); x.fill();
    x.restore();
    if (qr) {
      x.save();
      x.imageSmoothingEnabled = false;
      x.drawImage(qr, qx + 21, qy + 13, 208, 208);
      x.restore();
    }
    x.fillStyle = "#061433"; x.font = "800 15px 'Plus Jakarta Sans', sans-serif";
    x.textAlign = "center";
    x.fillText("SCAN UNTUK COBA QUIZ", qx + qw / 2, qy + 239);
    x.textAlign = "left";

    /* Kanan: Judul ringkas + 2 Kanal Resmi UM */
    const rx = 374, rw = 608;
    x.fillStyle = "#FFD15C"; x.font = "800 18px 'Plus Jakarta Sans', sans-serif";
    x.fillText("COBA VERSIMU  ·  KANAL RESMI UM", rx + 4, qy + 18);

    /* Kanan Atas: Instagram Resmi UM */
    const r1y = qy + 34, rh = 104;
    x.fillStyle = "rgba(255, 255, 255, 0.08)";
    x.strokeStyle = "rgba(255, 255, 255, 0.18)"; x.lineWidth = 1.6;
    roundRect(x, rx, r1y, rw, rh, 22); x.fill(); x.stroke();
    drawIgIcon(x, rx + 22, r1y + 22, 60);
    x.fillStyle = "#FFD15C"; x.font = "800 15px 'Plus Jakarta Sans', sans-serif";
    x.fillText("INSTAGRAM RESMI UM", rx + 100, r1y + 34);
    x.fillStyle = "#FFFFFF"; x.font = "800 24px 'Plus Jakarta Sans', sans-serif";
    x.fillText(igHandle, rx + 100, r1y + 65, rw - 122);
    x.fillStyle = "#C9DCF8"; x.font = "600 18px Inter, sans-serif";
    x.fillText("Seleksi & PMB: " + igSel, rx + 100, r1y + 91, rw - 122);

    /* Kanan Bawah: Website Resmi UM & Tautan Quiz */
    const r2y = r1y + rh + 14;
    x.fillStyle = "rgba(255, 255, 255, 0.08)";
    x.strokeStyle = "rgba(255, 255, 255, 0.18)"; x.lineWidth = 1.6;
    roundRect(x, rx, r2y, rw, rh, 22); x.fill(); x.stroke();
    drawWebIcon(x, rx + 22, r2y + 22, 60);
    x.fillStyle = "#FFD15C"; x.font = "800 15px 'Plus Jakarta Sans', sans-serif";
    x.fillText("WEBSITE RESMI UM", rx + 100, r2y + 34);
    x.fillStyle = "#FFFFFF"; x.font = "800 23px 'Plus Jakarta Sans', sans-serif";
    x.fillText(`${webUrl}  ·  ${pmbUrl}`, rx + 100, r2y + 65, rw - 122);
    x.fillStyle = "#FFE082"; x.font = "700 18px Inter, sans-serif";
    x.fillText("um-expo-campus.vercel.app", rx + 100, r2y + 91, rw - 122);

    /* Catatan kaki disclaimer */
    x.fillStyle = "#B8CBEB"; x.font = "500 20px Inter, sans-serif";
    x.textAlign = "center";
    x.fillText("Universitas Negeri Malang · The Learning University · Panduan awal minat (RIASEC)", 540, 1866);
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

  /* Ikon vektor Instagram & Globe Web resmi untuk kartu Story */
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
