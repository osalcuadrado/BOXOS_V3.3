import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {DatabaseSync} from 'node:sqlite';
import {mkdir,readFile,writeFile,rm,readdir} from 'node:fs/promises';
import {resolve,join,extname,relative} from 'node:path';
import {feedbackAPI} from './feedback.mjs';
import {accountsAPI,servePhoto} from './accounts.mjs';
import {portableZip} from '../scripts/package.mjs';
const root=resolve(import.meta.dirname,'..'), pub=join(root,'public'), data=resolve(process.env.PIT_DATA_DIR||join(root,'.pit-data'));
await mkdir(join(data,'images'),{recursive:true});
const db=new DatabaseSync(join(data,'feedback.sqlite'));
db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS site_migrations(name TEXT PRIMARY KEY);');
for(const name of (await readdir(join(root,'drizzle'))).filter(n=>n.endsWith('.sql')).sort()){
 if(db.prepare('SELECT 1 FROM site_migrations WHERE name=?').get(name))continue;
 db.exec('BEGIN IMMEDIATE');
 try{if(!db.prepare('SELECT 1 FROM site_migrations WHERE name=?').get(name)){db.exec(await readFile(join(root,'drizzle',name),'utf8'));db.prepare('INSERT INTO site_migrations VALUES (?)').run(name);}db.exec('COMMIT');}
 catch(e){db.exec('ROLLBACK');throw e;}
}
if(process.argv.includes('--feedback')){
 const reports=db.prepare('SELECT id,created_at,language,category,item_name,section,message,attachment_path FROM feedback ORDER BY created_ms DESC').all();
 console.log(JSON.stringify(reports,null,2));db.close();process.exit(0);
}
const binding={prepare(sql){const q=db.prepare(sql);const statement=args=>({first:async()=>q.get(...args)||null,run:async()=>({meta:{changes:Number(q.run(...args).changes)}}),bind:(...values)=>statement(values)});return statement([]);}};
const bucket={
 async put(key,bytes,{httpMetadata}){await writeFile(join(data,key),Buffer.concat([Buffer.from(httpMetadata.contentType+'\n'),Buffer.from(bytes)]),{mode:0o600});},
 async get(key){try{const b=await readFile(join(data,key)),ix=b.indexOf(10);return {body:b.subarray(ix+1),httpMetadata:{contentType:b.toString('ascii',0,ix)}};}catch(e){if(e.code==='ENOENT')return null;throw e;}},
 async delete(key){await rm(join(data,key),{force:true});}
};
const accounts=accountsAPI(db,process.env,data,join(pub,'driver-seed'));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8','.woff':'font/woff','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json','.wasm':'application/wasm'};
const argPort=process.argv.indexOf('--port');
const port=Number(process.env.PORT||process.env.SITES_PREVIEW_PORT||(argPort>=0?process.argv[argPort+1]:null)||8787);
createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path.startsWith('/api/')){
   if(await accounts(req,res,path))return;
   const origin=(process.env.PIT_PUBLIC_ORIGIN||'http://'+req.headers.host);
   const args={method:req.method,headers:req.headers};
   if(!['GET','HEAD'].includes(req.method)){args.body=Readable.toWeb(req);args.duplex='half';}
   const response=await feedbackAPI(new Request(new URL(path,origin),args),{DB:binding,BUCKET:bucket},req.socket.remoteAddress||'local');
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
  }
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
  {const ph=await servePhoto(data,path,join(pub,'driver-seed'));if(ph){res.writeHead(200,{'Content-Type':ph.type,'Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'});res.end(ph.body);return;}}
  if(['/downloads/PIT_Box_OS_Web.zip','/downloads/PIT_Box_OS_V3.zip'].includes(path)){
   const bytes=await portableZip(root);
   res.writeHead(200,{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="PIT_Box_OS_V3.zip"','Cache-Control':'no-cache'});res.end(req.method==='HEAD'?undefined:bytes);return;
  }
  const filename=resolve(pub,'.'+decodeURIComponent(path==='/'?'/index.html':path));
  if(relative(pub,filename).startsWith('..')||!Object.hasOwn(mime,extname(filename))){res.writeHead(404).end();return;}
  const bytes=await readFile(filename);res.writeHead(200,{'Content-Type':mime[extname(filename)],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:bytes);
 }catch(e){res.writeHead(e.code==='ENOENT'?404:400).end();}
}).listen(port,process.env.HOST||'0.0.0.0',()=>console.log('PIT Box OS http://localhost:'+port));
