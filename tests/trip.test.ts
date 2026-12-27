import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MILD, simulate, type Heater } from '../src/lib/sim/range.ts';
import { FREEZING_SHARE, makesTrip, stack } from '../src/lib/sim/trip.ts';

test('a car makes a trip exactly as long as its range, and no longer', () => {
  assert.ok(makesTrip(400, 400, false));
  assert.ok(!makesTrip(400, 401, false));
});

test('freezing weather rules out cars that only just make it on a mild day', () => {
  assert.ok(makesTrip(400, 350, false));
  assert.ok(!makesTrip(400, 350, true));
  assert.ok(makesTrip(400, 300, true));
});

test('the freezing loss agrees with the range lab', () => {
  const share = (heater: Heater) => simulate({ ...MILD, celsius: 0, heater, car: 'sedan' }).km / simulate({ ...MILD, heater, car: 'sedan' }).km;
  assert.ok(share('resistive') < FREEZING_SHARE && FREEZING_SHARE < share('pump'));
});

test('stacked dots on the same level never overlap', () => {
  const km = [100, 105, 105, 110, 130, 131, 160];
  const levels = stack(km, 14);
  km.forEach((a, i) => km.forEach((b, j) => { if (i < j && levels[i] === levels[j]) assert.ok(b - a >= 14); }));
  assert.equal(levels[0], 0);
});
