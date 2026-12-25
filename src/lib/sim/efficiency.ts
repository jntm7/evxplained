/** Published shares per 100 units drawn from the socket or the fuel tank, as [low, high]. */
type Range = readonly [number, number];

export const SOURCES = {
  ev: 'https://web.archive.org/web/20261129013601/https://www.fueleconomy.gov/feg/atv-ev.shtml',
  petrol: 'https://web.archive.org/web/20261202032807/https://www.fueleconomy.gov/feg/atv.shtml',
};

export const CAUSES = {
  wheels: 'Reaches the wheels',
  engine: 'Engine heat and friction',
  charging: 'Lost while charging',
  drive: 'Motor and drivetrain',
  drivetrain: 'Gearbox and drivetrain',
  other: 'Pumps, fans and electronics',
} as const;

export type Cause = keyof typeof CAUSES;
export type Driving = 'combined' | 'city' | 'highway';
type Shares = Partial<Record<Cause, Range>>;

// Listed in the order the units fill the grid. "other" adds the source's accessory or parasitic
// share to its auxiliary electrical share. Petrol idling is already inside engine and other.
const PUBLISHED: Record<Driving, { ev: Shares; petrol: Shares; regen: number; evReach: Range }> = {
  combined: {
    ev: { wheels: [65, 69], charging: [10, 10], drive: [18, 18], other: [3, 7] },
    petrol: { wheels: [16, 25], engine: [68, 72], drivetrain: [3, 5], other: [4, 8] },
    regen: 22,
    evReach: [87, 91],
  },
  city: {
    ev: { wheels: [60, 66], charging: [10, 10], drive: [20, 20], other: [4, 10] },
    petrol: { wheels: [12, 20], engine: [71, 75], drivetrain: [4, 5], other: [5, 7] },
    regen: 34,
    evReach: [94, 100],
  },
  highway: {
    ev: { wheels: [71, 73], charging: [10, 10], drive: [15, 15], other: [2, 4] },
    petrol: { wheels: [20, 30], engine: [64, 69], drivetrain: [3, 5], other: [3, 4] },
    regen: 6,
    evReach: [77, 79],
  },
};

export const published = ([low, high]: Range) => (low === high ? `${low}` : `${low} to ${high}`);

/** Middle of each range, fitted to exactly 100 where rounding leaves the middles a unit out. */
function toUnits(shares: Shares) {
  const rows = (Object.entries(shares) as [Cause, Range][]).map(([cause, range]) => ({ cause, range, mid: (range[0] + range[1]) / 2 }));
  const sum = rows.reduce((total, r) => total + r.mid, 0);
  const exact = rows.map((r) => (r.mid * 100) / sum);
  const count = exact.map(Math.floor);
  const spare = 100 - count.reduce((a, b) => a + b, 0);
  exact
    .map((value, i) => [value - count[i], i] as const)
    .sort((a, b) => b[0] - a[0])
    .slice(0, spare)
    .forEach(([, i]) => count[i]++);
  return rows.map((r, i) => ({ cause: r.cause, label: CAUSES[r.cause], count: count[i], published: published(r.range) }));
}

export function breakdown(driving: Driving) {
  const { ev, petrol, regen, evReach } = PUBLISHED[driving];
  const evUnits = toUnits(ev);
  const petrolUnits = toUnits(petrol);
  return {
    // Braking energy is used a second time, so it adds to the 100 drawn from the socket.
    ev: { units: evUnits, regen, reach: evUnits[0].count + regen, publishedReach: published(evReach) },
    petrol: { units: petrolUnits, regen: 0, reach: petrolUnits[0].count, publishedReach: published(petrol.wheels!) },
  };
}
