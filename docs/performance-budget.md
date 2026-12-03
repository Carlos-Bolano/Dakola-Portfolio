# Performance budget

Measured by `e2e/performance.spec.ts` (Playwright project `performance`, run
alone after the main suite) against the production build
(`next build && next start`).

| Metric                         | Budget  |
| ------------------------------ | ------- |
| Largest Contentful Paint (LCP) | < 2.5 s |
| Cumulative Layout Shift (CLS)  | < 0.1   |

Pages: home (`/en`), a collection (`/en/collections/creatures-with-hats`) and
an artwork (`/en/artwork/the-frog-who-dressed-up`).

## Conditions

- Pixel 5 emulation (393x851, touch, mobile user agent).
- CPU throttled 4x, network "slow 4G" (1.6 Mbit/s down, 150 ms latency),
  through the Chrome DevTools Protocol.
- LCP and CLS come from `PerformanceObserver` (`largest-contentful-paint`,
  `layout-shift` without recent input); the page is scrolled to the end and
  back so late shifts are counted.

## Last measurement (local production build, seed content)

| Page       | LCP     | CLS    |
| ---------- | ------- | ------ |
| Home       | 1504 ms | 0.0000 |
| Collection | 1312 ms | 0.0274 |
| Artwork    | 1444 ms | 0.0003 |

The seed artworks have no image derivatives, so the LCP element is the
placeholder or heading text. With real pictures the LCP element is the main
image, which is why the rules below exist.

## Rules that keep the budget

- The LCP image of a page (home hero plate, collection featured plate, first
  collections-index cover, artwork hero) is the only one with `priority`
  (`loading="eager"`, `fetchpriority="high"`). Everything else is lazy.
- `ArtworkImage` always renders `width`/`height` and an `aspect-ratio` box, so
  an image never shifts the page when it loads, and a `sizes` that describes
  the rendered width, over the `srcset` of pre-generated derivatives.
- Fonts come from `next/font` (self-hosted, `display: swap`, size-adjusted
  fallback), so text does not jump on swap.
- Scroll reveals and the custom cursor add no layout and no content gating:
  nothing is hidden in the server HTML.
- Public pages are static or cached; there is no third-party script.

## Running it

```
pnpm test:e2e --project=performance
```

(or the whole suite). The numbers are printed as `[perf] <page>: LCP ... ms`.
