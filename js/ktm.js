/* ==========================================================
   ktm.js — Generator KTM Virtual Calon Maba UM
   Live preview interaktif (10 warna & maskot Cakra fakultas + opsi foto sendiri),
   3D tilt halus, serta ekspor PNG resolusi tinggi:
   - Kartu KTM (1600x1000, rasio 16:10)
   - Poster IG Story (1080x1920, rasio 9:16) dengan QR & latar udara UM
   Diproses 100% lokal di browser. Kartu simulasi penyemangat, bukan KTM resmi UM.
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

  /* Warna aksen optimal untuk kartu gelap (putih FIP diarahkan ke biru UM agar tetap kontras) */
  function facAccent(f) {
    if (!f) return { c1: "#0B3C8C", c2: "#1D4ED8", ink: "#FFFFFF", pillBg: "rgba(255,255,255,.16)", pillText: "#FFFFFF" };
    const raw = String(f.color || "").toUpperCase();
    if (raw === "#FFFFFF") {
      return { c1: "#1E4B9E", c2: "#3B82F6", ink: "#FFFFFF", pillBg: "rgba(255,255,255,.94)", pillText: "#0B2559" };
    }
    if (raw === "#FFF100") {
      return { c1: "#EAB308", c2: "#FACC15", ink: "#10203F", pillBg: "#FACC15", pillText: "#10203F" };
    }
    return {
      c1: (f.bg && f.bg[0]) || f.color || "#0B3C8C",
      c2: (f.bg && f.bg[1]) || f.color || "#1E3A8A",
      ink: f.onBg || "#FFFFFF",
      pillBg: f.color || "#0B3C8C",
      pillText: f.light ? "#0B1936" : "#FFFFFF",
    };
  }

  /* NIM simulasi deterministik bergaya angkatan 2026 UM */
  function makeSimNim(name, facId, prodiName) {
    const seed = `${(name || "calonmaba").trim().toLowerCase()}|${facId || "ft"}|${prodiName || ""}`;
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const tail = String(Math.abs(h) % 900000 + 100000);
    return `26${FAC_CODE[facId] || "05"}35${tail}`;
  }

  function loadImg(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const im = new Image();
      if (/^https?:\/\//i.test(src)) im.crossOrigin = "anonymous";
      im.onload = () => resolve(im.naturalWidth > 0 ? im : null);
      im.onerror = () => resolve(null);
      im.src = src;
    });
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
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  function drawContain(ctx, img, x, y, w, h, pad = 0) {
    const iw = w - pad * 2, ih = h - pad * 2;
    const sc = Math.min(iw / img.naturalWidth, ih / img.naturalHeight);
    const dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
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

  /* Gambar Kartu KTM Virtual presisi pada posisi & ukuran bebas (dipakai untuk mode Kartu 16:10 & Story 9:16) */
  function drawKtmCard(ctx, ox, oy, w, h, st, assets) {
    const s = w / 1000; // skala koordinat virtual 1000x625
    const acc = facAccent(st.fac);
    ctx.save();
    ctx.translate(ox, oy);
    rrect(ctx, 0, 0, w, h, 34 * s);
    ctx.clip();

    /* 1. Latar deep UM navy + sapuan warna fakultas yang elegan */
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#081736");
    bg.addColorStop(0.58, "#0D2454");
    bg.addColorStop(1, "#061129");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    /* Pita diagonal warna fakultas di sisi kanan atas */
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.62, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h * 0.56);
    ctx.lineTo(w * 0.44, h);
    ctx.lineTo(w * 0.34, h);
    ctx.closePath();
    const diag = ctx.createLinearGradient(w * 0.4, 0, w, h);
    diag.addColorStop(0, acc.c1);
    diag.addColorStop(1, acc.c2);
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = diag;
    ctx.fill();
    ctx.restore();

    /* Strip aksen warna fakultas tipis di tepi kiri */
    const barG = ctx.createLinearGradient(0, 0, 0, h);
    barG.addColorStop(0, acc.c1);
    barG.addColorStop(1, acc.c2);
    ctx.fillStyle = barG;
    ctx.fillRect(0, 0, 14 * s, h);

    /* Watermark singkatan fakultas halus */
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
    ctx.font = `800 ${210 * s}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText(st.fac.short, w - 26 * s, h - 38 * s);
    ctx.restore();

    /* 2. Header kartu: Logo UM + Nama Institusi + Pill Calon Maba 2026 */
    const hx = 44 * s, hy = 34 * s;
    rrect(ctx, hx, hy, 142 * s, 56 * s, 28 * s);
    ctx.fillStyle = "rgba(250, 249, 246, 0.96)";
    ctx.fill();
    if (assets.emblem) drawContain(ctx, assets.emblem, hx + 12 * s, hy + 8 * s, 40 * s, 40 * s, 0);
    ctx.fillStyle = "rgba(11, 25, 54, 0.20)";
    ctx.fillRect(hx + 62 * s, hy + 14 * s, 1.5 * s, 28 * s);
    if (assets.tlu) drawContain(ctx, assets.tlu, hx + 72 * s, hy + 9 * s, 56 * s, 38 * s, 0);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `800 ${23 * s}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("UNIVERSITAS NEGERI MALANG", hx + 160 * s, hy + 7 * s);
    ctx.fillStyle = "rgba(220, 232, 255, 0.78)";
    ctx.font = `600 ${15.5 * s}px 'DM Sans', system-ui, sans-serif`;
    ctx.fillText("KARTU SIMULASI CALON MAHASISWA", hx + 160 * s, hy + 36 * s);

    /* Badge kanan atas: CALON MABA 2026 */
    const pw = 212 * s, ph = 42 * s, px = w - pw - 40 * s, py = hy + 7 * s;
    rrect(ctx, px, py, pw, ph, 21 * s);
    ctx.fillStyle = "rgba(255, 200, 61, 0.16)";
    ctx.fill();
    ctx.lineWidth = 1.8 * s;
    ctx.strokeStyle = "rgba(255, 200, 61, 0.75)";
    ctx.stroke();
    ctx.fillStyle = "#FFD15C";
    ctx.font = `800 ${16 * s}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CALON MABA 2026", px + pw / 2, py + ph / 2 + 1 * s);

    /* Garis pembatas header tipis */
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.fillRect(hx, hy + 76 * s, w - 84 * s, 1.5 * s);

    /* 3. Area Portrait Kiri (Maskot Cakra Fakultas atau Foto Sendiri) */
    const fx = hx, fy = 136 * s, fw = 248 * s, fh = 310 * s;
    ctx.save();
    rrect(ctx, fx, fy, fw, fh, 22 * s);
    const pbg = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
    pbg.addColorStop(0, acc.c1);
    pbg.addColorStop(1, acc.c2);
    ctx.fillStyle = pbg;
    ctx.fill();
    ctx.clip();

    /* Latar halus di belakang maskot */
    ctx.fillStyle = "rgba(7, 20, 46, 0.16)";
    ctx.fillRect(fx, fy, fw, fh);

    if (st.photoMode === "custom" && assets.userPhoto) {
      drawCover(ctx, assets.userPhoto, fx, fy, fw, fh);
    } else if (assets.mascot) {
      const glow = ctx.createRadialGradient(fx + fw / 2, fy + fh * 0.48, 12 * s, fx + fw / 2, fy + fh * 0.48, fw * 0.65);
      glow.addColorStop(0, "rgba(255, 255, 255, 0.36)");
      glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(fx, fy, fw, fh);
      drawContain(ctx, assets.mascot, fx, fy, fw, fh, 16 * s);
    }
    ctx.restore();

    /* Bingkai tipis portrait */
    rrect(ctx, fx, fy, fw, fh, 22 * s);
    ctx.lineWidth = 2.5 * s;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
    ctx.stroke();

    /* 4. Info Identitas Sisi Kanan */
    const tx = fx + fw + 38 * s;
    const tw = w - tx - 42 * s;

    /* Chip EMV emas realistis */
    const cx = tx, cy = fy + 4 * s, cw = 64 * s, ch = 46 * s;
    const cg = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
    cg.addColorStop(0, "#FFE494");
    cg.addColorStop(0.5, "#EAB308");
    cg.addColorStop(1, "#B45309");
    rrect(ctx, cx, cy, cw, ch, 9 * s);
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.strokeStyle = "rgba(11, 25, 54, 0.36)";
    ctx.lineWidth = 1.4 * s;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 21 * s, cy); ctx.lineTo(cx + 21 * s, cy + ch);
    ctx.moveTo(cx + 43 * s, cy); ctx.lineTo(cx + 43 * s, cy + ch);
    ctx.moveTo(cx, cy + 16 * s); ctx.lineTo(cx + 21 * s, cy + 16 * s);
    ctx.moveTo(cx, cy + 30 * s); ctx.lineTo(cx + 21 * s, cy + 30 * s);
    ctx.moveTo(cx + 43 * s, cy + 16 * s); ctx.lineTo(cx + cw, cy + 16 * s);
    ctx.moveTo(cx + 43 * s, cy + 30 * s); ctx.lineTo(cx + cw, cy + 30 * s);
    ctx.stroke();

    /* NIM Simulasi di samping chip */
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(203, 218, 245, 0.72)";
    ctx.font = `600 ${13.5 * s}px 'DM Sans', system-ui, sans-serif`;
    ctx.fillText("NIM SIMULASI", cx + cw + 18 * s, cy + 2 * s);
    ctx.fillStyle = "#FFD15C";
    ctx.font = `700 ${24 * s}px 'Courier New', monospace`;
    ctx.fillText(st.nim, cx + cw + 18 * s, cy + 20 * s);

    /* Nama Mahasiswa */
    const displayName = (st.name || "").trim() || "Calon Maba UM";
    let nameSize = 46 * s;
    ctx.font = `800 ${nameSize}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
    while (ctx.measureText(displayName).width > tw && nameSize > 26 * s) {
      nameSize -= 2 * s;
      ctx.font = `800 ${nameSize}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
    }
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(displayName, tx, fy + 74 * s);

    /* Program Studi */
    ctx.fillStyle = "rgba(203, 218, 245, 0.72)";
    ctx.font = `600 ${14 * s}px 'DM Sans', system-ui, sans-serif`;
    ctx.fillText("PROGRAM STUDI INCARAN", tx, fy + 142 * s);

    ctx.fillStyle = "#F8FAFC";
    ctx.font = `700 ${28 * s}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
    const pLines = wrapLines(ctx, st.prodiName, tw, 2);
    pLines.forEach((ln, idx) => {
      ctx.fillText(ln, tx, fy + (165 + idx * 34) * s);
    });

    /* Pill Fakultas */
    const facY = fy + (pLines.length > 1 ? 248 : 226) * s;
    const facTxt = `${st.fac.short} · ${st.fac.name}`;
    ctx.font = `800 ${17.5 * s}px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif`;
    let fDisp = facTxt;
    while (fDisp.length > 8 && ctx.measureText(fDisp).width > tw - 36 * s) fDisp = fDisp.slice(0, -2) + "…";
    const fpw = Math.min(tw, ctx.measureText(fDisp).width + 34 * s);
    rrect(ctx, tx, facY, fpw, 40 * s, 20 * s);
    ctx.fillStyle = acc.pillBg;
    ctx.fill();
    ctx.fillStyle = acc.pillText;
    ctx.textBaseline = "middle";
    ctx.fillText(fDisp, tx + 17 * s, facY + 20 * s);

    /* 5. Footer Strip + Barcode vektor + Disclaimer jujur */
    const by = h - 102 * s;
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.fillRect(14 * s, by, w - 14 * s, 102 * s);
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.fillRect(14 * s, by, w - 14 * s, 1.5 * s);

    /* Barcode vektor deterministik */
    const bx = hx, bTop = by + 20 * s, bH = 44 * s;
    let curX = bx;
    ctx.fillStyle = "rgba(255, 255, 255, 0.84)";
    for (let i = 0; i < 36; i++) {
      const code = st.nim.charCodeAt(i % st.nim.length) + i * 7;
      const bw = ((code % 3) + 1.5) * 1.9 * s;
      if (i % 2 === 0 || code % 3 === 0) ctx.fillRect(curX, bTop, bw, bH);
      curX += bw + 3.2 * s;
      if (curX > bx + 220 * s) break;
    }

    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(255, 255, 255, 0.90)";
    ctx.font = `700 ${16.5 * s}px 'DM Sans', system-ui, sans-serif`;
    ctx.fillText("um-expo-campus.vercel.app · @zrfkyyy_", w - 40 * s, by + 24 * s);
    ctx.fillStyle = "rgba(203, 218, 245, 0.72)";
    ctx.font = `500 ${14.5 * s}px 'DM Sans', system-ui, sans-serif`;
    ctx.fillText("Kartu simulasi penyemangat · Bukan KTM resmi UM", w - 40 * s, by + 50 * s);

    /* Border kilau halus luar kartu */
    rrect(ctx, 1 * s, 1 * s, w - 2 * s, h - 2 * s, 34 * s);
    ctx.lineWidth = 2 * s;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.stroke();

    ctx.restore();
  }

  async function renderExportCanvas(st) {
    const sa = (typeof SHARE_ASSETS !== "undefined" && SHARE_ASSETS) ? SHARE_ASSETS : {};
    const isHttp = location.protocol === "http:" || location.protocol === "https:";
    const [emblem, tlu, mascot, qr, campus, userPhoto] = await Promise.all([
      loadImg(sa.emblem || "assets/img/logo-um.png"),
      loadImg(sa.tlu || "assets/img/logo-um-tlu.png"),
      loadImg(st.fac && st.fac.mascot ? st.fac.mascot : "assets/img/cakra-welcome.webp"),
      loadImg(sa.qr || "assets/img/qr-um-expo.png"),
      isHttp ? loadImg("assets/img/kampus-udara.jpg") : Promise.resolve(null),
      st.photoMode === "custom" && st.userPhotoUrl ? loadImg(st.userPhotoUrl) : Promise.resolve(null),
    ]);
    const assets = { emblem, tlu, mascot, qr, campus, userPhoto };
    const acc = facAccent(st.fac);

    if (st.format === "card") {
      const c = document.createElement("canvas");
      c.width = 1600;
      c.height = 1000;
      const ctx = c.getContext("2d");
      drawKtmCard(ctx, 0, 0, 1600, 1000, st, assets);
      return c;
    }

    /* Mode Poster Story 9:16 (1080x1920) */
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1920;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#07142E";
    ctx.fillRect(0, 0, 1080, 1920);

    if (campus) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      drawCover(ctx, campus, 0, 0, 1080, 1920);
      ctx.restore();
    }

    /* Scrim gelap + gradasi warna fakultas halus */
    const scrim = ctx.createLinearGradient(0, 0, 0, 1920);
    scrim.addColorStop(0, "rgba(6, 18, 44, 0.88)");
    scrim.addColorStop(0.42, "rgba(7, 20, 46, 0.78)");
    scrim.addColorStop(1, "rgba(4, 12, 30, 0.96)");
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, 1080, 1920);

    const glow = ctx.createRadialGradient(540, 820, 40, 540, 820, 560);
    glow.addColorStop(0, acc.c1);
    glow.addColorStop(1, "rgba(7, 20, 46, 0)");
    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = glow;
    ctx.fillRect(0, 260, 1080, 1120);
    ctx.restore();

    /* Header atas Story */
    rrect(ctx, 412, 112, 256, 76, 38);
    ctx.fillStyle = "rgba(250, 249, 246, 0.96)";
    ctx.fill();
    if (emblem) drawContain(ctx, emblem, 442, 124, 52, 52, 0);
    ctx.fillStyle = "rgba(11, 25, 54, 0.2)";
    ctx.fillRect(512, 130, 2, 40);
    if (tlu) drawContain(ctx, tlu, 532, 125, 100, 50, 0);

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#FFD15C";
    ctx.font = "800 26px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("TARGET KULIAH 2026", 540, 224);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 66px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("Calon Maba UM!", 540, 268);

    ctx.fillStyle = "rgba(226, 236, 255, 0.86)";
    ctx.font = "500 28px 'DM Sans', system-ui, sans-serif";
    ctx.fillText("Bismillah masuk prodi impian di Kota Malang", 540, 354);

    /* Kartu KTM Utama di Tengah dengan Shadow Nyata */
    const kw = 948, kh = Math.round(kw * 0.625); // 948x593
    const kx = (1080 - kw) / 2, ky = 446;
    ctx.save();
    ctx.shadowColor = "rgba(2, 8, 24, 0.62)";
    ctx.shadowBlur = 52;
    ctx.shadowOffsetY = 26;
    rrect(ctx, kx, ky, kw, kh, 32);
    ctx.fillStyle = "#081736";
    ctx.fill();
    ctx.restore();
    drawKtmCard(ctx, kx, ky, kw, kh, st, assets);

    /* Kotak Penyemangat + Maskot Cakra di Bawah Kartu */
    const my = ky + kh + 58;
    rrect(ctx, 66, my, 948, 248, 28);
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.stroke();

    if (mascot) drawContain(ctx, mascot, 94, my + 24, 188, 200, 4);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#FFD15C";
    ctx.font = "800 24px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(`TIM ${st.fac.short} UNIVERSITAS NEGERI MALANG`, 304, my + 40);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 32px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    const quote = `Doain ya, semoga 2026 bisa resmi kuliah di ${st.prodiName} UM!`;
    const qLines = wrapLines(ctx, quote, 676, 3);
    qLines.forEach((ln, idx) => ctx.fillText(ln, 304, my + 82 + idx * 42));

    /* Footer QR + Ajakan + Credit @zrfkyyy_ */
    const qy = 1430;
    rrect(ctx, 66, qy, 948, 344, 30);
    ctx.fillStyle = "rgba(250, 249, 246, 0.96)";
    ctx.fill();

    if (qr) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(qr, 108, qy + 42, 240, 240);
      ctx.restore();
    }
    ctx.fillStyle = "#0B1936";
    ctx.font = "800 18px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SCAN BUAT BIKIN KTM", 228, qy + 294);

    ctx.textAlign = "left";
    ctx.fillStyle = "#0B3C8C";
    ctx.font = "800 22px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("PANDUAN MANDIRI CALON MABA UM", 386, qy + 48);

    ctx.fillStyle = "#0B1936";
    ctx.font = "800 40px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("Mau bikin KTM versi kamu?", 386, qy + 84);

    ctx.fillStyle = "#475569";
    ctx.font = "500 24px 'DM Sans', system-ui, sans-serif";
    const subLines = wrapLines(ctx, "Cek 80 prodi, quiz minat jurusan, kalkulator UKT, dan bikin KTM Virtual Calon Maba UM di:", 590, 2);
    subLines.forEach((ln, idx) => ctx.fillText(ln, 386, qy + 144 + idx * 34));

    rrect(ctx, 386, qy + 228, 430, 56, 28);
    ctx.fillStyle = "#0B1936";
    ctx.fill();
    ctx.fillStyle = "#FFD15C";
    ctx.font = "800 24px 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("um-expo-campus.vercel.app", 386 + 215, qy + 256);

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(226, 236, 255, 0.72)";
    ctx.font = "500 22px 'DM Sans', system-ui, sans-serif";
    ctx.fillText("Kartu simulasi penyemangat oleh @zrfkyyy_ · Bukan KTM resmi Universitas Negeri Malang", 540, 1824);

    return c;
  }

  function initKtm() {
    const teaser = $("#ktm-teaser");
    const dlg = $("#ktm-dialog");
    if (!teaser || !dlg || typeof FACULTIES === "undefined" || !FACULTIES.length) return;

    const facMap = new Map(FACULTIES.map((f) => [f.id, f]));
    const defaultFac = facMap.get("ft") || FACULTIES[0];

    const state = {
      name: "",
      fac: defaultFac,
      prodiName: (defaultFac.prodi[0] && defaultFac.prodi[0].n) || "S1 Teknik Informatika",
      photoMode: "cakra", // "cakra" | "custom"
      userPhotoUrl: "",
      format: "card", // "card" | "story"
      nim: "",
      exporting: false,
    };
    state.nim = makeSimNim(state.name, state.fac.id, state.prodiName);

    /* 1. Render Teaser Banner Rapi di Bawah Section Quiz */
    teaser.innerHTML = `
      <div class="ktm-teaser__inner">
        <div class="ktm-teaser__copy">
          <h3>Bikin KTM Virtual Calon Maba UM</h3>
          <p>Isi nama dan prodi impianmu, pilih maskot Cakra fakultas atau fotomu sendiri, lalu unduh sebagai kartu atau poster IG Story buat penyemangat.</p>
          <div class="ktm-teaser__actions">
            <button type="button" class="btn btn--accent" data-open-ktm>Buat KTM Virtual →</button>
          </div>
        </div>
        <div class="ktm-teaser__mini" aria-hidden="true" data-open-ktm>
          <div class="ktm-mini-card">
            <div class="ktm-mini-card__top">
              <span class="ktm-mini-card__logos">
                <img src="assets/img/logo-um.png" alt="" width="18" height="18">
                <img src="assets/img/logo-um-tlu.png" alt="" width="22" height="18">
              </span>
              <span class="ktm-mini-card__tag">CALON MABA 2026</span>
            </div>
            <div class="ktm-mini-card__mid">
              <div class="ktm-mini-card__ava">
                <img src="assets/img/mascot-ft.png" alt="" width="48" height="58" loading="lazy">
              </div>
              <div class="ktm-mini-card__info">
                <span class="ktm-mini-card__chip"></span>
                <strong>Namamu di Sini</strong>
                <span>S1 Teknik Informatika</span>
                <em>FT · Fakultas Teknik</em>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    /* 2. Render Modal Shell KTM Virtual */
    function buildDialog() {
      const facOpts = FACULTIES.map((f) => `<option value="${esc(f.id)}">${esc(f.short)} · ${esc(f.name)}</option>`).join("");
      dlg.innerHTML = `
        <div class="ktm-dlg__head">
          <div>
            <h3 id="ktm-dialog-title">KTM Virtual Calon Maba UM</h3>
            <p class="ktm-dlg__sub">Kartu simulasi penyemangat buat IG Story &amp; status WA</p>
          </div>
          <button type="button" class="dlg__close" data-ktm-close aria-label="Tutup generator KTM">✕</button>
        </div>
        <div class="ktm-dlg__body">
          <div class="ktm-grid">
            <div class="ktm-stage">
              <div class="ktm-card" id="ktm-card">
                <span class="ktm-card__sheen" aria-hidden="true"></span>
                <span class="ktm-card__wm" id="ktm-wm" aria-hidden="true">FT</span>
                <div class="ktm-card__head">
                  <div class="ktm-card__brand">
                    <span class="ktm-card__logos">
                      <img src="assets/img/logo-um.png" alt="Logo UM" width="24" height="24">
                      <i></i>
                      <img src="assets/img/logo-um-tlu.png" alt="The Learning University" width="30" height="24">
                    </span>
                    <div class="ktm-card__inst">
                      <strong>UNIVERSITAS NEGERI MALANG</strong>
                      <span>Kartu Simulasi Calon Mahasiswa</span>
                    </div>
                  </div>
                  <span class="ktm-card__pill">CALON MABA 2026</span>
                </div>
                <div class="ktm-card__main">
                  <div class="ktm-card__photo" id="ktm-photo-box">
                    <img id="ktm-photo-img" src="assets/img/mascot-ft.png" alt="Avatar KTM Virtual">
                  </div>
                  <div class="ktm-card__meta">
                    <div class="ktm-card__chip-row">
                      <span class="ktm-chip" aria-hidden="true"><i></i><i></i></span>
                      <div class="ktm-nim">
                        <small>NIM SIMULASI</small>
                        <code id="ktm-nim"></code>
                      </div>
                    </div>
                    <div class="ktm-name" id="ktm-preview-name">Calon Maba UM</div>
                    <div class="ktm-prodi-block">
                      <small>PROGRAM STUDI INCARAN</small>
                      <strong id="ktm-preview-prodi"></strong>
                    </div>
                    <span class="ktm-fac-pill" id="ktm-preview-fac"></span>
                  </div>
                </div>
                <div class="ktm-card__foot">
                  <span class="ktm-barcode" aria-hidden="true"></span>
                  <span class="ktm-card__disc">Simulasi penyemangat · Bukan KTM resmi UM · @zrfkyyy_</span>
                </div>
              </div>
              <p class="ktm-hint">Arahkan kursor ke kartu untuk efek kilau 3D. Warna &amp; maskot otomatis ikut fakultas pilihanmu.</p>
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
                <span class="ktm-lbl">Foto di Kartu</span>
                <div class="ktm-seg" role="group" aria-label="Pilih sumber foto kartu">
                  <button type="button" class="ktm-seg__btn is-active" data-ktm-photo="cakra">Maskot Cakra</button>
                  <button type="button" class="ktm-seg__btn" data-ktm-photo="custom">Foto Sendiri</button>
                </div>
                <input type="file" id="ktm-file" accept="image/*" hidden>
                <div class="ktm-upload-row" id="ktm-upload-row" hidden>
                  <button type="button" class="btn btn--secondary ktm-upload-btn" id="ktm-pick-btn">Pilih Foto dari Perangkat</button>
                  <span class="ktm-upload-note" id="ktm-upload-note">Diproses lokal di perangkatmu</span>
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
              <p class="ktm-privacy">Diproses 100% di browsermu (foto tidak diunggah ke server). Kartu ini hanya simulasi penyemangat, bukan KTM resmi UM.</p>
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
      const uploadNote = $("#ktm-upload-note", dlg);
      const cardEl = $("#ktm-card", dlg);
      const dlBtn = $("#ktm-download", dlg);
      const shBtn = $("#ktm-share", dlg);

      function fillProdi(keepName) {
        prodiSel.innerHTML = state.fac.prodi.map((p) => `<option value="${esc(p.n)}">${esc(p.n)}</option>`).join("");
        const match = keepName && state.fac.prodi.find((p) => p.n === keepName);
        state.prodiName = match ? match.n : (state.fac.prodi[0] ? state.fac.prodi[0].n : "");
        prodiSel.value = state.prodiName;
      }

      function syncCard() {
        const acc = facAccent(state.fac);
        state.nim = makeSimNim(state.name, state.fac.id, state.prodiName);
        cardEl.style.setProperty("--kc1", acc.c1);
        cardEl.style.setProperty("--kc2", acc.c2);
        cardEl.style.setProperty("--kpbg", acc.pillBg);
        cardEl.style.setProperty("--kptxt", acc.pillText);

        $("#ktm-wm", dlg).textContent = state.fac.short;
        $("#ktm-nim", dlg).textContent = state.nim;
        $("#ktm-preview-name", dlg).textContent = (state.name || "").trim() || "Calon Maba UM";
        $("#ktm-preview-prodi", dlg).textContent = state.prodiName;
        $("#ktm-preview-fac", dlg).textContent = `${state.fac.short} · ${state.fac.name}`;

        const photoBox = $("#ktm-photo-box", dlg);
        const photoImg = $("#ktm-photo-img", dlg);
        if (state.photoMode === "custom" && state.userPhotoUrl) {
          photoBox.classList.add("is-custom");
          photoImg.src = state.userPhotoUrl;
          photoImg.alt = "Foto pilihan pengguna";
        } else {
          photoBox.classList.remove("is-custom");
          photoImg.src = state.fac.mascot || "assets/img/cakra-welcome.webp";
          photoImg.alt = `Maskot Cakra ${state.fac.name}`;
        }

        dlg.querySelectorAll("[data-ktm-photo]").forEach((b) => {
          b.classList.toggle("is-active", b.dataset.ktmPhoto === state.photoMode);
        });
        uploadRow.hidden = state.photoMode !== "custom";
        dlg.querySelectorAll("[data-ktm-fmt]").forEach((b) => {
          b.classList.toggle("is-active", b.dataset.ktmFmt === state.format);
        });
      }

      nameIn.addEventListener("input", () => {
        state.name = nameIn.value;
        syncCard();
      });
      facSel.addEventListener("change", () => {
        const next = facMap.get(facSel.value);
        if (!next) return;
        state.fac = next;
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
          if (window.UMSfx) window.UMSfx.pop();
          dlg.close();
          return;
        }
        const phBtn = e.target.closest("[data-ktm-photo]");
        if (phBtn) {
          state.photoMode = phBtn.dataset.ktmPhoto;
          if (window.UMSfx) window.UMSfx.pop();
          syncCard();
          if (state.photoMode === "custom" && !state.userPhotoUrl) fileIn.click();
          return;
        }
        const fmtBtn = e.target.closest("[data-ktm-fmt]");
        if (fmtBtn) {
          state.format = fmtBtn.dataset.ktmFmt;
          if (window.UMSfx) window.UMSfx.pop();
          syncCard();
        }
      });

      pickBtn.addEventListener("click", () => fileIn.click());
      fileIn.addEventListener("change", () => {
        const f = fileIn.files && fileIn.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          state.userPhotoUrl = String(reader.result || "");
          state.photoMode = "custom";
          pickBtn.textContent = "Ganti Foto";
          uploadNote.textContent = f.name.length > 22 ? f.name.slice(0, 19) + "…" : f.name;
          syncCard();
          if (window.UMSfx) window.UMSfx.star();
        };
        reader.readAsDataURL(f);
      });

      /* 3D Tilt & kilau foil lembut pada kartu preview di desktop */
      if (!reducedMotion() && matchMedia("(hover: hover) and (pointer: fine)").matches) {
        cardEl.addEventListener("pointermove", (e) => {
          const r = cardEl.getBoundingClientRect();
          const px = (e.clientX - r.left) / Math.max(1, r.width);
          const py = (e.clientY - r.top) / Math.max(1, r.height);
          const rx = (0.5 - py) * 9;
          const ry = (px - 0.5) * 11;
          cardEl.style.setProperty("--krx", rx.toFixed(2) + "deg");
          cardEl.style.setProperty("--kry", ry.toFixed(2) + "deg");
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
        if (state.exporting) return;
        state.exporting = true;
        const origDl = dlBtn.textContent;
        const origSh = shBtn.textContent;
        dlBtn.disabled = true;
        shBtn.disabled = true;
        (tryShare ? shBtn : dlBtn).textContent = "Menyiapkan…";
        try {
          const canvas = await renderExportCanvas(state);
          const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
          if (!blob) throw new Error("Blob kosong");
          const slug = ((state.name || "calon-maba").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")) || "calon-maba";
          const fname = state.format === "story" ? `story-ktm-um-${slug}.png` : `ktm-calon-maba-um-${slug}.png`;

          if (tryShare && navigator.canShare) {
            const file = new File([blob], fname, { type: "image/png" });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({
                files: [file],
                title: "KTM Virtual Calon Maba UM",
                text: `Target kuliah 2026 di ${state.prodiName} Universitas Negeri Malang! Bikin versi kamu di https://um-expo-campus.vercel.app`,
              });
              if (window.UMSfx) window.UMSfx.star();
              if (window.notifyCakra) window.notifyCakra("KTM Virtual siap dibagikan ke temanmu!");
              return;
            }
          }

          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = fname;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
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
        }
      }

      dlBtn.addEventListener("click", () => exportPng(false));
      shBtn.addEventListener("click", () => exportPng(true));
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

      dlg._syncInit = (facId, prodiName) => {
        if (facId && facMap.has(facId)) state.fac = facMap.get(facId);
        facSel.value = state.fac.id;
        fillProdi(prodiName);
        nameIn.value = state.name;
        syncCard();
      };
    }

    buildDialog();

    function openKtm(facId, prodiName) {
      /* Jika belum dipilihkan prodi, cek prodi incaran pertama milik pengguna biar makin personal */
      let fid = facId, pname = prodiName;
      if (!fid && window.UMWishlist && typeof window.UMWishlist.list === "function") {
        const saved = window.UMWishlist.list();
        if (saved && saved.length) {
          fid = saved[0].fid;
          pname = saved[0].name;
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
