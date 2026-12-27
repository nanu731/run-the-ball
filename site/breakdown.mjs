import { paths, factors, contributions, probability, ranking, tippingPoints } from '../analysis/paths.mjs';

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

function explainLeader({ scores, best, next, gap }, clock, risk) {
  const reasons = [
    'At zero assumed pass turnover risk, throwing first avoids losing the ball on a run before the pass. An incompletion saves the timeout for two runs.',
    `With ${pct(risk, 0)} turnover risk per pass, running first limits the throw to the 41% of drives where the run is stopped and Seattle keeps possession. An incompletion still leaves a final carry.`,
    `With a ${pct(clock, 0)} chance of getting the last snap after two stops, Seattle can usually try a third carry. That extra chance outweighs the clock benefit of throwing at ${pct(risk, 0)} pass turnover risk.`,
  ];
  const margin = gap.toFixed(gap < 0.01 ? 3 : 2);
  return `${plans[best]} leads at ${pct(scores[best], gap < 0.1 ? 3 : 1)}, ${margin} percentage ${Number(margin) === 1 ? 'point' : 'points'} ahead of ${plans[next]}. ${reasons[best]}`;
}

function render(plan, rates, risk, best) {
  const values = {
    R: '122 / 210', S: '86 / 210', P: '61 / 106', B: '4 / 106',
    I: '41 / 106 − T', T: pct(risk, 0), C: pct(clock, 0),
  };
  const symbols = `<dl class="symbols">${[...(plan === 2 ? 'RSC' : 'RSPBITC')].map(key =>
      `<div><dt><b>${key}</b> · ${names[key]}</dt><dd>${values[key]}</dd></div>`).join('')}</dl>`;
  return visual(plan, rates, best) + symbols + inputs(plan, risk);
}

