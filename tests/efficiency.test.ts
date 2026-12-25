import { test } from 'node:test';
import assert from 'node:assert/strict';
import { breakdown, type Driving } from '../src/lib/sim/efficiency.ts';

const modes: Driving[] = ['combined', 'city', 'highway'];

test('each car shows exactly 100 units in every kind of driving', () => {
  for (const mode of modes) {
    const b = breakdown(mode);
    for (const car of [b.ev, b.petrol]) {
      assert.equal(car.units.reduce((sum, u) => sum + u.count, 0), 100, mode);
      assert.ok(car.units.every((u) => Number.isInteger(u.count) && u.count >= 0));
    }
  }
});

test('the share at the wheels stays inside the published range', () => {
  for (const mode of modes)
    for (const car of Object.values(breakdown(mode))) {
      const [low, high = low] = car.publishedReach.split(' to ').map(Number);
      assert.ok(car.reach >= low && car.reach <= high, `${mode}: ${car.reach} outside ${car.publishedReach}`);
    }
});

test('every share shown stays inside its published range', () => {
  for (const mode of modes)
    for (const car of Object.values(breakdown(mode)))
      for (const u of car.units) {
        const [low, high = low] = u.published.split(' to ').map(Number);
        assert.ok(u.count >= low && u.count <= high, `${mode} ${u.cause}: ${u.count} outside ${u.published}`);
      }
});

test('the electric car gets far more of its energy to the wheels', () => {
  for (const mode of modes) {
    const b = breakdown(mode);
    assert.ok(b.ev.reach > 2 * b.petrol.reach, mode);
  }
});

test('braking gives back most in town and least on the highway', () => {
  const regen = (m: Driving) => breakdown(m).ev.regen;
  assert.ok(regen('city') > regen('combined') && regen('combined') > regen('highway'));
});
