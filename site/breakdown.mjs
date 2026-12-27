import { paths, factors, contributions, probability } from '../analysis/paths.mjs';

const downs = ['2nd', '3rd', '4th'];
const pct = (value, digits = 2) => (100 * value).toFixed(digits) + '%';
const names = {
  R: 'Run TD', S: 'Run stopped', P: 'Pass TD',
  I: 'Incomplete', B: 'Pass play stopped inbounds', C: 'Fourth-down snap after two stops', T: 'Pass turnover risk',
};
const sum = values => values.reduce((a, b) => a + b, 0);
const why = [
  'An incompletion saves the timeout. Even if the next run is stopped, Seattle can run again.',
  'Scoring on the first run avoids the risk of throwing. An incomplete pass on third still leaves one carry.',
  'Two stops use up the timeout and leave the clock running. A third carry depends on getting the snap off.',
];

function inputs(plan, risk) {
  return `<details class="rates"><summary>Where the rates come from</summary>
    <p>2014 NFL regular season, all downs from the opponent’s one. The model reuses these rates on every down, even after lost yards.</p>
    <p>Two of 210 runs lost possession. The model counts the 86 remaining non-scoring runs as inbounds stops.
    ${plan === 2 ? 'Pass risk has no effect on three runs.' : `The 106 pass plays include sacks. The four other pass plays were three sacks and one completion, all for losses. All four count as inbounds stops. No pass turnovers were observed. T = ${pct(risk, 0)} is the assumed turnover risk per pass, taken from incompletions.`}</p>
    <p>C applies only after two inbounds stops. A turnover or expired clock contributes zero. The result measures the chance of a touchdown. A Patriots response is outside the model.</p>
    <a href="https://github.com/nflverse/nflverse-data/releases/tag/pbp">nflverse play-by-play</a> · <a href="https://github.com/nanu731/run-the-ball">Model and counts</a></details>`;
}

function equation(path, rates) {
  const keys = [...path];
  return `<div class="work"><b>${keys.map(k => names[k]).join(' → ')}</b>
    <span>${keys.join(' × ')} ≈ ${keys.map(k => rates[k].toFixed(4)).join(' × ')} ≈ ${pct(probability(path, rates))}</span></div>`;
}

function render(plan, mode, clock, risk) {
  const rates = factors(clock, risk);
  const values = {
    R: '122 / 210', S: '86 / 210', P: '61 / 106', B: '4 / 106',
    I: '41 / 106 − T', T: pct(risk, 0), C: pct(clock, 0),
  };
  const parts = contributions(plan, rates);
  const total = sum(parts);
  const rows = mode === 'tree' ? '' : paths[plan].map((group, i) => {
    const math = group.map(path => equation(path, rates)).join('');
    const title = `<span>${downs[i]} down</span><strong>${pct(parts[i])}</strong>`;
    if (mode === 'field') return `<details class="step"><summary>${title}</summary>${math}</details>`;
    return `<div class="step"><div>${title}</div>${math}</div>`;
  }).join('');
  // Group scoring paths by how the second-down play ended.
  const branches = plan === 0 ? ['P','I','B'] : ['R','S'];
  const tree = mode === 'tree' ? branches.map(first => {
    const group = paths[plan].flat().filter(path => path.startsWith(first));
    const chance = sum(group.map(path => probability(path, rates)));
    return `<div class="tree-path"><strong>${names[first]} on second down · ${pct(chance)} of drives score via this branch</strong>
      ${group.map(path => equation(path, rates)).join('')}</div>`;
  }).join('') : '';
  const count = Math.round(1000 * total);
  const field = mode !== 'field' ? '' : `<div class="cohort"><strong>≈ ${count} of 1,000</strong> modeled drives score
    <div class="strip" aria-hidden="true">${parts.map(n => `<svg width="${n * 100}%" height="22"><rect width="100%" height="22" fill="currentColor"/></svg>`).join('')}</div>
    <div class="key">${parts.map((n,i)=>`<span>${downs[i]} · ≈${Math.round(n*1000)}</span>`).join('')}<span>No TD · ≈${1000-count}</span></div>
    <p>Expected counts round separately and may not add to the total. Open a down for the math.</p></div>`;
  return `<p>${why[plan]}</p>
    <dl class="symbols">${[...(plan === 2 ? 'RSC' : 'RSPBITC')].map(key =>
      `<div><dt><b>${key}</b> · ${names[key]}</dt><dd>${values[key]}</dd></div>`).join('')}</dl>
    ${field}
    <div class="steps">${tree || rows}</div>
    <p>Touchdown contributions by down, from second to fourth</p>
    <div class="total">${parts.map(n => pct(n)).join(' + ')} ≈ <strong>${pct(total,1)}</strong></div>
    <p>Multiply along each path, then add the paths. A touchdown counts as 1 and every other finish as 0, so the expected value is the chance of scoring. Totals use unrounded values.</p>
    ${inputs(plan, risk)}`;
}

