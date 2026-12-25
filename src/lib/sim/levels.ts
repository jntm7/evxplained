/** Charging levels, with the average power a typical car takes over a session. */
export const LEVELS = [
  { id: 'socket', name: 'Household socket', short: 'Socket', kw: 2.3, label: '2.3 kW' },
  { id: 'wallbox', name: 'Home wallbox', short: 'Wallbox', kw: 7.4, label: '7.4 kW' },
  { id: 'three', name: 'Three-phase wallbox', short: '3-phase', kw: 11, label: '11 kW' },
  { id: 'fast', name: 'Fast public charger', short: 'Fast DC', kw: 45, label: '50 kW' },
  { id: 'ultra', name: 'Ultra-fast charger', short: 'Ultra', kw: 120, label: '150 kW or more' },
] as const;
export type LevelId = (typeof LEVELS)[number]['id'];

/** A mid-size car, in kWh per km. Charging losses are left out. */
export const KWH_PER_KM = 0.18;

export const energyFor = (km: number) => km * KWH_PER_KM;
export const minutesFor = (km: number, level: LevelId) => (energyFor(km) / LEVELS.find((l) => l.id === level)!.kw) * 60;

export function timeText(minutes: number) {
  const m = Math.max(1, Math.round(minutes));
  if (m < 60) return `${m} min`;
  return m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`;
}
