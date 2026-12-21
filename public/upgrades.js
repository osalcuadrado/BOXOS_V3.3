'use strict';
let upgradeView=null;
function upgradePlan(card,from,to){
 const steps=[];for(let level=from;level<to;level++)steps.push(row(card,level).cost||[]);
 const costs=[0,1,2].map(i=>steps.length&&steps.every(s=>Number.isFinite(s[i]))?steps.reduce((total,s)=>total+s[i],0):null);
 const held=visibleQty(card), gap=costs[0]==null||held==null?null:Math.max(0,costs[0]-held);
 return {costs,held,gap,steps,from,to};
}
function itemLinks(x){
 if(!x)return '';
 return `<div class="upgrade-actions">${kind(x)!=='b'?`<button type="button" class="btn" data-upgrade="${esc(x.id)}">${bi('Planear mejora','Plan upgrade')}</button>`:''}<button type="button" class="plain context-button" data-report-item="${esc(x.id)}">${bi('Reportar un dato','Report an issue')}</button></div>`;
}
function upgradeDetails(x,from,to){
 const plan=upgradePlan(x,from,to),[need,coins,other]=plan.costs,pending=bi('Por confirmar','Unconfirmed');
 const metric=(title,value,note='',cls='')=>`<div><small>${esc(title)}</small><b class="${cls}">${esc(value)}</b>${note?`<small>${esc(note)}</small>`:''}</div>`;
 const held=plan.held==null?pending:num(plan.held);
 const cardsNote=plan.gap==null?bi('Disponibles: ','Available: ')+held:plan.gap?bi('Te faltan ','Still need ')+num(plan.gap):bi('Cartas suficientes','Enough cards');
 const extra=x.resourceLabel?bi('Recurso especial','Special resource'):other>0?'Legacy':bi('Recurso adicional','Additional resource');
 const values=from?row(x,from).a:null, target=row(x,to).a, d=isD(x);
 const labels=d?Ds:Ps.slice(0,x.cat==='Battery'?9:5);
 const a=stat(x,from),b=stat(x,to);
 const lines=[...labels,'Total'].map((name,i)=>{
   const old=i===labels.length?a?.t:values?.[i], next=i===labels.length?b?.t:target?.[i];const change=next==null||old==null?null:+(next-old).toFixed(3);
   const lower=!d&&i===4;const tone=change==null||change===0?'':(lower?change<0:change>0)?'good':'negative';
   const fmt=n=>n==null?'—':lower?n.toLocaleString(language==='en'?'en':'es-MX',{minimumFractionDigits:2,maximumFractionDigits:3})+' s':num(n,3);
   return `<tr><td>${esc(legacyText(name))}</td><td>${fmt(old)}</td><td>${fmt(next)}</td><td class="${tone}">${change==null?'—':(change>0?'+':'')+fmt(change)}</td></tr>`;
 }).join('');
 const summary=from?`<div class="cost-grid">${metric(bi('Cartas necesarias','Cards needed'),need==null?pending:num(need),cardsNote,plan.gap===0?'good':'')}${metric(bi('Monedas','Coins'),coins==null?pending:num(coins))}${other!==0?metric(extra,other==null?pending:num(other)):''}</div>`:`<p class="hint">${bi('Registra el desbloqueo cuando tengas la carta en el juego.','Record the unlock once you own the card in the game.')}</p>`;
 const ready=from===0||plan.gap===0;
 return `${summary}<div class="upgrade-table"><table><thead><tr><th>${bi('Atributo','Stat')}</th><th>${bi('Actual','Current')}</th><th>${bi('Objetivo','Target')}</th><th>${bi('Cambio','Change')}</th></tr></thead><tbody>${lines}</tbody></table></div>
 ${!target||!b?`<p class="hint">${bi('La tabla muestra los atributos documentados. Los valores pendientes llevan un guion.','The table shows documented stats. A dash marks an unknown value.')}</p>`:''}
 <p class="hint">${from?bi('Al registrar una mejora ya realizada en el juego, PIT actualiza tu nivel y descuenta las cartas de este garaje. El saldo de la captura es histórico.','When you record an upgrade already made in the game, PIT updates this garage’s level and deducts its cards. The captured balance is historical.'):''}</p>
 <div class="actions"><button type="button" class="plain" data-open="${esc(x.id)}">${bi('Editar ficha','Edit card')}</button><button type="button" class="btn primary" data-apply-upgrade="${esc(x.id)}" ${ready?'':'disabled'}>${from?bi('Registrar mejora realizada','Record completed upgrade'):bi('Registrar desbloqueo','Record unlock')}</button></div>`;
}
function openUpgrade(id,target){
 const x=pick(id);if(!x||kind(x)==='b')return;
 const from=lv(x),cap=max(x)??99;
 if(from>=cap){modal(esc(nm(x)),`<p>${bi('Ya alcanzaste el nivel máximo.','You have reached the maximum level.')}</p>${itemLinksForFeedback(x)}`);return;}
 const upper=from===0?1:cap;const to=Number.isInteger(target)&&target>from&&target<=upper?target:from+1;
 upgradeView={id,from,to,slot:activeGarage};
 const candidates=seq(upper-from,from+1);
 modal(bi('Planear mejora','Plan upgrade'),`<div class="upgrade-panel"><div class="upgrade-heading"><strong translate="no">${esc(nm(x))}</strong><span>${esc(legacyText(edition(x)||slots[x.cat]||''))}</span></div>
 <div class="twocol">${field(bi('Nivel actual','Current level'),`<strong>${from||bi('Bloqueado','Locked')}</strong>`)}${field(bi('Nivel objetivo','Target level'),select('upgradeTarget',Object.fromEntries(candidates.map(n=>[n,bi('Nivel ','Level ')+n])),to,bi('Nivel objetivo','Target level')))}</div>
 <div id="upgradeQuote" class="upgrade-panel">${upgradeDetails(x,from,to)}</div>${itemLinksForFeedback(x)}</div>`);
}
function itemLinksForFeedback(x){return `<button type="button" class="plain context-button" data-report-item="${esc(x.id)}">${bi('Reportar un dato de esta ficha','Report data for this card')}</button>`;}
function applyUpgrade(id){
 const u=upgradeView,x=pick(id);
 if(!u||u.id!==id||u.slot!==activeGarage||!x||lv(x)!==u.from)return;
 const costs=upgradePlan(x,u.from,u.to);
 if(u.from>0&&costs.gap!==0)return openUpgrade(id,u.to);
 if(u.from>0)state.cards[id]=costs.held-costs.costs[0];
 state.levels[id]=u.to;upgradeView=null;complete(bi('Nivel registrado en tu garaje','Level recorded in your garage'));
}
