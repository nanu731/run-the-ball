# Study source

[RunTheBall.mdx](RunTheBall.mdx) is the editable article for the NSL Analytics portfolio. It composes two Astro components.

- [GoalLine.astro](GoalLine.astro) uses the same [decision tree](../analysis/sequences.mjs) on the server and in the browser. The baseline figures remain readable when JavaScript is disabled.
- [Replay.astro](Replay.astro) provides the canvas and playback controls. [replay.js](replay.js) loads the selected sheet, seeks by frame and discards late responses after a style change. [replay.css](replay.css) uses the portfolio’s fonts and colors.

The article uses the host’s Astro layout, MDX integration and global CSS. The hosting repository manages its homepage, shared navigation and deployment exports separately.

## Generate the replays

Use [PixelFX](https://github.com/patch-gg/pixelfx) 0.3.1 and a portfolio checkout with Sharp available. The checked render used Sharp 0.35.5. The renderer reads the PixelFX library from disk. It resolves Sharp through the portfolio’s existing packages.

From the analysis repository root, set `PIXELFX_LIBRARY` to the directory containing `src/core/index.js` and `PORTFOLIO` to the host project root. **Use a scratch checkout for comparisons.** This command writes or replaces `public/goal-line-1.webp` through `public/goal-line-5.webp` in that checkout.

```sh
node animations/render-plays.mjs "$PIXELFX_LIBRARY" "$PORTFOLIO"
```

Each sheet contains 160 frames in ten columns and sixteen rows. The viewer draws one 360 × 200 frame at a time at 20 frames per second. The first four styles show a hypothetical scoring run followed by an intercepted pass. **Parallel Plays** opens by default and shows both paths together. A reader starts playback.

The scenes use fictional players and simplified routes. The renderer draws the same outcomes at every slider setting. The calculator alone responds to the probabilities.

## Preview in Astro

In a scratch copy of the portfolio, place `site/` and `analysis/` side by side under `src/run-the-ball/`. Generate the five sheets as above. For a local preview, use the following page at `src/pages/goal-line-preview.astro`.

```astro
---
import Project from '../layouts/Project.astro';
import { frontmatter, Content } from '../run-the-ball/site/RunTheBall.mdx';
---
<Project {...frontmatter}>
  <Content />
</Project>
```

Run `npm run build` in the host checkout. Serve its `dist/` directory over HTTP and visit `/goal-line-preview/`. The preview route is for local verification. The portfolio maintains its public project route separately.

Check that the page opens on Parallel Plays at frame zero. Use the keyboard to change turnover risk to 2%. Run → pass → run should lead at 90.4%. Reset should restore the original 91.4% result for pass → run → run. If a sheet fails to load, the seek control should return to zero and Retry should load the selected style.

PixelFX credits Patch and Hugo Duprez under the MIT license. This repository contains the custom rendering code. It does not bundle the PixelFX runtime, the generated sheets or the source CSV.
