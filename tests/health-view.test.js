import test from 'node:test';
import assert from 'node:assert/strict';
import {effectiveCheckin,importedCheckin,healthExercise,healthSourceIcon,bindHealthConnect,healthDay,healthUpdatedAt} from '../health-view.js';

test('imported check-in converts units, preserves zero, and never overwrites manual values',()=>{
 const health={steps:8256,sleepMinutes:455,weightKg:80,exerciseMinutes:77};
 assert.deepEqual(effectiveCheckin({},health,'steps'),{value:8256,source:'health',imported:8256});
 assert.equal(importedCheckin(health,'sleep'),7.6);
 assert.equal(importedCheckin(health,'weight'),176.4);
 assert.deepEqual(effectiveCheckin({steps:0},health,'steps'),{value:0,source:'manual',imported:8256});
 assert.deepEqual(effectiveCheckin({sleep:8},health,'sleep'),{value:8,source:'manual',imported:7.6});
 assert.deepEqual(effectiveCheckin({weight:null},health,'weight'),{value:176.4,source:'health',imported:176.4});
 assert.deepEqual(effectiveCheckin({}, {steps:0},'steps'),{value:0,source:'health',imported:0});
 assert.deepEqual(effectiveCheckin({}, {sleepMinutes:null},'sleep'),{value:null,source:null,imported:null});
 assert.equal(effectiveCheckin({energyMorning:6},health,'energyMorning').value,6);
 assert.equal(healthExercise(health),77);
 assert.equal(healthExercise({exerciseMinutes:0}),0);
 assert.equal(healthExercise({exerciseMinutes:null}),null);
 assert.match(healthSourceIcon(),/aria-label="From Health Connect"/);
});

test('overview snapshot is scoped to current account, clears on disabled sharing and never persists health data',async()=>{
 const origin='https://fuel-and-flow-accounts.shieldss.workers.dev',accountId='a'.repeat(64);
 const session={accountId,scope:'web',token:accountId+'.'+'b'.repeat(64),origin,expiresAt:Date.now()+600000};
 let sessionJSON=JSON.stringify(session),enabled=true,requests=[],changes=0;
 const node={isConnected:true};
 globalThis.sessionStorage={getItem:()=>sessionJSON,setItem(){throw Error('Health must never persist');}};
 globalThis.localStorage={getItem:()=>null,setItem(){throw Error('Health must never persist');}};
 globalThis.document={querySelector:s=>s==='#health-connect-exercise'?node:null};
 const originalFetch=globalThis.fetch;
 globalThis.fetch=async(url,options)=>{
  requests.push({url,method:options.method});assert.equal(options.headers.Authorization,'Bearer '+session.token);
  if(url.endsWith('/consent'))return Response.json({enabled});
  return Response.json({record:{days:[{date:'2026-12-21',steps:1234}]},updatedAt:'2026-12-21T12:00:00Z'});
 };
 try{
  await bindHealthConnect('2026-12-21',()=>changes++);
  assert.equal(healthDay('2026-12-21').steps,1234);assert.equal(healthDay('2026-12-20'),null);
  assert.equal(healthUpdatedAt(),'2026-12-21T12:00:00Z');
  sessionJSON=JSON.stringify({...session,token:accountId+'.'+'c'.repeat(64)});
  assert.equal(healthDay('2026-12-21'),null);
  sessionJSON=JSON.stringify(session);enabled=false;
  await bindHealthConnect('2026-12-21',()=>changes++);
  assert.equal(healthDay('2026-12-21'),null);assert.equal(healthUpdatedAt(),null);
  assert.equal(changes,2);assert.equal(requests.filter(x=>x.url.endsWith('/snapshot')).length,1);
  assert.ok(requests.every(x=>x.method==='GET'));
 }finally{globalThis.fetch=originalFetch;delete globalThis.document;delete globalThis.localStorage;delete globalThis.sessionStorage;}
});
