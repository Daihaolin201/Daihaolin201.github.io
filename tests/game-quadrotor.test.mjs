import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../src/lib/games/quadrotor.logic.ts';

test('quadrotor: weak gains drift outside geofence and trigger failsafe reset', () => {
  const s = g.createQuadState();
  s.idx = 2; // strong shear stage
  g.setGains(s, 1.0, 0.4);
  let tripped = false;
  for (let i = 0; i < 200 && !tripped; i++) {
    g.stepQuad(s, 0.05);
    if (s.lastEvent === 'failsafe') tripped = true;
  }
  assert.equal(tripped, true);
  assert.ok(s.failsafes >= 1);
});

test('quadrotor: well-damped cascaded PID holds all 3 wind stages without failsafe', () => {
  const s = g.createQuadState();
  g.setGains(s, 9.6, 5.2);
  for (let i = 0; i < 800 && !s.over; i++) {
    g.stepQuad(s, 0.02);
  }
  assert.equal(s.over, true);
  assert.equal(s.completed, g.STAGES.length);
  assert.equal(s.failsafes, 0);
  assert.ok(s.score >= 600);
});
