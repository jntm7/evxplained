export const EV_KWH_PER_100KM = 18;
export const CHARGING_LOSS = 0.1;
export const PETROL_L_PER_100KM = 7;
export const LITRES_PER_US_GALLON = 3.785411784;
const LITRES_PER_UK_GALLON = 4.54609;
const KM_PER_MILE = 1.609344;

export const mpg = (gallon: 'US' | 'UK') =>
  Math.round((100 / KM_PER_MILE / PETROL_L_PER_100KM) * (gallon === 'US' ? LITRES_PER_US_GALLON : LITRES_PER_UK_GALLON));

export const evCost = (km: number, pricePerKwh: number) => (km / 100) * EV_KWH_PER_100KM * (1 + CHARGING_LOSS) * pricePerKwh;
export const petrolCost = (km: number, pricePerLitre: number) => (km / 100) * PETROL_L_PER_100KM * pricePerLitre;
