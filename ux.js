
(()=>{
const app=document.getElementById('app');if(!app)return;
const $=(s,r=document)=>r.querySelector(s);
function setHeaderVar(){const h=$('header');if(h)document.documentElement.style.setProperty('--hh',h.offsetHeight+'px')}
setHeaderVar();addEventListener('resize',setHeaderVar);
function chips(){
 const f=$('.filters',app),sel=$('#rar',app);
 if(!f||!sel||$('.chipsRow',app))return;
 const row=document.createElement('div');row.className='chipsRow';row.setAttribute('role','group');
 for(const o of sel.options){
  const b=document.createElement('button');b.type='button';b.className='chip';b.dataset.v=o.value;
  b.textContent=o.value===''?(typeof bi==='function'?bi('Todos','All'):'Todos'):o.textContent;
  b.setAttribute('aria-pressed',String(sel.value===o.value));
  b.addEventListener('click',()=>{sel.value=o.value;sel.dispatchEvent(new Event('change',{bubbles:true}));
   row.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.v===sel.value)))});
  row.appendChild(b)}
 f.classList.add('hasChips');f.after(row);
}
function empty(){
 const tabs=$('.tabs',app);if(!tabs||$('.emptyBanner',app))return;
 let zero=false;try{zero=all().every(x=>lv(x)===0&&!qty(x))}catch{}
 if(!zero)return;
 const d=document.createElement('div');d.className='emptyBanner';
 d.innerHTML='<b>'+bi('Tu garaje está en cero','Your garage is empty')+'</b><span>'+bi('Todo aparece bloqueado. Sube el nivel de una ficha con + o importa un respaldo desde Respaldo.','Everything is locked. Raise a card’s level with + or import a backup from Backup.')+'</span>';
 tabs.before(d);
}
function enhance(){chips();empty()}
new MutationObserver(enhance).observe(app,{childList:true,subtree:true});enhance();
document.addEventListener('change',e=>{if(e.target.id==='language'){setTimeout(()=>{$('.chipsRow',app)?.remove();$('.filters',app)?.classList.remove('hasChips');$('.emptyBanner',app)?.remove();enhance()},80)}});
document.addEventListener('keydown',e=>{
 const t=e.target,typing=/INPUT|SELECT|TEXTAREA/.test(t.tagName);
 if(e.key==='/'&&!typing&&!document.querySelector('dialog[open]')){const s=$('#search');if(s){e.preventDefault();s.focus();s.select()}}
 else if(e.key==='Escape'&&t.id==='search'&&t.value){t.value='';t.dispatchEvent(new Event('input',{bubbles:true}))}
});
document.addEventListener('focusin',e=>{if(e.target.matches?.('input[type=number]'))setTimeout(()=>e.target.select?.(),0)});
const up=document.createElement('button');up.type='button';up.id='toTop';up.setAttribute('aria-label','Subir');up.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
up.onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});document.body.appendChild(up);
addEventListener('scroll',()=>up.classList.toggle('show',scrollY>700),{passive:true});
})();
