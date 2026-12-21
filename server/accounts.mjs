import {createHash,randomBytes} from 'node:crypto';
import {mkdir,readdir,readFile,writeFile,rm,stat} from 'node:fs/promises';
import {join} from 'node:path';
const DAY=864e5, SESSION_MS=30*DAY, MAX_GARAGE=1024*1024;
const sha=s=>createHash('sha256').update(s).digest('hex');
const hits=new Map();
function limited(ip,max=20,windowMs=6e4){
 const now=Date.now(),list=(hits.get(ip)||[]).filter(t=>now-t<windowMs);list.push(now);hits.set(ip,list);
 if(hits.size>5000)for(const [k,v] of hits)if(!v.some(t=>now-t<windowMs))hits.delete(k);
 return list.length>max;
}
function send(res,status,body,headers={}){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});
 res.end(JSON.stringify(body));
}
async function readJson(req,max){
 const chunks=[];let n=0;
 for await(const c of req){n+=c.length;if(n>max)throw Object.assign(new Error('size'),{status:413});chunks.push(c)}
 try{const o=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(o&&typeof o==='object'&&!Array.isArray(o))return o}catch{}
 throw Object.assign(new Error('fields'),{status:400});
}
function cookies(req){
 const out={};for(const part of (req.headers.cookie||'').split(';')){const i=part.indexOf('=');if(i>0)out[part.slice(0,i).trim()]=decodeURIComponent(part.slice(i+1).trim())}
 return out;
}
const MAX_PHOTO=400*1024;
const slugOk=s=>/^[a-z0-9-]{1,40}$/.test(s);
const slugOf=n=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40);
function imageType(b){
 if(b.length>3&&b[0]===0xff&&b[1]===0xd8&&b[2]===0xff)return 'jpg';
 if(b.length>8&&b.subarray(0,8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])))return 'png';
 if(b.length>12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return 'webp';
 return null;
}
export const photoMime={jpg:'image/jpeg',png:'image/png',webp:'image/webp'};
export async function servePhoto(dataDir,path,seedDir){
 const m=/^\/driver-photos\/([a-z0-9-]{1,40})\.(jpg|png|webp)$/.exec(path);if(!m)return null;
 for(const dir of [join(dataDir,'driver-photos'),seedDir])if(dir)try{return {body:await readFile(join(dir,m[1]+'.'+m[2])),type:photoMime[m[2]]}}catch{}
 return null;
}
export function accountsAPI(db,env=process.env,dataDir='.pit-data',seedDir=null){
 const admins=new Set(String(env.ADMIN_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean));
 const isAdmin=u=>!!u&&admins.has(String(u.email).toLowerCase());
 const photoDir=join(dataDir,'driver-photos');
 const clientId=env.GOOGLE_CLIENT_ID||'';
 const secure=(env.PIT_PUBLIC_ORIGIN||'').startsWith('https://');
 const cookie=(value,maxAge)=>`pit_session=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure?'; Secure':''}`;
 const q={
  upsertUser:db.prepare('INSERT INTO users(id,email,name,picture,created_at,last_login) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET email=excluded.email,name=excluded.name,picture=excluded.picture,last_login=excluded.last_login'),
  addSession:db.prepare('INSERT INTO sessions(token_hash,user_id,expires_ms) VALUES(?,?,?)'),
  bySession:db.prepare('SELECT u.id,u.email,u.name,u.picture FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_ms>?'),
  dropSession:db.prepare('DELETE FROM sessions WHERE token_hash=?'),
  purge:db.prepare('DELETE FROM sessions WHERE expires_ms<=?'),
  getGarage:db.prepare('SELECT data,updated_ms FROM garages WHERE user_id=?'),
  putGarage:db.prepare('INSERT INTO garages(user_id,data,updated_ms) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data,updated_ms=excluded.updated_ms'),
  dropUser:db.prepare('DELETE FROM users WHERE id=?')
 };
 const current=req=>{const t=cookies(req).pit_session;return t?q.bySession.get(sha(t),Date.now())||null:null};
 async function verifyGoogle(credential){
  if(typeof credential!=='string'||credential.length>4096)throw Object.assign(new Error('token'),{status:400});
  const r=await fetch('https://oauth2.googleapis.com/tokeninfo?id_token='+encodeURIComponent(credential),{signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Object.assign(new Error('token'),{status:401});
  const p=await r.json();
  const okIss=p.iss==='accounts.google.com'||p.iss==='https://accounts.google.com';
  if(p.aud!==clientId||!okIss||Number(p.exp)*1000<Date.now()||String(p.email_verified)!=='true'||!p.sub)throw Object.assign(new Error('token'),{status:401});
  return p;
 }
 return async function handle(req,res,path){
  if(!['/api/config','/api/me','/api/logout','/api/garage','/api/account','/api/driver-photos','/api/admin/driver-photo'].includes(path)&&path!=='/api/auth/google')return false;
  try{
   const ip=req.socket.remoteAddress||'local',write=!['GET','HEAD'].includes(req.method);
   if(write&&req.headers['x-pit']!=='1')return send(res,403,{error:'csrf'}),true;
   if(path==='/api/driver-photos'&&req.method==='GET'){
    const out={};for(const dir of [seedDir,photoDir])if(dir)try{for(const f of await readdir(dir)){const m=/^([a-z0-9-]+)\.(jpg|png|webp)$/.exec(f);if(m)out[m[1]]='/driver-photos/'+f+'?v='+Math.floor((await stat(join(dir,f))).mtimeMs/1000)}}catch{}
    return send(res,200,{photos:out},{'Cache-Control':'public, max-age=60'}),true;
   }
   if(path==='/api/config'&&req.method==='GET')return send(res,200,{googleClientId:clientId||null}),true;
   if(path==='/api/me'&&req.method==='GET'){const u=current(req);return send(res,200,{user:u?{name:u.name,email:u.email,picture:u.picture,admin:isAdmin(u)}:null}),true}
   if(path==='/api/auth/google'&&req.method==='POST'){
    if(!clientId)return send(res,503,{error:'disabled'}),true;
    if(limited(ip))return send(res,429,{error:'rate'}),true;
    const {credential}=await readJson(req,8192),p=await verifyGoogle(credential),now=new Date().toISOString();
    q.upsertUser.run(p.sub,p.email,String(p.name||'').slice(0,120),String(p.picture||'').slice(0,500),now,now);
    q.purge.run(Date.now());
    const token=randomBytes(32).toString('base64url');q.addSession.run(sha(token),p.sub,Date.now()+SESSION_MS);
    return send(res,200,{user:{name:p.name||null,email:p.email,picture:p.picture||null}},{'Set-Cookie':cookie(token,SESSION_MS/1000)}),true;
   }
   if(path==='/api/logout'&&req.method==='POST'){
    const t=cookies(req).pit_session;if(t)q.dropSession.run(sha(t));
    return send(res,200,{ok:true},{'Set-Cookie':cookie('',0)}),true;
   }
   const user=current(req);
   if(!user)return send(res,401,{error:'auth'}),true;
   if(path==='/api/admin/driver-photo'){
    if(!isAdmin(user))return send(res,403,{error:'admin'}),true;
    const slug=slugOf(new URL(req.url,'http://x').searchParams.get('name'));
    if(!slugOk(slug))return send(res,400,{error:'name'}),true;
    await mkdir(photoDir,{recursive:true});
    const drop=async()=>{for(const e of ['jpg','png','webp'])await rm(join(photoDir,slug+'.'+e),{force:true})};
    if(req.method==='DELETE'){await drop();return send(res,200,{ok:true}),true}
    if(req.method==='PUT'){
     const chunks=[];let n=0;for await(const c of req){n+=c.length;if(n>MAX_PHOTO)return send(res,413,{error:'size'}),true;chunks.push(c)}
     const buf=Buffer.concat(chunks),ext=imageType(buf);if(!ext)return send(res,415,{error:'format'}),true;
     await drop();await writeFile(join(photoDir,slug+'.'+ext),buf);return send(res,200,{ok:true,slug}),true;
    }
    return send(res,405,{error:'method'}),true;
   }
   if(path==='/api/garage'&&req.method==='GET'){
    const row=q.getGarage.get(user.id);
    return send(res,200,row?{data:JSON.parse(row.data),updated:row.updated_ms}:{data:null}),true;
   }
   if(path==='/api/garage'&&req.method==='PUT'){
    if(limited(ip+':put',60))return send(res,429,{error:'rate'}),true;
    const {data}=await readJson(req,MAX_GARAGE+2048);
    if(!data||typeof data!=='object'||Array.isArray(data))return send(res,400,{error:'fields'}),true;
    const text=JSON.stringify(data);if(text.length>MAX_GARAGE)return send(res,413,{error:'size'}),true;
    q.putGarage.run(user.id,text,Date.now());return send(res,200,{ok:true,updated:Date.now()}),true;
   }
   if(path==='/api/account'&&req.method==='DELETE'){
    q.dropUser.run(user.id);return send(res,200,{ok:true},{'Set-Cookie':cookie('',0)}),true;
   }
   return send(res,405,{error:'method'}),true;
  }catch(e){return send(res,e.status||400,{error:e.message||'error'}),true}
 };
}
