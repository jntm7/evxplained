# EVxplained

<div align="center">
  <img src="docs/readme-banner-light.png" alt="EVxplained: how electric cars work, from plug to road">
</div>

A static Astro site that explains how electric cars work: a car you take apart by scrolling, six interactive labs, a browser for 183 models from 47 brands, a charging guide and an "Impact" page.

Car specifications were checked in December 2026 and change often. Most have not been re-verified against their sources. The site is not affiliated with any car maker.

| Page | Path |
| --- | --- |
| Home | `/` |
| Learn | `/learn/` |
| Cars | `/cars/` |
| Charging | `/charging/` |
| Impact | `/impact/` |

## Run it

Needs Node 22.18 or newer (the tests and data check run TypeScript directly).

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Builds the site to `dist/`. Any static host can serve it. |
| `npm run preview` | Serves the built site. |
| `npm run check` | Type-checks Astro and TypeScript files. |
| `npm run check:data` | Validates every brand file and flags implausible specs. |
| `npm run rates` | Updates `src/data/rates.json` with the latest European Central Bank exchange rates. |
| `npm test` | Tests the lab calculations and the car filter. |

## Layout

| Path | Contents |
| --- | --- |
| `src/pages` | Landing page, labs, car browser, one page per brand, charging, impact, 404 |
| `src/components/landing` | Parallax hero, the car that comes apart on scroll, model plot |
| `src/components/labs` | One file per lab |
| `src/lib/sim` | Lab and filter calculations, with no DOM access |
| `src/lib/prefs-boot.js` | Settings, inlined in `<head>` so they apply before first paint |
| `src/lib/sfx.ts` | Synthesised sounds; there are no audio files |
| `src/data/brands` | One JSON file per brand, checked against `src/data/schema.ts` |

## Update a car

Edit the brand's JSON file, then run `npm run check:data`. Each model needs a `source` URL and an `asOf` month. Every figure for a model must describe the same trim.

Record the range under the test cycle that the source states. Do not convert between cycles. The site makes its own "everyday" estimate from `EVERYDAY_FACTOR` in `src/lib/cars.ts` and labels it as an estimate.

To rebuild `public/sprite.svg`, install `country-flag-icons world-atlas topojson-client d3-geo lucide-static` in a scratch folder and run `scripts/sprite.mjs <output file>` from there.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which updates the exchange rates, tests, builds and publishes to GitHub Pages. It also runs on the 1st of each month to keep the rates fresh. If the update fails, the build uses the rates in the repository. The site assumes it is served from the root of a domain, so set a custom domain under Settings, Pages.

## Licence

Code is MIT, see [LICENSE](LICENSE). Flags, icons, maps and the font keep their own licences, listed in [public/third-party-licenses.txt](public/third-party-licenses.txt) and [public/fonts/figtree-LICENSE.txt](public/fonts/figtree-LICENSE.txt).
