const GAP = 8;

export function placeBy(button: HTMLElement, panel: HTMLElement) {
  panel.style.cssText = '';
  const b = button.getBoundingClientRect();
  const { offsetWidth: w, offsetHeight: h } = panel;
  const below = b.bottom + GAP;
  const above = b.top - GAP - h;
  const lowest = innerHeight - GAP - h;
  const top = below <= lowest ? below : above >= GAP ? above : Math.max(GAP, lowest);
  const left = Math.max(GAP, Math.min(b.left, document.documentElement.clientWidth - w - GAP));
  panel.style.cssText = `inset: ${top}px auto auto ${left}px; margin: 0`;
}

export function onOpen(panel: HTMLElement, fn: () => void) {
  panel.addEventListener('beforetoggle', (e) => { if ((e as ToggleEvent).newState === 'open') requestAnimationFrame(fn); });
}
