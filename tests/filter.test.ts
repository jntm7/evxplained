import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, accelKey, activeCount, arrange, byBrand, parseState, searchText, toQuery, type Item, type State } from '../src/lib/sim/filter.ts';

const car = (brand: string, model: string, over: Partial<Item> & { country?: string } = {}): Item => ({
  brandSlug: brand.toLowerCase(), brand, model, text: searchText(brand, model, over.country ?? 'Nowhere'),
  region: 'Europe', body: 'SUV', everyday: 300, battery: 60, charge: 150, accel: 7, price: 40_000, ...over,
});
const cars = [
  car('Zed', 'Long', { everyday: 600, battery: 100, charge: 200, accel: 9, price: 30_000, country: 'China', region: 'China' }),
  car('Škoda', 'Enyaq', { everyday: 420, country: 'Czechia' }),
  car('Acme', 'Quick', { everyday: 250, charge: 350, accel: 3, body: 'Sedan' }),
  car('Acme', 'Basic', { everyday: 500, battery: 80, charge: 0, accel: 0, price: 0 }),
];
const run = (over: Partial<State>) => arrange(cars, { ...DEFAULTS, ...over }).map((c) => `${c.brand} ${c.model}`);
const allowed = { regions: ['China', 'Europe'], bodies: ['SUV', 'Sports car'] };

test('search finds brand, model or country, ignoring case and accents', () => {
  assert.deepEqual(run({ q: 'skoda' }), ['Škoda Enyaq']);
  assert.deepEqual(run({ q: 'QUICK' }), ['Acme Quick']);
  assert.deepEqual(run({ q: 'china' }), ['Zed Long']);
  assert.deepEqual(run({ q: '  acme   bas ' }), ['Acme Basic']);
  assert.deepEqual(run({ q: 'nothing like this' }), []);
  assert.deepEqual(run({ q: 'acme - quick &' }), ['Acme Quick']);
});

test('search ignores spaces and punctuation in model names', () => {
  const names = [car('Hyundai', 'Ioniq 5'), car('Hyundai', 'Ioniq 6'), car('Volkswagen', 'ID.4'), car('Audi', 'Q4 e-tron')];
  const find = (q: string) => arrange(names, { ...DEFAULTS, q }).map((c) => c.model);
  assert.deepEqual(find('ioniq5'), ['Ioniq 5']);
  assert.deepEqual(find('id4'), ['ID.4']);
  assert.deepEqual(find('id-4'), ['ID.4']);
  assert.deepEqual(find('etron'), ['Q4 e-tron']);
  assert.deepEqual(find('oniq 6'), ['Ioniq 6']);
  assert.equal(find('!!').length, names.length);
});

test('search accepts body types and everyday names', () => {
  const list = [
    ['Volkswagen', 'ID.7', 'Germany', 'Europe', 'Sedan'], ['Tesla', 'Model Y', 'United States', 'United States', 'SUV'], ['Suzuki', 'e Vitara', 'Japan', 'Japan', 'SUV'],
  ].map(([brand, model, country, region, body]) => car(brand, model, { region, body, text: searchText(brand, model, country, region, body) }));
  const find = (q: string) => arrange(list, { ...DEFAULTS, q }).map((c) => c.brand);
  assert.deepEqual(find('vw'), ['Volkswagen']);
  assert.deepEqual(find('usa'), ['Tesla']);
  assert.deepEqual(find('north america'), ['Tesla']);
  assert.deepEqual(find('uk'), []);
  assert.deepEqual(find('suv'), ['Suzuki', 'Tesla']);
  assert.deepEqual(find('american suv'), ['Tesla']);
  assert.deepEqual(find('saloon'), ['Volkswagen']);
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
  assert.deepEqual(run({ sort: 'battery' }), ['Zed Long', 'Acme Basic', 'Acme Quick', 'Škoda Enyaq']);
});

test('a reversed sort turns the order round but keeps unknown figures last', () => {
  assert.deepEqual(run({ reversed: true }), ['Zed Long', 'Škoda Enyaq', 'Acme Quick', 'Acme Basic']);
  assert.deepEqual(run({ sort: 'price' }), ['Zed Long', 'Acme Quick', 'Škoda Enyaq', 'Acme Basic']);
  assert.deepEqual(run({ sort: 'price', reversed: true }), ['Acme Quick', 'Škoda Enyaq', 'Zed Long', 'Acme Basic']);
  assert.deepEqual(run({ sort: 'charge', reversed: true }), ['Škoda Enyaq', 'Zed Long', 'Acme Quick', 'Acme Basic']);
  assert.deepEqual(run({ sort: 'accel', reversed: true }), ['Zed Long', 'Škoda Enyaq', 'Acme Quick', 'Acme Basic']);
});

test('models are grouped by brand in the order they arrive', () => {
  const brands = byBrand(arrange(cars, { ...DEFAULTS, sort: 'range' }));
  assert.deepEqual([...brands.keys()], ['zed', 'acme', 'škoda']);
  assert.equal(brands.get('acme')!.length, 2);
});

test('a 0 to 60 mph time does not beat an equal 0 to 100 km/h time', () => {
  assert.ok(accelKey({ seconds: 5, to: '100 km/h' }) < accelKey({ seconds: 5, to: '60 mph' }));
  assert.equal(accelKey(null), 0);
});

test('a filtered view survives a trip through the address bar', () => {
  const state: State = { view: 'brands', q: 'great wall & co', region: 'China', body: 'Sports car', sort: 'charge', reversed: true };
  assert.deepEqual(parseState(toQuery(state), allowed), state);
  assert.equal(toQuery(DEFAULTS), '');
  assert.equal(toQuery({ ...DEFAULTS, sort: 'range' }), '?sort=range');
});

test('a hand-edited address falls back to defaults', () => {
  assert.deepEqual(parseState('?view=grid&region=Mars&body=Boat&sort=colour&utm=x', allowed), DEFAULTS);
});

test('the phone filter count ignores search and view', () => {
  assert.equal(activeCount({ ...DEFAULTS, view: 'brands', q: 'a' }), 0);
  assert.equal(activeCount({ ...DEFAULTS, region: 'China', sort: 'range' }), 2);
  assert.equal(activeCount({ ...DEFAULTS, reversed: true }), 1);
  assert.equal(activeCount({ ...DEFAULTS, sort: 'range', reversed: true }), 1);
  assert.equal(activeCount({ ...DEFAULTS, view: 'brands', region: 'China', sort: 'range' }), 1);
});
