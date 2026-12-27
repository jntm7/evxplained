const MILES_PER_KM = 0.621371;
export type Units = 'km' | 'mi';

export const toUnit = (km: number, units: Units) => (units === 'mi' ? km * MILES_PER_KM : km);
export const toKm = (value: number, units: Units) => (units === 'mi' ? value / MILES_PER_KM : value);
export const distance = (km: number, units: Units) => `${Math.round(toUnit(km, units)).toLocaleString('en')} ${units}`;
export const speed = (kmh: number, units: Units) => `${Math.round(toUnit(kmh, units))} ${units === 'mi' ? 'mph' : 'km/h'}`;
export const consumption = (kwhPer100km: number, units: Units) =>
  units === 'mi' ? `${((100 * MILES_PER_KM) / kwhPer100km).toFixed(1)} mi/kWh` : `${kwhPer100km.toFixed(1)} kWh/100 km`;
