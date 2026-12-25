import { play } from './sfx';

export const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;

/** Paints a Slider.astro track and its text without firing its callback. */
export function paintSlider(input: HTMLInputElement, text: string) {
  const min = Number(input.min);
  input.style.setProperty('--fill', `${((Number(input.value) - min) / (Number(input.max) - min)) * 100}%`);
  input.setAttribute('aria-valuetext', text);
  const out = document.getElementById(`${input.id}-out`);
  if (out) out.textContent = text;
}

/** Wires a Slider.astro by id. onInput receives the number and returns the text to show. */
export function bindSlider(id: string, onInput: (value: number) => string) {
  const input = $<HTMLInputElement>(id);
  const run = () => paintSlider(input, onInput(Number(input.value)));
  input.addEventListener('input', run);
  run();
  return { input, refresh: run };
}

/** Wires a Segmented.astro by name. onChange also runs once with the initial value. */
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

/** A live region that waits for the visitor to pause, so dragging does not flood a screen reader. */
export function announcer(el: HTMLElement, delay = 600) {
  let timer = 0;
  return (text: string) => {
    clearTimeout(timer);
    timer = window.setTimeout(() => { el.textContent = text; }, delay);
  };
}

/** Runs draw(dt in seconds) on every frame, only while el is on screen and the tab is visible. */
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
