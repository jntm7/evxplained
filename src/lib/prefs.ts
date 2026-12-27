export interface Prefs {
  theme: 'system' | 'light' | 'dark';
  motion: 'system' | 'full' | 'reduce';
  contrast: 'system' | 'normal' | 'more';
  text: '100' | '115' | '130' | '150';
  spacing: 'normal' | 'relaxed';
  units: 'km' | 'mi';
  sound: 'on' | 'off';
}

declare global {
  interface Window {
    __prefs: { country: 'US' | 'UK' | ''; get(): Prefs; set(patch: Partial<Prefs>): void; reset(): void };
  }
}

export const prefs = {
  country: () => window.__prefs.country,
  get: () => window.__prefs.get(),
  set: (patch: Partial<Prefs>) => window.__prefs.set(patch),
  reset: () => window.__prefs.reset(),
  watch(fn: (p: Prefs) => void) {
    fn(window.__prefs.get());
    document.addEventListener('prefs', (e) => fn((e as CustomEvent<Prefs>).detail));
  },
  motionOk: () => document.documentElement.dataset.motion === 'full',
};
