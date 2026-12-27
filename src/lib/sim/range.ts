export const CARS = {
  hatch: { name: 'Small hatchback', batteryKwh: 40, cda: 0.65, massKg: 1500 },
  sedan: { name: 'Sedan', batteryKwh: 75, cda: 0.54, massKg: 1900 },
  suv: { name: 'Large SUV', batteryKwh: 100, cda: 0.87, massKg: 2600 },
} as const;

export type CarKey = keyof typeof CARS;
export type Heater = 'pump' | 'resistive';
export interface Trip { kmh: number; celsius: number; heater: Heater; car: CarKey }

const ROLLING_COEFFICIENT = 0.01;
const DRIVETRAIN_EFFICIENCY = 0.86;
const ELECTRONICS_KW = 0.35;
const COMFORT_C = 21;
const CABIN_KW_PER_DEGREE = 0.13;
const COOLING_PERFORMANCE = 2.5;
const COLD_LOSS_PER_DEGREE = 0.004;
const COLD_BELOW_C = 15;

export const MILD = { kmh: 90, celsius: 20 } as const;

const airDensity = (celsius: number) => 101325 / (287.05 * (celsius + 273.15));

export const heatPumpPerformance = (celsius: number) => Math.min(3, Math.max(1.1, 2 + 0.06 * celsius));

export function climateKw(celsius: number, heater: Heater) {
  const heat = CABIN_KW_PER_DEGREE * (celsius - COMFORT_C);
  if (heat >= 0) return heat / COOLING_PERFORMANCE;
  return -heat / (heater === 'pump' ? heatPumpPerformance(celsius) : 1);
}

export function simulate({ kmh, celsius, heater, car }: Trip) {
  const { batteryKwh, cda, massKg } = CARS[car];
  const ms = kmh / 3.6;
  const air = (0.5 * airDensity(celsius) * cda * ms * ms) / 36;
  const rolling = (ROLLING_COEFFICIENT * massKg * 9.81) / 36;
  const hoursPer100km = 100 / kmh;
  const climate = climateKw(celsius, heater) * hoursPer100km;
  const drivetrain = (air + rolling) * (1 / DRIVETRAIN_EFFICIENCY - 1) + ELECTRONICS_KW * hoursPer100km;
  const total = air + rolling + climate + drivetrain;
  const usableKwh = batteryKwh * (1 - COLD_LOSS_PER_DEGREE * Math.max(0, COLD_BELOW_C - celsius));
  return { parts: { air, rolling, climate, drivetrain }, total, usableKwh, km: (usableKwh / total) * 100 };
}

export type Result = ReturnType<typeof simulate>;

export const mildCase = (trip: Trip) => simulate({ ...trip, ...MILD });

export const RULER_KM = 700;
export const BAR_MAX = 45;

export const PARTS = [
  { key: 'air', label: 'Air resistance' },
  { key: 'rolling', label: 'Rolling resistance' },
  { key: 'climate', label: 'Heating' },
  { key: 'drivetrain', label: 'Drivetrain and electronics' },
] as const;

export function change(km: number, mildKm: number) {
  const pct = Math.round((km / mildKm - 1) * 100);
  if (pct === 0) return 'No change';
  return `${Math.abs(pct)}% ${pct > 0 ? 'further' : 'less'}`;
}

export const temperature = (celsius: number, units: 'km' | 'mi') =>
  units === 'mi' ? `${celsius} °C (${Math.round(celsius * 1.8 + 32)} °F)` : `${celsius} °C`;

export function shareText(part: number, total: number) {
  const pct = Math.round((part / total) * 100);
  return pct === 0 && part > 0 ? 'under 1' : String(pct);
}

export const amountText = (kwh: number) => (kwh > 0 && kwh < 0.05 ? 'under 0.1' : kwh.toFixed(1));
