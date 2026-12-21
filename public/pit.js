
'use strict';
const $=q=>document.querySelector(q),app=$('#app'),dlg=$('#editor'),key='pit.boxos.2026.v1',
num=(x,d=2)=>x==null?'—':x.toLocaleString(language==='en'?'en':'es-MX',{maximumFractionDigits:d}),
esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
norm=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim(),
names={Common:'Común',Rare:'Raro',Epic:'Épico',Legendary:'Leyenda',Starter:'Inicial',Signature:'Signature',Picks:'Paddock Picks',Turbo:'Picks Turbo',Extra:'Especial'},
slots={FrontWing:'Alerón delantero',Brakes:'Frenos',Suspension:'Suspensión',RearWing:'Alerón trasero',Gearbox:'Caja de cambios',Engine:'Motor',Battery:'Batería'},
Ds=['Adelantamiento','Defensa','Clasificación','Salida','Neumáticos'],Ps=['Velocidad','Curvas','Unidad de potencia','Clasificación','Tiempo de pits (s)','Modo OT','Impacto','Duración','Recarga'],Bs=['Adelantamiento','Defensa','Salida','Neumáticos','Velocidad','Curvas','Unidad de potencia','Pits','Impacto','Duración','Recarga'],
icons={garage:'M3 21V8l9-5 9 5v13M7 21V10h10v11M7 14h10M7 18h10',compare:'M3 5h8v14H3zM15 5h6v14h-6zM7 9v6M18 11v4',race:'M3 18a10 10 0 1 1 18 0H3ZM12 15l5-6M6 13h1M8 8l1 1M12 6v1',track:'M4 22V4c5-5 11 5 16 0v11c-6 5-11-5-16 0M4 9c5-5 11 5 16 0M10 3v11M15 5v10',backup:'M4 15v5h16v-5M12 3v12m-4-4 4 4 4-4',upload:'M4 15v5h16v-5M12 15V3M8 7l4-4 4 4',search:'M18 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM16 16l5 5',close:'m6 6 12 12M6 18 18 6',add:'M12 4v16M4 12h16',edit:'m4 15 12-12 5 5L9 20l-6 1zM13 6l5 5',parts:'M9 4a6 6 0 0 0-5 8L2 16l5 5 4-3a6 6 0 0 0 8-7l-4 3-4-4 3-5z',bolt:'M13 2 4 14h7l-1 8 10-13h-8z',hat:'M3 17a9 9 0 0 1 12-13q7 3 6 14l-12 3-6-4ZM21 10H11l2 5 8-1',star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',coin:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-6-3h-4a3 3 0 1 0 0 6h4',down:'m6 9 6 6 6-6',fine:'m4 13 5 5L20 6',info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5M12 7v.5',filter:'M3 6h18M6 12h12m-9 6h6',sign:'M2 17C20-3 9-1 7 11s7-7 7 2 4-4 5 0h3M3 20h17'},
ic=(k,s=19)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const sections={garage:'Garaje',compare:'Comparar',race:'Ingeniería',track:'Estrategia'};
names.Unknown='Rareza por confirmar';
const stock=[...DB.drivers,...DB.parts,...registeredBoosts(),...ACTUALIZACION.cards.map(registeredCard)];
let defaults=()=>({schema:'pit-os/1',levels:{},cards:{},mods:{},custom:[],name:'Os',series:12,settings:{},boosts:{},theme:'red',team:'',start:'sample',setups:[]}),state=defaults(),offline=false;

const all=()=>stock.concat(state.custom),pick=id=>all().find(x=>x.id===id),kind=x=>!x.cat?'b':x.cat==='Driver'?'d':'p',lv=x=>state.levels[x.id]??(state.start==='blank'?(x.r==='Starter'?x.l||1:0):capturedCarParts.get(x.id)?.level??REGISTRO.inventory.levels[x.id]??x.l??0),qty=x=>state.cards[x.id]??(state.start==='blank'?0:capturedCarParts.get(x.id)?.cards??REGISTRO.inventory.cards[x.id]??x.q??0),
row=(x,l=lv(x))=>l==='photo'&&x.photo?{a:x.photo.a,t:sum(x.photo.a)}:{...x.v?.[l],...state.mods[x.id]?.[l]},max=x=>x.extra?(x.cap??null):Object.keys(x.v||{}).length,
boost=x=>!!state.boosts[x.id],stat=(x,l=lv(x),gp=false)=>{let data=row(x,l),a=data.a,t=statTotal(x,a);if(t==null)return null;
if(!gp)return {...data,t};let b=a.map((v,i)=>v==null||kind(x)==='p'&&i===4?v:Math.round(v*1.1));return {...data,a:b,t:statTotal(x,b),ts:null}},
sum=a=>a.reduce((n,v)=>n+v,0),isD=x=>kind(x)==='d',seq=(n,m=1)=>Array.from({length:n},(_,i)=>i+m),
levels=x=>x.extra?[...new Set([1,lv(x),...Object.keys(x.v||{}).map(Number),...Object.keys(state.mods[x.id]||{}).map(Number)])].filter(Boolean).sort((a,b)=>a-b):seq(max(x)),
nm=x=>x.n==='Hulkenberg'?'Hülkenberg':x.n==='Perez'?'Pérez':x.n,
edition=x=>isD(x)&&x.r==='Rare'?'Poco común':names[x.r],
label=x=>`${nm(x)} · ${edition(x)||'Boost'}`,tag=x=>`<span class="tag ${x.r}">${edition(x)}</span>`,
visibleQty=x=>state.cards[x.id]??(state.start!=='blank'&&x.q===null&&!capturedCarParts.has(x.id)&&REGISTRO.inventory.cards[x.id]==null?null:qty(x)),
obj=a=>a&&typeof a==='object'&&!Array.isArray(a),safeint=(n,k=1e14)=>Number.isSafeInteger(n)&&n>=0&&n<=k;
function verify(o){
 const fail=()=>{throw Error('El archivo no es un respaldo válido de PIT.')};
 if(o?.schema!=='pit-os/1'||!['levels','cards','mods','settings','boosts'].every(k=>obj(o[k]))||!Array.isArray(o.custom)||typeof o.name!=='string'||!safeint(o.series,12)||o.series<1||!validCommunityProfile(o))fail();
 const ids=new Map(stock.map(x=>[x.id,x]));
 for(let x of o.custom){
 if(!obj(x)||Object.keys(x).some(k=>!['id','n','r','cat','l','v','a','extra'].includes(k))||!/^u[a-z0-9]{4,34}$/.test(x.id)||ids.has(x.id)||typeof x.n!=='string'||!x.n.trim()||x.n.length>60||x.extra!==true||x.l!==0)fail();
 if(x.cat){if(!['Driver',...Object.keys(slots)].includes(x.cat)||!Object.hasOwn(names,x.r)||!obj(x.v)||Object.keys(x.v).length)fail()}
 else if(!Array.isArray(x.a)||x.a.length!==11||!x.a.every(v=>safeint(v,999)))fail();
 ids.set(x.id,x)}
 for(let list of ['levels','cards','mods','boosts'])for(let [id,v] of Object.entries(o[list])){
 let x=ids.get(id);if(!x)fail();
 if(list==='levels'&&!safeint(v,x.extra?99:Object.keys(x.v||{}).length))fail();
 if(list==='cards'&&!safeint(v,99999999))fail();
 if(list==='boosts'&&typeof v!=='boolean')fail();
 if(list==='mods'){
 if(!obj(v)||!x.extra)fail();
 for(let [l,z] of Object.entries(v)){
 if(!/^[1-9]\d?$/.test(l)||!obj(z)||!x.cat||Object.keys(z).some(k=>!['a','t','ts','cost'].includes(k)))fail();
 if(z.a!=null&&(!Array.isArray(z.a)||z.a.length!==(x.cat==='Driver'?5:9)||!z.a.every(v=>v==null||Number.isFinite(v)&&v>=0&&v<=9999)))fail();
 if(z.cost!=null&&(!Array.isArray(z.cost)||z.cost.length!==3||z.cost.some(v=>v!=null&&!safeint(v))))fail();
 if([z.t,z.ts].some(v=>v!=null&&(!Number.isFinite(v)||v<0)))fail()
 }}}
 return o
}
try{let raw=localStorage.getItem(currentStorageKey());if(raw)state=verify(JSON.parse(raw))}catch{offline=true}
function save(){try{localStorage.setItem(currentStorageKey(),JSON.stringify(state));offline=false}catch{offline=true;toast('Sin almacenamiento disponible. Exporta un respaldo antes de salir.')}}
let timing,previewSrc='';
function clearPhoto(){if(previewSrc) URL.revokeObjectURL(previewSrc);previewSrc=''}
dlg.addEventListener('close',clearPhoto);
function toast(t){clearTimeout(timing);let el=$('#toast');el.textContent=legacyText(t);el.classList.add('active');timing=setTimeout(()=>el.classList.remove('active'),3300)}
function opt(val,text,current){return `<option value="${esc(val)}" ${String(current)===String(val)?'selected':''}>${esc(text)}</option>`}
function select(id,options,value,aria,more=''){return `<select id="${id}" aria-label="${esc(aria)}" ${more}>${Object.entries(options).map(([k,v])=>opt(k,v,value)).join('')}</select>`}
function inp(id,v='',min=0,max=99999999,step=1,more=''){return `<input id="${id}" inputmode="${step===1?'numeric':'decimal'}" type="number" min="${min}" max="${max}" step="${step}" value="${v??''}" placeholder="—" ${more}>`}
function helmetBase(x,sz=43,ov){
 let n=nm(x),hash=[...n].reduce((s,c)=>s+c.charCodeAt(0),0),[a,b]=ov||({Verstappen:['#fff3d7','#f94522'],Hamilton:['#f7f028','#7423cc'],Leclerc:['#ff3039','#faf6ee'],Russell:['#3ef4ee','#1b3766'],Norris:['#d4f629','#0e1221'],Piastri:['#ff8e16','#49cef7'],Lawson:['#86e96d','#fcfff0'],Senna:['#e8ef29','#21b570']})[x.n]||[['#f76524','#131d3a'],['#4f67f3','#feeb43'],['#fbeecf','#0ab79e'],['#bd74ff','#e7ddff'],['#fa4354','#fcda5c'],['#7be1ff','#0a5bda']][hash%6];
 return `<svg width="${sz}" height="${sz}" viewBox="0 0 64 58" aria-hidden="true"><path fill="#080b10" stroke="#020305" stroke-width="2" d="M4 34C2 9 27 0 43 9Q58 16 59 38L62 44 48 53 13 54Z"/><path d="M4 36C-1 4 43-7 55 20L26 25 32 38 45 39 58 34 60 44 46 51 12 51Z" fill="${a}"/><path fill="${b}" d="M5 25Q20 4 47 12L53 18Q32 12 22 31L28 44 53 38 44 46 14 48 3 37Z"/><path fill="#03070e" d="M7 34 23 21 16 33 22 42 14 42ZM33 24l23-4 3 13-25 5-7-9Z"/><path d="M30 26 55 22 56 26 40 30Z" fill="#637189"/><path fill="#fff" opacity=".8" d="M9 18Q17 5 38 8L25 10ZM34 25 53 22 40 25ZM33 41l26-6-8 4Z"/><circle fill="#101423" stroke="#cdd1d4" cx="26" cy="29" r="3"/></svg>`
}

const teamOf={Verstappen:['RBR','#3671c6','#ffd23f','VER'],Hadjar:['RBR','#3671c6','#ffd23f','HAD'],Hamilton:['FER','#e8002d','#fff200','HAM'],Leclerc:['FER','#e8002d','#fff200','LEC'],Russell:['MER','#27f4d2','#0b1b2e','RUS'],Antonelli:['MER','#27f4d2','#0b1b2e','ANT'],Norris:['MCL','#ff8000','#0b1b2e','NOR'],Piastri:['MCL','#ff8000','#0b1b2e','PIA'],Alonso:['AMR','#229971','#cedc00','ALO'],Stroll:['AMR','#229971','#cedc00','STR'],Gasly:['ALP','#ff87bc','#0090ff','GAS'],Colapinto:['ALP','#ff87bc','#0090ff','COL'],Albon:['WIL','#64c4ff','#0b1b2e','ALB'],Sainz:['WIL','#64c4ff','#0b1b2e','SAI'],Lawson:['RB','#6692ff','#ffffff','LAW'],Lindblad:['RB','#6692ff','#ffffff','LIN'],Hulkenberg:['AUD','#c8ff00','#111111','HUL'],Bortoleto:['AUD','#c8ff00','#111111','BOR'],Ocon:['HAA','#b6babd','#e8002d','OCO'],Bearman:['HAA','#b6babd','#e8002d','BEA'],Bottas:['CAD','#9aa3b2','#ffffff','BOT'],'Rafael Câmara':['HAA','#b6babd','#e8002d','CAM'],Perez:['CAD','#9aa3b2','#ffffff','PER']};
function helmet(x,sz=43){
 let t=teamOf[x.n]||teamOf[String(x.n).split(' ').pop()],legend=!t&&x.r==='Legendary',c=t?t[1]:legend?'#d8b04a':'#8a8f9c',b=t?t[2]:legend?'#2a1f08':'#1b1d24';
 let ph=driverPhotos()[driverPhotoKey(x)]||driverCardPortrait(x)||driverPhotos()[x.n]||window.communityPhotos[slugName(x.n)];
 if(ph)return `<span class="portrait portrait-photo ${legend?'legend':''}" style="--c:${c};width:${sz}px;height:${sz}px" translate="no"><img src="${esc(ph)}" alt="${esc(nm(x))}"></span>`;
 return `<span class="portrait ${legend?'legend':''}" style="--c:${c};width:${sz}px;height:${sz}px" translate="no">${helmetBase(x,Math.round(sz*.8),[c,b])}</span>`;
}
const boostHue=['#ff5a5f','#4f8cff','#2bd9a0','#ffb020','#ff7a1a','#b86bff','#ff4fa3','#3ad1ff','#f5e34b','#7be04f','#9aa3b2'];
function boostBadge(x,sz=38){
 let a=x.a||[],m=Math.max(...a,0),i=Math.max(0,a.indexOf(m)),c=boostHue[i%boostHue.length];
 return `<span class="bbadge" style="--c:${c};width:${sz}px;height:${sz}px" title="${esc(Bs[i]||'')}">${ic('bolt',Math.round(sz*.46))}<b>+${m}</b></span>`;
}

const photoKey='pit-driver-photos';
const slugName=n=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40);
window.communityPhotos=window.communityPhotos||{};
const driverPhotoKey=x=>'card:'+x.id;
function driverPhotos(){try{return JSON.parse(localStorage.getItem(photoKey)||'{}')||{}}catch{return {}}}
function setDriverPhoto(name,url){let m=driverPhotos();if(url)m[name]=url;else delete m[name];try{localStorage.setItem(photoKey,JSON.stringify(m));return true}catch{return false}}
function photoPicker(x){
 if(!isD(x))return '';
 let photos=driverPhotos(),cardKey=driverPhotoKey(x),clearKey=photos[cardKey]?cardKey:!driverCardPortrait(x)&&photos[x.n]?x.n:null;
 return `<section class="cardEvidence photoPicker"><strong>Foto de ${esc(nm(x))}</strong><div class="pickRow">${helmet(x,64)}<div><input type="file" id="drvPhoto" data-name="${esc(cardKey)}" accept="image/png,image/jpeg,image/webp" aria-label="Elegir foto del piloto">${clearKey?'<button type="button" class="plain" id="drvPhotoClear" data-name="'+esc(clearKey)+'">Quitar foto</button>':''}</div></div><p class="hint">${bi('La foto personalizada se aplica solo a esta edición del piloto.','The custom photo applies only to this driver edition.')}</p>${window.pitIsAdmin?.()?`<div class="pickRow adminPick"><div><strong>Foto para toda la comunidad</strong><input type="file" id="adminPhoto" data-name="${esc(x.n)}" accept="image/png,image/jpeg,image/webp"><button type="button" class="plain" id="adminPhotoClear" data-name="${esc(x.n)}">Quitar foto común</button></div></div>`:''}</section>`;
}
function resetGarage(){
 let z=defaults();z.start='blank';z.series=1;z.name=state.name;z.team=state.team;z.theme=state.theme;
 for(let x of stock){z.levels[x.id]=0;z.cards[x.id]=0}
 state=z;save();readPrefs();startCompare('d');dlg.close();goTab('d');toast('Garaje restablecido: todo en 0 o bloqueado');
}
document.addEventListener('click',e=>{
 let t=e.target.closest('button');if(!t)return;
 if(t.id==='resetAsk'){t.id='resetGo';t.textContent='Confirmar: borrar niveles y cartas';t.classList.add('primary');return}
 if(t.id==='resetGo'){resetGarage();return}
 if(t.id==='drvPhotoClear'){setDriverPhoto(t.dataset.name,null);if(editing)edit(editing);show(null,false)}
});
document.addEventListener('change',e=>{
 let t=e.target;if(t.id!=='drvPhoto'||!t.files?.[0])return;
 let name=t.dataset.name,f=t.files[0],img=new Image(),u=URL.createObjectURL(f);
 img.onload=()=>{let s=Math.min(img.width,img.height),c=document.createElement('canvas');c.width=c.height=160;
  c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,160,160);
  URL.revokeObjectURL(u);
  if(!setDriverPhoto(name,c.toDataURL('image/jpeg',.82)))toast('No hay espacio para guardar la foto');
  else{toast('Foto guardada');if(editing)edit(editing);show(null,false)}};
 img.onerror=()=>{URL.revokeObjectURL(u);toast('No se pudo leer esa imagen')};img.src=u;
});
let view='garage',tab='d',rar='',search='',mine=false,sort='series',desc=false,comp=['d0','d1'],cl=[1,1],plus=[false,false],ct='d',raceD=[...s12DriverStats],raceP=[...s12CarStats],track=s12First,aiKey='Series 12',gpPolicy='any',available=false,editing=null;
let racePreset='rotation';
const carAttributes=[0,1,2,3];
let personalCarOrder=null, useCarOrder=false;
function owned(k){return all().filter(x=>kind(x)===k&&lv(x)>0&&stat(x))}
function rank(k){return owned(k).sort((a,b)=>stat(b).t-stat(a).t)}
function startCompare(k){
 ct=k;let top=rank(k);if(!top.length)top=stock.filter(x=>kind(x)===k&&!x.extra);
 let x=k==='d'?top.find(y=>y.n==='Verstappen'&&y.r==='Epic')||top[0]:top[0],y=top.find(y=>y!==x&&(k==='d'||y.cat===x.cat))||x;
 comp=[x.id,y.id];cl=[lv(x)||1,lv(y)||1];plus=[false,false]
}
function nav(){
 $('#nav').innerHTML=Object.entries(sections).map(([k,v])=>`<button data-go="${k}" ${view===k?'aria-current="page"':''}>${ic(k)}${v}</button>`).join('');
 $('#backup').innerHTML=ic('backup')+'<span>Respaldo</span>';$('#profile').textContent=state.name.slice(0,2).toUpperCase()
}
function show(go,reset=true){if(go)view=go;nav();app.innerHTML=({garage,compare,race,track:strategy})[view]();count();if(reset)window.scrollTo(0,0)}
function hero(){
 return `<section class="hero"><div class="gridbg"></div><div class="ghost">${String(state.series).padStart(2,'0')}</div><img src="car.svg" alt="" class="car"><div class="heroInfo">
 <div class="eyebrow"><span class="redline"></span>TEMPORADA 2026 <i></i> SERIE ${state.series}</div><h1 translate="no">${esc(uiName())}</h1>
 <div class="summary">${[['d','Pilotos',all().filter(x=>isD(x)&&lv(x)).length],['p','Piezas',all().filter(x=>kind(x)==='p'&&x.r!=='Starter'&&lv(x)>0).length],['b','Boosts',all().filter(x=>kind(x)==='b'&&qty(x)>0).length]].map(([k,t,n])=>`<button data-tab="${k}" aria-label="Ver ${t}"><b>${n}</b>${t}</button>`).join('')}</div></div></section>`
}
function garage(){
 const d=tab==='d',p=tab==='p';let groups=d?Object.fromEntries(['Signature','Epic','Legendary','Rare','Common','Picks','Turbo','Extra'].map(k=>[k,edition({cat:'Driver',r:k})])):p?slots:{};
 return `${hero()}${profileSummary()}${offline?'<p class="caution">Los cambios podrían perderse. Exporta un respaldo.</p>':''}
 <div class="tabs">${[['d','hat','Pilotos'],['p','parts','Piezas'],['b','bolt','Boosts']].map(([k,i,t])=>`<button data-tab="${k}" class="${tab===k?'active':''}">${ic(i)}${t}</button>`).join('')}
 <button class="btn primary add" data-action="${d?'signature':'new'}">${ic('add')}${d?'Signature':p?'Pieza':'Boost'}</button></div>
 <div class="filters"><label class="search">${ic('search')}<input type="search" id="search" placeholder="Buscar…" aria-label="Buscar" value="${esc(search)}"></label>
 ${tab==='b'?'':select('rar',{'':d?'Colección':'Tipo de pieza',...groups},rar,'Filtrar catálogo')}
 <label class="mine"><input type="checkbox" id="mine" ${mine?'checked':''}>En garaje</label>
 <div class="spacer"></div>${tab==='b'?'':`<button class="plain sm sortSeries ${sort==='series'?'on':''}" data-sort="series" aria-pressed="${sort==='series'}">${ic('down',16)}${bi('Por serie','By series')}</button>`}${d?`<button class="plain sm" data-action="new">${ic('add',16)}Otro piloto</button>`:''}
 <button class="plain sm" data-action="registro">Registro del 15 dic</button><span id="numRows" class="muted"></span></div>
 ${tab==='b'?`<p class="hint">En el garaje tienes <span id="registeredUnits">${num(stockSummary().total)}</span> unidades de los ${REGISTRO.boosts.length} refuerzos del registro.</p>`:''}<div id="roster">${table()}</div>`
}
const shortD=['Adel.','Def.','Clasif.','Salida','Neum.'],shortP=['Vel.','Curvas','UP','Clasif.','Pits'];
function table(){
 let d=tab==='d',p=tab==='p',b=tab==='b',fields=d?shortD:shortP;
 let list=all().filter(x=>kind(x)===tab&&(!rar||(rar==='actualizacion'?!!x.sources:rar===(d?x.r:x.cat)))&&(!mine||(b?qty(x):lv(x)))&&matchGarageSearch(x,b,search));
 let sr=x=>x.s>0?x.s:(x.r==='Legendary'?101:100),score=x=>sort==='series'?sr(x)*1000-(b?0:(catalogStat(x)?.t||0)):sort==='name'?nm(x):sort==='level'?lv(x):sort==='qty'?qty(x):b?sum(x.a):sort==='t'?catalogStat(x)?.t:catalogStat(x)?.a[+sort];
 list.sort((a,b)=>{let x=score(a),y=score(b);return x==null&&y==null?0:x==null?1:y==null?-1:(desc?-1:1)*(typeof x==='string'?x.localeCompare(y):x-y)});
 let head=(s,t,title=t)=>`<th><button title="${title}" data-sort="${s}" class="${sort===s?'sorted':''}">${t}${s===sort?`<span class="${desc?'':'flip'}">${ic('down',14)}</span>`:''}</button></th>`;
 let lastG=null,grp=sort==='series'&&!b,cnt={};if(grp)for(let y of list){let k=sr(y);cnt[k]=(cnt[k]||0)+1}
 let cells=list.map(x=>{
 let v=b?null:catalogStat(x),l=lv(x),q=visibleQty(x);
 let gh='';if(grp){let k=sr(x);if(k!==lastG){lastG=k;gh=`<tr class="seriesRow"><td colspan="9"><div class="sr"><b>${k<100?bi('Serie '+k,'Series '+k):k===100?bi('Ediciones especiales','Special editions'):bi('Leyendas','Legends')}</b><small>${k<100?bi('se desbloquea en la Serie '+k,'unlocks in Series '+k):bi('fuera de la progresión por series','outside the series progression')} · ${cnt[k]}</small></div></td></tr>`}}
 return gh+`<tr data-id="${x.id}" class="${(b?!q:!l)?'locked':''}">
 <td><button class="identity" data-open="${x.id}">${d?helmet(x):(b?boostBadge(x):`<span class="sq">${ic('parts',23)}</span>`)}<span><strong ${x.cat?'translate="no"':''}>${esc(nm(x))}</strong><span class="sub">${b?esc(x.group||'Boost'):tag(x)}${p?' '+slots[x.cat]:''}${x.s>0&&!b?' · S'+x.s:''}</span></span></button></td>
 ${!b?`<td class="lvl"><button class="step" aria-label="Bajar nivel de ${esc(label(x))}" data-step="-1" ${l===0||x.extra||x.r==='Starter'?'disabled':''}>−</button><button data-open="${x.id}" class="val ${l?'':'isLocked'}" title="Editar nivel">${l||'Sin desbloquear'}</button><button class="step" aria-label="Subir nivel de ${esc(label(x))}" data-upgrade="${x.id}" ${l===max(x)?'disabled':''}>+</button></td>`:''}
 <td class="q"><input type="number" min="0" max="99999999" aria-label="Cantidad de ${esc(label(x))}" inputmode="numeric" placeholder="—" value="${q??''}" data-count="${x.id}"></td>
 ${b?`<td class="booststats">${x.a.map((n,i)=>n?`<span>${Bs[i]} <b>+${n}</b></span>`:'').join('')}</td>`:!l?`<td class="unknown hiddenStats" colspan="5"><span>${bi('Estadísticas ocultas hasta desbloquear','Stats hidden until unlocked')}</span></td>`:!v?`<td class="unknown" colspan="5"><button data-open="${x.id}">${x.sources?'Ver ficha · datos pendientes':x.extra?'Registrar estadísticas':'Sin desbloquear'}</button></td>`:v.a.slice(0,5).map((n,i)=>`<td class="stat"><small>${fields[i]}</small>${p&&i===4?n.toFixed(2):num(n)}</td>`).join('')}
 <td class="total"><small>Total</small>${!b&&!l?'—':num(b?sum(x.a):v?.t)}</td><td class="edit"><button title="Editar ficha" aria-label="Editar ${esc(nm(x))}" data-open="${x.id}">${ic('edit',17)}</button></td></tr>`
 }).join('');
 return `<div data-length="${list.length}" class="roster">${list.length?`<table><thead><tr>${head('name',d?'Piloto':p?'Componente':'Boost')}${b?'':head('level','Nivel')}${head('qty',b?'Cantidad':'Cartas')}${b?'<th>Bonificaciones</th>':fields.map((t,i)=>head(i+'',t,(d?Ds:Ps)[i])).join('')}${head('t','Total')}<th></th></tr></thead><tbody>${cells}</tbody></table>`:`<div class="empty">Sin resultados para estos filtros. <button class="plain" data-tab="${tab}">Ver todo</button></div>`}</div>`
}
function comparisonLevel(x) {
  if (lv(x)) return lv(x);
  if (x.photo) return 'photo';
  return x.referenceLevel || levels(x).find(level=>stat(x,level)) || 1;
}
function catalogStat(x) {
  return stat(x, !lv(x) && x.sources ? comparisonLevel(x) : lv(x));
}
function sourceLinks(x) {
  return (x.sources || []).map(key=>{
    const s=ACTUALIZACION.sources[key];
    return `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>`;
  }).join(' · ');
}
function evidencePanel(x) {
  if (!x.sources) return '';
  const meta=[x.s?'Serie '+x.s+' o superior':null,x.tier,x.cap?'Nivel máximo '+x.cap:null].filter(Boolean);
  let detail='';
  if (x.photo) {
    detail=`<h3>Atributos de referencia</h3>${statsbox(x,'photo')}`;
  } else if (x.captureFile) {
    const need=x.v[x.l].cost[0];
    detail='';
  } else if (x.referenceLevel) {
    detail=`<p class="hint">Atributos documentados al nivel ${x.referenceLevel}.</p>`;
  } else if (x.v?.[1]) {
    detail='<p class="hint">PitWall Companion documenta los cinco atributos de nivel 1.</p>';
  } else {
    detail='<p class="hint">Estadísticas por nivel y costos de mejora pendientes de verificación.</p>';
  }
  return `<section class="cardEvidence"><strong>${esc(meta.join(' · '))}</strong>${detail}<p class="sourceLinks">${sourceLinks(x)}</p></section>`;
}
function count(){if($('#numRows'))$('#numRows').textContent=$('[data-length]').dataset.length+' fichas'}
function refill(){if($('#roster')){$('#roster').innerHTML=table();count()}}


