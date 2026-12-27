import { $, announcer, bindSegmented } from '../../lib/controls';
import { bindDotTip } from '../../lib/dot-tip';
import { prefs } from '../../lib/prefs';
import { play } from '../../lib/sfx';
import { DEFAULTS, SORTS, activeCount, arrange, byBrand, parseState, searchWords, toQuery, type Item, type Sort, type State, type View } from '../../lib/sim/filter';
import { distance } from '../../lib/units';
import { SORT_WORDS, sortText } from './figures';
import { fullName, plural, spanText } from './format';

const root = document.querySelector<HTMLElement>('[data-cars]')!;
const all = <T extends Element = HTMLElement>(selector: string) => [...root.querySelectorAll<T>(selector)];

const items = all('[data-model-row]').map((el) => {
  const d = el.dataset as Record<string, string>;
  return {
    el, id: d.modelRow, brandSlug: d.brandSlug, brand: d.brand, model: d.model, text: d.text, region: d.region, body: d.body,
    everyday: Number(d.everyday), battery: Number(d.battery), charge: Number(d.charge), accel: Number(d.accel), price: Number(d.price),
  } satisfies Item & { el: HTMLElement; id: string };
});
const brands = new Map(all('[data-brand-row]').map((el) => [el.dataset.brandRow!, {
  el,
  link: el.querySelector('a')!,
  matches: el.querySelector<HTMLElement>('[data-matches]')!,
  count: el.querySelector('[data-count]')!,
  km: el.querySelector('[data-span] .u-km')!,
  mi: el.querySelector('[data-span] .u-mi')!,
}]));
const ticks = all('[data-tick]');
const groups = all('[data-group]');
const list = $<HTMLElement>('cars-models');

const q = $<HTMLInputElement>('cars-q');
const body = $<HTMLSelectElement>('cars-body');
const sort = $<HTMLSelectElement>('cars-sort');
const more = $<HTMLButtonElement>('cars-more');
const radios = (name: string) => all<HTMLInputElement>(`input[name="${name}"]`);

const state: State = parseState(location.search, {
  regions: radios('region').map((r) => r.value),
  bodies: [...body.options].map((o) => o.value),
});

const headings = all<HTMLButtonElement>('[data-sort]');
const viewCount = (view: View) => root.querySelector(`input[name="view"][value="${view}"] ~ span [data-count]`)!;

const announce = announcer($('cars-status'));
let ready = false;

function render() {
  const shown = arrange(items, state);
  const ids = new Set(shown.map((i) => i.id));
  const found = byBrand(shown);

  items.forEach((i) => { i.el.hidden = !ids.has(i.id); });
  list.append(...shown.map((i) => i.el));
  shown.forEach((item, n) => {
    const above = shown[n - 1];
    if (!above) delete item.el.dataset.divider;
    else item.el.dataset.divider = state.sort === 'name' && above.brandSlug === item.brandSlug ? 'model' : 'brand';
  });

  ticks.forEach((t) => { t.hidden = !ids.has(t.dataset.tick!); });
  brands.forEach((b, slug) => { b.el.hidden = !found.has(slug); });
  found.forEach((models, slug) => {
    const b = brands.get(slug)!;
    const total = Number(b.el.dataset.total);
    b.count.textContent = models.length === total ? plural(total, 'model') : `${models.length} of ${plural(total, 'model')}`;
    const partial = searchWords(state.q).length > 0 && models.length < total;
    b.matches.hidden = !partial;
    b.matches.textContent = partial ? models.map((m) => m.model).join(', ') : '';
    b.link.href = `/cars/${slug}/${partial ? `#${models[0].id.split('/')[1]}` : ''}`;
    b.km.textContent = spanText(models.map((m) => m.everyday), 'km');
    b.mi.textContent = spanText(models.map((m) => m.everyday), 'mi');
  });
  groups.forEach((g) => {
    const rows = [...g.querySelectorAll<HTMLElement>('[data-brand-row]')];
    const visible = rows.filter((r) => !r.hidden).length;
    g.hidden = !visible;
    g.querySelector('[data-brand-count]')!.textContent = visible === rows.length ? plural(visible, 'brand') : `${visible} of ${plural(rows.length, 'brand')}`;
  });
  viewCount('models').textContent = String(shown.length);
  viewCount('brands').textContent = String(found.size);

  headings.forEach((h) => {
    const key = h.dataset.sort as Sort;
    const { ways, up } = SORT_WORDS[key];
    const on = state.sort === key;
    if (on) h.dataset.way = up !== state.reversed ? 'up' : 'down';
    else delete h.dataset.way;
    h.setAttribute('aria-label', `${h.dataset.label}, ${on ? 'sorted' : 'sort'} ${ways[on && state.reversed ? 1 : 0].replace('→', 'to')}`);
  });
  sort.value = state.sort;
  [...sort.options].forEach((o, i) => { o.text = sortText(SORTS[i]!, o.selected && state.reversed); });

  root.dataset.empty = String(!shown.length);
  const applied = [
    searchWords(state.q).length > 0 && `search "${state.q.trim()}"`,
    state.region && `home region ${state.region}`,
    state.body && `body type ${state.body}`,
  ].filter(Boolean);
  $('cars-empty-text').textContent = shown.length ? '' : `No models match ${applied.join(', ')}.`;

  if (ready) announce(shown.length ? `${plural(shown.length, 'model')} from ${plural(found.size, 'brand')}` : $('cars-empty-text').textContent!);

  const active = activeCount(state);
  $('cars-active').textContent = String(active);
  $('cars-active').hidden = !active;

  const query = toQuery(state);
  history.replaceState(history.state, '', location.pathname + query);
  try { sessionStorage.setItem('cars-query', query); } catch {}
}

