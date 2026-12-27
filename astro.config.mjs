import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://evxplained.jntam.ca',
  output: 'static',
  redirects: { '/pros-cons': '/impact/', '/how-it-works': '/learn/' },
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'always' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  devToolbar: { enabled: false },
  vite: { build: { cssMinify: false } },
});
