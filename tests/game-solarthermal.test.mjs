import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../src/lib/games/solarthermal.logic.ts';

test('solarthermal: safety interlocks prevent dry-burn and freeze faults across full day-night cycle', () => {
  const s = g.createSolarState();
  g.setDeltaOn(s, 6);
  g.setInterlock(s, true);
  for (let i = 0; i < 500 && !s.over; i++) {
    g.stepSolar(s, 0.05);
  }
  assert.equal(s.over, true);
  assert.equal(s.faults, 0);
  assert.ok(s.tankC > 40, 'tank harvests substantial solar heat');
  assert.ok(s.energyScore >= 200);
});

test('solarthermal: disabling interlock under high ΔT threshold allows thermal faults during extreme irradiance/freeze', () => {
  const s = g.createSolarState();
  g.setDeltaOn(s, 16);
  g.setInterlock(s, false);
  for (let i = 0; i < 500 && !s.over; i++) {
    g.stepSolar(s, 0.05);
  }
  assert.equal(s.over, true);
  assert.ok(s.faults >= 1, 'disabling interlock triggers dry-burn or freeze fault');
});