function set(patch: Partial<State>) {
  Object.assign(state, patch);
  root.dataset.view = state.view;
  render();
}

state.q = q.value || state.q;
q.value = state.q;
body.value = state.body;
radios('view').forEach((r) => { r.checked = r.value === state.view; });
radios('region').forEach((r) => { r.checked = r.value === state.region; });

bindSegmented<View>('view', (view) => set({ view }));
bindSegmented('region', (region) => set({ region }));
q.addEventListener('input', () => set({ q: q.value }));
const apple = /mac|iphone|ipad/i.test(navigator.platform);
$('cars-key').textContent = apple ? '⌘K' : 'Ctrl K';
q.setAttribute('aria-keyshortcuts', apple ? 'Meta+K' : 'Control+K');
addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() !== 'k' || e.shiftKey || e.altKey || e.metaKey !== apple || e.ctrlKey === apple) return;
  e.preventDefault();
  q.focus();
  q.select();
});
body.addEventListener('change', () => { play('tap'); set({ body: body.value }); });
sort.addEventListener('change', () => { play('tap'); set({ sort: sort.value as Sort, reversed: false }); });
headings.forEach((h) => h.addEventListener('click', () => {
  const key = h.dataset.sort as Sort;
  play('tap');
  set({ sort: key, reversed: state.sort === key && !state.reversed });
}));

$('cars-clear').addEventListener('click', () => {
  play('off');
  q.value = body.value = '';
  radios('region').forEach((r) => { r.checked = r.value === ''; });
  set({ q: DEFAULTS.q, region: DEFAULTS.region, body: DEFAULTS.body });
  q.focus();
});

const byId = new Map(items.map((i) => [i.id, i]));
bindDotTip(root, {
  dotsAt: (target) => [...(target.closest('[data-brand-row]')?.querySelectorAll('[data-tick]:not([hidden])') ?? [])],
  label: (dot) => {
    const car = byId.get((dot as HTMLElement).dataset.tick!)!;
    return { name: fullName(car.brand, car.model), href: `/cars/${car.id.replace('/', '/#')}`, detail: `~${distance(car.everyday, prefs.get().units)}${dot.classList.contains('erev') ? ' on battery (hybrid)' : ''}` };
  },
});

more.addEventListener('click', () => {
  const open = more.getAttribute('aria-expanded') !== 'true';
  more.setAttribute('aria-expanded', String(open));
  play(open ? 'tap' : 'off');
});

ready = true;
delete root.dataset.pending;
