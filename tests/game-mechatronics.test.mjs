import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../src/lib/games/mechatronics.logic.ts';

test('mechatronics: nudges move channels within physical bounds', () => {
  const d = g.createDesk();
  const before = d.channels.uav.value;
  g.nudgeRig(d, 'uav', 1);
  assert.ok(d.channels.uav.value > before);
  for (let i = 0; i < 40; i++) g.nudgeRig(d, 'climber', -1);
  assert.equal(d.channels.climber.value, 0);
});

test('mechatronics: active nudging achieves higher stability than passive drift', () => {
  const passive = g.createDesk();
  while (!passive.over) g.stepDesk(passive, 0.05);

  const active = g.createDesk();
  while (!active.over) {
    for (const id of ['climber', 'uav', 'solar']) {
      const ch = active.channels[id];
      const mid = (ch.bandLo + ch.bandHi) / 2;
      if (ch.value < mid - ch.stepSize * 0.4) g.nudgeRig(active, id, 1);
      else if (ch.value > mid + ch.stepSize * 0.4) g.nudgeRig(active, id, -1);
    }
    g.stepDesk(active, 0.05);
  }
  assert.equal(active.over, true);
  assert.ok(g.stabilityPct(active) >= 95, `expected >= 95%, got ${g.stabilityPct(active)}%`);
  assert.ok(g.stabilityPct(active) > g.stabilityPct(passive));
});
