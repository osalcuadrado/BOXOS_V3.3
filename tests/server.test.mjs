import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createServer} from 'node:net';
test('portable HTTP server, account config and V3 source download',async()=>{
 const data=await mkdtemp(join(tmpdir(),'pit-v3-test-'));
 const probe=createServer();
 await new Promise(ok=>probe.listen(0,'127.0.0.1',ok));
 const port=probe.address().port;
 await new Promise(ok=>probe.close(ok));
 const child=spawn(process.execPath,['server/portable.mjs'],{cwd:resolve(import.meta.dirname,'..'),env:{...process.env,PORT:String(port),HOST:'127.0.0.1',PIT_DATA_DIR:data,GOOGLE_CLIENT_ID:'',ADMIN_EMAILS:'',PIT_PUBLIC_ORIGIN:''},stdio:['ignore','pipe','pipe']});
 const base='http://127.0.0.1:'+port;
 try {
   await new Promise((ok,bad)=>{
     const timer=setTimeout(()=>bad(new Error('server startup timeout')),10000);
     child.once('error',e=>{clearTimeout(timer);bad(e)});
     child.once('exit',code=>{clearTimeout(timer);bad(new Error('server exited '+code))});
     child.stdout.on('data',b=>{if(String(b).includes('PIT Box OS')){clearTimeout(timer);ok()}});
   });
   const html=await fetch(base+'/');assert.equal(html.status,200);
   const page=await html.text();assert.match(page,/PIT · Box OS V3/);
   for(const [,path] of page.matchAll(/<script defer src="([^"]+)"/g)){
     const response=await fetch(base+'/'+path);
     assert.equal(response.status,200,path);
     assert.match(response.headers.get('content-type'),/javascript/);
   }
   const config=await fetch(base+'/api/config');
   assert.equal(config.status,200);
   assert.deepEqual(await config.json(),{googleClientId:null});
   const me=await fetch(base+'/api/me');
   assert.deepEqual(await me.json(),{user:null});
   const photos=await fetch(base+'/api/driver-photos');assert.equal(photos.status,200);
   for(const rarity of ['common','rare','epic'])for(const name of ['albon','alonso','antonelli','bearman','bortoleto','bottas','colapinto','gasly','hadjar','hamilton','hulkenberg','lawson','leclerc','lindblad','norris','ocon','perez','piastri','rafael-camara','russell','sainz','stroll','verstappen']){
     const photo=await fetch(base+'/driver-'+rarity+'/'+name+'.webp');
     assert.equal(photo.status,200,rarity+'/'+name);
     assert.equal(photo.headers.get('content-type'),'image/webp');
     const data=Buffer.from(await photo.arrayBuffer());
     assert.equal(data.toString('ascii',0,4),'RIFF');
     assert.equal(data.toString('ascii',8,12),'WEBP');
   }
   const wasm=await fetch(base+'/pit-engine.wasm');
   assert.ok([200,404].includes(wasm.status));
   if(wasm.ok)assert.equal(wasm.headers.get('content-type'),'application/wasm');
   const download=await fetch(base+'/downloads/PIT_Box_OS_V3.zip');
   assert.equal(download.status,200);
   const zip=Buffer.from(await download.arrayBuffer());
   assert.equal(zip.readUInt32LE(0),0x04034b50);
   for(const file of ['engine/src/lib.rs','scripts/build-engine.mjs','tests/wasm.test.mjs','public/engine.js','server/accounts.mjs'])assert.ok(zip.includes(Buffer.from(file)),file);
   assert.equal((await fetch(base+'/.env')).status,404);
 }finally{
   if(child.exitCode===null&&child.signalCode===null){child.kill();await new Promise(ok=>child.once('close',ok));}
   await rm(data,{recursive:true,force:true});
 }
});
