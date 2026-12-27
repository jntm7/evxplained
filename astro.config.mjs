import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://evxplained.jntam.ca',
  output: 'static',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'always' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  devToolbar: { enabled: false },
  vite: { build: { cssMinify: false } },
});
