import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { brandSchema } from './data/schema';

export const collections = {
  brands: defineCollection({ loader: glob({ pattern: '*.json', base: './src/data/brands' }), schema: brandSchema }),
};
