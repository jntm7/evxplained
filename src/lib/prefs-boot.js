(() => {
  const KEY = 'prefs';
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const sharp = matchMedia('(prefers-contrast: more)');
  let zone = '';
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
  const country = /^(US\/|Pacific\/Honolulu$|America\/(New_York|Detroit|Chicago|Menominee|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Louisville|Indianapolis|(Indiana|Kentucky|North_Dakota)\/.+)$)/.test(zone) ? 'US'
    : /^(Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)|GB)$/.test(zone) ? 'UK' : '';
  const defaults = {
    theme: 'system', motion: 'system', contrast: 'system', text: '100', spacing: 'normal', sound: 'off', units: country ? 'mi' : 'km',
  };
  let saved = {};
  const read = () => {
    try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { saved = {}; }
    if (saved.v !== 2) delete saved.units;
    return { ...defaults, ...saved };
  };
  let state = read();
  const bars = document.querySelectorAll('meta[name="theme-color"]');
  const apply = () => {
    const d = root.dataset;
    if (state.theme === 'system') delete d.theme; else d.theme = state.theme;
    d.motion = state.motion === 'reduce' || (state.motion === 'system' && calm.matches) ? 'reduce' : 'full';
    d.contrast = state.contrast === 'more' || (state.contrast === 'system' && sharp.matches) ? 'more' : 'normal';
    d.text = state.text; d.spacing = state.spacing; d.units = state.units; d.sound = state.sound;
    bars.forEach((bar, i) => {
      const dark = state.theme === 'system' ? i === 1 : state.theme === 'dark';
      bar.content = d.contrast === 'more' ? (dark ? '#000000' : '#ffffff') : dark ? '#191b1a' : '#eef7f1';
    });
    document.dispatchEvent(new CustomEvent('prefs', { detail: state }));
  };
  window.__prefs = {
    country,
    get: () => state,
    set(patch) {
      saved = { ...saved, ...patch, v: 2 };
      state = { ...defaults, ...saved };
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {}
      apply();
    },
    reset() {
      saved = {};
      state = { ...defaults };
      try { localStorage.removeItem(KEY); } catch {}
      apply();
    },
  };
  const sync = () => { state = read(); apply(); };
  calm.addEventListener('change', apply);
  sharp.addEventListener('change', apply);
  addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) sync(); });
  addEventListener('pageshow', (e) => { if (e.persisted) sync(); });
  if (!CSS.supports('animation-timeline: view()')) root.classList.add('scroll-shim');
  if (!('PageRevealEvent' in window)) root.classList.add('no-vt');
  const turn = (e) => {
    if (!e.viewTransition) return;
    const scene = document.querySelector('.scene-head');
    root.dataset.turning = scene && scene.getBoundingClientRect().bottom > 0 ? 'scene' : 'page';
    e.viewTransition.finished.finally(() => { delete root.dataset.turning; });
  };
  addEventListener('pageswap', turn);
  addEventListener('pagereveal', turn);
  apply();
})();
