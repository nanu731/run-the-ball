"""Replay the regular-season sample from the nflverse 2014 CSV."""
import csv
import gzip
import sys
from collections import Counter

counts = {kind: Counter() for kind in ('run', 'pass', 'Lynch')}
with gzip.open(sys.argv[1], 'rt', newline='') as source:
    for play in csv.DictReader(source):
        if (play['season_type'] != 'REG' or play['yardline_100'] != '1'
                or play['down'] not in ('1', '2', '3', '4')
                or play['play_type'] not in ('run', 'pass')):
            continue
        if play['td_team'] == play['posteam']:
            outcome = 'score'
        elif '1' in (play['interception'], play['fumble_lost']):
            outcome = 'turnover'
        elif play['incomplete_pass'] == '1':
            outcome = 'incomplete'
        else:
            outcome = 'other'
        counts[play['play_type']][outcome] += 1
        if play['posteam'] == 'SEA' and play['rusher_player_name'] == 'M.Lynch':
            counts['Lynch'][outcome] += 1

for kind, sample in counts.items():
    print(kind, sum(sample.values()), dict(sample))
