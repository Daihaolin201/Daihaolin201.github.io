import { best, C, el, grid, loop, makeCanvas, slider, tr, type Game, type Lang } from './kit';
import * as g from './gravitycar.logic';

/* ========== Mengfu IMU Gravity Car: Tilt Steering & HC-SR04 Auto-Brake ========== */
export default function mount(root: HTMLElement, lang: Lang): Game {
  const W = 400, H = 228;
  const { cv, ctx } = makeCanvas(W, H, tr(lang, 'IMU tilt-controlled wireless car track, HC-SR04 ultrasonic beam and 1602 LCD telemetry', 'IMU 倾角无线遥控小车赛道、HC-SR04 超声波测距与 1602 LCD 遥测图'));
  let state = g.createCarState(), running = false, flash = 0, shownBest = 0;

  const status = el('p', {
    class: 'gm-status',
    'aria-live': 'polite',
    text: tr(lang, 'Tilt pitch and roll (sliders or arrow keys) to weave past three obstacles; HC-SR04 auto-brakes within 26 cm.', '调节俯仰与横滚倾角（滑块或方向键）绕过三处障碍抵达终点；HC-SR04 距离 ≤ 26 cm 自动刹停。'),
  });
  const pitchSlider = slider(tr(lang, 'Pitch (°)', '俯仰 (°)'), -30, 30, 2, state.pitchDeg, v => g.setTilt(state, v, state.rollDeg));
  const rollSlider = slider(tr(lang, 'Roll (°)', '横滚 (°)'), -30, 30, 2, state.rollDeg, v => g.setTilt(state, state.pitchDeg, v));
  const startBtn = el('button', { class: 'gm-btn primary', type: 'button', 'data-gm-start': '', text: tr(lang, 'Start', '开始'), onclick: () => start() }) as HTMLButtonElement;

  const syncSliders = () => {
    pitchSlider.input.value = String(state.pitchDeg); pitchSlider.out.textContent = String(state.pitchDeg);
    rollSlider.input.value = String(state.rollDeg); rollSlider.out.textContent = String(state.rollDeg);
  };

  const start = () => {
    state = g.createCarState();
    g.setTilt(state, 16, 0);
    running = true;
    flash = 0;
    syncSliders();
    startBtn.textContent = tr(lang, 'Restart', '重新开始');
    status.textContent = tr(lang, 'Wireless UART linked. Steer roll left/right around obstacles to reach the green stop line.', '无线串口已连接，调节横滚角左右绕障并驶入绿色终点区。');
  };

  root.append(cv, el('div', { class: 'gm-controls' }, startBtn, pitchSlider.wrap, rollSlider.wrap), status);

  const key = (e: KeyboardEvent) => {
    if (!running || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowUp') { g.setTilt(state, state.pitchDeg + 6, state.rollDeg); syncSliders(); e.preventDefault(); }
    else if (e.key === 'ArrowDown') { g.setTilt(state, state.pitchDeg - 6, state.rollDeg); syncSliders(); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { g.setTilt(state, state.pitchDeg, state.rollDeg - 6); syncSliders(); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { g.setTilt(state, state.pitchDeg, state.rollDeg + 6); syncSliders(); e.preventDefault(); }
  };
  window.addEventListener('keydown', key);

  const L = loop(dt => {
    if (running && !state.over) {
      g.stepCar(state, dt);
      if (state.lastEvent === 'brake') {
        flash = 0.45;
        status.textContent = tr(lang, 'HC-SR04 auto-brake active! Steer sideways with Roll to clear the obstacle.', 'HC-SR04 超声波触发自动刹停！请调节横滚角绕开前方障碍。');
      } else if (state.lastEvent === 'finish') {
        running = false;
        shownBest = best('gravitycar', state.score, false);
        startBtn.textContent = tr(lang, 'Play again', '再来一局');
        status.textContent = tr(
          lang,
          `Course cleared in ${state.elapsed.toFixed(1)} s (${state.brakeCount} auto-brakes). Score ${state.score}. Best: ${shownBest}.`,
          `用时 ${state.elapsed.toFixed(1)} 秒到达终点（自动刹停 ${state.brakeCount} 次），得分 ${state.score}。最高分：${shownBest}。`
        );
      }
    }
    flash = Math.max(0, flash - dt);
    grid(ctx, W, H, 22);

    // Top 1602 LCD simulated telemetry bar
    ctx.fillStyle = '#0c2620'; ctx.fillRect(14, 10, W - 28, 34);
    ctx.strokeStyle = '#3ddc84'; ctx.lineWidth = 1.4; ctx.strokeRect(14, 10, W - 28, 34);
    ctx.fillStyle = '#7ce0d2'; ctx.font = 'bold 11px ui-monospace, Menlo, monospace';
    const mode = state.autoBraked ? 'BRK' : (state.over ? 'END' : 'RUN');
    ctx.fillText(`1602 LCD | ${mode} | SONAR ${String(state.sonarCm).padStart(3, ' ')} cm | L:${state.leftPwm} R:${state.rightPwm}`, 24, 31);

    // Track canvas area
    const tx = 14, ty = 54, tw = W - 28, th = 142;
    ctx.fillStyle = '#091623'; ctx.fillRect(tx, ty, tw, th);
    ctx.strokeStyle = '#2d4b59'; ctx.strokeRect(tx, ty, tw, th);

    const xOf = (cm: number) => tx + (cm / g.COURSE_LEN) * tw;
    const yOf = (lane: number) => ty + th / 2 + lane * (th * 0.42);

    // Finish zone
    const fx = xOf(g.STOP_ZONE_CM);
    ctx.fillStyle = 'rgba(61,220,132,.18)'; ctx.fillRect(fx, ty, tx + tw - fx, th);
    ctx.strokeStyle = '#3ddc84'; ctx.beginPath(); ctx.moveTo(fx, ty); ctx.lineTo(fx, ty + th); ctx.stroke();

    // Obstacles
    for (const ob of g.OBSTACLES) {
      const ox = xOf(ob.x), oy = yOf(ob.y), r = ob.radius * (th * 0.42);
      ctx.fillStyle = '#32171a'; ctx.strokeStyle = C.red; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Car & ultrasonic cone
    const cx = xOf(state.x), cy = yOf(state.y);
    const beamPx = Math.min(tx + tw - cx, (state.sonarCm / g.COURSE_LEN) * tw);
    ctx.fillStyle = state.autoBraked ? 'rgba(255,122,110,.26)' : 'rgba(124,224,210,.16)';
    ctx.beginPath();
    ctx.moveTo(cx + 12, cy);
    ctx.lineTo(cx + 12 + beamPx, cy - 12);
    ctx.lineTo(cx + 12 + beamPx, cy + 12);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#14323f'; ctx.strokeStyle = state.autoBraked ? C.red : C.teal; ctx.lineWidth = 2;
    ctx.fillRect(cx - 14, cy - 10, 28, 20); ctx.strokeRect(cx - 14, cy - 10, 28, 20);
    ctx.fillStyle = C.amber; ctx.fillRect(cx + 10, cy - 5, 4, 10);

    // Footer telemetry
    ctx.fillStyle = C.dim; ctx.font = '10.5px ui-monospace, Menlo, monospace';
    ctx.fillText(tr(lang, `IMU Pitch ${state.pitchDeg}° · Roll ${state.rollDeg}° · Auto-brakes ${state.brakeCount}`, `倾角 俯仰 ${state.pitchDeg}° · 横滚 ${state.rollDeg}° · 自动刹停 ${state.brakeCount} 次`), 14, 214);

    if (flash > 0) {
      ctx.strokeStyle = C.red; ctx.globalAlpha = Math.min(1, flash * 2); ctx.lineWidth = 4;
      ctx.strokeRect(3, 3, W - 6, H - 6); ctx.globalAlpha = 1;
    }
  });

  return { destroy: () => { L.stop(); running = false; window.removeEventListener('keydown', key); } };
}
