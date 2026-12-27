export const MOTOR = {
  polePairs: 3,
  reduction: 9.5,
  wheelDiameterM: 0.67,
  topRpm: 12000,
  slowdown: 500,
} as const;

const TAU = Math.PI * 2;
const MAX_RATE = 0.35;
const WAVE_SECONDS = 2.5;

export interface MotorState {
  speed: number;
  torque: number;
  angle: number;
}

const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

const rolling = (speed: number, target: number) =>
  target === 0 ? 0 : Math.sign(speed || target) * (0.2 + 0.25 * speed * speed);

export const rpm = (speed: number) => Math.abs(speed) * MOTOR.topRpm;
export const acHz = (speed: number) => (rpm(speed) * MOTOR.polePairs) / 60;
export const roadKmh = (speed: number) => (rpm(speed) / MOTOR.reduction) * Math.PI * MOTOR.wheelDiameterM * 0.06;
export const shownHz = (speed: number) => acHz(speed) / MOTOR.slowdown;
export const isSlowing = (s: MotorState) => s.speed * s.torque < 0;

export function step(s: MotorState, target: number, dt: number): MotorState {
  const rate = clamp((target - s.speed) * 1.5, MAX_RATE);
  let speed = s.speed + rate * dt;
  if (Math.abs(target - speed) < 0.002) speed = target;
  const torque = clamp(rolling(s.speed, target) + (rate / MAX_RATE) * 0.75, 1);
  const angle = s.angle + Math.sign(speed) * shownHz(speed) * TAU * dt;
  return { speed, torque, angle: angle % TAU };
}

export const settled = (target: number, angle: number): MotorState => ({
  speed: target,
  torque: rolling(target, target),
  angle,
});

export const fieldAngle = (s: MotorState) => s.angle + (Math.PI / 2) * clamp(s.torque / 0.15, 1);

export const phaseCurrents = (field: number, amplitude: number) =>
  [0, 1, 2].map((k) => amplitude * Math.cos(field - (k * TAU) / 3)) as [number, number, number];

export function fieldVector(currents: readonly [number, number, number]) {
  let x = 0;
  let y = 0;
  currents.forEach((i, k) => {
    x += (2 / 3) * i * Math.sin((k * TAU) / 3);
    y += (2 / 3) * i * -Math.cos((k * TAU) / 3);
  });
  return { strength: Math.hypot(x, y), angle: Math.atan2(x, -y) };
}

export const waveHeight = (torque: number) => Math.abs(torque) ** 0.7;

export function wavePath(s: MotorState, phase: number) {
  const sense = Math.sign(s.speed) || 1;
  const cycles = shownHz(s.speed) * WAVE_SECONDS;
  const height = 17 * waveHeight(s.torque);
  const field = fieldAngle(s);
  let d = '';
  for (let n = 0; n <= 50; n++) {
    const at = field + sense * (1 - n / 50) * cycles * TAU - (phase * TAU) / 3;
    d += `${n ? 'L' : 'M'}${n * 2} ${(20 - height * Math.cos(at)).toFixed(1)}`;
  }
  return d;
}

export const TEETH = [0, 1, 2].flatMap((phase) => [
  { phase, deg: phase * 120, wound: 1 },
  { phase, deg: phase * 120 + 180, wound: -1 },
]);

const degrees = (radians: number) => (radians * 180) / Math.PI;

export function frame(s: MotorState) {
  const amplitude = Math.abs(s.torque);
  const field = fieldAngle(s);
  const currents = phaseCurrents(field, amplitude);
  const vector = fieldVector(currents);
  return {
    rotorDeg: degrees(s.angle),
    fieldDeg: degrees(vector.angle),
    arrow: vector.strength < 0.02 ? 0 : 34 + 22 * vector.strength,
    teeth: TEETH.map(({ phase, wound }) => {
      const i = currents[phase] * wound;
      const strength = Math.abs(i) ** 0.6;
      return { strength, pole: strength < 0.25 ? '' : i > 0 ? 'S' : 'N' };
    }),
    waves: [0, 1, 2].map((phase) => ({
      path: wavePath(s, phase),
      now: (20 - 17 * waveHeight(s.torque) * Math.cos(field - (phase * Math.PI * 2) / 3)).toFixed(1),
    })),
  };
}
