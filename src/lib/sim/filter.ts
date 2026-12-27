export const SORTS = ['name', 'range', 'charge', 'accel'] as const;
export type Sort = (typeof SORTS)[number];
export type View = 'brands' | 'models';

export interface State { view: View; q: string; region: string; body: string; sort: Sort }

export const DEFAULTS: State = { view: 'brands', q: '', region: '', body: '', sort: 'name' };

export interface Item {
  brandSlug: string;
  brand: string;
  model: string;
  text: string;
  region: string;
  body: string;
  everyday: number;
  charge: number;
  accel: number;
}

export const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export const searchText = (brand: string, model: string, country: string) => fold(`${brand} ${model} ${country}`);

export function chargeKey(time: { from: number; to: number; minutes: number } | null, peakKw: number | null) {
  if (time) return Math.round(((time.minutes * 70) / (time.to - time.from)) * 100) / 100;
  return peakKw ? 100_000 - peakKw : 1_000_000;
}

export function accelKey(accel: { seconds: number; to: '100 km/h' | '60 mph' } | null) {
  if (!accel) return 1_000_000;
  return accel.to === '60 mph' ? Math.round(accel.seconds * 104) / 100 : accel.seconds;
}

const plain = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, '');

function hasWord(text: string, word: string) {
  if (text.includes(word)) return true;
  const wanted = plain(word);
  if (!wanted) return false;
  const parts = text.split(/[^\p{L}\p{N}]+/u);
  return parts.some((_, i) => parts.slice(i).join('').startsWith(wanted));
}

export function matches(item: Item, { q, region, body }: State) {
  return (
    (!region || item.region === region) &&
    (!body || item.body === body) &&
    fold(q).split(/\s+/).every((word) => hasWord(item.text, word))
  );
}

const byName = (a: Item, b: Item) => a.brand.localeCompare(b.brand, 'en') || a.model.localeCompare(b.model, 'en', { numeric: true });

const ORDER: Record<Sort, (a: Item, b: Item) => number> = {
  name: byName,
  range: (a, b) => b.everyday - a.everyday,
  charge: (a, b) => a.charge - b.charge,
  accel: (a, b) => a.accel - b.accel,
};

export function arrange<T extends Item>(items: readonly T[], state: State): T[] {
  return items.filter((i) => matches(i, state)).sort((a, b) => ORDER[state.sort](a, b) || byName(a, b));
}

export function byBrand<T extends Item>(arranged: readonly T[]): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of arranged) {
    const group = groups.get(item.brandSlug);
    if (group) group.push(item);
    else groups.set(item.brandSlug, [item]);
  }
  return groups;
}

export function parseState(search: string, allowed: { regions: readonly string[]; bodies: readonly string[] }): State {
  const params = new URLSearchParams(search);
  const pick = <T extends string>(key: string, list: readonly T[], fallback: T) =>
    list.find((v) => v === params.get(key)) ?? fallback;
  return {
    view: pick<View>('view', ['brands', 'models'], 'brands'),
    q: (params.get('q') ?? '').slice(0, 80),
    region: pick('region', allowed.regions, ''),
    body: pick('body', allowed.bodies, ''),
    sort: pick<Sort>('sort', SORTS, 'name'),
  };
}

export function toQuery(state: State) {
  const params = new URLSearchParams();
  for (const key of ['view', 'q', 'region', 'body', 'sort'] as const) {
    if (state[key] !== DEFAULTS[key]) params.set(key, state[key]);
  }
  const query = params.toString();
  return query && `?${query}`;
}

export const activeCount = (state: State) => (['region', 'body', 'sort'] as const).filter((k) => state[k] !== DEFAULTS[k]).length;
