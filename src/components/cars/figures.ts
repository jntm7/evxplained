import { RATES_MONTH } from '../../lib/currency';
import type { Sort } from '../../lib/sim/filter';

export const FIGURES = {
  range: { label: 'Range', text: 'Official tests differ by market, so we estimate everyday range. Hybrids show battery range only.' },
  battery: { label: 'Battery', text: 'The energy it holds, in kilowatt-hours (kWh).' },
  charging: { label: 'Charging', text: 'Top fast-charging power, in kilowatts (kW).' },
  accel: { label: 'Acceleration', text: '0 to 100 km/h, or 0 to 60 mph for some cars.' },
  price: { label: 'Price', text: 'For one version, in its own market. May vary by trim.' },
} as const;

export const PRICE_ORDER = `Converted and sorted at ${RATES_MONTH} exchange rates.`;

export type Figure = keyof typeof FIGURES;

export const SORT_WORDS: Record<Sort, { label: string; ways: [string, string]; up: boolean }> = {
  name: { label: 'Brand', ways: ['A → Z', 'Z → A'], up: true },
  range: { label: 'Range', ways: ['high → low', 'low → high'], up: false },
  battery: { label: 'Battery', ways: ['large → small', 'small → large'], up: false },
  charge: { label: 'Charging', ways: ['fast → slow', 'slow → fast'], up: false },
  accel: { label: 'Acceleration', ways: ['quick → slow', 'slow → quick'], up: true },
  price: { label: 'Price', ways: ['low → high', 'high → low'], up: true },
};

export const sortText = (sort: Sort, reversed = false) => `${SORT_WORDS[sort].label} (${SORT_WORDS[sort].ways[reversed ? 1 : 0]})`;
