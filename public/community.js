'use strict';
actions.profile=profilePanel;
document.addEventListener('click', e=>{
 const btn=e.target.closest('button');if(!btn)return;
 const {community,upgrade,applyUpgrade:apply,reportItem,loadSetup,removeSetup}=btn.dataset;
 if(upgrade)return openUpgrade(upgrade);
 if(apply){
  const change=()=>{
    const latest=readLocal(currentStorageKey());
    if(latest){try{state=verify(JSON.parse(latest));}catch{return;}}
    applyUpgrade(apply);
  };
  if(navigator.locks?.request)return navigator.locks.request(currentStorageKey(),change);
  return change();
 }
 if(reportItem)return openFeedback(reportItem);
 if(community==='feedback')return openFeedback(null);
 if(community==='create')return createGaragePanel();
 if(community==='profile')return profilePanel();
 if(community==='saveSetup')return saveSetupPanel();
 if(loadSetup){
  const s=(state.setups||[]).find(it=>it.id===loadSetup);if(!s)return;
  state.settings={preset:'custom',rotationDate:S12_ROTATION.date,...s.prefs,carOrder:s.prefs.carOrder??personalCarOrder?.slice()??null,track:s.track};readPrefs();save();show('race',false);toast(bi('Prioridades y circuito cargados','Priorities and circuit loaded'));
 }
 if(removeSetup){
  if(!confirm(bi('¿Eliminar este setup guardado?','Delete this saved setup?')))return;
  state.setups=(state.setups||[]).filter(it=>it.id!==removeSetup);save();show('race',false);
 }
});
document.addEventListener('change',e=>{
 const node=e.target;
 if(node.id==='language')return setLanguage(node.value);
 if(node.id==='switchGarage')return switchGarage(node.value);
 if(node.id==='upgradeTarget'&&upgradeView){
   const x=pick(upgradeView.id), n=Number(node.value);
   if(!Number.isInteger(n)||n<=upgradeView.from||n>(max(x)??99))return;
   upgradeView.to=n;$('#upgradeQuote').innerHTML=upgradeDetails(x,upgradeView.from,n);
 }
});
dlg.addEventListener('submit',e=>{
 const f=e.target;
 if(f.id==='pitProfile'){
  const name=f.elements.pilot.value.trim();if(!name)return;
  state.name=name;state.team=f.elements.team.value.trim();state.theme=f.elements.color.value;state.series=Number(f.elements.profileSeries.value);
  applyColors();return complete(bi('Perfil actualizado','Profile updated'));
 }
 if(f.id==='pitNewGarage')return createGarage(f);
 if(f.id==='pitSetup')return storeSetup(f);
 if(f.id==='pitFeedback')return submitFeedback(f);
});
window.addEventListener('storage',e=>{
 if(e.key!==currentStorageKey()||!e.newValue)return;
 try{state=verify(JSON.parse(e.newValue));applyColors();readPrefs();if(!dlg.open)show(null,false);}catch{}
});
applyColors();observeLanguage();
