import { readdirSync, readFileSync } from 'node:fs';
import { brandSchema } from '../src/data/schema.ts';

const dir = new URL('../src/data/brands/', import.meta.url).pathname.replaceAll('%20', ' ');
const files = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => dir + f);
const HOMES = [{ market: 'Japan', currency: 'JPY', cycle: 'WLTC' }, { market: 'South Korea', currency: 'KRW', cycle: 'KR' }];
let bad = 0;
let models = 0;
const report = (file: string, message: string) => {
  bad++;
  console.error(`${file.split('/').pop()}: ${message}`);
};

for (const file of files) {
  const parsed = brandSchema.safeParse(JSON.parse(readFileSync(file, 'utf8')));
  if (!parsed.success) {
    for (const i of parsed.error.issues) report(file, `${i.path.join('.')}: ${i.message}`);
    continue;
  }
  for (const m of parsed.data.models) {
    models++;
    for (const v of [m, m.home]) {
      if (!v) continue;
      const per100 = (v.battery.kwh / v.range.km) * 100;
      if (per100 < 8.5 || per100 > 36) report(file, `${m.name}: ${per100.toFixed(1)} kWh/100 km is implausible, recheck trim, battery and range`);
    }
    if (m.dcTime && m.dcTime.to <= m.dcTime.from) report(file, `${m.name}: dcTime.to must exceed dcTime.from`);
    for (const v of [m, m.home]) {
      if (!v) continue;
      for (const h of HOMES) {
        const hits = [v.range.cycle === h.cycle, v.price?.currency === h.currency, v.price?.market === h.market];
        if (v.price ? hits.some(Boolean) && !hits.every(Boolean) : false) report(file, `${m.name}: ${h.market} figures need ${h.cycle}, ${h.currency} and market "${h.market}"`);
      }
    }
    if (m.home && !HOMES.some((h) => h.cycle === m.home!.range.cycle)) report(file, `${m.name}: home must use a home-market cycle`);
  }
}
console.log(`${files.length} brand files, ${models} models, ${bad} problems`);
process.exit(bad ? 1 : 0);
