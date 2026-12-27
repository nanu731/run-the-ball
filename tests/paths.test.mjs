import test from 'node:test';
import assert from 'node:assert/strict';
import { contributions, factors, ranking } from '../analysis/paths.mjs';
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
