import test from 'node:test';
import assert from 'node:assert/strict';
import { packFigures, PACK_KWH } from '../src/lib/sim/battery.ts';

test('for the same energy, LFP is heavier and lasts more charge cycles', () => {
  const lfp = packFigures(60, 80, 'LFP');
  const nmc = packFigures(60, 80, 'NMC');
  assert.ok(lfp.kg > nmc.kg);
  assert.ok(lfp.cycles[0] > nmc.cycles[0] && lfp.cycles[1] > nmc.cycles[1]);
  assert.equal(lfp.km, nmc.km);
});

test('a bigger pack goes farther but weighs more', () => {
  const small = packFigures(40, 100, 'LFP');
  const big = packFigures(80, 100, 'LFP');
  assert.ok(big.km > small.km && big.kg > small.kg && big.cells > small.cells);
  assert.ok(big.modules > small.modules);
});

test('distance follows the charge level, down to nothing when empty', () => {
  assert.equal(packFigures(60, 0, 'NMC').km, 0);
  assert.equal(packFigures(60, 50, 'NMC').km * 2, packFigures(60, 100, 'NMC').km);
});

test('every slider position is a whole number of modules', () => {
  for (let kwh = PACK_KWH.min; kwh < PACK_KWH.max; kwh += PACK_KWH.step) {
    assert.equal(packFigures(kwh + PACK_KWH.step, 50, 'LFP').modules, packFigures(kwh, 50, 'LFP').modules + 1);
  }
});