function modal(title,html,k='BOX OS · 2026'){
 dlg.innerHTML=`<div class="popup"><div class="popheader"><div><div class="eyebrow">${k}</div><h2 id="dlgTitle">${title}</h2></div><button data-action="close" class="sq" aria-label="Cerrar">${ic('close')}</button></div>${html}</div>`;
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0
}
function action(text='Guardar',other=''){return `<div class="actions">${other}<button type="submit" class="btn primary">${text}</button></div>`}
function field(t,html){return `<label class="field">${t}${html}</label>`}
function statsbox(x,l){let v=stat(x,l);if(!v)return `<p class="hint">Faltan estadísticas de este nivel.</p>`;
 return `<div class="numbers">${v.a.slice(0,isD(x)?5:x.cat==='Battery'?9:5).map((v,i)=>`<div><small>${[...(isD(x)?shortD:shortP),'OT','Impacto','Dur.','Recarga'][i]}</small><b>${num(v)}</b></div>`).join('')}<div><small>Total</small><b>${v.t}</b></div><div><small>TS</small><b>${num(v.ts)}</b></div></div>`}
function costText(x,l,cards=qty(x)){
 if(l==='photo')return 'Costo pendiente hasta confirmar el nivel';if(!l)return 'Sin desbloquear';if(l===max(x))return 'Nivel máximo';
 const c=row(x,l).cost;if(!c?.some(value=>value!=null))return `Costo pendiente para Nv. ${l} a ${l+1}`;
 const missing=c?.[0]==null?null:Math.max(0,c[0]-cards);
 return `<b>Nv. ${l} a ${l+1}</b> &nbsp;·&nbsp; ${num(c?.[0])} cartas &nbsp;·&nbsp; ${c?.[1]==null?'monedas por confirmar':num(c[1])+' monedas'}${c?.[2]?' · '+num(c[2])+' '+esc(x.resourceLabel||'Legacy'):''}${missing==null?'':`<br>${missing?'Faltan '+num(missing)+' cartas':'Cartas suficientes'}`}`
}
function nextInfo(x,l,qtyVal){
 let n=stat(x,l+1),v=stat(x,l);
 return `<div class="cost">${costText(x,l,qtyVal)}${n&&v?`<p>${(isD(x)?Ds:Ps).map((t,i)=>{if(n.a[i]==null||v.a[i]==null)return '';let diff=+(n.a[i]-v.a[i]).toFixed(3);return diff?t+' '+(diff>0?'+':'')+diff:''}).filter(Boolean).join(' · ')}</p>`:''}</div>`
}
function edit(id,lev){
 let x=pick(id);editing=id;
 if(!x)return;
 if(kind(x)==='b')return boostForm(x);
 if(x.extra)return extraForm(x,lev??(lv(x)||x.referenceLevel||1));
 let l=lv(x);
 modal(esc(nm(x)),`<form id="baseForm">${itemLinks(x)}<div class="twocol">${field('Nivel en el garaje',select('el',Object.fromEntries(seq(max(x)+1,0).map(n=>[n,n?'Nivel '+n:'Bloqueado'])),l,'Nivel'))}${field('Cartas disponibles',inp('eq',qty(x),0,99999999,1,'required'))}</div>
 <div id="baseStats">${baseStats(x,l,qty(x))}</div>
 ${isD(x)?`<label class="mine"><input type="checkbox" id="bonus" ${boost(x)?'checked':''}> Aplicar +10 % en Ingeniería</label>`:''}
 ${x.old?`<p class="caution">Data Input marca ${names[x.old]}. Aquí se usa ${names[x.r]} de ComponentStats para los atributos y costos.</p>`:''}
 <p class="hint">Fuente · TR The Flash · ${isD(x)?'DriverStats':'ComponentStats'} · filas ${x.src}–${x.src+max(x)-1}. El nivel y las cartas se actualizan por separado.</p>
 ${action('Guardar',`<button type="button" class="plain" data-versus="${id}">${ic('compare')} Comparar</button>`)}</form>`,edition(x)+' · '+(slots[x.cat]||'Piloto')+(x.s?' · S'+x.s:''))
}
function baseStats(x,l,q){
 let left=seq(max(x)-l,l).map(n=>row(x,n).cost);
 return (l?statsbox(x,l):'')+nextInfo(x,l,q)+(l&&left.length?`<p class="hint">Al máximo · ${num(sum(left.map(a=>a[1])))} monedas y ${num(Math.max(0,sum(left.map(a=>a[0]))-q))} cartas adicionales${left[0][2]?' · '+num(sum(left.map(a=>a[2])))+' Legacy':''}.</p>`:'')
}
function extraForm(x,l){
 let v=row(x,l),d=isD(x),s=x.r==='Signature',list=(d?Ds:Ps).slice(0,d?5:x.cat==='Battery'?9:5);
 modal(s?esc(nm(x))+' · Signature':esc(nm(x)),`<form id="extraForm">${itemLinks(x)}
 <div class="twocol">${field(s?'Piloto':'Ficha',s?select('sig',Object.fromEntries(all().filter(t=>t.r==='Signature').map(t=>[t.id,nm(t)])),x.id,'Piloto Signature'):`<strong>${esc(label(x))}</strong>`)}${field('Nivel de la ficha',inp('el',l,1,Math.max(x.cap||99,lv(x)),1,'required'))}</div>
 ${evidencePanel(x)}${photoPicker(x)}
 <div id="levelFields">${extraFields(x,l,list)}</div>
 <label class="mine"><input type="checkbox" id="equip" ${lv(x)===l||(!lv(x)&&!x.sources)?'checked':''}> Usar este nivel en el garaje</label>
 <div class="twocol">${field('Cartas que tienes',inp('eq',visibleQty(x),0,99999999,1,x.q===null?'':'required'))}${d?`<label class="mine"><input type="checkbox" id="bonus" ${boost(x)?'checked':''}>+10 % en Ingeniería</label>`:''}</div>
 <p class="hint" id="cardProgress">${cardProgress(l,lv(x),v.cost?.[0],visibleQty(x))}</p>
 ${lv(x)?`<button type="button" class="plain" data-lock="${x.id}">Quitar del garaje y conservar la ficha</button>`:''}
 ${action('Guardar ficha',(stat(x,comparisonLevel(x))||x.sources)?`<button type="button" class="plain" data-versus="${x.id}">Comparar</button>`:'')}</form>`,(x.sources?'CATÁLOGO · DIC 2026':'REGISTRO MANUAL'))
}
function cardProgress(level,ownedLevel,need,held){
 if(!ownedLevel||level!==ownedLevel||need==null||held==null)return '';
 const remaining=Math.max(0,need-held);
 return remaining?'Faltan '+num(remaining)+' cartas para subir al nivel '+(level+1)+'.':'Tienes las cartas necesarias para subir al nivel '+(level+1)+'.';
}
function extraFields(x,l,list){
 let v=row(x,l),d=isD(x);list=list||(d?Ds:Ps).slice(0,d?5:x.cat==='Battery'?9:5);
 let regs=[...new Set([...Object.keys(x.v||{}),...Object.keys(state.mods[x.id]||{})])].sort((a,b)=>Number(a)-Number(b));
 return `<p class="hint">${regs.length?'Niveles registrados · '+regs.join(', '):'Copia los valores sin bonificaciones. Deja en blanco cualquier dato desconocido.'}</p>
 <div class="twocol statsFields">${list.map((h,i)=>field(h,inp('a'+i,v.a?.[i],0,9999,!d&&i===4?.001:1))).join('')}${field('Team Score opcional',inp('ts',v.ts,0,99999,.001))}</div>
 ${l===max(x)?'<p class="hint">Nivel máximo</p>':`<section class="cost"><strong>Mejora del nivel ${l} al ${l+1}</strong><div class="twocol">${field('Cartas requeridas',inp('need',v.cost?.[0],0,99999999))}${field('Costo en monedas',inp('price',v.cost?.[1],0,1e14))}</div>${field('Costo adicional, si aplica',inp('legacy',v.cost?.[2],0,1e14))}</section>`}
 <p class="hint">Cada nivel se guarda por separado. En baterías, las barras de impacto, duración y recarga pueden quedar pendientes. Guarda antes de cambiar de piloto o nivel.</p>`
}
function newItem(){
 if(tab==='b')return boostForm(null);
 let d=tab==='d';modal(d?'Nuevo piloto':'Nueva pieza',`<form id="newForm">${field('Nombre',`<input id="itemName" type="text" maxlength="50" required>`)}
 ${d?'':field('Componente',select('cat',slots,'Engine','Tipo de pieza'))}
 ${field('Colección',select('type',d?{...names,Rare:'Poco común'}:{Common:'Común',Rare:'Raro',Epic:'Épico',Extra:'Especial'},'Extra','Colección'))}
 <p class="hint">Primero crea la ficha. Después podrás registrar sus niveles y sus costos sin afectar a otras cartas.</p>${action('Crear ficha')}</form>`)
}
function boostForm(x){
 editing=x?.id||null;
 modal(x?esc(x.n):'Nuevo boost',`<form id="boostForm">${itemLinks(x)}${!x?field('Nombre','<input id="itemName" maxlength="50" required>'):''}
 ${x?.group?`<p class="hint">${esc(x.group)}${x.alias?' · '+esc(x.alias):''}${x.captureNote?' · '+esc(x.captureNote):''}</p>`:''}${field('Cantidad disponible',inp('eq',x?qty(x):0,0,99999999,1,'required'))}
 ${x?`<div class="cost">${Bs.map((h,i)=>x.a[i]?`<p>${h} +${x.a[i]}</p>`:'').join('')}</div>`:`<div class="twocol">${Bs.map((h,i)=>field(h,inp('a'+i,0,0,999))).join('')}</div>`}
 ${action()}</form>`,'BOOST')
}
const getv=id=>$('#'+id)?.value?.trim()!==''&&$('#'+id)?Number($('#'+id).value):null;
const uid=()=>'u'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function complete(msg){save();dlg.close();show(null,false);if(!offline)toast(msg)}
dlg.addEventListener('submit',e=>{
 e.preventDefault();let f=e.target.id,x=pick(editing),l=getv('el'),q=getv('eq'),n=$('#itemName')?.value.trim();
 if(!['baseForm','extraForm','boostForm','newForm','profileForm'].includes(f))return;
 const warn=t=>{let w=$('#warn');if(!w){w=document.createElement('p');w.className='caution';w.id='warn';e.target.querySelector('.actions').before(w)}w.textContent=t;w.scrollIntoView({block:'nearest'})};
 if(n==='')return warn('Escribe un nombre.');
 if(f==='profileForm'){state.name=$('#user').value.trim()||'Os';state.series=getv('series');return complete('Perfil actualizado')}
 if(f==='newForm'){
 let c=$('#cat')?.value||'Driver',r=$('#type').value,old=all().find(t=>norm(t.n)===norm(n)&&t.cat===c&&t.r===r);
 if(old)return edit(old.id);
 x={id:uid(),n,r,cat:c,l:0,v:{},extra:true};state.custom.push(x);save();return edit(x.id)}
 if(f==='boostForm'){
 if(!x){
 if(all().some(t=>kind(t)==='b'&&norm(t.n)===norm(n)))return warn('Ya existe un boost con este nombre.');
 let a=Bs.map((_,i)=>getv('a'+i)||0);if(!sum(a))return warn('Registra al menos una bonificación.');
 x={id:uid(),n,l:0,extra:true,a};state.custom.push(x)}
 state.cards[x.id]=q;return complete('Boost guardado')}
 if(f==='extraForm'){
 let d=isD(x),a=(d?Ds:Ps).map((_,i)=>getv('a'+i));if(!d&&x.cat!=='Battery')a.splice(5,4,0,0,0,0);
 let cost=['need','price','legacy'].map(getv);
 if(a.slice(0,d?5:x.cat==='Battery'?9:5).every(t=>t==null)&&cost.every(t=>t==null)&&!$('#equip').checked&&!x.sources)return warn('Registra por lo menos un atributo o un costo.');
 let t=statTotal(x,a);
 (state.mods[x.id]??={})[l]={a,t,ts:getv('ts'),cost};
 if(!$('#equip').checked)l=lv(x)
 }
 state.levels[x.id]=l;if(q!=null)state.cards[x.id]=q;else delete state.cards[x.id];if($('#bonus'))state.boosts[x.id]=$('#bonus').checked;
 if(x.extra&&view==='garage'&&rar!=='actualizacion'){rar=x.r==='Signature'?'Signature':'';search='';mine=false}
 complete('Ficha guardada')
});
dlg.addEventListener('change',e=>{
 let x=pick(editing);if(e.target.id==='photo'){
 let file=e.target.files[0],img=$('#shot');if(!file)return;clearPhoto();
 $('#photoIssue').textContent='';
 img.onerror=()=>{img.hidden=true;$('#photoIssue').textContent='No se pudo mostrar. Prueba con una captura PNG o JPG.'};
 img.onload=()=>{img.hidden=false};previewSrc=URL.createObjectURL(file);img.src=previewSrc;return}
 if(e.target.id==='sig'){clearPhoto();return edit(e.target.value)}
 });
