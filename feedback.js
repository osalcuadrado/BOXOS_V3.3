'use strict';
let feedbackSession=null;
function openFeedback(itemId){
 const item=itemId?pick(itemId):null;
 feedbackSession={ticket:crypto.randomUUID(),itemId:item?.id||null,section:view,busy:false};
 modal(bi('Enviar feedback','Send feedback'),`<form id="pitFeedback" class="feedback-form">
 ${item?`<div class="cost"><small>${bi('Ficha','Card')}</small><h3 translate="no">${esc(nm(item))}</h3><span>${esc(legacyText(edition(item)||item.group||'Boost'))}</span></div>`:''}
 ${field(bi('Tipo de comentario','Feedback type'),select('feedbackType',{stats:bi('Corregir datos o costos','Correct stats or costs'),issue:bi('Reportar un problema','Report a problem'),idea:bi('Sugerir una mejora','Suggest an improvement'),other:bi('Otro','Other')},item?'stats':'idea',bi('Tipo de comentario','Feedback type')))}
 ${field(bi('Comentario','Message'),`<textarea id="feedbackMessage" required minlength="5" maxlength="2500" placeholder="${bi('¿Qué viste y qué debería aparecer?','What did you see, and what did you expect?')}"></textarea>`)}
 ${field(bi('Captura opcional','Optional screenshot'),`<input id="feedbackImage" type="file" accept="image/png,image/jpeg,image/webp">`)}
 <p class="hint">${bi('Solo el equipo que revisa los reportes recibe tu mensaje y la imagen que elijas.','Your message and the image you select go to the team reviewing feedback.')}</p>
 <input type="text" name="website" tabindex="-1" autocomplete="off" hidden>
 <p id="feedbackIssue" role="status" class="form-issue"></p>${action(bi('Enviar feedback','Send feedback'))}</form>`);
}
async function attachScreenshot(file){
 if(!file)return null;
 if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('image');
 if(file.size>18*1024*1024)throw Error('size');
 const src=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=src;await img.decode();
  const factor=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*factor));canvas.height=Math.max(1,Math.round(img.naturalHeight*factor));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
  for(const quality of [.85,.65,.45]){const str=canvas.toDataURL('image/jpeg',quality);if(str.length<=600*1024*4/3)return str;}
  throw Error('size');
 }finally{URL.revokeObjectURL(src);}
}
async function submitFeedback(form){
 const session=feedbackSession;if(!session||session.busy)return;
 const errorEl=form.querySelector('#feedbackIssue'),button=form.querySelector('[type=submit]'),message=form.elements.feedbackMessage.value.trim();
 if(message.length<5){errorEl.textContent=bi('Escribe al menos cinco caracteres.','Enter at least five characters.');return;}
 session.busy=true;button.disabled=true;errorEl.textContent=bi('Enviando…','Sending…');
 try{
  const image=await attachScreenshot(form.elements.feedbackImage.files[0]);
  const item=session.itemId?pick(session.itemId):null;
  const response=await fetch(new URL('api/feedback',document.baseURI),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ticket:session.ticket,category:form.elements.feedbackType.value,language,itemId:item?.id||null,itemName:item?label(item):null,section:session.section,message,image,website:form.elements.website.value})});
  const result=await response.json().catch(()=>({error:'unavailable'}));
  if(!response.ok||result.receipt!==session.ticket)throw Error(result.error||'unavailable');
  if(feedbackSession!==session||!form.isConnected||!dlg.open)return;
  feedbackSession=null;
  modal(bi('Feedback recibido','Feedback received'),`<p>${bi('Gracias. Guardamos tu reporte para revisarlo.','Thanks. Your report has been saved for review.')}</p>
  <div class="cost"><small>${bi('Folio','Receipt')}</small><p translate="no">${esc(result.receipt)}</p></div><div class="actions"><button class="btn primary" data-action="close">${bi('Listo','Done')}</button></div>`);
 }catch(e){
  const errors={size:bi('La imagen es demasiado grande. Recórtala o selecciona otra.','This image is too large. Crop it or choose another.'),image:bi('Elige una imagen PNG, JPG o WebP.','Choose a PNG, JPG or WebP image.'),later:bi('Ya se enviaron varios reportes. Inténtalo en unos minutos.','Several reports were sent recently. Try again in a few minutes.'),fields:bi('Revisa el comentario y el archivo adjunto.','Check the message and the attachment.')};
  errorEl.textContent=errors[e.message]||bi('El servidor no confirmó el envío. Tu comentario sigue aquí para reintentar.','The server did not confirm receipt. Your message is still here so you can retry.');
 }finally{session.busy=false;button.disabled=false;}
}
