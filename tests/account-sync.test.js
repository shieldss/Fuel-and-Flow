import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{AccountOwner,verifyGoogleToken,challenge,seal,open,cleanDiary,validateHealth} from '../account-worker/worker.js';
import {emptyState} from '../core.js';
import {recordForAccount,applyAccountSettings,getAccountCloud,putAccountCloud,bindAccount,readAccountBinding} from '../account-sync.js';
const id='a'.repeat(64),other='b'.repeat(64),token='c'.repeat(64);
const env={ACCOUNT_MASTER_KEY:'d'.repeat(64),ACCOUNT_AUTH_KEY:'e'.repeat(64),APP_ORIGIN:'https://example.com',GOOGLE_CLIENT_ID:'test.apps.googleusercontent.com',ALLOWED_GOOGLE_EMAILS:'fixture@example.invalid'};
const b64=x=>Buffer.from(x).toString('base64url');
const clone=x=>structuredClone(x);
class Storage{
 data=new Map();
 async get(k){return clone(this.data.get(k));}
 async put(k,v){this.data.set(k,clone(v));}
 async delete(k){return this.data.delete(k);}
 async list({prefix}){return new Map([...this.data].filter(([k])=>k.startsWith(prefix)));}
 // Sequential mock: tests do not claim Cloudflare platform transaction coverage.
 async transaction(f){return f(this);}
}
const req=(path,method='GET',body,auth)=>new Request('https://example.com'+path,{method,headers:{'x-account-id':id,...(auth?{authorization:'Bearer '+auth}:{})},...(body?{body:JSON.stringify(body)}:{})});
test('managed encryption is randomized and bound to account, kind and revision',async()=>{
 const value={private:'food diary'},a=await seal(env,id,'diary',1,value),b=await seal(env,id,'diary',1,value);
 assert.notEqual(a.cipher,b.cipher);assert.deepEqual(await open(env,id,'diary',1,a),value);
 for(const [i,k,r] of [[other,'diary',1],[id,'health',1],[id,'diary',2]])await assert.rejects(open(env,i,k,r,a));
 await assert.rejects(open({...env,ACCOUNT_MASTER_KEY:'f'.repeat(64)},id,'diary',1,a));
});
test('Google verifies signed claims, audience, nonce and allowlist',async()=>{
 const alg={name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},key=await crypto.subtle.generateKey(alg,true,['sign','verify']);
 const jwk={...await crypto.subtle.exportKey('jwk',key.publicKey),kid:'fixture',alg:'RS256'},keys=async()=>[jwk],now=Date.now();
 const payload={iss:'https://accounts.google.com',aud:env.GOOGLE_CLIENT_ID,sub:'stable-id',email:'fixture@example.invalid',email_verified:true,hd:"example.invalid",nonce:token,iat:Math.floor(now/1000),exp:Math.floor(now/1000)+600};
 const jwt=async p=>{const head=b64(JSON.stringify({alg:'RS256',kid:'fixture'}))+'.'+b64(JSON.stringify(p));return head+'.'+b64(await crypto.subtle.sign(alg,key.privateKey,Buffer.from(head)));};
 const valid=await jwt(payload),accepted=await verifyGoogleToken(valid,env,token,{now,keys});assert.match(accepted.accountId,/^[a-f0-9]{64}$/);
 for(const change of [{aud:'other'},{iss:'other'},{nonce:'bad'},{exp:0},{email:'other@example.invalid'},{email_verified:false}])await assert.rejects(verifyGoogleToken(await jwt({...payload,...change}),env,token,{now,keys}));
 assert.equal((await verifyGoogleToken(await jwt({...payload,email:'new@example.invalid'}),{...env,ALLOWED_GOOGLE_SUBS:'stable-id'},token,{now,keys})).accountId,accepted.accountId);
});
test('account storage rejects unauthenticated requests, replay, stale revisions and cross-account tokens',async()=>{
 const storage=new Storage(),owner=new AccountOwner({storage},env);
 const login=async(client,nonce)=>owner.login(id,{client,nonce,expires:Date.now()+300000});
 assert.equal((await owner.fetch(req('/diary'))).status,401);
 const web=await login('web',token),android=await login('android',other);
 assert.equal(await login('web',token),null);
 assert.equal((await owner.fetch(req('/diary','GET',null,android.token))).status,403);
 assert.equal((await owner.fetch(req('/health/snapshot','GET',null,android.token))).status,403);
 assert.equal((await owner.fetch(req('/diary','GET',null,other+'.'+web.token.split('.')[1]))).status,401);
 assert.deepEqual(await (await owner.fetch(req('/diary','GET',null,web.token))).json(),{rev:0,record:null});
 const record=emptyState();record.profile.name='Private example';
 assert.equal((await owner.fetch(req('/diary','PUT',{rev:0,record},web.token))).status,200);
 assert.equal((await owner.fetch(req('/diary','PUT',{rev:0,record},web.token))).status,409);
 assert.equal((await (await owner.fetch(req('/diary','GET',null,web.token))).json()).record.profile.name,'Private example');
 assert.ok(!JSON.stringify([...storage.data]).includes('Private example'));
 assert.ok(!JSON.stringify([...storage.data]).includes(web.token.split('.')[1]));
 await owner.fetch(req('/logout','POST',null,web.token));assert.equal((await owner.fetch(req('/diary','GET',null,web.token))).status,401);
 const rotated=await (await owner.fetch(req('/session/refresh','POST',null,android.token))).json();
 assert.equal((await owner.fetch(req('/account','GET',null,android.token))).status,401);
 assert.equal((await owner.fetch(req('/account','GET',null,rotated.token))).status,200);
});
test('worker fails closed without configuration or allowed browser origin',async()=>{
 assert.equal((await worker.fetch(new Request('https://example.com/v1/diary'),{})).status,503);
 assert.equal((await worker.fetch(new Request('https://example.com/v1/diary',{headers:{origin:'https://evil.com'}}),env)).status,403);
 const c=await challenge(env,'android');assert.match(c.nonce,/^[a-f0-9]{64}$/);
 assert.equal((await worker.fetch(new Request('https://example.com/v1/auth/google',{method:'POST',body:JSON.stringify({challenge:c.challenge+'bad',idToken:'bad'})}),env)).status,401);
});
test('diary settings sync with device-local backup and lookup settings excluded',()=>{
 const state=emptyState();state.profile.name='Joel';state.profile.hydrationGoal=96;state.lookupSettings={proxyUrl:'https://example.com'};state.backupSettings={lastExportAt:null,reminderDays:2};
 const record=recordForAccount(state);assert.equal(record.profile.hydrationGoal,96);
 assert.equal(record.lookupSettings,undefined);assert.equal(record.backupSettings,undefined);assert.deepEqual(cleanDiary(state),record);
 assert.deepEqual(applyAccountSettings(record,state).backupSettings,state.backupSettings);
 const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 bindAccount({accountId:id},storage);assert.equal(readAccountBinding(storage).accountId,id);
 assert.throws(()=>bindAccount({accountId:other},storage),/another account/);
});
test('future health snapshots are normalized and reject duplicate days',()=>{
 const p={schemaVersion:1,timeZone:'America/New_York',days:[{date:'2026-12-20',steps:1234}]};
 assert.equal(validateHealth(p).days[0].sleepMinutes,null);
 assert.throws(()=>validateHealth({...p,days:[p.days[0],p.days[0]]}));
});
test('account transport uses bearer headers, no cache, and returns conflicts',async()=>{
 const pair={origin:'https://example.com',token:id+'.'+token};
 const send=async(url,opts)=>{assert.match(url,/\/v1\/diary$/);assert.equal(opts.headers.Authorization,'Bearer '+pair.token);assert.equal(opts.cache,'no-store');return opts.method==='PUT'?new Response(null,{status:409}):Response.json({rev:0,record:null});};
 assert.deepEqual(await getAccountCloud(pair,send),{rev:0,record:null});
 assert.deepEqual(await putAccountCloud(pair,0,emptyState(),send),{retry:true});
});

