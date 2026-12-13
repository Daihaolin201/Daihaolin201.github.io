import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../src/lib/games/exoskeleton.logic.ts';

test('exoskeleton: equilibrium tension scales monotonically with load and angle', () => {
  assert.ok(g.equilibriumTension(12, 45) > g.equilibriumTension(6, 45));
  assert.ok(g.equilibriumTension(10, 75) > g.equilibriumTension(10, 30));
});

test('exoskeleton: over-tension triggers safety limit cut-off', () => {
  const s = g.createExoState();
  const task = g.currentTask(s);
  g.setAssist(s, task.maxTensionN + 20);
  g.stepExo(s, 0.05);
  assert.equal(s.lastEvent, 'cutoff');
  assert.equal(s.cutoffs, 1);
  assert.ok(s.assistN < task.maxTensionN);
});

test('exoskeleton: steady equilibrium tension locks through all lift tasks', () => {
  const s = g.createExoState();
  for (let steps = 0; steps < 6000 && !s.over; steps++) {
    const task = g.currentTask(s);
    const targetEq = g.equilibriumTension(task.loadKg, task.targetDeg);
    const err = task.targetDeg - s.angleDeg;
    g.setAssist(s, Math.min(task.maxTensionN - 2, targetEq + err * 1.4 - s.velDeg * 0.4));
    g.stepExo(s, 0.02);
  }
  assert.equal(s.over, true);
  assert.equal(s.completed, g.TASKS.length);
  assert.equal(s.cutoffs, 0);
  assert.ok(s.score >= 500);
});
