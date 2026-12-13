import { best, C, el, grid, loop, makeCanvas, slider, tr, type Game, type Lang } from './kit';
import * as g from './solarthermal.logic';

/* ========== Mengfu Solar Thermal Controller: Differential Hysteresis Loop ========== */
export default function mount(root: HTMLElement, lang: Lang): Game {
  const W = 400, H = 228;
  const { cv, ctx } = makeCanvas(W, H, tr(lang, 'Solar thermal collector and storage tank differential temperature loop simulation', '太阳能集热器与储水箱温差闭环循环仿真图'));
  let state = g.createSolarState(), running = false, flash = 0, shownBest = 0;

  const status = el('p', {
    class: 'gm-status',
    'aria-live': 'polite',
    text: tr(lang, 'Set differential pump turn-on ΔT and safety interlock to harvest solar heat across sun, cloud and night freeze.', '调节循环泵启动温差 ΔT 与安全联锁，在晴天、云层遮挡与夜间低温下高效储热并防故障。'),
  });
  const dtSlider = slider(tr(lang, 'Pump ΔT (°C)', '启泵温差 ΔT (°C)'), 2, 16, 1, state.deltaOnC, v => g.setDeltaOn(state, v));
  const interlockInput = el('input', { type: 'checkbox', checked: true, onchange: () => g.setInterlock(state, interlockInput.checked) }) as HTMLInputElement;
  const interlockWrap = el('label', { class: 'gm-check' }, interlockInput, el('span', { text: tr(lang, 'Safety interlock', '防干烧/防冻联锁') }));
  const startBtn = el('button', { class: 'gm-btn primary', type: 'button', 'data-gm-start': '', text: tr(lang, 'Start', '开始'), onclick: () => start() }) as HTMLButtonElement;

  const start = () => {
    const savedDelta = state.deltaOnC;
    const savedInterlock = state.interlockOn;
    state = g.createSolarState();
    g.setDeltaOn(state, savedDelta);
    g.setInterlock(state, savedInterlock);
    running = true;
    flash = 0;
    startBtn.textContent = tr(lang, 'Restart', '重新开始');
    status.textContent = tr(lang, 'Day-to-night cycle running: watch collector ΔT, pump cycling and safety interlocks.', '日夜循环测试已启动：观察集热温差、水泵启停与过温/防冻保护。');
  };

  root.append(cv, el('div', { class: 'gm-controls' }, startBtn, dtSlider.wrap, interlockWrap), status);

  const L = loop(dt => {
    if (running && !state.over) {
      g.stepSolar(state, dt);
      if (state.lastEvent === 'dryburn') {
        flash = 0.5;
        status.textContent = tr(lang, 'Collector over-temperature (dry-burn)! Enable safety interlock or lower ΔT.', '集热器过温干烧告警！请开启安全联锁或降低启泵温差 ΔT。');
      } else if (state.lastEvent === 'freeze') {
        flash = 0.5;
        status.textContent = tr(lang, 'Freeze warning in collector manifold! Enable anti-freeze interlock.', '集热管路低温冻裂告警！请开启低温防冻循环联锁。');
      } else if (state.lastEvent === 'done') {
        running = false;
        shownBest = best('solarthermal', state.energyScore, false);
        startBtn.textContent = tr(lang, 'Play again', '再来一局');
        status.textContent = tr(
          lang,
          `Cycle finished: tank ${state.tankC.toFixed(1)} °C, faults ${state.faults}, pump switches ${state.pumpSwitches}. Score ${state.energyScore} (best ${shownBest}).`,
          `周期结束：水箱 ${state.tankC.toFixed(1)} °C，故障 ${state.faults} 次，启停 ${state.pumpSwitches} 次。得分 ${state.energyScore}（最高 ${shownBest}）。`
        );
      }
    }
    flash = Math.max(0, flash - dt);
    grid(ctx, W, H, 22);

    // Header
    ctx.fillStyle = C.ink; ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
    const phaseLabel = state.t < 6.5 ? tr(lang, 'MIDDAY SUN', '强日照') : state.t < 12 ? tr(lang, 'CLOUD PASS', '多云波动') : tr(lang, 'NIGHT FREEZE', '夜间低温');
    ctx.fillText(`${phaseLabel} · ${state.t.toFixed(1)}/${g.DURATION_S} s`, 14, 22);
    ctx.textAlign = 'right'; ctx.fillStyle = state.pumpOn ? '#3ddc84' : C.dim;
    ctx.fillText(state.pumpOn ? tr(lang, 'PUMP ON', '循环泵开启') : tr(lang, 'PUMP IDLE', '循环泵待机'), W - 14, 22);
    ctx.textAlign = 'start';

    // Collector box (left) & Storage tank (middle)
    ctx.fillStyle = '#0f2533'; ctx.strokeStyle = state.reliefActive ? C.red : C.amber; ctx.lineWidth = 1.8;
    ctx.fillRect(18, 44, 108, 128); ctx.strokeRect(18, 44, 108, 128);
    // Vacuum tubes
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = `rgba(255, 180, 90, ${0.16 + state.irradiance * 0.45})`;
      ctx.fillRect(28 + i * 24, 56, 14, 72);
    }
    ctx.fillStyle = C.amber; ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
    ctx.fillText(`${state.collectorC.toFixed(1)} °C`, 34, 156);

    // Storage tank
    ctx.fillStyle = '#0f2533'; ctx.strokeStyle = C.teal; ctx.lineWidth = 1.8;
    ctx.fillRect(166, 44, 96, 128); ctx.strokeRect(166, 44, 96, 128);
    const fillH = Math.max(12, Math.min(108, ((state.tankC - 15) / 55) * 108));
    ctx.fillStyle = state.tankC >= 46 ? 'rgba(255, 160, 90, .42)' : 'rgba(124, 224, 210, .34)';
    ctx.fillRect(170, 168 - fillH, 88, fillH);
    ctx.fillStyle = C.ink;
    ctx.fillText(`${state.tankC.toFixed(1)} °C`, 182, 156);

    // Pipes + pump indicator
    ctx.strokeStyle = state.pumpOn ? C.teal : '#385b66'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(126, 78); ctx.lineTo(166, 78); ctx.moveTo(126, 134); ctx.lineTo(166, 134); ctx.stroke();
    ctx.beginPath(); ctx.arc(146, 134, 10, 0, Math.PI * 2);
    ctx.fillStyle = state.pumpOn ? '#143f3a' : '#0b1823'; ctx.fill();
    ctx.strokeStyle = state.pumpOn ? '#3ddc84' : '#4a6a78'; ctx.stroke();

    // Right column telemetry
    const rx = 278;
    ctx.fillStyle = C.dim; ctx.font = '10.5px ui-monospace, Menlo, monospace';
    ctx.fillText(`ΔT = ${(state.collectorC - state.tankC).toFixed(1)} °C`, rx, 60);
    ctx.fillText(tr(lang, `Sun ${Math.round(state.irradiance * 100)}%`, `日照 ${Math.round(state.irradiance * 100)}%`), rx, 82);
    ctx.fillText(tr(lang, `Amb ${state.ambientC.toFixed(0)} °C`, `环境 ${state.ambientC.toFixed(0)} °C`), rx, 104);
    ctx.fillText(tr(lang, `Switches ${state.pumpSwitches}`, `启停 ${state.pumpSwitches} 次`), rx, 126);
    ctx.fillStyle = state.faults > 0 ? C.red : '#3ddc84';
    ctx.fillText(tr(lang, `Faults ${state.faults}`, `故障 ${state.faults} 次`), rx, 148);
    ctx.fillStyle = state.reliefActive || state.freezeActive ? C.amber : C.dim;
    const guardTxt = state.reliefActive ? tr(lang, 'VENT RELIEF', '过温泄放') : state.freezeActive ? tr(lang, 'ANTI-FREEZE', '防冻循环') : tr(lang, 'GUARD IDLE', '联锁待命');
    ctx.fillText(guardTxt, rx, 170);

    // Progress bar at bottom
    ctx.fillStyle = '#152d3c'; ctx.fillRect(18, 194, W - 36, 12);
    ctx.fillStyle = C.blue; ctx.fillRect(18, 194, (W - 36) * (state.t / g.DURATION_S), 12);

    if (flash > 0) {
      ctx.strokeStyle = C.red; ctx.globalAlpha = Math.min(1, flash * 2); ctx.lineWidth = 4;
      ctx.strokeRect(3, 3, W - 6, H - 6); ctx.globalAlpha = 1;
    }
  });

  return { destroy: () => { L.stop(); running = false; } };
}
