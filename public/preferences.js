'use strict';
const profileBaseKey='pit.boxos.2026.v1';
const profileListKey='pit.boxos.profiles.v1', profileActiveKey='pit.boxos.active.v1', langKey='pit.boxos.language.v1';
const teamColors={red:'#ff3644',teal:'#40d8c5',blue:'#67baff',violet:'#b297ff',gold:'#ffbf58'};
function readLocal(key){try{return localStorage.getItem(key)}catch{return null}}
let language=readLocal(langKey);
if(!['en','es'].includes(language))language=/^en\b/i.test(navigator.language||'')?'en':'es';
const bi=(es,en)=>language==='en'?en:es;
const legacyText=value=>language==='en'&&typeof pitEnglish==='function'?pitEnglish(value):value;
function garageList(){
 try{const ids=JSON.parse(readLocal(profileListKey)||'[]');return Array.isArray(ids)?ids.filter(s=>typeof s==='string'&&/^g[a-f0-9-]{36}$/.test(s)):[];}catch{return [];}
}
let activeGarage=readLocal(profileActiveKey)||'box';
if(activeGarage!=='box'&&!garageList().includes(activeGarage))activeGarage='box';
const currentStorageKey=()=>activeGarage==='box'?profileBaseKey:profileBaseKey+'.'+activeGarage;
const localSources=new WeakMap(),localAttributes=new WeakMap();
function translateNode(node) {
 if(node.nodeType===3){
   const el=node.parentElement;if(!el||!node.data.trim()||el.closest('script,style,textarea,svg,[translate="no"]'))return;
   const prev=localSources.get(node), raw=prev&&node.data===prev.rendered?prev.raw:node.data, rendered=legacyText(raw);
   localSources.set(node,{raw,rendered});if(rendered!==node.data)node.data=rendered;
 }else if(node.nodeType===1){
   if(node.matches('script,style,svg,textarea')||node.closest('[translate="no"]'))return;
   const memo=localAttributes.get(node)||{};
   for(const key of ['title','aria-label','placeholder','alt']){
     if(!node.hasAttribute(key))continue;
     const current=node.getAttribute(key), prev=memo[key], raw=prev&&current===prev.rendered?prev.raw:current, rendered=legacyText(raw);
     memo[key]={raw,rendered}; if(current!==rendered)node.setAttribute(key,rendered);
   }
   localAttributes.set(node,memo);for(const child of node.childNodes)translateNode(child);
 }
}
function localizePage(){
 document.documentElement.lang=language==='en'?'en':'es-MX';
 document.documentElement.dataset.language=language;
 const picker=document.querySelector('#language');if(picker)picker.value=language;
 const description=document.querySelector('meta[name="description"]');if(description)description.content=bi('Tu garaje y estrategias de F1 Clash.','Your F1 Clash garage and race strategies.');
 translateNode(document.body);
}
function observeLanguage(){
 localizePage();
 const observer=new MutationObserver(records=>{
   for(const rec of records){
     if(rec.type==='childList'){for(const node of rec.addedNodes)translateNode(node);}
     else translateNode(rec.target);
   }
 });
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','placeholder','alt','title']});
}
function setLanguage(value){
 if(!['es','en'].includes(value))return;
 language=value;try{localStorage.setItem(langKey,value)}catch{}
 show(null,false);localizePage();
}
function applyColors(){
 const accent=teamColors[state.theme]||teamColors.red;
 document.documentElement.style.setProperty('--red',accent);
 document.documentElement.dataset.teamColor=Object.hasOwn(teamColors,state.theme||'')?state.theme:'red';
}
function validCommunityProfile(value){
 if(value.team!=null&&(typeof value.team!=='string'||value.team.length>32))return false;
 if(value.theme!=null&&!Object.hasOwn(teamColors,value.theme))return false;
 if(value.start!=null&&!['sample','blank'].includes(value.start))return false;
 if(value.setups!=null&&(!Array.isArray(value.setups)||value.setups.length>60||!value.setups.every(s=>
   s&&typeof s.id==='string'&&/^[a-z0-9-]{4,50}$/i.test(s.id)&&typeof s.name==='string'&&s.name.length<=55&&Array.isArray(s.items)&&s.items.length<=12&&s.items.every(i=>typeof i==='string'&&/^[\w-]{1,65}$/.test(i))&&Number.isInteger(s.track)&&s.track>=0&&s.track<DB.tracks.length&&s.prefs&&typeof s.prefs==='object')))return false;
 return true;
}
function matchGarageSearch(card,isBoost,query){
 if(!query)return true;
 const pieces=[card.n,card.alias,edition(card),names[card.r],slots[card.cat],...(isBoost?Bs.filter((_,i)=>card.a[i]):[])].filter(Boolean);
 const translated=typeof pitEnglish==='function'?pieces.map(s=>pitEnglish(s)):[];
 return norm([...pieces,...translated].join(' ')).includes(norm(query));
}
