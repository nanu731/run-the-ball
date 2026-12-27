import test from 'node:test';
import assert from 'node:assert/strict';
import { contributions, factors, ranking, tippingPoints } from '../analysis/paths.mjs';
import { sequences } from '../analysis/sequences.mjs';

test('down contributions reproduce all 3,333 calculator results', () => {
  for (let c = 0; c <= 100; c++) {
    for (let t = 0; t <= 10; t++) {
      const rates = factors(c / 100, t / 100);
      sequences(c / 100, t / 100).forEach((expected, plan) => {
        const parts = contributions(plan, rates);
        assert.ok(parts.every(x => x >= 0));
        assert.ok(Math.abs(parts.reduce((a, b) => a + b) - expected) < 1e-12);
      });
    }
  }
});

test('the highlighted plan beats both alternatives even when displayed scores round alike', () => {
  for (let c = 0; c <= 100; c++) {
    for (let t = 0; t <= 10; t++) {
      const values = sequences(c / 100, t / 100);
      const { best, next, gap } = ranking(factors(c / 100, t / 100));
      assert.equal(values[best], Math.max(...values));
      assert.equal(values[next], [...values].sort((a,b) => b-a)[1]);
      assert.ok(gap > 0);
    }
  }
});

test('each crossover ties two plans and reverses their order on either side', () => {
  for (const axis of ['clock','risk']) {
    for (let fixed = 0; fixed <= (axis === 'clock' ? 10 : 100); fixed++) {
      const {max, first, crossings} = tippingPoints(axis, fixed);
      const scores = x => axis === 'clock'
        ? sequences(x / 100, fixed / 100) : sequences(fixed / 100, x / 100);
      for (const {at,before,after,fraction,leading} of crossings) {
        const values = scores(at);
        assert.ok(Math.abs(fraction[0]/fraction[1] - at) < 1e-12);
        assert.ok(Math.abs(values[before] - values[after]) < 1e-12);
        assert.equal(leading, values[before] > values[3-before-after]);
        assert.ok(scores(at-1e-5)[before] > scores(at-1e-5)[after]);
        assert.ok(scores(at+1e-5)[before] < scores(at+1e-5)[after]);
      }
      for (let x = 0; x <= max; x++) {
        const best = crossings.filter(c => c.leading && c.at < x).at(-1)?.after ?? first;
        assert.equal(scores(x)[best], Math.max(...scores(x)));
      }
    }
  }
  assert.deepEqual(tippingPoints('risk',0).crossings[0].fraction,[50,53]);
});