dlg.addEventListener('input',e=>{
 let x=pick(editing);
 if(e.target.id==='el'&&$('#extraForm')&&e.target.validity.valid){
 $('#levelFields').innerHTML=extraFields(x,getv('el'));$('#equip').checked=(!lv(x)&&!x.sources)||getv('el')===lv(x)}
 if(x&&['el','eq','need'].includes(e.target.id)&&$('#cardProgress'))$('#cardProgress').textContent=cardProgress(getv('el'),lv(x),getv('need'),getv('eq'));
});
dlg.addEventListener('input',e=>{if($('#baseStats')&&['el','eq'].includes(e.target.id))$('#baseStats').innerHTML=baseStats(pick(editing),getv('el'),getv('eq')||0)});
function backup(){
 modal('Datos y respaldo',`<p>El garaje se guarda en este navegador. Para pasar a otro dispositivo exporta e importa tu respaldo.</p>
 <div class="stack"><button class="btn primary" data-action="export">${ic('backup')} Exportar respaldo JSON</button><button class="btn" data-action="import">${ic('upload')} Importar respaldo PIT</button></div>
 <div class="stack danger"><button type="button" class="btn" id="resetAsk">Restablecer garaje a cero</button></div>
 <div class="cost"><b>Incluye</b><p>Niveles, cartas, boosts, pilotos personalizados, costos por nivel, incluidos los Signature, y preferencias de carrera.</p></div>
 <p class="hint">Compatible con respaldos PIT · Box Os. El archivo inicial toma los niveles de Data Input. El registro del 15 de diciembre aporta las cantidades iniciales de sus fichas.</p>
 <button class="plain" data-action="about">Fuentes y criterios</button>`)
}
function download(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.download='PIT-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function about(){
 modal('Fuentes y criterios',`<div class="read"><h3>Catálogo</h3><p>TR The Flash · F1 Clash 2026 Resource Sheet v1.0. La copia inicial tiene 88 cartas de piloto, 46 componentes mejorables, 7 iniciales y 65 boosts distintos. Data Input contiene los niveles iniciales. Nivel cero significa bloqueado. Las cantidades se editan por separado.</p>
 <p>Los atributos y el costo para pasar al siguiente nivel salen de DriverStats y ComponentStats. Shift X figura como común y Powerbox como rara en Data Input. Se conservan sus niveles 8 y 5 y se usan las rarezas de ComponentStats, rara y épica respectivamente. Revisa ambas en el juego.</p>
 <h3>Cartas especiales</h3><p>Actualización del 14 de diciembre de 2026 · 11 Signature, 8 Paddock Picks, 8 Paddock Picks Turbo, Johnny Herbert y Rubens Barrichello. Las cuatro capturas aportan 20 atributos. PitWall documenta el nivel 1 de los 16 Picks y de Herbert. Cada ficha enlaza sus fuentes.</p>
 <p><a href="https://www.hutch.io/blog/games/f1-clash-signature-collection/" target="_blank" rel="noopener">Signature · Hutch</a> &nbsp; <a href="https://apps.apple.com/us/app/f1-clash-official-2026-game/id1434561536?eventid=6841942973" target="_blank" rel="noopener">Segunda tanda</a></p>
 <h3>Rafael Câmara</h3><p>Las tres capturas del 15 de diciembre de 2026 documentan las cartas de las series 3, 6 y 10. El garaje parte de tu nivel 5 común y tu nivel 3 poco común. La épica se puede comparar con los atributos de la captura.</p>
 <h3>Piezas nuevas de Serie 12</h3><p>Flex XXL, Control, The Reverse, The Singularity, Eco Cell+, Adrenaline y Thunderbolt. Las encuentras en Garaje → Piezas. El registro del 15 de diciembre aporta los niveles y atributos principales de las siete piezas.</p><p>${sourceLinks({sources:['garage','pitwall','festival']})}</p><h3>Serie 12 y GP</h3><p>Las cuatro capturas del 16 de diciembre documentan la rotación de duelos. Ingeniería prioriza los atributos presentes en más circuitos y desempata con el siguiente grupo. Las pruebas de paradas se ajustan al desgaste de cada piloto. La guía de la comunidad reúne técnicas y consejos de jugadores.</p>
 <p>La referencia de rivales procede de AI Data. Se conserva la etiqueta original de cada grupo. La hoja duplica Serie 10 Barcelona con cifras diferentes y carece de Serie 11 Barcelona.</p>
 <p><a href="${esc(REGISTRO.rules)}" target="_blank" rel="noopener noreferrer">Hutch · símbolos y consumo de refuerzos</a></p><p>Proyecto independiente de Box Os. No se conecta con la cuenta del juego.</p></div>`)
}
function profile(){modal('Mi perfil',`<form id="profileForm">${field('Nombre de piloto',`<input required id="user" maxlength="28" value="${esc(state.name)}">`)}${field('Serie en el garaje',select('series',Object.fromEntries(seq(12).map(i=>[i,'Serie '+i])),state.series,'Serie'))}<p>Esta serie identifica tu garaje. En Ingeniería puedes elegir otros circuitos y rivales.</p>${action()}</form>`)}


