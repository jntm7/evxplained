// Search, filter, sort and shareable-URL logic for /cars. No DOM access.
export const SORTS = ['name', 'range', 'charge', 'accel'] as const;
export type Sort = (typeof SORTS)[number];
export type View = 'brands' | 'models';

export interface State { view: View; q: string; region: string; body: string; sort: Sort }

export const DEFAULTS: State = { view: 'brands', q: '', region: '', body: '', sort: 'name' };

export interface Item {
  brandSlug: string;
  brand: string;
  model: string;
  /** Normalised brand, model and country, built with searchText(). */
  text: string;
  region: string;
  body: string;
  /** Estimated everyday range in km. */
  everyday: number;
  /** Lower is quicker; see chargeKey() and accelKey(). */
  charge: number;
  accel: number;
}

/** Lower case without accents, so "skoda" finds Škoda. */
export const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export const searchText = (brand: string, model: string, country: string) => fold(`${brand} ${model} ${country}`);

/**
 * Makers quote different windows (10 to 80%, 30 to 80%), so times are scaled to 70 points.
 * Cars with no time rank after every car with one, by peak power.
 */
export function chargeKey(time: { from: number; to: number; minutes: number } | null, peakKw: number | null) {
  if (time) return Math.round(((time.minutes * 70) / (time.to - time.from)) * 100) / 100;
  return peakKw ? 100_000 - peakKw : 1_000_000;
}

/** 0 to 60 mph (97 km/h) is a slightly shorter sprint than 0 to 100 km/h, so it is stretched to compare. */
export function accelKey(accel: { seconds: number; to: '100 km/h' | '60 mph' } | null) {
  if (!accel) return 1_000_000;
  return accel.to === '60 mph' ? Math.round(accel.seconds * 104) / 100 : accel.seconds;
}

const plain = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, '');

/** Spaces and punctuation are optional from the start of any word, so "ioniq5", "id4" and "etron" all work. */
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

/** The models that match, in display order. */
export function arrange<T extends Item>(items: readonly T[], state: State): T[] {
  return items.filter((i) => matches(i, state)).sort((a, b) => ORDER[state.sort](a, b) || byName(a, b));
}

/** Matching models per brand. Brands come out in the order of their best model under the current sort. */
export function byBrand<T extends Item>(arranged: readonly T[]): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of arranged) {
    const group = groups.get(item.brandSlug);
    if (group) group.push(item);
    else groups.set(item.brandSlug, [item]);
  }
  return groups;
}

/** Reads a query string, ignoring anything this page could not have written. */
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

/** The query string for a state, with defaults left out. Empty when nothing differs. */
export function toQuery(state: State) {
  const params = new URLSearchParams();
  for (const key of ['view', 'q', 'region', 'body', 'sort'] as const) {
    if (state[key] !== DEFAULTS[key]) params.set(key, state[key]);
  }
  const query = params.toString();
  return query && `?${query}`;
}

/** How many controls hidden behind "Filters and sort" on a phone differ from their default. */
export const activeCount = (state: State) => (['region', 'body', 'sort'] as const).filter((k) => state[k] !== DEFAULTS[k]).length;
