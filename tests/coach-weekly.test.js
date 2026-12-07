import {test} from 'node:test';
import assert from 'node:assert/strict';
import {weeklySnapshot,validateWeeklySnapshot,weeklyContext,WEEKLY_TTL,dayInZone} from '../coach-weekly.js';
import {coachWeeklyRequest} from '../coach-connection.js';

const eastern='America/New_York', evening=new Date('2026-12-07T00:15:00Z'); // Sunday in New York
const meal={name:'Rice and chicken',time:'12:01',portion:'1 bowl',calories:400,protein:28,carbs:53,fat:8};
const diary={profile:{name:'Private person'},plans:{'2026-12-06':{meals:[{name:'Skip planned-only food'}]}},days:{
 '2026-11-29':{weight:180},
 '2026-11-30':{meals:[{...meal,id:'do-not-share',originalPlan:{name:'Private plan'}}],drinks:[{type:'Milk',time:'09:00',ounces:8,calories:100,protein:8,carbs:12,fat:0,id:'private-drink'}],energyAfternoon:6,weight:175,complete:true,notes:'Private notes',exercises:[{type:'BJJ',title:'Personal workout label',duration:60,time:'18:00'}]},
 '2026-12-06':{meals:[{...meal,name:'Lunch'}],weight:174,energyBefore:5},
 '2026-12-07':{weight:999}
}};
const fixture=()=>weeklySnapshot(diary,'2026-12-06',eastern);
const record=(snapshot=fixture())=>({snapshot,expires:+evening+WEEKLY_TTL,syncedAt:+evening});
test('weekly export whitelists logged details and no planned entries, identifiers or journal notes',()=>{
 const original=JSON.stringify(diary),snapshot=fixture(),data=JSON.stringify(snapshot);
 assert.equal(JSON.stringify(diary),original);
 for(const word of ['Private','planned-only','do-not-share','private-drink','Personal workout','999'])assert.equal(data.includes(word),false);
 const result=weeklyContext(record(validateWeeklySnapshot(snapshot,evening)),'2026-12-07',evening);
 assert.equal(result.days.length,7);assert.equal(result.syncedThrough,'2026-12-06');assert.equal(result.foodLogCompleteDays,1);
 assert.deepEqual(result.days[0].intake,{calories:500,protein:36,carbs:65,fat:8});
 assert.equal(result.days[0].weightLb,175);assert.equal(result.days[0].energy.energyAfternoon,6);assert.equal(result.days[0].training[0].duration,60);
 assert.equal(result.days[1].weightLb,null);assert.equal(result.days[1].intake,null);
 assert.equal(result.days[6].foodLogComplete,false);
});
test('device time zone selects only the most recent Sunday-ending week; date coverage and expiration are explicit',()=>{
 assert.equal(dayInZone(evening,eastern),'2026-12-06');
 const saturday=weeklySnapshot(diary,'2026-12-05',eastern);
 const result=weeklyContext(record(saturday),'2026-12-07',evening);
 assert.equal(result.days.length,6);assert.equal(result.syncedThrough,'2026-12-05');
 assert.equal(weeklyContext(record(),'2026-11-30',evening).available,false);
 assert.equal(weeklyContext(record(),'2026-12-14',evening).available,false);
 assert.equal(weeklyContext(record(),'2026-12-07',new Date('2026-12-08T12:00:00Z')).available,true);
 assert.equal(weeklyContext({...record(),expires:+evening},'2026-12-07',evening).available,false);
 assert.throws(()=>weeklyContext(null,'2026-12-06',evening),/Monday/);
});
test('server rejects forged coverage and drops fields outside its allowlist',()=>{
 const snap=fixture();
 snap.days.find(d=>d.date==='2026-11-30').notes='not allowed';
 assert.ok(!JSON.stringify(validateWeeklySnapshot(snap,evening)).includes('not allowed'));
 assert.throws(()=>validateWeeklySnapshot({...snap,timeZone:'UTC'},evening),/date/);
 assert.throws(()=>validateWeeklySnapshot({...snap,days:snap.days.slice(1)},evening),/range/);
});
test('weekly device client sends data only to the private authenticated path and handles revocation',async()=>{
 const connection={url:'https://unit.workers.dev',token:'a'.repeat(64)};
 assert.deepEqual(await coachWeeklyRequest(connection,'PUT',{action:'sync'},(url,opts)=>{
  assert.equal(url,connection.url+'/device/weekly');assert.equal(opts.headers.Authorization,'Bearer '+connection.token);
  assert.equal(opts.redirect,'error');assert.equal(opts.credentials,'omit');assert.equal(opts.cache,'no-store');
  return Response.json({code:'weekly-consent-revoked'},{status:409});
 }),{code:'weekly-consent-revoked'});
 await assert.rejects(coachWeeklyRequest(connection,'GET',undefined,()=>new Response(null,{status:404})),/Update your/);
});
