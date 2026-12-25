export type SourceId = 'home' | 'wallbox' | 'dc150' | 'dc350';
export type CarId = 'v400' | 'v800';

export const SOURCES: Record<SourceId, { label: string; kind: 'ac' | 'dc'; kw: number }> = {
  home: { label: 'Home socket', kind: 'ac', kw: 2.3 },
  wallbox: { label: 'Wallbox', kind: 'ac', kw: 22 },
  dc150: { label: '150 kW DC', kind: 'dc', kw: 150 },
  dc350: { label: '350 kW DC', kind: 'dc', kw: 350 },
};

/** Battery level (%) against the most power the battery accepts (kW). Simplified, not one real car,
 * but shaped so 10 to 80% averages what InsideEVs measured: 102 kW (Tesla Model 3, 400 V) and 172 kW (Hyundai Ioniq 5, 800 V). */
type Curve = [level: number, kw: number][];

export const CARS: Record<CarId, { label: string; onboardKw: number; curve: Curve }> = {
  v400: {
    label: '400 V car',
    onboardKw: 11,
    curve: [[0, 90], [8, 165], [30, 150], [55, 95], [70, 70], [80, 50], [90, 30], [100, 5]],
  },
  v800: {
    label: '800 V car',
    onboardKw: 11,
    curve: [[0, 115], [8, 200], [40, 210], [55, 165], [70, 140], [80, 105], [90, 46], [100, 5]],
  },
};

/** Both cars get the same battery so that only the charging hardware differs. */
export const PACK_KWH = 75;

export function acceptedKw(car: CarId, level: number): number {
  const curve = CARS[car].curve;
  const i = Math.max(1, curve.findIndex(([at]) => at >= level));
  const [x0, y0] = curve[i - 1];
  const [x1, y1] = curve[i];
  return y0 + ((y1 - y0) * (level - x0)) / (x1 - x0);
}

export type Limit = 'source' | 'onboard' | 'battery';

/** Power flowing at this battery level, and which part of the chain is holding it there. */
export function chargePower(source: SourceId, car: CarId, level: number): { kw: number; limit: Limit } {
  if (level >= 100) return { kw: 0, limit: 'battery' };
  const { kind, kw } = SOURCES[source];
  let best: { kw: number; limit: Limit } = { kw, limit: 'source' };
  if (kind === 'ac' && CARS[car].onboardKw < best.kw) best = { kw: CARS[car].onboardKw, limit: 'onboard' };
  const accepted = acceptedKw(car, level);
  if (accepted < best.kw) best = { kw: accepted, limit: 'battery' };
  return best;
}

const STEP = 0.25;
const minutesForStep = (source: SourceId, car: CarId, from: number, size: number) =>
  ((PACK_KWH * size) / 100 / chargePower(source, car, from + size / 2).kw) * 60;

export function minutesBetween(source: SourceId, car: CarId, from: number, to: number): number {
  let minutes = 0;
  for (let at = from; at < to - 1e-9; at += STEP) minutes += minutesForStep(source, car, at, Math.min(STEP, to - at));
  return minutes;
}

export function levelAfter(source: SourceId, car: CarId, from: number, minutes: number): number {
  let level = from;
  let left = minutes;
  while (level < 100) {
    const size = Math.min(STEP, 100 - level);
    const need = minutesForStep(source, car, level, size);
    if (need > left) return level + (size * left) / need;
    left -= need;
    level += size;
  }
  return 100;
}

export const energyKwh = (from: number, to: number) => (PACK_KWH * (to - from)) / 100;

/** Where a session ends. The lab does not start one from here upward. */
export const TARGET = 80;

export function duration(minutes: number): string {
  const total = Math.round(minutes);
  if (total < 1) return 'under 1 min';
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`;
}

export const power = (kw: number) => `${kw < 10 ? Math.round(kw * 10) / 10 : Math.round(kw)} kW`;

/** One sentence naming what holds the power down at this moment. */
export function limitNote(source: SourceId, car: CarId, level: number): string {
  const { limit } = chargePower(source, car, level);
  const { kind, kw } = SOURCES[source];
  if (level >= 100) return 'The battery is full, so no more power flows in.';
  const same = 'A 400 V or 800 V battery makes no difference here.';
  if (limit === 'onboard')
    return `The car's on-board charger is the limit. It converts at most ${CARS[car].onboardKw} kW, so the rest of the wallbox's ${kw} kW goes unused. ${same}`;
  if (limit === 'source')
    return kind === 'ac'
      ? `The socket is the limit. It supplies about ${kw} kW, far less than the car can convert. ${same}`
      : `The charger is the limit. The battery could take more than ${kw} kW at this level.`;
  return level >= TARGET
    ? 'The battery is the limit. A nearly full battery takes power slowly to protect its cells, so road trips usually unplug around 80%.'
    : 'The battery is the limit. It takes only as much as its cells can safely absorb at this level.';
}
