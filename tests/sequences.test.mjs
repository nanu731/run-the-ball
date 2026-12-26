import assert from 'node:assert/strict';
import test from 'node:test';
import { sequences } from '../analysis/sequences.mjs';

// Walk every path independently of the closed-form model. A second live-clock
// stop leaves only fourth down, with a chance that time expires before the snap.
function score(plan, clock, risk, stops = 0) {
  if (!plan.length) return 0;
  const next = (count) => score(plan.slice(1), clock, risk, count);
  const snap = stops === 2 ? clock : 1;
  if (plan[0] === 'R') return (snap * (122 + 86 * next(stops + 1))) / 210;
  return snap * (61 / 106 + (41 / 106 - risk) * next(stops) + (4 / 106) * next(stops + 1));
}

for (const [index, plan] of ['PRR', 'RPR', 'RRR'].entries()) {
  test(plan + ' matches path enumeration at all 1,111 slider settings', () => {
    for (let time = 0; time <= 100; time++) {
      for (let turnover = 0; turnover <= 10; turnover++) {
        const clock = time / 100;
        const risk = turnover / 100;
        const actual = sequences(clock, risk)[index];
        const expected = score(plan, clock, risk);
        assert.ok(Math.abs(actual - expected) < 1e-12, `clock=${clock}, risk=${risk}`);
      }
    }
  });
}

test('the article reports the rounded results in display order', () => {
  const percentages = (values) => values.map((value) => (value * 100).toFixed(1));
  assert.deepEqual(percentages(sequences()), ['91.4', '90.9', '81.9']);
  assert.deepEqual(percentages(sequences(0, 0.02)), ['89.8', '90.4', '81.9']);
  assert.equal(percentages(sequences(1))[2], '91.6');
});
