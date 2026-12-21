'use strict';

// Set 4, shown in the game with the resource cap and Thunderbolt +10%.
// These are observed team totals. The neutral comparison is calculated
// separately from the seven catalogue rows at these exact levels.
const s12CarReference = {
  teamScore: 1654,
  measured: [226, 221, 142, 134, 2.74, 60],
  parts: [
    {id:'p23', level:5, cards:95},
    {id:'p19', level:4, cards:33},
    {id:'p29', level:5, cards:27},
    {id:'p26-the-reverse', level:5, cards:27},
    {id:'p41', level:7, cards:316},
    {id:'p26-the-singularity', level:4, cards:35},
    {id:'p26-thunderbolt', level:4, cards:13}
  ]
};
const capturedCarParts = new Map(s12CarReference.parts.map(item => [item.id, item]));

function carTotals(parts, attributes) {
  const rows = parts.map(item => ({category:item.cat, values:attributes(item)}));
  return Ps.map((_, index) => {
    const relevant = index < 5 ? rows : rows.filter(row => row.category === 'Battery');
    if (!relevant.length || relevant.some(row => !Number.isFinite(row.values?.[index]))) return null;
    return Math.round(relevant.reduce((total, row) => total + row.values[index], 0) * 1000) / 1000;
  });
}

function referenceBaseTotals() {
  const parts = s12CarReference.parts.map(item => pick(item.id));
  return carTotals(parts, item => item.v[capturedCarParts.get(item.id).level]?.a);
}

function matchesCapturedCar(parts, totals) {
  return parts.length === s12CarReference.parts.length &&
    parts.every(item => capturedCarParts.get(item.id)?.level === lv(item)) &&
    s12BaseCar.slice(0, 6).every((value, index) => value === totals[index]);
}

function carBalanceProfile(base, groups, byRotation) {
  const targets = base.slice(0, 6);
  const weights = [1, 1, 1, 1, 1, 1];
  if (byRotation) {
    // Retain the recorded handling balance. More circuits give a shortfall
    // in the featured stat proportionally more importance.
    for (const track of S12_ROTATION.tracks) weights[track.car]++;
  } else {
    // Assign the two stronger targets to the two preferred stats. When
    // stats share a priority, they also share its average target and weight.
    const shape = base.slice(0, 4).sort((a, b) => b - a);
    const seen = new Set(groups.flat());
    const rest = [0, 1, 2, 3].filter(index => !seen.has(index));
    let start = 0;
    for (const group of [...groups, rest].filter(group => group.length)) {
      const target = shape.slice(start, start + group.length).reduce((a, b) => a + b) / group.length;
      const weight = 4 - start - (group.length - 1) / 2;
      for (const index of group) { targets[index] = target; weights[index] = weight; }
      start += group.length;
    }
  }
  // In the search all six dimensions increase with performance.
  targets[4] = -targets[4];
  return {targets, weights};
}

// Compare complete cars. An extra point in a strong stat cannot cancel a
// shortfall elsewhere. Among equal shortfalls, prefer the greater total margin.
function pickBalancedCar(parts, attributes, profile) {
  const groups = Object.keys(slots).map(slot => {
    const candidates = parts.filter(item => item.cat === slot).map(item => {
      const a = attributes(item);
      return {item, values:[a[0], a[1], a[2], a[3], -a[4], slot === 'Battery' ? a[5] : 0]};
    }).sort((a, b) => a.item.n.localeCompare(b.item.n) || a.item.id.localeCompare(b.item.id));
    // Remove a candidate only if another option in the same slot is at
    // least as good in every relevant metric; retain one copy of exact ties.
    return candidates.filter((candidate, i) => !candidates.some((other, j) =>
      i !== j && other.values.every((v, k) => v >= candidate.values[k]) &&
      (j < i || other.values.some((v, k) => v > candidate.values[k]))
    ));
  }).filter(group => group.length);
  if (!groups.length) return [];
  const accelerated = typeof pitEngine === 'undefined' ? null : pitEngine.solve(groups, profile);
  return accelerated ?? searchBalancedCar(groups, profile);
}

