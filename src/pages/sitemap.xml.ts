import type { APIRoute } from 'astro';
import { getBrands } from '../lib/cars';

const files = Object.keys(import.meta.glob('./**/*.astro')).filter((f) => !f.includes('[') && f !== './404.astro');

export const GET: APIRoute = async ({ site }) => {
  const pages = files.map((f) => f.replace(/^\./, '').replace(/\.astro$/, '/').replace(/index\/$/, ''));
  const brands = (await getBrands()).map((b) => `/cars/${b.slug}/`);
  const urls = [...pages, ...brands].sort().map((path) => `<url><loc>${new URL(path, site)}</loc></url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>\n`);
};
