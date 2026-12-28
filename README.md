# Run the Ball

**Should Seattle have handed the ball to Marshawn Lynch on second down in Super Bowl XLIX?**

[Explore the interactive decision tree on NSL Analytics](https://www.nslanalytics.com/projects/nfl-run-the-ball/)

Seattle trailed New England 28–24 with 26 seconds left, one timeout and one yard to go. Malcolm Butler intercepted Russell Wilson’s pass to Ricardo Lockette. This analysis looks at the choice Seattle faced before the snap. How could the offense give itself the best chance to score over the next three downs?

## Why the order matters

An incomplete pass stops the clock and leaves Seattle a timeout for two runs. A run on second down gives Lynch a chance to score before Wilson risks a turnover. If Seattle runs twice and both plays end short inbounds, the offense may run out of time for fourth down.

The table shows the **probability of scoring a touchdown by the end of fourth down**. Both columns assume Seattle cannot get a fourth-down snap after two inbounds stops.

| Second → third → fourth down | 0% turnover risk per pass | 2% turnover risk per pass |
| --- | ---: | ---: |
| Pass → run → run | **91.4%** | 89.8% |
| Run → pass → run | 90.9% | **90.4%** |
| Run → run → run | 81.9% | 81.9% |

**Passing first leads by just 0.55 percentage points** at the opening settings, using unrounded probabilities. The 2014 regular-season sample contains no turnovers in 106 pass plays from the one. Replace one incompletion with a turnover and the two plans that include a pass tie at a turnover risk of **1 in 106**, or about **0.94%**.

The clock can change the answer again. At 2% turnover risk per pass, the tipping point for three runs is about **96.12%** on the clock slider. Move it from 96% to 97% to see three runs take the lead.

## Read the decision tree

Select a plan to see how much each down contributes to its total. Choose an outcome on the field to follow a single path. Each branch shows the probability of that outcome given that Seattle reached the snap.

For example, the opening path ends with a fourth-down touchdown.

| Down | Outcome | Chance on that snap |
| --- | --- | ---: |
| Second | Incomplete pass | 41 / 106 |
| Third | Run stopped short, possession retained | 86 / 210 |
| Fourth | Rushing touchdown | 122 / 210 |

Multiplying the three probabilities gives `(41 / 106) × (86 / 210) × (122 / 210) ≈ 9.20%`. That path contributes **9.20 percentage points** to the **91.4%** total. **Trace every path** shows how all the ways to score add up.

Adjust either slider to update all three plans. The **Best** label follows the highest unrounded probability while you inspect any plan. **Exact tipping points** shows where each pair of plans ties as one assumption changes and the other stays fixed.

The run and pass illustrations have separate playback controls. The run shows a hypothetical touchdown. The pass shows a defender cutting in front of the receiver for an interception.

## Data and assumptions

The model uses [nflverse play-by-play data](https://github.com/nflverse/nflverse-data/releases/tag/pbp) for the 2014 regular season. It includes all four downs at the opponent’s one-yard line. The playoff cutoff keeps Butler’s interception out of the estimates.

| Play type | Plays | Offensive TD | Turnover | Incomplete | Other |
| --- | ---: | ---: | ---: | ---: | ---: |
| Run | 210 | 122 | 2 | 0 | 86 |
| Pass | 106 | 61 | 0 | 41 | 4 |
| Lynch carries, included in runs | 5 | 1 | 0 | 0 | 4 |

The sample counts sacks as passes and scrambles as runs. The counting script uses the final `td_team` field because two rushing descriptions mention touchdowns that officials overturned.

- **Turnover risk per pass (0–10%)** shifts probability from incompletions to turnovers while keeping the pass touchdown rate fixed. Zero observed turnovers in 106 plays leaves uncertainty about the true risk.
- **Fourth-down snap after two inbounds stops (0–100%)** measures the chance Seattle gets set in time after using its timeout on the first stop. An incompletion stops the clock. The model treats all other plays that end short with Seattle still in possession as inbounds stops.

The model applies league averages on every down, keeps the ball at the one after a loss and omits penalties. It estimates Seattle’s touchdown probability. It cannot account for the specific defensive matchup, evaluate the slant route or estimate win probability after a possible New England response.

## Reproduce the analysis

Run the checks from the repository root with Python 3.9+ and Node.js 20+. The tests use standard libraries and require no data download.

```sh
python3 -m unittest discover -s tests
node --test tests/*.test.mjs
```

The Python tests check sample selection and outcome classification. The JavaScript tests compare the formulas, scoring paths and decision tree across 1,111 slider combinations and three plans. They also verify the rankings and tipping points.

To reproduce the sample counts, download the compressed CSV outside the repository.

```sh
curl -fL https://github.com/nflverse/nflverse-data/releases/download/pbp/play_by_play_2014.csv.gz -o /tmp/rtb2014.csv.gz
shasum -a 256 /tmp/rtb2014.csv.gz
python3 analysis/counts.py /tmp/rtb2014.csv.gz
```

The reference file’s SHA-256 is `f4ffb7614e2106608312a9fed1fde33b8f21af0cf2864c04629c4bc522c6e1f6`. If the checksum differs, compare the output with the table above. The calculator stores the rates directly, so running the counting script leaves the interactive results unchanged.

## Repository guide

| Area | Files |
| --- | --- |
| Data and model | [Play counts](analysis/counts.py) · [Sequence formulas](analysis/sequences.mjs) · [Scoring paths, rankings and tipping points](analysis/paths.mjs) |
| Interactive article | [Article](site/RunTheBall.mdx) · [Field and controls](site/GoalLine.astro) · [Decision tree](site/trees.mjs) · [Browser interactions](site/breakdown.mjs) |
| Illustrations | [PixelFX renderer](animations/render-plays.mjs) · [Replay layout](site/Replay.astro) · [Playback controls](site/replay.js) |
| Verification | [Sample selection](tests/test_counts.py) · [Sequence probabilities](tests/sequences.test.mjs) · [Paths and rankings](tests/paths.test.mjs) · [Tree branches](tests/trees.test.mjs) |

## Game sources

[Seattle’s account of Pete Carroll’s decision](https://www.seahawks.com/news/six-things-we-learned-from-seahawks-head-coach-pete-carroll-on-710-espn-s-116326) explains the intended slant. [Bill Belichick’s explanation](https://www.nfl.com/news/bill-belichick-explains-no-timeout-at-end-of-super-bowl-0ap3000000468110) covers the Patriots’ defense and the running clock.
