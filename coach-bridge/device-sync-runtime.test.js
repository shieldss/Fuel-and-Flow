import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {getCloud,putCloud,syncAccessSecret} from '../device-sync.js';
import {readFileSync} from 'node:fs';

const app='https://shieldss.github.io',pair={key:'a'.repeat(64),url:'https://sync.example.workers.dev'};
test('private sync Worker: owner only, no signup, opaque records, compare-and-swap writes',async()=>{
 const mf=new Miniflare(await convertV4MiniflareOptions({
  modules:true,script:readFileSync(new URL('../sync-worker/worker.js',import.meta.url),'utf8'),
  compatibilityDate:'2026-11-29',bindings:{APP_ORIGIN:app,SYNC_ACCESS:await syncAccessSecret(pair.key)},
  durableObjects:{SYNC:{className:'SyncOwner',useSQLite:true}}
 }));
 try{
  const req=(url,opts)=>mf.dispatchFetch(url,{...opts,headers:{...opts?.headers,origin:app}});
  const api=pair.url+'/v1/diary';
  assert.equal((await req(api)).status,401);
  assert.equal((await mf.dispatchFetch(api,{headers:{origin:'https://elsewhere.test'}})).status,403);
  assert.equal((await req(pair.url+'/signup',{method:'POST'})).status,404);
  assert.equal((await req(api,{method:'OPTIONS'})).status,204);
  await assert.rejects(getCloud({...pair,key:'b'.repeat(64)},req),/Pairing key not accepted/);
  assert.deepEqual(await getCloud(pair,req),{rev:0,record:null});
  assert.equal((await putCloud(pair,0,{days:{one:'first record'}},req)).rev,1);
  const competing=await Promise.all([putCloud(pair,1,{days:{two:'second'}},req),putCloud(pair,1,{days:{three:'third'}},req)]);
  assert.equal(competing.filter(x=>x.rev===2).length,1);assert.equal(competing.filter(x=>x.retry).length,1);
  assert.equal((await getCloud(pair,req)).rev,2);
  const token=await syncAccessSecret(pair.key),raw=await (await req(api,{headers:{authorization:'Bearer '+token}})).json();
  assert.equal(Object.keys(raw).sort().join(','),'envelope,rev,service');assert.doesNotMatch(raw.envelope,/second|third|first/);
 }finally{await mf.dispose();}
});
