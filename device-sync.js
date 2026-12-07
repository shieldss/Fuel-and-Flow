export const SYNC_KEY='fuel-and-flow-private-device-v1';
export const MAX_SYNC_BYTES=4*1024*1024;
const hex=/^[0-9a-f]{64}$/;
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const aad=encoder.encode('fuel-and-flow device sync v1');
const keysToKeep=['theme','themeBase','themeAccent','themeFont'];
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const own=(o,k)=>Object.hasOwn(o,k)?o[k]:undefined;
const clone=v=>structuredClone(v);
export function normalizePair({url,key}){
 let worker;try{worker=new URL(url);}catch{throw Error('Enter your private Sync Worker’s HTTPS address.');}
 if(worker.protocol!=='https:'||!worker.hostname.endsWith('.workers.dev')||worker.username||worker.password||worker.port||worker.pathname!=='/'||worker.search||worker.hash)throw Error('Enter your private Sync Worker’s HTTPS address.');
 if(typeof key!=='string'||!hex.test(key.trim().toLowerCase()))throw Error('Enter the 64-character private pairing key.');
 return {url:worker.origin,key:key.trim().toLowerCase()};
}
export function readPair(storage=localStorage){
 try{const saved=JSON.parse(storage.getItem(SYNC_KEY));return {...normalizePair(saved),active:saved.active===true,last:saved.last||null};}catch{return null;}
}
export function recordForSync(state){
 const data=clone(state);
 delete data.lookupSettings;delete data.backupSettings;
 for(const key of keysToKeep)delete data.profile[key];
 return data;
}
export function applyDeviceSettings(record,local){
 const data=clone(record);
 data.lookupSettings=clone(local.lookupSettings);data.backupSettings=clone(local.backupSettings);
 for(const key of keysToKeep)if(Object.hasOwn(local.profile,key))data.profile[key]=local.profile[key];
 return data;
}
export function sameValue(a,b){
 if(a===b)return true;
 if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>sameValue(v,b[i]));
 if(!object(a)||!object(b))return false;
 const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&sameValue(a[k],b[k]));
}
const indexed=xs=>Array.isArray(xs)&&xs.every(x=>object(x)&&typeof x.id==='string'&&x.id)&&new Set(xs.map(x=>x.id)).size===xs.length;
export function mergeRecords(base,local,remote,prefer=null){
 const conflicts=[];
 function merge(b,l,r,path){
  if(sameValue(l,r))return l;
  if(sameValue(l,b))return r;
  if(sameValue(r,b))return l;
  // Independently created plans for the same date must not silently concatenate meals.
  if(b===undefined&&path.length===2&&path[0]==='plans'&&object(l)&&object(r)){
   conflicts.push({path,local:l,cloud:r});return prefer==='cloud'?r:l;
  }
  if((b===undefined||object(b))&&object(l)&&object(r)){
   const root=b??{};
   const names=new Set([...Object.keys(l),...Object.keys(r),...Object.keys(root)]);
   return Object.fromEntries([...names].map(k=>[k,merge(own(root,k),own(l,k),own(r,k),[...path,k])]).filter(([,v])=>v!==undefined));
  }
  if((b===undefined||indexed(b))&&indexed(l)&&indexed(r)){
   const map=x=>Object.fromEntries((x||[]).map(v=>[v.id,v]));
   const bm=map(b),lm=map(l),rm=map(r),ids=new Set([...l,...r].map(v=>v.id));
   return [...ids].map(id=>merge(own(bm,id),own(lm,id),own(rm,id),[...path,lm[id]?.name||lm[id]?.title||rm[id]?.name||rm[id]?.title||id])).filter(v=>v!==undefined);
  }
  conflicts.push({path,local:l,cloud:r});return prefer==='cloud'?r:l;
 }
 return {merged:merge(base,local,remote,[]),conflicts};
}
async function digest(key,label){return new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode('fuel-and-flow-sync-v1/'+label+'/'+key)));}
const hexSafe=b=>Array.from(b,n=>n.toString(16).padStart(2,'0')).join('');
export const syncAccessSecret=async key=>hexSafe(await digest(key,'access'));
async function dataKey(key){return crypto.subtle.importKey('raw',await digest(key,'encryption'),'AES-GCM',false,['encrypt','decrypt']);}
function b64(bytes){
 let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s);
}
export async function encryptRecord(key,record){
 const data=encoder.encode(JSON.stringify(record));if(data.length>MAX_SYNC_BYTES)throw Error('Diary exceeds the 4 MB sync limit. Your local data is unchanged.');
 const iv=crypto.getRandomValues(new Uint8Array(12)),cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},await dataKey(key),data));
 const out=new Uint8Array(iv.length+cipher.length);out.set(iv);out.set(cipher,iv.length);return b64(out);
}
export async function decryptRecord(key,envelope){
 try{
  if(typeof envelope!=='string'||envelope.length>Math.ceil((MAX_SYNC_BYTES+28)/3)*4)throw Error('Bad envelope');
  const a=Uint8Array.from(atob(envelope),c=>c.charCodeAt(0));if(a.length<29)throw Error('Bad envelope');
  return JSON.parse(decoder.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12),additionalData:aad},await dataKey(key),a.slice(12))));
 }catch{throw Error('Could not decrypt the cloud diary. Check the pairing key; nothing was replaced.');}
}
async function request(pair,method,body,send){
 const {url,key}=normalizePair(pair);let response;
 try{response=await send(url+'/v1/diary',{method,headers:{Authorization:'Bearer '+await syncAccessSecret(key),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});}
 catch{throw Error('Could not reach private sync. Your diary is still on this device.');}
 if(response.status===401)throw Error('Pairing key not accepted by this Worker.');
 if(response.status===409)return {retry:true};
 if(!response.ok)throw Error('Private sync did not finish. Your local diary is unchanged.');
 const data=await response.json();
 if(data?.service!=='fuel-and-flow-device-sync-v1'||!Number.isSafeInteger(data.rev)||data.rev<0)throw Error('That is not a private Fuel & Flow Sync Worker.');
 return data;
}
export async function getCloud(pair,send=fetch){
 const r=await request(pair,'GET',null,send);
 if(r.rev===0&&r.envelope===null)return {rev:0,record:null};
 if(r.rev===0)throw Error('Unexpected sync response.');
 return {rev:r.rev,record:await decryptRecord(pair.key,r.envelope)};
}
export async function putCloud(pair,rev,record,send=fetch){
 const r=await request(pair,'PUT',{rev,envelope:await encryptRecord(pair.key,record)},send);if(r.retry)return r;
 if(r.rev!==rev+1)throw Error('Private sync did not confirm the new revision.');
 return r;
}
function baseStore(pair,action,value){
 return new Promise((resolve,reject)=>{
  const dbOpen=indexedDB.open('fuel-and-flow-sync-baseline',1);
  dbOpen.onupgradeneeded=()=>dbOpen.result.createObjectStore('baseline');
  dbOpen.onerror=()=>reject(Error('Could not open local sync storage.'));
  dbOpen.onsuccess=()=>{
   const db=dbOpen.result,tx=db.transaction('baseline',action==='get'?'readonly':'readwrite'),s=tx.objectStore('baseline');
   const req=action==='get'?s.get(pair.url):action==='delete'?s.delete(pair.url):s.put(value,pair.url);
   tx.oncomplete=()=>{db.close();resolve(req.result);};
   tx.onabort=tx.onerror=()=>{db.close();reject(Error('Could not save local sync state.'));};
  };
 });
}
export const getSyncBase=pair=>baseStore(pair,'get');
export const setSyncBase=(pair,record)=>baseStore(pair,'put',record);
export const clearSyncBase=pair=>baseStore(pair,'delete');
