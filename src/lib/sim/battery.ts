export type Chemistry = 'LFP' | 'NMC';

export const CHEMISTRIES: Record<Chemistry, { packWhPerKg: number; cellVolts: number; cellAh: number; cycles: [number, number] }> = {
  LFP: { packWhPerKg: 140, cellVolts: 3.2, cellAh: 150, cycles: [3000, 6000] },
  NMC: { packWhPerKg: 170, cellVolts: 3.7, cellAh: 120, cycles: [1000, 2000] },
};

/** Typical everyday consumption, stated on the page. */
export const KWH_PER_100KM = 18;
export const KWH_PER_MODULE = 5;
export const PACK_KWH = { min: 20, max: 120, step: 5 };

export const cellKwh = (chemistry: Chemistry) =>
  (CHEMISTRIES[chemistry].cellVolts * CHEMISTRIES[chemistry].cellAh) / 1000;

export function packFigures(kwh: number, levelPct: number, chemistry: Chemistry) {
  const c = CHEMISTRIES[chemistry];
  return {
    modules: Math.round(kwh / KWH_PER_MODULE),
    km: (((kwh * levelPct) / 100) / KWH_PER_100KM) * 100,
    kg: Math.round((kwh * 1000) / c.packWhPerKg / 5) * 5,
    cells: Math.round(kwh / cellKwh(chemistry) / 10) * 10,
    cycles: c.cycles,
  };
}
