import rates from '../data/rates.json';

export const CURRENCIES = ['CAD', 'USD', 'EUR', 'GBP', 'AUD', 'JPY', 'CNY', 'KRW', 'INR'] as const;
export type Currency = (typeof CURRENCIES)[number];

const PER_EURO: Record<string, number> = rates.perEuro;
export const RATES_MONTH = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(rates.date));

export function convert(amount: number, from: string, to: string) {
  const a = PER_EURO[from], b = PER_EURO[to];
  if (!a || !b) throw new Error(`Add ${a ? to : from} to src/data/rates.json`);
  return (amount / a) * b;
}

export const money = (amount: number, currency: string, maximumFractionDigits?: number) =>
  new Intl.NumberFormat('en', { style: 'currency', currency, ...(amount >= 1e6 ? { notation: 'compact', maximumFractionDigits: 2 } : { maximumFractionDigits }) }).format(amount);

export const converted = (amount: number, from: string, to: string) => `~${money(Number(convert(amount, from, to).toPrecision(3)), to, 0)}`;
