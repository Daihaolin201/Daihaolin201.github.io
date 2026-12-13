import { best, C, el, grid, loop, makeCanvas, slider, tr, type Game, type Lang } from './kit';
import * as g from './quadrotor.logic';

/* ========== Mengfu Quadrotor: M8N-GPS Cascaded PID Hover Hold ========== */
export default function mount(root: HTMLElement, lang: Lang): Game {
  const W = 400, H = 228;
  const { cv, ctx } = makeCanvas(W, H, tr(lang, 'M8N-GPS quadrotor hover target zone and cascaded PID error telemetry', 'M8N GPS 四旋翼定点悬停目标区与串级 PID 误差仿真图'));
  let state = g.createQuadState(), running = false, flash = 0, shownBest = 0;

  const status = el('p', {
    class: 'gm-status',
    'aria-live': 'polite',
    text: tr(lang, 'Tune position stiffness Kp and attitude damping Kd to hold the quadrotor inside the green M8N GPS hover ring.', '调节外环位置增益 Kp 与内环姿态阻尼 Kd，在阵风中将四旋翼稳在绿色悬停目标环内。'),
  });
  const kpSlider = slider('Kp', 1.0, 12.0, 0.2, state.kp, v => g.setGains(state, v, state.kd));
  const kdSlider = slider('Kd', 0.4, 6.0, 0.2, state.kd, v => g.setGains(state, state.kp, v));
  const startBtn = el('button', { class: 'gm-btn primary', type: 'button', 'data-gm-start': '', text: tr(lang, 'Start', '开始'), onclick: () => start() }) as HTMLButtonElement;

  const syncSliders = () => {
    kpSlider.input.value = String(state.kp); kpSlider.out.textContent = state.kp.toFixed(1);
    kdSlider.input.value = String(state.kd); kdSlider.out.textContent = state.kd.toFixed(1);
  };

  const start = () => {
    state = g.createQuadState();
    running = true;
    flash = 0;
    syncSliders();
    startBtn.textContent = tr(lang, 'Restart', '重新开始');
    const st = g.currentStage(state);
    status.textContent = tr(lang, `Stage 1 (${st.nameEn}): hold inside ${g.TARGET_RADIUS} m radius for ${st.holdGoalS} s.`, `第 1 阶段（${st.nameZh}）：稳在 ${g.TARGET_RADIUS} m 半径内 ${st.holdGoalS} 秒。`);
  };

  root.append(cv, el('div', { class: 'gm-controls' }, startBtn, kpSlider.wrap, kdSlider.wrap), status);

  const L = loop(dt => {
    if (running && !state.over) {
      g.stepQuad(state, dt);
      if (state.lastEvent === 'failsafe') {
        flash = 0.5;
        status.textContent = tr(lang, 'FS-iA6B geofence reset triggered! Increase Kp and Kd damping together.', '触发 FS-iA6B 围栏复位！请同步提高 Kp 刚度与 Kd 阻尼。');
      } else if (state.lastEvent === 'locked') {
        if (state.over) {
          running = false;
          shownBest = best('quadrotor', state.score, false);
          startBtn.textContent = tr(lang, 'Play again', '再来一局');
          status.textContent = tr(
            lang,
            `All ${g.STAGES.length} gust stages held cleanly. Score ${state.score}, resets ${state.failsafes}. Best: ${shownBest}.`,
            `全部 ${g.STAGES.length} 级阵风悬停测试通过。得分 ${state.score}，复位 ${state.failsafes} 次。最高分：${shownBest}。`
          );
        } else {
          const next = g.currentStage(state);
          status.textContent = tr(lang, `Stage locked! Next: ${next.nameEn}.`, `悬停锁定！下一阶段：${next.nameZh}。`);
        }
      }
    }
    flash = Math.max(0, flash - dt);
    grid(ctx, W, H, 22);

    const st = g.currentStage(state);
    const err = g.hoverError(state);

    // Header
    ctx.fillStyle = C.ink; ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
    ctx.fillText(tr(lang, `Stage ${Math.min(state.completed + 1, g.STAGES.length)}/${g.STAGES.length} · ${st.nameEn}`, `阶段 ${Math.min(state.completed + 1, g.STAGES.length)}/${g.STAGES.length} · ${st.nameZh}`), 14, 22);
    ctx.textAlign = 'right'; ctx.fillStyle = C.teal;
    ctx.fillText(tr(lang, `Score ${state.score}`, `得分 ${state.score}`), W - 14, 22);
    ctx.textAlign = 'start';

    // Left: Hover arena (X vs Z)
    const cx = 108, cy = 124, scale = 32;
    ctx.fillStyle = '#091623'; ctx.fillRect(16, 36, 184, 176);
    ctx.strokeStyle = '#2d4b59'; ctx.strokeRect(16, 36, 184, 176);

    // Geofence & target circles
    ctx.strokeStyle = 'rgba(255,122,110,.45)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(cx, cy, g.FENCE_RADIUS * scale, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(61,220,132,.14)'; ctx.strokeStyle = '#3ddc84'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy, g.TARGET_RADIUS * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Crosshair
    ctx.strokeStyle = '#2a4a5a'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - 80, cy); ctx.lineTo(cx + 80, cy); ctx.moveTo(cx, cy - 76); ctx.lineTo(cx, cy + 76); ctx.stroke();

    // Wind arrow
    ctx.strokeStyle = C.amber; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(26, 52); ctx.lineTo(26 + st.windX * 8, 52); ctx.stroke();
    ctx.fillStyle = C.amber; ctx.font = '9px ui-monospace, Menlo, monospace';
    ctx.fillText(tr(lang, 'WIND', '阵风'), 26, 48);

    // Quadrotor icon
    const qx = cx + Math.max(-2.3, Math.min(2.3, state.x)) * scale;
    const qy = cy - Math.max(-2.3, Math.min(2.3, state.z)) * scale;
    ctx.save();
    ctx.translate(qx, qy);
    ctx.rotate((state.pitchDeg * Math.PI) / 180);
    ctx.strokeStyle = C.blue; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.stroke();
    ctx.strokeStyle = C.teal; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-24, -4); ctx.lineTo(-10, -4); ctx.moveTo(10, -4); ctx.lineTo(24, -4); ctx.stroke();
    ctx.fillStyle = err <= g.TARGET_RADIUS ? '#3ddc84' : C.amber;
    ctx.beginPath(); ctx.arc(0, -5, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Right: Telemetry bars
    const gx = 216, gw = 168;
    ctx.fillStyle = C.dim; ctx.font = '11px ui-monospace, Menlo, monospace';
    ctx.fillText(tr(lang, `GPS error ${err.toFixed(2)} m`, `定点误差 ${err.toFixed(2)} m`), gx, 58);
    ctx.fillStyle = '#152d3c'; ctx.fillRect(gx, 66, gw, 14);
    ctx.fillStyle = err <= g.TARGET_RADIUS ? '#3ddc84' : C.amber;
    ctx.fillRect(gx, 66, gw * Math.min(1, err / g.FENCE_RADIUS), 14);

    ctx.fillStyle = C.dim;
    ctx.fillText(tr(lang, `Hover lock ${state.holdTime.toFixed(1)} / ${st.holdGoalS} s`, `悬停保持 ${state.holdTime.toFixed(1)} / ${st.holdGoalS} s`), gx, 110);
    ctx.fillStyle = '#152d3c'; ctx.fillRect(gx, 118, gw, 14);
    ctx.fillStyle = C.teal;
    ctx.fillRect(gx, 118, gw * Math.min(1, state.holdTime / st.holdGoalS), 14);

    const zeta = state.kd / (2 * Math.sqrt(state.kp));
    ctx.fillStyle = C.dim;
    ctx.fillText(tr(lang, `Damping ζ = ${zeta.toFixed(2)}`, `阻尼比 ζ = ${zeta.toFixed(2)}`), gx, 160);
    ctx.fillText(tr(lang, `M8N FIX · FS-iA6B OK`, `M8N 锁定 · FS-iA6B 正常`), gx, 182);
    ctx.fillText(tr(lang, `Resets: ${state.failsafes}`, `围栏复位：${state.failsafes} 次`), gx, 204);

    if (flash > 0) {
      ctx.strokeStyle = C.red; ctx.globalAlpha = Math.min(1, flash * 2); ctx.lineWidth = 4;
      ctx.strokeRect(3, 3, W - 6, H - 6); ctx.globalAlpha = 1;
    }
  });

  return { destroy: () => { L.stop(); running = false; } };
}
