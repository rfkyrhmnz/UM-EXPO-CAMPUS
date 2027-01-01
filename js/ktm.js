/* ==========================================================
   ktm.js — Generator KTM Virtual Calon Maba UM (Aman, Foto 1:1 + Cropper, NIM Acak)
   Terinspirasi tata letak ikonik KTM UM (foto 1:1 kiri atas, judul UM kanan atas,
   identitas tersusun kiri bawah, maskot Cakra kanan bawah tanpa tanda tangan pejabat,
   dan strip barcode putih bawah) dengan tema warna Deep Midnight + Emas senada web ini.
   Diproses 100% lokal di perangkat pengguna. Kartu simulasi penyemangat, bukan KTM resmi UM.
   ========================================================== */
(function () {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  const FAC_CODE = {
    fip: "01", fs: "02", fmipa: "03", feb: "04", ft: "05",
    fik: "06", fis: "07", fpsi: "08", fv: "09", fk: "10",
  };

  function facAccent(f) {
    if (!f) return { c1: "#1D4ED8", c2: "#0B3C8C", pillBg: "rgba(255,255,255,.16)", pillText: "#FFFFFF" };
    const raw = String(f.color || "").toUpperCase();
    if (raw === "#FFFFFF") {
      return { c1: "#2563EB", c2: "#1E40AF", pillBg: "#FAF9F6", pillText: "#0B1936" };
    }
    if (raw === "#FFF100") {
      return { c1: "#EAB308", c2: "#CA8A04", pillBg: "#FACC15", pillText: "#0B1936" };
    }
    return {
      c1: (f.bg && f.bg[0]) || f.color || "#1D4ED8",
      c2: (f.bg && f.bg[1]) || f.color || "#0B3C8C",
      pillBg: f.color || "#1D4ED8",
      pillText: f.light ? "#0B1936" : "#FFFFFF",
    };
  }

  /* 8 digit acak unik per pengguna (disimpan lokal agar tiap pengunjung beda otomatis tanpa tombol acak) */
  let sessionTail = "";
  function getUserNimTail() {
    if (sessionTail) return sessionTail;
    try {
      const saved = localStorage.getItem("um_expo_nim_tail_v1");
      if (saved && /^[1-9]\d{7}$/.test(saved)) {
        sessionTail = saved;
        return sessionTail;
      }
    } catch (e) {}
    let digits = "";
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
      const buf = new Uint32Array(8);
      window.crypto.getRandomValues(buf);
      for (let i = 0; i < 8; i++) {
        digits += String(i === 0 ? (1 + (buf[i] % 9)) : (buf[i] % 10));
      }
    } else {
      for (let i = 0; i < 8; i++) {
        digits += String(i === 0 ? (1 + Math.floor(Math.random() * 9)) : Math.floor(Math.random() * 10));
      }
    }
    sessionTail = digits;
    try { localStorage.setItem("um_expo_nim_tail_v1", digits); } catch (e) {}
    return sessionTail;
  }

  function makeUserNim(facId) {
    return `27${FAC_CODE[facId] || "05"}${getUserNimTail()}`;
  }

  function loadImg(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const im = new Image();
      if (/^https?:\/\//i.test(src) && !src.startsWith(location.origin)) im.crossOrigin = "anonymous";
      im.onload = () => resolve(im.naturalWidth > 0 ? im : null);
      im.onerror = () => resolve(null);
      im.src = src;
    });
  }

  function safeDrawImage(ctx, img, ...args) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    try { ctx.drawImage(img, ...args); } catch (e) {}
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

  function drawCover(ctx, img, x, y, w, h) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    const ir = img.naturalWidth / img.naturalHeight;
    const br = w / h;
    let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
    if (ir > br) {
      sw = sh * br;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = sw / br;
      sy = (img.naturalHeight - sh) * 0.25;
    }
    safeDrawImage(ctx, img, sx, sy, sw, sh, x, y, w, h);
  }

  function drawContain(ctx, img, x, y, w, h, pad = 0) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    const iw = w - pad * 2, ih = h - pad * 2;
    const sc = Math.min(iw / img.naturalWidth, ih / img.naturalHeight);
    const dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
    safeDrawImage(ctx, img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [""];
    const lines = [];
    let cur = words[0];
    for (let i = 1; i < words.length; i++) {
      const next = cur + " " + words[i];
      if (ctx.measureText(next).width <= maxW) {
        cur = next;
      } else {
        lines.push(cur);
        cur = words[i];
        if (lines.length >= maxLines - 1) {
          const rest = [cur, ...words.slice(i + 1)].join(" ");
          let cut = rest;
          while (cut.length > 3 && ctx.measureText(cut + "…").width > maxW) cut = cut.slice(0, -1);
          lines.push(cut === rest ? rest : cut + "…");
          return lines;
        }
      }
    }
    lines.push(cur);
    return lines;
  }

  function canvasToBlobSafe(canvas) {
    return new Promise((resolve) => {
      try {
        if (typeof canvas.toBlob === "function") {
          canvas.toBlob((b) => {
            if (b) return resolve(b);
            resolve(dataUrlToBlob(canvas));
          }, "image/png");
          return;
        }
      } catch (e) {}
      resolve(dataUrlToBlob(canvas));
    });
  }

  function dataUrlToBlob(canvas) {
    try {
      const parts = canvas.toDataURL("image/png").split(",");
      if (parts.length < 2) return null;
      const bin = atob(parts[1]);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new Blob([arr], { type: "image/png" });
    } catch (e) {
      return null;
    }
  }

  /* Gambar Kartu KTM Virtual (rasio 16:10, koordinat basis 1000x625)
     Terinspirasi struktur KTM UM (foto 1:1 kiri atas, header UM kanan atas, info tersusun kiri bawah,
     maskot Cakra kanan bawah tanpa tanda tangan pejabat, strip barcode putih di dasar kartu) */
  function drawKtmCard(ctx, ox, oy, w, h, st, assets) {
    const s = w / 1000;
    const acc = facAccent(st.fac);
    const barH = 122 * s;
    const bodyH = h - barH;

    ctx.save();
    ctx.translate(ox, oy);
    rrect(ctx, 0, 0, w, h, 34 * s);
    ctx.clip();

    /* 1. Latar Deep UM Midnight + lengkungan aksen warna fakultas yang elegan */
    const bg = ctx.createLinearGradient(0, 0, w, bodyH);
    bg.addColorStop(0, "#07142E");
    bg.addColorStop(0.58, "#0D2350");
    bg.addColorStop(1, "#07142E");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, bodyH);

    /* Kurva gelombang halus warna fakultas (senada nuansa modern web, jelas beda dari cyan KTM asli) */
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.56, 0);
    ctx.bezierCurveTo(w * 0.72, bodyH * 0.28, w * 0.50, bodyH * 0.78, w * 0.64, bodyH);
    ctx.lineTo(w, bodyH);
    ctx.lineTo(w, 0);
    ctx.closePath();
    const waveG = ctx.createLinearGradient(w * 0.52, 0, w, bodyH);
    waveG.addColorStop(0, acc.c1);
    waveG.addColorStop(1, acc.c2);
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = waveG;
    ctx.fill();
    ctx.restore();

    /* Watermark UM besar sangat lembut di area kanan tengah */
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
    ctx.font = `800 ${196 * s}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText("UM", w - 34 * s, bodyH * 0.44);
    ctx.restore();

    /* Garis tepi aksen fakultas kiri atas */
    ctx.fillStyle = acc.c1;
    ctx.fillRect(0, 0, 12 * s, bodyH);

    /* 2. KIRI ATAS: Foto strictly 1:1 (Persegi) */
    const px = 42 * s, py = 36 * s, pSize = 236 * s;
    ctx.save();
    rrect(ctx, px, py, pSize, pSize, 18 * s);
    const pbg = ctx.createLinearGradient(px, py, px + pSize, py + pSize);
    pbg.addColorStop(0, acc.c1);
    pbg.addColorStop(1, acc.c2);
    ctx.fillStyle = pbg;
    ctx.fill();
    ctx.clip();

    ctx.fillStyle = "rgba(7, 20, 46, 0.14)";
    ctx.fillRect(px, py, pSize, pSize);

    if (st.photoMode === "custom" && assets.userPhoto) {
      drawCover(ctx, assets.userPhoto, px, py, pSize, pSize);
    } else if (assets.mascot) {
      const glow = ctx.createRadialGradient(px + pSize / 2, py + pSize * 0.5, 10 * s, px + pSize / 2, py + pSize * 0.5, pSize * 0.65);
      glow.addColorStop(0, "rgba(255, 255, 255, 0.34)");
      glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(px, py, pSize, pSize);
      drawContain(ctx, assets.mascot, px, py, pSize, pSize, 14 * s);
    }
    ctx.restore();

    rrect(ctx, px, py, pSize, pSize, 18 * s);
    ctx.lineWidth = 3 * s;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.stroke();

    /* 3. KANAN ATAS: Lambang UM + Judul Emas UNIVERSITAS NEGERI MALANG + Label Simulasi Jujur */
    const hx = px + pSize + 30 * s;
    const hy = py + 4 * s;
    const logoD = 76 * s;
    ctx.save();
    ctx.fillStyle = "#FAF9F6";
    ctx.beginPath();
    ctx.arc(hx + logoD / 2, hy + logoD / 2, logoD / 2, 0, Math.PI * 2);
    ctx.fill();
    if (assets.emblem) drawContain(ctx, assets.emblem, hx + 6 * s, hy + 6 * s, logoD - 12 * s, logoD - 12 * s, 0);
    ctx.restore();

    const tx = hx + logoD + 18 * s;
    const tw = w - tx - 34 * s;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#FFC83D";
    ctx.font = `800 ${32 * s}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
    ctx.fillText("UNIVERSITAS NEGERI MALANG", tx, hy + 2 * s, tw);

    ctx.fillStyle = "rgba(232, 240, 255, 0.88)";
    ctx.font = `600 ${17 * s}px 'DM Sans', system-ui, sans-serif`;
    ctx.fillText("um-expo-campus.vercel.app · Calon Mahasiswa Baru", tx, hy + 42 * s, tw);

    /* Pill CALON MABA 2027 */
    const badgeY = hy + 78 * s;
    const bTxt = "CALON MABA 2027";
    ctx.font = `800 ${14.5 * s}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
    const bw = Math.min(tw, ctx.measureText(bTxt).width + 28 * s);
    rrect(ctx, tx, badgeY, bw, 32 * s, 16 * s);
    ctx.fillStyle = "rgba(255, 200, 61, 0.16)";
    ctx.fill();
    ctx.lineWidth = 1.5 * s;
    ctx.strokeStyle = "rgba(255, 200, 61, 0.72)";
    ctx.stroke();
    ctx.fillStyle = "#FFD15C";
    ctx.textBaseline = "middle";
    ctx.fillText(bTxt, tx + 14 * s, badgeY + 16 * s);

    /* Garis pembatas tipis di bawah header kanan */
    ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    ctx.fillRect(hx, py + 132 * s, w - hx - 34 * s, 1.5 * s);

    /* 4. KIRI BAWAH (persis di bawah foto 1:1): Identitas Tersusun Rapi (Nama, NIM Acak, Prodi, Fakultas) */
    const ix = px;
    const iy = py + pSize + 22 * s;
    const iw = 602 * s;

    const displayName = ((st.name || "").trim() || "CALON MABA UM").toUpperCase();
    let nameSize = 34 * s;
    ctx.font = `800 ${nameSize}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
    while (ctx.measureText(displayName).width > iw && nameSize > 21 * s) {
      nameSize -= 1.5 * s;
      ctx.font = `800 ${nameSize}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(displayName, ix, iy);

    ctx.fillStyle = "#FFD15C";
    ctx.font = `700 ${26 * s}px 'Courier New', monospace`;
    ctx.fillText(st.nim, ix, iy + 43 * s);

    ctx.fillStyle = "#F1F5F9";
    ctx.font = `700 ${23 * s}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
    const pLines = wrapLines(ctx, st.prodiName, iw, 2);
    pLines.forEach((ln, idx) => ctx.fillText(ln, ix, iy + (79 + idx * 28) * s));

    /* Pill Singkatan + Nama Fakultas */
    const facY = iy + (pLines.length > 1 ? 142 : 116) * s;
    const facTxt = `${st.fac.short} · ${st.fac.name}`;
    ctx.font = `800 ${16.5 * s}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
    let fDisp = facTxt;
    while (fDisp.length > 8 && ctx.measureText(fDisp).width > iw - 30 * s) fDisp = fDisp.slice(0, -2) + "…";
    const fpw = Math.min(iw, ctx.measureText(fDisp).width + 28 * s);
    rrect(ctx, ix, facY, fpw, 34 * s, 17 * s);
    ctx.fillStyle = acc.pillBg;
    ctx.fill();
    ctx.fillStyle = acc.pillText;
    ctx.textBaseline = "middle";
    ctx.fillText(fDisp, ix + 14 * s, facY + 17 * s);

    /* 5. KANAN BAWAH: Maskot Cakra Fakultas & Penanda Fun (BUKAN tanda tangan Wakil Rektor!) */
    const rx = w - 266 * s, ry = py + 150 * s, rw = 232 * s, rh = bodyH - ry - 18 * s;
    rrect(ctx, rx, ry, rw, rh, 20 * s);
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fill();
    ctx.lineWidth = 1.4 * s;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.stroke();

    const mascotCheer = assets.mascot || assets.cakra;
    if (mascotCheer) {
      drawContain(ctx, mascotCheer, rx + 20 * s, ry + 12 * s, rw - 40 * s, rh - 70 * s, 0);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#FFD15C";
    ctx.font = `800 ${15.5 * s}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
    ctx.fillText(`TIM ${st.fac.short} UM`, rx + rw / 2, ry + rh - 52 * s);
    ctx.fillStyle = "rgba(226, 236, 255, 0.78)";
    ctx.font = `600 ${13 * s}px 'DM Sans', system-ui, sans-serif`;
    ctx.fillText("Calon Maba 2027", rx + rw / 2, ry + rh - 30 * s);

    /* 6. STRIP BARCODE OFF-WHITE DI DASAR KARTU (Ikonik & Jelas Berlabel Simulasi) */
    ctx.fillStyle = "#FAF9F6";
    ctx.fillRect(0, bodyH, w, barH);
    ctx.fillStyle = "#FFC83D";
    ctx.fillRect(0, bodyH, w, 4 * s);

    /* Barcode dekoratif tebal & rapi di tengah */
    const bTotalW = 620 * s;
    const bStartX = (w - bTotalW) / 2;
    const bTop = bodyH + 16 * s;
    const bHeight = 62 * s;
    let cx = bStartX;
    ctx.fillStyle = "#0B1936";
    let step = 0;
    while (cx < bStartX + bTotalW - 6 * s) {
      const code = st.nim.charCodeAt(step % st.nim.length) + step * 11;
      const bw2 = ((code % 4) + 1.4) * 2.5 * s;
      const gap = ((code % 3) + 1.1) * 2.4 * s;
      if (cx + bw2 <= bStartX + bTotalW) ctx.fillRect(cx, bTop, bw2, bHeight);
      cx += bw2 + gap;
      step += 1;
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#475569";
    ctx.font = `700 ${14.5 * s}px 'DM Sans', system-ui, sans-serif`;
    ctx.fillText("KARTU VIRTUAL CALON MAHASISWA UM 2027 · UM-EXPO-CAMPUS.VERCEL.APP", w / 2, bodyH + 88 * s);

    /* Border tipis luar kartu */
    rrect(ctx, 1 * s, 1 * s, w - 2 * s, h - 2 * s, 34 * s);
    ctx.lineWidth = 2 * s;
    ctx.strokeStyle = "rgba(11, 25, 54, 0.22)";
    ctx.stroke();

    ctx.restore();
  }

  async function renderExportCanvas(st, safeFallbackOnly) {
    const sa = window.STORY_ASSETS || {};
    const isHttp = location.protocol === "http:" || location.protocol === "https:";
    const fontsReady = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
    const allowLocalFiles = !safeFallbackOnly && isHttp;

    const [emblem, tlu, mascot, cakra, qr, campus, userPhoto] = await Promise.all([
      loadImg(sa.emblem || (allowLocalFiles ? "assets/img/logo-um.png" : "")),
      loadImg(sa.brand || (allowLocalFiles ? "assets/img/logo-um-tlu.png" : "")),
      loadImg(allowLocalFiles && st.fac && st.fac.mascot ? st.fac.mascot : (sa.cakra || "")),
      loadImg(sa.cakra || (allowLocalFiles ? "assets/img/cakra-wave.webp" : "")),
      loadImg(sa.qr || (allowLocalFiles ? "assets/img/qr-um-expo.png" : "")),
      allowLocalFiles ? loadImg("assets/img/kampus-udara.jpg") : Promise.resolve(null),
      st.photoMode === "custom" && st.userPhotoUrl ? loadImg(st.userPhotoUrl) : Promise.resolve(null),
    ]);
    await fontsReady;

    const assets = { emblem, tlu, mascot: mascot || cakra, cakra, qr, campus, userPhoto };
    const acc = facAccent(st.fac);

    if (st.format === "card") {
      const c = document.createElement("canvas");
      c.width = 1600;
      c.height = 1000;
      const ctx = c.getContext("2d");
      drawKtmCard(ctx, 0, 0, 1600, 1000, st, assets);
      return c;
    }

    /* Mode Poster Story 9:16 (1080x1920) — Seragam dengan tema web sekarang */
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1920;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#07142E";
    ctx.fillRect(0, 0, 1080, 1920);

    if (campus) {
      ctx.save();
      ctx.globalAlpha = 0.26;
      drawCover(ctx, campus, 0, 0, 1080, 1920);
      ctx.restore();
    }

    const scrim = ctx.createLinearGradient(0, 0, 0, 1920);
    scrim.addColorStop(0, "rgba(6, 18, 44, 0.88)");
    scrim.addColorStop(0.42, "rgba(7, 20, 46, 0.78)");
    scrim.addColorStop(1, "rgba(4, 12, 30, 0.96)");
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, 1080, 1920);

    /* Header atas Story (2 Logo UM bersih tanpa teks berlebih, senada Intro & Hero) */
    rrect(ctx, 412, 108, 256, 74, 37);
    ctx.fillStyle = "#FAF9F6";
    ctx.fill();
    if (emblem) drawContain(ctx, emblem, 442, 120, 50, 50, 0);
    ctx.fillStyle = "rgba(11, 25, 54, 0.2)";
    ctx.fillRect(512, 126, 2, 38);
    if (tlu) drawContain(ctx, tlu, 532, 121, 100, 48, 0);

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#FFC83D";
    ctx.font = "800 25px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("TARGET KULIAH 2027", 540, 218);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 66px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("Calon Maba UM!", 540, 260);

    ctx.fillStyle = "rgba(226, 236, 255, 0.86)";
    ctx.font = "500 27px 'DM Sans', system-ui, sans-serif";
    ctx.fillText("Bismillah keterima di Universitas Negeri Malang!", 540, 344);

    /* Kartu KTM Utama di Tengah */
    const kw = 948, kh = Math.round(kw * 0.625);
    const kx = (1080 - kw) / 2, ky = 434;
    ctx.save();
    ctx.shadowColor = "rgba(2, 8, 24, 0.62)";
    ctx.shadowBlur = 48;
    ctx.shadowOffsetY = 24;
    rrect(ctx, kx, ky, kw, kh, 32);
    ctx.fillStyle = "#07142E";
    ctx.fill();
    ctx.restore();
    drawKtmCard(ctx, kx, ky, kw, kh, st, assets);

    /* Kotak Penyemangat + Maskot Cakra di Bawah Kartu */
    const my = ky + kh + 54;
    rrect(ctx, 66, my, 948, 244, 26);
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.stroke();

    if (assets.mascot) drawContain(ctx, assets.mascot, 92, my + 22, 186, 198, 4);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#FFC83D";
    ctx.font = "800 23px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(`TIM ${st.fac.short} · ${st.fac.name.toUpperCase()}`, 300, my + 40, 680);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 31px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    const quote = `Doain ya, semoga 2027 lolos prodi ${st.prodiName} di Universitas Negeri Malang!`;
    const qLines = wrapLines(ctx, quote, 680, 3);
    qLines.forEach((ln, idx) => ctx.fillText(ln, 300, my + 82 + idx * 42));

    /* Footer QR Off-White Bersih */
    const qy = 1418;
    rrect(ctx, 66, qy, 948, 350, 28);
    ctx.fillStyle = "#FAF9F6";
    ctx.fill();

    if (qr) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      safeDrawImage(ctx, qr, 108, qy + 44, 240, 240);
      ctx.restore();
    }
    ctx.fillStyle = "#0B1936";
    ctx.font = "800 18px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SCAN BUAT BIKIN KTM", 228, qy + 298);

    ctx.textAlign = "left";
    ctx.fillStyle = "#0B3C8C";
    ctx.font = "800 21px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("YUK KULIAH DI UNIVERSITAS NEGERI MALANG", 386, qy + 50);

    ctx.fillStyle = "#0B1936";
    ctx.font = "800 40px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("Mau bikin KTM versi kamu?", 386, qy + 86);

    ctx.fillStyle = "#475569";
    ctx.font = "500 24px 'DM Sans', system-ui, sans-serif";
    const subLines = wrapLines(ctx, "Yuk kenalan sama 80 prodi UM, coba quiz jurusan, cek UKT, sampai bikin KTM Calon Maba 2027 di:", 590, 2);
    subLines.forEach((ln, idx) => ctx.fillText(ln, 386, qy + 146 + idx * 34));

    rrect(ctx, 386, qy + 232, 434, 56, 28);
    ctx.fillStyle = "#07142E";
    ctx.fill();
    ctx.fillStyle = "#FFC83D";
    ctx.font = "800 24px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("um-expo-campus.vercel.app", 386 + 217, qy + 260);

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(226, 236, 255, 0.74)";
    ctx.font = "500 21px 'DM Sans', system-ui, sans-serif";
    ctx.fillText("Kartu Virtual Calon Maba UM 2027 · um-expo-campus.vercel.app", 540, 1824);

    return c;
  }

  function initKtm() {
    const teaser = $("#ktm-teaser");
    const dlg = $("#ktm-dialog");
    if (!teaser || !dlg || typeof FACULTIES === "undefined" || !FACULTIES.length) return;

    const facMap = new Map(FACULTIES.map((f) => [f.id, f]));
    const defaultFac = facMap.get("ft") || FACULTIES[0];
    const defaultProdi = defaultFac.prodi.find((p) => p.id === "s1-teknik-informatika") || defaultFac.prodi[0];
    const fmtProdiLbl = (p) => (p ? `${p.lvl} ${p.n}` : "S1 Teknik Informatika");

    const state = {
      name: "",
      fac: defaultFac,
      prodiName: fmtProdiLbl(defaultProdi),
      photoMode: "cakra",
      rawPhotoImg: null,
      rawPhotoName: "",
      userPhotoUrl: "",
      format: "card",
      nim: makeUserNim(defaultFac.id),
      exporting: false,
      cropping: false,
      crop: { zoom: 1, x: 0, y: 0 },
    };

    /* 1. Render Teaser Banner Rapi di Bawah Quiz */
    teaser.innerHTML = `
      <div class="ktm-teaser__inner">
        <div class="ktm-teaser__copy">
          <h3>Yuk Bikin KTM Virtual Calon Maba UM 2027!</h3>
          <p>Tulis namamu, pilih jurusan yang kamu incar di UM, lalu pasang fotomu atau maskot Cakra fakultas. Pas banget buat penyemangat masuk UM dan dibagikan ke Story!</p>
          <div class="ktm-teaser__actions">
            <button type="button" class="btn btn--accent" data-open-ktm>Bikin KTM Sekarang →</button>
          </div>
        </div>
        <div class="ktm-teaser__mini" aria-hidden="true" data-open-ktm>
          <div class="ktm-mini-card">
            <div class="ktm-mini-card__body">
              <div class="ktm-mini-card__top">
                <div class="ktm-mini-card__ava">
                  <img src="assets/img/mascot-ft.png" alt="" width="54" height="54" loading="lazy">
                </div>
                <div class="ktm-mini-card__hdr">
                  <span class="ktm-mini-card__emblem"><img src="assets/img/logo-um.png" alt="" width="18" height="18"></span>
                  <div>
                    <strong>UNIVERSITAS NEGERI MALANG</strong>
                    <small>CALON MABA 2027</small>
                  </div>
                </div>
              </div>
              <div class="ktm-mini-card__bot">
                <div class="ktm-mini-card__info">
                  <strong id="ktm-teaser-name">${esc(((window.UMVisitor && window.UMVisitor.get()) || "NAMAMU DI SINI").toUpperCase())}</strong>
                  <code>${esc(state.nim)}</code>
                  <span>S1 Teknik Informatika</span>
                  <em>FT · Fakultas Teknik</em>
                </div>
              </div>
            </div>
            <div class="ktm-mini-card__bar">
              <span></span>
            </div>
          </div>
        </div>
      </div>
    `;

    /* 2. Build Modal Dialog + Inline 1:1 Interactive Cropper */
    function buildDialog() {
      const facOpts = FACULTIES.map((f) => `<option value="${esc(f.id)}">${esc(f.short)} · ${esc(f.name)}</option>`).join("");
      dlg.innerHTML = `
        <div class="ktm-dlg__head">
          <div>
            <h3 id="ktm-dialog-title">KTM Virtual Calon Maba UM</h3>
            <p class="ktm-dlg__sub">Coba bikin kartu calon maba UM 2027 versimu sendiri</p>
          </div>
          <button type="button" class="dlg__close" data-ktm-close aria-label="Tutup generator KTM">✕</button>
        </div>
        <div class="ktm-dlg__body">
          <div class="ktm-grid">
            <div class="ktm-stage">
              <!-- Panel Cropper 1:1 Interaktif (muncul saat pengguna memasukkan foto sendiri) -->
              <div class="ktm-cropper" id="ktm-cropper" hidden>
                <div class="ktm-cropper__head">
                  <strong>Sesuaikan Foto 1:1</strong>
                  <span>Geser foto &amp; atur zoom biar wajah pas di tengah</span>
                </div>
                <div class="ktm-cropper__box" id="ktm-crop-box">
                  <canvas id="ktm-crop-canvas" width="480" height="480" aria-label="Area pemotongan foto 1 banding 1"></canvas>
                  <div class="ktm-cropper__grid" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
                </div>
                <div class="ktm-cropper__ctrl">
                  <label for="ktm-crop-zoom">Zoom</label>
                  <input type="range" id="ktm-crop-zoom" min="1" max="3" step="0.02" value="1">
                  <button type="button" class="ktm-mini-btn" id="ktm-crop-reset">Reset</button>
                </div>
                <div class="ktm-cropper__actions">
                  <button type="button" class="btn btn--accent" id="ktm-crop-apply">Pakai Foto Ini</button>
                  <button type="button" class="btn btn--secondary" id="ktm-crop-cancel">Batal</button>
                </div>
              </div>

              <!-- Live Preview Kartu KTM (Rasio 16:10, Foto Strictly 1:1) -->
              <div class="ktm-preview-wrap" id="ktm-preview-wrap">
                <div class="ktm-card" id="ktm-card">
                  <span class="ktm-card__sheen" aria-hidden="true"></span>
                  <div class="ktm-card__surface">
                    <span class="ktm-card__wm" aria-hidden="true">UM</span>
                    <div class="ktm-card__top">
                      <div class="ktm-card__photo" id="ktm-photo-box">
                        <img id="ktm-photo-img" src="assets/img/mascot-ft.png" alt="Avatar 1:1 KTM Virtual">
                      </div>
                      <div class="ktm-card__hdr">
                        <div class="ktm-card__hdr-row">
                          <span class="ktm-card__emblem">
                            <img src="assets/img/logo-um.png" alt="Lambang UM" width="28" height="28">
                          </span>
                          <div class="ktm-card__titles">
                            <strong>UNIVERSITAS NEGERI MALANG</strong>
                            <span>um-expo-campus.vercel.app · Calon Mahasiswa Baru</span>
                          </div>
                        </div>
                        <span class="ktm-card__pill">CALON MABA 2027</span>
                      </div>
                    </div>

                    <div class="ktm-card__bottom">
                      <div class="ktm-card__ident">
                        <div class="ktm-name" id="ktm-preview-name">CALON MABA UM</div>
                        <code class="ktm-nim-code" id="ktm-nim"></code>
                        <strong class="ktm-prodi-txt" id="ktm-preview-prodi"></strong>
                        <span class="ktm-fac-pill" id="ktm-preview-fac"></span>
                      </div>
                      <div class="ktm-card__mascot-box">
                        <img id="ktm-cheer-img" src="assets/img/mascot-ft.png" alt="Maskot Cakra Fakultas">
                        <strong id="ktm-cheer-tag">TIM FT UM</strong>
                        <span>Calon Maba 2027</span>
                      </div>
                    </div>
                  </div>
                  <div class="ktm-card__bar">
                    <span class="ktm-barcode" aria-hidden="true"></span>
                    <span class="ktm-card__disc">KARTU VIRTUAL CALON MAHASISWA UM 2027 · UM-EXPO-CAMPUS.VERCEL.APP</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="ktm-form">
              <div class="ktm-field">
                <label for="ktm-name">Nama di Kartu</label>
                <input type="text" id="ktm-name" class="input" maxlength="28" autocomplete="name" placeholder="Contoh: Rifky Pratama">
              </div>

              <div class="ktm-field">
                <label for="ktm-fac">Fakultas</label>
                <select id="ktm-fac" class="input">${facOpts}</select>
              </div>

              <div class="ktm-field">
                <label for="ktm-prodi">Program Studi Incaran</label>
                <select id="ktm-prodi" class="input"></select>
              </div>

              <div class="ktm-field">
                <span class="ktm-lbl">Foto di Kartu (1:1)</span>
                <div class="ktm-seg" role="group" aria-label="Pilih sumber foto kartu">
                  <button type="button" class="ktm-seg__btn is-active" data-ktm-photo="cakra">Maskot Cakra</button>
                  <button type="button" class="ktm-seg__btn" data-ktm-photo="custom">Foto Sendiri</button>
                </div>
                <input type="file" id="ktm-file" accept="image/*" hidden>
                <div class="ktm-upload-row" id="ktm-upload-row" hidden>
                  <button type="button" class="btn btn--secondary ktm-upload-btn" id="ktm-pick-btn">Pilih Foto</button>
                  <button type="button" class="btn btn--secondary ktm-upload-btn" id="ktm-recrop-btn" hidden>Atur Crop 1:1</button>
                  <span class="ktm-upload-note" id="ktm-upload-note">Siap diatur crop 1:1</span>
                </div>
              </div>

              <div class="ktm-field">
                <span class="ktm-lbl">Format Unduhan PNG</span>
                <div class="ktm-seg" role="group" aria-label="Pilih format gambar unduhan">
                  <button type="button" class="ktm-seg__btn is-active" data-ktm-fmt="card">Kartu KTM (16:10)</button>
                  <button type="button" class="ktm-seg__btn" data-ktm-fmt="story">Poster Story (9:16)</button>
                </div>
              </div>

              <div class="ktm-actions">
                <button type="button" class="btn btn--accent" id="ktm-download">Unduh PNG</button>
                <button type="button" class="btn btn--secondary" id="ktm-share">Bagikan</button>
              </div>
              <p class="offline-lock-note" id="ktm-offline-note" hidden>Mode offline: kamu tetap bisa cek preview KTM, tapi Unduh PNG &amp; Bagikan aktif lagi saat terhubung internet.</p>
              <p class="ktm-privacy">Fotomu diproses langsung di perangkatmu dan tidak dikirim ke server mana pun.</p>
            </div>
          </div>
        </div>
      `;

      const nameIn = $("#ktm-name", dlg);
      const facSel = $("#ktm-fac", dlg);
      const prodiSel = $("#ktm-prodi", dlg);
      const fileIn = $("#ktm-file", dlg);
      const uploadRow = $("#ktm-upload-row", dlg);
      const pickBtn = $("#ktm-pick-btn", dlg);
      const recropBtn = $("#ktm-recrop-btn", dlg);
      const uploadNote = $("#ktm-upload-note", dlg);
      const cardEl = $("#ktm-card", dlg);
      const previewWrap = $("#ktm-preview-wrap", dlg);
      const cropperEl = $("#ktm-cropper", dlg);
      const cropCanvas = $("#ktm-crop-canvas", dlg);
      const cropZoom = $("#ktm-crop-zoom", dlg);
      const cropReset = $("#ktm-crop-reset", dlg);
      const cropApply = $("#ktm-crop-apply", dlg);
      const cropCancel = $("#ktm-crop-cancel", dlg);
      const dlBtn = $("#ktm-download", dlg);
      const shBtn = $("#ktm-share", dlg);
      const offNote = $("#ktm-offline-note", dlg);

      function syncKtmOffline() {
        const off = !!(window.UMOffline && window.UMOffline.isOffline());
        if (dlBtn && !state.exporting) {
          dlBtn.classList.toggle("is-offline-locked", off);
          dlBtn.setAttribute("aria-disabled", String(off));
          dlBtn.textContent = off ? "🔒 Unduh PNG (Online)" : "Unduh PNG";
        }
        if (shBtn && !state.exporting) {
          shBtn.classList.toggle("is-offline-locked", off);
          shBtn.setAttribute("aria-disabled", String(off));
          shBtn.textContent = off ? "🔒 Bagikan (Online)" : "Bagikan";
        }
        if (offNote) offNote.hidden = !off;
      }
      syncKtmOffline();
      window.addEventListener("um:net-change", syncKtmOffline);

      /* --- Logika Cropper 1:1 Presisi --- */
      function clampCrop() {
        const img = state.rawPhotoImg;
        if (!img) return;
        const size = 480;
        const baseScale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
        const sc = baseScale * state.crop.zoom;
        const dw = img.naturalWidth * sc;
        const dh = img.naturalHeight * sc;
        const maxX = Math.max(0, (dw - size) / 2);
        const maxY = Math.max(0, (dh - size) / 2);
        state.crop.x = Math.max(-maxX, Math.min(maxX, state.crop.x));
        state.crop.y = Math.max(-maxY, Math.min(maxY, state.crop.y));
      }

      function drawCropPreview() {
        const img = state.rawPhotoImg;
        if (!img || !cropCanvas) return;
        clampCrop();
        const size = 480;
        const ctx = cropCanvas.getContext("2d");
        ctx.clearRect(0, 0, size, size);
        ctx.fillStyle = "#07142E";
        ctx.fillRect(0, 0, size, size);
        const baseScale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
        const sc = baseScale * state.crop.zoom;
        const dw = img.naturalWidth * sc;
        const dh = img.naturalHeight * sc;
        const dx = (size - dw) / 2 + state.crop.x;
        const dy = (size - dh) / 2 + state.crop.y;
        safeDrawImage(ctx, img, dx, dy, dw, dh);
      }

      function openCropper(img, resetPos) {
        state.rawPhotoImg = img;
        state.cropping = true;
        if (resetPos) {
          state.crop = { zoom: 1, x: 0, y: 0 };
          cropZoom.value = "1";
        } else {
          cropZoom.value = String(state.crop.zoom);
        }
        previewWrap.hidden = true;
        cropperEl.hidden = false;
        drawCropPreview();
      }

      function closeCropper() {
        state.cropping = false;
        cropperEl.hidden = true;
        previewWrap.hidden = false;
      }

      function commitCrop() {
        const img = state.rawPhotoImg;
        if (!img) { closeCropper(); return; }
        clampCrop();
        const out = document.createElement("canvas");
        const outSize = 600;
        out.width = outSize;
        out.height = outSize;
        const ctx = out.getContext("2d");
        ctx.fillStyle = "#07142E";
        ctx.fillRect(0, 0, outSize, outSize);
        const ratio = outSize / 480;
        const baseScale = Math.max(480 / img.naturalWidth, 480 / img.naturalHeight);
        const sc = baseScale * state.crop.zoom * ratio;
        const dw = img.naturalWidth * sc;
        const dh = img.naturalHeight * sc;
        const dx = (outSize - dw) / 2 + state.crop.x * ratio;
        const dy = (outSize - dh) / 2 + state.crop.y * ratio;
        safeDrawImage(ctx, img, dx, dy, dw, dh);
        try {
          state.userPhotoUrl = out.toDataURL("image/jpeg", 0.92);
        } catch (e) {
          state.userPhotoUrl = "";
        }
        state.photoMode = state.userPhotoUrl ? "custom" : "cakra";
        pickBtn.textContent = "Ganti Foto";
        recropBtn.hidden = !state.rawPhotoImg;
        uploadNote.textContent = state.rawPhotoName
          ? (state.rawPhotoName.length > 20 ? state.rawPhotoName.slice(0, 17) + "…" : state.rawPhotoName)
          : "Crop 1:1 siap dipakai";
        closeCropper();
        syncCard();
        if (window.UMSfx) window.UMSfx.star();
      }

      /* Pointer drag pada area cropper (mendukung mouse & sentuhan jari HP) */
      let dragging = false, startPx = 0, startPy = 0, startCx = 0, startCy = 0;
      cropCanvas.addEventListener("pointerdown", (e) => {
        if (!state.rawPhotoImg) return;
        dragging = true;
        startPx = e.clientX;
        startPy = e.clientY;
        startCx = state.crop.x;
        startCy = state.crop.y;
        try { cropCanvas.setPointerCapture(e.pointerId); } catch (err) {}
      });
      cropCanvas.addEventListener("pointermove", (e) => {
        if (!dragging || !state.rawPhotoImg) return;
        const rect = cropCanvas.getBoundingClientRect();
        const scale = 480 / Math.max(1, rect.width);
        state.crop.x = startCx + (e.clientX - startPx) * scale;
        state.crop.y = startCy + (e.clientY - startPy) * scale;
        drawCropPreview();
      });
      const stopDrag = (e) => {
        if (!dragging) return;
        dragging = false;
        try { cropCanvas.releasePointerCapture(e.pointerId); } catch (err) {}
      };
      cropCanvas.addEventListener("pointerup", stopDrag);
      cropCanvas.addEventListener("pointercancel", stopDrag);

      cropZoom.addEventListener("input", () => {
        state.crop.zoom = parseFloat(cropZoom.value) || 1;
        drawCropPreview();
      });
      cropReset.addEventListener("click", () => {
        state.crop = { zoom: 1, x: 0, y: 0 };
        cropZoom.value = "1";
        drawCropPreview();
      });
      cropApply.addEventListener("click", commitCrop);
      cropCancel.addEventListener("click", () => {
        closeCropper();
        if (!state.userPhotoUrl) state.photoMode = "cakra";
        syncCard();
      });

      function fillProdi(keepName) {
        prodiSel.innerHTML = state.fac.prodi.map((p) => {
          const full = fmtProdiLbl(p);
          return `<option value="${esc(full)}">${esc(full)}</option>`;
        }).join("");
        const normKeep = String(keepName || "").trim().toLowerCase();
        const match = normKeep && state.fac.prodi.find((p) =>
          p.id === normKeep ||
          p.n.toLowerCase() === normKeep ||
          fmtProdiLbl(p).toLowerCase() === normKeep
        );
        const pick = match || (state.fac.id === "ft" ? state.fac.prodi.find((p) => p.id === "s1-teknik-informatika") : null) || state.fac.prodi[0];
        state.prodiName = pick ? fmtProdiLbl(pick) : "";
        prodiSel.value = state.prodiName;
      }

      function syncCard() {
        const acc = facAccent(state.fac);
        cardEl.style.setProperty("--kc1", acc.c1);
        cardEl.style.setProperty("--kc2", acc.c2);
        cardEl.style.setProperty("--kpbg", acc.pillBg);
        cardEl.style.setProperty("--kptxt", acc.pillText);

        $("#ktm-nim", dlg).textContent = state.nim;
        $("#ktm-preview-name", dlg).textContent = ((state.name || "").trim() || "CALON MABA UM").toUpperCase();
        $("#ktm-preview-prodi", dlg).textContent = state.prodiName;
        $("#ktm-preview-fac", dlg).textContent = `${state.fac.short} · ${state.fac.name}`;

        const mascotSrc = state.fac.mascot || "assets/img/cakra-welcome.webp";
        const cheerImg = $("#ktm-cheer-img", dlg);
        cheerImg.src = mascotSrc;
        cheerImg.alt = `Maskot Cakra ${state.fac.name}`;
        $("#ktm-cheer-tag", dlg).textContent = `TIM ${state.fac.short} UM`;

        const photoBox = $("#ktm-photo-box", dlg);
        const photoImg = $("#ktm-photo-img", dlg);
        if (state.photoMode === "custom" && state.userPhotoUrl) {
          photoBox.classList.add("is-custom");
          photoImg.src = state.userPhotoUrl;
          photoImg.alt = "Foto 1:1 pilihan pengguna";
        } else {
          photoBox.classList.remove("is-custom");
          photoImg.src = mascotSrc;
          photoImg.alt = `Maskot Cakra ${state.fac.name}`;
        }

        dlg.querySelectorAll("[data-ktm-photo]").forEach((b) => {
          b.classList.toggle("is-active", b.dataset.ktmPhoto === state.photoMode);
        });
        uploadRow.hidden = state.photoMode !== "custom";
        recropBtn.hidden = !(state.photoMode === "custom" && state.rawPhotoImg);
        dlg.querySelectorAll("[data-ktm-fmt]").forEach((b) => {
          b.classList.toggle("is-active", b.dataset.ktmFmt === state.format);
        });
      }

      nameIn.addEventListener("input", () => {
        state.name = nameIn.value;
        if (window.UMVisitor) window.UMVisitor.set(state.name, "ktm");
        syncCard();
      });
      facSel.addEventListener("change", () => {
        const next = facMap.get(facSel.value);
        if (!next) return;
        state.fac = next;
        state.nim = makeUserNim(next.id);
        fillProdi(null);
        syncCard();
        if (window.UMSfx) window.UMSfx.fac(next.id);
      });
      prodiSel.addEventListener("change", () => {
        state.prodiName = prodiSel.value;
        syncCard();
        if (window.UMSfx) window.UMSfx.pop();
      });

      dlg.addEventListener("click", (e) => {
        if (e.target.closest("[data-ktm-close]")) {
          closeCropper();
          if (window.UMSfx) window.UMSfx.pop();
          dlg.close();
          return;
        }
        const phBtn = e.target.closest("[data-ktm-photo]");
        if (phBtn) {
          const mode = phBtn.dataset.ktmPhoto;
          state.photoMode = mode;
          if (mode === "cakra") closeCropper();
          if (window.UMSfx) window.UMSfx.pop();
          syncCard();
          return;
        }
        const fmtBtn = e.target.closest("[data-ktm-fmt]");
        if (fmtBtn) {
          state.format = fmtBtn.dataset.ktmFmt;
          if (window.UMSfx) window.UMSfx.pop();
          syncCard();
        }
      });

      pickBtn.addEventListener("click", () => {
        fileIn.value = "";
        fileIn.click();
      });
      recropBtn.addEventListener("click", () => {
        if (state.rawPhotoImg) openCropper(state.rawPhotoImg, false);
      });
      fileIn.addEventListener("change", () => {
        const f = fileIn.files && fileIn.files[0];
        if (!f) return;
        state.rawPhotoName = f.name || "foto";
        const reader = new FileReader();
        reader.onload = () => {
          const im = new Image();
          im.onload = () => {
            if (!im.naturalWidth || !im.naturalHeight) {
              if (window.notifyCakra) window.notifyCakra("Format foto belum didukung, coba pakai JPG atau PNG ya!");
              return;
            }
            openCropper(im, true);
          };
          im.onerror = () => {
            if (window.notifyCakra) window.notifyCakra("Gagal membaca foto. Coba pilih foto JPG/PNG lain ya!");
          };
          im.src = String(reader.result || "");
        };
        reader.onerror = () => {
          if (window.notifyCakra) window.notifyCakra("Gagal membuka file foto dari perangkat.");
        };
        reader.readAsDataURL(f);
      });

      /* 3D Tilt halus di desktop */
      if (!reducedMotion() && matchMedia("(hover: hover) and (pointer: fine)").matches) {
        cardEl.addEventListener("pointermove", (e) => {
          const r = cardEl.getBoundingClientRect();
          const px = (e.clientX - r.left) / Math.max(1, r.width);
          const py = (e.clientY - r.top) / Math.max(1, r.height);
          cardEl.style.setProperty("--krx", ((0.5 - py) * 7).toFixed(2) + "deg");
          cardEl.style.setProperty("--kry", ((px - 0.5) * 9).toFixed(2) + "deg");
          cardEl.style.setProperty("--ksx", (px * 100).toFixed(1) + "%");
          cardEl.style.setProperty("--ksy", (py * 100).toFixed(1) + "%");
        }, { passive: true });
        cardEl.addEventListener("pointerleave", () => {
          cardEl.style.setProperty("--krx", "0deg");
          cardEl.style.setProperty("--kry", "0deg");
          cardEl.style.setProperty("--ksx", "50%");
          cardEl.style.setProperty("--ksy", "50%");
        });
      }

      async function exportPng(tryShare) {
        if (window.UMOffline && !window.UMOffline.requireOnline(tryShare ? "Bagikan KTM" : "Unduh KTM")) return;
        if (state.exporting) return;
        if (state.cropping) commitCrop();
        state.exporting = true;
        const origDl = dlBtn.textContent;
        const origSh = shBtn.textContent;
        dlBtn.disabled = true;
        shBtn.disabled = true;
        (tryShare ? shBtn : dlBtn).textContent = "Menyiapkan…";
        try {
          let canvas = await renderExportCanvas(state, false);
          let blob = await canvasToBlobSafe(canvas);
          if (!blob) {
            /* Fallback aman bila ada aset yang terkena kebijakan origin/file lokal */
            canvas = await renderExportCanvas(state, true);
            blob = await canvasToBlobSafe(canvas);
          }
          if (!blob) throw new Error("Canvas export gagal");

          const slug = ((state.name || "calon-maba").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")) || "calon-maba";
          const fname = state.format === "story" ? `story-ktm-um-${slug}.png` : `ktm-calon-maba-um-${slug}.png`;

          if (tryShare && window.openShareSheet) {
            const caption = `Bismillah 2027 keterima prodi ${state.prodiName} di Universitas Negeri Malang! Yuk ikut kenalan sama 80 prodi UM dan bikin KTM Calon Maba 2027 versimu di:\nhttps://um-expo-campus.vercel.app`;
            window.openShareSheet({
              title: state.format === "story" ? "Bagikan Poster Story KTM UM" : "Bagikan KTM Virtual UM",
              filename: fname,
              blob,
              caption,
              url: "https://um-expo-campus.vercel.app",
            });
            return;
          }

          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = fname;
          a.style.display = "none";
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 8000);
          if (window.UMSfx) window.UMSfx.star();
          if (window.notifyCakra) {
            window.notifyCakra(state.format === "story"
              ? "Poster Story KTM Virtual berhasil diunduh!"
              : "Kartu KTM Virtual berhasil diunduh!");
          }
        } catch (err) {
          if (err && err.name === "AbortError") return;
          if (window.notifyCakra) window.notifyCakra("Maaf, gagal membuat gambar KTM. Coba lagi ya!");
        } finally {
          state.exporting = false;
          dlBtn.disabled = false;
          shBtn.disabled = false;
          dlBtn.textContent = origDl;
          shBtn.textContent = origSh;
          syncKtmOffline();
        }
      }

      dlBtn.addEventListener("click", () => exportPng(false));
      shBtn.addEventListener("click", () => exportPng(true));
      dlg.addEventListener("click", (e) => { if (e.target === dlg && !state.cropping) dlg.close(); });

      dlg._syncInit = (facId, prodiName) => {
        syncKtmOffline();
        if (facId && facMap.has(facId)) state.fac = facMap.get(facId);
        state.nim = makeUserNim(state.fac.id);
        const globalName = window.UMVisitor ? window.UMVisitor.get() : "";
        if (globalName) state.name = globalName;
        facSel.value = state.fac.id;
        fillProdi(prodiName);
        nameIn.value = state.name;
        closeCropper();
        syncCard();
      };
    }

    buildDialog();

    window.addEventListener("um:visitor-name", (e) => {
      const next = (e && e.detail && e.detail.name) || "";
      const miniEl = $("#ktm-teaser-name", teaser);
      if (miniEl) miniEl.textContent = (next || "NAMAMU DI SINI").toUpperCase();
      if (!e || !e.detail || e.detail.source !== "ktm") {
        state.name = next;
        const ni = $("#ktm-name", dlg);
        if (ni) ni.value = next;
        const pn = $("#ktm-preview-name", dlg);
        if (pn) pn.textContent = (next || "CALON MABA UM").toUpperCase();
      }
    });

    function openKtm(facId, prodiName) {
      let fid = facId, pname = prodiName;
      if (!fid && window.UMWishlist && typeof window.UMWishlist.get === "function") {
        const savedIds = window.UMWishlist.get();
        if (savedIds && savedIds.length) {
          for (const f of FACULTIES) {
            const hit = f.prodi.find((p) => p.id === savedIds[0]);
            if (hit) {
              fid = f.id;
              pname = fmtProdiLbl(hit);
              break;
            }
          }
        }
      }
      if (dlg._syncInit) dlg._syncInit(fid, pname);
      if (window.UMSfx) window.UMSfx.pop();
      if (!dlg.open) dlg.showModal();
    }

    window.openKtmBuilder = openKtm;
    teaser.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-ktm]")) openKtm();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initKtm);
  else initKtm();
})();
