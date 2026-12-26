import assert from 'node:assert/strict';
import { sequences } from '../analysis/sequences.mjs';

// Independent enumeration of paths, tracking how many stops kept time moving.
function score(plan, clock, risk, live = 0) {
	if (!plan.length) return 0;
	if (live === 2) return clock * score(plan, clock, risk);
	const next = count => score(plan.slice(1), clock, risk, count);
	return plan[0] === 'R'
		? (122 + 86 * next(live + 1)) / 210
		: 61 / 106 + (41 / 106 - risk) * next(live) + 4 / 106 * next(live + 1);
}
for (let i = 0; i <= 100; i++) {
	for (let j = 0; j <= 10; j++) {
		const values = sequences(i / 100, j / 100);
		['PRR', 'RPR', 'RRR'].forEach((plan, index) => {
			assert.ok(Math.abs(values[index] - score(plan, i / 100, j / 100)) < 1e-12);
		});
	}
}
for (const inputs of [[0,0],[1,0],[0,.02],[1,.1]]) console.log(inputs, sequences(...inputs));
