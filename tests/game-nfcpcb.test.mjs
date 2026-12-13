import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../src/lib/games/nfcpcb.logic.ts';

test('nfcpcb: planar inductance and LC resonant frequency follow physics', () => {
  const l4 = g.coilInductanceUh(4, 1.0);
  const l6 = g.coilInductanceUh(6, 1.0);
  assert.ok(l6 > l4);
  assert.ok(g.resonantFreqMhz(l6, 50) < g.resonantFreqMhz(l4, 50));
  assert.ok(g.couplingResponse(13.56, 13.56, 20) > 0.99);
  assert.ok(g.couplingResponse(13.56, 16.0, 20) < 0.3);
});

test('nfcpcb: every PCB revision has a valid integer (turns, trimPf) lock at 13.56 MHz', () => {
  const s = g.createNfcState();
  for (let k = 0; k < g.CARDS.length; k++) {
    let found = false;
    for (let turns = 2; turns <= 9 && !found; turns++) {
      for (let trimPf = 0; trimPf <= 60 && !found; trimPf++) {
        s.turns = turns;
        s.trimPf = trimPf;
        if (g.cardMetrics(s).locked) {
          const res = g.verifyCard(s);
          assert.equal(res.locked, true);
          found = true;
        }
      }
    }
    assert.ok(found, `card ${k + 1} has a valid 13.56 MHz lock`);
  }
  assert.equal(s.over, true);
  assert.equal(s.lockedCount, g.CARDS.length);
  assert.equal(s.attempts, g.CARDS.length);
});
