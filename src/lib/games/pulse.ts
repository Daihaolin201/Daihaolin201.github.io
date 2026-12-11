import { best, C, el, grid, loop, makeCanvas, tr, type Game, type Lang } from './kit';
import * as g from './pulse.logic';

/* ========== Huawei Tech Arena 2026: Stress or Sweat? ========== */
export default function mount(root: HTMLElement, lang: Lang): Game {
  const W = 400, H = 236;
  const { cv, ctx } = makeCanvas(W, H, tr(lang, 'Simulated wrist PPG waveform, skin conductance trace and optical motion rhythm', '模拟腕部脉搏波、皮肤电导曲线与光学运动节律'));
  let round = new g.Round(Math.random), running = false, finished = false, shownBest = 0;
  let t = 0, endAt = -9, tag = '', tagT = 0, tagCol: string = C.teal, flash = 0;

  const goalText = tr(
    lang,
    'Heart rate alone is ambiguous. Watch pulse width, skin conductance swing and motion rhythm: Rest (1), Stress (2) or Activity (3).',
    '只看心率容易误判。结合脉搏宽度、皮肤电导起伏与运动节律作答：静息（1）、压力（2）、运动（3）。'
  );
  const status = el('p', { class: 'gm-status', 'aria-live': 'polite', text: goalText });
  const labels: Record<g.StateLabel, string> = {
    rest: tr(lang, 'Rest', '静息'),
    stress: tr(lang, 'Stress', '压力'),
    activity: tr(lang, 'Activity', '运动'),
  };
  const btn = (s: g.StateLabel, n: number) =>
    el('button', { class: 'gm-btn big', type: 'button', disabled: true, 'aria-keyshortcuts': String(n), text: `${n} · ${labels[s]}`, onclick: () => act(s) }) as HTMLButtonElement;
  const pad = [btn('rest', 1), btn('stress', 2), btn('activity', 3)];
  const startBtn = el('button', { class: 'gm-btn primary', type: 'button', 'data-gm-start': '', text: tr(lang, 'Start', '开始'), onclick: () => start() }) as HTMLButtonElement;
  const style = el('style', { text: '.gm-pulse-wrap{display:grid;gap:.6rem}.gm-pulse-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:.45rem}.gm-pulse-pad .gm-btn{min-height:48px;min-width:0;padding:0 .3rem}' });
  root.append(style, el('div', { class: 'gm-pulse-wrap' }, cv, el('div', { class: 'gm-pulse-pad' }, ...pad), el('div', { class: 'gm-controls' }, startBtn), status));

  const setPad = (on: boolean) => pad.forEach(b => { b.disabled = !on; });
  const say = (s: string, col: string = C.teal) => { tag = s; tagT = 0.75; tagCol = col; };
  const start = () => {
    round = new g.Round(Math.random);
    running = true; finished = false; t = 0; tag = ''; tagT = 0; flash = 0;
    setPad(true);
    startBtn.textContent = tr(lang, 'Restart', '重新开始');
    status.textContent = tr(lang, 'Round running: narrow pulse + EDA swing = Stress; rhythmic cadence = Activity.', '进行中：窄脉搏 + 皮肤电起伏 = 压力；周期运动节律 = 运动。');
  };
  const end = () => {
    running = false; finished = true; endAt = t; setPad(false);
    startBtn.textContent = tr(lang, 'Play again', '再来一局');
    shownBest = best('pulse', round.score, false);
    status.textContent = tr(
      lang,
      `Round over. Score ${round.score}, accuracy ${Math.round(round.accuracy * 100)}%, best streak ${round.bestCombo}, level ${round.level}. Best: ${shownBest}.`,
      `本局结束。得分 ${round.score}，正确率 ${Math.round(round.accuracy * 100)}%，最长连对 ${round.bestCombo}，到达第 ${round.level} 级。最高分：${shownBest}。`
    );
  };
  const act = (choice: g.StateLabel) => {
    if (!running) return;
    const o = round.answer(choice);
    if (!o) return;
    if (o.type === 'right') {
      say(`+${o.points}`, '#3ddc84');
      if (o.levelUp) {
        status.textContent = tr(lang, `Level ${round.level}: high-HR rest after exercise now appears.`, `第 ${round.level} 级：开始出现高心率的运动后静息段。`);
      }
    } else {
      flash = 0.45;
      say(tr(lang, `Was ${labels[o.segment.label]}`, `应为${labels[o.segment.label]}`), C.red);
      if (round.over) end();
    }
  };
  const key = (e: KeyboardEvent) => {
    if (!running || e.ctrlKey || e.metaKey || e.altKey) return;
    const m: Record<string, g.StateLabel> = { '1': 'rest', '2': 'stress', '3': 'activity' };
    if (m[e.key]) { act(m[e.key]); e.preventDefault(); }
  };
  window.addEventListener('keydown', key);
  cv.addEventListener('pointerdown', () => { if (!running && t - endAt > 0.7) start(); });

  const drawWave = (seg: g.Segment) => {
    const freq = seg.bpm / 60;
    // PPG waveform
    ctx.strokeStyle = C.teal; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 14; x <= W - 14; x += 2) {
      const phase = ((x - 14) / 70 * freq + t * freq) % 1;
      const sharp = Math.exp(-Math.pow((phase - 0.22) / (0.12 * seg.pulseWidth / 0.58), 2));
      const dicrotic = 0.32 * Math.exp(-Math.pow((phase - 0.52) / 0.14, 2));
      const motion = seg.cadence * 0.26 * Math.sin((x * 0.09 + t * 5.2) * 1.4);
      const y = 104 - (sharp + dicrotic) * 38 + motion * 22;
      if (x === 14) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // EDA trace
    ctx.strokeStyle = C.amber; ctx.lineWidth = 1.8; ctx.beginPath();
    for (let x = 14; x <= W - 14; x += 3) {
      const u = (x - 14) / (W - 28);
      const bump = Math.exp(-Math.pow((u - 0.38) / 0.14, 2)) + 0.7 * Math.exp(-Math.pow((u - 0.72) / 0.16, 2));
      const y = 166 - bump * seg.edaSwing * 22;
      if (x === 14) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Cadence bar
    ctx.fillStyle = '#152d3c'; ctx.fillRect(14, 192, W - 28, 12);
    ctx.fillStyle = seg.cadence > 0.5 ? C.blue : '#4b6c7e';
    ctx.fillRect(14, 192, (W - 28) * Math.min(1, seg.cadence), 12);
    ctx.fillStyle = C.dim; ctx.font = '11px ui-monospace, Menlo, monospace';
    ctx.fillText(`HR ${seg.bpm} bpm`, 14, 52);
    ctx.fillText(`w50 ${seg.pulseWidth.toFixed(2)}`, 122, 52);
    ctx.fillText(`EDA Δ${seg.edaSwing.toFixed(2)} µS`, 214, 52);
    ctx.fillText(tr(lang, `Motion rhythm ${Math.round(seg.cadence * 100)}%`, `运动节律 ${Math.round(seg.cadence * 100)}%`), 14, 187);

    // Look-ahead deadline bar
    ctx.fillStyle = '#152d3c'; ctx.fillRect(14, 214, W - 28, 6);
    ctx.fillStyle = seg.p > 0.75 ? C.red : C.teal;
    ctx.fillRect(14, 214, (W - 28) * Math.max(0, 1 - seg.p), 6);
  };

  const L = loop(dt => {
    t += dt;
    if (running) {
      const o = round.tick(dt);
      if (o) {
        flash = 0.45;
        say(tr(lang, 'Timed out', '超时'), C.red);
        if (round.over) end();
      }
    }
    tagT = Math.max(0, tagT - dt);
    flash = Math.max(0, flash - dt);
    grid(ctx, W, H, 22);

    // HUD
    for (let k = 0; k < g.LIVES; k++) {
      ctx.font = '15px system-ui'; ctx.fillStyle = k < round.lives ? C.red : '#3a4a55';
      ctx.fillText(k < round.lives ? '♥' : '♡', 12 + k * 18, 22);
    }
    ctx.fillStyle = C.ink; ctx.font = 'bold 14px ui-monospace, Menlo, monospace'; ctx.textAlign = 'center';
    ctx.fillText(String(round.score), W / 2, 22);
    ctx.textAlign = 'right'; ctx.font = '11px ui-monospace, Menlo, monospace'; ctx.fillStyle = C.dim;
    ctx.fillText(tr(lang, `Lv ${round.level} · ×${round.mult}`, `第 ${round.level} 级 · ×${round.mult}`), W - 12, 22);
    ctx.textAlign = 'start';

    if (round.current) drawWave(round.current);
    if (flash > 0) { ctx.strokeStyle = C.red; ctx.globalAlpha = Math.min(1, flash * 2); ctx.lineWidth = 5; ctx.strokeRect(3, 3, W - 6, H - 6); ctx.globalAlpha = 1; }
    if (tagT > 0) { ctx.globalAlpha = Math.min(1, tagT * 2); ctx.fillStyle = tagCol; ctx.font = 'bold 18px system-ui'; ctx.textAlign = 'center'; ctx.fillText(tag, W / 2, 46); ctx.textAlign = 'start'; ctx.globalAlpha = 1; }

    if (!running) {
      ctx.fillStyle = 'rgba(11,24,35,.9)'; ctx.fillRect(24, 52, W - 48, 134);
      ctx.textAlign = 'center'; ctx.fillStyle = C.ink;
      if (!finished) {
        ctx.font = 'bold 15px system-ui'; ctx.fillText(tr(lang, 'Stress or Sweat?', '压力还是运动？'), W / 2, 78);
        ctx.font = '12.5px system-ui'; ctx.fillStyle = '#c9ddea';
        ctx.fillText(tr(lang, 'Wide pulse + flat EDA + low cadence → Rest (1)', '宽脉搏 + 平缓皮肤电 + 低节律 → 静息（1）'), W / 2, 102);
        ctx.fillText(tr(lang, 'Narrow pulse + EDA swing → Stress (2)', '窄脉搏 + 皮肤电起伏 → 压力（2）'), W / 2, 122);
        ctx.fillText(tr(lang, 'Strong optical motion rhythm → Activity (3)', '强光学运动节律 → 运动（3）'), W / 2, 142);
        ctx.fillStyle = C.teal; ctx.fillText(tr(lang, 'Tap here or press Start', '点击此处或按“开始”'), W / 2, 168);
      } else {
        ctx.font = 'bold 15px system-ui'; ctx.fillText(tr(lang, `Score ${round.score}   Best ${shownBest}`, `得分 ${round.score}   最高 ${shownBest}`), W / 2, 82);
        ctx.font = '13px system-ui'; ctx.fillStyle = '#c9ddea';
        ctx.fillText(tr(lang, `Accuracy ${Math.round(round.accuracy * 100)}%   Best streak ${round.bestCombo}`, `正确率 ${Math.round(round.accuracy * 100)}%   最长连对 ${round.bestCombo}`), W / 2, 112);
        ctx.fillStyle = C.teal; ctx.fillText(tr(lang, 'Tap here to restart', '点击此处重新开始'), W / 2, 152);
      }
      ctx.textAlign = 'start';
    }
  });

  return { destroy: () => { L.stop(); running = false; window.removeEventListener('keydown', key); } };
}
