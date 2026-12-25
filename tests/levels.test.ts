import { test } from 'node:test';
import assert from 'node:assert/strict';
import { minutesFor, timeText } from '../src/lib/sim/levels.ts';
import { evCost, petrolCost } from '../src/lib/sim/cost.ts';

test('charging time falls as power rises', () => {
  const t = (['socket', 'wallbox', 'three', 'fast', 'ultra'] as const).map((l) => minutesFor(100, l));
  assert.deepEqual([...t].sort((a, b) => b - a), t);
  assert.equal(timeText(t[0]), '7 h 50 min');
  assert.equal(timeText(t[4]), '9 min');
});

test('yearly cost counts charging losses', () => {
  assert.equal(Math.round(evCost(10000, 0.25)), 495);
  assert.equal(Math.round(petrolCost(10000, 1.6)), 1120);
});
