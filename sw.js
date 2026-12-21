const id="boxos-ui-3-portraits";
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 let u=new URL(e.request.url);
 if(u.origin!==location.origin||e.request.method!=='GET'||!/(\.(woff|png|svg|css))$/.test(u.pathname))return;
 e.respondWith((async()=>{let c=await caches.open(id);try{let v=await fetch(e.request);if(v.ok&&!v.redirected&&v.type==='basic')await c.put(e.request,v.clone());return v}catch(ex){return await c.match(e.request)||Response.error()}})())
});
