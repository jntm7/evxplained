import { getCollection } from 'astro:content';
import type { Brand, Cycle, Model } from '../data/schema';
import { convert, money } from './currency';

export const EVERYDAY_FACTOR: Record<Cycle, number> = { EPA: 1, WLTP: 0.88, CLTC: 0.7, MIDC: 0.8, WLTC: 0.73, KR: 1 };

export const CYCLE_NAME: Record<Cycle, string> = { EPA: 'EPA', WLTP: 'WLTP', CLTC: 'CLTC', MIDC: 'MIDC', WLTC: 'Japan WLTC', KR: 'Korean' };

export const everydayKm = (range: Model['range']) => Math.round((range.km * EVERYDAY_FACTOR[range.cycle]) / 5) * 5;

export interface BrandEntry extends Brand { slug: string }
export interface Car extends Model { brand: string; brandSlug: string; region: Brand['region']; everyday: number }

export async function getBrands(): Promise<BrandEntry[]> {
  const entries = await getCollection('brands');
  return entries.map((e) => ({ slug: e.id, ...e.data })).sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

export const carsOf = (brands: BrandEntry[]): Car[] =>
  brands.flatMap((b) => b.models.map((m) => ({ ...m, brand: b.name, brandSlug: b.slug, region: b.region, everyday: everydayKm(m.range) })));

export const price = (p: NonNullable<Model['price']>) => money(p.amount, p.currency, 0);

export const euros = (p: Model['price']) => (p ? Math.round(convert(p.amount, p.currency, 'EUR')) : 0);
