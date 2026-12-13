import { best, C, el, grid, loop, makeCanvas, slider, tr, type Game, type Lang } from './kit';
import * as g from './wallclimber.logic';

/* ========== Mengfu Wall-Climber: Eight-Servo Gait & Vacuum Adhesion ========== */
export default function mount(root: HTMLElement, lang: Lang): Game {
  const W = 400, H = 228;
  const { cv, ctx } = makeCanvas(W, H, tr(lang, 'Eight-servo wall-climbing robot gait phase and abdominal vacuum stability view', '八舵机连杆爬墙机器人步态相位与负压吸附仿真图'));
  let state = g.createClimberState(), running = false, flash = 0, shownBest = 0;

  const status = el('p', {
    class: 'gm-status',
    'aria-live': 'polite',
    text: tr(lang, 'Set vacuum pump PWM and alternating gait cadence to climb four surfaces without losing suction seal.', '调节负压泵 PWM 与交替步态频率，在保持吸附密封的前提下爬完四段墙面。'),
  });
  const pumpSlider = slider(tr(lang, 'Vacuum PWM (%)', '负压 PWM (%)'), 20, 100, 2, state.pumpPwm, v => g.setPumpPwm(state, v));
  const cadenceSlider = slider(tr(lang, 'Gait (Hz)', '步态频率 (Hz)'), 0.4, 2.4, 0.1, state.cadenceHz, v => g.setCadence(state, v));
  const startBtn = el('button', { class: 'gm-btn primary', type: 'button', 'data-gm-start': '', text: tr(lang, 'Start', '开始'), onclick: () => start() }) as HTMLButtonElement;

  const syncSliders = () => {
    pumpSlider.input.value = String(state.pumpPwm); pumpSlider.out.textContent = String(state.pumpPwm);
    cadenceSlider.input.value = String(state.cadenceHz); cadenceSlider.out.textContent = state.cadenceHz.toFixed(1);
  };

  const start = () => {
    state = g.createClimberState();
    running = true;
    flash = 0;
    syncSliders();
    startBtn.textContent = tr(lang, 'Restart', '重新开始');
    const surf = g.currentSurface(state);
    status.textContent = tr(lang, `Climbing ${surf.nameEn}: keep vacuum ≥ ${surf.minVacuumKpa} kPa.`, `正在攀爬${surf.nameZh}：保持负压 ≥ ${surf.minVacuumKpa} kPa。`);
  };

  root.append(cv, el('div', { class: 'gm-controls' }, startBtn, pumpSlider.wrap, cadenceSlider.wrap), status);

  const L = loop(dt => {
    if (running && !state.over) {
      g.stepClimber(state, dt);
      if (state.lastEvent === 'slip') {
        flash = 0.5;
        status.textContent = tr(lang, 'Vacuum seal dropped! Raise pump PWM or lower gait cadence.', '负压吸附不足导致打滑！请提高负压 PWM 或降低步态频率。');
      } else if (state.lastEvent === 'segment') {
        if (state.over) {
          running = false;
          shownBest = best('wallclimber', state.score, false);
          startBtn.textContent = tr(lang, 'Play again', '再来一局');
          status.textContent = tr(
            lang,
            `All ${g.SURFACES.length} wall segments climbed. Score ${state.score}, slips ${state.slips}. Best: ${shownBest}.`,
            `全部 ${g.SURFACES.length} 段墙面攀爬完成。得分 ${state.score}，打滑 ${state.slips} 次。最高分：${shownBest}。`
          );
        } else {
          const next = g.currentSurface(state);
          status.textContent = tr(lang, `Next surface: ${next.nameEn} (min vacuum ${next.minVacuumKpa} kPa).`, `进入下一段：${next.nameZh}（最低负压 ${next.minVacuumKpa} kPa）。`);
        }
      }
    }
    flash = Math.max(0, flash - dt);
    grid(ctx, W, H, 22);

    const surf = g.currentSurface(state);
    // Header HUD
    ctx.fillStyle = C.ink; ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
    ctx.fillText(tr(lang, `Wall ${Math.min(state.completed + 1, g.SURFACES.length)}/${g.SURFACES.length} · ${surf.nameEn}`, `墙面 ${Math.min(state.completed + 1, g.SURFACES.length)}/${g.SURFACES.length} · ${surf.nameZh}`), 14, 22);
    ctx.textAlign = 'right'; ctx.fillStyle = C.teal;
    ctx.fillText(tr(lang, `Score ${state.score}`, `得分 ${state.score}`), W - 14, 22);
    ctx.textAlign = 'start';

    // Left: Vertical wall climb track & 8-servo robot icon
    const wx = 18, wy = 36, ww = 166, wh = 176;
    ctx.fillStyle = '#091623'; ctx.fillRect(wx, wy, ww, wh);
    ctx.strokeStyle = '#2d4b59'; ctx.strokeRect(wx, wy, ww, wh);

    const prog = Math.min(1, state.distCm / surf.targetDistCm);
    const rx = wx + ww / 2;
    const ry = wy + wh - 34 - prog * (wh - 70);

    // Goal line
    ctx.strokeStyle = '#3ddc84'; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(wx + 8, wy + 24); ctx.lineTo(wx + ww - 8, wy + 24); ctx.stroke();
    ctx.setLineDash([]);

    // 4 alternating linkage legs (pair A & pair B)
    const swingA = Math.sin(state.phase * Math.PI * 2) * 9;
    const swingB = -swingA;
    const legs: [number, number, number][] = [
      [-1, -14, swingA], [1, -14, swingB],
      [-1, 14, swingB], [1, 14, swingA],
    ];
    for (const [side, dy, sw] of legs) {
      const lx = rx + side * 24, ly = ry + dy;
      const fx = rx + side * 44, fy = ry + dy + sw;
      ctx.strokeStyle = sw > 0 ? C.amber : C.teal; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.fillStyle = sw > 0 ? C.amber : '#3ddc84';
      ctx.beginPath(); ctx.arc(fx, fy, 4, 0, Math.PI * 2); ctx.fill();
    }

    // Robot deck & vacuum chamber
    ctx.fillStyle = '#14323f'; ctx.strokeStyle = C.teal; ctx.lineWidth = 2;
    ctx.fillRect(rx - 24, ry - 20, 48, 40); ctx.strokeRect(rx - 24, ry - 20, 48, 40);
    ctx.beginPath(); ctx.arc(rx, ry, 10, 0, Math.PI * 2);
    ctx.fillStyle = state.vacuumKpa >= surf.minVacuumKpa ? 'rgba(124,224,210,.28)' : 'rgba(255,122,110,.35)';
    ctx.fill(); ctx.strokeStyle = state.vacuumKpa >= surf.minVacuumKpa ? C.teal : C.red; ctx.stroke();

    // Right: Vacuum, stability and climb progress gauges
    const gx = 204, gw = 180;
    ctx.fillStyle = C.dim; ctx.font = '11px ui-monospace, Menlo, monospace';
    ctx.fillText(tr(lang, `Vacuum ${state.vacuumKpa.toFixed(0)} kPa (min ${surf.minVacuumKpa})`, `负压 ${state.vacuumKpa.toFixed(0)} kPa（下限 ${surf.minVacuumKpa}）`), gx, 56);
    ctx.fillStyle = '#152d3c'; ctx.fillRect(gx, 64, gw, 14);
    ctx.fillStyle = state.vacuumKpa >= surf.minVacuumKpa + 4 ? C.teal : C.amber;
    ctx.fillRect(gx, 64, gw * Math.min(1, state.vacuumKpa / g.MAX_VACUUM_KPA), 14);
    const minX = gx + (surf.minVacuumKpa / g.MAX_VACUUM_KPA) * gw;
    ctx.strokeStyle = C.red; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(minX, 60); ctx.lineTo(minX, 82); ctx.stroke();

    ctx.fillStyle = C.dim;
    ctx.fillText(tr(lang, `Anti-tip stability ${Math.round(state.stability)}%`, `抗倾覆稳定度 ${Math.round(state.stability)}%`), gx, 108);
    ctx.fillStyle = '#152d3c'; ctx.fillRect(gx, 116, gw, 14);
    ctx.fillStyle = state.stability >= 60 ? '#3ddc84' : C.amber;
    ctx.fillRect(gx, 116, gw * Math.min(1, state.stability / 100), 14);

    ctx.fillStyle = C.dim;
    ctx.fillText(tr(lang, `Climb ${Math.round(state.distCm)} / ${surf.targetDistCm} cm`, `攀爬进度 ${Math.round(state.distCm)} / ${surf.targetDistCm} cm`), gx, 160);
    ctx.fillStyle = '#152d3c'; ctx.fillRect(gx, 168, gw, 12);
    ctx.fillStyle = C.blue; ctx.fillRect(gx, 168, gw * prog, 12);

    ctx.fillStyle = C.dim;
    ctx.fillText(tr(lang, `Slips: ${state.slips} · 8-CH PWM`, `打滑：${state.slips} 次 · 八路 PWM`), gx, 206);

    if (flash > 0) {
      ctx.strokeStyle = C.red; ctx.globalAlpha = Math.min(1, flash * 2); ctx.lineWidth = 4;
      ctx.strokeRect(3, 3, W - 6, H - 6); ctx.globalAlpha = 1;
    }
  });

  return { destroy: () => { L.stop(); running = false; } };
}
