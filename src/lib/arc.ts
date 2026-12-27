export type Point = readonly [number, number];

export function arc(route: readonly Point[], reach: number, step: number, seed = 1): string {
  const out: string[] = [`M${route[0]![0]} ${route[0]![1]}`];
  let n = seed;
  const noise = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  let side = 1;
  for (let i = 1; i < route.length; i++) {
    const [x0, y0] = route[i - 1]!;
    const [x1, y1] = route[i]!;
    const length = Math.hypot(x1 - x0, y1 - y0);
    const teeth = Math.max(1, Math.round(length / step));
    for (let t = 1; t < teeth; t++) {
      const at = (t + (noise() - 0.5) * 0.5) / teeth;
      const off = side * reach * (0.45 + 0.55 * noise());
      side = -side;
      out.push(`L${(x0 + (x1 - x0) * at - ((y1 - y0) / length) * off).toFixed(1)} ${(y0 + (y1 - y0) * at + ((x1 - x0) / length) * off).toFixed(1)}`);
    }
    out.push(`L${x1} ${y1}`);
  }
  return out.join('');
}

export const curve = (a: Point, b: Point, c: Point, d: Point, parts = 6): Point[] =>
  Array.from({ length: parts + 1 }, (_, i) => {
    const t = i / parts;
    const u = 1 - t;
    const at = (k: 0 | 1) => +(u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]).toFixed(1);
    return [at(0), at(1)] as const;
  });
