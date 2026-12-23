/* ============================================================================
   almet.js — Studio Foto Pakai Jas Almamater UM di Depan Graha Rektorat
   100% on-device di browser (Rp0 biaya server):
   - Latar bersih asli Graha Rektorat UM (assets/img/almet-grarek-bg.jpg)
   - Overlay transparan Jas Almet UM biru dongker + emblem bulat UM tajam
     (assets/img/almet-torso-white.webp & almet-torso-black.webp)
   - Pemotong latar belakang AI lokal di browser (MediaPipe Selfie Segmenter)
     dengan fallback potong halus otomatis bila offline/tanpa WebGL
   - Mode Kerah di Depan & Mode Hijab (kerudung jatuh rapi di atas kerah)
   - Live kamera (WebRTC) + Unggah galeri + Ekspor Foto 3:4 & Story 9:16
   ============================================================================ */
(function () {
  "use strict";

  const BG_SRC = "assets/img/almet-grarek-bg.jpg";
  const TORSO_SRCS = {
    white: "assets/img/almet-torso-white.webp",
    black: "assets/img/almet-torso-black.webp",
  };
  const MEDIAPIPE_ESM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";
  const MEDIAPIPE_WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
  const SELFIE_MODEL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";
  const FACE_MODEL = "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";

  const BASE_W = 864;
  const BASE_H = 1152;
  const imgCache = new Map();
  let visionBundlePromise = null;
  let segmenterPromise = null;
  let faceDetectorPromise = null;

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

  async function getVisionFileset() {
    if (visionBundlePromise) return visionBundlePromise;
    visionBundlePromise = (async () => {
      const vision = await import(/* @vite-ignore */ MEDIAPIPE_ESM);
      const fileset = await vision.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM);
      return { vision, fileset };
    })();
    try {
      return await visionBundlePromise;
    } catch (e) {
      visionBundlePromise = null;
      throw e;
    }
  }

  /* Lazy-load MediaPipe Selfie Segmenter (hanya dipanggil saat user upload / jepret foto) */
  async function getSegmenter() {
    if (segmenterPromise) return segmenterPromise;
    segmenterPromise = (async () => {
      const { vision, fileset } = await getVisionFileset();
      const { ImageSegmenter } = vision;
      try {
        return await ImageSegmenter.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: SELFIE_MODEL, delegate: "GPU" },
          runningMode: "IMAGE",
          outputCategoryMask: false,
          outputConfidenceMasks: true,
        });
      } catch (gpuErr) {
        return await ImageSegmenter.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: SELFIE_MODEL, delegate: "CPU" },
          runningMode: "IMAGE",
          outputCategoryMask: false,
          outputConfidenceMasks: true,
        });
      }
    })();
    try {
      return await segmenterPromise;
    } catch (e) {
      segmenterPromise = null;
      throw e;
    }
  }

  /* Lazy-load MediaPipe BlazeFace FaceDetector (~220 KB) untuk kotak wajah & titik leher super akurat */
  async function getFaceDetector() {
    if (faceDetectorPromise) return faceDetectorPromise;
    faceDetectorPromise = (async () => {
      const { vision, fileset } = await getVisionFileset();
      const { FaceDetector } = vision;
      try {
        return await FaceDetector.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: FACE_MODEL, delegate: "GPU" },
          runningMode: "IMAGE",
          minDetectionConfidence: 0.35,
        });
      } catch (gpuErr) {
        return await FaceDetector.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: FACE_MODEL, delegate: "CPU" },
          runningMode: "IMAGE",
          minDetectionConfidence: 0.35,
        });
      }
    })();
    try {
      return await faceDetectorPromise;
    } catch (e) {
      faceDetectorPromise = null;
      return null;
    }
  }

  async function detectPrimaryFace(srcCanvas) {
    try {
      const fd = await getFaceDetector();
      if (!fd) return null;
      const out = fd.detect(srcCanvas);
      const list = (out && out.detections) || [];
      if (!list.length) return null;
      /* Pilih wajah terbesar / paling jelas */
      let best = null, bestArea = 0;
      for (const det of list) {
        const bb = det && det.boundingBox;
        if (!bb || !bb.width || !bb.height) continue;
        const area = bb.width * bb.height;
        if (area > bestArea) { bestArea = area; best = bb; }
      }
      if (!best) return null;
      return {
        cx: best.originX + best.width * 0.5,
        faceW: best.width,
        faceH: best.height,
        topY: best.originY,
        /* Titik pangkal leher: ~22% tinggi wajah di bawah dagu (pas masuk kerah kemeja) */
        neckY: best.originY + best.height * 1.22,
      };
    } catch (e) {
      return null;
    }
  }

  /* Resize foto user ke kanvas kerja <= 960px agar segmentasi AI cepat & enteng di HP */
  function normalizeUserPhoto(img) {
    const maxDim = 960;
    const sw = img.naturalWidth || img.width || 600;
    const sh = img.naturalHeight || img.height || 600;
    const sc = Math.min(1, maxDim / Math.max(sw, sh));
    const w = Math.max(1, Math.round(sw * sc));
    const h = Math.max(1, Math.round(sh * sc));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, w, h);
    return c;
  }

  /* Potongan lembut fallback (jika offline / perangkat tidak mendukung WASM/AI) */
  function buildSoftFeatherCutout(srcCanvas) {
    const w = srcCanvas.width, h = srcCanvas.height;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    ctx.drawImage(srcCanvas, 0, 0);
    ctx.globalCompositeOperation = "destination-in";
    const g = ctx.createRadialGradient(w * 0.5, h * 0.44, Math.min(w, h) * 0.24, w * 0.5, h * 0.46, Math.min(w, h) * 0.48);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(0.74, "rgba(0,0,0,0.96)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    return {
      canvas: c,
      bounds: { cx: w * 0.5, topY: h * 0.14, headH: Math.min(w, h) * 0.52 },
      usedAi: false,
    };
  }

  /* Segmentasi AI lokal di browser dengan tepi alpha halus + deteksi otomatis posisi kepala */
  async function segmentUserPhoto(srcCanvas) {
    const seg = await getSegmenter();
    const res = seg.segment(srcCanvas);
    try {
      const masks = res && res.confidenceMasks;
      if (!masks || !masks.length) return buildSoftFeatherCutout(srcCanvas);
      /* Selfie segmenter 1-channel: index 0 adalah probabilitas foreground person (atau index 1 bila 2-channel) */
      const personMask = masks.length > 1 ? masks[1] : masks[0];
      const mw = personMask.width, mh = personMask.height;
      const prob = personMask.getAsFloat32Array();

      /* Bangun alpha mask dari probabilitas kontinu */
      const maskC = document.createElement("canvas");
      maskC.width = mw; maskC.height = mh;
      const mctx = maskC.getContext("2d");
      const id = mctx.createImageData(mw, mh);
      const d = id.data;

      let minX = mw, maxX = 0, minY = mh, maxY = 0, fgCount = 0;
      for (let i = 0; i < prob.length; i++) {
        const p = prob[i];
        /* Kurva transisi lembut 0.26..0.72 agar tepi rambut & hijab mulus tanpa gerigi */
        const a = p <= 0.26 ? 0 : (p >= 0.72 ? 255 : Math.round(((p - 0.26) / 0.46) * 255));
        const idx = i * 4;
        d[idx] = 255; d[idx + 1] = 255; d[idx + 2] = 255; d[idx + 3] = a;
        if (a > 150) {
          fgCount++;
          const y = (i / mw) | 0;
          const x = i - y * mw;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
      mctx.putImageData(id, 0, 0);

      /* Jika hampir tidak ada orang terdeteksi (< 1.5% piksel), gunakan fallback halus */
      if (fgCount < prob.length * 0.015) return buildSoftFeatherCutout(srcCanvas);

      /* Haluskan sedikit tepi mask (1.4px blur) pada dimensi penuh foto user */
      const w = srcCanvas.width, h = srcCanvas.height;
      const smoothMask = document.createElement("canvas");
      smoothMask.width = w; smoothMask.height = h;
      const smCtx = smoothMask.getContext("2d");
      smCtx.filter = "blur(1.4px)";
      smCtx.drawImage(maskC, 0, 0, w, h);
      smCtx.filter = "none";

      /* Gabungkan foto asli user + alpha mask */
      const out = document.createElement("canvas");
      out.width = w; out.height = h;
      const octx = out.getContext("2d");
      octx.drawImage(srcCanvas, 0, 0);
      octx.globalCompositeOperation = "destination-in";
      octx.drawImage(smoothMask, 0, 0);
      octx.globalCompositeOperation = "source-over";

      /* Deteksi wajah presisi tinggi (BlazeFace); fallback ke estimasi puncak siluet */
      const face = await detectPrimaryFace(srcCanvas);
      if (face) {
        return {
          canvas: out,
          bounds: {
            cx: face.cx,
            topY: face.topY,
            neckY: face.neckY,
            faceW: face.faceW,
            faceH: face.faceH,
            hasFace: true,
          },
          usedAi: true,
        };
      }

      const sx = w / mw, sy = h / mh;
      const topY = minY * sy;
      const personW = Math.max(40, (maxX - minX) * sx);
      const estFaceW = Math.max(50, Math.min(personW * 0.44, w * 0.45));
      const headCx = ((minX + maxX) * 0.5) * sx;
      return {
        canvas: out,
        bounds: {
          cx: headCx,
          topY,
          neckY: topY + estFaceW * 1.48,
          faceW: estFaceW,
          faceH: estFaceW * 1.18,
          hasFace: false,
        },
        usedAi: true,
      };
    } finally {
      if (res && typeof res.close === "function") res.close();
    }
  }

  /* Render komposisi utama 3:4 (dipakai baik untuk preview live maupun ekspor PNG resolusi tinggi) */
  function drawAlmetScene(ctx, W, H, assets, st) {
    const bg = assets.bg;
    const torso = assets[st.style] || assets.white;
    const s = W / BASE_W;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#081838";
    ctx.fillRect(0, 0, W, H);

    /* 1. LATAR BELAKANG ASLI GRAHA REKTORAT UM */
    if (bg) {
      ctx.save();
      if (st.bgBlur > 0.1) ctx.filter = `blur(${(st.bgBlur * s).toFixed(2)}px)`;
      const pad = st.bgBlur > 0.1 ? Math.ceil(st.bgBlur * 3 * s) : 0;
      ctx.drawImage(bg, -pad, -pad, W + pad * 2, H + pad * 2);
      ctx.restore();
    }

    /* Koordinat jas almet di kanvas */
    const bScale = st.bodyScale;
    const tw = W * bScale;
    const th = H * bScale;
    const tx = (W - tw) / 2;
    const ty = H - th;
    /* Titik tengah bukaan kerah (proporsi tepat dari aset 864x1152) */
    const collarCx = W * 0.5;
    const collarY = ty + (st.style === "white" ? 464 : 468) * s * bScale;

    /* Helper menggambar lapisan wajah/kepala user dengan filter pencahayaan */
    const drawUserLayer = (hijabOverlayMode) => {
      const uCanvas = st.cutMode === "ai" ? st.cutCanvas : st.rawCanvas;
      if (!uCanvas) return;

      const userDraw = (targetCtx) => {
        targetCtx.save();
        /* Jangkar pangkal leher user masuk tepat ke dalam bukaan kerah jas almet (+ offset geser user) */
        const drawCx = collarCx + st.offsetX * s;
        const drawCy = (collarY + 34 * s * bScale) + st.offsetY * s;
        targetCtx.translate(drawCx, drawCy);
        if (st.rotate) targetCtx.rotate((st.rotate * Math.PI) / 180);
        if (st.flipX) targetCtx.scale(-1, 1);

        const filtParts = [];
        if (Math.abs(st.bright - 100) > 0.5) filtParts.push(`brightness(${st.bright}%)`);
        if (Math.abs(st.contrast - 100) > 0.5) filtParts.push(`contrast(${st.contrast}%)`);
        if (st.warmth > 0) filtParts.push(`sepia(${(st.warmth * 0.9).toFixed(1)}%) saturate(${(100 + st.warmth * 0.6).toFixed(1)}%)`);
        else if (st.warmth < 0) filtParts.push(`hue-rotate(${(st.warmth * 0.5).toFixed(1)}deg) saturate(${(100 - Math.abs(st.warmth) * 0.4).toFixed(1)}%)`);
        if (filtParts.length) targetCtx.filter = filtParts.join(" ");

        const baseScale = st.baseScale * st.zoom * s;
        const uw = uCanvas.width * baseScale;
        const uh = uCanvas.height * baseScale;
        /* Geser agar (anchorX, anchorY) = titik pangkal leher jatuh persis di (0, 0) */
        const ax = (st.anchorX - uCanvas.width / 2) * baseScale;
        const ay = (st.anchorY - uCanvas.height / 2) * baseScale;
        targetCtx.drawImage(uCanvas, -uw / 2 - ax, -uh / 2 - ay, uw, uh);
        targetCtx.restore();
      };

      if (!hijabOverlayMode) {
        /* Anti-peek shoulder clip: di atas bahu tampilkan kepala/rambut 100% bebas,
           di bawah garis bahu jas potong area luar kerah agar tali tas / bahu baju lama
           tidak menyembul di belakang bahu jas almet UM */
        ctx.save();
        const shTop = collarY - 10 * s * bScale;
        const shEdgeY = collarY + 52 * s * bScale;
        const neckHalfW = 76 * s * bScale;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(W, 0);
        ctx.lineTo(W, shTop);
        ctx.lineTo(collarCx + neckHalfW * 1.15, shTop);
        ctx.lineTo(collarCx + neckHalfW, shEdgeY);
        ctx.lineTo(collarCx + neckHalfW * 0.85, H);
        ctx.lineTo(collarCx - neckHalfW * 0.85, H);
        ctx.lineTo(collarCx - neckHalfW, shEdgeY);
        ctx.lineTo(collarCx - neckHalfW * 1.15, shTop);
        ctx.lineTo(0, shTop);
        ctx.closePath();
        ctx.clip();
        userDraw(ctx);
        ctx.restore();
      } else {
        /* Mode Hijab: gambar user pada buffer sementara lalu fade lembut di bawah garis bahu/kerah
           sehingga kerudung jatuh alami DI ATAS kerah jas, sementara jas + logo UM di bawah tetap 100% tajam */
        const tmp = document.createElement("canvas");
        tmp.width = W; tmp.height = H;
        const tctx = tmp.getContext("2d");
        userDraw(tctx);
        tctx.globalCompositeOperation = "destination-in";
        const fadeStart = collarY + 56 * s * bScale;
        const fadeEnd = collarY + 122 * s * bScale;
        const fg = tctx.createLinearGradient(0, fadeStart, 0, fadeEnd);
        fg.addColorStop(0, "rgba(0,0,0,1)");
        fg.addColorStop(1, "rgba(0,0,0,0)");
        tctx.fillStyle = "rgba(0,0,0,1)";
        tctx.fillRect(0, 0, W, Math.max(0, fadeStart));
        tctx.fillStyle = fg;
        tctx.fillRect(0, fadeStart, W, Math.max(1, fadeEnd - fadeStart));
        tctx.globalCompositeOperation = "source-over";
        ctx.drawImage(tmp, 0, 0);
      }
    };

    const drawUserLayerDirect = (targetCtx, fn) => {
      fn(targetCtx);
    };

    const drawCollarShadow = () => {
      ctx.save();
      const sg = ctx.createRadialGradient(
        collarCx, collarY + 26 * s * bScale, 12 * s * bScale,
        collarCx, collarY + 20 * s * bScale, 118 * s * bScale
      );
      sg.addColorStop(0, "rgba(6, 15, 34, 0.30)");
      sg.addColorStop(0.55, "rgba(6, 15, 34, 0.12)");
      sg.addColorStop(1, "rgba(6, 15, 34, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(collarCx, collarY + 24 * s * bScale, 116 * s * bScale, 58 * s * bScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawBlazer = () => {
      if (!torso) return;
      ctx.save();
      /* Bayangan lembut jas ke latar pilar belakang */
      ctx.shadowColor = "rgba(5, 14, 34, 0.24)";
      ctx.shadowBlur = 18 * s;
      ctx.shadowOffsetY = 6 * s;
      ctx.drawImage(torso, tx, ty, tw, th);
      ctx.restore();
    };

    /* 2 & 3. KOMPOSISI SANDWICH BERDASARKAN MODE KERAH / HIJAB */
    if (st.hijabMode && st.rawCanvas) {
      drawBlazer();
      drawUserLayer(true);
    } else {
      drawUserLayer(false);
      if (st.rawCanvas) drawCollarShadow();
      drawBlazer();
    }

    /* Panduan samar hanya jika belum ada foto diunggah (tidak ikut terekspor) */
    if (!st.rawCanvas && st.showGuide) {
      ctx.save();
      const gx = collarCx;
      const gy = collarY - 96 * s * bScale;
      const grx = 84 * s * bScale;
      const gry = 104 * s * bScale;
      ctx.strokeStyle = "rgba(255, 200, 61, 0.85)";
      ctx.fillStyle = "rgba(7, 20, 46, 0.34)";
      ctx.lineWidth = 3 * s;
      ctx.setLineDash([10 * s, 8 * s]);
      ctx.beginPath();
      ctx.ellipse(gx, gy, grx, gry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 ${21 * s}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("Fotomu di Sini", gx, gy - 4 * s);
      ctx.fillStyle = "rgba(226, 236, 255, 0.88)";
      ctx.font = `500 ${15 * s}px 'DM Sans', system-ui, sans-serif`;
      ctx.fillText("Unggah selfie / pakai kamera", gx, gy + 22 * s);
      ctx.restore();
    }

    /* 4. PENYATUAN ATMOSFER CAHAYA MALANG (tipis 3% agar menyatu natural) */
    if (st.rawCanvas) {
      ctx.save();
      const atm = ctx.createLinearGradient(0, 0, 0, H);
      atm.addColorStop(0, "rgba(235, 244, 255, 0.04)");
      atm.addColorStop(0.6, "rgba(255, 255, 255, 0)");
      atm.addColorStop(1, "rgba(10, 22, 46, 0.06)");
      ctx.fillStyle = atm;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  /* Ekspor PNG Resolusi Tinggi: 3:4 Foto Alami (1080x1440) atau 9:16 Poster Story (1080x1920) */
  async function renderAlmetExport(assets, st) {
    const cleanState = Object.assign({}, st, { showGuide: false });

    if (st.format === "photo") {
      const c = document.createElement("canvas");
      c.width = 1080;
      c.height = 1440;
      drawAlmetScene(c.getContext("2d"), 1080, 1440, assets, cleanState);
      return c;
    }

    /* Format Story 9:16 (1080x1920) — Desain Editorial Seragam Deep Midnight + Emas + QR (tanpa handle kreator) */
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1920;
    const ctx = c.getContext("2d");

    /* Latar Deep Midnight UM */
    const bg = ctx.createLinearGradient(0, 0, 1080, 1920);
    bg.addColorStop(0, "#050E22");
    bg.addColorStop(0.5, "#081A3D");
    bg.addColorStop(1, "#050E22");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1920);

    if (assets.bg) {
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.filter = "blur(10px)";
      ctx.drawImage(assets.bg, -40, -40, 1160, 1600);
      ctx.restore();
    }

    /* Header Pill Logo UM */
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

    /* Bingkai Foto Utama 3:4 di tengah (912x1216) */
    const fw = 912, fh = 1216;
    const fx = (1080 - fw) / 2, fy = 304;
    const photoC = document.createElement("canvas");
    photoC.width = fw; photoC.height = fh;
    drawAlmetScene(photoC.getContext("2d"), fw, fh, assets, cleanState);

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
    ctx.drawImage(photoC, fx, fy);
    /* Badge sudut kecil di bawah kiri foto */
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

    /* Kartu QR Ajakan Bawah (y = 1554..1818) */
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

    return c;
  }

  function canvasToBlob(canvas) {
    return new Promise((resolve) => {
      try {
        canvas.toBlob((b) => resolve(b || null), "image/png");
      } catch (e) {
        resolve(null);
      }
    });
  }

  function initAlmetStudio() {
    const teaser = document.getElementById("almet-teaser");
    const dlg = document.getElementById("almet-dialog");
    if (!teaser || !dlg) return;
    const { $, esc } = UI;

    const assets = { bg: null, white: null, black: null };
    const state = {
      style: "white",       /* white (Kemeja Putih) | black (Inner Hitam) */
      format: "photo",      /* photo (3:4 alami) | story (9:16 IG Story) */
      hijabMode: false,     /* false = kerah di depan, true = kerudung jatuh di atas kerah */
      cutMode: "ai",        /* ai | raw */
      rawCanvas: null,
      cutCanvas: null,
      anchorX: 0,
      anchorY: 0,
      baseScale: 1,
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
      rotate: 0,
      flipX: false,
      bodyScale: 0.72,
      bright: 100,
      contrast: 100,
      warmth: 0,
      bgBlur: 0,
      showGuide: true,
      busy: false,
      camStream: null,
    };

    /* 1. Render Teaser Card (berdampingan rapi dengan KTM Virtual) */
    teaser.innerHTML = `
      <div class="almet-teaser__inner">
        <div class="almet-teaser__copy">
          <h3>Coba Pakai Jas Almet UM di Graha Rektorat!</h3>
          <p>Unggah fotomu atau pakai kamera, otomatis pakai jas almamater biru dongker berlogo UM langsung di depan Graha Rektorat!</p>
          <div class="almet-teaser__actions">
            <button type="button" class="btn btn--primary" data-open-almet>Coba Jas Almet →</button>
          </div>
        </div>
        <div class="almet-teaser__mini" aria-hidden="true" data-open-almet>
          <div class="almet-mini-frame">
            <img class="almet-mini-frame__bg" src="${BG_SRC}" alt="" loading="lazy">
            <img class="almet-mini-frame__jas" src="${TORSO_SRCS.white}" alt="" loading="lazy">
            <span class="almet-mini-frame__pill">GRAHA REKTORAT</span>
          </div>
        </div>
      </div>
    `;

    /* 2. Build Modal Dialog Studio Foto Jas Almet UM */
    dlg.innerHTML = `
      <div class="almet-dlg__head">
        <div>
          <h3 id="almet-dialog-title">Foto Jas Almamater UM · Graha Rektorat</h3>
          <p class="almet-dlg__sub">Unggah fotomu, otomatis memakai jas almamater UM di depan Graha Rektorat, lalu simpan atau bagikan</p>
        </div>
        <button type="button" class="dlg__close" data-almet-close aria-label="Tutup studio jas almet">✕</button>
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

            <div class="almet-canvas-wrap" id="almet-canvas-wrap">
              <canvas id="almet-canvas" width="${BASE_W}" height="${BASE_H}" aria-label="Pratinjau foto memakai jas almamater UM di depan Graha Rektorat"></canvas>
              <div class="almet-busy" id="almet-busy" hidden>
                <span class="almet-spin" aria-hidden="true"></span>
                <span id="almet-busy-txt">Memotong latar foto…</span>
              </div>
              <button type="button" class="almet-quick-up" id="almet-quick-up" aria-label="Unggah foto selfie dari perangkat">
                Unggah Foto / Selfie
              </button>
            </div>

            <p class="almet-tip" id="almet-tip">Unggah foto yang wajahnya jelas, sisanya otomatis: latar terpotong, jas almamater terpasang.</p>
          </div>

          <div class="almet-controls">
            <div class="almet-field">
              <span class="almet-lbl">1. Masukkan Fotomu</span>
              <div class="almet-src-row">
                <label class="btn btn--accent almet-up-btn" for="almet-file">Unggah Foto</label>
                <input id="almet-file" type="file" accept="image/*" hidden>
                <button type="button" class="btn btn--secondary" id="almet-cam-btn">Pakai Kamera</button>
              </div>
            </div>

            <div class="almet-field">
              <span class="almet-lbl">2. Gaya Dalaman Jas Almet UM</span>
              <div class="almet-seg" role="group" aria-label="Pilih gaya dalaman jas almamater">
                <button type="button" class="almet-seg__btn is-active" data-almet-style="white">Kemeja Putih</button>
                <button type="button" class="almet-seg__btn" data-almet-style="black">Inner Hitam</button>
              </div>
            </div>

            <div class="almet-field">
              <span class="almet-lbl">3. Posisi Kerah / Kerudung</span>
              <div class="almet-seg" role="group" aria-label="Pilih posisi kerah atau hijab">
                <button type="button" class="almet-seg__btn is-active" data-almet-hijab="0">Kerah di Depan</button>
                <button type="button" class="almet-seg__btn" data-almet-hijab="1">Kerudung di Atas</button>
              </div>
            </div>

            <div class="almet-tune" id="almet-tune" hidden>
              <div class="almet-tune__top">
                <span class="almet-lbl">4. Rapikan Posisi &amp; Cahaya</span>
                <div class="almet-mini-acts">
                  <button type="button" class="almet-pill-btn" id="almet-flip">Balik ↔</button>
                  <button type="button" class="almet-pill-btn" id="almet-reset">Reset</button>
                </div>
              </div>
              <label class="almet-rng">
                <span>Ukuran Wajah</span>
                <input id="almet-zoom" type="range" min="0.55" max="2.1" step="0.02" value="1">
              </label>
              <label class="almet-rng">
                <span>Putar Kepala</span>
                <input id="almet-rot" type="range" min="-25" max="25" step="1" value="0">
              </label>
              <label class="almet-rng">
                <span>Ukuran Jas</span>
                <input id="almet-bscale" type="range" min="0.60" max="0.84" step="0.01" value="0.72">
              </label>
              <label class="almet-rng">
                <span>Cahaya Wajah</span>
                <input id="almet-bright" type="range" min="80" max="125" step="1" value="100">
              </label>
              <label class="almet-rng">
                <span>Tone Warna</span>
                <input id="almet-warm" type="range" min="-15" max="15" step="1" value="0">
              </label>
              <label class="almet-rng">
                <span>Blur Latar</span>
                <input id="almet-blur" type="range" min="0" max="4" step="0.2" value="0">
              </label>
            </div>

            <div class="almet-field">
              <span class="almet-lbl">Format Hasil</span>
              <div class="almet-seg" role="group" aria-label="Pilih format hasil gambar">
                <button type="button" class="almet-seg__btn is-active" data-almet-fmt="photo">Foto 3:4</button>
                <button type="button" class="almet-seg__btn" data-almet-fmt="story">Story 9:16</button>
              </div>
            </div>

            <div class="almet-actions">
              <button type="button" class="btn btn--primary" id="almet-dl" disabled>Unduh PNG</button>
              <button type="button" class="btn btn--accent" id="almet-share" disabled>Bagikan</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const cv = $("#almet-canvas", dlg);
    const ctx = cv.getContext("2d");
    const cvWrap = $("#almet-canvas-wrap", dlg);
    const busyEl = $("#almet-busy", dlg);
    const busyTxt = $("#almet-busy-txt", dlg);
    const quickUp = $("#almet-quick-up", dlg);
    const tipEl = $("#almet-tip", dlg);
    const tuneEl = $("#almet-tune", dlg);
    const fileIn = $("#almet-file", dlg);
    const camBox = $("#almet-cam-box", dlg);
    const camVideo = $("#almet-cam-video", dlg);
    const camBtn = $("#almet-cam-btn", dlg);
    const camSnap = $("#almet-cam-snap", dlg);
    const camCancel = $("#almet-cam-cancel", dlg);
    const dlBtn = $("#almet-dl", dlg);
    const shBtn = $("#almet-share", dlg);

    const zoomIn = $("#almet-zoom", dlg);
    const rotIn = $("#almet-rot", dlg);
    const bScaleIn = $("#almet-bscale", dlg);
    const brightIn = $("#almet-bright", dlg);
    const warmIn = $("#almet-warm", dlg);
    const blurIn = $("#almet-blur", dlg);

    function setBusy(on, text) {
      state.busy = on;
      busyEl.hidden = !on;
      if (text) busyTxt.textContent = text;
    }

    function render() {
      drawAlmetScene(ctx, BASE_W, BASE_H, assets, state);
      const hasPhoto = !!state.rawCanvas;
      quickUp.hidden = hasPhoto || state.busy;
      tuneEl.hidden = true;
      dlBtn.disabled = !hasPhoto || state.busy;
      shBtn.disabled = !hasPhoto || state.busy;
      cvWrap.classList.toggle("is-draggable", false);
    }

    async function ensureStudioAssets() {
      if (assets.bg && assets.white && assets.black) return;
      const [bg, white, black] = await Promise.all([
        loadImg(BG_SRC),
        loadImg(TORSO_SRCS.white),
        loadImg(TORSO_SRCS.black),
      ]);
      assets.bg = bg;
      assets.white = white;
      assets.black = black;
      render();
    }

    function stopCamera() {
      if (state.camStream) {
        state.camStream.getTracks().forEach((t) => t.stop());
        state.camStream = null;
      }
      if (camVideo) camVideo.srcObject = null;
      camBox.hidden = true;
      cvWrap.hidden = false;
    }

    function applyAutoPlacement(bounds) {
      /* Lebar bahu jas almet di bodyScale 0.72 adalah ~430px → kotak wajah manusia proporsional ~118px */
      const targetFaceW = 118 * (state.bodyScale / 0.72);
      const rawFW = Math.max(36, bounds.faceW || bounds.headW || 140);
      state.baseScale = Math.min(3.2, Math.max(0.32, targetFaceW / rawFW));
      state.anchorX = bounds.cx;
      state.anchorY = bounds.neckY || (bounds.topY + rawFW * 1.35);
      state.zoom = 1;
      state.offsetX = 0;
      state.offsetY = 0;
      state.rotate = 0;
      state.flipX = false;
      state.bright = 100;
      state.warmth = 0;
      state.bgBlur = 0;
      zoomIn.value = "1";
      rotIn.value = "0";
      brightIn.value = "100";
      warmIn.value = "0";
      blurIn.value = "0";
    }

    async function ingestImageElement(imgEl) {
      setBusy(true, "Memotong latar foto dengan AI…");
      render();
      try {
        await ensureStudioAssets();
        const norm = normalizeUserPhoto(imgEl);
        state.rawCanvas = norm;
        let result;
        try {
          result = await segmentUserPhoto(norm);
        } catch (aiErr) {
          result = buildSoftFeatherCutout(norm);
        }
        state.cutCanvas = result.canvas;
        state.cutMode = "ai";
        applyAutoPlacement(result.bounds);
        tipEl.textContent = result.usedAi
          ? "Jadi! Wajahmu otomatis terpasang dengan jas almamater UM. Simpan atau bagikan."
          : "Jadi! Simpan atau bagikan fotomu.";
        if (window.UMSfx) window.UMSfx.star();
      } finally {
        setBusy(false);
        render();
      }
    }

    /* Upload dari galeri */
    quickUp.addEventListener("click", () => fileIn.click());
    fileIn.addEventListener("change", () => {
      const f = fileIn.files && fileIn.files[0];
      if (!f) return;
      stopCamera();
      const url = URL.createObjectURL(f);
      const im = new Image();
      im.onload = () => {
        URL.revokeObjectURL(url);
        ingestImageElement(im);
      };
      im.onerror = () => {
        URL.revokeObjectURL(url);
        tipEl.textContent = "File gambar gagal dibaca. Coba pilih foto JPG/PNG lain ya.";
      };
      im.src = url;
      fileIn.value = "";
    });

    /* Live Camera Capture (WebRTC) */
    camBtn.addEventListener("click", async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        tipEl.textContent = "Kamera browser tidak tersedia di perangkat ini. Gunakan tombol Unggah Foto ya.";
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
        cvWrap.hidden = true;
        camBox.hidden = false;
        tipEl.textContent = "Posisikan wajah di tengah panduan, lalu klik Jepret Foto.";
      } catch (err) {
        tipEl.textContent = "Izin kamera ditolak atau sedang dipakai aplikasi lain. Pakai Unggah Foto aja ya.";
      }
    });

    camCancel.addEventListener("click", () => {
      stopCamera();
      render();
    });

    camSnap.addEventListener("click", () => {
      if (!camVideo.videoWidth || !camVideo.videoHeight) return;
      const snapC = document.createElement("canvas");
      snapC.width = camVideo.videoWidth;
      snapC.height = camVideo.videoHeight;
      const sctx = snapC.getContext("2d");
      /* Mirror agar sama seperti tampilan preview selfie */
      sctx.translate(snapC.width, 0);
      sctx.scale(-1, 1);
      sctx.drawImage(camVideo, 0, 0);
      stopCamera();
      ingestImageElement(snapC);
    });

    /* Pointer Drag + Pinch/Wheel Zoom langsung di kanvas pratinjau */
    const pointers = new Map();
    let dragStart = null, pinchStart = null;

    cv.addEventListener("pointerdown", (e) => {
      if (true) return;
      if (!state.rawCanvas || state.busy) return;
      cv.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        dragStart = { x: e.clientX, y: e.clientY, ox: state.offsetX, oy: state.offsetY };
        pinchStart = null;
      } else if (pointers.size === 2) {
        const pts = [...pointers.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        pinchStart = { dist: Math.max(10, dist), zoom: state.zoom };
        dragStart = null;
      }
    });
    cv.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const rect = cv.getBoundingClientRect();
      const scaleX = BASE_W / Math.max(1, rect.width);
      const scaleY = BASE_H / Math.max(1, rect.height);
      if (pointers.size === 1 && dragStart) {
        state.offsetX = Math.max(-260, Math.min(260, dragStart.ox + (e.clientX - dragStart.x) * scaleX));
        state.offsetY = Math.max(-260, Math.min(260, dragStart.oy + (e.clientY - dragStart.y) * scaleY));
        render();
      } else if (pointers.size === 2 && pinchStart) {
        const pts = [...pointers.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const nextZ = Math.max(0.55, Math.min(2.1, pinchStart.zoom * (dist / pinchStart.dist)));
        state.zoom = nextZ;
        zoomIn.value = nextZ.toFixed(2);
        render();
      }
    });
    const endPtr = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchStart = null;
      if (pointers.size === 0) dragStart = null;
    };
    cv.addEventListener("pointerup", endPtr);
    cv.addEventListener("pointercancel", endPtr);
    cv.addEventListener("wheel", (e) => {
      return;
      if (!state.rawCanvas || state.busy) return;
      e.preventDefault();
      const nextZ = Math.max(0.55, Math.min(2.1, state.zoom + (e.deltaY < 0 ? 0.06 : -0.06)));
      state.zoom = nextZ;
      zoomIn.value = nextZ.toFixed(2);
      render();
    }, { passive: false });

    /* Sliders & Controls */
    zoomIn.addEventListener("input", () => { state.zoom = +zoomIn.value; render(); });
    rotIn.addEventListener("input", () => { state.rotate = +rotIn.value; render(); });
    bScaleIn.addEventListener("input", () => { state.bodyScale = +bScaleIn.value; render(); });
    brightIn.addEventListener("input", () => { state.bright = +brightIn.value; render(); });
    warmIn.addEventListener("input", () => { state.warmth = +warmIn.value; render(); });
    blurIn.addEventListener("input", () => { state.bgBlur = +blurIn.value; render(); });

    $("#almet-flip", dlg).addEventListener("click", () => {
      state.flipX = !state.flipX;
      if (window.UMSfx) window.UMSfx.pop();
      render();
    });
    $("#almet-reset", dlg).addEventListener("click", () => {
      state.zoom = 1; state.offsetX = 0; state.offsetY = 0; state.rotate = 0;
      state.flipX = false; state.bodyScale = 0.72; state.bright = 100; state.warmth = 0; state.bgBlur = 0;
      zoomIn.value = "1"; rotIn.value = "0"; bScaleIn.value = "0.72";
      brightIn.value = "100"; warmIn.value = "0"; blurIn.value = "0";
      if (window.UMSfx) window.UMSfx.pop();
      render();
    });

    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.closest("[data-almet-close]")) {
        stopCamera();
        dlg.close();
        return;
      }
      const stBtn = e.target.closest("[data-almet-style]");
      if (stBtn) {
        state.style = stBtn.dataset.almetStyle;
        dlg.querySelectorAll("[data-almet-style]").forEach((b) => b.classList.toggle("is-active", b === stBtn));
        if (window.UMSfx) window.UMSfx.pop();
        render();
        return;
      }
      const hjBtn = e.target.closest("[data-almet-hijab]");
      if (hjBtn) {
        state.hijabMode = hjBtn.dataset.almetHijab === "1";
        dlg.querySelectorAll("[data-almet-hijab]").forEach((b) => b.classList.toggle("is-active", b === hjBtn));
        if (window.UMSfx) window.UMSfx.pop();
        render();
        return;
      }
      const fmBtn = e.target.closest("[data-almet-fmt]");
      if (fmBtn) {
        state.format = fmBtn.dataset.almetFmt;
        dlg.querySelectorAll("[data-almet-fmt]").forEach((b) => b.classList.toggle("is-active", b === fmBtn));
        if (window.UMSfx) window.UMSfx.pop();
      }
    });

    dlg.addEventListener("close", stopCamera);

    /* Ekspor PNG & Share Sheet */
    async function handleExport(tryShare) {
      if (!state.rawCanvas || state.busy) return;
      const origDl = dlBtn.textContent, origSh = shBtn.textContent;
      dlBtn.disabled = true; shBtn.disabled = true;
      (tryShare ? shBtn : dlBtn).textContent = "Menyiapkan…";
      try {
        const outCanvas = await renderAlmetExport(assets, state);
        const blob = await canvasToBlob(outCanvas);
        if (!blob) throw new Error("Export gagal");
        const fname = state.format === "story" ? "story-almet-um-grarek.png" : "almet-um-graha-rektorat.png";

        if (tryShare && window.openShareSheet) {
          const caption = "Doain ya, semoga 2027 beneran bisa pakai jas almamater UM di depan Graha Rektorat Universitas Negeri Malang! Yuk coba pakai jas almet UM & kenalan sama 80 prodi UM di:\nhttps://um-expo-campus.vercel.app";
          window.openShareSheet({
            title: state.format === "story" ? "Bagikan Story Almet UM" : "Bagikan Foto Jas Almet UM",
            filename: fname,
            blob,
            caption,
            url: "https://um-expo-campus.vercel.app",
          });
          if (window.trackEvent) window.trackEvent("almet_share", { format: state.format, style: state.style });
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
        if (window.trackEvent) window.trackEvent("almet_download", { format: state.format, style: state.style });
      } catch (err) {
        if (window.notifyCakra) window.notifyCakra("Maaf, gagal menyiapkan gambar. Coba lagi ya.");
      } finally {
        dlBtn.disabled = false; shBtn.disabled = false;
        dlBtn.textContent = origDl; shBtn.textContent = origSh;
      }
    }

    dlBtn.addEventListener("click", () => handleExport(false));
    shBtn.addEventListener("click", () => handleExport(true));

    async function openAlmet() {
      if (window.UMSfx) window.UMSfx.pop();
      if (!dlg.open) dlg.showModal();
      await ensureStudioAssets();
      render();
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
