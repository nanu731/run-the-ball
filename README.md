# run-the-ball

Should Seattle have handed off to Marshawn Lynch on second down in Super Bowl XLIX?

## Replay

Use Python 3 and Node.js, with no packages. The [nflverse play-by-play release](https://github.com/nflverse/nflverse-data/releases/tag/pbp) supplies the input.

```sh
curl -fL https://github.com/nflverse/nflverse-data/releases/download/pbp/play_by_play_2014.csv.gz -o /tmp/rtb2014.csv.gz
shasum -a 256 /tmp/rtb2014.csv.gz
python3 analysis/counts.py /tmp/rtb2014.csv.gz
node --test tests/sequences.test.mjs
```

The compressed input used here had SHA-256 `f4ffb7614e2106608312a9fed1fde33b8f21af0cf2864c04629c4bc522c6e1f6`. Check the counts before reusing the model if the source changes.

| 2014 regular season, opponent's one | Plays | Offensive TD | Turnover | Incomplete | Other |
| --- | ---: | ---: | ---: | ---: | ---: |
| Run | 210 | 122 | 2 | 0 | 86 |
| Pass | 106 | 61 | 0 | 41 | 4 |
| Lynch carries (subset) | 5 | 1 | 0 | 0 | 4 |

Use nflverse play_type on downs 1–4. Sacks count as passes and scrambles as runs. The [Seattle account](https://www.seahawks.com/news/six-things-we-learned-from-seahawks-head-coach-pete-carroll-on-710-espn-s-116326) describes the call. The Super Bowl falls outside the sample.

## Reading the model

Each path starts on second down with one timeout. Scores and turnovers end the path. Treat incompletions as free clock stops and every other nonterminal outcome as an inbounds stop. Two inbounds stops require a hurry-up fourth down. Sweep the chance of making that snap from 0 to 100%. Move 0 to 10 percentage points of pass probability from incompletions to turnovers as a sensitivity check. Neither input estimates the actual matchup.

At zero for both inputs, pass/run/run scores on 91.4% of modeled possessions and run/pass/run on 90.9%. A 2% pass turnover assumption reverses their order. The observed zero in 106 passes leaves room for that risk. The test enumerates paths across all slider settings. The portfolio uses a copy of analysis/sequences.mjs.

This exercise holds field position, play rates and defensive behavior fixed, ignores penalties and excludes any Patriots reply. It estimates touchdown chances under those assumptions. It cannot rank the Lockette slant against another route or establish the best way to win the game.

## PixelFX replays

The five fictional scenes illustrate a successful handoff and an intercepted pass. They use generic players, simplified spacing and invented scenery. They do not reconstruct player tracking or simulate the probability model.

To render the 160-frame sheets, supply the PixelFX 0.3.1 library directory and the portfolio checkout that already includes Sharp. The command writes five WebP files in the portfolio's public directory. The site checks their hashes in its prepared-project manifest. Review new renders before updating those hashes.

```sh
node animations/render-plays.mjs "$PIXELFX_LIBRARY" "$PORTFOLIO"
```

The viewer displays 360 × 200 frames at 20 frames per second. The first four styles switch from run to pass at four seconds. Parallel plays shows both throughout. Playback starts on request.

PixelFX is by Patch and Hugo Duprez (MIT). The renderer uses the installed library without bundling its runtime.
