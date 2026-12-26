"""Small synthetic rows exercise the sample rules without a network request."""

import csv
import io
import unittest

from analysis.counts import count_plays


class SampleTests(unittest.TestCase):
    def test_sample_filters_and_final_rulings(self):
        play = dict(
            season="2014", season_type="REG", yardline_100="1", down="2",
            play_type="run", posteam="SEA", td_team="", interception="0",
            fumble_lost="0", incomplete_pass="0", rusher_player_name="M.Lynch",
            desc="",
        )
        source = io.StringIO()
        writer = csv.DictWriter(source, fieldnames=play)
        writer.writeheader()
        for changes in (
            {"season": "2015"}, {"season_type": "POST"}, {"yardline_100": "2"},
            {"down": ""}, {"play_type": "no_play"},
            {"desc": "TOUCHDOWN. REVERSED."}, {"td_team": "SEA"},
            {"posteam": "DEN", "fumble_lost": "1"},
            {"play_type": "pass", "incomplete_pass": "1"},
            {"play_type": "pass", "interception": "1", "td_team": "NE"},
        ):
            writer.writerow({**play, **changes})
        source.seek(0)
        self.assertEqual(count_plays(source), {
            "run": {"score": 1, "other": 1, "turnover": 1},
            "pass": {"incomplete": 1, "turnover": 1},
            "Lynch": {"score": 1, "other": 1},
        })

    def test_incompatible_csv(self):
        with self.assertRaisesRegex(ValueError, "Missing columns"):
            count_plays(io.StringIO("season,down\n"))
