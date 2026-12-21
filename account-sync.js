import {ACCOUNT_API_ORIGIN,GOOGLE_CLIENT_ID} from './account-config.js?v=2.24.47';
import {validateBackup} from './core.js?v=2.24.34';
const SESSION='fuel-and-flow-account-session-v1', BINDING='fuel-and-flow-account-binding-v1';
const accountId=/^[a-f0-9]{64}$/;
export const accountConfigured=()=>/^https:\/\/[^/?#]+$/.test(ACCOUNT_API_ORIGIN)&&/^[\w.-]+\.apps\.googleusercontent\.com$/.test(GOOGLE_CLIENT_ID);
export function readAccountBinding(storage=globalThis.localStorage){try{const b=JSON.parse(storage.getItem(BINDING));return accountId.test(b?.accountId||'')&&typeof b.origin==='string'?b:null;}catch{return null;}}
// Non-extractable browser key, encrypted session in IndexedDB; no bearer in localStorage.
export const ACCOUNT_SESSION_MARKER='fuel-and-flow-account-remembered-v1';
let remembered=null,rememberedMarker=null,sessionEpoch=0,renewing=null,lastRenewal=0;
const encoder=new TextEncoder(),decoder=new TextDecoder();
function validSession(s,local=globalThis.localStorage){
 const b=readAccountBinding(local);
 if(!accountConfigured()||!accountId.test(s?.accountId||'')||s.origin!==ACCOUNT_API_ORIGIN||s.scope!=='web'||!new RegExp('^'+s.accountId+'\\.[a-f0-9]{64}$').test(s.token)||!Number.isFinite(s.expiresAt)||s.expiresAt<=Date.now()||b&&(b.accountId!==s.accountId||b.origin!==ACCOUNT_API_ORIGIN))return null;
 return {...s,active:b?.accountId===s.accountId};
}
const sessionMarker=local=>{try{return local?.getItem(ACCOUNT_SESSION_MARKER)||null;}catch{return null;}};
export function readAccountSession(storage=globalThis.sessionStorage,local=globalThis.localStorage){
 try{
  const marker=sessionMarker(local);
  if(remembered&&marker===rememberedMarker)return validSession(remembered,local);
  if(marker)return null;
  return validSession(JSON.parse(storage?.getItem(SESSION)),local);
 }catch{return null;}
}
function sessionRecord(action,marker,value){
 return new Promise((resolve,reject)=>{
  if(!globalThis.indexedDB)return reject(Error('Browser storage unavailable'));
  const req=indexedDB.open('fuel-and-flow-account-vault',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('vault');
  req.onerror=()=>reject(Error('Could not open remembered session'));
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('vault',action==='get'?'readonly':'readwrite'),store=tx.objectStore('vault');
   const op=action==='get'?store.get(marker):action==='delete'?store.delete(marker):store.put(value,marker);
   tx.oncomplete=()=>{db.close();resolve(op.result);};
   tx.onabort=tx.onerror=()=>{db.close();reject(Error('Could not update remembered session'));};
  };
 });
}
async function storeSession(s,marker){
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const iv=crypto.getRandomValues(new Uint8Array(12)),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(marker)},key,encoder.encode(JSON.stringify(s)));
 await sessionRecord('put',marker,{marker,key,iv,cipher});
}
export async function saveAccountSession(s,storage=globalThis.sessionStorage,local=globalThis.localStorage){
 const normalized={...s,origin:ACCOUNT_API_ORIGIN};
 if(!validSession(normalized,local))throw Error('Invalid account session or this browser is linked to another account.');
 const epoch=++sessionEpoch,previous=sessionMarker(local),marker=crypto.randomUUID();
 // Persist a temporary fallback only until the encrypted write succeeds.
 storage?.setItem(SESSION,JSON.stringify(normalized));
 try{
  // Multiple tabs must not replace another tab's newer sign-in or sign-out.
  await storeSession(normalized,marker);
  if(epoch!==sessionEpoch||sessionMarker(local)!==previous){await sessionRecord('delete',marker).catch(()=>{});return false;}
  local.setItem(ACCOUNT_SESSION_MARKER,marker);
  remembered=normalized;rememberedMarker=marker;
  storage?.removeItem(SESSION);
  if(previous&&previous!=='signed-out')void sessionRecord('delete',previous).catch(()=>{});
  return true;
 }catch{
  if(epoch!==sessionEpoch||sessionMarker(local)!==previous)return false;
  // Storage denied: retain only a tab-local session, never a plaintext persistent token.
  remembered=normalized;rememberedMarker=previous;
  return false;
 }
}
export async function restoreAccountSession(storage=globalThis.sessionStorage,local=globalThis.localStorage){
 const marker=sessionMarker(local),epoch=sessionEpoch;
 if(marker==='signed-out'&&!(remembered&&rememberedMarker===marker)){remembered=null;rememberedMarker=null;storage?.removeItem(SESSION);return null;}
 if(marker){
  if(remembered&&rememberedMarker===marker)return readAccountSession(storage,local);
  try{
   const record=await sessionRecord('get',marker);
   if(record?.marker!==marker||epoch!==sessionEpoch||sessionMarker(local)!==marker)return null;
   const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:record.iv,additionalData:encoder.encode(marker)},record.key,record.cipher);
   const s=validSession(JSON.parse(decoder.decode(data)),local);
   if(epoch!==sessionEpoch||sessionMarker(local)!==marker)return null;
   if(s){remembered=s;rememberedMarker=marker;storage?.removeItem(SESSION);return readAccountSession(storage,local);}
  }catch{}
  return null;
 }
 const legacy=readAccountSession(storage,local);
 if(legacy){await saveAccountSession(legacy,storage,local);return readAccountSession(storage,local);}
 return null;
}
export function bindAccount(s,storage=globalThis.localStorage){
 const prior=readAccountBinding(storage);if(prior&&(prior.accountId!==s.accountId||prior.origin!==ACCOUNT_API_ORIGIN))throw Error('This browser is already linked to another account.');
 storage.setItem(BINDING,JSON.stringify({accountId:s.accountId,origin:ACCOUNT_API_ORIGIN}));
}
export async function forgetAccountSession(storage=globalThis.sessionStorage,local=globalThis.localStorage){
 const marker=sessionMarker(local);++sessionEpoch;remembered=null;rememberedMarker=null;lastRenewal=0;
 // The tombstone prevents older tabs or an interrupted write from restoring a signed-out session.
 local?.setItem(ACCOUNT_SESSION_MARKER,'signed-out');storage?.removeItem(SESSION);
 try{if(marker&&marker!=='signed-out')await sessionRecord('delete',marker);}catch{}
}
export function accountPair(s=readAccountSession()){
 if(!s)return null;return {...s,kind:'account',url:s.origin+'#account:'+s.accountId,key:s.token};
}
export function recordForAccount(state){const clean=validateBackup(state);delete clean.lookupSettings;delete clean.backupSettings;return clean;}
export function applyAccountSettings(record,local){return {...structuredClone(record),lookupSettings:structuredClone(local.lookupSettings),backupSettings:structuredClone(local.backupSettings)};}
async function request(path,method,{session,body,send=fetch,origin=ACCOUNT_API_ORIGIN}={}){
 if(!/^https:\/\/[^/?#]+$/.test(origin))throw Error('Account sync is not configured.');
 const response=await send(origin+path,{method,headers:{...(session?{Authorization:'Bearer '+session.token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
 if(path==='/v1/auth/google'&&!response.ok){
  const codes={challenge_invalid:'The sign-in challenge is no longer valid. Start a new sign-in.',challenge_expired:'The sign-in challenge expired. Start a new sign-in.',google_client_mismatch:'Google sign-in configuration does not match the account service (client mismatch).',google_token_expired:'Google returned an expired sign-in. Please try again.',google_nonce_mismatch:'Google sign-in did not match the current request. Start again.',google_account_not_allowed:'This Google account is not authorized for Fuel & Flow.',google_keys_unavailable:'The account service could not retrieve Google verification keys. Try again later.',google_token_rejected:'Google identity verification failed. Try again.',account_storage_unavailable:'Google identity was verified, but account storage is unavailable. Try again later.',session_not_created:'The sign-in expired, was already used or reached the device limit. Try again.'};
  const result=await response.json().catch(()=>({})),code=result?.code;
  throw Error(Object.hasOwn(codes,code)?codes[code]+' ('+code+')':'Google sign-in could not be completed. Please try again.');
 }
 if(response.status===401)throw Object.assign(Error('Your account session is not valid. Sign in again.'),{status:401});
 if(response.status===409)return {retry:true};
 if(!response.ok)throw Error('Account service could not complete the request. Your local diary is unchanged.');
 return response.json();
}
export const startGoogleSignIn=()=>request('/v1/auth/challenge','POST',{body:{client:'web'}});
export const exchangeGoogleToken=(challenge,idToken)=>request('/v1/auth/google','POST',{body:{challenge,idToken}});
export const endAccountSession=session=>request('/v1/auth/logout','POST',{session});
export async function renewAccountSession(send=fetch){
 const s=readAccountSession();
 if(!s||s.expiresAt-Date.now()>7*86400000||Date.now()-lastRenewal<30000)return s;
 if(renewing)return renewing;
 lastRenewal=Date.now();
 renewing=(async()=>{
  const epoch=sessionEpoch;
  try{
   const r=await request('/v1/auth/refresh','POST',{session:s,send});
   if(r.token!==s.token||r.accountId!==s.accountId||r.scope!=='web'||!Number.isFinite(r.expiresAt)||r.expiresAt<=Date.now())throw Error('Invalid session renewal.');
   if(epoch===sessionEpoch&&readAccountSession()?.token===s.token){await saveAccountSession({...s,expiresAt:r.expiresAt});return readAccountSession();}
  }catch(err){
   if(err.status===401&&epoch===sessionEpoch&&readAccountSession()?.token===s.token){await forgetAccountSession();return null;}
   // Offline or temporary server errors must not discard a still-valid session.
  }
  return readAccountSession();
 })().finally(()=>{renewing=null;});
 return renewing;
}
export async function getAccountCloud(pair,send=fetch){
 const r=await request('/v1/diary','GET',{session:pair,send,origin:pair.origin});if(!Number.isSafeInteger(r.rev)||r.rev<0||r.rev===0&&r.record!==null||r.rev>0&&!r.record)throw Error('Invalid account diary response.');return r;
}
export async function putAccountCloud(pair,rev,record,send=fetch){
 const r=await request('/v1/diary','PUT',{session:pair,body:{rev,record},send,origin:pair.origin});if(r.retry)return r;if(r.rev!==rev+1)throw Error('Account sync did not confirm the revision.');return r;
}
let googleScript;
export function loadGoogleIdentity(){
 if(globalThis.google?.accounts?.id)return Promise.resolve(globalThis.google.accounts.id);
 if(!googleScript)googleScript=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.onload=()=>globalThis.google?.accounts?.id?resolve(globalThis.google.accounts.id):reject(Error('Google sign-in unavailable.'));script.onerror=()=>reject(Error('Could not load Google sign-in.'));document.head.append(script);}).catch(e=>{googleScript=null;throw e;});
 return googleScript;
}
export async function renderGoogleButton(element,onCredential){
 const [gis,c]=await Promise.all([loadGoogleIdentity(),startGoogleSignIn()]);
 if(!element.isConnected)return;
 gis.initialize({client_id:GOOGLE_CLIENT_ID,nonce:c.nonce,auto_select:false,callback:r=>{if(element.isConnected)onCredential(c.challenge,r.credential);}});
 gis.renderButton(element,{theme:'outline',size:'large',text:'continue_with',shape:'rectangular'});
}
export const getHealthConsent=(session,send=fetch)=>request('/v1/health/consent','GET',{session,send});
export const setHealthConsent=(session,enabled,send=fetch)=>request('/v1/health/consent','PUT',{session,body:{enabled},send});
export const getHealthSnapshot=(session,send=fetch)=>request('/v1/health/snapshot','GET',{session,send});
