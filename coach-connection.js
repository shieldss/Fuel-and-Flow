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
export async function coachRequest(connection,method,body,send=fetch,path='/device'){
  if(!['/device','/device/review'].includes(path))throw Error('Unknown connection action.');
  const {url,token}=normalizeConnection(connection);
  let res;
  try{res=await send(url+path,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(12000)});}
  catch{throw Error('Could not reach your private connection. Your local logs are unchanged.');}
  if(res.status===404&&path==='/device/review')throw Error('Update your Fuel & Flow coach Worker to turn on connected reviews.');
  if(res.status===401)throw Error('Device key not accepted.');
  if(!res.ok)throw Error('The connection could not complete the request. Your local logs are unchanged.');
  const json=await res.json();
  if(json.service!=='fuel-and-flow-coach-v1')throw Error('This is not a Fuel & Flow connection.');
  return json;
}

export const coachReviewRequest=(connection,method,body,send=fetch)=>coachRequest(connection,method,body,send,'/device/review');
