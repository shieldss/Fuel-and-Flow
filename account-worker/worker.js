// Account-based sync, separate from the legacy private SyncOwner and coach bridge.
import {validateBackup} from '../core.js';
import {googleProfilePhoto} from '../account-profile.js';
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const MAX=4*1024*1024, CHUNK=256*1024, SESSION=24*3600000, WEB_IDLE=30*SESSION, WEB_MAX=180*SESSION;
const hex=/^[a-f0-9]{64}$/;
const headers={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
const reply=(data,status=200)=>Response.json(data,{status,headers});
class LoginError extends Error{constructor(code,status=401){super(code);this.code=code;this.status=status;}}
const loginFailure=(err,fallback,status=401)=>{const failure=err instanceof LoginError?err:new LoginError(fallback,status);return reply({error:'Sign-in could not be completed',code:failure.code},failure.status);};
const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
const unb64=s=>{if(typeof s!=='string'||!/^[A-Za-z0-9_-]+$/.test(s))throw Error('invalid encoding');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));};
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s))),n=>n.toString(16).padStart(2,'0')).join('');
const same=(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let x=0;for(let i=0;i<a.length;i++)x|=a.charCodeAt(i)^b.charCodeAt(i);return x===0;};
function ready(env){return hex.test(env.ACCOUNT_MASTER_KEY||'')&&hex.test(env.ACCOUNT_AUTH_KEY||'')&&!same(env.ACCOUNT_MASTER_KEY,env.ACCOUNT_AUTH_KEY)&&typeof env.GOOGLE_CLIENT_ID==='string'&&env.GOOGLE_CLIENT_ID.endsWith('.apps.googleusercontent.com')&&/^https:\/\/[^/]+$/.test(env.APP_ORIGIN||'')&&(env.ALLOW_PUBLIC_SIGNUP==='true'||!!(env.ALLOWED_GOOGLE_SUBS||env.ALLOWED_GOOGLE_EMAILS));}
async function bounded(req,limit=MAX){let size=0,parts=[];const reader=req.body?.getReader();if(!reader)throw Error('missing body');try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();throw Error('too large');}parts.push(value);}const bytes=new Uint8Array(size);let pos=0;for(const part of parts){bytes.set(part,pos);pos+=part.length;}return JSON.parse(dec.decode(bytes));}finally{reader.releaseLock();}}
async function mac(secret,value){const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return b64(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(value))));}
export async function challenge(env,client,now=Date.now()){if(!['web','android'].includes(client))throw Error('invalid client');const body=b64(enc.encode(JSON.stringify({nonce:random(),client,expires:now+5*60000})));return {challenge:body+'.'+await mac(env.ACCOUNT_AUTH_KEY,body),nonce:JSON.parse(dec.decode(unb64(body))).nonce};}
async function checkChallenge(env,value,now){if(typeof value!=='string'||value.length>800)throw Error('invalid challenge');const [body,signature,extra]=value.split('.');if(extra!==undefined||!same(signature,await mac(env.ACCOUNT_AUTH_KEY,body)))throw Error('invalid challenge');const p=JSON.parse(dec.decode(unb64(body)));if(!hex.test(p.nonce)||!['web','android'].includes(p.client)||p.expires<now||p.expires>now+5*60000)throw new LoginError('challenge_expired');return p;}
let jwks=null;
async function googleKeys(){if(jwks?.expires>Date.now())return jwks.keys;const res=await fetch('https://www.googleapis.com/oauth2/v3/certs',{redirect:'manual'});if(!res.ok)throw new LoginError('google_keys_unavailable',503);const data=await res.json();if(!Array.isArray(data.keys))throw new LoginError('google_keys_unavailable',503);jwks={keys:data.keys,expires:Date.now()+Math.min(3600,Number(/max-age=(\d+)/.exec(res.headers.get('cache-control')||'')?.[1])||300)*1000};return jwks.keys;}
export async function verifyGoogleToken(token,env,nonce,{now=Date.now(),keys=googleKeys}={}){
 if(typeof token!=='string'||token.length>15000)throw Error('invalid token');
 const parts=token.split('.');if(parts.length!==3)throw Error('invalid token');
 const h=JSON.parse(dec.decode(unb64(parts[0]))),p=JSON.parse(dec.decode(unb64(parts[1])));
 if(h.alg!=='RS256'||typeof h.kid!=='string')throw Error('invalid algorithm');
 let list;try{list=await keys();}catch{throw new LoginError('google_keys_unavailable',503);}let jwk=list.find(k=>k.kid===h.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256'));if(!jwk&&keys===googleKeys){jwks=null;try{list=await keys();}catch{throw new LoginError('google_keys_unavailable',503);}jwk=list.find(k=>k.kid===h.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256'));}if(!jwk)throw Error('unknown key');
 const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
 if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,unb64(parts[2]),enc.encode(parts.slice(0,2).join('.'))))throw Error('invalid signature');
 const sec=now/1000;
 if(!['https://accounts.google.com','accounts.google.com'].includes(p.iss)||typeof p.sub!=='string'||!p.sub||p.sub.length>255)throw Error('invalid claims');
 if(p.aud!==env.GOOGLE_CLIENT_ID)throw new LoginError('google_client_mismatch');
 if(!Number.isFinite(p.exp)||p.exp<=sec||!Number.isFinite(p.iat)||p.iat>sec+60||p.iat<sec-3600)throw new LoginError('google_token_expired');
 if(!same(p.nonce,nonce))throw new LoginError('google_nonce_mismatch');
 const subs=(env.ALLOWED_GOOGLE_SUBS||'').split(',').map(x=>x.trim()).filter(Boolean),emails=(env.ALLOWED_GOOGLE_EMAILS||'').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);
 const email=typeof p.email==='string'?p.email.toLowerCase():'';
 // A verified third-party email is not sufficient unless Google is authoritative for it.
 const authoritative=email.endsWith('@gmail.com')||(p.hd&&email.endsWith('@'+p.hd));
 if(env.ALLOW_PUBLIC_SIGNUP!=='true'&&!subs.includes(p.sub)&&!(p.email_verified===true&&authoritative&&emails.includes(email)))throw new LoginError('google_account_not_allowed',403);
 return {accountId:await sha('google:'+p.sub),email:p.email_verified===true?email:'',name:typeof p.name==='string'?p.name.trim().slice(0,150):'',picture:googleProfilePhoto(p.picture)};
}
async function cryptoKey(env,accountId){const ikm=await crypto.subtle.importKey('raw',enc.encode(env.ACCOUNT_MASTER_KEY),'HKDF',false,['deriveKey']);return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode(accountId),info:enc.encode('fuel-flow-managed-v1')},ikm,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
export async function seal(env,id,kind,rev,value){const data=enc.encode(JSON.stringify(value));if(data.length>MAX)throw Error('record too large');const iv=crypto.getRandomValues(new Uint8Array(12)),cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(id+'|'+kind+'|'+rev)},await cryptoKey(env,id),data));return {iv:b64(iv),cipher:b64(cipher)};}
export async function open(env,id,kind,rev,box){const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(box.iv),additionalData:enc.encode(id+'|'+kind+'|'+rev)},await cryptoKey(env,id),unb64(box.cipher));return JSON.parse(dec.decode(plain));}
const tokenParts=token=>typeof token==='string'&&/^[a-f0-9]{64}\.[a-f0-9]{64}$/.test(token)?token.split('.'):null;
async function readBox(storage,kind,meta){if(!meta)return null;let cipher='';for(let i=0;i<meta.count;i++){const chunk=await storage.get(kind+':'+i);if(typeof chunk!=='string')throw Error('incomplete record');cipher+=chunk;}return {iv:meta.iv,cipher};}
async function saveBox(storage,kind,meta,box,rev){const count=Math.ceil(box.cipher.length/CHUNK);for(let i=0;i<count;i++)await storage.put(kind+':'+i,box.cipher.slice(i*CHUNK,(i+1)*CHUNK));for(let i=count;i<(meta?.count||0);i++)await storage.delete(kind+':'+i);await storage.put(kind+':meta',{iv:box.iv,count,rev});}
export function cleanDiary(input){const clean=validateBackup(input);delete clean.lookupSettings;delete clean.backupSettings;return clean;}
export function validateHealth(input){
 if(input?.schemaVersion!==1||typeof input.timeZone!=='string'||input.timeZone.length>80||!Array.isArray(input.days)||input.days.length>90)throw Error('Invalid snapshot');
 new Intl.DateTimeFormat('en-US',{timeZone:input.timeZone});
 const dates=new Set(),num=(v,min,max)=>{if(v===null||v===undefined)return null;if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw Error('Invalid metric');return v;};
 const day=(d)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(d?.date||'')||!Number.isFinite(Date.parse(d.date+'T00:00:00Z'))||new Date(d.date+'T00:00:00Z').toISOString().slice(0,10)!==d.date||dates.has(d.date))throw Error('Invalid date');dates.add(d.date);const steps=num(d.steps,0,1000000);if(steps!==null&&!Number.isInteger(steps))throw Error('Invalid steps');return {date:d.date,steps,sleepMinutes:num(d.sleepMinutes,0,1500),weightKg:num(d.weightKg,1,500),exerciseMinutes:num(d.exerciseMinutes,0,1500)};};
 return {schemaVersion:1,timeZone:input.timeZone,days:input.days.map(day)};
}
export class AccountOwner{
 constructor(ctx,env){this.storage=ctx.storage;this.env=env;}
 async login(id,p){
   if(!hex.test(id||'')||!hex.test(p?.nonce||'')||!['web','android'].includes(p.client)||!Number.isFinite(p.expires)||p.expires<Date.now())return null;
   const secret=random(),hash=await sha(secret),now=Date.now(),scope=p.client==='android'?'health':'web';
   const result=await this.storage.transaction(async tx=>{
    const nonceKey='nonce:'+p.nonce;
    if(await tx.get(nonceKey))return false;
    for(const [key,value] of await tx.list({prefix:'nonce:'}))if(value<=now)await tx.delete(key);
    for(const [key,value] of await tx.list({prefix:'session:'}))if(value.expires<=now)await tx.delete(key);
    if((await tx.list({prefix:'session:'})).size>=30)return false;
    await tx.put(nonceKey,p.expires);await tx.put('session:'+hash,{scope,expires:now+WEB_IDLE,...(scope==='web'?{createdAt:now}:{})});
    return true;
   });if(!result)return null;
   return {accountId:id,token:id+'.'+secret,scope,expiresAt:now+WEB_IDLE};
 }
 async fetch(req){const path=new URL(req.url).pathname,id=req.headers.get('x-account-id');if(!hex.test(id||''))return reply({error:'Not authorized'},401);
  const parts=tokenParts(req.headers.get('authorization')?.replace(/^Bearer /,''));if(!parts||parts[0]!==id)return reply({error:'Not authorized'},401);
  const sessionKey='session:'+await sha(parts[1]),session=await this.storage.get(sessionKey);if(!session||session.expires<=Date.now())return reply({error:'Sign in again'},401);
  if(path==='/logout'&&req.method==='POST'){await this.storage.delete(sessionKey);return reply({ok:true});}
  if(path==='/account'&&req.method==='GET')return reply({accountId:id,scope:session.scope});
  if(path==='/session/refresh'&&req.method==='POST'){
   if(session.scope==='web'){
    // Extend the same session, avoiding rotation races between browser tabs.
    const refreshed=await this.storage.transaction(async tx=>{
     const live=await tx.get(sessionKey),now=Date.now();
     if(!live||live.scope!=='web'||live.expires<=now)return null;
     const createdAt=live.createdAt??Math.min(now,live.expires-SESSION);
     const expires=Math.min(now+WEB_IDLE,createdAt+WEB_MAX);
     if(expires<=now)return null;
     await tx.put(sessionKey,{...live,createdAt,expires});return expires;
    });
    return refreshed?reply({accountId:id,token:parts.join('.'),scope:'web',expiresAt:refreshed}):reply({error:'Sign in again'},401);
   }
   if(session.scope!=='health')return reply({error:'Not authorized'},403);
   const secret=random(),hash=await sha(secret),expires=Date.now()+30*SESSION;
   const ok=await this.storage.transaction(async tx=>{if(!(await tx.get(sessionKey)))return false;await tx.delete(sessionKey);await tx.put('session:'+hash,{scope:'health',expires});return true;});
   return ok?reply({accountId:id,token:id+'.'+secret,scope:'health',expiresAt:expires}):reply({error:'Sign in again'},401);
  }
  if(path==='/health/consent'||path==='/health/snapshot')return this.health(req,id,sessionKey,session.scope,path);
  const kind=path==='/diary'?'diary':null;
  if(!kind)return reply({error:'Not found'},404);
  if(session.scope==='health')return reply({error:'Not authorized'},403);
  if(req.method==='GET'){
   return this.storage.transaction(async tx=>{const meta=await tx.get(kind+':meta');const record=meta?await open(this.env,id,kind,meta.rev,await readBox(tx,kind,meta)):null;return reply({rev:meta?.rev||0,record});});
  }
  if(req.method!=='PUT')return reply({error:'Method not allowed'},405);
  let p,record;try{p=await bounded(req);if(!Number.isSafeInteger(p.rev)||p.rev<0)throw Error('Invalid revision');record=cleanDiary(p.record);}catch{return reply({error:'Invalid or oversized record'},400);}
  let box;try{box=await seal(this.env,id,kind,p.rev+1,record);}catch{return reply({error:'Invalid or oversized record'},400);}
  return this.storage.transaction(async tx=>{
   const live=await tx.get(sessionKey);if(!live||live.expires<=Date.now())return reply({error:'Sign in again'},401);
   const meta=await tx.get(kind+':meta'),rev=meta?.rev||0;if(rev!==p.rev)return reply({error:'Record changed',rev},409);
   await saveBox(tx,kind,meta,box,rev+1);return reply({rev:rev+1});
  });
 }
 async health(req,id,sessionKey,scope,path){
  const consentRoute=path==='/health/consent',config=this.env.ENABLE_HEALTH_SYNC==='true';
  let p,record;
  if(req.method==='PUT'){
   try{p=await bounded(req,100000);if(consentRoute){if(typeof p.enabled!=='boolean')throw Error();}
    else{if(!Number.isSafeInteger(p.rev)||p.rev<0||!Number.isSafeInteger(p.generation)||!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.test(p.deviceId||''))throw Error();record=validateHealth(p.record);
      if(!record.days.length)throw Error();
      const today=new Date().toISOString().slice(0,10),min=new Date(Date.now()-92*86400000).toISOString().slice(0,10),max=new Date(Date.now()+86400000).toISOString().slice(0,10);
      if(record.days.some(d=>d.date<min||d.date>max))throw Error();
    }}catch{return reply({error:'Invalid health request'},400);}
  }
  return this.storage.transaction(async tx=>{
   const live=await tx.get(sessionKey);if(!live||live.expires<=Date.now())return reply({error:'Sign in again'},401);
   const c=await tx.get('health:consent')||{enabled:false,generation:0,deviceId:null};
   const meta=await tx.get('health:meta'),rev=meta?.rev||0;
   const info=()=>({available:config,enabled:config&&c.enabled,generation:c.generation,deviceId:c.deviceId,rev,updatedAt:meta?.updatedAt||null});
   if(consentRoute){
    if(req.method==='GET')return reply(info());
    if(req.method!=='PUT')return reply({error:'Method not allowed'},405);
    if(scope!=='web')return reply({error:'Only the PWA can change sharing consent'},403);
    if(p.enabled){
     if(!config)return reply({error:'Health sync not available'},403);
     if(c.enabled)return reply(info());
     const next={enabled:true,generation:c.generation+1,deviceId:null};await tx.put('health:consent',next);
     return reply({available:true,...next,rev:0,updatedAt:null});
    }
    for(const key of (await tx.list({prefix:'health:'})).keys())await tx.delete(key);
    const next={enabled:false,generation:c.generation+1,deviceId:null};await tx.put('health:consent',next);
    return reply({available:config,...next,rev:0,updatedAt:null});
   }
   if(!config||!c.enabled)return reply({error:'Health sharing not enabled'},403);
   if(req.method==='GET'){
    if(scope!=='web')return reply({error:'Not authorized'},403);
    const result=meta?await open(this.env,id,'health',rev,await readBox(tx,'health',meta)):null;
    return reply({rev,record:result,updatedAt:meta?.updatedAt||null});
   }
   if(req.method!=='PUT')return reply({error:'Method not allowed'},405);
   if(scope!=='health')return reply({error:'Only the companion can upload health data'},403);
   if(c.generation!==p.generation||c.deviceId&&c.deviceId!==p.deviceId||rev!==p.rev)return reply({error:'Health pairing or revision changed',rev},409);
   const prior=meta?await open(this.env,id,'health',rev,await readBox(tx,'health',meta)):null;
   if(prior&&prior.timeZone!==record.timeZone)return reply({error:'Time zone changed; reset pairing'},409);
   const days=new Map((prior?.days||[]).map(d=>[d.date,d]));
   for(const d of record.days)days.set(d.date,d);
   const cutoff=new Date(Date.now()-90*86400000).toISOString().slice(0,10);
   const merged=validateHealth({...record,days:[...days.values()].filter(d=>d.date>=cutoff).sort((a,b)=>a.date.localeCompare(b.date)).slice(-90)});
   const box=await seal(this.env,id,'health',rev+1,merged);
   await saveBox(tx,'health',meta,box,rev+1);
   const updatedAt=new Date().toISOString();
   await tx.put('health:meta',{...await tx.get('health:meta'),updatedAt});
   await tx.put('health:consent',{...c,deviceId:p.deviceId});
   return reply({rev:rev+1,updatedAt});
  });
 }
}
export default {async fetch(req,env){
 const origin=req.headers.get('origin'),cors=origin===env.APP_ORIGIN?{'access-control-allow-origin':origin,'vary':'Origin','access-control-allow-methods':'GET, PUT, POST, OPTIONS','access-control-allow-headers':'Authorization, Content-Type'}:{};
 const wrap=res=>new Response(res.body,{status:res.status,headers:{...Object.fromEntries(res.headers),...cors}});
 if(origin&&origin!==env.APP_ORIGIN)return wrap(reply({error:'Origin not permitted'},403));
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,...cors}});
 if(!ready(env))return wrap(reply({error:'Account sync not configured'},503));
 const path=new URL(req.url).pathname;
 try{
  if(path==='/v1/auth/challenge'&&req.method==='POST'){const p=await bounded(req,1000);if((origin&&p.client!=='web')||(!origin&&p.client!=='android'))return wrap(reply({error:'Invalid client'},400));return wrap(reply(await challenge(env,p.client)));}
  if(path==='/v1/auth/google'&&req.method==='POST'){
   let p,c,user;
   try{p=await bounded(req,20000);c=await checkChallenge(env,p.challenge,Date.now());}catch(err){return wrap(loginFailure(err,'challenge_invalid'));}
   if((origin&&c.client!=='web')||(!origin&&c.client!=='android'))return wrap(reply({error:'Invalid client',code:'challenge_invalid'},400));
   try{user=await verifyGoogleToken(p.idToken,env,c.nonce);}catch(err){return wrap(loginFailure(err,'google_token_rejected'));}
   try{
    const store=env.ACCOUNTS.get(env.ACCOUNTS.idFromName(user.accountId));
    // Private Durable Object RPC binding, not an HTTP destination.
    const session=await store.login(user.accountId,{client:c.client,nonce:c.nonce,expires:c.expires});
    return wrap(session?reply({...session,email:user.email,name:user.name,picture:user.picture}):reply({error:'Sign-in expired or device limit reached',code:'session_not_created'},409));
   }catch{return wrap(loginFailure(null,'account_storage_unavailable',503));}
  }
  if(!['/v1/account','/v1/diary','/v1/health/snapshot','/v1/health/consent','/v1/auth/logout','/v1/auth/refresh'].includes(path))return wrap(reply({error:'Not found'},404));
  const auth=req.headers.get('authorization'),parts=tokenParts(auth?.replace(/^Bearer /,''));if(!parts)return wrap(reply({error:'Not authorized'},401));
  const [id]=parts,store=env.ACCOUNTS.get(env.ACCOUNTS.idFromName(id));
  const route=path==='/v1/auth/logout'?'/logout':path==='/v1/auth/refresh'?'/session/refresh':path.slice(3);
  return wrap(await store.fetch(new URL(route,req.url),{method:req.method,headers:{'x-account-id':id,authorization:auth},...(!['GET','HEAD'].includes(req.method)&&req.body?{body:req.body}:{})}));
 }catch{return wrap(reply({error:'Request could not be completed'},path.startsWith('/v1/auth/')?401:500));}
}};
