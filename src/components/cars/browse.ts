// Progressive enhancement for /cars: the lists are already in the page; this only hides and reorders them.
import { $, announcer, bindSegmented } from '../../lib/controls';
import { play } from '../../lib/sfx';
import { DEFAULTS, activeCount, arrange, byBrand, parseState, toQuery, type Item, type Sort, type State, type View } from '../../lib/sim/filter';
import { plural, spanText } from './format';

const root = document.querySelector<HTMLElement>('[data-cars]')!;
const all = <T extends Element = HTMLElement>(selector: string) => [...root.querySelectorAll<T>(selector)];

const items = all('[data-model-row]').map((el) => {
  const d = el.dataset as Record<string, string>;
  return {
    el, id: d.modelRow, brandSlug: d.brandSlug, brand: d.brand, model: d.model, text: d.text, region: d.region, body: d.body,
    everyday: Number(d.everyday), charge: Number(d.charge), accel: Number(d.accel),
  } satisfies Item & { el: HTMLElement; id: string };
});
const brands = new Map(all('[data-brand-row]').map((el) => [el.dataset.brandRow!, {
  el,
  group: el.parentElement!,
  link: el.querySelector('a')!,
  matches: el.querySelector<HTMLElement>('[data-matches]')!,
  count: el.querySelector('[data-count]')!,
  km: el.querySelector('[data-span] .u-km')!,
  mi: el.querySelector('[data-span] .u-mi')!,
}]));
const ticks = all('[data-tick]');
const groups = all('[data-group]');
const flat = $<HTMLElement>('cars-flat');
const list = $<HTMLElement>('cars-models');

const q = $<HTMLInputElement>('cars-q');
const body = $<HTMLSelectElement>('cars-body');
const sort = $<HTMLSelectElement>('cars-sort');
const more = $<HTMLDetailsElement>('cars-more');
const radios = (name: string) => all<HTMLInputElement>(`input[name="${name}"]`);

const state: State = parseState(location.search, {
  regions: radios('region').map((r) => r.value),
  bodies: [...body.options].map((o) => o.value),
});

const NOTES: Record<Sort, string> = {
  name: '',
  range: 'Longest estimated everyday range first.',
  charge: "Makers' fast-charge times, scaled to a 10 to 80% top-up. Cars without a time come last.",
  accel: 'Quickest first. 0 to 60 mph times are adjusted slightly to compare with 0 to 100 km/h.',
};

// Waits for a pause in typing, so a screen reader hears one count and not one per letter.
const announce = announcer($('cars-status'));
let ready = false;

function render() {
  const shown = arrange(items, state);
  const ids = new Set(shown.map((i) => i.id));
  const found = byBrand(shown);

  items.forEach((i) => { i.el.hidden = !ids.has(i.id); });
  list.append(...shown.map((i) => i.el));

  ticks.forEach((t) => { t.hidden = !ids.has(t.dataset.tick!); });
  brands.forEach((b, slug) => { b.el.hidden = !found.has(slug); });
  const grouped = state.sort === 'name';
  found.forEach((models, slug) => {
    const b = brands.get(slug)!;
    const total = Number(b.el.dataset.total);
    b.count.textContent = models.length === total ? plural(total, 'model') : `${models.length} of ${plural(total, 'model')}`;
    // A search that hits some of a brand's models names them, and the row opens at the first one.
    const partial = state.q.trim() !== '' && models.length < total;
    b.matches.hidden = !partial;
    b.matches.textContent = partial ? models.map((m) => m.model).join(', ') : '';
    b.link.href = `/cars/${slug}/${partial ? `#${models[0].id.split('/')[1]}` : ''}`;
    b.km.textContent = spanText(models.map((m) => m.everyday), 'km');
    b.mi.textContent = spanText(models.map((m) => m.everyday), 'mi');
    (grouped ? b.group : flat).append(b.el);
  });
  groups.forEach((g) => { g.hidden = !grouped || !g.querySelector('[data-brand-row]:not([hidden])'); });
  $('cars-flat-block').hidden = grouped || !found.size;

  const filtered = shown.length !== items.length;
  $('cars-count').textContent = filtered
    ? `${shown.length} of ${plural(items.length, 'model')}, from ${plural(found.size, 'brand')}`
    : `${plural(items.length, 'model')} from ${plural(brands.size, 'brand')}`;
  $('cars-note').textContent = NOTES[state.sort] + (state.sort !== 'name' && state.view === 'brands' ? ' Brands are ordered by their best matching model.' : '');

  root.dataset.empty = String(!shown.length);
  const applied = [
    state.q.trim() && `search "${state.q.trim()}"`,
    state.region && `home region ${state.region}`,
    state.body && `body type ${state.body}`,
  ].filter(Boolean);
  $('cars-empty-text').textContent = shown.length ? '' : `No models match ${applied.join(', ')}.`;

  if (ready) announce(shown.length ? $('cars-count').textContent! : $('cars-empty-text').textContent!);

  const active = activeCount(state);
  $('cars-active').textContent = active ? `, ${active} on` : '';

  const query = toQuery(state);
  history.replaceState(history.state, '', location.pathname + query);
  try { sessionStorage.setItem('cars-query', query); } catch { /* storage blocked: the back link just goes to /cars */ }
}

function set(patch: Partial<State>) {
  Object.assign(state, patch);
  root.dataset.view = state.view;
  render();
}

// Keeps anything typed while the page was still loading.
state.q = q.value || state.q;
q.value = state.q;
body.value = state.body;
sort.value = state.sort;
radios('view').forEach((r) => { r.checked = r.value === state.view; });
radios('region').forEach((r) => { r.checked = r.value === state.region; });

bindSegmented<View>('view', (view) => set({ view }));
bindSegmented('region', (region) => set({ region }));
q.addEventListener('input', () => set({ q: q.value }));
body.addEventListener('change', () => { play('tap'); set({ body: body.value }); });
sort.addEventListener('change', () => { play('tap'); set({ sort: sort.value as Sort }); });

$('cars-clear').addEventListener('click', () => {
  play('off');
  q.value = body.value = '';
  radios('region').forEach((r) => { r.checked = r.value === ''; });
  set({ q: DEFAULTS.q, region: DEFAULTS.region, body: DEFAULTS.body });
  q.focus();
});

// Phones fold the extra filters away; wider screens always show them.
const narrow = matchMedia('(max-width: 47.99rem)');
const fold = () => { more.open = !narrow.matches; };
narrow.addEventListener('change', fold);

ready = true;
delete root.dataset.pending;