const title=(k,name,sub='')=>`<div class="pageTitle"><div class="eyebrow"><span class="redline"></span>${k}</div><h1>${name}</h1>${sub?`<p>${sub}</p>`:''}</div>`;
function compare(){
 let [a,b]=comp.map(pick),d=ct==='d';
 const panel=(x,i)=>{
 let list=all().filter(t=>kind(t)===ct).sort((a,b)=>nm(a).localeCompare(nm(b),'es'));let opts=Object.fromEntries(list.map(t=>[t.id,label(t)]));
 return `<div class="pane side ${i?'blue':''}"><div class="identity">${d?helmet(x,66):ic('parts',48)}<div><span class="over">${d?'Piloto':'Pieza'} ${i?'B':'A'}</span><h2>${esc(nm(x))}</h2>${tag(x)} ${!d?slots[x.cat]:''}</div></div><div class="sideSelect">
 ${select('comp'+i,opts,x.id,'Seleccionar '+(d?'piloto':'pieza')+(i?' B':' A'))}
 ${select('cl'+i,{...Object.fromEntries(levels(x).map(n=>[n,`Nv. ${n}`])),...(x.photo?{photo:'Referencia · nivel por confirmar'}:{})},cl[i],'Nivel para comparar')}
 </div><div class="between">${d?`<label class="mine"><input type="checkbox" id="plus${i}" ${plus[i]?'checked':''}>+10 % GP</label>`:''}<button data-open="${x.id}" class="plain">${ic('edit',16)} Ficha</button></div></div>`
 };
 let [A,B]=[a,b].map((x,i)=>stat(x,cl[i],plus[i]));
 return `${title('Pruebas de nivel','Comparador','Prueba otros niveles sin cambiar tu inventario.')}<div class="tabs"><button data-comp="d" class="${d?'active':''}">Pilotos</button><button data-comp="p" class="${d?'':'active'}">Piezas</button></div>
 <div class="twocol versus">${panel(a,0)}${panel(b,1)}</div>
 ${!A||!B?`<div class="empty pane">Faltan estadísticas del nivel elegido. Abre la ficha para registrar los datos de la carta.</div>`:`<div class="pane graph">
 ${(d?Ds:Ps.slice(0,[a.cat,b.cat].includes('Battery')?9:5)).concat('Total').map((h,i)=>{
 let m=h==='Total'?A.t:A.a[i],n=h==='Total'?B.t:B.a[i];
 if(m==null||n==null)return `<div class="barrow"><b>${num(m)}</b><i></i><span>${h}</span><i></i><b>${num(n)}</b></div>`;
 let win=Math.sign(m-n)*(!d&&i===4?-1:1),base=Math.max(m,n,1);
 return `<div class="barrow"><b class="${win>0?'best':''}">${num(m)}</b><i><u style="width:${100*m/base}%"></u></i><span>${h}</span><i><u style="width:${100*n/base}%"></u></i><b class="${win<0?'best':''}">${num(n)}</b></div>`
 }).join('')}</div>`}
 <div class="twocol">${[a,b].map((x,i)=>`<div class="cost"><b>${esc(nm(x))}</b><p>${costText(x,cl[i],lv(x)===cl[i]?qty(x):0)}</p></div>`).join('')}</div>
 <p class="hint">Los costos son los de la siguiente mejora. Las cartas disponibles se descuentan al comparar el nivel de tu garaje. Para pits, el menor tiempo gana. El +10 % se redondea por atributo.</p>`
}
function choose(f,n){
 let a=f==='d'?raceD:raceP;let ix=a.indexOf(n);if(ix===-1)a.push(n);else if(a.length>1)a.splice(ix,1);
 racePreset='custom';
 prefs();show(null,false)
}
function raceSettings(){
 return {raceD:[...raceD],raceP:[...raceP],aiKey,gpPolicy,available,preset:racePreset,rotationDate:S12_ROTATION.date,
   carOrder:personalCarOrder?.slice()??null,useCarOrder};
}
function prefs(){state.settings={...raceSettings(),track};save()}
function readPrefs(){
 let o=state.settings;
 const safe=(v,max)=>Array.isArray(v)&&v.length&&v.every(n=>safeint(n,max));
 const fresh=!safe(o.raceD,4)&&!safe(o.raceP,3);
 const oldDefault=!o.rotationDate && o.track>=0 && o.track<4 && String(o.raceD)==='0' && String(o.raceP)==='0,1' && o.aiKey==='Series 12' && o.gpPolicy==='any';
 const useRotation=fresh || oldDefault || o.preset==='rotation';
 racePreset=useRotation?'rotation':o.preset==='duel'?'duel':'custom';
  raceD=useRotation?[...s12DriverStats]:safe(o.raceD,4)?[...new Set(o.raceD)]:[...s12DriverStats];
  raceP=useRotation?[...s12CarStats]:safe(o.raceP,3)?[...new Set(o.raceP)]:[0];
 const validOrder=Array.isArray(o.carOrder)&&o.carOrder.length===carAttributes.length&&carAttributes.every(stat=>o.carOrder.includes(stat));
 personalCarOrder=validOrder?o.carOrder.slice():null;
 useCarOrder=validOrder&&o.useCarOrder===true;
 track=!oldDefault&&safeint(o.track,DB.tracks.length-1)?o.track:s12First;
 aiKey=Object.hasOwn(DB.ai,o.aiKey)?o.aiKey:'Series 12';gpPolicy=['any','ordinary','special'].includes(o.gpPolicy)?o.gpPolicy:'any';available=!!o.available;
}
const scorer=(v,keys)=>sum(keys.map(i=>v[i]));
function compareByTiers(left, right, tiers){
 for(const keys of tiers){
   const difference=scorer(right,keys)-scorer(left,keys);
   if(difference!==0)return difference;
 }
 return 0;
}
const driverGpBonus=x=>racePreset==='custom'&&isD(x)&&boost(x);
const activeCarStats=()=>useCarOrder?personalCarOrder:raceP;
const driverBoostStats=stats=>stats.filter(i=>i!==2).map(i=>i>2?i-1:i);
const s12BaseCar = referenceBaseTotals();
function winners(){
 let part=owned('p'),ds=owned('d').filter(x=>gpPolicy==='any'||(gpPolicy==='special')===['Signature','Picks','Turbo','Extra','Legendary'].includes(x.r));
 const sortfn=tiers=>(a,b)=>{
   const left=stat(a,lv(a),driverGpBonus(a)),right=stat(b,lv(b),driverGpBonus(b));
   return compareByTiers(left.a,right.a,tiers)||right.t-left.t||a.n.localeCompare(b.n);
 };
 const rotation=racePreset==='rotation';
 const carTiers=useCarOrder?personalCarOrder.map(stat=>[stat]):rotation?s12Tiers.car:[raceP];
 const driverTiers=rotation?s12Tiers.driver:[raceD];
 const driverSort=sortfn(driverTiers);
 const balanced=rotation||useCarOrder||raceP.length>1;
 const attributes=x=>stat(x).a;
 const car=balanced?pickBalancedCar(part,attributes,carBalanceProfile(s12BaseCar,carTiers,rotation&&!useCarOrder)):
   Object.keys(slots).map(s=>part.filter(x=>x.cat===s).sort(sortfn(carTiers))[0]).filter(Boolean);
 const duo=[];
 for(let x of ds.sort(driverSort))if(duo.length<2&&!duo.some(v=>v.n===x.n))duo.push(x);
 const total=carTotals(car,attributes);
 const boostTiers=rotation&&!useCarOrder?s12Tiers.boost:[
   ...driverTiers.map(driverBoostStats),
   ...carTiers.map(tier=>tier.filter(i=>i!==3).map(i=>i+4))
 ];
 const boostStats=boostTiers.flat();
 let bs=all().filter(x=>kind(x)==='b'&&(!available||qty(x))&&scorer(x.a,boostStats)>0).sort((a,b)=>compareByTiers(a.a,b.a,boostTiers)).slice(0,3);
 return {car,duo,total,bs,balanced}
}
function buttons(k,titles,selected){
 const order=titles.map((_,i)=>i);
 const priorities=k==='d'?s12DriverStats:s12CarStats;
 const shown=racePreset==='rotation'?[...priorities,...order.filter(i=>!priorities.includes(i))]:order;
 return `<div class="chips">${shown.map(i=>`<button class="${selected.includes(i)?'on':''}" data-weight="${k}${i}" aria-pressed="${selected.includes(i)}">${titles[i]}</button>`).join('')}</div>`;
}
function setCarOrderMode(ranked){
 if(ranked===useCarOrder)return;
 if(ranked&&!personalCarOrder)personalCarOrder=[...new Set([...raceP,...carAttributes])];
 useCarOrder=ranked;
 prefs();show(null,false);
 const focus=ranked?'#rankCar'+personalCarOrder[0]:'[data-car-mode="stats"]';
 $(focus)?.focus({preventScroll:true});
}
function assignCarRank(stat,rank){
 if(!useCarOrder||!carAttributes.includes(stat)||!Number.isInteger(rank)||rank<1||rank>carAttributes.length)return;
 const from=personalCarOrder.indexOf(stat),to=rank-1;
 if(from===to)return;
 const next=personalCarOrder.slice();
 next[from]=next[to];next[to]=stat;personalCarOrder=next;
 prefs();show(null,false);
 $('#rankCar'+stat)?.focus({preventScroll:true});
}
function carPriorityControls(){
 const group=bi('Ajustes del auto','Car settings');
 const modes='<div class="chips car-modes" role="group" aria-label="'+group+'">'+
   '<button type="button" data-car-mode="stats" class="'+(!useCarOrder?'on':'')+'" aria-pressed="'+(!useCarOrder)+'">'+bi('Por atributos','Stat selection')+'</button>'+
   '<button type="button" data-car-mode="ranked" class="'+(useCarOrder?'on':'')+'" aria-pressed="'+useCarOrder+'">'+bi('Orden 1–4','Rank 1–4')+'</button></div>';
 let controls;
 if(useCarOrder){
   const fields=carAttributes.map(stat=>{
     const name=legacyText(Ps[stat]),rank=personalCarOrder.indexOf(stat)+1;
     const options=carAttributes.map((_,i)=>opt(i+1,String(i+1),rank)).join('');
     return `<label class="car-rank-field"><span>${esc(name)}</span><select id="rankCar${stat}" data-car-rank="${stat}" aria-label="${esc(bi('Prioridad de ','Priority for ')+name)}">${options}</select></label>`;
   }).join('');
   controls='<div class="car-ranks">'+fields+'</div><p class="hint">'+
     bi('El 1 tiene más peso. PIT busca un auto fuerte en tus dos primeras prioridades y también cuenta las demás. Si eliges un número ocupado, los atributos intercambian lugar.',
        'Rank 1 carries the most weight. PIT builds around your top two stats while accounting for the others. Choosing an occupied rank swaps the two stats.')+'</p>';
 }else{
   controls=buttons('p',Ps.slice(0,4),raceP);
   if(racePreset==='rotation'){
     const counts=carAttributes.map(i=>S12_ROTATION.tracks.filter(t=>t.car===i).length);
     const order=[...carAttributes].sort((a,b)=>counts[b]-counts[a]||a-b);
     controls+='<div class="rotation-car-order">'+order.map(i=>'<span><b>'+esc(legacyText(Ps[i]))+'</b> '+counts[i]+'/'+S12_ROTATION.tracks.length+'</span>').join('')+'</div>';
   }
 }
 return '<fieldset class="car-priority"><legend>'+group+'</legend>'+modes+controls+'</fieldset>';
}
function race(){
 const {car,duo,total,bs,balanced}=winners(), boostLabels=Bs;
 const captured=racePreset==='rotation'&&matchesCapturedCar(car,total);
 const displayed=captured?s12CarReference.measured:total;
 const builder=(x,d)=>{
 let v=stat(x,lv(x),driverGpBonus(x));
 return `<button class="line" data-open="${x.id}">${d?helmet(x):`<span class="sq">${ic('parts')}</span>`}<span class="labeled"><small>${d?edition(x):slots[x.cat]}</small><strong>${esc(nm(x))} <em>NV. ${lv(x)}${driverGpBonus(x)?' +10%':''}</em></strong></span><span class="nums">${(d?raceD:activeCarStats()).map(i=>`<span><small>${(d?shortD:shortP)[i]}</small>${v.a[i]}</span>`).join('')}</span></button>`};
 let ai=DB.ai[aiKey],bestAI=[...ai].sort((a,b)=>b[12]-a[12]);
 return `${title('Setups · Serie '+state.series+' y GP','Ingeniería','Combina atributos para elegir entre las cartas con nivel y estadísticas en tu garaje.')}
 ${hierarchyPanel()}
 <div class="pane tune" id="prioridades"><div class="between"><h3>Prioridades</h3><button class="plain" data-action="s12">${ic('race')} Preset S12</button></div>
 ${carPriorityControls()}
 <div class="tuneRow"><b>Pilotos</b>${buttons('d',Ds,raceD)}</div>
 ${useCarOrder?'':`<p class="hint">${racePreset==='rotation'?bi('PIT busca velocidad y curvas cercanas en el auto completo. Velocidad tiene más peso porque cuenta en dos pistas. También evalúa unidad de potencia, clasificación, pits y modo adelantamiento.','PIT aims for similar speed and cornering across the whole car. Speed carries more weight because it features on two tracks. Power unit, qualifying, pit time and overtake mode also count.'):racePreset==='duel'?bi('Duelo de Serie 12. Se usan los dos atributos de la pista elegida.','Series 12 Duel. The two stats for the selected track are used.'):bi('Los atributos elegidos comparten prioridad. Si eliges varios, PIT busca el equilibrio en las siete piezas.','Selected stats share priority. When you pick several, PIT balances them across all seven parts.')}</p>`}</div>
 <div class="twocol racegrid"><div class="pane"><h3>Auto sugerido <em>${car.length} / 7</em></h3>
 ${balanced?`<p class="hint" id="pit-engine-status">${pitEngineLabel()}</p>`: ''}
 ${car.length===7?`<p class="car-total-source">${captured?bi('Conjunto 4 · valores de la captura','Set 4 · recorded in game'):bi('Tu propuesta · estadísticas base','Your suggested car · base stats')}</p>
 <div class="numbers car-totals">${displayed.slice(0,6).map((v,i)=>`<div><small>${i===5?bi('Modo OT','OT mode'):shortP[i]}</small><b>${num(v)}${i===4?' s':''}</b></div>`).join('')}</div>`:'<p class="caution">Faltan piezas en una o más posiciones.</p>'}
 ${balanced?`<p class="hint">${captured?bi('Las siete piezas y sus niveles coinciden con la captura. El juego mostraba limitación de recursos y Thunderbolt +10 %.','All seven parts and levels match the screenshot. The game showed a resource cap and Thunderbolt +10%.'):bi('PIT compara las piezas a los niveles de tu garaje, antes de bonos y limitaciones de recursos.','PIT compares parts at your garage levels, before bonuses and resource caps.')}</p>${carReferencePanel(car.length===7?total:null,s12BaseCar)}`:''}
 ${car.map(x=>builder(x,false)).join('')}<p class="hint">Selecciona una pieza para ver el costo de mejorarla. El tiempo de pits suma los siete componentes.</p></div>
 <div class="stack"><div class="pane"><h3>Dupla sugerida</h3>${select('policy',{any:'Todas las colecciones',ordinary:'Común, poco común y épico',special:'Leyendas y especiales'},gpPolicy,'Colecciones')}
 ${duo.map(x=>builder(x,true)).join('')}${duo.length<2?'<p class="hint">Faltan pilotos con datos completos para armar una dupla.</p>':''}
 <p class="hint">${racePreset==='custom'?'Toca una ficha para aplicar el +10 %. Revisa la elegibilidad en el GP. La selección evita repetir al mismo piloto.':bi('En duelos se usan los atributos del garaje sin bono de GP.','Duels use garage stats without the GP bonus.')}</p></div>
 <div class="pane"><div class="between"><h3>Boosts</h3><label class="mine"><input id="available" type="checkbox" ${available?'checked':''}>En garaje</label></div>
 ${bs.map(x=>`<button class="line" data-open="${x.id}"><span class="sq gold">${ic('bolt')}</span><span class="labeled"><strong>${esc(x.n)}</strong><small>${x.a.map((n,i)=>n?boostLabels[i]+' +'+n:'').filter(Boolean).join(' · ')}</small></span></button>`).join('')||'<p>Sin boosts compatibles con la selección.</p>'}
 <p class="hint">${useCarOrder?bi('Los refuerzos priorizan al piloto y luego siguen tu orden de velocidad, curvas y unidad de potencia.','Boosts prioritise the driver, then use your order for speed, cornering and power unit.'):racePreset==='rotation'?bi('Los refuerzos siguen la misma jerarquía de la rotación.','Boosts follow the same rotation priorities.'):'Se prioriza la mejora del piloto y después la del auto. El catálogo de boosts no incluye clasificación.'}</p></div></div></div>
 ${loadoutControls()}<div class="pane ai"><div class="between"><h3>Rivales de referencia</h3>${select('aiKey',Object.fromEntries(Object.keys(DB.ai).map(k=>[k,k.replace('Series ','Serie ')])),aiKey,'Rivales por categoría')}</div>
 <p class="hint">AI Data · TR The Flash v1.0 · ${ai.length} registros. Cifras históricas del Excel.${ai.length===44?' Esta selección reúne dos grupos de 22 con la misma etiqueta.':''}</p>
 <div class="airows">${bestAI.slice(0,5).map(r=>`<div class="line"><span class="labeled"><strong>${esc(r[1])}</strong><small>${esc(r[0])}</small></span><span class="nums">${[7,8,9,12].map((i,j)=>`<span><small>${['Vel.','Curvas','UP','TS'][j]}</small>${num(r[i])}</span>`).join('')}</span></div>`).join('')}</div></div>`
}
function strategy(){
 const t=DB.tracks[track];
 const card=t.country?currentDuelCard(t):historicalCard(t);
 return `${title('PIT · 2026','Estrategia')}
 <section class="pane">${rotationPanel(track)}${trackPicker('track',track,true)}${card}</section>
 <div class="pane notes"><div class="between"><h3>${bi('Guía de la comunidad · técnicas y consejos','Community guide · techniques and tips')}</h3><button class="plain" data-action="registro">Pruebas del 15 dic</button></div>${DB.notes.map(n=>`<details><summary>${esc(bi(n.title.es,n.title.en))}${n.tag?` <small class="noteTag">${esc(bi(n.tag.es,n.tag.en))}</small>`:''}</summary><p>${esc(bi(n.what.es,n.what.en))}</p><p>${esc(bi(n.tryit.es,n.tryit.en))}</p></details>`).join('')}</div>`
}
function historicalCard(t){
 const plan=t.base.split(' + ').map(z=>`<span class="tyre tyre${z.slice(-1)}">${esc(z)}</span>`).join('<i></i>');
 return `<div class="stint"><div><div class="eyebrow">${t.mode} &nbsp; / &nbsp; ${t.laps} vueltas</div><h2>${esc(t.name)}</h2></div><div class="tires">${plan}</div></div>
 ${circuitPanel(t)}<p class="hint">S · blandas &nbsp; M · medias &nbsp; H · duras &nbsp; W · lluvia &nbsp; Sin letra · compuesto sin confirmar</p>
 <div class="twocol"><article><h3>Paradas</h3><p>${esc(t.alt)}</p></article><article><h3>Gestión de carrera</h3><p>${esc(t.deploy)}</p></article></div>
 <div class="cost"><b>${esc(t.level)}</b><p>${esc(t.reason)}</p></div>
 ${track<4?`<button class="btn primary" data-action="optimize">${ic('race')} Preparar auto de ${[0,3].includes(track)?'curvas':'velocidad'}</button>`:''}`
}
function openRotation(){
 if(!DB.tracks[track]?.country)track=s12First;
 show('track');
}
function applyS12Preset(persist=true){
 useCarOrder=false;
 racePreset='rotation';raceD=[...s12DriverStats];raceP=[...s12CarStats];gpPolicy='any';aiKey='Series 12';
 if(!DB.tracks[track]?.country)track=s12First;
 if(persist)prefs();
 show('race',false);
}
function optimizeTrack(){
 const t=DB.tracks[track];
 if(t.country){
   racePreset='duel';raceD=[t.driver];raceP=[t.car];aiKey=t.ai;gpPolicy='any';
 }else if(track<4){
   racePreset='custom';raceP=[track===0||track===3?1:0];
   aiKey='Series 12 '+['Monaco','Monza','Jeddah','Zandvoort'][track];
 }else return;
 useCarOrder=false;
 prefs();show('race');
}

