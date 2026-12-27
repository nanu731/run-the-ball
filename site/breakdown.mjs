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
  const symbols = `<dl class="symbols">${[...(plan === 2 ? 'RSC' : 'RSPBITC')].map(key =>
      `<div><dt><b>${key}</b> · ${names[key]}</dt><dd>${values[key]}</dd></div>`).join('')}</dl>`;
  if (views.includes(mode)) {
    return visual(plan, mode, rates, risk) + symbols + inputs(plan, risk);
  }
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
    ${symbols}
    ${field}
    <div class="steps">${tree || rows}</div>
    <p>Touchdown contributions by down, from second to fourth</p>
    <div class="total">${parts.map(n => pct(n)).join(' + ')} ≈ <strong>${pct(total,1)}</strong></div>
    <p>Multiply along each path, then add the paths. A touchdown counts as 1 and every other finish as 0, so the expected value is the chance of scoring. Totals use unrounded values.</p>
    ${inputs(plan, risk)}`;
}

export function attachBreakdown(chart, mode = 'ledger') {
  const modal = mode === 'tree' || views.includes(mode);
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
  body.addEventListener('toggle', event => {
    const selected = event.target;
    if (!selected.matches('.branch')) return;
    const branches = [...body.querySelectorAll('.branch')];
    if (selected.open) branches.forEach(b => { if (b !== selected) b.open = false; });
    const index = branches.findIndex(b => b.open);
    body.querySelectorAll('[data-group]').forEach(group => {
      group.setAttribute('opacity', index < 0 || index === Number(group.dataset.group) ? 1 : .13);
    });
  }, true);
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
      if (modal) {
        panel.showModal();
        panel.scrollTop = 0;
      }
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

const views = ['flow', 'dots', 'compare'];
const plans = ['Pass → Run → Run', 'Run → Pass → Run', 'Run → Run → Run'];
const paints = ['#105638', '#237d86', '#b96716', '#c6b799'];
const perThousand = chance => Math.round(1000 * chance);

function strip(parts) {
  let x = 0;
  const bars = parts.map((n, i) => {
    const left = x;
    x += n;
    return `<rect data-group="${i}" x="${left*100}%" width="${n*100}%" height="100%" fill="${paints[i]}"/>`;
  });
  return `<svg class="band-count" aria-hidden="true" width="100%" height="18">${bars.join('')}</svg>`;
}

// Widths are probabilities. Each source splits into scoring and non-scoring paths.
function flowDiagram(branches) {
  const total = sum(branches.map(b => b.score));
  const ends = [0, total * 160 + 16];
  let start = 0;
  const ribbons = branches.map(({share, score}, i) => {
    let y = start;
    start += share * 160 + 8;
    return [score, share - score].map((n, j) => {
      const h = n * 160;
      const a = y;
      const b = ends[j];
      ends[j] += h;
      y += h;
      return `<path data-group="${i}" fill="${j ? paints[3] : paints[i]}" d="M0 ${a} C148 ${a} 152 ${b} 300 ${b} v${h} C152 ${b+h} 148 ${a+h} 0 ${a+h}Z"/>`;
    }).join('');
  });
  return `<div class="flow-map"><svg aria-hidden="true" viewBox="0 0 300 184" preserveAspectRatio="none">${ribbons.join('')}</svg>
    <div><strong>${perThousand(total)} TD</strong><span>${1000-perThousand(total)} no TD</span></div></div>`;
}

// Round cumulative boundaries so exactly 1,000 dots are drawn.
function dotDiagram(parts) {
  let cumulative = 0;
  let start = 0;
  const groups = [...parts, 1-sum(parts)].map((n, i) => {
    cumulative += n;
    const end = perThousand(cumulative);
    let dots = '';
    for (let k = start; k < end; k++) {
      dots += `M${(k%50)*10+5} ${Math.floor(k/50)*10+5}h.01`;
    }
    start = end;
    return `<path data-group="${i}" stroke="${paints[i]}" d="${dots}"/>`;
  });
  return `<svg class="dot-map" aria-hidden="true" viewBox="0 0 500 200" stroke-width="7.5" stroke-linecap="round">${groups.join('')}</svg>`;
}

function visual(plan, mode, rates, risk) {
  const parts = contributions(plan, rates);
  const total = sum(parts);
  const count = perThousand(total);
  const detail = (title, group, color, intro) => `<details class="branch shade-${color}">
    <summary>${title}</summary><div class="branch-body">${intro}
      ${group.map(path => equation(path, rates)).join('')}</div></details>`;
  let graphic;
  if (mode === 'flow') {
    const branches = (plan === 0 ? ['P','I','B'] : ['R','S']).map(key => {
      const group = paths[plan].flat().filter(p => p.startsWith(key));
      return {label:names[key], group, share:rates[key], score:sum(group.map(p=>probability(p,rates)))};
    });
    const turnover = plan === 0 ? risk : 2/210;
    if (turnover > 0) branches.push({label:'Turnover', group:[], share:turnover, score:0});
    graphic = `<div class="viz-caption">Second down → End of drive</div>${flowDiagram(branches)}
      <p>Follow each second-down result to the right. Sand shows drives without a touchdown. Select a branch to trace it.</p>
      ${branches.map(({label,group,share,score},i) => detail(
        `<span>${label}</span><b>${perThousand(share)} → ${perThousand(score)} TD</b>`, group, label === 'Turnover' ? 3 : i,
        `Of the ${perThousand(share)} drives in this branch, about ${perThousand(share-score)} finish without scoring.`
      )).join('')}`;
  } else if (mode === 'dots') {
    graphic = `<div class="viz-caption">One dot per modeled drive</div>${dotDiagram(parts)}
      <p>Select a down to highlight its touchdowns. Sand marks the ${1000-count} drives without a touchdown.</p>
      ${parts.map((n,i) => detail(`<span>${downs[i]} down</span><b>${perThousand(n)} TD · ${pct(n)}</b>`, paths[plan][i], i,
        i === 2 && n === 0 ? 'Two stops leave no time for another snap at this setting.' : ''
      )).join('')}`;
  } else {
    graphic = `<div class="viz-caption">Expected touchdowns per 1,000 drives</div>
      ${plans.map((name,i) => {
        const other = contributions(i,rates);
        const diff = 1000 * (sum(other)-total);
        return `<div class="compare-plan ${plan===i?'chosen':''}"><div><strong>${name}</strong><b>${perThousand(sum(other))} TD</b></div>
          ${strip(other)}<small>${i===plan?'Selected plan':Math.abs(diff)<.05?'Even with selected plan':Math.abs(diff).toFixed(1)+(diff>0?' more':' fewer')+' than selected'}</small></div>`;
      }).join('')}
      <p>Sand shows drives without a touchdown. Select a down to compare how often each plan scores on that play.</p>
      ${parts.map((n,i)=>detail(`<span>${downs[i]} down</span><b>${perThousand(n)} TD</b>`,paths[plan][i],i,
        plans.map((name,j)=>`<div class="split"><span>${name}</span><b>${pct(contributions(j,rates)[i])}</b></div>`).join('')+
        '<p>Selected plan</p>')).join('')}`;
  }
  return `<div class="viz-hero"><strong>≈ ${count}</strong> touchdowns in 1,000 drives</div>
    <p>${why[plan]}</p>${graphic}
    <p class="fine">Expected counts and differences use unrounded rates. Displayed counts may differ by one after rounding.</p>
    <div class="total">${parts.map(n=>pct(n)).join(' + ')} ≈ <strong>${pct(total,1)}</strong></div>
    <p>From left to right, the terms show the chances of scoring on second, third and fourth down. Multiply along a path and add the scoring paths. A touchdown counts as 1 and every other outcome as 0. The average is the chance of a touchdown.</p>`;
}