export function attachBreakdown(chart) {
  const panel = document.createElement('dialog');
  panel.className = 'math-panel compare';
  panel.id = 'math-panel';
  panel.setAttribute('aria-labelledby', 'math-title');
  panel.innerHTML = '<header><h3 id="math-title"></h3><button type="button">Close</button></header><p class="leader-note" role="status"></p><div class="math-body"></div>';
  const guide = document.createElement('div');
  guide.className = 'threshold-guide';
  chart.querySelector('.result').after(guide);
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
  // Move the original controls so slider events still reach the chart.
  const controls = chart.querySelector('.controls');
  const reset = controls.querySelector('button');
  const home = document.createComment('Calculator controls');
  const header = panel.querySelector('header');
  const labels = [...controls.querySelectorAll('label')];
  const originals = labels.map(label => label.textContent);
  const shortLabels = ['4th down after two stops', 'Turnover per pass'];
  const resetText = reset.textContent;
  const rows = [...chart.querySelectorAll('.plan')];
  let active = -1;
  let opener;

  body.addEventListener('click', event => {
    const choice = event.target.closest('button[data-plan]');
    if (!choice) return;
    const next = Number(choice.dataset.plan);
    if (next === active) return;
    active = next;
    refresh();
    body.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  });

  function refresh() {
    const clock = chart.querySelector('#clock').valueAsNumber / 100;
    const risk = chart.querySelector('#risk').valueAsNumber / 100;
    const rates = factors(clock, risk);
    const rank = ranking(rates);
    const explanation = explainLeader(rank, clock, risk);
    chart.querySelector('.result').textContent = explanation;
    const note = panel.querySelector('.leader-note');
    if (note.textContent !== explanation) note.textContent = explanation;
    rows.forEach((row, i) => {
      const leading = i === rank.best;
      row.classList.toggle('leading', leading);
      row.querySelector('.best-tag').hidden = !leading;
      const name = row.querySelector('strong').textContent;
      const value = pct(rank.scores[i], 1);
      const button = row.querySelector('.math-toggle');
      button.setAttribute('aria-label', value + ' · ' + name + (leading ? ' · Highest touchdown chance' : ''));
      button.setAttribute('aria-expanded', String(active >= 0 && button === opener));
      if (i === active) panel.querySelector('h3').textContent = name + ' · ' + value;
    });
    const wasOpen = guide.querySelector('details')?.open;
    guide.innerHTML = thresholdGuide(Math.round(clock * 100), Math.round(risk * 100));
    guide.querySelector('details').open = Boolean(wasOpen);
    if (active < 0) return;
    // Keep the reader's place while the calculations change underneath.
    guide.remove();
    const expanded = [...body.querySelectorAll('details')].map(item => item.open);
    const top = panel.scrollTop;
    body.innerHTML = render(active, rates, risk, rank.best);
    body.querySelectorAll('details').forEach((item, i) => {
      item.open = expanded[i] ?? false;
    });
    body.querySelector('.compare-plan:last-of-type').after(guide);
    panel.scrollTop = top;
  }

  function close() {
    if (active < 0) return;
    const trigger = opener;
    active = -1;
    panel.close();
    chart.querySelector('.result').after(guide);
    home.replaceWith(controls);
    labels.forEach((label, i) => label.textContent = originals[i]);
    reset.textContent = resetText;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus();
  }

  rows.forEach((row, i) => {
    const value = row.querySelector('.numeric');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'math-toggle';
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-haspopup', 'dialog');
    value.replaceWith(button);
    button.append(value);
    button.insertAdjacentHTML('beforeend', '<span hidden class="best-tag">Best</span>');
    button.addEventListener('click', () => {
      if (active === i) return close();
      opener = button;
      active = i;
      body.replaceChildren();
      controls.before(home);
      header.append(controls);
      labels.forEach((label, j) => label.textContent = shortLabels[j]);
      reset.textContent = 'Reset';
      refresh();
      panel.showModal();
      panel.scrollTop = 0;
    });
  });
  chart.querySelector('h2').insertAdjacentHTML('afterend', '<p class="math-hint">Select a percentage to see the math.</p>');
  panel.querySelector('button').addEventListener('click', close);
  panel.addEventListener('cancel', event => { event.preventDefault(); close(); });
  chart.addEventListener('input', refresh);
  reset.addEventListener('click', refresh);
  refresh();
}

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

function visual(plan, rates, best) {
  const parts = contributions(plan, rates);
  const total = sum(parts);
  const count = perThousand(total);
  const detail = (title, group, color, intro) => `<details class="branch shade-${color}">
    <summary>${title}</summary><div class="branch-body">${intro}
      ${group.map(path => equation(path, rates)).join('')}</div></details>`;
  const graphic = `
      ${plans.map((name,i) => {
        const other = contributions(i,rates);
        const diff = 1000 * (sum(other)-total);
        return `<button type="button" data-plan="${i}" aria-pressed="${plan === i}" class="compare-plan ${best===i?'leading':''} ${plan===i?'chosen':''}"><span><strong>${name}</strong><b>${pct(sum(other), 1)} · ${perThousand(sum(other))} TD</b></span>
          ${strip(other)}<small>${best===i?'<span class="best-tag">Best</span> ':''}${i===plan?'Selected plan':Math.abs(diff)<.05?'Within 0.05 TD of selected plan':Math.abs(diff).toFixed(1)+(diff>0?' more':' fewer')+' than selected'}</small></button>`;
      }).join('')}
      <p>Sand shows drives without a touchdown. Select a down to compare how often each plan scores on that play.</p>
      ${parts.map((n,i)=>detail(`<span>${downs[i]} down</span><b>${perThousand(n)} TD</b>`,paths[plan][i],i,
        plans.map((name,j)=>`<div class="split"><span>${name}</span><b>${pct(contributions(j,rates)[i])}</b></div>`).join('')+
        '<p>Selected plan</p>')).join('')}`;
  return `<div class="viz-hero"><strong>≈ ${count}</strong> touchdowns in 1,000 drives</div>
    <p class="fine">Touchdown chances on second, third and fourth down</p>
    <div class="total">${parts.map(n=>pct(n)).join(' + ')} ≈ <strong>${pct(total,1)}</strong></div>
    <p class="fine">Select a plan to see its math.</p>
    ${graphic}<p>${why[plan]}</p>
    <p class="fine">Expected counts and differences use unrounded rates. Displayed counts may differ by one after rounding.</p>
    <p>Multiply along a path and add the scoring paths. A touchdown counts as 1 and every other outcome as 0. The average is the chance of a touchdown.</p>`;
}

