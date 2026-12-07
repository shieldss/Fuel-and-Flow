const KEY='fuel-and-flow-coach-connection-v1';
export function normalizeConnection({url,token}){
  let endpoint;
  try{endpoint=new URL(url);}catch{throw Error('Enter your private Worker’s HTTPS address.');}
  if(endpoint.protocol!=='https:'||!endpoint.hostname.endsWith('.workers.dev')||endpoint.pathname!=='/'||endpoint.port||endpoint.username||endpoint.password||endpoint.search||endpoint.hash)throw Error('Enter your private Cloudflare Worker’s HTTPS address.');
  token=String(token||'').trim();
  if(!/^[a-f0-9]{64}$/.test(token))throw Error('Enter your 64-character device key.');
  return {url:endpoint.origin,token};
}
export function readConnection(storage=localStorage){
  try{return normalizeConnection(JSON.parse(storage.getItem(KEY)));}catch{return null;}
}
export function saveConnection(connection,storage=localStorage){storage.setItem(KEY,JSON.stringify(normalizeConnection(connection)));}
export function forgetConnection(storage=localStorage){storage.removeItem(KEY);}
const REVIEW_CANCEL='/device/review/cancel', REVIEW_CLEAR='/device/review/clear';
export async function coachRequest(connection,method,body,send=fetch,path='/device'){
  if(!['/device','/device/review','/device/weekly',REVIEW_CANCEL,REVIEW_CLEAR].includes(path))throw Error('Unknown connection action.');
  const {url,token}=normalizeConnection(connection);
  let res;
  try{res=await send(url+path,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(12000)});}
  catch{throw Error('Could not reach your private connection. Your local logs are unchanged.');}
  if(res.status===404&&path==='/device/review')throw Error('Update your Fuel & Flow coach Worker to turn on connected reviews.');
  if(path==='/device/weekly'){
    if(res.status===404)throw Error('Update your Fuel & Flow coach Worker to enable weekly sharing.');
    if(res.status===409){const json=await res.json();if(json.code==='weekly-consent-revoked')return json;}
  }
  const targeted=path===REVIEW_CANCEL||path===REVIEW_CLEAR;
  if(res.status===404&&targeted)throw Error('Update your Fuel & Flow coach Worker to '+(path===REVIEW_CLEAR?'clear':'cancel')+' this review.');
  if(res.status===409&&targeted){
    const json=await res.json();
    if(json.service==='fuel-and-flow-coach-v1'&&json.code===(path===REVIEW_CLEAR?'review-not-completed':'review-not-pending'))return json;
  }
  if(res.status===401)throw Error('Device key not accepted.');
  if(!res.ok)throw Error('The connection could not complete the request. Your local logs are unchanged.');
  const json=await res.json();
  if(json.service!=='fuel-and-flow-coach-v1')throw Error('This is not a Fuel & Flow connection.');
  return json;
}

export const coachReviewRequest=(connection,method,body,send=fetch)=>coachRequest(connection,method,body,send,'/device/review');

async function removeCoachReview(connection,requestId,completed,send){
  const state=completed?'completed':'pending';
  if(typeof requestId!=='string'||!requestId)throw Error('No '+state+' review selected.');
  const json=await coachRequest(connection,'DELETE',{requestId},send,completed?REVIEW_CLEAR:REVIEW_CANCEL);
  if(json.code==='review-not-'+state)return false;
  if(json[completed?'cleared':'cancelled']!==true||json.requestId!==requestId)throw Error('The connection did not confirm '+(completed?'the review was cleared':'cancellation')+'. Check for your review before trying again.');
  return true;
}

export const cancelCoachReview=(connection,requestId,send=fetch)=>removeCoachReview(connection,requestId,false,send);
export const clearCoachReview=(connection,requestId,send=fetch)=>removeCoachReview(connection,requestId,true,send);

export const coachWeeklyRequest=(connection,method,body,send=fetch)=>coachRequest(connection,method,body,send,'/device/weekly');
