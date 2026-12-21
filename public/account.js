(()=>{
const C=window.PIT_CONFIG||{};
const $$=s=>document.querySelector(s);
const heart='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 21.8l8.8-8.8a5.2 5.2 0 0 0 0-7.4z"/></svg>';
const disc='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.7 7.1L4 20.5l1.400-4.8A8 8 0 1 1 21 12z"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/></svg>';
const safeUrl=u=>{try{let x=new URL(u);return /^https?:$/.test(x.protocol)?x.href:null}catch{return null}};
const link=(u,t,cls='btn')=>{let h=safeUrl(u);return h?`<a class="${cls}" href="${esc(h)}" target="_blank" rel="noopener noreferrer">${t}</a>`:''};
let me=null,gsi=false,cfg=null,timer=null,syncing=false,status='';

function mount(){
 const end=$$('header .end');if(!end||$$('#supportBtn'))return;
 const mk=(tag,id,html,extra={})=>{let e=document.createElement(tag);e.id=id;e.className='plain topIcon';e.innerHTML=html;for(const k in extra)e.setAttribute(k,extra[k]);return e};
 const sup=mk('button','supportBtn',heart+'<span>'+bi('Apoyar','Support')+'</span>',{type:'button','aria-label':bi('Apoyar el proyecto','Support the project')});
 end.insertBefore(sup,end.firstChild);
 const h=safeUrl(C.discord);
 if(h){const d=mk('a','discordBtn',disc+'<span>Discord</span>',{href:h,target:'_blank',rel:'noopener noreferrer','aria-label':'Discord'});end.insertBefore(d,sup.nextSibling)}
 const foot=$$('footer .footer-actions');
 if(foot&&h&&!$$('#discordFoot')){const a=document.createElement('a');a.id='discordFoot';a.className='plain';a.href=h;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Discord';foot.prepend(a)}
}
function authBtn(){
 const end=$$('header .end');if(!end||!cfg?.googleClientId)return;
 let b=$$('#authBtn');if(!b){b=document.createElement('button');b.id='authBtn';b.type='button';b.className='plain topIcon';end.insertBefore(b,$$('#supportBtn'))}
 b.innerHTML=me?(me.picture?`<img class="gAvatar" src="${esc(me.picture)}" alt="" referrerpolicy="no-referrer">`:'')+'<span>'+esc((me.name||me.email).split(' ')[0])+'</span>':'<span>'+bi('Entrar con Google','Sign in with Google')+'</span>';
}
function support(){
 const list=(C.donations||[]).map(d=>link(d.url,esc(d.name)+(d.note?` <small>· ${esc(d.note)}</small>`:''),'btn primary')).join('');
 modal(bi('Apoya PIT','Support PIT'),`<div class="read"><p>${esc(C.donationNote||'')}</p></div>
  <div class="stack">${list||`<p class="hint">${bi('Pronto habrá enlaces de donación disponibles.','Donation links will be available soon.')}</p>`}</div>
  <div class="cost"><b>${bi('Qué financia','What it covers')}</b><p>${bi('Servidor, dominio, actualización del catálogo cada rotación y nuevas funciones. Donar es voluntario y no desbloquea nada: todo PIT sigue siendo gratis.','Server, domain, catalogue updates every rotation and new features. Donating is voluntary and unlocks nothing: PIT stays free.')}</p></div>
  <div class="stack">${link(C.discord,disc+' '+bi('Únete a la comunidad en Discord','Join the community on Discord'),'btn')}</div>`,bi('GRACIAS','THANK YOU'));
}
function account(){
 if(!me){
  modal(bi('Entrar con Google','Sign in with Google'),`<p>${bi('Guarda tu garaje en tu cuenta para abrirlo desde cualquier dispositivo. Solo usamos tu nombre, correo y foto para identificarte.','Save your garage to your account and open it on any device. We only use your name, email and photo to identify you.')}</p><div id="gBtn" class="stack"></div><p class="hint">${bi('Sin cuenta, todo sigue funcionando y se guarda en este navegador.','Without an account everything keeps working and is stored in this browser.')}</p>`,'CUENTA');
  if(window.google?.accounts?.id)google.accounts.id.renderButton($$('#gBtn'),{theme:'filled_black',size:'large',text:'signin_with',shape:'pill',locale:language,width:280});
  else $$('#gBtn').textContent=bi('No se pudo cargar Google. Revisa tu conexión.','Could not load Google. Check your connection.');
  return;
 }
 modal(bi('Tu cuenta','Your account'),`<div class="read"><p><b>${esc(me.name||'')}</b><br>${esc(me.email)}</p><p class="hint" id="syncState">${esc(status||bi('Sincronización activa.','Sync is on.'))}</p></div>
  <div class="stack"><button type="button" class="btn primary" id="syncNow">${bi('Guardar ahora en mi cuenta','Save to my account now')}</button><button type="button" class="btn" id="logoutBtn">${bi('Cerrar sesión','Sign out')}</button></div>
  <div class="stack danger"><button type="button" class="btn" id="delAsk">${bi('Eliminar mi cuenta y mis datos','Delete my account and data')}</button></div>`,'CUENTA');
}
const hdr={'Content-Type':'application/json','X-PIT':'1'};
const api=(p,o={})=>fetch(p,{credentials:'same-origin',...o,headers:{...(o.body?hdr:{'X-PIT':'1'}),...(o.headers||{})}});
function payload(){let photos=driverPhotos(),p=JSON.stringify(photos);return {v:1,state,photos:p.length<500000?photos:{}}}
async function push(){
 if(!me||syncing)return;syncing=true;
 try{const r=await api('/api/garage',{method:'PUT',body:JSON.stringify({data:payload()})});status=r.ok?bi('Guardado en tu cuenta.','Saved to your account.'):bi('No se pudo guardar en tu cuenta.','Could not save to your account.');if(!r.ok&&r.status===401){me=null;authBtn()}}
 catch{status=bi('Sin conexión. Se reintentará al guardar.','Offline. Will retry on next save.')}
 syncing=false;const s=$$('#syncState');if(s)s.textContent=status;
}
function queue(){if(!me)return;clearTimeout(timer);timer=setTimeout(push,2500)}
function adopt(data){
 const incoming=verify(data.state);state=incoming;
 if(data.photos&&typeof data.photos==='object'){try{localStorage.setItem(photoKey,JSON.stringify(data.photos))}catch{}}
 applyColors();readPrefs();startCompare('d');dlg.open&&dlg.close();save();show(null,false);toast(bi('Garaje cargado desde tu cuenta','Garage loaded from your account'));
}
async function pull(){
 try{
  const r=await api('/api/garage');if(!r.ok)return;const j=await r.json();
  if(!j.data){await push();return}
  const same=JSON.stringify(j.data.state)===JSON.stringify(state);
  if(same){status=bi('Sincronización activa.','Sync is on.');return}
  modal(bi('Tienes un garaje guardado','You have a saved garage'),`<p>${bi('Tu cuenta ya tiene un garaje distinto al de este dispositivo. ¿Cuál quieres conservar?','Your account already has a garage that differs from this device. Which one do you want to keep?')}</p><div class="stack"><button type="button" class="btn primary" id="useCloud">${bi('Usar el de mi cuenta','Use my account’s garage')}</button><button type="button" class="btn" id="useLocal">${bi('Subir el de este dispositivo','Upload this device’s garage')}</button></div>`,'CUENTA');
  window.__pitCloud=j.data;
 }catch{}
}
async function onCredential(resp){
 try{
  const r=await api('/api/auth/google',{method:'POST',body:JSON.stringify({credential:resp.credential})});
  if(!r.ok)throw 0;me=(await r.json()).user;authBtn();dlg.open&&dlg.close();toast(bi('Sesión iniciada','Signed in'));await pull();
 }catch{toast(bi('No se pudo iniciar sesión','Sign-in failed'))}
}
function loadGsi(){
 return new Promise(res=>{
  if(window.google?.accounts?.id)return res(true);
  const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=()=>res(true);s.onerror=()=>res(false);document.head.appendChild(s);
 });
}
async function loadPhotos(){
 try{const r=await fetch('/api/driver-photos');if(!r.ok||!(r.headers.get('content-type')||'').includes('json'))return;
  window.communityPhotos=(await r.json()).photos||{};if(Object.keys(window.communityPhotos).length&&!dlg.open)show(null,false)}catch{}
}
window.pitIsAdmin=()=>!!me?.admin;
function square(file,size=256){
 return new Promise((ok,no)=>{const img=new Image(),u=URL.createObjectURL(file);
  img.onload=()=>{const s=Math.min(img.width,img.height),c=document.createElement('canvas');c.width=c.height=size;
   c.getContext('2d').drawImage(img,(img.width-s)/2,Math.max(0,(img.height-s)/2),s,s,0,0,size,size);URL.revokeObjectURL(u);
   c.toBlob(b=>b?ok(b):no(),'image/webp',.85)};
  img.onerror=()=>{URL.revokeObjectURL(u);no()};img.src=u});
}
document.addEventListener('change',async e=>{
 const t=e.target;if(t.id!=='adminPhoto'||!t.files?.[0])return;
 try{
  const blob=await square(t.files[0]);
  const r=await fetch('/api/admin/driver-photo?name='+encodeURIComponent(t.dataset.name),{method:'PUT',credentials:'same-origin',headers:{'X-PIT':'1','Content-Type':blob.type||'image/webp'},body:blob});
  if(!r.ok)throw 0;await loadPhotos();toast(bi('Foto publicada para todos','Photo published for everyone'));if(editing)edit(editing);
 }catch{toast(bi('No se pudo subir la foto','Could not upload the photo'))}
});
document.addEventListener('click',async e=>{
 const t=e.target.closest('#adminPhotoClear');if(!t)return;
 try{await fetch('/api/admin/driver-photo?name='+encodeURIComponent(t.dataset.name),{method:'DELETE',credentials:'same-origin',headers:{'X-PIT':'1'}});
  window.communityPhotos={};await loadPhotos();show(null,false);if(editing)edit(editing)}catch{}
});
async function boot(){
 mount();loadPhotos();
 try{
  const r=await fetch('/api/config',{credentials:'same-origin'});
  if(!r.ok||!(r.headers.get('content-type')||'').includes('json'))return;
  cfg=await r.json();if(!cfg?.googleClientId)return;
 }catch{return}
 const mr=await api('/api/me').then(r=>r.ok?r.json():null).catch(()=>null);me=mr?.user||null;authBtn();
 gsi=await loadGsi();
 if(gsi)google.accounts.id.initialize({client_id:cfg.googleClientId,callback:onCredential,auto_select:false,ux_mode:'popup'});
 if(me){await pull()}
}
function relabel(){
 const s=$$('#supportBtn');if(s){s.innerHTML=heart+'<span>'+bi('Apoyar','Support')+'</span>';s.setAttribute('aria-label',bi('Apoyar el proyecto','Support the project'))}
 authBtn();
}
document.addEventListener('change',e=>{if(e.target.id==='language')setTimeout(relabel,60)});
document.addEventListener('click',async e=>{
 const t=e.target.closest('button');if(!t)return;
 if(t.id==='supportBtn')return support();
 if(t.id==='authBtn')return account();
 if(t.id==='useCloud'){try{adopt(window.__pitCloud)}catch{toast(bi('El garaje de la cuenta no es válido','The account garage is not valid'))}return}
 if(t.id==='useLocal'){dlg.close();await push();toast(bi('Garaje subido a tu cuenta','Garage uploaded to your account'));return}
 if(t.id==='syncNow'){await push();return}
 if(t.id==='logoutBtn'){await api('/api/logout',{method:'POST',body:'{}'});me=null;status='';dlg.close();authBtn();toast(bi('Sesión cerrada','Signed out'));return}
 if(t.id==='delAsk'){t.id='delGo';t.textContent=bi('Confirmar: borrar cuenta y datos','Confirm: delete account and data');t.classList.add('primary');return}
 if(t.id==='delGo'){await api('/api/account',{method:'DELETE',body:'{}'});me=null;dlg.close();authBtn();toast(bi('Cuenta eliminada','Account deleted'))}
});
if(typeof save==='function'){const base=save;save=function(){base.apply(this,arguments);queue()}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
