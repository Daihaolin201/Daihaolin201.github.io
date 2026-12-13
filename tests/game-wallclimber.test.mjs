import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../src/lib/games/wallclimber.logic.ts';

test('wallclimber: higher pump PWM raises equilibrium vacuum and faster gait cadence lowers it', () => {
  assert.ok(g.targetVacuum(85, 1.0, 8) > g.targetVacuum(55, 1.0, 8));
  assert.ok(g.targetVacuum(75, 0.8, 8) > g.targetVacuum(75, 2.0, 8));
});

test('wallclimber: insufficient vacuum triggers slip event', () => {
  const s = g.createClimberState();
  g.setPumpPwm(s, 30);
  g.setCadence(s, 2.2);
  let slipped = false;
  for (let i = 0; i < 60 && !slipped; i++) {
    g.stepClimber(s, 0.05);
    if (s.lastEvent === 'slip') slipped = true;
  }
  assert.equal(slipped, true);
  assert.ok(s.slips >= 1);
});

test('wallclimber: balanced pump PWM and gait cadence climbs all 4 surfaces cleanly', () => {
  const s = g.createClimberState();
  g.setPumpPwm(s, 84);
  g.setCadence(s, 1.3);
  for (let i = 0; i < 600 && !s.over; i++) {
    g.stepClimber(s, 0.05);
  }
  assert.equal(s.over, true);
  assert.equal(s.completed, g.SURFACES.length);
  assert.equal(s.slips, 0);
  assert.ok(s.score >= 700);
});
