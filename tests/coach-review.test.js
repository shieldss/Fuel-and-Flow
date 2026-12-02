import {test} from 'node:test';
import assert from 'node:assert/strict';
import {connectedReview,reviewWindow} from '../coach-review.js';
import {coachReviewRequest,cancelCoachReview,clearCoachReview} from '../coach-connection.js';
import {emptyState,freshDay} from '../core.js';
import {reviewCallback,reviewCallbackTraceOrigin,reviewSecret,reviewEventPayload,signedReviewWebhook} from '../coach-bridge/review-events.js';
import {createHmac} from 'node:crypto';

const at=new Date('2026-12-02T15:00:00Z'), date='2026-12-02';
test('connected reviews resolve day, Monday week, month and leap day without off-by-one',()=>{
 assert.deepEqual(reviewWindow('day',date),{period:'day',date,from:date,to:date});
 assert.deepEqual(reviewWindow('week',date),{period:'week',date,from:'2026-11-30',to:'2026-12-06'});
 assert.equal(reviewWindow('month','2028-02-12').to,'2028-02-29');
 assert.throws(()=>reviewWindow('quarter',date),/valid/);
 assert.throws(()=>connectedReview(emptyState(),'day','2026-12-03',{now:at}),/earlier/);
});
test('connected review shares checked metrics, not personal labels or notes',()=>{
 const s=emptyState(),day=freshDay(date,s.weeklyTraining);
 s.profile.name='Not Shared';
 day.notes='Secret notes';
 day.steps=7400;
 day.energyMorning=6;
 day.meals=[{id:'not-shared',name:'Secret meal title',time:'09:00',calories:100,protein:10,carbs:5,fat:2}];
 s.days[date]=day;
 for(const period of ['day','week','month']){
  const p=connectedReview(s,period,date,{now:at});
  assert.match(p.prompt,/"steps":7400/);
  assert.match(p.prompt,/"foodLogStatus":"Partial"/);
  assert.doesNotMatch(p.prompt,/Secret|Not Shared|not-shared/);
  assert.doesNotMatch(p.prompt,/"date":"2026-12-03"/);
 }
 const p=connectedReview(s,'day',date,{sample:true,now:at});
 assert.doesNotMatch(p.prompt,/7400|Secret/);
 assert.match(p.prompt,/Fictional/);
});
test('review uses separated device route without exposing credential in URL',async()=>{
 const token='a'.repeat(64);
 const c={url:'https://review.example.workers.dev',token};
 let request;
 const send=async(url,init)=>{request={url,init};return Response.json({service:'fuel-and-flow-coach-v1',automatic:true});};
 await coachReviewRequest(c,'GET',null,send);
 assert.equal(request.url,c.url+'/device/review');
 assert.equal(request.init.headers.Authorization,'Bearer '+token);
 assert.equal(request.init.redirect,'error');
 await assert.rejects(()=>coachReviewRequest(c,'GET',null,async()=>new Response('',{status:404})),/Update your/);
});
test('cancel targets only the selected review and requires matching confirmation',async()=>{
 const c={url:'https://review.example.workers.dev',token:'a'.repeat(64)},requestId='00000000-0000-4000-8000-000000000001';
 const service='fuel-and-flow-coach-v1';
 assert.equal(await cancelCoachReview(c,requestId,async(url,init)=>{
  assert.equal(url,c.url+'/device/review/cancel');
  assert.equal(init.method,'DELETE');
  assert.deepEqual(JSON.parse(init.body),{requestId});
  assert.equal(init.headers.Authorization,'Bearer '+c.token);
  return Response.json({service,cancelled:true,requestId});
 }),true);
 assert.equal(await cancelCoachReview(c,requestId,async()=>Response.json({service,code:'review-not-pending'},{status:409})),false);
 await assert.rejects(()=>cancelCoachReview(c,requestId,async()=>new Response('',{status:404})),/Update your.*Worker to cancel/);
 for(const reply of [{cleared:true},{cancelled:true,requestId:'different'},{cancelled:false,requestId}]){
  await assert.rejects(()=>cancelCoachReview(c,requestId,async()=>Response.json({service,...reply})),/did not confirm/);
 }
 await assert.rejects(()=>cancelCoachReview(c,requestId,async()=>{throw Error('offline');}),/Could not reach/);
});
test('clear targets only the completed review and rejects fallback deletion responses',async()=>{
 const c={url:'https://review.example.workers.dev',token:'a'.repeat(64)},requestId='00000000-0000-4000-8000-000000000008';
 const service='fuel-and-flow-coach-v1';
 assert.equal(await clearCoachReview(c,requestId,async(url,init)=>{
  assert.equal(url,c.url+'/device/review/clear');
  assert.equal(init.method,'DELETE');
  assert.deepEqual(JSON.parse(init.body),{requestId});
  assert.equal(init.headers.Authorization,'Bearer '+c.token);
  return Response.json({service,cleared:true,requestId});
 }),true);
 assert.equal(await clearCoachReview(c,requestId,async()=>Response.json({service,code:'review-not-completed'},{status:409})),false);
 await assert.rejects(()=>clearCoachReview(c,requestId,async()=>new Response('',{status:404})),/Update your.*Worker to clear/);
 for(const reply of [{cleared:true},{cleared:true,requestId:'different'},{cancelled:true,requestId}]){
  await assert.rejects(()=>clearCoachReview(c,requestId,async()=>Response.json({service,...reply})),/did not confirm/);
 }
});
test('event webhook uses exact verified origin and signs ID-only payload',async()=>{
 const url='https://chatgpt.com/mcp-events/test', key=Buffer.alloc(32,7),secret='whsec_'+key.toString('base64');
 assert.equal(reviewCallback(url),url);
 for(const bad of ['https://chatgpt.com.example.net/event','https://chatgpt.com@evil.example/event','http://chatgpt.com/event','https://chatgpt.com:8443/event','https://openai.com/event','https://chatgpt.com/event#no'])assert.equal(reviewCallback(bad),null);
 assert.equal(reviewCallback('https://api.openai.com/event','https://api.openai.com'),'https://api.openai.com/event');
 assert.equal(reviewCallback('https://1.2.3.4/event','https://1.2.3.4'),null);
 assert.equal(reviewSecret('whsec_aA=='),null);
 const e=reviewEventPayload({id:'sample-id',created:at.getTime(),sample:true,prompt:'DO NOT SEND',date});
 await signedReviewWebhook({id:'sub',url,secret},e.eventId,e,async(target,init)=>{
  assert.equal(target,url);assert.equal(init.redirect,'manual');
  assert.deepEqual(JSON.parse(init.body).data,{requestId:'sample-id',sample:true});
  assert.equal(init.headers['webhook-signature'],'v1,'+createHmac('sha256',key).update(e.eventId+'.'+init.headers['webhook-timestamp']+'.'+init.body).digest('base64'));
  assert.doesNotMatch(init.body,/DO NOT SEND|2026-12-02.*date/);
  return new Response(null,{status:202});
 });
});


test('review setup logs disclose only a permitted origin, never paths or values',()=>{
 assert.equal(reviewCallbackTraceOrigin('https://api.openai.com/private-path?secret=private'), 'https://api.openai.com');
 assert.equal(reviewCallbackTraceOrigin('https://private.example.com/private-path'), 'not-allowed');
 assert.equal(reviewCallbackTraceOrigin('https://user:secret@chatgpt.com/private'), 'not-allowed');
 assert.equal(reviewCallbackTraceOrigin(undefined), 'missing');
});
