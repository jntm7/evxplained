import { getCollection } from 'astro:content';
import type { Brand, Cycle, Model } from '../data/schema';

/**
 * Approximate multipliers from each official test cycle to an EPA-like figure, which sits closest to
 * mixed everyday driving. Only for sorting and the labelled estimate, never shown as an official range.
 * WLTP averages 1.14 x EPA across models rated under both (InsideEVs, 2020). CLTC runs about 1.25 x WLTP
 * (BYD Seal and Zeekr 7X pairs). MIDC ratings sit 20 to 26% above road range (SAE 2026-26-0244).
 * WLTC (Japan) and KR come from this site's own pairs of one model in two markets, per kWh: Japan's figure
 * runs about 1.2 x WLTP, Korea's about 0.86 x WLTP, which puts it level with EPA.
 */
export const EVERYDAY_FACTOR: Record<Cycle, number> = { EPA: 1, WLTP: 0.88, CLTC: 0.7, MIDC: 0.8, WLTC: 0.73, KR: 1 };

/** KR is South Korea's certified figure, which has no short name of its own. */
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

export const price = (p: NonNullable<Model['price']>) =>
  new Intl.NumberFormat('en', { style: 'currency', currency: p.currency, maximumFractionDigits: 0 }).format(p.amount);
