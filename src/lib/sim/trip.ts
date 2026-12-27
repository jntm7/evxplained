export const FREEZING_SHARE = 0.8;

export const reach = (everydayKm: number, freezing: boolean) => everydayKm * (freezing ? FREEZING_SHARE : 1);

export const makesTrip = (everydayKm: number, tripKm: number, freezing: boolean) => reach(everydayKm, freezing) >= tripKm;

export function stack(sortedKm: readonly number[], gapKm: number): number[] {
  const lastAt: number[] = [];
  return sortedKm.map((km) => {
    const free = lastAt.findIndex((last) => km - last >= gapKm);
    const level = free === -1 ? lastAt.length : free;
    lastAt[level] = km;
    return level;
  });
}
