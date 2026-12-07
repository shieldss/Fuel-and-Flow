import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeRecords,sameValue,applyDeviceSettings,recordForSync,encryptRecord,decryptRecord,getCloud,putCloud,syncAccessSecret} from '../device-sync.js';
import {emptyState} from '../core.js';

test('offline changes to distinct entries on the same day merge; deletions win when unchanged on the other device',()=>{
 const a={id:'one',name:'Rice',portion:'1 cup'},b={id:'two',name:'Coffee'};
 const base={days:{date:{meals:[a,b],weight:175}}},local={days:{date:{meals:[a,{id:'three',name:'Banana'}],weight:175}}};
 const remote={days:{date:{meals:[{...a,portion:'2 cups'},b,{id:'four',name:'Yogurt'}],weight:174}}};
 const {merged,conflicts}=mergeRecords(base,local,remote);
 assert.deepEqual(conflicts,[]);assert.deepEqual(merged.days.date.meals.map(x=>x.id),['one','three','four']);
 assert.equal(merged.days.date.meals[0].portion,'2 cups');assert.equal(merged.days.date.weight,174);
});
test('same-record edits and delete-vs-edit pause for choice without losing other edits',()=>{
 const base={meals:[{id:'one',name:'Rice',portion:'1 cup'},{id:'two',name:'Milk'}],weight:175};
 const l={meals:[{...base.meals[0],portion:'2 cups'}],weight:174};
 const r={meals:[{...base.meals[0],portion:'3 cups'},{...base.meals[1],name:'Soy milk'}],weight:175};
 const maybe=mergeRecords(base,l,r);assert.equal(maybe.conflicts.length,2);
 assert.deepEqual(maybe.merged.meals.map(x=>x.name),['Rice']);
 const agreed=mergeRecords(base,l,r,'cloud').merged;
 assert.equal(agreed.meals[0].portion,'3 cups');assert.equal(agreed.meals[1].name,'Soy milk');assert.equal(agreed.weight,174);
});
test('first pairing combines disjoint dates and app defaults; connection-specific settings remain local',()=>{
 const local=emptyState();local.profile.theme='glass';local.lookupSettings.proxyUrl='https://example.test';local.days['2026-12-06']={weight:174};
 const cloud=emptyState();cloud.profile.name='Joel';cloud.days['2026-12-07']={weight:173};
 const shared=recordForSync(local);assert.equal(shared.lookupSettings,undefined);assert.equal(shared.backupSettings,undefined);assert.equal(shared.profile.theme,undefined);
 const {merged,conflicts}=mergeRecords(recordForSync(emptyState()),shared,recordForSync(cloud));
 assert.equal(conflicts.length,0);assert.equal(merged.profile.name,'Joel');assert.equal(Object.keys(merged.days).length,2);
 const result=applyDeviceSettings(merged,local);assert.equal(result.profile.theme,'glass');assert.equal(result.lookupSettings.proxyUrl,'https://example.test');
 assert.equal(sameValue({b:2,a:1},{a:1,b:2}),true);
});
test('encryption uses a distinct access token, fresh nonce, and rejects incorrect key or altered ciphertext',async()=>{
 const key='a'.repeat(64),rec={name:'Synthetic secret diary'};
 const a=await encryptRecord(key,rec),b=await encryptRecord(key,rec);
 assert.notEqual(a,b);assert.equal(a.includes('Synthetic'),false);assert.notEqual(await syncAccessSecret(key),key);
 assert.deepEqual(await decryptRecord(key,a),rec);
 await assert.rejects(decryptRecord('b'.repeat(64),a),/decrypt/);
 const i=a.length-6;await assert.rejects(decryptRecord(key,a.slice(0,i)+(a[i]==='A'?'B':'A')+a.slice(i+1)),/decrypt/);
});
test('requests send only derived auth and ciphertext; revision conflicts never look like success',async()=>{
 const key='a'.repeat(64),pair={key,url:'https://private.workers.dev'};
 const token=await syncAccessSecret(key);
 const send=async(url,opts)=>{
  assert.equal(url,pair.url+'/v1/diary');assert.equal(opts.headers.Authorization,'Bearer '+token);assert.equal(opts.redirect,'error');
  if(opts.method==='GET')return Response.json({service:'fuel-and-flow-device-sync-v1',rev:0,envelope:null});
  assert.ok(!opts.body.includes('private food'));assert.ok(!opts.body.includes(key));return new Response(null,{status:409});
 };
 assert.deepEqual(await getCloud(pair,send),{rev:0,record:null});
 assert.deepEqual(await putCloud(pair,3,{food:'private food'},send),{retry:true});
});
