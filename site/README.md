# Study source

[RunTheBall.mdx](RunTheBall.mdx) is the editable article for the NSL Analytics portfolio. It composes two Astro components.

- [GoalLine.astro](GoalLine.astro) uses the same [decision tree](../analysis/sequences.mjs) on the server and in the browser. The baseline figures remain readable when JavaScript is disabled.
- [Replay.astro](Replay.astro) provides one canvas and button per play. [replay.js](replay.js) loads only Parallel Plays and tracks each timeline independently. [replay.css](replay.css) uses the portfolio’s fonts and colors.

The article uses the host’s Astro layout, MDX integration and global CSS. The hosting repository manages its homepage, shared navigation and deployment exports separately.

## Generate the replays

Use [PixelFX](https://github.com/patch-gg/pixelfx) 0.3.1 and a portfolio checkout with Sharp available. The checked render used Sharp 0.35.5. The renderer reads the PixelFX library from disk. It resolves Sharp through the portfolio’s existing packages.

From the analysis repository root, set `PIXELFX_LIBRARY` to the directory containing `src/core/index.js` and `PORTFOLIO` to the host project root. **Use a scratch checkout for comparisons.** This command writes or replaces `public/goal-line-1.webp` through `public/goal-line-5.webp` in that checkout.

```sh
node animations/render-plays.mjs "$PIXELFX_LIBRARY" "$PORTFOLIO"
```

Each sheet contains 160 frames in ten columns and sixteen rows. The viewer reads the fifth sheet at 20 frames per second. Each 360 × 200 frame contains the run in rows 0–97 and the pass in rows 102–199. The first four sheets are design studies.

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

Check that both plays start paused. Play and pause each in turn, then start both and replay one. The other should keep its own position. Use the keyboard to change turnover risk to 2%. Run → pass → run should lead at 90.4%. Reset should restore the original 91.4% result for pass → run → run. If the sheet fails to load, either Retry button should restore both fields.

PixelFX credits Patch and Hugo Duprez under the MIT license. This repository contains the custom rendering code. It does not bundle the PixelFX runtime, the generated sheets or the source CSV.

## Compare touchdown calculations

[The scoring paths](../analysis/paths.mjs) enumerate mutually exclusive ways to score. Each letter is a factor in a path. For example, ISR is an incompletion, a stopped run and a scoring run. The clock factor C enters only after two inbounds stops. The sum of all path probabilities is the expected value of the touchdown indicator.

[The breakdown component](breakdown.mjs) adds buttons after the calculator initializes. To preview one design, use exactly one call in GoalLine.astro and rebuild the preview above.

- `attachBreakdown(chart, 'ledger')` shows all scoring paths by down inline.
- `attachBreakdown(chart, 'tree')` groups them by the outcome on second down in a dialog.
- `attachBreakdown(chart, 'field')` shows expected counts per 1,000 drives and expandable equations.

Run `node --test tests/*.test.mjs` to compare the explanations with the calculator and the independent recursive model across the full slider grid.

Three additional dialog variants share the same factors and scoring paths. Pass `'flow'` to trace second-down branches, `'dots'` to highlight scoring downs across 1,000 expected drives, or `'compare'` to compare the selected plan with both alternatives. Selecting a row isolates that group and shows its math. The visual counts use the full underlying probabilities before rounding.
