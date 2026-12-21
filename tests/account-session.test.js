import test from 'node:test';
import assert from 'node:assert/strict';

const origin='https://fuel-and-flow-accounts.shieldss.workers.dev',id='a'.repeat(64),token=id+'.'+'b'.repeat(64),SESSION='fuel-and-flow-account-session-v1',MARKER='fuel-and-flow-account-remembered-v1';
const browserStorage=()=>{const m=new Map();return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
function vaultMock(){
 const records=new Map();
 const db={close(){},createObjectStore(){},transaction(){
  const tx={objectStore(){return {get:k=>op(()=>records.get(k)),put:(v,k)=>op(()=>records.set(k,structuredClone(v))),delete:k=>op(()=>records.delete(k))};}};
  function op(f){const req={};queueMicrotask(()=>{req.result=f();tx.oncomplete?.();});return req;}return tx;
 }};
 return {records,open(){const req={result:db};queueMicrotask(()=>req.onsuccess?.());return req;}};
}
test('encrypted remembered browser session survives a fresh tab, renews, and sign-out prevents restoration',async()=>{
 const local=browserStorage(),transient=browserStorage(),db=vaultMock();
 globalThis.localStorage=local;globalThis.sessionStorage=transient;globalThis.indexedDB=db;
 try{
  const a=await import('../account-sync.js?persistent-a');
  const initial={accountId:id,scope:'web',token,origin,name:'Example User',picture:'https://lh3.googleusercontent.com/a/example',expiresAt:Date.now()+86400000};
  transient.setItem(SESSION,JSON.stringify(initial));
  assert.equal((await a.restoreAccountSession()).token,token);
  assert.equal(transient.getItem(SESSION),null);
  const marker=local.getItem(MARKER);assert.ok(marker);
  assert.ok(!JSON.stringify([...local.m]).includes(token));
  const entry=db.records.get(marker);assert.equal(entry.key.extractable,false);assert.ok(entry.cipher instanceof ArrayBuffer);
  assert.ok(!new TextDecoder().decode(entry.cipher).includes(token));
  // Simulate all browser tabs closing; only durable storage remains.
  globalThis.sessionStorage=browserStorage();
  const b=await import('../account-sync.js?persistent-b');
  assert.equal(b.readAccountSession(),null);
  assert.equal((await b.restoreAccountSession()).token,token);
  const expiresAt=Date.now()+30*86400000;
  await b.renewAccountSession(async(url,opts)=>{
   assert.match(url,/\/v1\/auth\/refresh$/);assert.equal(opts.headers.Authorization,'Bearer '+token);
   return Response.json({accountId:id,token,scope:'web',expiresAt});
  });
  assert.equal(b.readAccountSession().expiresAt,expiresAt);
  assert.equal(b.readAccountSession().name,'Example User');
  assert.equal(b.readAccountSession().picture,'https://lh3.googleusercontent.com/a/example');
  assert.ok(!JSON.stringify([...local.m]).includes('Example User'));
  assert.notEqual(local.getItem(MARKER),marker);
  await b.forgetAccountSession();
  assert.equal(local.getItem(MARKER),'signed-out');assert.equal(b.readAccountSession(),null);assert.equal(a.readAccountSession(),null);
  const c=await import('../account-sync.js?persistent-c');assert.equal(await c.restoreAccountSession(),null);
 }finally{delete globalThis.localStorage;delete globalThis.sessionStorage;delete globalThis.indexedDB;}
});
