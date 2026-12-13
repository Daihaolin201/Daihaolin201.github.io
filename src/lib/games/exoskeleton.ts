import { best, C, el, grid, loop, makeCanvas, slider, tr, type Game, type Lang } from './kit';
import * as g from './exoskeleton.logic';

/* ========== Mengfu Exoskeleton: Cable Assist Balance ========== */
export default function mount(root: HTMLElement, lang: Lang): Game {
  const W = 400, H = 228;
  const { cv, ctx } = makeCanvas(W, H, tr(lang, 'Cable-driven upper-limb exoskeleton torque and arm-angle gauge', '上肢绳驱外骨骼助力与手臂角度仿真图'));
  let state = g.createExoState(), running = false, flash = 0, shownBest = 0;

  const status = el('p', {
    class: 'gm-status',
    'aria-live': 'polite',
    text: tr(lang, 'Tune cable assist tension to hold each payload inside the target angle band without triggering the limit cut-off.', '调节拉索助力张力，将不同负载稳在目标角度区间内且不触发过载限位切断。'),
  });
  const assistSlider = slider(tr(lang, 'Assist (N)', '助力 (N)'), 0, 240, 2, state.assistN, v => {
    g.setAssist(state, v);
  });
  const startBtn = el('button', { class: 'gm-btn primary', type: 'button', 'data-gm-start': '', text: tr(lang, 'Start', '开始'), onclick: () => start() }) as HTMLButtonElement;
  const downBtn = el('button', { class: 'gm-btn', type: 'button', text: '−10 N', onclick: () => bump(-10) }) as HTMLButtonElement;
  const upBtn = el('button', { class: 'gm-btn', type: 'button', text: '+10 N', onclick: () => bump(10) }) as HTMLButtonElement;

  const syncSlider = () => {
    assistSlider.input.value = String(state.assistN);
    assistSlider.out.textContent = String(state.assistN);
  };
  const bump = (delta: number) => {
    if (!running) return;
    g.setAssist(state, state.assistN + delta);
    syncSlider();
  };
  const start = () => {
    state = g.createExoState();
    running = true;
    flash = 0;
    syncSlider();
    startBtn.textContent = tr(lang, 'Restart', '重新开始');
    status.textContent = tr(lang, 'Hold the arm inside the green arc for 1.6 s while staying below the red tension limit.', '将手臂稳在绿色目标弧内 1.6 秒，同时保持张力低于红色限位阈值。');
  };

  root.append(cv, el('div', { class: 'gm-controls' }, startBtn, downBtn, upBtn, assistSlider.wrap), status);

  const key = (e: KeyboardEvent) => {
    if (!running || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { bump(8); e.preventDefault(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { bump(-8); e.preventDefault(); }
  };
  window.addEventListener('keydown', key);

  const L = loop(dt => {
    if (running && !state.over) {
      g.stepExo(state, dt);
      syncSlider();
      if (state.lastEvent === 'cutoff') {
        flash = 0.55;
        status.textContent = tr(lang, 'Over-tension limit cut-off triggered! Motor drive dropped to safe tension.', '触发过载限位切断！电机已回落至安全张力。');
      } else if (state.lastEvent === 'locked') {
        if (state.over) {
          running = false;
          shownBest = best('exoskeleton', state.score, false);
          startBtn.textContent = tr(lang, 'Play again', '再来一局');
          status.textContent = tr(
            lang,
            `All ${g.TASKS.length} lifts balanced. Score ${state.score}, limit cut-offs ${state.cutoffs}. Best: ${shownBest}.`,
            `全部 ${g.TASKS.length} 组负载配平完成。得分 ${state.score}，限位切断 ${state.cutoffs} 次。最高分：${shownBest}。`
          );
        } else {
          const next = g.currentTask(state);
          status.textContent = tr(lang, `Next lift: ${next.loadKg} kg to ${next.targetDeg}° (limit ${next.maxTensionN} N).`, `下一组负载：${next.loadKg} kg，目标 ${next.targetDeg}°（限位 ${next.maxTensionN} N）。`);
        }
      }
    }
    flash = Math.max(0, flash - dt);
    grid(ctx, W, H, 22);

    const task = g.currentTask(state);
    // HUD
    ctx.fillStyle = C.ink; ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
    ctx.fillText(tr(lang, `Lift ${Math.min(state.completed + 1, g.TASKS.length)}/${g.TASKS.length} · ${task.loadKg} kg`, `第 ${Math.min(state.completed + 1, g.TASKS.length)}/${g.TASKS.length} 组 · ${task.loadKg} kg`), 14, 22);
    ctx.textAlign = 'right'; ctx.fillStyle = C.teal;
    ctx.fillText(tr(lang, `Score ${state.score}`, `得分 ${state.score}`), W - 14, 22);
    ctx.textAlign = 'start';

    // Pivot & arm arc
    const px = 112, py = 148, armLen = 88;
    const toCanvasRad = (deg: number) => Math.PI / 2 - (deg * Math.PI) / 180;
    ctx.strokeStyle = '#254252'; ctx.lineWidth = 10; ctx.beginPath();
    ctx.arc(px, py, armLen, toCanvasRad(90), toCanvasRad(5)); ctx.stroke();

    // Target band arc
    ctx.strokeStyle = 'rgba(61,220,132,.45)'; ctx.lineWidth = 12; ctx.beginPath();
    ctx.arc(px, py, armLen, toCanvasRad(task.targetDeg + g.BAND_DEG), toCanvasRad(task.targetDeg - g.BAND_DEG)); ctx.stroke();

    // Back spine & motor drum
    ctx.fillStyle = '#153140'; ctx.strokeStyle = C.blue; ctx.lineWidth = 2;
    ctx.fillRect(px - 34, py - 74, 18, 96); ctx.strokeRect(px - 34, py - 74, 18, 96);
    ctx.beginPath(); ctx.arc(px - 25, py - 46, 12, 0, Math.PI * 2); ctx.fillStyle = '#091623'; ctx.fill(); ctx.strokeStyle = C.amber; ctx.stroke();

    // Arm linkage + payload
    const aRad = toCanvasRad(state.angleDeg);
    const ax = px + Math.cos(aRad) * armLen, ay = py + Math.sin(aRad) * armLen;
    ctx.strokeStyle = C.amber; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(px - 18, py - 54); ctx.lineTo(px + Math.cos(aRad) * 52, py + Math.sin(aRad) * 52); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = C.teal; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.fillStyle = C.amber; ctx.fillRect(ax - 11, ay - 6, 22, 16);
    ctx.fillStyle = '#061520'; ctx.font = 'bold 9.5px ui-monospace, Menlo, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`${task.loadKg}k`, ax, ay + 5); ctx.textAlign = 'start';

    // Right side gauges: Tension vs limit + hold progress
    const gx = 236, gw = 148;
    ctx.fillStyle = C.dim; ctx.font = '11px ui-monospace, Menlo, monospace';
    ctx.fillText(tr(lang, `Tension ${state.assistN} / ${task.maxTensionN} N`, `张力 ${state.assistN} / ${task.maxTensionN} N`), gx, 62);
    ctx.fillStyle = '#152d3c'; ctx.fillRect(gx, 70, gw, 14);
    const tRatio = Math.min(1, state.assistN / 240);
    const limX = gx + (task.maxTensionN / 240) * gw;
    ctx.fillStyle = state.assistN > task.maxTensionN * 0.9 ? C.red : C.amber;
    ctx.fillRect(gx, 70, tRatio * gw, 14);
    ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(limX, 66); ctx.lineTo(limX, 88); ctx.stroke();

    ctx.fillStyle = C.dim;
    ctx.fillText(tr(lang, `Angle ${Math.round(state.angleDeg)}° (target ${task.targetDeg}°)`, `角度 ${Math.round(state.angleDeg)}°（目标 ${task.targetDeg}°）`), gx, 114);
    ctx.fillText(tr(lang, `Hold ${(state.holdTime).toFixed(1)} / ${g.HOLD_SECONDS} s`, `稳态 ${state.holdTime.toFixed(1)} / ${g.HOLD_SECONDS} s`), gx, 144);
    ctx.fillStyle = '#152d3c'; ctx.fillRect(gx, 152, gw, 12);
    ctx.fillStyle = '#3ddc84'; ctx.fillRect(gx, 152, gw * Math.min(1, state.holdTime / g.HOLD_SECONDS), 12);

    ctx.fillStyle = C.dim;
    ctx.fillText(tr(lang, `Limit cut-offs: ${state.cutoffs}`, `过载切断：${state.cutoffs} 次`), gx, 192);

    if (flash > 0) {
      ctx.strokeStyle = C.red; ctx.globalAlpha = Math.min(1, flash * 1.8); ctx.lineWidth = 5;
      ctx.strokeRect(3, 3, W - 6, H - 6); ctx.globalAlpha = 1;
    }
  });

  return { destroy: () => { L.stop(); running = false; window.removeEventListener('keydown', key); } };
}
