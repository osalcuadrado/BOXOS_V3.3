'use strict';
const uiName=()=>state.team||bi('Mi escudería','My team');
const textAttr=x=>esc(String(x??''));
function colors(selected){
 const names=bi(['Rojo','Turquesa','Azul','Violeta','Dorado'],['Red','Teal','Blue','Violet','Gold']);
 return `<fieldset><legend>${bi('Color de la escudería','Team color')}</legend><div class="color-options">${Object.entries(teamColors).map(([k,color],i)=>`<label title="${names[i]}"><input type="radio" name="color" value="${k}" aria-label="${names[i]}" ${selected===k?'checked':''}><span style="--swatch:${color}"></span></label>`).join('')}</div></fieldset>`;
}
function profileName(id){
 if(id===activeGarage)return state.team||state.name;
 try{const raw=JSON.parse(readLocal(id==='box'?profileBaseKey:profileBaseKey+'.'+id)||'{}');return raw.team||raw.name||(id==='box'?'Box OS':bi('Garaje','Garage'))}catch{return 'Box OS'}
}
function profilePanel(){
 const garages=['box',...garageList()];
 const form=`<form id="pitProfile" class="profile-card">${field(bi('Nombre de tu escudería','Team name'),`<input name="team" maxlength="32" value="${textAttr(state.team||'')}" placeholder="Box OS">`)}<div class="twocol">${field(bi('Nombre de piloto','Driver name'),`<input name="pilot" maxlength="28" required value="${textAttr(state.name)}">`)}${field(bi('Serie','Series'),select('profileSeries',Object.fromEntries(seq(12).map(i=>[i,i])),state.series,bi('Serie','Series')))}</div>${colors(state.theme||'red')}${action(bi('Guardar perfil','Save profile'))}</form>`;
 const switcher=garages.length>1?field(bi('Cambiar de garaje','Switch garage'),select('switchGarage',Object.fromEntries(garages.map(id=>[id,(id==='box'?'Box OS · ':'')+profileName(id)])),activeGarage,bi('Cambiar de garaje','Switch garage'))):'';
 modal(bi('Mi garaje','My garage'),`${form}<hr class="profile-separator"><div class="stack">${switcher}<button class="btn" data-community="create">${bi('Crear otro garaje','Create a garage')}</button><button class="plain" data-action="backup">${bi('Exportar o importar este garaje','Export or import this garage')}</button></div>`);
}
function createGaragePanel(){
 modal(bi('Crear mi garaje','Create my garage'),`<form id="pitNewGarage" class="profile-card">
 ${field(bi('Nombre de la escudería','Team name'),`<input name="team" maxlength="32" required autocomplete="off">`)}
 ${field(bi('Punto de partida','Starting inventory'),select('garageSeed',{blank:bi('Vacío, con piezas iniciales','Empty, with starter parts'),sample:bi('Copiar el garaje público de Box OS','Copy the public Box OS garage')},'blank',bi('Punto de partida','Starting inventory')))}
 ${colors('red')}<p class="hint">${bi('Este garaje se guarda en este navegador. Puedes pasarlo a otro dispositivo con un respaldo.','This garage is saved in this browser. Export a backup to take it to another device.')}</p>
 ${action(bi('Crear garaje','Create garage'))}</form>`);
}
function switchGarage(id){
 if(id!=='box'&&!garageList().includes(id))return;
 try{
  const raw=readLocal(id==='box'?profileBaseKey:profileBaseKey+'.'+id);
  if(!raw&&id!=='box')throw Error();
  const next=raw?verify(JSON.parse(raw)):defaults();
  localStorage.setItem(profileActiveKey,id);activeGarage=id;state=next;applyColors();readPrefs();startCompare('d');dlg.close();goTab('d');localizePage();
 }catch{toast(bi('No se pudo abrir ese garaje.','Could not open that garage.'));}
}
function createGarage(form){
 const team=form.elements.team.value.trim();if(!team)return;
 const id='g'+crypto.randomUUID(),existing=garageList();
 if(existing.length>=30)return toast(bi('Ya tienes 30 garajes en este navegador.','You already have 30 garages in this browser.'));
 const next={...defaults(),name:team.slice(0,28),team,start:form.elements.garageSeed.value,theme:form.elements.color.value,series:form.elements.garageSeed.value==='blank'?1:12};
 try{localStorage.setItem(profileBaseKey+'.'+id,JSON.stringify(next));localStorage.setItem(profileListKey,JSON.stringify([...existing,id]));}
 catch{toast(bi('No hay espacio para guardar el garaje.','There is no space to save this garage.'));return;}
 switchGarage(id);
}
function profileSummary(){
 const context=activeGarage==='box'?bi('Garaje de referencia de Box OS','Box OS reference garage'):esc(uiName());
 return `<div class="community-tools"><span><strong translate="no">${context}</strong></span>${state.series===12?`<button class="plain" data-action="rotation">${bi('Rotación de Serie 12','Series 12 rotation')}</button>`:''}<button class="plain" data-community="${activeGarage==='box'?'create':'profile'}">${activeGarage==='box'?bi('Crear mi garaje','Create my garage'):bi('Personalizar garaje','Customize garage')}</button></div>`;
}
function circuitPanel(t){
 const m=PIT_CIRCUITS[t.code];if(!m)return '';
 const title=bi('Trazado de referencia','Reference layout')+' · '+legacyText(t.name);
 return `<figure class="circuit-map"><svg viewBox="${esc(m.viewBox)}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><path class="track-bed" d="${esc(m.path)}"/><path class="track-path" d="${esc(m.path)}"/></svg>
 <figcaption><b>${esc(legacyText(t.name))}</b><span>${bi('Trazado de referencia','Reference layout')}</span>${m.variant?`<small>${esc(m.variant[language])}</small>`:''}<small><a target="_blank" rel="noopener noreferrer" href="${esc(m.source)}">Tomislav Bacinger</a> · <a target="_blank" rel="noopener" href="circuit-maps-license.txt">MIT</a></small></figcaption></figure>`;
}
function loadoutControls(){
 return `<div class="pane race-setups"><div class="between"><h3>${bi('Mis setups','My setups')}</h3><button class="btn" data-community="saveSetup">${ic('add',16)}${bi('Guardar un setup','Save a setup')}</button></div>
 ${(state.setups||[]).length?state.setups.map(s=>`<div class="saved-setup"><strong translate="no">${esc(s.name)}</strong><p>${esc(legacyText(DB.tracks[s.track].name))} · ${s.items.map(id=>pick(id)).filter(Boolean).map(x=>esc(legacyText(label(x)))).join(' · ')}</p><button class="plain" data-load-setup="${esc(s.id)}">${bi('Cargar prioridades y pista','Load priorities and track')}</button><button class="plain" data-remove-setup="${esc(s.id)}">${bi('Eliminar','Delete')}</button></div>`).join(''):`<p class="hint">${bi('Elige tus pilotos y piezas y guarda la combinación para un circuito.','Choose your drivers and parts and save the combination for a circuit.')}</p>`}</div>`;
}
function saveSetupPanel(){
 const best=winners(), drivers=owned('d'), parts=owned('p');
 function options(list,selected,id,title){return field(title,select(id,{'':bi('Sin asignar','Unassigned'),...Object.fromEntries(list.map(x=>[x.id,legacyText(label(x))+' · '+bi('Nv. ','Lv. ')+lv(x)]))},selected||'',title));}
 const driversFields=[0,1].map(i=>options(drivers,best.duo[i]?.id,'setupDriver'+i,bi('Piloto ','Driver ')+(i+1))).join('');
 const partFields=Object.keys(slots).map((slot,i)=>options(parts.filter(x=>x.cat===slot),best.car.find(x=>x.cat===slot)?.id,'setupPart'+i,legacyText(slots[slot]))).join('');
 modal(bi('Guardar un setup','Save a setup'),`<form id="pitSetup" class="setup-form">${field(bi('Nombre del setup','Setup name'),`<input name="title" maxlength="55" required>`)}${field(bi('Circuito','Circuit'),trackPicker('setupTrack',track,false))}<div class="twocol">${driversFields}${partFields}</div><p id="setupIssue" class="form-issue" role="status"></p>${action(bi('Guardar setup','Save setup'))}</form>`);
}
function storeSetup(form){
 const name=form.elements.title.value.trim(),ds=[0,1].map(i=>pick(form.elements['setupDriver'+i].value)).filter(Boolean);
 const ps=Object.keys(slots).map((_,i)=>form.elements['setupPart'+i].value).filter(Boolean);
 const items=[...ds.map(x=>x.id),...ps],target=Number(form.elements.setupTrack.value);
 const issue=$('#setupIssue');
 if(!name||!items.length){issue.textContent=bi('Escribe un nombre y selecciona un piloto o una pieza.','Enter a name and choose at least one driver or part.');return;}
 if(ds.length===2&&ds[0].n===ds[1].n){issue.textContent=bi('Selecciona dos pilotos distintos.','Choose two different drivers.');return;}
 if((state.setups||[]).length>=60){issue.textContent=bi('Has llegado a 60 setups. Elimina uno para guardar otro.','You have 60 setups. Delete one to save another.');return;}
 (state.setups??=[]).push({id:crypto.randomUUID(),name,items,track:target,prefs:raceSettings()});
 complete(bi('Setup guardado','Setup saved'));
}
