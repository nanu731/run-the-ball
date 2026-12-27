import assert from 'node:assert/strict';
import test from 'node:test';
import { factors, contributions } from '../analysis/paths.mjs';
import { decisionTree } from '../site/trees.mjs';

test('every fork conserves probability and reproduces each down at every setting', () => {
  for (let c = 0; c <= 100; c++) {
    for (let t = 0; t <= 10; t++) {
      const rates = factors(c/100, t/100);
      for (const plan of [0,1,2]) {
        const totals = [0,0,0];
        function visit(node) {
          if (node.end !== null) {
            if (node.end < 3) totals[node.end] += node.mass;
            return;
          }
          const mass = node.children.reduce((s,child) => s + child.mass, 0);
          assert.ok(Math.abs(mass-node.mass) < 1e-12);
          node.children.forEach(visit);
        }
        visit(decisionTree(plan, rates, t/100));
        contributions(plan,rates).forEach((value,i) => assert.ok(Math.abs(value-totals[i]) < 1e-12));
      }
    }
  }
});
