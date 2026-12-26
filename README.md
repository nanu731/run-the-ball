# Run the Ball

**Should Seattle have handed the ball to Marshawn Lynch on second down in Super Bowl XLIX?**

Seattle trailed 28–24 with 26 seconds left, one timeout and one yard to go. A run could score. A tackle inbounds could cost the last timeout. An incomplete pass would stop the clock, but an interception would end the drive.

The model compares three sequences of calls. **A small change in turnover risk flips the preferred order.** The table holds the clock assumption fixed. After two inbounds stops, Seattle runs out of time for fourth down.

| Second → third → fourth down | No pass turnovers | 2% turnover risk per pass |
| --- | ---: | ---: |
| Pass → run → run | **91.4%** | 89.8% |
| Run → pass → run | 90.9% | **90.4%** |
| Run → run → run | 81.9% | 81.9% |

Each cell is a modeled chance of scoring a touchdown. If Seattle gets a fourth snap after every pair of inbounds stops, three straight runs reach **91.6%**. These scenarios cannot establish whether the slant to Ricardo Lockette was the right route against New England.

## Where to start

| Folder | Contents |
| --- | --- |
| [analysis](analysis/) | [Count eligible plays](analysis/counts.py) and [calculate touchdown probabilities](analysis/sequences.mjs) |
| [tests](tests/) | [Sample selection](tests/test_counts.py) and [independent path enumeration](tests/sequences.test.mjs) |
| [site](site/) | [Article](site/RunTheBall.mdx), [calculator](site/GoalLine.astro), [replay controls](site/Replay.astro) and [browser code](site/replay.js) |
| [animations](animations/) | [PixelFX renderer](animations/render-plays.mjs) for the five illustrated replays |

## Run the checks

From the repository root, use Python 3.9+ and Node.js 20+. The analysis and tests use only the standard libraries. No data download is needed for these tests.

```sh
python3 -m unittest discover -s tests
node --test tests/sequences.test.mjs
```

The Python tests use synthetic rows to check filtering, overturned scores and turnovers. The JavaScript tests walk every branch of all three plans at 101 clock settings and 11 turnover settings. That gives 3,333 comparisons against the formulas, plus checks on the rounded results above.

## Reproduce the data

Download the [2014 nflverse play-by-play file](https://github.com/nflverse/nflverse-data/releases/tag/pbp). Keep the compressed CSV outside the repository.

```sh
curl -fL https://github.com/nflverse/nflverse-data/releases/download/pbp/play_by_play_2014.csv.gz -o /tmp/rtb2014.csv.gz
shasum -a 256 /tmp/rtb2014.csv.gz
python3 analysis/counts.py /tmp/rtb2014.csv.gz
```

The compressed file used here had SHA-256 `f4ffb7614e2106608312a9fed1fde33b8f21af0cf2864c04629c4bc522c6e1f6`. If the file changes, compare the counts below before using the rates in the model.

| 2014 regular season, opponent’s one | Plays | Offensive TD | Turnover | Incomplete | Other |
| --- | ---: | ---: | ---: | ---: | ---: |
| Run | 210 | 122 | 2 | 0 | 86 |
| Pass | 106 | 61 | 0 | 41 | 4 |
| Lynch carries, included in runs | 5 | 1 | 0 | 0 | 4 |

The sample includes downs one through four. The nflverse `play_type` field counts sacks as passes and scrambles as runs. Two rushing descriptions mention touchdowns that officials overturned. The script uses the final `td_team` field. The regular-season cutoff keeps Malcolm Butler’s interception out of the estimates.

## How the decision tree works

The [calculator](site/GoalLine.astro) calls `sequences(clock, risk)`. Both arguments are fractions. The return order matches the table above. The model stores the verified rates directly, so changing the CSV does not change the calculator.

- **Clock** ranges from 0 to 1. It measures the chance of getting a fourth-down snap after two inbounds stops. An incomplete pass stops the clock. The one remaining timeout covers the first inbounds stop.
- **Risk** ranges from 0 to 0.10. It shifts probability from incompletions to pass turnovers while holding the touchdown rate fixed. The sample contained zero pass turnovers in 106 plays. A 2% risk is a sensitivity check.
- **Termination** occurs on a touchdown, a turnover, an expired clock or the end of fourth down.

For example, a run scored on 122 of 210 plays. Two runs lost possession. The other 86 left another chance. With no fourth snap after two stops, the three-run plan scores with probability `122/210 + (86/210 × 122/210) = 81.9%` after rounding.

The model treats all retained failures except incompletions as inbounds stops. It holds field position, defensive behavior and scoring rates fixed across downs. Teams chose when to pass, so the observed rates mix different matchups. The model omits penalties and any Patriots reply. It cannot estimate the chance of winning the game.

## Replays and site integration

[Site setup](site/README.md) explains how to render the sheets and preview the article in the portfolio. Parallel Plays lets readers play the run and the pass independently. The successful run is hypothetical. The players, scenery and routes are illustrations.

## Game sources

[Seattle’s account](https://www.seahawks.com/news/six-things-we-learned-from-seahawks-head-coach-pete-carroll-on-710-espn-s-116326) describes Pete Carroll’s decision and the intended slant. [Bill Belichick’s explanation](https://www.nfl.com/news/bill-belichick-explains-no-timeout-at-end-of-super-bowl-0ap3000000468110) covers the defense and the running clock.
