import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAR, STOPPED, limitMs, runTrip, share, step, tripPedal, type Battery, type Drive, type Pedal } from '../src/lib/sim/regen.ts';

const run = (s: Drive, pedal: Pedal, seconds: number, battery: Battery = 'normal') => {
  for (let i = 0; i < seconds * 60; i++) s = step(s, pedal, battery);
  return s;
};
const atLimit = run(STOPPED, 'accelerate', 10);

test('speeding up takes energy out of the battery and stops at the city limit', () => {
  assert.ok(atLimit.usedJ > 0);
  assert.equal(atLimit.recoveredJ, 0);
  assert.equal(atLimit.v, limitMs);
});

test('lifting off puts energy back without using the brakes', () => {
  const s = run(atLimit, 'lift', 3);
  assert.ok(s.v < atLimit.v);
  assert.ok(s.recoveredJ > 0);
  assert.equal(s.heatJ, atLimit.heatJ);
});

test('braking hard is more than the motor can take, so some energy becomes heat', () => {
  const s = run(atLimit, 'brake', 4);
  assert.equal(s.v, 0);
  assert.ok(s.recoveredJ > 0);
  assert.ok(s.heatJ > 0);
});

test('a full or very cold battery gets less back and the brakes make up the difference', () => {
  const [normal, full, cold] = (['normal', 'full', 'cold'] as const).map((b) => run(atLimit, 'lift', 5, b));
  assert.ok(normal.recoveredJ > cold.recoveredJ && cold.recoveredJ > full.recoveredJ);
  assert.ok(full.heatJ > cold.heatJ && cold.heatJ > normal.heatJ);
  assert.equal(full.v, normal.v);
});

test('no energy is created: everything used is moving, returned, or lost', () => {
  let s = STOPPED;
  for (const pedal of ['accelerate', 'hold', 'lift', 'accelerate', 'brake', 'accelerate'] as const) {
    s = run(s, pedal, 2.5, 'cold');
    const moving = (CAR.massKg * s.v * s.v) / 2;
    const net = s.usedJ * CAR.driveEfficiency - s.recoveredJ / CAR.regenEfficiency - s.heatJ - s.roadJ;
    assert.ok(Math.abs(net - moving) < 1, `${net} vs ${moving}`);
  }
});

test('the city trip ends stopped after 20 seconds and compares battery conditions', () => {
  const normal = runTrip('normal');
  assert.ok(Math.abs(normal.t - 20) < 0.05);
  assert.equal(normal.v, 0);
  assert.equal(tripPedal(normal.t), null);
  assert.ok(share(normal) > 0.3 && share(normal) < 0.7);
  assert.ok(share(runTrip('full')) < share(normal) / 4);
});

test('the result does not depend on the frame rate', () => {
  assert.ok(Math.abs(share(runTrip('normal', 1 / 20)) - share(runTrip('normal'))) < 0.02);
});
