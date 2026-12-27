import { prefs } from './prefs';
import { play } from './sfx';
import { toKm, toUnit, type Units } from './units';

export const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;

export function paintSlider(input: HTMLInputElement, text: string) {
  const min = Number(input.min);
  input.style.setProperty('--fill', `${((Number(input.value) - min) / (Number(input.max) - min)) * 100}%`);
  input.setAttribute('aria-valuetext', text);
  const out = document.getElementById(`${input.id}-out`);
  if (out) out.textContent = text;
}

export function bindSlider(id: string, onInput: (value: number) => string) {
  const input = $<HTMLInputElement>(id);
  const run = () => paintSlider(input, onInput(Number(input.value)));
  input.addEventListener('input', run);
  run();
  return { input, refresh: run };
}

interface Scale { min: number; max: number; step: number }

export function rescale(input: HTMLInputElement, { min, max, step }: Scale, value: number) {
  Object.assign(input, { min, max, step });
  input.value = String(value);
}

export function bindDistance(id: string, miles: Scale, onInput: (km: number) => void) {
  const input = $<HTMLInputElement>(id);
  const scales = { km: { min: Number(input.min), max: Number(input.max), step: Number(input.step) }, mi: miles };
  let units: Units = 'km';
  const slider = bindSlider(id, (v) => { onInput(toKm(v, units)); return `${v.toLocaleString('en')} ${units}`; });
  prefs.watch((p) => {
    if (p.units === units) return;
    const km = toKm(Number(input.value), units);
    units = p.units;
    rescale(input, scales[units], toUnit(km, units));
    slider.refresh();
  });
}

export function bindSegmented<T extends string>(name: string, onChange: (value: T) => void) {
  const inputs = document.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`);
  inputs.forEach((i) => {
    i.addEventListener('change', () => {
      play('tap');
      onChange(i.value as T);
    });
    if (i.checked) onChange(i.value as T);
  });
}

export function announcer(el: HTMLElement, delay = 600) {
  let timer = 0;
  return (text: string) => {
    clearTimeout(timer);
    timer = window.setTimeout(() => { el.textContent = text; }, delay);
  };
}

export function loopWhileVisible(el: Element, draw: (dt: number) => void) {
  let frame = 0;
  let last = 0;
  let seen = false;
  const tick = (now: number) => {
    draw(Math.min((now - last) / 1000, 0.05));
    last = now;
    frame = requestAnimationFrame(tick);
  };
  const update = () => {
    const run = seen && !document.hidden;
    if (run && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; update(); }).observe(el);
  document.addEventListener('visibilitychange', update);
}
