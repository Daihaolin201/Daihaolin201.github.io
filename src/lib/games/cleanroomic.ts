import { best, C, el, grid, loop, makeCanvas, slider, tr, type Game, type Lang } from './kit';
import * as g from './cleanroomic.logic';

/* ========== EEEN20232 Cleanroom Silicon-Wafer PMOS: Probe-Station I-V & LCR C-V ========== */
export default function mount(root: HTMLElement, lang: Lang): Game {
  const W = 400, H = 232;
  const { cv, ctx } = makeCanvas(W, H, tr(lang, 'PMOS silicon cross-section inversion channel, I_D-V_DS output curve and Agilent E4980A C-V curve', 'PMOS 硅晶圆反型沟道截面、I_D-V_DS 输出曲线与 Agilent E4980A C-V 曲线'));
  let state = g.createCleanroomState(), shownBest = 0, flash = 0;

  const status = el('p', {
    class: 'gm-status',
    'aria-live': 'polite',
    text: tr(lang, 'Adjust |V_GS| bias and thermal SiO2 thickness t_ox to match each die target (I_D and C_ox), then click Log probe.', '调节栅压 |V_GS| 与热氧化层厚度 t_ox，匹配每颗晶圆器件的 I_D 与 C_ox 指标后点击“记录探针”。'),
  });

  const vgsSlider = slider('|V_GS| (V)', 0, 5.0, 0.1, state.vgsAbs, v => { state.vgsAbs = v; });
  const toxSlider = slider('SiO2 t_ox (nm)', 30, 100, 1, state.toxNm, v => { state.toxNm = v; });
  const syncSliders = () => {
    vgsSlider.input.value = String(state.vgsAbs); vgsSlider.out.textContent = state.vgsAbs.toFixed(1);
    toxSlider.input.value = String(state.toxNm); toxSlider.out.textContent = String(state.toxNm);
  };

  const probeBtn = el('button', { class: 'gm-btn primary', type: 'button', 'data-gm-start': '', text: tr(lang, 'Log probe', '记录探针'), onclick: () => onProbe() }) as HTMLButtonElement;
  const resetBtn = el('button', { class: 'gm-btn', type: 'button', text: tr(lang, 'Reset', '重置'), onclick: () => reset() }) as HTMLButtonElement;

  const reset = () => {
    state = g.createCleanroomState();
    flash = 0;
    syncSliders();
    status.textContent = tr(lang, 'Wafer die 1 loaded on probe station. Match target I_D and C_ox.', '第 1 颗晶圆器件已上台，请匹配目标 I_D 与 C_ox。');
  };

  const onProbe = () => {
    if (state.over) { reset(); return; }
    const res = g.recordProbe(state);
    if (res.locked) {
      if (state.over) {
        shownBest = best('cleanroomic', state.checks, true);
        status.textContent = tr(
          lang,
          `All ${g.SPECS.length} wafer specs characterised in ${state.checks} probes. Best: ${shownBest}.`,
          `全部 ${g.SPECS.length} 组晶圆指标表征完成，共测试 ${state.checks} 次。最佳记录：${shownBest} 次。`
        );
      } else {
        const next = g.currentSpec(state);
        status.textContent = tr(lang, `Die verified! Next spec: ${next.nameEn} (I_D=${next.targetIdMa} mA, C_ox=${next.targetCoxPf} pF).`, `测点通过！下一指标：${next.nameZh}（I_D=${next.targetIdMa} mA，C_ox=${next.targetCoxPf} pF）。`);
      }
    } else {
      flash = 0.45;
      const spec = g.currentSpec(state);
      status.textContent = tr(
        lang,
        `Out of spec: got I_D=${res.idSatMa.toFixed(2)} mA (target ${spec.targetIdMa}), C_ox=${res.coxPf} pF (target ${spec.targetCoxPf}).`,
        `指标未命中：当前 I_D=${res.idSatMa.toFixed(2)} mA（目标 ${spec.targetIdMa}），C_ox=${res.coxPf} pF（目标 ${spec.targetCoxPf}）。`
      );
    }
  };

  root.append(cv, el('div', { class: 'gm-controls' }, vgsSlider.wrap, toxSlider.wrap, probeBtn, resetBtn), status);

  const L = loop(dt => {
    flash = Math.max(0, flash - dt);
    grid(ctx, W, H, 22);
    const spec = g.currentSpec(state);
    const m = g.probeMetrics(state);

    // Header
    ctx.fillStyle = C.ink; ctx.font = 'bold 11.5px ui-monospace, Menlo, monospace';
    ctx.fillText(tr(lang, `Die ${Math.min(state.passed + 1, g.SPECS.length)}/${g.SPECS.length} · ${spec.nameEn}`, `器件 ${Math.min(state.passed + 1, g.SPECS.length)}/${g.SPECS.length} · ${spec.nameZh}`), 14, 20);
    ctx.textAlign = 'right'; ctx.fillStyle = m.locked ? '#3ddc84' : C.amber;
    ctx.fillText(m.locked ? tr(lang, 'IN SPEC', '命中指标') : tr(lang, 'TUNING', '调参中'), W - 14, 20);
    ctx.textAlign = 'start';

    // Left: Silicon-wafer PMOS cross-section
    const sx = 14, sy = 36, sw = 152, sh = 148;
    ctx.fillStyle = '#091623'; ctx.fillRect(sx, sy, sw, sh);
    ctx.strokeStyle = '#2d4b59'; ctx.strokeRect(sx, sy, sw, sh);

    // n-Si substrate
    ctx.fillStyle = '#122938'; ctx.fillRect(sx + 8, sy + 72, sw - 16, 68);
    // p+ source & drain boron diffusions
    ctx.fillStyle = '#413218'; ctx.strokeStyle = C.amber; ctx.lineWidth = 1.2;
    ctx.fillRect(sx + 14, sy + 72, 34, 24); ctx.strokeRect(sx + 14, sy + 72, 34, 24);
    ctx.fillRect(sx + sw - 48, sy + 72, 34, 24); ctx.strokeRect(sx + sw - 48, sy + 72, 34, 24);
    // Inversion p-channel thickness responds to |V_GS| > |V_th|
    if (m.inverted) {
      const chH = Math.min(12, 2 + (state.vgsAbs - g.VTH_ABS) * 2.5);
      ctx.fillStyle = 'rgba(124,224,210,.55)';
      ctx.fillRect(sx + 48, sy + 72, sw - 96, chH);
    }
    // Thermal SiO2 gate oxide (height scales with t_ox)
    const oxH = 5 + ((state.toxNm - 30) / 70) * 14;
    ctx.fillStyle = '#1d4d58'; ctx.strokeStyle = C.teal;
    ctx.fillRect(sx + 42, sy + 72 - oxH, sw - 84, oxH);
    // Al gate, source, drain metal pads
    ctx.fillStyle = '#9fd9d3';
    ctx.fillRect(sx + 48, sy + 72 - oxH - 10, sw - 96, 10);
    ctx.fillRect(sx + 20, sy + 58, 18, 14);
    ctx.fillRect(sx + sw - 38, sy + 58, 18, 14);

    ctx.fillStyle = C.dim; ctx.font = '9.5px ui-monospace, Menlo, monospace';
    ctx.fillText('p+ S', sx + 18, sy + 88); ctx.fillText('p+ D', sx + sw - 44, sy + 88);
    ctx.fillText('n-Si WAFER', sx + 44, sy + 128);
    ctx.fillStyle = m.inverted ? C.teal : C.dim;
    ctx.fillText(m.inverted ? tr(lang, 'CHANNEL ON', '反型沟道导通') : tr(lang, 'CUTOFF', '沟道截止'), sx + 44, sy + 108);

    // Top-right: PMOS I_D vs |V_DS| curve
    const gx = 178, gy = 36, gw = 208, gh = 78;
    ctx.fillStyle = '#091623'; ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = '#2d4b59'; ctx.strokeRect(gx, gy, gw, gh);
    const idMax = 12;
    const yId = (id: number) => gy + gh - 8 - Math.min(1, id / idMax) * (gh - 18);
    // Target band
    ctx.fillStyle = 'rgba(61,220,132,.16)';
    const yTop = yId(spec.targetIdMa + spec.tolIdMa);
    const yBot = yId(Math.max(0, spec.targetIdMa - spec.tolIdMa));
    ctx.fillRect(gx + gw * 0.55, yTop, gw * 0.43, Math.max(4, yBot - yTop));
    ctx.strokeStyle = m.idOk ? '#3ddc84' : C.amber; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const vds = (i / 40) * 5.0;
      const id = g.pmosDrainCurrentMa(state.vgsAbs, vds, state.toxNm);
      const px = gx + 6 + (i / 40) * (gw - 12);
      const py = yId(id);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = C.dim; ctx.font = '9.5px ui-monospace, Menlo, monospace';
    ctx.fillText(`I_D=${m.idSatMa.toFixed(2)} mA (tgt ${spec.targetIdMa})`, gx + 6, gy + 13);

    // Bottom-right: Agilent E4980A MOS C-V curve
    const cy = 122, ch = 62;
    ctx.fillStyle = '#091623'; ctx.fillRect(gx, cy, gw, ch);
    ctx.strokeStyle = '#2d4b59'; ctx.strokeRect(gx, cy, gw, ch);
    ctx.strokeStyle = m.coxOk ? '#3ddc84' : C.blue; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const vg = -4 + (i / 40) * 8;
      const cap = m.coxPf * g.mosCvRatio(vg);
      const px = gx + 6 + (i / 40) * (gw - 12);
      const py = cy + ch - 6 - Math.min(1, cap / 120) * (ch - 18);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = C.dim;
    ctx.fillText(`E4980A C_ox=${m.coxPf} pF (tgt ${spec.targetCoxPf})`, gx + 6, cy + 13);

    // Footer summary
    ctx.fillStyle = C.ink; ctx.font = '10.5px ui-monospace, Menlo, monospace';
    ctx.fillText(`|V_GS|=${state.vgsAbs.toFixed(1)} V · SiO2=${state.toxNm} nm · |V_th|=${g.VTH_ABS} V`, 14, 212);

    if (flash > 0) {
      ctx.strokeStyle = C.red; ctx.globalAlpha = Math.min(1, flash * 2); ctx.lineWidth = 4;
      ctx.strokeRect(3, 3, W - 6, H - 6); ctx.globalAlpha = 1;
    }
  });

  return { destroy: () => { L.stop(); } };
}
