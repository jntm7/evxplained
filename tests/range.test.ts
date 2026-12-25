import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARS, simulate, type CarKey, type Trip } from '../src/lib/sim/range.ts';

const base: Trip = { kmh: 90, celsius: 20, heater: 'pump', car: 'sedan' };
const cars = Object.keys(CARS) as CarKey[];

test('air resistance is the biggest cost at motorway speed but not in town', () => {
  for (const car of cars) {
    const fast = simulate({ ...base, car, kmh: 120 }).parts;
    assert.equal(Math.max(...Object.values(fast)), fast.air, car);
    const slow = simulate({ ...base, car, kmh: 40 }).parts;
    assert.ok(slow.air < slow.rolling, car);
  }
});

test('driving faster always shortens range on a mild day', () => {
  for (let kmh = 40; kmh <= 140; kmh += 10) assert.ok(simulate({ ...base, kmh }).km < simulate({ ...base, kmh: kmh - 10 }).km);
});

test('heating costs more per kilometre when you drive slowly', () => {
  const cold = { ...base, celsius: -10 };
  assert.ok(simulate({ ...cold, kmh: 30 }).parts.climate > 3 * simulate({ ...cold, kmh: 110 }).parts.climate);
});

test('a heat pump saves most in mild cold and less in deep cold', () => {
  const saving = (celsius: number) =>
    simulate({ ...base, celsius, heater: 'resistive' }).parts.climate - simulate({ ...base, celsius }).parts.climate;
  assert.ok(saving(0) > saving(-20));
  assert.ok(saving(0) > saving(15));
  assert.ok(saving(-20) >= 0);
});

test('both cold and heat cost range against a mild day', () => {
  const mild = simulate(base).km;
  assert.ok(simulate({ ...base, celsius: -10 }).km < mild);
  assert.ok(simulate({ ...base, celsius: 38 }).km < mild);
});

test('every setting gives a finite range and parts that add up', () => {
  for (const car of cars)
    for (const heater of ['pump', 'resistive'] as const)
      for (let kmh = 30; kmh <= 140; kmh += 5)
        for (let celsius = -20; celsius <= 40; celsius += 5) {
          const r = simulate({ car, heater, kmh, celsius });
          assert.ok(Number.isFinite(r.km) && r.km > 0);
          assert.ok(Math.abs(Object.values(r.parts).reduce((a, b) => a + b) - r.total) < 1e-9);
          assert.ok(r.total < 45, `bar scale exceeded: ${r.total}`);
        }
});
