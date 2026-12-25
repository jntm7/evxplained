import type { BODIES, REGIONS } from '../data/schema';

const FLAGS: Record<string, string> = {
  China: 'cn', 'Czech Republic': 'cz', France: 'fr', Germany: 'de', India: 'in', Italy: 'it', Japan: 'jp',
  'South Korea': 'kr', Netherlands: 'nl', Thailand: 'th', Spain: 'es', Sweden: 'se', 'United Kingdom': 'gb', 'United States': 'us', Vietnam: 'vn',
};

/** Fails the build when a new country has no flag in public/sprite.svg yet. */
export function flagOf(country: string) {
  const code = FLAGS[country];
  if (!code) throw new Error(`No flag for "${country}". Add it to public/sprite.svg and src/lib/pics.ts.`);
  return `flag-${code}`;
}

/** Regions that are one country show its flag. The others show a map. */
export const REGION_PIC: Record<(typeof REGIONS)[number], string> = {
  China: 'flag-cn', Europe: 'map-europe', 'North America': 'map-north-america', 'South Korea': 'flag-kr',
  Japan: 'flag-jp', India: 'flag-in', 'Southeast Asia': 'map-southeast-asia',
};

const EUROPE = ['Germany', 'United Kingdom', 'France', 'Netherlands', 'Italy', 'Spain', 'Sweden', 'Norway'];

/** The market a version's figures come from: the European map, or that country's flag. */
export function marketOf(v: { price: { market: string } | null; range: { cycle: string } }) {
  const name = v.price?.market ?? ({ WLTP: 'Europe', WLTC: 'Japan', KR: 'South Korea' }[v.range.cycle] ?? null);
  if (!name) return null;
  if (name === 'Europe' || EUROPE.includes(name)) return { pic: 'map-europe', name: 'Europe' };
  return name in FLAGS ? { pic: flagOf(name), name } : null;
}

export const bodyPic = (body: (typeof BODIES)[number]) => `body-${body.toLowerCase().replaceAll(' ', '-')}`;
