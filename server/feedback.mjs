const MAX_FILE = 600 * 1024;
const MAX_BODY = Math.ceil(MAX_FILE / 3) * 4 + 12000;
const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const reply = (status, body) => Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const error = (status, code) => Object.assign(new Error(code), {status, code});
const insertReport = `INSERT INTO feedback (id,created_at,category,language,item_id,item_name,section,message,attachment_path,content_type,actor_window,created_ms)
 SELECT ?,?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM feedback WHERE actor_window=? AND created_ms>?) < 10 ON CONFLICT(id) DO NOTHING`;

async function payload(request) {
  if (!(request.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) throw error(415,'format');
  if (Number(request.headers.get('content-length')) > MAX_BODY) throw error(413,'size');
  if (!request.body) throw error(400,'fields');
  const stream=request.body.getReader(), chunks=[]; let count=0;
  for (;;) {
    const {done,value}=await stream.read(); if(done)break;
    count+=value.length;
    if(count>MAX_BODY){await stream.cancel();throw error(413,'size');}
    chunks.push(value);
  }
  let obj;
  try{obj=JSON.parse(await new Blob(chunks).text());}catch{throw error(400,'fields');}
  if(!obj || typeof obj!=='object' || Array.isArray(obj))throw error(400,'fields');
  return obj;
}
function textField(value,max,required=false) {
  if(value==null&&!required)return null;
  if(typeof value!=='string'||value.length>max||required&&!value.trim())throw error(400,'fields');
  return value.trim()||null;
}
function getFile(value) {
  if(value==null)return null;
  if(typeof value!=='string')throw error(400,'image');
  const match=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if(!match)throw error(400,'image');
  let bytes;try{bytes=Uint8Array.from(atob(match[2]), s=>s.charCodeAt(0));}catch{throw error(400,'image');}
  if(bytes.length>MAX_FILE)throw error(413,'size');
  const sig=(p,at=0)=>p.every((n,i)=>bytes[at+i]===n);
  const ok=match[1]==='png'?sig([137,80,78,71,13,10,26,10]):match[1]==='jpeg'?sig([255,216,255]):sig([82,73,70,70])&&sig([87,69,66,80],8);
  if(!ok||bytes.length<16)throw error(400,'image');
  return {bytes,type:'image/'+match[1]};
}
async function windowId(actor) {
  const day=new Date().toISOString().slice(0,10);
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(day+'|'+actor));
  return Array.from(new Uint8Array(bytes).slice(0,12), b=>b.toString(16).padStart(2,'0')).join('');
}
export async function feedbackAPI(request,env,actor='local') {
  const url=new URL(request.url), path=url.pathname;
  try{
    if(path==='/api/feedback/status'&&request.method==='GET'){
      if(!env.DB || !env.BUCKET)throw error(503,'unavailable');
      await env.DB.prepare('SELECT id FROM feedback LIMIT 1').first();
      return reply(200,{available:true,attachments:true});
    }
    if(path.startsWith('/api/feedback/attachment/')&&request.method==='GET'){
      const token=path.split('/').pop();
      if(!uuidPattern.test(token))return reply(404,{error:'missing'});
      const photo=await env.BUCKET.get('images/'+token);
      if(!photo)return reply(404,{error:'missing'});
      return new Response(photo.body,{headers:{'Content-Type':photo.httpMetadata?.contentType||'application/octet-stream','Content-Disposition':'inline','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; sandbox"}});
    }
    if(path!=='/api/feedback')return reply(404,{error:'missing'});
    if(request.method!=='POST')return reply(405,{error:'method'});
    if(!env.DB||!env.BUCKET)throw error(503,'unavailable');
    const origin=request.headers.get('origin');
    if(origin&&origin!==url.origin)throw error(403,'origin');
    const v=await payload(request);
    if(!uuidPattern.test(v.ticket)||!['issue','stats','idea','other'].includes(v.category)||!['en','es'].includes(v.language)||v.website)throw error(400,'fields');
    const message=textField(v.message,2500,true);
    if(message.length<5)throw error(400,'fields');
    const item=textField(v.itemId,64), label=textField(v.itemName,140), section=textField(v.section,36,true), file=getFile(v.image);
    const id=v.ticket.toLowerCase();
    const exists=()=>env.DB.prepare('SELECT id FROM feedback WHERE id=?').bind(id).first();
    if(await exists())return reply(200,{receipt:id});
    const now=Date.now(),bucket=await windowId(actor),token=file?crypto.randomUUID():null, attachment=token?'/api/feedback/attachment/'+token:null;
    if(file)await env.BUCKET.put('images/'+token,file.bytes,{httpMetadata:{contentType:file.type}});
    try {
      const result=await env.DB.prepare(insertReport).bind(id,new Date(now).toISOString(),v.category,v.language,item,label,section,message,attachment,file?.type||null,bucket,now,bucket,now-600000).run();
      if(result.meta.changes)return reply(201,{receipt:id});
    }catch(e){if(file)await env.BUCKET.delete('images/'+token);throw e;}
    if(file)await env.BUCKET.delete('images/'+token);
    return await exists()?reply(200,{receipt:id}):reply(429,{error:'later'});
  }catch(e){return reply(e.status||503,{error:e.code||'unavailable'});}
}
