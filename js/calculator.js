/* calculator.js — cek tarif resmi UKT (Gol. 1–7) & IPI Mandiri (IPI 1 & 2) per program studi */
window.initCalculator = function () {
  const { $, esc } = UI;
  const rp = (n) => "Rp" + Math.round(n).toLocaleString("id-ID");
  const facSel = $("#calc-fac"), prodiSel = $("#calc-prodi"), metaBox = $("#calc-meta");

  facSel.innerHTML = FACULTIES.map((f) => `<option value="${f.id}">${esc(f.short)} — ${esc(f.name)}</option>`).join("");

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

  function update(track) {
    const { f, p } = currentProdi();
    const maxUkt = p.ukt[p.ukt.length - 1] || 1;
    const uktRows = p.ukt.map((v, idx) => {
      const pct = Math.max(8, Math.round((v / maxUkt) * 100));
      return `
      <tr>
        <td>
          <strong>UKT Golongan ${idx + 1}</strong>
          <div class="ukt-meter" aria-hidden="true"><span style="width:${pct}%"></span></div>
        </td>
        <td>${rp(v)}</td>
      </tr>`;
    }).join("");

    if (metaBox) {
      metaBox.innerHTML = `
        <div class="calc-meta">
          <div class="calc-meta__stats">
            <div><span>Daya Tampung 2026</span><strong>${p.cap.dt} kursi</strong></div>
            <div><span>Keketatan 2025</span><strong>${p.ketat.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</strong></div>
          </div>
          <div class="ipi-dark">
            <div class="ipi-dark__head">
              <span>IPI Jalur Mandiri (1× di awal)</span>
              <span class="ipi-free">SNBP &amp; SNBT: Bebas IPI</span>
            </div>
            <div class="ipi-dark__grid">
              <div><small>IPI 1</small><strong>${rp(p.ipi[0])}</strong></div>
              <div><small>IPI 2</small><strong>${rp(p.ipi[1])}</strong></div>
            </div>
          </div>
        </div>`;
    }

    $("#calc-out").innerHTML = `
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

    if (track) {
      trackEvent("calculator_click", { faculty: f.short, prodi: p.n });
      if (window.unlockMission) window.unlockMission("ukt");
    }
  }

  facSel.addEventListener("change", () => { fillProdi(); update(true); });
  prodiSel.addEventListener("change", () => update(true));

  /* Helper global: lompat dari Jelajah Prodi atau Hasil Quiz langsung ke rincian UKT & IPI prodi tsb */
  window.selectCalcProdi = function (prodiId) {
    for (const f of FACULTIES) {
      if (f.prodi.some((p) => p.id === prodiId)) {
        facSel.value = f.id;
        fillProdi(prodiId);
        update(true);
        const target = $("#biaya") || $("#calc");
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
  };

  fillProdi();
  update(false);
};
