const encoder=new TextEncoder();
const EVENT='review.requested';
const allowedDomain=/^(?:[a-z0-9-]+\.)*(?:chatgpt\.com|openai\.com)$/;
export const reviewEvent={
 name:EVENT,description:'Occurs only when the Fuel & Flow owner explicitly requests a results review from the app. Retrieve the selected request with get_review_request using the event requestId, then use stage_review_result to return it.',
 delivery:['webhook'],inputSchema:{type:'object',additionalProperties:false},
 payloadSchema:{type:'object',additionalProperties:false,required:['requestId','sample'],properties:{requestId:{type:'string'},sample:{type:'boolean'}}}
};
// Never expose callback paths, queries, tokens, or non-OpenAI hosts in a trace.
export function reviewCallbackTraceOrigin(raw){
 if(typeof raw!=='string')return 'missing';
 try{
  const u=new URL(raw);
  if(u.protocol==='https:'&&allowedDomain.test(u.hostname)&&!u.port&&!u.username&&!u.password)return u.origin;
 }catch{}
 return 'not-allowed';
}
export function reviewCallback(raw,origin='https://chatgpt.com'){
 try{
  const u=new URL(raw);
  if(u.origin===origin&&u.protocol==='https:'&&allowedDomain.test(u.hostname)&&!u.port&&!u.username&&!u.password&&!u.hash&&u.pathname!=='/'&&u.href.length<=2048)return u.href;
 }catch{}
 return null;
}
export function reviewSecret(raw){
 if(typeof raw!=='string'||!/^whsec_[A-Za-z0-9+/]{32,88}={0,2}$/.test(raw))return null;
 try{const out=Uint8Array.from(atob(raw.slice(6)),c=>c.charCodeAt(0));return out.length>=24&&out.length<=64?out:null;}catch{return null;}
}
export async function reviewSubscriptionId(url){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode('fuel-flow-owner:'+EVENT+':'+url)));
 return 'ff-review-'+[...bytes].map(x=>x.toString(16).padStart(2,'0')).join('');
}
export async function signedReviewWebhook(sub,eventId,payload,send=fetch){
 const body=JSON.stringify(payload),timestamp=String(Math.floor(Date.now()/1000));
 const key=await crypto.subtle.importKey('raw',reviewSecret(sub.secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const sig=new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(eventId+'.'+timestamp+'.'+body)));
 return send(sub.url,{method:'POST',redirect:'manual',signal:AbortSignal.timeout(3000),headers:{
  'content-type':'application/json','webhook-id':eventId,'webhook-timestamp':timestamp,
  'webhook-signature':'v1,'+btoa(String.fromCharCode(...sig)),'x-mcp-subscription-id':sub.id
 },body});
}
export const reviewEventPayload=req=>({eventId:'ff-review-'+req.id,name:EVENT,timestamp:new Date(req.created).toISOString(),data:{requestId:req.id,sample:req.sample},cursor:null});
