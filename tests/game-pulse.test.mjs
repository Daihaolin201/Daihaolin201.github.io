import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../src/lib/games/pulse.logic.ts';

const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

test('pulse: physiological clues distinguish rest, stress and activity', () => {
  assert.equal(g.judge('rest', 'rest'), true);
  assert.equal(g.judge('stress', 'activity'), false);
  const rand = seeded(42);
  const byLabel = { rest: [], stress: [], activity: [] };
  for (let i = 1; i <= 180; i++) {
    const seg = g.makeSegment(i, 2, rand);
    byLabel[seg.label].push(seg);
  }
  assert.ok(byLabel.rest.length > 20 && byLabel.stress.length > 20 && byLabel.activity.length > 20);
  assert.ok(byLabel.stress.every(s => s.pulseWidth <= 0.54 && s.edaSwing >= 0.85));
  assert.ok(byLabel.activity.every(s => s.cadence >= 0.68));
  assert.ok(byLabel.rest.some(s => s.postExerciseRest && s.bpm >= 91), 'level 2 includes elevated post-exercise rest HR');
});

test('pulse: scoring, combo multiplier and level-up work as expected', () => {
  const r = new g.Round(seeded(7));
  let levelled = false;
  for (let i = 0; i < 9; i++) {
    r.tick(0.2);
    const o = r.answer(r.current.label);
    assert.equal(o.type, 'right');
    if (o.levelUp) levelled = true;
  }
  assert.equal(levelled, true);
  assert.equal(r.level, 2);
  assert.equal(r.correct, 9);
  assert.equal(r.accuracy, 1);
  assert.ok(r.score > 90);
});

test('pulse: wrong answers and timeouts cost lives and end the round', () => {
  const r = new g.Round(seeded(9));
  const wrong = (label) => (label === 'rest' ? 'stress' : 'rest');
  assert.equal(r.answer(wrong(r.current.label)).type, 'wrong');
  assert.equal(r.lives, 2);
  assert.equal(r.combo, 0);
  let missed = null;
  for (let i = 0; i < 40 && !missed; i++) missed = r.tick(0.25);
  assert.equal(missed.type, 'miss');
  assert.equal(r.lives, 1);
  assert.equal(r.answer(wrong(r.current.label)).type, 'wrong');
  assert.equal(r.over, true);
  assert.equal(r.answer('rest'), null);
  assert.equal(r.tick(1), null);
});
