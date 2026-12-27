/* calculator.js — cek tarif resmi UKT (Gol. 1–7) & IPI Mandiri (IPI 1 & 2) per program studi */
window.initCalculator = function () {
  const { $, esc } = UI;
  const rp = (n) => "Rp" + Math.round(n).toLocaleString("id-ID");
  const facSel = $("#calc-fac"), prodiSel = $("#calc-prodi"), metaBox = $("#calc-meta");

  facSel.innerHTML = FACULTIES.map((f) => `<option value="${f.id}">${esc(f.short)} (${esc(f.name)})</option>`).join("");

  function fillProdi(prodiId) {
    const f = FACULTIES.find((x) => x.id === facSel.value) || FACULTIES[0];
    prodiSel.innerHTML = f.prodi.map((p) => `<option value="${esc(p.id)}">${esc(p.lvl)} ${esc(p.n)}</option>`).join("");
    if (prodiId && f.prodi.some((p) => p.id === prodiId)) prodiSel.value = prodiId;
  }

  function currentProdi() {
    const f = FACULTIES.find((x) => x.id === facSel.value) || FACULTIES[0];
    const p = f.prodi.find((x) => x.id === prodiSel.value) || f.prodi[0];
    return { f, p };
  }

  let prevSnap = null;

  function update(track) {
    const { f, p } = currentProdi();
    const maxUkt = p.ukt[p.ukt.length - 1] || 1;
    const pcts = p.ukt.map((v) => Math.max(8, Math.round((v / maxUkt) * 100)));
    const canRoll = !!(track && prevSnap && typeof window.animateNumber === "function" && !matchMedia("(prefers-reduced-motion: reduce)").matches);
    const uktRows = p.ukt.map((v, idx) => {
      const startPct = canRoll && prevSnap.pcts[idx] != null ? prevSnap.pcts[idx] : pcts[idx];
      return `
      <tr>
        <td>
          <strong>UKT Golongan ${idx + 1}</strong>
          <div class="ukt-meter" aria-hidden="true"><span data-ukt-bar="${idx}" style="width:${startPct}%"></span></div>
        </td>
        <td class="ukt-num" data-ukt-val="${idx}">${rp(canRoll && prevSnap.ukt[idx] != null ? prevSnap.ukt[idx] : v)}</td>
      </tr>`;
    }).join("");

    if (metaBox) {
      const startDt = canRoll ? prevSnap.dt : p.cap.dt;
      const startKt = canRoll ? prevSnap.ketat : p.ketat;
      const startIpi0 = canRoll ? prevSnap.ipi[0] : p.ipi[0];
      const startIpi1 = canRoll ? prevSnap.ipi[1] : p.ipi[1];
      metaBox.innerHTML = `
        <div class="calc-meta">
          <div class="calc-meta__stats">
            <div><span>Daya Tampung 2026</span><strong class="ukt-num" data-cm="dt">${startDt} kursi</strong></div>
            <div><span>Keketatan 2025</span><strong class="ukt-num" data-cm="ketat">${startKt.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</strong></div>
          </div>
          <div class="ipi-dark">
            <div class="ipi-dark__head">
              <span>IPI Jalur Mandiri (1× di awal)</span>
              <span class="ipi-free">SNBP &amp; SNBT: Bebas IPI</span>
            </div>
            <div class="ipi-dark__grid">
              <div><small>IPI 1</small><strong class="ukt-num" data-cm="ipi0">${rp(startIpi0)}</strong></div>
              <div><small>IPI 2</small><strong class="ukt-num" data-cm="ipi1">${rp(startIpi1)}</strong></div>
            </div>
          </div>
        </div>`;
    }

    const outBox = $("#calc-out");
    outBox.innerHTML = `
      <div class="calc__out-head">
        <div>
          <span class="calc__fac-tag">${esc(f.short)} · ${esc(f.name)}</span>
          <h4>${esc(p.lvl)} ${esc(p.n)}</h4>
        </div>
        <span class="calc__unit">Tarif UKT per semester</span>
      </div>
      <div class="ukt-wrap">
        <table class="ukt-table" aria-label="Tarif resmi UKT ${esc(p.lvl)} ${esc(p.n)}">
          <tbody>${uktRows}</tbody>
        </table>
      </div>
      <p class="small mt-xs">${esc(UKT.note)}</p>`;

    if (canRoll) {
      /* Force reflow agar animasi bar UKT selalu meluncur halus berirama */
      void outBox.offsetWidth;
      requestAnimationFrame(() => {
        pcts.forEach((pct, idx) => {
          const b = outBox.querySelector(`[data-ukt-bar="${idx}"]`);
          if (b) {
            b.style.transitionDelay = (idx * 24) + "ms";
            b.style.width = pct + "%";
          }
        });
      });
      p.ukt.forEach((v, idx) => {
        const td = outBox.querySelector(`[data-ukt-val="${idx}"]`);
        const from = prevSnap.ukt[idx] != null ? prevSnap.ukt[idx] : v;
        window.animateNumber(td, from, v, (val) => rp(Math.round(val / 1000) * 1000), 560 + idx * 32);
      });
      if (metaBox) {
        window.animateNumber(metaBox.querySelector('[data-cm="dt"]'), prevSnap.dt, p.cap.dt, (v) => `${Math.round(v)} kursi`, 560);
        window.animateNumber(metaBox.querySelector('[data-cm="ketat"]'), prevSnap.ketat, p.ketat, (v) => `${v.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`, 600);
        window.animateNumber(metaBox.querySelector('[data-cm="ipi0"]'), prevSnap.ipi[0], p.ipi[0], (v) => rp(Math.round(v / 10000) * 10000), 640);
        window.animateNumber(metaBox.querySelector('[data-cm="ipi1"]'), prevSnap.ipi[1], p.ipi[1], (v) => rp(Math.round(v / 10000) * 10000), 660);
      }
      if (window.UMSfx) window.UMSfx.pop();
    }
    prevSnap = { dt: p.cap.dt, ketat: p.ketat, ipi: p.ipi.slice(), ukt: p.ukt.slice(), pcts };

    window.dispatchEvent(new CustomEvent("um:calc-prodi-change", { detail: { f, p } }));

    if (track) trackEvent("calculator_click", { faculty: f.short, prodi: p.n });
  }

  facSel.addEventListener("change", () => { fillProdi(); update(true); });
  prodiSel.addEventListener("change", () => update(true));

  /* Helper global: lompat dari Jelajah Prodi atau Hasil Quiz langsung ke rincian UKT & IPI prodi tsb */
  window.selectCalcProdi = function (prodiId) {
    for (const f of FACULTIES) {
      const hit = f.prodi.find((p) => p.id === prodiId);
      if (hit) {
        facSel.value = f.id;
        fillProdi(prodiId);
        update(true);
        const target = $("#biaya") || $("#calc");
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        if (window.notifyCakra) window.notifyCakra(`Ini rincian UKT & IPI ${hit.lvl} ${hit.n} (${f.short})!`, f);
        return;
      }
    }
  };

  fillProdi();
  update(false);
};
