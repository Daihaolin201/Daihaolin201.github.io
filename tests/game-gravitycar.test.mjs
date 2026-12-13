import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../src/lib/games/gravitycar.logic.ts';

test('gravitycar: neutral deadzone suppresses micro-jitter and roll produces differential wheel PWM', () => {
  assert.deepEqual(g.mixDifferentialPwm(3, -3), { left: 0, right: 0 });
  const straight = g.mixDifferentialPwm(20, 0);
  assert.equal(straight.left, straight.right);
  assert.ok(straight.left > 40);
  const rightTurn = g.mixDifferentialPwm(18, 18);
  assert.ok(rightTurn.left > rightTurn.right);
});

test('gravitycar: HC-SR04 auto-brake halts forward drive near obstacle', () => {
  const s = g.createCarState();
  s.x = g.OBSTACLES[0].x - 24;
  s.y = g.OBSTACLES[0].y;
  g.setTilt(s, 24, 0);
  g.stepCar(s, 0.05);
  assert.equal(s.autoBraked, true);
  assert.equal(s.lastEvent, 'brake');
  assert.equal(s.brakeCount, 1);
});

test('gravitycar: steering around obstacles clears the course without triggering auto-brake', () => {
  const s = g.createCarState();
  for (let i = 0; i < 400 && !s.over; i++) {
    const targetY = s.x < 105 ? 0.58 : s.x < 185 ? -0.58 : 0.58;
    const roll = Math.max(-24, Math.min(24, (targetY - s.y) * 50));
    g.setTilt(s, 20, roll);
    g.stepCar(s, 0.05);
  }
  assert.equal(s.over, true);
  assert.equal(s.brakeCount, 0);
  assert.ok(s.score >= 300);
});