function searchBalancedCar(groups, profile) {
  const {targets, weights} = profile;
  const size = targets.length;
  const scale = targets.map(n => 1 / Math.max(Math.abs(n), .01));
  // Independent best-case totals for the remaining slots are an optimistic
  // bound. Pruning against it keeps the full combination search exact.
  const remaining = new Array(groups.length + 1);
  remaining[groups.length] = Array(size).fill(0);
  for (let i = groups.length - 1; i >= 0; i--) {
    remaining[i] = remaining[i + 1].map((sum, k) =>
      sum + groups[i].reduce((best, option) => Math.max(best, option.values[k]), -Infinity)
    );
  }
  const totals = remaining.map(() => Array(size).fill(0));
  const current = new Array(groups.length);
  let result = [], bestLoss = Infinity, bestMargin = -Infinity;
  const tolerance = 1e-10;
  function visit(depth) {
    let loss = 0, margin = 0;
    for (let i = 0; i < size; i++) {
      const delta = (totals[depth][i] + remaining[depth][i] - targets[i]) * scale[i];
      if (delta < 0) loss += weights[i] * delta * delta;
      margin += weights[i] * delta;
    }
    if (loss > bestLoss + tolerance ||
        (Math.abs(loss - bestLoss) <= tolerance && margin <= bestMargin + tolerance)) return;
    if (depth === groups.length) {
      bestLoss = loss;
      bestMargin = margin;
      result = current.slice();
      return;
    }
    for (const option of groups[depth]) {
      current[depth] = option.item;
      for (let i = 0; i < size; i++) totals[depth + 1][i] = totals[depth][i] + option.values[i];
      visit(depth + 1);
    }
  }
  visit(0);
  return result;
}

function carReferencePanel(proposal, base) {
  const metricNames = [Ps[0],Ps[1],Ps[2],Ps[3],bi('Pits','Pit time'),bi('Modo adelantamiento','Overtake mode')];
  const display = (value, i) => value == null ? '—' : num(value) + (i === 4 ? ' s' : '');
  const delta = (i) => {
    if (!Number.isFinite(proposal?.[i]) || !Number.isFinite(base[i])) return '—';
    const diff = Math.round((proposal[i]-base[i])*1000)/1000;
    const cls = diff === 0 ? '' : (i===4 ? diff<0 : diff>0) ? 'gain' : 'loss';
    return '<span class="'+cls+'">'+(diff>0?'+':'')+display(diff,i)+'</span>';
  };
  const rows = metricNames.map((label, i) =>
    '<tr><th scope="row">'+esc(legacyText(label))+'</th><td>'+display(s12CarReference.measured[i], i)+'</td><td>'+
    display(base[i], i)+'</td><td>'+display(proposal?.[i], i)+'</td><td>'+delta(i)+'</td></tr>'
  ).join('');
  const lineup = s12CarReference.parts.map(({id, level}) => esc(nm(pick(id)))+' '+bi('Nv.','Lv.')+' '+level).join(' · ');
  return '<details class="car-reference"><summary>'+bi('Comparar con el conjunto 4 de Box OS','Compare with Box OS set 4')+'</summary>'+
    '<p>'+bi('La captura muestra limitación de recursos, Thunderbolt +10 % y una puntuación de equipo de ',
      'The screenshot shows a resource cap, Thunderbolt +10% and a team score of ')+num(s12CarReference.teamScore)+'.</p>'+
    '<table><thead><tr><th scope="col">'+bi('Atributo','Stat')+'</th><th scope="col">'+bi('Captura','In game')+
    '</th><th scope="col">'+bi('Conjunto 4 · base','Set 4 · base')+'</th><th scope="col">'+bi('Propuesta · base','Suggested · base')+
    '</th><th scope="col">'+bi('Cambio','Change')+'</th></tr></thead><tbody>'+rows+'</tbody></table><p>'+lineup+'</p></details>';
}
