import { best, C, el, grid, loop, makeCanvas, tr, type Game, type Lang } from './kit';
import * as g from './mechatronics.logic';

/* ========== Mengfu Mechatronics: Multi-Rig Control Desk ========== */
export default function mount(root: HTMLElement, lang: Lang): Game {
  const W = 400, H = 224;
  const { cv, ctx } = makeCanvas(W, H, tr(lang, 'Multi-rig bench telemetry for climbing robot grip, quadrotor altitude and solar cavity temperature', '爬墙吸附、无人机悬停高度与集热腔温度三通道闭环遥测图'));
  let desk = g.createDesk(), running = false, shownBest = 0;

  const status = el('p', {
    class: 'gm-status',
    'aria-live': 'polite',
    text: tr(lang, 'Keep all three hardware rigs inside their green operating bands for 22 s using the channel nudges.', '在 22 秒联调内，通过各通道调节按钮将三套硬件样机同时保持在绿色目标区间内。'),
  });
  const startBtn = el('button', { class: 'gm-btn primary', type: 'button', 'data-gm-start': '', text: tr(lang, 'Start', '开始'), onclick: () => start() }) as HTMLButtonElement;

  const titles: Record<g.RigId, string> = {
    climber: tr(lang, 'Climber grip', '爬墙吸附'),
    uav: tr(lang, 'UAV hover', '无人机悬停'),
    solar: tr(lang, 'Solar temp', '集热温控'),
  };
  const units: Record<g.RigId, (v: number) => string> = {
    climber: v => `${Math.round(v)}%`,
    uav: v => `${v.toFixed(2)} m`,
    solar: v => `${v.toFixed(1)} °C`,
  };

  const rigControls = (['climber', 'uav', 'solar'] as g.RigId[]).map(id => {
    const dec = el('button', { class: 'gm-btn', type: 'button', text: '−', onclick: () => running && g.nudgeRig(desk, id, -1) });
    const inc = el('button', { class: 'gm-btn', type: 'button', text: '+', onclick: () => running && g.nudgeRig(desk, id, 1) });
    return el('div', { class: 'gm-stage' },
      el('div', { class: 'gm-stage-head' }, el('span', { text: titles[id] })),
      el('div', { class: 'gm-row' }, dec, inc),
    );
  });

  const start = () => {
    desk = g.createDesk();
    running = true;
    startBtn.textContent = tr(lang, 'Restart', '重新开始');
    status.textContent = tr(lang, 'Bench test live: nudge Climber (Q/A), UAV (W/S) and Solar (E/D) to stay in band.', '联调运行中：按键 Q/A（爬墙）、W/S（无人机）、E/D（温控）或点击按钮保持在绿区内。');
  };

  root.append(cv, el('div', { class: 'gm-pipe' }, ...rigControls), el('div', { class: 'gm-controls' }, startBtn), status);

  const key = (e: KeyboardEvent) => {
    if (!running || e.ctrlKey || e.metaKey || e.altKey) return;
    const map: Record<string, [g.RigId, -1 | 1]> = {
      q: ['climber', 1], a: ['climber', -1],
      w: ['uav', 1], s: ['uav', -1],
      e: ['solar', 1], d: ['solar', -1],
    };
    const hit = map[e.key.toLowerCase()];
    if (hit) { g.nudgeRig(desk, hit[0], hit[1]); e.preventDefault(); }
  };
  window.addEventListener('keydown', key);

  const L = loop(dt => {
    if (running && !desk.over) {
      g.stepDesk(desk, dt);
      if (desk.over) {
        running = false;
        const pct = g.stabilityPct(desk);
        shownBest = best('mechatronics', pct, false);
        startBtn.textContent = tr(lang, 'Play again', '再来一局');
        status.textContent = tr(
          lang,
          `Bench test complete. Combined in-band stability ${pct}%. Best: ${shownBest}%.`,
          `联调结束。三通道综合稳态率 ${pct}%。最高记录：${shownBest}%。`
        );
      }
    }

    grid(ctx, W, H, 22);
    const rem = Math.max(0, g.DURATION_S - desk.elapsed);
    const pct = g.stabilityPct(desk);
    ctx.fillStyle = C.ink; ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
    ctx.fillText(tr(lang, `Time ${rem.toFixed(1)} s`, `剩余 ${rem.toFixed(1)} s`), 14, 22);
    ctx.textAlign = 'right'; ctx.fillStyle = C.teal;
    ctx.fillText(tr(lang, `Stability ${pct}%`, `稳态率 ${pct}%`), W - 14, 22);
    ctx.textAlign = 'start';

    const ids: g.RigId[] = ['climber', 'uav', 'solar'];
    ids.forEach((id, i) => {
      const ch = desk.channels[id];
      const y = 52 + i * 56;
      const bx = 16, bw = W - 32, bh = 18;
      const healthy = g.isRigHealthy(ch);
      ctx.fillStyle = healthy ? C.ink : C.red;
      ctx.font = '600 11.5px ui-monospace, Menlo, monospace';
      ctx.fillText(`${titles[id]}: ${units[id](ch.value)}`, bx, y - 6);
      ctx.textAlign = 'right'; ctx.fillStyle = C.dim;
      ctx.fillText(`${units[id](ch.bandLo)} – ${units[id](ch.bandHi)}`, bx + bw, y - 6);
      ctx.textAlign = 'start';

      ctx.fillStyle = '#142a38'; ctx.fillRect(bx, y, bw, bh);
      const loX = bx + ((ch.bandLo - ch.min) / (ch.max - ch.min)) * bw;
      const hiX = bx + ((ch.bandHi - ch.min) / (ch.max - ch.min)) * bw;
      ctx.fillStyle = 'rgba(61,220,132,.26)'; ctx.fillRect(loX, y, hiX - loX, bh);
      ctx.strokeStyle = '#3ddc84'; ctx.lineWidth = 1.2; ctx.strokeRect(loX, y, hiX - loX, bh);

      const valX = bx + ((ch.value - ch.min) / (ch.max - ch.min)) * bw;
      ctx.fillStyle = healthy ? C.teal : C.red;
      ctx.fillRect(valX - 3, y - 3, 6, bh + 6);
    });
  });

  return { destroy: () => { L.stop(); running = false; window.removeEventListener('keydown', key); } };
}