function goTab(k){tab=k;rar=search='';mine=false;sort=tab==='b'?'t':'series';desc=tab==='b';show('garage',false)}
const actions={
 about,profile,backup,registro:openGarageRecord,export:download,import:()=>$('#import').click(),close:()=>dlg.close(),new:newItem,
 signature:()=>edit('Signature5'),
 s12:applyS12Preset,rotation:openRotation,optimize:optimizeTrack
};
document.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return;
 let d=btn.dataset;
 if(d.carMode)return setCarOrderMode(d.carMode==='ranked');
 if(d.go)return show(d.go);
 if(d.action&&actions[d.action])return actions[d.action]();
 if(d.tab)return goTab(d.tab);
 if(d.comp){startCompare(d.comp);return show('compare',false)}
 if(d.sort){desc=d.sort===sort?!desc:!['name','series'].includes(d.sort);sort=d.sort;return show(null,false)}
 if(d.open)return edit(d.open);if(d.next){let x=pick(d.next);return edit(x.id,Math.min(max(x)??99,lv(x)+1))}
 if(d.step){
 let x=pick(btn.closest('tr').dataset.id),id=x.id;
 if(x.extra||x.r==='Starter')return;
 state.levels[id]=Math.max(0,Math.min(max(x),lv(x)+Number(d.step)));
 save();show(null,false);toast(`${nm(x)} · ${lv(x)?'Nivel '+lv(x):'Bloqueado'}`);return}
 if(d.lock){state.levels[d.lock]=0;return complete('Nivel en garaje retirado. Datos conservados.')}
 if(d.versus){
 let x=pick(d.versus);startCompare(kind(x));let y=rank(ct).find(y=>y!==x&&(ct==='d'||x.cat===y.cat));
 comp=[x.id,y?.id||x.id];cl=[comparisonLevel(x),y?lv(y):comparisonLevel(x)];dlg.close();return show('compare')}
 if(d.weight)return choose(d.weight[0],Number(d.weight[1]));
 if(d.track){track=Number(d.track);prefs();return show(null,false)}
});
document.addEventListener('input',e=>{
 let t=e.target;if(t.id==='search'){search=t.value;refill()}
 if(t.dataset.count&&t.validity.valid&&t.value!==''){state.cards[t.dataset.count]=Number(t.value);save();const total=$('#registeredUnits');if(total)total.textContent=num(stockSummary().total)}
});
document.addEventListener('change',async e=>{
 const t=e.target,k=t.id;
 if(t.hasAttribute('data-car-rank'))return assignCarRank(Number(t.dataset.carRank),Number(t.value));
 if(t.dataset.count){let x=pick(t.dataset.count);if(x.q===null&&t.value===''){delete state.cards[x.id];save()}t.value=visibleQty(x)??'';const total=$('#registeredUnits');if(total)total.textContent=num(stockSummary().total);if(mine&&tab==='b'||sort==='qty')refill();return}
 if(k==='rar'){rar=t.value;refill();return}
 if(k==='mine'){mine=t.checked;refill();return}
 if(k==='import'){
 let file=t.files?.[0];if(!file)return;
 try{if(file.size>6e6)throw Error('El archivo es muy grande.');let incoming=verify(JSON.parse(await file.text()));{
 state=incoming;applyColors();readPrefs();startCompare('d');dlg.close();goTab('d');save();if(!offline)toast('Respaldo importado')}}
 catch(err){alert(legacyText('No se importó el archivo. Verifica que sea un respaldo JSON de PIT · Box Os.'))}t.value='';return}
 if(/^(comp|cl|plus)[01]$/.test(k)){
 let i=+k.slice(-1);
 if(k.startsWith('comp')){comp[i]=t.value;let x=pick(t.value);cl[i]=comparisonLevel(x)}
 if(k.startsWith('cl'))cl[i]=t.value==='photo'?'photo':Number(t.value);
 if(k.startsWith('plus'))plus[i]=t.checked;
 return show(null,false)}
 if(k==='aiKey')aiKey=t.value;else if(k==='track')track=+t.value;else if(k==='policy'){gpPolicy=t.value;racePreset='custom'}else if(k==='available')available=t.checked;else return;
 prefs();show(null,false)
});
dlg.addEventListener('click',e=>{if(e.target===dlg&&e.target.open){let b=dlg.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dlg.close()}});
readPrefs();startCompare('d');
const entryQuery=new URLSearchParams(location.search);
if(entryQuery.get('serie')==='12'){
 if(entryQuery.get('vista')==='ingenieria'){
   if(useCarOrder)show('race',false);else applyS12Preset(false);
 }
 else openRotation();
}else show();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});