const planColors = ['#13563a','#236888','#994616'];
const planLabels = ['Pass first','Run then pass','Three runs'];

function thresholdGuide(clock, risk) {
  const axes = [
    ['risk', 'Pass turnover risk', risk, clock, 'fourth-down chance'],
    ['clock', 'Fourth down after two stops', clock, risk, 'pass risk'],
  ];
  const rows = axes.map(([axis, label, current, fixed, assumption]) => {
    const {max, first, crossings} = tippingPoints(axis, fixed);
    const shifts = crossings.filter(c => c.leading);
    const segments = [{at:0, after:first}, ...shifts];
    const x = value => 100 * value / max;
    const bars = segments.map(({at,after}, i) => {
      const end = segments[i+1]?.at ?? max;
      return `<rect x="${x(at)}%" y="9" height="13" width="${x(end-at)}%" fill="${planColors[after]}"/>`;
    });
    const marker = x(current);
    const summary = shifts.length
      ? shifts.map(({at,before,after}) => `${planLabels[before]} → <b>≈ ${at.toFixed(4)}%</b> → ${planLabels[after]}`).join('<br>')
      : `${planLabels[first]} leads throughout this range.`;
    return `<div class="threshold-row" data-axis="${axis}">
      <div class="threshold-label"><strong>${label}</strong><b>${current}%</b></div>
      <small>Holding ${assumption} at ${fixed}%</small>
      <svg width="100%" height="30" aria-hidden="true">
        ${bars.join('')}
        ${shifts.map(c=>`<line x1="${x(c.at)}%" x2="${x(c.at)}%" y1="6" y2="25" stroke="#fff" stroke-width="2"/>`).join('')}
        <line x1="${marker}%" x2="${marker}%" y1="1" y2="29" stroke="white" stroke-width="6"/>
        <line x1="${marker}%" x2="${marker}%" y1="1" y2="29" stroke="#151b17" stroke-width="3"/>
      </svg>
      <div class="threshold-scale"><span>0%</span><span>${max}%</span></div>
      <div class="threshold-change">${summary}</div></div>`;
  });
  return `<div class="threshold-title">Where the lead changes</div>
    <div class="threshold-key">${planLabels.map((name,i)=>`<span class="key-${i}">${name}</span>`).join('')}</div>
    <small>The black line marks your setting. Each color shows which plan leads.</small>
    ${rows.join('')}
    <details class="threshold-details"><summary>Exact tipping points for every pair</summary>
      <p>At each threshold the two plans tie. With one assumption fixed, each plan’s touchdown chance follows a straight line. We solve for the intersection between slider steps. These are model thresholds, not measured NFL rates.</p>
      ${axes.map(([axis,label,,fixed,assumption])=>{
        const {crossings}=tippingPoints(axis,fixed);
        return `<strong>${label} at ${fixed}% ${assumption}</strong><ul>${crossings.map(({at,before,after,leading,fraction}) =>
          `<li>${planLabels[after]} overtakes ${planLabels[before].toLowerCase()} above <b>(${fraction[0]} / ${fraction[1]})%</b> (≈ ${at.toFixed(4)}%). ${leading ? 'The lead changes.' : 'The leader stays the same.'}</li>`
        ).join('') || '<li>No crossover in range.</li>'}</ul>`;
      }).join('')}
      <small>Pairs omitted from a list never cross within that slider’s range.</small>
    </details>`;
}
