import { best, C, el, grid, loop, makeCanvas, slider, tr, type Game, type Lang } from './kit';
import * as g from './nfcpcb.logic';

/* ========== Custom Campus-Map 13.56 MHz Passive NFC PCB: LC Tuning ========== */
export default function mount(root: HTMLElement, lang: Lang): Game {
  const W = 400, H = 224;
  const { cv, ctx } = makeCanvas(W, H, tr(lang, '13.56 MHz NFC planar spiral antenna resonance curve and PCB coil layout', '13.56 MHz 平面螺旋 NFC 天线谐振曲线与 PCB 线圈预览'));
  let state = g.createNfcState(), shownBest = 0, flash = 0;

  const status = el('p', {
    class: 'gm-status',
    'aria-live': 'polite',
    text: tr(lang, 'Tune coil turns (N) and trim capacitance to align the resonant peak with 13.56 MHz (±0.18 MHz), then tap Verify card.', '调节平面线圈匝数（N）与微调电容，将谐振峰对准 13.56 MHz（±0.18 MHz），点击“核验卡片”。'),
  });

  const turnsSlider = slider(tr(lang, 'Turns N', '线圈匝数 N'), 2, 9, 1, state.turns, v => { state.turns = v; });
  const capSlider = slider(tr(lang, 'Trim C (pF)', '微调电容 (pF)'), 0, 60, 1, state.trimPf, v => { state.trimPf = v; });
  const syncSliders = () => {
    turnsSlider.input.value = String(state.turns); turnsSlider.out.textContent = String(state.turns);
    capSlider.input.value = String(state.trimPf); capSlider.out.textContent = String(state.trimPf);
  };

  const verifyBtn = el('button', { class: 'gm-btn primary', type: 'button', 'data-gm-start': '', text: tr(lang, 'Verify card', '核验卡片'), onclick: () => onVerify() }) as HTMLButtonElement;
  const resetBtn = el('button', { class: 'gm-btn', type: 'button', text: tr(lang, 'Reset', '重置'), onclick: () => reset() }) as HTMLButtonElement;

  const reset = () => {
    state = g.createNfcState();
    flash = 0;
    syncSliders();
    verifyBtn.disabled = false;
    status.textContent = tr(lang, 'Card 1 ready. Align f0 onto the 13.56 MHz reader carrier.', '第 1 版卡片就绪，请将谐振峰对准 13.56 MHz 读卡器载频线。');
  };

  const onVerify = () => {
    if (state.over) { reset(); return; }
    const res = g.verifyCard(state);
    if (res.locked) {
      syncSliders();
      if (state.over) {
        shownBest = best('nfcpcb', state.attempts, true);
        status.textContent = tr(
          lang,
          `All ${g.CARDS.length} PCB revisions locked onto 13.56 MHz in ${state.attempts} checks. Best: ${shownBest}.`,
          `全部 ${g.CARDS.length} 版 PCB 均锁定 13.56 MHz，共核验 ${state.attempts} 次。最佳记录：${shownBest} 次。`
        );
      } else {
        const next = g.currentCard(state);
        status.textContent = tr(lang, `Locked at ${res.freqMhz.toFixed(2)} MHz! Next revision: IC C = ${next.icCapPf} pF.`, `已在 ${res.freqMhz.toFixed(2)} MHz 锁定！下一版芯片电容 ${next.icCapPf} pF。`);
      }
    } else {
      flash = 0.45;
      status.textContent = tr(
        lang,
        `Off resonance (${res.freqMhz.toFixed(2)} MHz). Target is 13.56 ± ${g.TOLERANCE_MHZ} MHz.`,
        `偏离谐振（${res.freqMhz.toFixed(2)} MHz），目标为 13.56 ± ${g.TOLERANCE_MHZ} MHz。`
      );
    }
  };

  root.append(cv, el('div', { class: 'gm-controls' }, turnsSlider.wrap, capSlider.wrap, verifyBtn, resetBtn), status);

  const L = loop(dt => {
    flash = Math.max(0, flash - dt);
    grid(ctx, W, H, 22);
    const card = g.currentCard(state);
    const m = g.cardMetrics(state);

    // Header HUD
    ctx.fillStyle = C.ink; ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
    ctx.fillText(tr(lang, `Rev ${Math.min(state.lockedCount + 1, g.CARDS.length)}/${g.CARDS.length} · IC ${card.icCapPf} pF`, `第 ${Math.min(state.lockedCount + 1, g.CARDS.length)}/${g.CARDS.length} 版 · 芯片 ${card.icCapPf} pF`), 14, 22);
    ctx.textAlign = 'right'; ctx.fillStyle = m.locked ? '#3ddc84' : C.amber;
    ctx.fillText(`f0 ${m.freqMhz.toFixed(2)} MHz`, W - 14, 22);
    ctx.textAlign = 'start';

    // Left: planar spiral PCB preview (dark slate/teal/amber blueprint theme)
    ctx.fillStyle = '#0e2432'; ctx.strokeStyle = C.amber; ctx.lineWidth = 1.4;
    ctx.fillRect(14, 48, 104, 128); ctx.strokeRect(14, 48, 104, 128);
    ctx.strokeStyle = m.locked ? '#3ddc84' : C.teal; ctx.lineWidth = 1.3;
    for (let k = 0; k < state.turns; k++) {
      const pad = 6 + k * 4.5;
      if (pad < 46) ctx.strokeRect(14 + pad, 48 + pad, 104 - pad * 2, 128 - pad * 2);
    }
    ctx.fillStyle = C.dim; ctx.font = '10px ui-monospace, Menlo, monospace';
    ctx.fillText(`L ${m.lUh.toFixed(2)} uH`, 14, 196);
    ctx.fillText(`C ${m.totalPf} pF`, 14, 212);

    // Right: Frequency response plot (8..20 MHz)
    const gx = 136, gy = 48, gw = 248, gh = 132;
    ctx.fillStyle = '#091623'; ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = '#2d4b59'; ctx.strokeRect(gx, gy, gw, gh);
    const fMin = 8, fMax = 20;
    const xOf = (f: number) => gx + ((f - fMin) / (fMax - fMin)) * gw;

    // 13.56 MHz carrier band
    const tx = xOf(g.TARGET_MHZ);
    ctx.fillStyle = 'rgba(61,220,132,.18)';
    ctx.fillRect(xOf(g.TARGET_MHZ - g.TOLERANCE_MHZ), gy, xOf(g.TARGET_MHZ + g.TOLERANCE_MHZ) - xOf(g.TARGET_MHZ - g.TOLERANCE_MHZ), gh);
    ctx.strokeStyle = '#3ddc84'; ctx.setLineDash([4, 3]); ctx.beginPath();
    ctx.moveTo(tx, gy); ctx.lineTo(tx, gy + gh); ctx.stroke(); ctx.setLineDash([]);

    // Resonance curve
    ctx.strokeStyle = m.locked ? '#3ddc84' : C.amber; ctx.lineWidth = 2.2; ctx.beginPath();
    for (let px = 0; px <= gw; px += 2) {
      const f = fMin + (px / gw) * (fMax - fMin);
      const r = g.couplingResponse(f, m.freqMhz, card.qFactor);
      const py = gy + gh - 8 - r * (gh - 22);
      if (px === 0) ctx.moveTo(gx + px, py); else ctx.lineTo(gx + px, py);
    }
    ctx.stroke();

    ctx.fillStyle = C.dim; ctx.font = '10px ui-monospace, Menlo, monospace';
    ctx.fillText('8 MHz', gx, gy + gh + 16);
    ctx.textAlign = 'center'; ctx.fillStyle = '#3ddc84';
    ctx.fillText('13.56 MHz', tx, gy + gh + 16);
    ctx.textAlign = 'right'; ctx.fillStyle = C.dim;
    ctx.fillText('20 MHz', gx + gw, gy + gh + 16);
    ctx.textAlign = 'start';
    ctx.fillStyle = C.ink;
    ctx.fillText(tr(lang, `Coupling ${Math.round(m.coupling * 100)}% · NDEF`, `耦合强度 ${Math.round(m.coupling * 100)}% · NDEF`), gx, gy + gh + 34);

    if (flash > 0) {
      ctx.strokeStyle = C.red; ctx.globalAlpha = Math.min(1, flash * 2); ctx.lineWidth = 4;
      ctx.strokeRect(3, 3, W - 6, H - 6); ctx.globalAlpha = 1;
    }
  });

  return { destroy: () => { L.stop(); } };
}
