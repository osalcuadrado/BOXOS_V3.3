'use strict';

// F1 Clash duel cards captured 2026-12-16. Saved garages refer to tracks by
// index, so new editions must be appended even when a circuit already exists.
const S12_ROTATION = {
  date: '2026-12-16',
  tracks: [
    {name:'Suzuka', code:'JPN', country:['Japón','Japan'], laps:5, driver:4, car:1, ai:'Series 12 Suzuka', stints:[3,2]},
    {name:'Silverstone', code:'GBR', country:['Reino Unido','United Kingdom'], laps:7, driver:4, car:0, ai:'Series 12 Silverstone', stints:[4,3]},
    {name:'Barcelona', code:'ESP', country:['España','Spain'], laps:10, driver:4, car:0, ai:'Series 12 Barcelona', stints:[5,5]},
    {name:'Sakhir', code:'BHR', country:['Baréin','Bahrain'], laps:8, driver:4, car:2, ai:'Series 12 Sakhir', stints:[4,4]}
  ]
};
for (const track of DB.tracks) {
  if (track.mode === 'S12 · diciembre') track.mode = 'S12 · anterior';
}
for (const track of S12_ROTATION.tracks) {
  track.mode = 'S12 · 16 dic';
  track.index = DB.tracks.length;
  DB.tracks.push(track);
}
function rotationHierarchy(tracks) {
  const stats = new Map(), combinations = new Map();
  for (const track of tracks) {
    for (const type of ['driver','car']) {
      const stat = track[type], key = type + stat;
      if (!stats.has(key)) stats.set(key, {type,stat,tracks:[]});
      stats.get(key).tracks.push(track);
    }
    const pair = [track.driver,track.car].join('/');
    if (!combinations.has(pair)) combinations.set(pair, []);
    combinations.get(pair).push(track);
  }
  const rows = [...stats.values()].sort((a,b) => b.tracks.length - a.tracks.length);
  const counts = [...new Set(rows.map(row => row.tracks.length))];
  const tiers = counts.map(count => rows.filter(row => row.tracks.length === count));
  const tracksBySetup = [...combinations.values()].sort((a,b) => b.length - a.length).flat();
  return {rows,tiers,tracksBySetup};
}
const s12Hierarchy = rotationHierarchy(S12_ROTATION.tracks);
const s12First = s12Hierarchy.tracksBySetup[0].index;
// Map the same frequency tiers to the attribute indices on each kind of card.
// Boost cards omit qualifying for both driver and car.
function rotationStatTiers(type) {
  return s12Hierarchy.tiers.map(tier => tier.flatMap(row => {
    if (type !== 'boost') return row.type === type ? [row.stat] : [];
    if (row.type === 'car') return row.stat < 3 ? [row.stat+4] : [];
    return row.stat === 2 ? [] : [row.stat>2 ? row.stat-1 : row.stat];
  })).filter(keys => keys.length);
}
const s12Tiers = {driver:rotationStatTiers('driver'), car:rotationStatTiers('car'), boost:rotationStatTiers('boost')};
const s12DriverStats = s12Tiers.driver.flat(), s12CarStats = s12Tiers.car.flat();
const rotationMode = () => bi('S12 · 16 dic', 'S12 · Dec 16');
function rotationStatName(type,stat) {
  if (type === 'driver' && stat === 4) return bi('Gestión de neumáticos','Tyre management');
  return legacyText((type==='driver' ? Ds : Ps)[stat]);
}
function hierarchyPanel() {
  const total = S12_ROTATION.tracks.length;
  const rows = s12Hierarchy.rows.map(({type,stat,tracks}) =>
    '<li><b class="frequency">'+tracks.length+'/'+total+'</b><div><strong>'+
    esc(rotationStatName(type,stat))+'</strong><small>'+ (type==='driver'?bi('Pilotos','Drivers'):bi('Auto','Car'))+
    '</small></div><span>'+tracks.map(t=>esc(legacyText(t.name))).join(' · ')+'</span></li>'
  ).join('');
  return '<section class="pane rotation-priorities"><h3>'+bi('Jerarquía de la rotación · Serie 12','Rotation priorities · Series 12')+
    '</h3><p>'+bi('16 de diciembre · Prioridad por número de circuitos que piden cada atributo.','December 16 · Priority follows the number of circuits featuring each stat.')+
    '</p><ol>'+rows+'</ol></section>';
}

