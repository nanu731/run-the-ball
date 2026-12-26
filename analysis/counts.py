"""Count plays at the opponent's one in the 2014 nflverse regular season."""

import argparse
import csv
import gzip
from collections import Counter


def count_plays(source):
    rows = csv.reader(source)
    header = next(rows, [])
    required = (
        "season", "season_type", "yardline_100", "down", "play_type",
        "posteam", "td_team", "interception", "fumble_lost",
        "incomplete_pass", "rusher_player_name",
    )
    missing = set(required).difference(header)
    if missing:
        raise ValueError(f"Missing columns: {', '.join(sorted(missing))}")

    # Reject most rows before building a dictionary for the wide play-by-play file.
    yard = header.index("yardline_100")
    counts = {kind: Counter() for kind in ("run", "pass", "Lynch")}
    for row in rows:
        if not row:
            continue
        if len(row) != len(header):
            raise ValueError(f"Unexpected column count on line {rows.line_num}")
        if row[yard] != "1":
            continue
        play = dict(zip(header, row))
        if play["season"] != "2014" or play["season_type"] != "REG":
            continue
        kind = play["play_type"]
        if play["down"] not in ("1", "2", "3", "4") or kind not in ("run", "pass"):
            continue

        # The description may still mention a touchdown overturned on review.
        if play["td_team"] and play["td_team"] == play["posteam"]:
            outcome = "score"
        elif "1" in (play["interception"], play["fumble_lost"]):
            outcome = "turnover"
        elif play["incomplete_pass"] == "1":
            outcome = "incomplete"
        else:
            outcome = "other"
        counts[kind][outcome] += 1
        if kind == "run" and play["posteam"] == "SEA" and play["rusher_player_name"] == "M.Lynch":
            counts["Lynch"][outcome] += 1
    return counts


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", help="Path to play_by_play_2014.csv.gz")
    args = parser.parse_args()
    try:
        with gzip.open(args.file, "rt", encoding="utf-8", newline="") as source:
            samples = count_plays(source)
    except (OSError, EOFError, csv.Error, ValueError) as error:
        parser.error(str(error))

    if not any(samples.values()):
        parser.error("No eligible 2014 plays. Check the input file.")
    print("sample  plays  score  turnover  incomplete  other")
    for name, sample in samples.items():
        print(f"{name:6} {sum(sample.values()):6} {sample['score']:6} {sample['turnover']:9}"
              f" {sample['incomplete']:11} {sample['other']:6}")
