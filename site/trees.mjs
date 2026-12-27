import { contributions } from '../analysis/paths.mjs';

const pct = n => n>0 && n<.00005 ? '&lt;0.01%' : (100*n).toFixed(2)+'%';
const calls = ['PRR','RPR','RRR'];
const downs = ['2nd','3rd','4th'];
const colors = ['#176341','#287483','#a05e15','#923e32','#574e44'];
const labels = ['2nd down TD','3rd down TD','4th down TD','Turnover','Out of time','Stopped on fourth'];

// Track each branch as a share of all drives, including terminal failures.
export function decisionTree(plan, rates, risk) {
  function node(id, name, chance, mass, stops, end = null) {
    const n = {id,name,chance,mass:mass*chance,end,children:[]};
    if (end !== null) return n;
    const down = id.replace('C','').length;
    function add(key, title, rate, stop, outcome = null) {
      n.children.push(node(id+key,title,rate,n.mass,stops+stop,outcome));
    }
    if (stops === 2 && !id.endsWith('C')) {
      n.call = 'Clock';
      add('C','Snap in time',rates.C,0);
      add('X','Out of time',1-rates.C,0,4);
    } else if (calls[plan][down] === 'P') {
      n.call = downs[down]+' · Pass';
      add('P','Pass TD',rates.P,0,down);
      add('I','Incomplete',rates.I,0);
      add('B','Inbounds stop',rates.B,1);
      add('T','Turnover',risk,0,3);
    } else {
      n.call = downs[down]+' · Run';
      add('R','Run TD',rates.R,0,down);
      add('S','Run stopped',rates.S,1,down===2?5:null);
      add('F','Fumble lost',2/210,0,3);
    }
    return n;
  }
  return node('','Start',1,1,0);
}

const leaves = n => n.children.length ? n.children.flatMap(leaves) : [n];
const tone = n => n.end === null ? 'live' : n.end<3 ? 'td' : 'loss';
function outline(n, bracket) {
  return n.children.map(k=>{
    const row = `<span><strong>${k.name}</strong><small>${pct(k.chance)} here</small></span><b>${pct(k.mass)} <small>of drives</small></b>`;
    if (k.mass === 0) return `<div class="limb unavailable">${row}<em>Unavailable at these settings</em></div>`;
    if (!k.children.length) return `<div class="limb ${tone(k)}">${row}</div>`;
    return bracket ? `<div class="fork"><div class="limb live">${row}<em>→ ${k.call}</em></div><div>${outline(k,true)}</div></div>`
      : `<details data-path="${k.id}" ${k.id.length===1 && k.id!=="B"?'open':''}><summary aria-label="${k.name} on ${n.call}, ${pct(k.chance)} here, ${pct(k.mass)} of drives, next ${k.call}">${row}</summary><div class="twigs"><h5>${k.call}</h5>${outline(k,false)}</div></details>`;
  }).join('');
}
function walk(root, selected) {
  let n = root;
  const trail = [root];
  for(const key of selected) {
    const next = n.children.find(k=>k.id.endsWith(key));
    if (!next || !next.mass) break;
    trail.push(next);
    n = next;
  }
  const title = n.call || labels[n.end];
  const product=trail.slice(1).map(k=>pct(k.chance)).join(' × ');
  const crumbs = trail.map(k=>k===n
    ? `<span aria-current="step">${k.name}</span>`
    : `<button data-route="${k.id}">${k.name}</button>`).join(' → ');
  const terminal = n.end !== null && n.end < 3;
  const allOnDown = terminal ? leaves(root).filter(k=>k.end===n.end).reduce((s,k)=>s+k.mass,0) : 0;
  return `<div class="travel">
    ${n.id?`<div class="crumbs">${crumbs}</div>`:''}
    <h4 tabindex="-1" aria-describedby="reach">${title}</h4>
    <div id="reach" role="status">${n.id?`<span class="reach">${pct(n.mass)}</span> of all drives reach this point`:'100% start at the one with one timeout.'}</div>
    ${product?`<p>${product} ≈ ${pct(n.mass)}</p>`:''}
    ${terminal?`<p>This path scores on ${pct(n.mass)} of drives. All paths combined score on ${pct(allOnDown)} of drives on this down.</p>`:''}</div>
    <div class="choices">${n.children.map(k=>`<button class="${tone(k)}" data-route="${k.id}" ${!k.mass?'disabled':''}>${k.name} · ${pct(k.chance)} here<b>${pct(k.mass)} of drives</b></button>`).join('')}</div>
    ${n.children.length?'<p>Pick an outcome to follow one path. “Here” means the chance at this step.</p>':''}
    ${n.id?`<button data-route="${n.id.slice(0,-1)}">← Back one step</button>`:''}`;
}

