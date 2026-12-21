'use strict';

function registeredBoosts() {
  const current = new Map(DB.boosts.map(b => [b.id, b]));
  for (const entry of REGISTRO.boosts) current.set(entry.id, {...current.get(entry.id), ...entry});
  return [...current.values()];
}

function registeredCard(card) {
  const update = REGISTRO.levels[card.id] || {};
  return {l:0, extra:true, ...card, ...update, v:{...card.v, ...update.v}};
}

function statTotal(card, attributes) {
  if (!Array.isArray(attributes)) return null;
  const required = card.cat === 'Battery' ? 6 : 5;
  if (attributes.length < required || attributes.slice(0,required).some(n => !Number.isFinite(n))) return null;
  if (card.cat === 'Driver') return sum(attributes.slice(0,5));
  return sum(attributes.slice(0,4)) + (card.cat === 'Battery' ? attributes[5] : 0);
}

function refMatch(ref) {
  const list=ref.cat==='Driver'?DB.drivers:DB.parts;
  const found=[];
  for (const card of list.filter(c=>c.cat===ref.cat && (!ref.driver||ref.driver===c.n))) {
    for(const [level,data] of Object.entries(card.v)) {
      if(ref.a.every((v,i)=>Math.abs(v-data.a[i])<0.0001))found.push((ref.cat==='Driver'?edition(card):nm(card))+' · Nv. '+level);
    }
  }
  return found.length===1?found[0]:'Identidad pendiente';
}

function stockSummary(){
  const groupTotal=group=>sum(REGISTRO.boosts.filter(b=>b.group===group).map(b=>qty(pick(b.id))));
  const standard=groupTotal('Estándar'), events=groupTotal('Evento');
  return {standard,events,total:standard+events,types:REGISTRO.boosts.filter(b=>qty(pick(b.id))>0).length};
}

function openGarageRecord() {
  const hutch=`<a href="${esc(REGISTRO.rules)}" target="_blank" rel="noopener noreferrer">Ayuda oficial de Hutch</a>`;
  const info=REGISTRO.inventory;
  const stock=stockSummary();
  const captured=group=>sum(REGISTRO.boosts.filter(b=>b.group===group).map(b=>info.cards[b.id]));
  const standard=captured('Estándar'),events=captured('Evento');
  const name=id=>{const c=pick(id);return isD(c)?label(c):nm(c)};
  const refs=info.refs.map(ref=>`<p><b>${esc(ref.title)}</b> · ${esc(ref.a.map((n,i)=>ref.cat!=='Driver'&&i===4?n.toFixed(2)+' s':n).join(' / '))}<br>Coincide en TR The Flash con ${esc(refMatch(ref))}.</p>`).join('');
  const account=`<h3>Saldo del juego al 15 de diciembre</h3><p>${num(info.coins)} monedas y ${num(info.bucks)} Bucks.</p>
    <h3>Existencias de refuerzos</h3><p>${num(standard+events)} unidades en ${REGISTRO.boosts.length} tipos en la captura. ${num(standard)} estándar y ${num(events)} de evento.${state.start!=='blank'&&stock.total!==standard+events?' Tu garaje ahora tiene '+num(stock.total)+' unidades de esos refuerzos.':''}</p>
    <h3>Equipados en la captura</h3><p>${esc(info.equipped.map(name).join(', '))}.</p>
    <details><summary>Referencias por identificar</summary><p>Las cifras coinciden con las siguientes fichas de la hoja. La captura deja su identidad pendiente.</p>${refs}</details>`;
  modal('Registro del 15 de diciembre',`<div class="read">${account}
    <h3>Pruebas de Serie 12</h3><p>Para velocidad y curvas, prueba The Singularity y The Reverse. Compara Adrenaline con Thunderbolt y vuelve a medir Flex XXL después de mejorarla.</p>
    <p>Para duelos, compara Bearman Turbo con Piastri. Bortoleto Turbo aporta 72 de gestión de neumáticos al nivel 1 y Lindblad Turbo tiene 77 de clasificación al nivel 2. La prueba de sandbagging con Piastri Paddock o Colapinto Paddock sigue pendiente de resultados.</p>
    <p>Merlion suma 40 entre velocidad y curvas. Máxima velocidad añade 25 de velocidad, Al rojo añade 25 de curvas y Tango aporta 25 entre ambas más 25 de adelantamiento. Sintonizar suma 25 entre velocidad y curvas. Son sumas de atributos.</p>
    <h3>Consumo de refuerzos</h3><p>Cada piloto consume una unidad en la salida y otra en cada parada. Si los dos usan el mismo refuerzo y paran una vez cada uno, gastan cuatro unidades. Los refuerzos se asignan después de la clasificación. ${hutch}</p></div>`);
}

