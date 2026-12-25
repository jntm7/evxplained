import test from 'node:test';
import assert from 'node:assert/strict';
import { SOURCES, chargePower, levelAfter, minutesBetween } from '../src/lib/sim/charging.ts';

test('AC charging is held back by the car, not by a bigger wallbox', () => {
  for (const car of ['v400', 'v800'] as const) {
    const { kw, limit } = chargePower('wallbox', car, 40);
    assert.equal(limit, 'onboard');
    assert.ok(kw < SOURCES.wallbox.kw);
  }
});

test('an 800 V car gains nothing on a home socket or wallbox', () => {
  for (const source of ['home', 'wallbox'] as const) {
    assert.equal(minutesBetween(source, 'v400', 10, 80), minutesBetween(source, 'v800', 10, 80));
  }
});

test('an 800 V car is quicker on a 350 kW charger', () => {
  assert.ok(minutesBetween('dc350', 'v800', 10, 80) < minutesBetween('dc350', 'v400', 10, 80) * 0.85);
});

test('fast-charging power falls away above 80%', () => {
  for (const car of ['v400', 'v800'] as const) {
    assert.ok(chargePower('dc350', car, 90).kw < chargePower('dc350', car, 30).kw / 3);
    assert.ok(minutesBetween('dc350', car, 80, 100) > minutesBetween('dc350', car, 20, 40) * 2);
  }
});

test('a home socket takes about a day, a fast charger well under an hour', () => {
  assert.ok(minutesBetween('home', 'v400', 10, 80) > 18 * 60);
  assert.ok(minutesBetween('dc150', 'v400', 10, 80) < 45);
});

test('charging for the computed time reaches the target level', () => {
  const minutes = minutesBetween('dc150', 'v400', 23, 80);
  assert.ok(Math.abs(levelAfter('dc150', 'v400', 23, minutes) - 80) < 0.05);
  assert.equal(levelAfter('dc350', 'v800', 95, 600), 100);
});

test('no power flows into a full battery', () => {
  for (const source of ['home', 'wallbox', 'dc150', 'dc350'] as const) assert.equal(chargePower(source, 'v800', 100).kw, 0);
  assert.ok(chargePower('dc350', 'v800', 99).kw > 0);
});