function river(root,selected) {
  const all = leaves(root);
  const ends = labels.map((_,i)=>all.filter(k=>k.end===i).reduce((s,k)=>s+k.mass,0));
  const height = 280;
  let y = 4;
  const right = ends.map(m=>{const start=y;y+=height*m+10;return start});
  let left = 4;
  const ribbons = root.children.map(k=>{
    const paths = leaves(k).map(l=>{
      const h=l.mass*height, a=left, b=right[l.end];
      left+=h;right[l.end]+=h;
      return `<path d="M0 ${a} C150 ${a} 150 ${b} 300 ${b} v${h} C150 ${b+h} 150 ${a+h} 0 ${a+h}Z" fill="${colors[l.end]||'#756755'}"/>`;
    });
    left+=16;
    return `<g opacity="${!selected||k.id===selected?1:.12}">${paths.join('')}</g>`;
  });
  const group = selected ? all.filter(n=>n.id.startsWith(selected)) : all;
  return `<p>Choose a second-down result to trace its paths. Width represents the share of all drives.</p>
    <div class="river"><div><strong>Second down</strong>${[root,...root.children].map(k=>`<button data-route="${k.id}" aria-pressed="${selected===k.id}">${k.id?k.name:'All plays'} <b>${pct(k.mass)}</b></button>`).join('')}</div>
    <svg viewBox="0 0 300 340" preserveAspectRatio="none" aria-hidden="true">${ribbons.join('')}</svg>
    <div><strong>Final result</strong>${labels.map((label,i)=>`<div class="finish f${i}">${label}<b>${pct(group.filter(n=>n.end===i).reduce((s,k)=>s+k.mass,0))}</b></div>`).join('')}</div></div>`;
}

function field(root,selected) {
  const routes=leaves(root).filter(k=>k.end<3);
  const focus=routes.find(k=>k.id===selected)||routes[0];
  const trace=[];
  let n=root;
  for(const key of focus.id){
    n=n.children.find(k=>k.id.endsWith(key));
    trace.push([n.name,n.chance]);
  }
  const chart=routes.map((k,i)=>{
    const y=30+i*56;
    const path=k.end===0?'M20 30 H575':`M20 30 H80 Q100 30 100 50 V${y-18} Q100 ${y} 120 ${y} H575`;
    return `<g opacity="${k===focus?1:.88}"><path d="${path}" fill="none" stroke="${k===focus?'#ffe099':'#fffae8'}" stroke-width="${k===focus?6:2}"/>
    ${[...k.id].map((letter,j)=>`<circle cx="${155+110*j}" cy="${y}" r="18" fill="#fff4d7"/><text x="${155+110*j}" y="${y+6}" text-anchor="middle" font-size="19" fill="#104a35">${letter}</text>`).join('')}
    <text x="582" y="${y+6}" font-size="18" fill="white">${pct(k.mass)}</text></g>`;
  });
  const symbols = {I:'Incomplete',P:'Pass TD',S:'Run stopped',B:'Pass stopped inbounds',C:'Snap in time',R:'Run TD'};
  const equation = `<div id="route-math" class="trace">${trace.map(([name,p],i)=>`<span>${symbols[focus.id[i]]}<b>${trace.length===1?(focus.id==='P'?'61 / 106':'122 / 210'):pct(p)}</b></span>`).join(' × ')} ≈ <strong>${pct(focus.mass)}</strong></div>${focus.mass===0?'<p>Two stops leave no time for the fourth-down snap.</p>':''}`;
  return `<p>Choose a scoring path to see its calculation. The lines represent outcomes, not player movement.</p>
    <div class="play-key">${Object.entries(symbols).filter(([letter])=>routes.some(k=>k.id.includes(letter))).map(([key,value])=>key+' · '+value).join(' &nbsp; ')}</div>
    <svg class="pitch" viewBox="0 0 665 ${routes.length*56+5}" aria-hidden="true">${chart.join('')}</svg>
    <div class="routes">${routes.map((k,i)=>`<div><button data-route="${k.id}" aria-pressed="${k===focus}" ${k===focus?'aria-describedby="route-math"':''}><b>${i+1} · ${pct(k.mass)}${k.mass===0?' · Needs time':''}</b><span>${[...k.id].map(key=>symbols[key].replace(' TD','&nbsp;TD')).join(' → ')}</span></button>${k===focus?equation:''}</div>`).join('')}</div>`;
}

export function treeView(plan,rates,risk,variant,selected) {
  const root=decisionTree(plan,rates,risk);
  const parts=contributions(plan,rates);
  const titles=['Follow every branch','Down by down','Choose the outcome','Where drives end','Routes to six'];
  let content;
  const bracketHint = variant === 1 ? 'Expand an incompletion or stop to see the next down.' : 'Follow each fork to its next down.';
  if(variant<=2) content=`<p>“Here” is the chance at this fork. “Of drives” includes every earlier step. ${bracketHint}</p><div class="root-call">${root.call} · 100%</div><div class="${variant===1?'outline':'bracket'}">${outline(root,variant===2)}</div>`;
  if(variant===3) content=walk(root,selected);
  if(variant===4) content=river(root,selected);
  if(variant===5) content=field(root,selected);
  return `<h4>${titles[variant-1]}</h4>
    <div class="down-sum">${parts.map((p,i)=>`<span>${downs[i]} down TD<b>${pct(p)}</b></span>`).join(' + ')} </div>
    ${content}`;
}
