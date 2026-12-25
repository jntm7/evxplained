import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  trailingSlash: 'ignore',
  // Inlining the small per-page CSS removes the only render-blocking request.
  build: { inlineStylesheets: 'always' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  devToolbar: { enabled: false },
  // The default CSS minifier folds animation-timeline into the animation shorthand, which browsers reject.
  vite: { build: { cssMinify: false } },
});
