/* ============================================================================
   almet.js — AI Studio Foto Jas Almamater UM di Depan Graha Rektorat
   100% otomatis via /api/almet-ai (Vercel AI Gateway):
   - User cukup unggah 1 foto / ambil dari kamera
   - Pilih 1 dari 5 pose (Santai, Nunjuk Logo UM, Pegang Buku, Jempol, Formal)
   - Pilih gaya dalaman (Kemeja Putih / Inner Hitam)
   - Klik 1 tombol → AI memakaikan jas almamater UM berlogo bulat UM & menempatkan
     otomatis di depan Graha Rektorat UM, siap unduh Foto 3:4 atau Story 9:16 + Bagikan!
   ============================================================================ */
(function () {
  "use strict";

  const BG_SRC = "assets/img/almet-grarek-bg.jpg";
  const TORSO_PREVIEW = "assets/img/almet-torso-white.webp";
  const API_URL = "/api/almet-ai";

  const POSES = [
    { id: "santai",   label: "Berdiri Santai",  sub: "Rileks & natural" },
    { id: "tunjuk",   label: "Nunjuk Logo UM",  sub: "Bangga emblem UM" },
    { id: "buku",     label: "Pegang Buku",     sub: "Vibes anak kuliah" },
    { id: "semangat", label: "Pose Jempol",     sub: "Ceria maba 2027" },
    { id: "formal",   label: "Pose Formal",     sub: "Rapi & elegan" },
  ];

  const imgCache = new Map();
  function loadImg(src) {
    if (!src) return Promise.resolve(null);
    if (imgCache.has(src)) return imgCache.get(src);
    const p = new Promise((resolve) => {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
    });
    imgCache.set(src, p);
    return p;
  }

  function loadStoryLogo(key, fallbackSrc) {
    const src = (typeof STORY_ASSETS !== "undefined" && STORY_ASSETS[key]) || fallbackSrc;
    return loadImg(src);
  }

  function rrect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  /* Kompres foto unggahan di browser agar upload cepat & sesuai batas ukuran model AI */
  function compressToJpegDataUrl(imgEl, maxDim = 1024) {
    const sw = imgEl.naturalWidth || imgEl.width || 640;
    const sh = imgEl.naturalHeight || imgEl.height || 640;
    const sc = Math.min(1, maxDim / Math.max(sw, sh));
    const w = Math.max(1, Math.round(sw * sc));
    const h = Math.max(1, Math.round(sh * sc));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.drawImage(imgEl, 0, 0, w, h);
    return c.toDataURL("image/jpeg", 0.86);
  }

  function drawCover(ctx, img, x, y, w, h) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const sc = Math.max(w / iw, h / ih);
    const dw = iw * sc, dh = ih * sc;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  /* ==========================================================================
     Kunci wajah asli: AI hanya membuat jas, pose & latar. Wajah dari foto unggahan
     ditempel kembali (selaras mata, skala, rotasi, tepi lembut) agar 100% sama.
     ========================================================================== */
  const MP_ESM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";
  const MP_WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
  const FACE_MODEL = "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";
  let faceDetPromise = null;

  function getFaceDetector() {
    if (faceDetPromise) return faceDetPromise;
    faceDetPromise = (async () => {
      const vision = await import(/* @vite-ignore */ MP_ESM);
      const fileset = await vision.FilesetResolver.forVisionTasks(MP_WASM);
      const make = (delegate) => vision.FaceDetector.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: FACE_MODEL, delegate },
        runningMode: "IMAGE",
        minDetectionConfidence: 0.3,
      });
      try { return await make("GPU"); } catch (e) { return await make("CPU"); }
    })().catch((e) => { faceDetPromise = null; throw e; });
    return faceDetPromise;
  }

  function urlToImage(url) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error("img"));
      im.src = url;
    });
  }

  function detectEyes(fd, img) {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    c.getContext("2d").drawImage(img, 0, 0);
    const out = fd.detect(c);
    const list = (out && out.detections) || [];
    let best = null, bestArea = 0;
    for (const d of list) {
      const bb = d.boundingBox;
      if (!bb || !d.keypoints || d.keypoints.length < 2) continue;
      const area = bb.width * bb.height;
      if (area > bestArea) { bestArea = area; best = d; }
    }
    if (!best) return null;
    const pts = best.keypoints.slice(0, 2).map((k) => ({ x: k.x * c.width, y: k.y * c.height }));
    pts.sort((a, b) => a.x - b.x);
    return { a: pts[0], b: pts[1], w: c.width, h: c.height };
  }

  async function restoreOriginalFace(userUrl, aiUrl) {
    try {
      const [userImg, aiImg] = await Promise.all([urlToImage(userUrl), urlToImage(aiUrl)]);
      const fd = await getFaceDetector();
      const eu = detectEyes(fd, userImg);
      const ea = detectEyes(fd, aiImg);
      if (!eu || !ea) return aiUrl;

      const W = ea.w, H = ea.h;
      const du = Math.hypot(eu.b.x - eu.a.x, eu.b.y - eu.a.y);
      const da = Math.hypot(ea.b.x - ea.a.x, ea.b.y - ea.a.y);
      if (du < 4 || da < 4) return aiUrl;
      const s = da / du;
      const rot = Math.atan2(ea.b.y - ea.a.y, ea.b.x - ea.a.x) - Math.atan2(eu.b.y - eu.a.y, eu.b.x - eu.a.x);
      const cu = { x: (eu.a.x + eu.b.x) / 2, y: (eu.a.y + eu.b.y) / 2 };
      const ca = { x: (ea.a.x + ea.b.x) / 2, y: (ea.a.y + ea.b.y) / 2 };

      /* 1. Wajah asli yang sudah diselaraskan ke posisi wajah di hasil AI */
      const layer = document.createElement("canvas");
      layer.width = W; layer.height = H;
      const lctx = layer.getContext("2d");
      lctx.save();
      lctx.translate(ca.x, ca.y);
      lctx.rotate(rot);
      lctx.scale(s, s);
      lctx.drawImage(userImg, -cu.x, -cu.y);
      lctx.restore();

      /* 2. Elips wajah (dahi sampai dagu) pada koordinat hasil AI */
      const ang = Math.atan2(ea.b.y - ea.a.y, ea.b.x - ea.a.x);
      const fcx = ca.x - Math.sin(ang) * da * 0.3;
      const fcy = ca.y + Math.cos(ang) * da * 0.3;
      const rx = da * 1.12, ry = da * 1.5;

      /* 3. Samakan rona kulit sedikit dengan cahaya hasil AI (tanpa mengubah bentuk) */
      const aiCanvas = document.createElement("canvas");
      aiCanvas.width = W; aiCanvas.height = H;
      const actx = aiCanvas.getContext("2d");
      actx.drawImage(aiImg, 0, 0);
      const x0 = Math.max(0, Math.floor(fcx - rx)), y0 = Math.max(0, Math.floor(fcy - ry));
      const x1 = Math.min(W, Math.ceil(fcx + rx)), y1 = Math.min(H, Math.ceil(fcy + ry));
      const bw = x1 - x0, bh = y1 - y0;
      if (bw < 8 || bh < 8) return aiUrl;
      const lData = lctx.getImageData(x0, y0, bw, bh);
      const aData = actx.getImageData(x0, y0, bw, bh);
      const sumL = [0, 0, 0], sumA = [0, 0, 0];
      let n = 0;
      for (let y = 0; y < bh; y += 3) {
        for (let x = 0; x < bw; x += 3) {
          const dx = (x0 + x - fcx) / rx, dy = (y0 + y - fcy) / ry;
          if (dx * dx + dy * dy > 0.6) continue;
          const i = (y * bw + x) * 4;
          if (lData.data[i + 3] < 250) continue;
          for (let k = 0; k < 3; k++) { sumL[k] += lData.data[i + k]; sumA[k] += aData.data[i + k]; }
          n++;
        }
      }
      if (n > 50) {
        const gain = sumL.map((v, k) => {
          const g = (sumA[k] / n) / Math.max(1, v / n);
          return 1 + (Math.min(1.12, Math.max(0.88, g)) - 1) * 0.5;
        });
        for (let i = 0; i < lData.data.length; i += 4) {
          for (let k = 0; k < 3; k++) lData.data[i + k] = Math.min(255, lData.data[i + k] * gain[k]);
        }
        lctx.putImageData(lData, x0, y0);
      }

      /* 4. Topeng elips bertepi lembut, lalu tempel ke hasil AI */
      lctx.save();
      lctx.globalCompositeOperation = "destination-in";
      lctx.translate(fcx, fcy);
      lctx.rotate(ang);
      lctx.scale(1, ry / rx);
      const grad = lctx.createRadialGradient(0, 0, rx * 0.62, 0, 0, rx);
      grad.addColorStop(0, "rgba(0,0,0,1)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      lctx.fillStyle = grad;
      lctx.fillRect(-rx, -rx, rx * 2, rx * 2);
      lctx.restore();

      actx.drawImage(layer, 0, 0);
      return aiCanvas.toDataURL("image/jpeg", 0.93);
    } catch (e) {
      return aiUrl;
    }
  }

  async function renderExportBlob(resultDataUrl, format) {
    const resImg = await new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = resultDataUrl;
    });
    if (!resImg) throw new Error("Gambar hasil tidak dapat dimuat.");

    const c = document.createElement("canvas");
    if (format === "photo") {
      c.width = 1080;
      c.height = 1440;
      const ctx = c.getContext("2d");
      drawCover(ctx, resImg, 0, 0, 1080, 1440);
    } else {
      /* Story 9:16 (1080x1920) — Desain Editorial Deep Midnight + Emas + QR (tanpa handle kreator) */
      c.width = 1080;
      c.height = 1920;
      const ctx = c.getContext("2d");

      const bg = ctx.createLinearGradient(0, 0, 1080, 1920);
      bg.addColorStop(0, "#050E22");
      bg.addColorStop(0.5, "#081A3D");
      bg.addColorStop(1, "#050E22");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1080, 1920);

      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.filter = "blur(12px)";
      drawCover(ctx, resImg, -40, -40, 1160, 1600);
      ctx.restore();

      const [em, br, qr] = await Promise.all([
        loadStoryLogo("logoEmblem", "assets/img/logo-um.png"),
        loadStoryLogo("logoBrand", "assets/img/logo-um-tlu.png"),
        loadStoryLogo("qrExpo", "assets/img/qr-um-expo.png"),
      ]);

      if (em || br) {
        const bw = br && br.naturalWidth ? Math.round(44 * (br.naturalWidth / br.naturalHeight)) : 52;
        const pw = (em ? 50 : 0) + (br ? bw : 0) + (em && br ? 36 : 0) + 46;
        const px = (1080 - pw) / 2;
        ctx.fillStyle = "#FAF9F6";
        rrect(ctx, px, 72, pw, 72, 36);
        ctx.fill();
        let cx = px + 23;
        if (em) { ctx.drawImage(em, cx, 83, 50, 50); cx += 50; }
        if (em && br) {
          ctx.fillStyle = "rgba(11, 25, 54, 0.20)";
          ctx.fillRect(cx + 16, 89, 2, 38);
          cx += 34;
        }
        if (br) ctx.drawImage(br, cx, 86, bw, 44);
      }

      const vName = (window.UMVisitor && window.UMVisitor.first()) || "";
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFC83D";
      ctx.font = "800 22px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("TARGET KULIAH 2027 · GRAHA REKTORAT UM", 540, 196);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 54px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(vName ? `${vName}, Siap Pakai Almet UM!` : "Siap Pakai Almet UM!", 540, 260);

      /* Bingkai Foto AI Utama 3:4 (912x1216) */
      const fw = 912, fh = 1216, fx = 84, fy = 304;
      ctx.save();
      ctx.shadowColor = "rgba(2, 8, 24, 0.56)";
      ctx.shadowBlur = 42;
      ctx.shadowOffsetY = 16;
      ctx.fillStyle = "#0A1B3D";
      rrect(ctx, fx, fy, fw, fh, 30);
      ctx.fill();
      ctx.restore();

      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 30);
      ctx.clip();
      drawCover(ctx, resImg, fx, fy, fw, fh);
      const tagTxt = "UNIVERSITAS NEGERI MALANG · 2027";
      ctx.font = "800 18px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
      const tw = ctx.measureText(tagTxt).width + 36;
      ctx.fillStyle = "rgba(7, 20, 46, 0.80)";
      rrect(ctx, fx + 24, fy + fh - 66, tw, 42, 21);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 200, 61, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#FFD15C";
      ctx.textAlign = "left";
      ctx.fillText(tagTxt, fx + 42, fy + fh - 39);
      ctx.restore();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
      ctx.lineWidth = 2;
      rrect(ctx, fx, fy, fw, fh, 30);
      ctx.stroke();

      /* Kartu QR Ajakan Bawah */
      const qx = 84, qy = 1554, qw = 912, qh = 266;
      ctx.fillStyle = "#FAF9F6";
      rrect(ctx, qx, qy, qw, qh, 28);
      ctx.fill();

      if (qr) {
        ctx.fillStyle = "#FFFFFF";
        rrect(ctx, qx + 28, qy + 28, 198, 198, 18);
        ctx.fill();
        ctx.drawImage(qr, qx + 36, qy + 36, 182, 182);
        ctx.fillStyle = "#07142E";
        ctx.font = "800 15px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("SCAN COBA ALMET", qx + 127, qy + 248);
      }

      ctx.textAlign = "left";
      ctx.fillStyle = "#0B3C8C";
      ctx.font = "800 20px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("YUK KULIAH DI UNIVERSITAS NEGERI MALANG", qx + 258, qy + 62);

      ctx.fillStyle = "#07142E";
      ctx.font = "800 38px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("Mau coba jas almet UM juga?", qx + 258, qy + 112);

      ctx.fillStyle = "#3E4A61";
      ctx.font = "500 23px 'DM Sans', system-ui, sans-serif";
      ctx.fillText("Intip 80 prodi UM, quiz jurusan, cek UKT & coba", qx + 258, qy + 154);
      ctx.fillText("foto pakai almet di depan Graha Rektorat:", qx + 258, qy + 186);

      ctx.fillStyle = "#07142E";
      rrect(ctx, qx + 258, qy + 204, 396, 44, 22);
      ctx.fill();
      ctx.fillStyle = "#FFC83D";
      ctx.font = "800 21px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("um-expo-campus.vercel.app", qx + 456, qy + 233);

      ctx.fillStyle = "rgba(226, 236, 255, 0.56)";
      ctx.font = "600 20px 'DM Sans', system-ui, sans-serif";
      ctx.fillText("Calon Mahasiswa Baru UM 2027 · um-expo-campus.vercel.app", 540, 1874);
    }

    return new Promise((resolve) => c.toBlob((b) => resolve(b || null), "image/png"));
  }

  function initAlmetStudio() {
    const teaser = document.getElementById("almet-teaser");
    const dlg = document.getElementById("almet-dialog");
    if (!teaser || !dlg) return;
    const { $, esc } = UI;

    const state = {
      userPhoto: "",       /* JPEG dataURL terkompresi dari user */
      resultImage: "",     /* DataURL hasil generate AI penuh */
      pose: "santai",
      style: "white",
      format: "photo",
      busy: false,
      camStream: null,
    };

    /* 1. Render Teaser Card di Bawah KTM Virtual */
    teaser.innerHTML = `
      <div class="almet-teaser__inner">
        <div class="almet-teaser__copy">
          <h3>Foto AI Pakai Jas Almet UM di Graha Rektorat!</h3>
          <p>Cukup unggah 1 fotomu lalu pilih gaya pose. AI langsung memakaikan jas almamater UM berlogo bulat resmi dan menempatkanmu di depan Graha Rektorat!</p>
          <div class="almet-teaser__actions">
            <button type="button" class="btn btn--primary" data-open-almet>Coba Almet AI →</button>
          </div>
        </div>
        <div class="almet-teaser__mini" aria-hidden="true" data-open-almet>
          <div class="almet-mini-frame">
            <img class="almet-mini-frame__bg" src="${BG_SRC}" alt="" loading="lazy">
            <img class="almet-mini-frame__jas" src="${TORSO_PREVIEW}" alt="" loading="lazy">
            <span class="almet-mini-frame__pill">GRAHA REKTORAT</span>
          </div>
        </div>
      </div>
    `;

    /* 2. Build Modal AI Studio (100% Otomatis, Tanpa Geser Kepala Manual) */
    dlg.innerHTML = `
      <div class="almet-dlg__head">
        <div>
          <h3 id="almet-dialog-title">Foto AI Jas Almamater UM · Graha Rektorat</h3>
          <p class="almet-dlg__sub">Unggah foto, pilih pose, lalu AI otomatis buatkan fotomu di depan Graha Rektorat UM</p>
        </div>
        <button type="button" class="dlg__close" data-almet-close aria-label="Tutup studio almet AI">✕</button>
      </div>
      <div class="almet-dlg__body">
        <div class="almet-grid">
          <div class="almet-stage">
            <div class="almet-cam" id="almet-cam-box" hidden>
              <video id="almet-cam-video" playsinline autoplay muted></video>
              <div class="almet-cam__guide" aria-hidden="true"></div>
              <div class="almet-cam__bar">
                <button type="button" class="btn btn--accent" id="almet-cam-snap">Jepret Foto</button>
                <button type="button" class="btn btn--glass" id="almet-cam-cancel">Batal</button>
              </div>
            </div>

            <div class="almet-frame" id="almet-frame">
              <div class="almet-empty" id="almet-empty">
                <img class="almet-empty__bg" src="${BG_SRC}" alt="Graha Rektorat Universitas Negeri Malang">
                <img class="almet-empty__jas" src="${TORSO_PREVIEW}" alt="" aria-hidden="true">
                <div class="almet-empty__veil">
                  <button type="button" class="almet-quick-up" id="almet-quick-up">Unggah Foto Wajahmu</button>
                  <span>Foto langsung diproses AI · tidak disimpan di server</span>
                </div>
              </div>

              <img id="almet-preview-img" class="almet-result-img" alt="Pratinjau foto jas almamater UM di depan Graha Rektorat" hidden>

              <div class="almet-busy" id="almet-busy" hidden>
                <span class="almet-spin" aria-hidden="true"></span>
                <strong id="almet-busy-title">AI sedang menyiapkan fotomu…</strong>
                <small id="almet-busy-sub">Memakaikan jas almet UM &amp; menyamakan cahaya Graha Rektorat (±10 detik)</small>
              </div>
            </div>

            <p class="almet-tip" id="almet-tip" role="status" aria-live="polite">Gunakan foto dengan wajah menghadap kamera dan pencahayaan cukup agar hasilnya makin mirip.</p>
          </div>

          <div class="almet-controls">
            <div class="almet-field">
              <span class="almet-lbl">1. Foto Wajahmu</span>
              <div class="almet-src-row">
                <label class="btn btn--accent almet-up-btn" for="almet-file">Unggah Foto</label>
                <input id="almet-file" type="file" accept="image/*" hidden>
                <button type="button" class="btn btn--secondary" id="almet-cam-btn">Pakai Kamera</button>
              </div>
              <div class="almet-picked" id="almet-picked" hidden>
                <img id="almet-picked-thumb" alt="Foto yang dipilih">
                <div>
                  <strong>Foto wajah siap diproses</strong>
                  <small>Pilih pose di bawah lalu klik Buat Foto Almet AI</small>
                </div>
              </div>
            </div>

            <div class="almet-field">
              <span class="almet-lbl">2. Pilih Pose di Depan Graha Rektorat</span>
              <div class="almet-poses" role="radiogroup" aria-label="Pilih gaya pose">
                ${POSES.map((p, i) => `
                  <button type="button" class="almet-pose${i === 0 ? " is-active" : ""}" data-almet-pose="${p.id}" role="radio" aria-checked="${i === 0}">
                    <strong>${esc(p.label)}</strong>
                    <small>${esc(p.sub)}</small>
                  </button>`).join("")}
              </div>
            </div>

            <div class="almet-field">
              <span class="almet-lbl">3. Gaya Dalaman Jas Almet</span>
              <div class="almet-seg" role="group" aria-label="Pilih gaya dalaman jas">
                <button type="button" class="almet-seg__btn is-active" data-almet-style="white">Kemeja Putih</button>
                <button type="button" class="almet-seg__btn" data-almet-style="black">Inner Hitam</button>
              </div>
            </div>

            <button type="button" class="btn btn--primary almet-gen-btn" id="almet-gen" disabled>
              Buat Foto Almet AI ✨
            </button>

            <div class="almet-export" id="almet-export" hidden>
              <div class="almet-field">
                <span class="almet-lbl">Format Unduh / Bagikan</span>
                <div class="almet-seg" role="group" aria-label="Pilih format hasil">
                  <button type="button" class="almet-seg__btn is-active" data-almet-fmt="photo">Foto 3:4</button>
                  <button type="button" class="almet-seg__btn" data-almet-fmt="story">Story 9:16</button>
                </div>
              </div>
              <div class="almet-actions">
                <button type="button" class="btn btn--primary" id="almet-dl">Unduh PNG</button>
                <button type="button" class="btn btn--accent" id="almet-share">Bagikan</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const frameEl = $("#almet-frame", dlg);
    const emptyEl = $("#almet-empty", dlg);
    const previewImg = $("#almet-preview-img", dlg);
    const busyEl = $("#almet-busy", dlg);
    const quickUp = $("#almet-quick-up", dlg);
    const tipEl = $("#almet-tip", dlg);
    const fileIn = $("#almet-file", dlg);
    const pickedEl = $("#almet-picked", dlg);
    const pickedThumb = $("#almet-picked-thumb", dlg);
    const camBox = $("#almet-cam-box", dlg);
    const camVideo = $("#almet-cam-video", dlg);
    const camBtn = $("#almet-cam-btn", dlg);
    const camSnap = $("#almet-cam-snap", dlg);
    const camCancel = $("#almet-cam-cancel", dlg);
    const genBtn = $("#almet-gen", dlg);
    const exportBox = $("#almet-export", dlg);
    const dlBtn = $("#almet-dl", dlg);
    const shBtn = $("#almet-share", dlg);

    function syncUI() {
      const hasUser = !!state.userPhoto;
      const hasResult = !!state.resultImage;
      pickedEl.hidden = !hasUser;
      if (hasUser) pickedThumb.src = state.userPhoto;

      if (hasResult) {
        emptyEl.hidden = true;
        previewImg.hidden = false;
        previewImg.src = state.resultImage;
      } else if (hasUser) {
        emptyEl.hidden = true;
        previewImg.hidden = false;
        previewImg.src = state.userPhoto;
      } else {
        emptyEl.hidden = false;
        previewImg.hidden = true;
      }

      busyEl.hidden = !state.busy;
      genBtn.disabled = !hasUser || state.busy;
      genBtn.textContent = state.busy
        ? "Sedang Memproses AI…"
        : (hasResult ? "Buat Ulang Pose Ini ✨" : "Buat Foto Almet AI ✨");
      exportBox.hidden = !hasResult || state.busy;
    }

    function stopCamera() {
      if (state.camStream) {
        state.camStream.getTracks().forEach((t) => t.stop());
        state.camStream = null;
      }
      if (camVideo) camVideo.srcObject = null;
      camBox.hidden = true;
      frameEl.hidden = false;
    }

    function setPhotoFromElement(imgEl) {
      state.userPhoto = compressToJpegDataUrl(imgEl, 1024);
      state.userPhoto512 = compressToJpegDataUrl(imgEl, 512);
      state.resultImage = "";
      tipEl.classList.remove("is-err");
      tipEl.textContent = "Foto siap! Pilih pose favoritmu lalu klik Buat Foto Almet AI.";
      if (window.UMSfx) window.UMSfx.pop();
      syncUI();
    }

    quickUp.addEventListener("click", () => fileIn.click());
    fileIn.addEventListener("change", () => {
      const f = fileIn.files && fileIn.files[0];
      if (!f) return;
      stopCamera();
      const url = URL.createObjectURL(f);
      const im = new Image();
      im.onload = () => {
        URL.revokeObjectURL(url);
        setPhotoFromElement(im);
      };
      im.onerror = () => {
        URL.revokeObjectURL(url);
        tipEl.classList.add("is-err");
        tipEl.textContent = "File gambar tidak terbaca. Coba pilih foto JPG/PNG lain ya.";
      };
      im.src = url;
      fileIn.value = "";
    });

    camBtn.addEventListener("click", async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        fileIn.click();
        return;
      }
      try {
        stopCamera();
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 1280 } },
          audio: false,
        });
        state.camStream = stream;
        camVideo.srcObject = stream;
        frameEl.hidden = true;
        camBox.hidden = false;
        tipEl.classList.remove("is-err");
        tipEl.textContent = "Posisikan wajah di tengah panduan lalu klik Jepret Foto.";
      } catch (e) {
        tipEl.classList.add("is-err");
        tipEl.textContent = "Izin kamera tidak aktif. Gunakan tombol Unggah Foto ya.";
      }
    });

    camCancel.addEventListener("click", () => {
      stopCamera();
      syncUI();
    });

    camSnap.addEventListener("click", () => {
      if (!camVideo.videoWidth || !camVideo.videoHeight) return;
      const sc = document.createElement("canvas");
      sc.width = camVideo.videoWidth;
      sc.height = camVideo.videoHeight;
      const sctx = sc.getContext("2d");
      sctx.translate(sc.width, 0);
      sctx.scale(-1, 1);
      sctx.drawImage(camVideo, 0, 0);
      stopCamera();
      setPhotoFromElement(sc);
    });

    async function runGenerate() {
      if (!state.userPhoto || state.busy) return;
      state.busy = true;
      tipEl.classList.remove("is-err");
      tipEl.textContent = "AI sedang memakaikan jas almamater UM dan menempatkanmu di depan Graha Rektorat…";
      syncUI();
      try {
        const res = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: state.userPhoto,
            image512: state.userPhoto512 || state.userPhoto,
            pose: state.pose,
            style: state.style,
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.image) {
          throw new Error((data && data.error) || "Gagal memproses foto AI. Coba lagi sebentar ya.");
        }
        tipEl.textContent = "Mengunci wajah aslimu agar tetap sama persis…";
        state.resultImage = await restoreOriginalFace(state.userPhoto, data.image);
        tipEl.classList.remove("is-err");
        tipEl.textContent = "Jadi! Kamu bisa langsung simpan, bagikan, atau pilih pose lain di samping.";
        if (window.UMSfx) window.UMSfx.star();
        if (window.notifyCakra) window.notifyCakra("Keren! Cocok banget pakai jas almet UM di Graha Rektorat!");
        if (window.trackEvent) window.trackEvent("almet_ai_success", { pose: state.pose, style: state.style });
      } catch (err) {
        tipEl.classList.add("is-err");
        tipEl.textContent = (err && err.message) || "Maaf, terjadi kendala saat memproses foto AI.";
      } finally {
        state.busy = false;
        syncUI();
      }
    }

    genBtn.addEventListener("click", runGenerate);

    async function handleExport(tryShare) {
      if (!state.resultImage || state.busy) return;
      const origDl = dlBtn.textContent, origSh = shBtn.textContent;
      dlBtn.disabled = true; shBtn.disabled = true;
      (tryShare ? shBtn : dlBtn).textContent = "Menyiapkan…";
      try {
        const blob = await renderExportBlob(state.resultImage, state.format);
        if (!blob) throw new Error("Gagal ekspor");
        const fname = state.format === "story" ? "story-almet-um-grarek.png" : "almet-um-graha-rektorat.png";

        if (tryShare && window.openShareSheet) {
          const caption = "Doain ya, semoga 2027 beneran bisa pakai jas almamater UM di depan Graha Rektorat Universitas Negeri Malang! Yuk coba foto pakai jas almet UM & kenalan sama 80 prodi UM di:\nhttps://um-expo-campus.vercel.app";
          window.openShareSheet({
            title: state.format === "story" ? "Bagikan Story Almet UM" : "Bagikan Foto Jas Almet UM",
            filename: fname,
            blob,
            caption,
            url: "https://um-expo-campus.vercel.app",
          });
          if (window.trackEvent) window.trackEvent("almet_share", { format: state.format, pose: state.pose });
          return;
        }

        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = fname; a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 8000);
        if (window.UMSfx) window.UMSfx.star();
        if (window.notifyCakra) window.notifyCakra("Foto jas almamater UM berhasil disimpan!");
        if (window.trackEvent) window.trackEvent("almet_download", { format: state.format, pose: state.pose });
      } catch (e) {
        tipEl.classList.add("is-err");
        tipEl.textContent = "Gagal menyiapkan file PNG. Coba klik sekali lagi ya.";
      } finally {
        dlBtn.disabled = false; shBtn.disabled = false;
        dlBtn.textContent = origDl; shBtn.textContent = origSh;
      }
    }

    dlBtn.addEventListener("click", () => handleExport(false));
    shBtn.addEventListener("click", () => handleExport(true));

    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.closest("[data-almet-close]")) {
        stopCamera();
        dlg.close();
        return;
      }
      const pBtn = e.target.closest("[data-almet-pose]");
      if (pBtn && !state.busy) {
        state.pose = pBtn.dataset.almetPose;
        dlg.querySelectorAll("[data-almet-pose]").forEach((b) => {
          const on = b === pBtn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-checked", String(on));
        });
        if (window.UMSfx) window.UMSfx.pop();
        return;
      }
      const sBtn = e.target.closest("[data-almet-style]");
      if (sBtn && !state.busy) {
        state.style = sBtn.dataset.almetStyle;
        dlg.querySelectorAll("[data-almet-style]").forEach((b) => b.classList.toggle("is-active", b === sBtn));
        if (window.UMSfx) window.UMSfx.pop();
        return;
      }
      const fBtn = e.target.closest("[data-almet-fmt]");
      if (fBtn) {
        state.format = fBtn.dataset.almetFmt;
        dlg.querySelectorAll("[data-almet-fmt]").forEach((b) => b.classList.toggle("is-active", b === fBtn));
        if (window.UMSfx) window.UMSfx.pop();
      }
    });

    dlg.addEventListener("close", stopCamera);

    function openAlmet() {
      if (window.UMSfx) window.UMSfx.pop();
      if (!dlg.open) dlg.showModal();
      syncUI();
      if (window.trackEvent) window.trackEvent("almet_studio_open");
    }

    window.openAlmetStudio = openAlmet;
    teaser.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-almet]")) openAlmet();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initAlmetStudio);
  else initAlmetStudio();
})();
