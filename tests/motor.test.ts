import { test } from 'node:test';
import assert from 'node:assert/strict';
import { acHz, fieldAngle, fieldVector, isSlowing, phaseCurrents, rpm, settled, shownHz, step, type MotorState } from '../src/lib/sim/motor.ts';

const run = (s: MotorState, target: number, seconds: number, seen?: (s: MotorState) => void) => {
  for (let i = 0; i < seconds * 60; i++) {
    s = step(s, target, 1 / 60);
    seen?.(s);
  }
  return s;
};
const rest: MotorState = { speed: 0, torque: 0, angle: 0 };
/** Signed turn between two angles, the short way round. */
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const turns = (angles: number[]) => angles.slice(1).map((a, i) => turn(angles[i], a));
const cycle = Array.from({ length: 37 }, (_, i) => (i * Math.PI) / 18);

test('three shifted currents make a field of steady strength that turns one way', () => {
  const fields = cycle.map((a) => fieldVector(phaseCurrents(a, 0.8)));
  for (const f of fields) assert.ok(Math.abs(f.strength - 0.8) < 1e-9);
  assert.ok(turns(fields.map((f) => f.angle)).every((t) => t > 0));
});

test('swapping two phases turns the field the other way', () => {
  const swapped = cycle.map((a) => {
    const [a1, b, c] = phaseCurrents(a, 1);
    return fieldVector([a1, c, b]).angle;
  });
  assert.ok(turns(swapped).every((t) => t < 0));
});

test('nearly full turning force is there from a standstill', () => {
  const s = step(rest, 1, 1 / 60);
  assert.ok(s.speed < 0.02);
  assert.ok(s.torque > 0.9);
});

test('pressing harder means a faster motor and faster alternating current', () => {
  const gentle = run(rest, 0.25, 10);
  const hard = run(rest, 0.75, 10);
  assert.ok(rpm(hard.speed) > rpm(gentle.speed));
  assert.ok(acHz(hard.speed) > acHz(gentle.speed));
  // Three magnet pole pairs: the current alternates three times for each turn of the motor.
  assert.equal(acHz(hard.speed), 3 * (rpm(hard.speed) / 60));
});

test('the field leads the rotor when driving and trails it when slowing', () => {
  const driving = run(rest, 0.8, 1);
  assert.ok(turn(driving.angle, fieldAngle(driving)) > 1.5);
  const slowing = run(run(rest, 0.8, 10), 0, 0.5);
  assert.ok(isSlowing(slowing));
  assert.ok(turn(slowing.angle, fieldAngle(slowing)) < -1.5);
});

test('releasing the pedal brings the motor to rest with no current', () => {
  const stopped = run(run(rest, 1, 10), 0, 15);
  assert.equal(stopped.speed, 0);
  assert.equal(Math.abs(stopped.torque), 0);
});

test('selecting reverse slows the motor, then turns it backwards', () => {
  let slowed = false;
  const forward = run(rest, 0.5, 10);
  const back = run(forward, -0.5, 10, (s) => (slowed ||= isSlowing(s)));
  assert.ok(slowed);
  assert.equal(back.speed, -0.5);
  assert.ok(turn(back.angle, step(back, -0.5, 1 / 60).angle) < 0);
});

test('the drawing never pulses faster than twice a second', () => {
  assert.ok(shownHz(settled(1, 0).speed) < 2);
});