test('sign-in endpoint distinguishes challenge rejection, verified account rejection and storage failure',async()=>{
 const alg={name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'};
 const key=await crypto.subtle.generateKey(alg,true,['sign','verify']);
 const jwk={...await crypto.subtle.exportKey('jwk',key.publicKey),kid:'diagnostic-fixture',alg:'RS256'};
 const originalFetch=globalThis.fetch;
 const now=Date.now(),c=await challenge(env,'web',now);
 const payload={name:'Example User',picture:'https://lh3.googleusercontent.com/a/example',iss:'https://accounts.google.com',aud:env.GOOGLE_CLIENT_ID,sub:'fixture-diagnostic',email:'fixture@example.invalid',email_verified:true,hd:'example.invalid',nonce:c.nonce,iat:Math.floor(now/1000),exp:Math.floor(now/1000)+600};
 const jwt=async p=>{const head=b64(JSON.stringify({alg:'RS256',kid:jwk.kid}))+'.'+b64(JSON.stringify(p));return head+'.'+b64(await crypto.subtle.sign(alg,key.privateKey,Buffer.from(head)));};
 let storeCalls=0;
 const storage=new Storage(),owner=new AccountOwner({storage},env);
 const liveEnv={...env,ACCOUNTS:{idFromName:x=>x,get:()=>({login:(...args)=>{storeCalls++;return owner.login(...args);}})}};
 const call=(challenge,idToken,e=liveEnv)=>worker.fetch(new Request('https://example.com/v1/auth/google',{method:'POST',headers:{origin:env.APP_ORIGIN},body:JSON.stringify({challenge,idToken})}),e);
 try{
  globalThis.fetch=async (url,options)=>{assert.equal(url,'https://www.googleapis.com/oauth2/v3/certs');assert.equal(options.redirect,'manual');return Response.json({keys:[jwk]});};
  const valid=await jwt(payload);
  const goodFetch=globalThis.fetch;
  globalThis.fetch=async (url,options)=>{assert.equal(options.redirect,'manual');return new Response(null,{status:302,headers:{Location:'https://example.invalid/keys'}});};
  let r=await call(c.challenge,valid);assert.equal(r.status,503);assert.equal((await r.json()).code,'google_keys_unavailable');
  assert.equal(storeCalls,0);globalThis.fetch=goodFetch;
  r=await call(c.challenge+'bad',valid);assert.equal(r.status,401);assert.equal((await r.json()).code,'challenge_invalid');
  r=await call((await challenge(env,'web',now-360000)).challenge,valid);assert.equal((await r.json()).code,'challenge_expired');
  for(const [patch,code,status] of [[{aud:'different'},'google_client_mismatch',401],[{nonce:'different'},'google_nonce_mismatch',401],[{email:'other@example.invalid'},'google_account_not_allowed',403]]){
   r=await call(c.challenge,await jwt({...payload,...patch}));assert.equal(r.status,status);assert.equal((await r.json()).code,code);
  }
  assert.equal(storeCalls,0);
  r=await call(c.challenge,valid,{...env,ACCOUNTS:{idFromName:()=>{throw Error('internal storage detail');}}});assert.equal(r.status,503);const error=await r.json();assert.equal(error.code,'account_storage_unavailable');assert.ok(!JSON.stringify(error).includes('internal storage detail'));
  r=await call(c.challenge,valid);assert.equal(r.status,200);const signedIn=await r.json();assert.equal(signedIn.scope,'web');assert.equal(signedIn.name,'Example User');assert.equal(signedIn.picture,'https://lh3.googleusercontent.com/a/example');
  r=await call(c.challenge,valid);assert.equal(r.status,409);assert.equal((await r.json()).code,'session_not_created');
 }finally{globalThis.fetch=originalFetch;}
});

test('health consent, separate scopes, revision deduplication, deletion and generation fencing',async()=>{
 const storage=new Storage(),owner=new AccountOwner({storage},{...env,ENABLE_HEALTH_SYNC:'true'});
 const web=await owner.login(id,{client:'web',nonce:token,expires:Date.now()+300000}),android=await owner.login(id,{client:'android',nonce:other,expires:Date.now()+300000});
 const call=(path,method,body,s=web)=>owner.fetch(req('/health/'+path,method,body,s.token));
 const date=new Date().toISOString().slice(0,10),deviceId='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
 const record={schemaVersion:1,timeZone:'America/New_York',days:[{date,steps:4321,sleepMinutes:400}]};
 const upload={rev:0,generation:1,deviceId,record};
 assert.equal((await (await call('consent','GET')).json()).enabled,false);
 assert.equal((await call('snapshot','PUT',upload,android)).status,403);
 assert.equal((await call('consent','PUT',{enabled:true},android)).status,403);
 assert.equal((await (await call('consent','PUT',{enabled:true})).json()).generation,1);
 assert.equal((await call('snapshot','PUT',upload)).status,403);
 assert.equal((await call('snapshot','PUT',upload,android)).status,200);
 assert.equal((await call('snapshot','PUT',upload,android)).status,409);
 assert.equal((await call('snapshot','PUT',{...upload,rev:1,deviceId:'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb'},android)).status,409);
 assert.equal((await call('snapshot','PUT',{...upload,rev:1,record:{...record,days:[{date,steps:5000}]}},android)).status,200);
 const result=await (await call('snapshot','GET')).json();
 assert.equal(result.record.days.length,1);assert.equal(result.record.days[0].steps,5000);assert.equal(result.record.days[0].sleepMinutes,null);
 assert.ok(result.updatedAt);assert.equal((await call('snapshot','GET',null,android)).status,403);
 assert.ok(!JSON.stringify([...storage.data]).includes('"weightKg"'));
 assert.equal((await call('consent','PUT',{enabled:false})).status,200);
 assert.deepEqual([...storage.data.keys()].filter(k=>k.startsWith('health:')),['health:consent']);
 assert.equal((await call('snapshot','GET')).status,403);
 assert.equal((await (await call('consent','PUT',{enabled:true})).json()).generation,3);
 assert.equal((await call('snapshot','PUT',upload,android)).status,409);
 assert.deepEqual(await (await owner.fetch(req('/diary','GET',null,web.token))).json(),{rev:0,record:null});
});

test('web sessions remain signed in for 30 days, renew in place, and revoke on sign-out',async()=>{
 const storage=new Storage(),owner=new AccountOwner({storage},env);
 const web=await owner.login(id,{client:'web',nonce:token,expires:Date.now()+300000});
 assert.ok(web.expiresAt-Date.now()>29*86400000);
 const r=await owner.fetch(req('/session/refresh','POST',null,web.token));
 assert.equal(r.status,200);
 const renewed=await r.json();assert.equal(renewed.token,web.token);assert.equal(renewed.scope,'web');assert.ok(renewed.expiresAt>=web.expiresAt);
 const key=[...storage.data.keys()].find(k=>k.startsWith('session:'));
 const live=await storage.get(key);
 await storage.put(key,{...live,expires:Date.now()+60000,createdAt:Date.now()-179*86400000});
 const capped=await (await owner.fetch(req('/session/refresh','POST',null,web.token))).json();
 assert.ok(capped.expiresAt-Date.now()<=86400000);
 await owner.fetch(req('/logout','POST',null,web.token));
 assert.equal((await owner.fetch(req('/session/refresh','POST',null,web.token))).status,401);
});
