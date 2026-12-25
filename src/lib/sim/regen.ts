/** A simplified mid-size electric car in town. All values are typical, not any one model. */
export const CAR = {
  massKg: 2100,
  /** Drag coefficient times frontal area, in square metres. */
  dragArea: 0.72,
  rolling: 0.008,
  cityLimitKmh: 50,
  /** Metres per second, per second. */
  accel: 2,
  liftDecel: 1.3,
  brakeDecel: 4.5,
  /** The hardest the motor alone can slow the car. */
  regenDecel: 2.45,
  driveEfficiency: 0.85,
  regenEfficiency: 0.8,
} as const;

export type Pedal = 'accelerate' | 'hold' | 'lift' | 'brake';
export type Battery = 'normal' | 'full' | 'cold';

/** Most power each battery can take back, in kW. A full or very cold battery accepts little. */
export const REGEN_LIMIT_KW: Record<Battery, number> = { normal: 100, full: 2, cold: 10 };

/** Simulation step in seconds. */
export const TICK = 1 / 60;

export interface Drive {
  /** Metres per second. */
  v: number;
  t: number;
  usedJ: number;
  recoveredJ: number;
  /** Turned to heat by the friction brakes. */
  heatJ: number;
  /** Spent pushing through air and rolling the tyres. */
  roadJ: number;
  /** Power at the battery now: positive out, negative in. */
  batteryKw: number;
  heatKw: number;
}

export const STOPPED: Drive = { v: 0, t: 0, usedJ: 0, recoveredJ: 0, heatJ: 0, roadJ: 0, batteryKw: 0, heatKw: 0 };

export const limitMs = CAR.cityLimitKmh / 3.6;

export function step(s: Drive, pedal: Pedal, battery: Battery, dt = TICK): Drive {
  const wanted = { accelerate: CAR.accel, hold: 0, lift: -CAR.liftDecel, brake: -CAR.brakeDecel }[pedal];
  const v = Math.max(0, Math.min(limitMs, s.v + wanted * dt));
  const metres = ((s.v + v) / 2) * dt;
  const mid = (s.v + v) / 2;
  const road = (CAR.massKg * 9.81 * CAR.rolling + 0.6 * CAR.dragArea * mid * mid) * metres;
  // Work the motor or brakes must do at the wheels. Negative means the car has energy to give up.
  const work = (CAR.massKg * (v * v - s.v * s.v)) / 2 + road;
  let out = 0;
  let back = 0;
  let heat = 0;
  if (work > 0) out = work / CAR.driveEfficiency;
  else {
    const braking = -work;
    const motor = Math.min(
      braking,
      CAR.massKg * CAR.regenDecel * metres,
      (REGEN_LIMIT_KW[battery] * 1000 * dt) / CAR.regenEfficiency,
    );
    back = motor * CAR.regenEfficiency;
    heat = braking - motor;
  }
  return {
    v,
    t: s.t + dt,
    usedJ: s.usedJ + out,
    recoveredJ: s.recoveredJ + back,
    heatJ: s.heatJ + heat,
    roadJ: s.roadJ + road,
    batteryKw: (out - back) / dt / 1000,
    heatKw: heat / dt / 1000,
  };
}

export const wh = (joules: number) => joules / 3600;
/** Recovered energy as a share of energy used, 0 to 1. */
export const share = (s: Drive) => (s.usedJ > 0 ? s.recoveredJ / s.usedJ : 0);

/** Twenty seconds of town driving with two stops. */
export const TRIP: readonly (readonly [Pedal, number])[] = [
  ['accelerate', 5],
  ['hold', 2],
  ['brake', 3],
  ['accelerate', 4],
  ['lift', 4.5],
  ['brake', 1.5],
];

/** The pedal at this moment of the trip, or null once it is over. */
export function tripPedal(t: number): Pedal | null {
  let end = 0;
  for (const [pedal, seconds] of TRIP) {
    end += seconds;
    if (t < end - 1e-6) return pedal;
  }
  return null;
}

export function runTrip(battery: Battery, dt = TICK) {
  let s = STOPPED;
  for (let pedal = tripPedal(0); pedal; pedal = tripPedal(s.t)) s = step(s, pedal, battery, dt);
  return s;
}
