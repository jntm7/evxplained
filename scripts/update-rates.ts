import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../src/data/rates.json', import.meta.url);
const { perEuro } = JSON.parse(readFileSync(file, 'utf8')) as { perEuro: Record<string, number> };
const res = await fetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml', { signal: AbortSignal.timeout(15000) });
if (!res.ok) throw new Error(`ECB rates: HTTP ${res.status}`);
const xml = await res.text();
const find = (pattern: string) => xml.match(new RegExp(pattern))?.[1] ?? '';

const date = find(`time=['"]([\\d-]+)['"]`);
if (!date) throw new Error('ECB rates: no date found');
for (const code of Object.keys(perEuro)) {
  if (code === 'EUR') continue;
  const rate = Number(find(`currency=['"]${code}['"] rate=['"]([\\d.]+)['"]`));
  if (!(rate > 0)) throw new Error(`ECB rates: no rate for ${code}`);
  perEuro[code] = rate;
}
writeFileSync(file, `${JSON.stringify({ date, perEuro }, null, 2)}\n`);
console.log(`Exchange rates from ${date}`);
