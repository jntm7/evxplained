const RIM = 18;
const PULL = 46;

function rimMap(w: number, h: number, radius: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(w, h);
  const r = Math.min(radius, w / 2, h / 2);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2;
      const py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - r);
      const qy = Math.abs(py) - (h / 2 - r);
      const corner = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const depth = r - corner - Math.min(Math.max(qx, qy), 0);
      const bend = Math.max(0, 1 - Math.max(0, depth) / RIM) ** 2;
      const nx = corner > 0 ? Math.max(qx, 0) / corner : qx > qy ? 1 : 0;
      const ny = corner > 0 ? Math.max(qy, 0) / corner : qx > qy ? 0 : 1;
      const i = (y * w + x) * 4;
      image.data[i] = 128 - Math.sign(px) * nx * bend * 127;
      image.data[i + 1] = 128 - Math.sign(py) * ny * bend * 127;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

export function bendGlass(): void {
  const { userAgentData } = navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } };
  if (!userAgentData?.brands.some((b) => b.brand === 'Chromium')) return;
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  defs.setAttribute('aria-hidden', 'true');
  defs.style.cssText = 'position:absolute;width:0;height:0';
  document.body.append(defs);
  const sizes = new WeakMap<Element, string>();
  let count = 0;
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const el = target as HTMLElement;
      const style = getComputedStyle(el);
      const [w, h] = [el.offsetWidth, el.offsetHeight];
      if (!w || !h || style.backdropFilter === 'none' || sizes.get(el) === `${w} ${h}`) continue;
      sizes.set(el, `${w} ${h}`);
      const id = (el.dataset.lens ||= `glass-${++count}`);
      document.getElementById(id)?.remove();
      defs.insertAdjacentHTML('beforeend', `<filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="7" edgeMode="duplicate" result="frost"/><feImage href="${rimMap(w, h, parseFloat(style.borderTopLeftRadius))}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="rim"/><feDisplacementMap in="frost" in2="rim" scale="${PULL}" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix type="saturate" values="1.6"/></filter>`);
      el.style.setProperty('--lens', `url(#${id})`);
    }
  });
  document.querySelectorAll('[data-glass]').forEach((el) => observer.observe(el));
}