export function attachBreakdown(chart, mode = 'ledger') {
  const modal = mode === 'tree';
  const panel = document.createElement(modal ? 'dialog' : 'div');
  panel.className = 'math-panel ' + mode;
  panel.id = 'math-panel';
  panel.setAttribute('aria-labelledby', 'math-title');
  panel.innerHTML = '<header><h3 id="math-title"></h3><button type="button">Close</button></header><div class="math-body"></div>';
  if (!modal) {
    panel.hidden = true;
    panel.setAttribute('role', 'region');
  }
  chart.append(panel);
  const body = panel.querySelector('.math-body');
  const reset = chart.querySelector('.controls button');
  const rows = [...chart.querySelectorAll('.plan')];
  let active = -1;

  function refresh() {
    const clock = chart.querySelector('#clock').valueAsNumber / 100;
    const risk = chart.querySelector('#risk').valueAsNumber / 100;
    const rates = factors(clock, risk);
    rows.forEach((row, i) => {
      const name = row.querySelector('strong').textContent;
      const value = pct(sum(contributions(i, rates)), 1);
      const button = row.querySelector('.math-toggle');
      button.setAttribute('aria-label', value + ' · ' + name);
      button.setAttribute('aria-expanded', String(i === active));
      if (i === active) panel.querySelector('h3').textContent = name + ' · ' + value;
    });
    if (active < 0) return;
    const open = [...body.querySelectorAll('details')].map(d => d.open);
    body.innerHTML = render(active, mode, clock, risk);
    body.querySelectorAll('details').forEach((d,i) => d.open = open[i] ?? false);
  }

  function close() {
    if (active < 0) return;
    const trigger = rows[active].querySelector('.math-toggle');
    active = -1;
    if (modal) panel.close();
    else panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus();
  }

  rows.forEach((row, i) => {
    const value = row.querySelector('.numeric');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'math-toggle';
    button.setAttribute('aria-controls', panel.id);
    if (modal) button.setAttribute('aria-haspopup', 'dialog');
    value.replaceWith(button);
    button.append(value);
    button.addEventListener('click', () => {
      if (active === i) return close();
      active = i;
      body.replaceChildren();
      refresh();
      if (modal) panel.showModal();
      else {
        row.after(panel);
        if (button.getBoundingClientRect().top < 0) button.scrollIntoView({block:'center'});
        panel.hidden = false;
        if (mode === 'field') body.querySelector('details').open = true;
      }
    });
  });
  chart.querySelector('h2').insertAdjacentHTML('afterend', '<p class="math-hint">Select a percentage to see the math.</p>');
  panel.querySelector('button').addEventListener('click', close);
  chart.addEventListener('keydown', event => {
    if (!modal && event.key === 'Escape') close();
  });
  panel.addEventListener('cancel', event => { event.preventDefault(); close(); });
  chart.addEventListener('input', refresh);
  reset.addEventListener('click', refresh);
  refresh();
}
