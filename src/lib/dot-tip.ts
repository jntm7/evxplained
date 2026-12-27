interface DotLabel { name: string; detail: string; href: string }

const SAME_SPOT_PX = 2;
const REACH_PX = { mouse: 12, touch: 24 };
const GAP_PX = 14;

let tip: HTMLElement | undefined;
let marked: Element[] = [];
let href = '';

function hide() {
  marked.forEach((el) => el.classList.remove('on'));
  marked = [];
  document.documentElement.classList.remove('on-dot');
  if (tip) tip.hidden = true;
}

function show(dots: Element[], at: { x: number; y: number }, label: (dot: Element) => DotLabel) {
  if (dots.length === marked.length && dots.every((d, i) => d === marked[i])) return;
  hide();
  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'dot-tip';
    tip.setAttribute('aria-hidden', 'true');
    document.body.append(tip);
  }
  tip.replaceChildren(...dots.map((dot) => {
    const { name, detail } = label(dot);
    const row = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = name;
    row.append(strong, ` ${detail}`);
    return row;
  }));
  marked = dots;
  href = label(dots[0]!).href;
  document.documentElement.classList.add('on-dot');
  marked.forEach((el) => el.classList.add('on'));
  tip.hidden = false;
  const { offsetWidth: w, offsetHeight: h } = tip;
  const bar = document.querySelector('.bar')?.getBoundingClientRect().bottom ?? 0;
  const above = at.y - GAP_PX - h;
  tip.style.left = `${Math.max(8, Math.min(at.x - w / 2, document.documentElement.clientWidth - w - 8))}px`;
  tip.style.top = `${above > bar ? above : at.y + GAP_PX}px`;
}

export function bindDotTip(area: HTMLElement, { dotsAt, label }: {
  dotsAt: (target: Element) => Element[]; label: (dot: Element) => DotLabel;
}) {
  let firstTap = false;
  const track = (e: PointerEvent) => {
    const finger = e.pointerType === 'touch';
    const near = dotsAt(e.target as Element).map((el) => {
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      return { el, x, y, away: Math.hypot(e.clientX - x, e.clientY - y) };
    }).sort((a, b) => a.away - b.away);
    const best = near[0];
    if (!best || best.away > (finger ? REACH_PX.touch : REACH_PX.mouse)) return hide();
    show(near.filter((d) => Math.hypot(d.x - best.x, d.y - best.y) < SAME_SPOT_PX).map((d) => d.el), best, label);
  };
  area.addEventListener('pointermove', track);
  area.addEventListener('pointerdown', (e) => {
    const before = marked[0];
    track(e);
    firstTap = e.pointerType === 'touch' && marked[0] !== before;
  });
  area.addEventListener('click', (e) => {
    if (!marked.length || e.detail === 0) return;
    e.preventDefault();
    if (firstTap) return;
    if (e.metaKey || e.ctrlKey) window.open(href, '_blank', 'noopener');
    else location.assign(href);
  });
  area.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(); });
  document.addEventListener('pointerdown', (e) => { if (!area.contains(e.target as Node)) hide(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  addEventListener('scroll', hide, { passive: true });
  addEventListener('pagehide', hide);
}
