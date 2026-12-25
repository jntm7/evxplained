// Inlined in <head> so saved settings apply before first paint. Typed access: lib/prefs.ts.
(() => {
  const KEY = 'prefs';
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const sharp = matchMedia('(prefers-contrast: more)');
  const defaults = {
    theme: 'system', motion: 'system', contrast: 'system', text: '100', spacing: 'normal', sound: 'off',
    units: /^en-(US|GB)$/i.test(navigator.language) ? 'mi' : 'km',
  };
  const read = () => {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...defaults }; }
  };
  let state = read();
  const apply = () => {
    const d = root.dataset;
    if (state.theme === 'system') delete d.theme; else d.theme = state.theme;
    d.motion = state.motion === 'reduce' || (state.motion === 'system' && calm.matches) ? 'reduce' : 'full';
    d.contrast = state.contrast === 'more' || (state.contrast === 'system' && sharp.matches) ? 'more' : 'normal';
    d.text = state.text; d.spacing = state.spacing; d.units = state.units; d.sound = state.sound;
    document.dispatchEvent(new CustomEvent('prefs', { detail: state }));
  };
  window.__prefs = {
    get: () => state,
    set(patch) {
      state = { ...state, ...patch };
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: settings last for this page */ }
      apply();
    },
    reset() {
      state = { ...defaults };
      try { localStorage.removeItem(KEY); } catch { /* as above */ }
      apply();
    },
  };
  const sync = () => { state = read(); apply(); };
  calm.addEventListener('change', apply);
  sharp.addEventListener('change', apply);
  addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) sync(); });
  addEventListener('pageshow', (e) => { if (e.persisted) sync(); });
  // Set before first paint: otherwise scroll animations play on a clock until components/landing/Story.astro takes over.
  if (!CSS.supports('animation-timeline: view()')) root.classList.add('scroll-shim');
  if (!('PageRevealEvent' in window)) root.classList.add('no-vt');
  apply();
})();
