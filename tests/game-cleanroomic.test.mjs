import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../src/lib/games/cleanroomic.logic.ts';

test('cleanroomic: PMOS drain current and MOS oxide capacitance follow semiconductor physics', () => {
  assert.equal(g.pmosDrainCurrentMa(1.0, 5.0, 50), 0, 'cutoff below threshold');
  assert.ok(g.pmosDrainCurrentMa(3.5, 5.0, 50) > g.pmosDrainCurrentMa(2.2, 5.0, 50), 'higher |V_GS| raises |I_D|');
  assert.ok(g.oxideCapPf(35) > g.oxideCapPf(80), 'thinner SiO2 raises oxide capacitance C_ox');
  assert.ok(g.mosCvRatio(3.0) > 0.95 && g.mosCvRatio(-3.0) < 0.4, 'high-frequency MOS C-V transitions from accumulation to inversion');
});

test('cleanroomic: every wafer spec has a valid (|V_GS|, t_ox) operating point', () => {
  const s = g.createCleanroomState();
  for (let k = 0; k < g.SPECS.length; k++) {
    let found = false;
    for (let tox = 30; tox <= 100 && !found; tox += 1) {
      for (let vgs10 = 0; vgs10 <= 50 && !found; vgs10 += 1) {
        s.toxNm = tox;
        s.vgsAbs = vgs10 / 10;
        if (g.probeMetrics(s).locked) {
          const res = g.recordProbe(s);
          assert.equal(res.locked, true);
          found = true;
        }
      }
    }
    assert.ok(found, `wafer spec ${k + 1} is solvable within slider range`);
  }
  assert.equal(s.over, true);
  assert.equal(s.passed, g.SPECS.length);
  assert.equal(s.checks, g.SPECS.length);
});