function trackPicker(id, selected, withLaps) {
  const groups = [
    [bi('Rotación del 16 dic · Serie 12','Dec 16 rotation · Series 12'), s12Hierarchy.tracksBySetup],
    ['Grand Prix', DB.tracks.filter(t => t.mode === 'GP')],
    [bi('Archivo de Serie 12','Series 12 archive'), DB.tracks.filter(t => t.mode === 'S12 · anterior')]
  ];
  const options = groups.map(([title,items]) => {
    const html = items.map(t => {
      const mode = t.country ? rotationMode() : legacyText(t.mode);
      const laps = withLaps ? ' · '+t.laps+' '+bi('vueltas','laps') : '';
      return opt(DB.tracks.indexOf(t), legacyText(t.name)+' · '+mode+laps, selected);
    }).join('');
    return '<optgroup label="'+esc(title)+'">'+html+'</optgroup>';
  }).join('');
  return '<select id="'+id+'" aria-label="'+(withLaps ? bi('Pista y evento','Track and event') : bi('Circuito','Circuit'))+'">'+options+'</select>';
}

function rotationPanel(selected) {
  const buttons = s12Hierarchy.tracksBySetup.map(t =>
    '<button data-track="'+t.index+'" class="'+(selected===t.index?'on':'')+'" aria-pressed="'+(selected===t.index)+'"><em>'+t.code+'</em>'+esc(t.name)+'</button>'
  ).join('');
  return '<h3>'+bi('Gran Slam Dorado · Serie 12','Golden Grand Slam · Series 12')+'</h3>'+
    '<p>'+bi('Gestión de neumáticos en las cuatro pistas. Silverstone y Barcelona piden velocidad, Suzuka pide curvas y Sakhir pide unidad de potencia.',
      'All four tracks feature tyre management. Silverstone and Barcelona favour speed, Suzuka favours cornering and Sakhir favours power unit.')+'</p>'+
    '<div class="circuits">'+buttons+'</div>'+
    '<details class="rotation-info"><summary>'+bi('Datos de la rotación','Rotation details')+'</summary><p>'+
    bi('Capturas del juego del 16 de diciembre de 2026. El contador mostraba 13 días y 14 horas.','In-game screenshots from December 16, 2026. The timer showed 13 days and 14 hours.')+'</p><p>'+
    bi('Puntuación de equipo de 1,450 a 1,799. Entrada de 45 millones de monedas. Premio de 90 millones de monedas y 150 estrellas.',
      'Team score range of 1,450 to 1,799. Entry costs 45 million coins. The prize is 90 million coins and 150 stars.')+'</p></details>';
}

function currentDuelCard(t) {
  const driverStat = rotationStatName('driver',t.driver);
  const carStat = legacyText(Ps[t.car]);
  return '<div class="stint"><div><div class="eyebrow">'+bi('Duelo', 'Duel')+' · '+bi(...t.country)+' · '+t.laps+' '+bi('vueltas','laps')+'</div><h2>'+esc(t.name)+'</h2></div></div>'+
    circuitPanel(t)+
    '<div class="twocol duel-stats"><article><h3>'+bi('Piloto','Driver')+'</h3><p>'+driverStat+'</p></article><article><h3>'+bi('Auto','Car')+'</h3><p>'+carStat+'</p></article></div>'+
    '<p class="hint">'+bi('Prueba de una parada en seco','One-stop test in the dry')+' · '+t.stints.join(' + ')+' '+bi('vueltas. Elige el compuesto según la proyección de desgaste de cada piloto.',
      'laps. Choose the compound using each driver’s wear projection.')+'</p>'+
    '<button class="btn primary" data-action="optimize">'+ic('race')+bi('Preparar este duelo','Set up this Duel')+'</button>';
}
