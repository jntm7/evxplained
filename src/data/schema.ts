import { z } from 'astro/zod';

export const CYCLES = ['EPA', 'WLTP', 'CLTC', 'MIDC', 'WLTC', 'KR'] as const;
export const REGIONS = ['China', 'Europe', 'United States', 'South Korea', 'Japan', 'India', 'Vietnam'] as const;
export const BODIES = ['City car', 'Hatchback', 'Sedan', 'SUV', 'Wagon', 'MPV', 'Pickup', 'Sports car'] as const;

const versionFields = {
  trim: z.string().min(1),
  range: z.object({ km: z.number().int().min(80).max(1100), cycle: z.enum(CYCLES) }),
  battery: z.object({
    kwh: z.number().min(10).max(250),
    basis: z.enum(['usable', 'gross', 'unstated']),
    chemistry: z.enum(['LFP', 'NMC', 'NCA', 'Sodium-ion']).nullable(),
  }),
  dcPeakKw: z.number().int().min(20).max(1600).nullable(),
  dcTime: z
    .object({ from: z.number().min(0).max(50), to: z.number().min(50).max(100), minutes: z.number().min(3).max(120) })
    .nullable(),
  accel: z.object({ seconds: z.number().min(1.5).max(20), to: z.enum(['100 km/h', '60 mph']) }).nullable(),
  powerKw: z.number().int().min(20).max(1500).nullable(),
  drive: z.enum(['FWD', 'RWD', 'AWD']),
  seats: z.number().int().min(2).max(9),
  price: z.object({ amount: z.number().int().positive(), currency: z.string().length(3), market: z.string().min(2) }).nullable(),
  source: z.url({ protocol: /^https$/ }),
  asOf: z.string().regex(/^20\d\d-(0[1-9]|1[0-2])$/),
  note: z.string().max(160).optional(),
};

export const homeSchema = z
  .object({
    name: z.string().min(1).optional(),
    ...versionFields,
  })
  .strict();

export const modelSchema = z
  .object({
    name: z.string().min(1),
    body: z.enum(BODIES),
    powertrain: z.enum(['bev', 'erev']),
    ...versionFields,
    home: homeSchema.optional(),
  })
  .strict();

export const brandSchema = z
  .object({
    name: z.string().min(1),
    region: z.enum(REGIONS),
    country: z.string().min(2),
    founded: z.number().int().min(1800).max(2026),
    parent: z.string().nullable(),
    soldIn: z.array(z.enum(['China', 'Europe', 'UK', 'North America', 'Asia-Pacific', 'India', 'Middle East', 'Latin America', 'Africa'])).min(1),
    summary: z.string().min(40).max(220),
    site: z.url({ protocol: /^https$/ }),
    models: z.array(modelSchema).min(1).max(6),
  })
  .strict();

export type Model = z.infer<typeof modelSchema>;
export type Brand = z.infer<typeof brandSchema>;
export type HomeVersion = z.infer<typeof homeSchema>;
export type Cycle = (typeof CYCLES)[number];
