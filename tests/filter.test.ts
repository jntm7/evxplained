import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, accelKey, activeCount, arrange, byBrand, chargeKey, parseState, searchText, toQuery, type Item, type State } from '../src/lib/sim/filter.ts';

const car = (brand: string, model: string, over: Partial<Item> & { country?: string } = {}): Item => ({
  brandSlug: brand.toLowerCase(), brand, model, text: searchText(brand, model, over.country ?? 'Nowhere'),
  region: 'Europe', body: 'SUV', everyday: 300, charge: 30, accel: 7, ...over,
});
const cars = [
  car('Zed', 'Long', { everyday: 600, charge: 25, accel: 9, country: 'China', region: 'China' }),
  car('Škoda', 'Enyaq', { everyday: 420, country: 'Czechia' }),
  car('Acme', 'Quick', { everyday: 250, charge: 18, accel: 3, body: 'Sedan' }),
  car('Acme', 'Basic', { everyday: 500, charge: 1_000_000, accel: 1_000_000 }),
];
const run = (over: Partial<State>) => arrange(cars, { ...DEFAULTS, ...over }).map((c) => `${c.brand} ${c.model}`);
const allowed = { regions: ['China', 'Europe'], bodies: ['SUV', 'Sports car'] };

test('search finds brand, model or country, ignoring case and accents', () => {
  assert.deepEqual(run({ q: 'skoda' }), ['Škoda Enyaq']);
  assert.deepEqual(run({ q: 'QUICK' }), ['Acme Quick']);
  assert.deepEqual(run({ q: 'china' }), ['Zed Long']);
  assert.deepEqual(run({ q: '  acme   bas ' }), ['Acme Basic']);
  assert.deepEqual(run({ q: 'nothing like this' }), []);
});

test('search ignores spaces and punctuation in model names', () => {
  const names = [car('Hyundai', 'Ioniq 5'), car('Hyundai', 'Ioniq 6'), car('Volkswagen', 'ID.4'), car('Audi', 'Q4 e-tron')];
  const find = (q: string) => arrange(names, { ...DEFAULTS, q }).map((c) => c.model);
  assert.deepEqual(find('ioniq5'), ['Ioniq 5']);
  assert.deepEqual(find('id4'), ['ID.4']);
  assert.deepEqual(find('id-4'), ['ID.4']);
  assert.deepEqual(find('etron'), ['Q4 e-tron']);
  assert.deepEqual(find('oniq 6'), ['Ioniq 6']);
  assert.deepEqual(find('!!'), []);
});

test('region and body narrow the list together', () => {
  assert.deepEqual(run({ region: 'Europe', body: 'Sedan' }), ['Acme Quick']);
  assert.deepEqual(run({ region: 'China', body: 'Sedan' }), []);
});

test('each sort puts the best car first and unknown figures last', () => {
  assert.deepEqual(run({}), ['Acme Basic', 'Acme Quick', 'Škoda Enyaq', 'Zed Long']);
  assert.deepEqual(run({ sort: 'range' }), ['Zed Long', 'Acme Basic', 'Škoda Enyaq', 'Acme Quick']);
  assert.deepEqual(run({ sort: 'charge' }), ['Acme Quick', 'Zed Long', 'Škoda Enyaq', 'Acme Basic']);
  assert.deepEqual(run({ sort: 'accel' }), ['Acme Quick', 'Škoda Enyaq', 'Zed Long', 'Acme Basic']);
});

test('brands are ordered by their best matching model', () => {
  const brands = byBrand(arrange(cars, { ...DEFAULTS, sort: 'range' }));
  assert.deepEqual([...brands.keys()], ['zed', 'acme', 'škoda']);
  assert.equal(brands.get('acme')!.length, 2);
});

test('charging compares across different charge windows', () => {
  // 30 to 80% in 20 minutes is slower going than 10 to 80% in 25 minutes.
  assert.ok(chargeKey({ from: 10, to: 80, minutes: 25 }, 100) < chargeKey({ from: 30, to: 80, minutes: 20 }, 300));
  assert.ok(chargeKey({ from: 10, to: 80, minutes: 60 }, 50) < chargeKey(null, 500));
  assert.ok(chargeKey(null, 250) < chargeKey(null, 100));
  assert.ok(chargeKey(null, 100) < chargeKey(null, null));
});

test('a 0 to 60 mph time does not beat an equal 0 to 100 km/h time', () => {
  assert.ok(accelKey({ seconds: 5, to: '100 km/h' }) < accelKey({ seconds: 5, to: '60 mph' }));
  assert.ok(accelKey({ seconds: 19, to: '100 km/h' }) < accelKey(null));
});

test('a filtered view survives a trip through the address bar', () => {
  const state: State = { view: 'models', q: 'great wall & co', region: 'China', body: 'Sports car', sort: 'charge' };
  assert.deepEqual(parseState(toQuery(state), allowed), state);
  assert.equal(toQuery(DEFAULTS), '');
  assert.equal(toQuery({ ...DEFAULTS, sort: 'range' }), '?sort=range');
});

test('a hand-edited address falls back to defaults', () => {
  assert.deepEqual(parseState('?view=grid&region=Mars&body=Boat&sort=price&utm=x', allowed), DEFAULTS);
});

test('the phone filter count ignores search and view', () => {
  assert.equal(activeCount({ ...DEFAULTS, view: 'models', q: 'a' }), 0);
  assert.equal(activeCount({ ...DEFAULTS, region: 'China', sort: 'range' }), 2);
});
