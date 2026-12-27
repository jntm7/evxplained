import type { Model } from '../../data/schema';
import { fold } from '../../lib/sim/filter.ts';
import { distance, speed, toUnit, type Units } from '../../lib/units';

const AXIS_KM = 1000;
export const axisPct = (km: number) => `${Math.min((km / AXIS_KM) * 100, 100).toFixed(2)}%`;

const DOTS_KM = { from: 100, to: 900 };
export const dotPct = (km: number) =>
  `${(((Math.min(Math.max(km, DOTS_KM.from), DOTS_KM.to) - DOTS_KM.from) / (DOTS_KM.to - DOTS_KM.from)) * 100).toFixed(2)}%`;

export const anchor = (m: Pick<Model, 'name' | 'trim'>) =>
  fold(`${m.name} ${m.trim}`).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

export const fullName = (brand: string, model: string) => (fold(model).startsWith(fold(brand)) ? model : `${brand} ${model}`);

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function spanText(values: number[], units: Units) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  return low === high ? distance(low, units) : `${Math.round(toUnit(low, units))} to ${distance(high, units)}`;
}

export const sprintTarget = (to: NonNullable<Model['accel']>['to'], units: Units) =>
  `0 to ${speed(to === '60 mph' ? 96.56 : 100, units)}`;

export const hostname = (url: string) => new URL(url).hostname.replace(/^www\./, '');

export const monthName = (asOf: string) =>
  new Date(`${asOf}-15T00:00:00Z`).toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
