export const SORTS = ['name', 'range', 'battery', 'charge', 'accel', 'price'] as const;
export type Sort = (typeof SORTS)[number];
export type View = 'brands' | 'models';

export interface State { view: View; q: string; region: string; body: string; sort: Sort;
  reversed: boolean;
}

export const DEFAULTS: State = { view: 'models', q: '', region: '', body: '', sort: 'name', reversed: false };

export interface Item {
  brandSlug: string;
  brand: string;
  model: string;
  text: string;
  region: string;
  body: string;
  everyday: number;
  battery: number;
  charge: number;
  accel: number;
  price: number;
}

export const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const ALIASES: Record<string, string> = {
  Volkswagen: 'VW',
  Chevrolet: 'Chevy',
  'United States': 'USA American North America',
  Vietnam: 'Vietnamese Southeast Asia',
  'United Kingdom': 'UK Britain British',
  'South Korea': 'Korean',
  Germany: 'German',
  Japan: 'Japanese',
  China: 'Chinese',
  Sedan: 'Saloon',
  Wagon: 'Estate',
  MPV: 'Minivan',
  Pickup: 'Truck',
};

export const searchText = (brand: string, model: string, ...facts: string[]) =>
  fold([brand, model, ...facts, ...[brand, ...facts].map((f) => ALIASES[f] ?? '')].join(' '));

export function accelKey(accel: { seconds: number; to: '100 km/h' | '60 mph' } | null) {
  if (!accel) return 0;
  return accel.to === '60 mph' ? Math.round(accel.seconds * 104) / 100 : accel.seconds;
}

const plain = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, '');

function hasWord(text: string, word: string) {
  if (word.length > 2 && text.includes(word)) return true;
  const wanted = plain(word);
  if (!wanted) return false;
  const parts = text.split(/[^\p{L}\p{N}]+/u);
  return parts.some((_, i) => parts.slice(i).join('').startsWith(wanted));
}

export const searchWords = (q: string) => fold(q).split(/\s+/).filter(plain);

export function matches(item: Item, { q, region, body }: State) {
  return (
    (!region || item.region === region) &&
    (!body || item.body === body) &&
    searchWords(q).every((word) => hasWord(item.text, word))
  );
}

const byName = (a: Item, b: Item) => a.brand.localeCompare(b.brand, 'en') || a.model.localeCompare(b.model, 'en', { numeric: true });

const FIGURE: Record<Exclude<Sort, 'name'>, (i: Item) => number> = {
  range: (i) => i.everyday, battery: (i) => i.battery, charge: (i) => i.charge, accel: (i) => i.accel, price: (i) => i.price,
};

function order({ sort, reversed }: State) {
  const turn = reversed ? -1 : 1;
  if (sort === 'name') return (a: Item, b: Item) => byName(a, b) * turn;
  const figure = FIGURE[sort];
  const best = sort === 'accel' || sort === 'price' ? turn : -turn;
  return (a: Item, b: Item) => Number(!figure(a)) - Number(!figure(b)) || (figure(a) - figure(b)) * best || byName(a, b);
}

export function arrange<T extends Item>(items: readonly T[], state: State): T[] {
  return items.filter((i) => matches(i, state)).sort(order(state));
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
    view: pick<View>('view', ['models', 'brands'], DEFAULTS.view),
    q: (params.get('q') ?? '').slice(0, 80),
    region: pick('region', allowed.regions, ''),
    body: pick('body', allowed.bodies, ''),
    sort: pick<Sort>('sort', SORTS, 'name'),
    reversed: params.get('reversed') === '1',
  };
}

export function toQuery(state: State) {
  const params = new URLSearchParams();
  for (const key of ['view', 'q', 'region', 'body', 'sort'] as const) {
    if (state[key] !== DEFAULTS[key]) params.set(key, state[key]);
  }
  if (state.reversed) params.set('reversed', '1');
  const query = params.toString();
  return query && `?${query}`;
}

export const activeCount = (state: State) => (state.view === 'models' ? ['region', 'body', 'sort'] as const : ['region', 'body'] as const).filter((k) => state[k] !== DEFAULTS[k] || (k === 'sort' && state.reversed)).length;
