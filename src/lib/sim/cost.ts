/** Yearly energy cost for typical mid-size cars. Prices are in the visitor's own currency. */
export const EV_KWH_PER_100KM = 18;
export const CHARGING_LOSS = 0.1;
export const PETROL_L_PER_100KM = 7;

export const evCost = (km: number, pricePerKwh: number) => (km / 100) * EV_KWH_PER_100KM * (1 + CHARGING_LOSS) * pricePerKwh;
export const petrolCost = (km: number, pricePerLitre: number) => (km / 100) * PETROL_L_PER_100KM * pricePerLitre;
