import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,createHmac} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';

const base='https://fuel-coach.example.workers.dev', mcp=base+'/mcp', app='https://shieldss.github.io';
const client='https://chatgpt.com/oauth/client.json', callback='https://chatgpt.com/connector_platform_oauth_redirect';
const deviceKey='a'.repeat(64), connectKey='b'.repeat(64);
test('real Worker runtime: OAuth consent/PKCE, sharing, safe draft staging, retrieval and clearing',async()=>{
 const webhook='https://chatgpt.com/mcp-events/test', key=Buffer.alloc(32,5), delivered=[];
 let verificationStatus=403, deferDelivery;
 execFileSync('node_modules/.bin/esbuild',['worker.js','--bundle','--format=esm','--external:cloudflare:workers','--outfile=dist/test-worker.mjs']);
 const mf=new Miniflare(await convertV4MiniflareOptions({compatibilityDate:'2026-11-29',compatibilityFlags:['global_fetch_strictly_public'],modules:true,scriptPath:'dist/test-worker.mjs',
  bindings:{APP_ORIGIN:app,MCP_RESOURCE:mcp,DEVICE_KEY:deviceKey,CONNECT_KEY:connectKey},kvNamespaces:['OAUTH_KV'],durableObjects:{COACH:{className:'CoachState',useSQLite:true}},
  outboundService:async req=>{
   if(req.url===webhook){
    const body=await req.text(),id=req.headers.get('webhook-id'),at=req.headers.get('webhook-timestamp');
    assert.equal(req.headers.get('webhook-signature'),'v1,'+createHmac('sha256',key).update(id+'.'+at+'.'+body).digest('base64'));
    const data=JSON.parse(body);if(data.type==='verification')return verificationStatus===200?Response.json({challenge:data.challenge}):new Response(null,{status:verificationStatus});
    delivered.push(data);
    if(deferDelivery)return new Response(null,{status:await deferDelivery});
    return new Response(null,{status:202});
   }
   assert.equal(req.url,client);return Response.json({client_id:client,client_name:'ChatGPT sample',redirect_uris:[callback],grant_types:['authorization_code','refresh_token'],response_types:['code'],token_endpoint_auth_method:'none'});}
 }));
 try{
  const req=(path,opts)=>mf.dispatchFetch(base+path,opts);
  const device=(method,body,origin=app,token=deviceKey,path='/device')=>req(path,{method,headers:{origin,Authorization:'Bearer '+token,...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  assert.equal((await device('GET',null,'https://example.org')).status,403);
  assert.equal((await device('GET',null,app,connectKey)).status,401);
  assert.equal((await req('/mcp',{method:'POST',body:'{}'})).status,401);
  const meta=await (await req('/.well-known/oauth-authorization-server')).json();
  assert.equal(meta.client_id_metadata_document_supported,true);
  const verifier='c'.repeat(64), params=new URLSearchParams({client_id:client,redirect_uri:callback,response_type:'code',scope:'fuel:coach',state:'sample-state',resource:mcp,code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url')});
  assert.equal((await req('/authorize?'+new URLSearchParams({...Object.fromEntries(params),redirect_uri:'https://example.org'}))).status,403);
  const show=await req('/authorize?'+params);
  const html=await show.text();
  assert.equal(show.status,200,html);
  const cookie=show.headers.get('set-cookie').split(';')[0], handle=html.match(/name="handle" value="([^"]+)"/)[1];
  const authorize=(origin,key)=>req('/authorize',{method:'POST',headers:{origin,cookie,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({handle,key}),redirect:'manual'});
  assert.equal((await authorize('https://elsewhere.example',connectKey)).status,403);
  assert.equal((await authorize(base,deviceKey)).status,403);
  const consent=await authorize(base,connectKey);
  assert.equal(consent.status,302,await consent.text());
  const back=new URL(consent.headers.get('location'));assert.equal(back.searchParams.get('iss'),base);
  const tokenParams={grant_type:'authorization_code',code:back.searchParams.get('code'),client_id:client,redirect_uri:callback,code_verifier:verifier,resource:mcp};
  const tokens=await req('/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(tokenParams)});
  const grant=await tokens.json(); assert.equal(tokens.status,200,JSON.stringify(grant));assert.ok(grant.access_token&&grant.refresh_token);
  async function call(method,params,expectError=false){
   const r=await req('/mcp',{method:'POST',headers:{Authorization:'Bearer '+grant.access_token,'content-type':'application/json',accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
   const response=await r.json();assert.equal(r.status,200,JSON.stringify(response));assert.ok(expectError?response.error:response.result,JSON.stringify(response));return expectError?response.error:response.result;
  }
  const tool=(name,arguments_)=>call('tools/call',{name,arguments:arguments_});
  assert.equal((await call('initialize',{protocolVersion:'2025-06-18'})).protocolVersion,'2025-06-18');
  assert.equal((await call('tools/list')).tools.length,4);
  const weekStart='2026-12-07', plan={schemaVersion:1,weekStart,days:Array.from({length:7},(_,i)=>({date:'2026-12-'+String(7+i).padStart(2,'0'),meals:[{name:'Synthetic sample',time:'09:00',portion:'1 serving',calories:100,protein:10,carbs:10,fat:2}]}))};
  assert.equal((await device('PUT',{kind:'plan',sample:true,weekStart,prompt:'Synthetic only'})).status,200);
  const shared=JSON.parse((await tool('get_shared_request',{})).content[0].text);
  assert.equal(shared.prompt,'Synthetic only');assert.equal(shared.sample,true);
  assert.equal((await tool('stage_plan_draft',{requestId:'wrong',plan})).isError,true);
  assert.equal((await tool('stage_plan_draft',{requestId:shared.requestId,plan:{...plan,days:[]}})).isError,true);
  assert.equal(JSON.parse((await tool('stage_plan_draft',{requestId:shared.requestId,plan})).content[0].text).staged,true);
  const retrieved=await (await device('GET')).json();
  assert.equal(retrieved.sample,true);assert.equal(retrieved.draft.days.length,7);
  const review=(method,body)=>device(method,body,app,deviceKey,'/device/review');
  const cancel=(requestId,origin=app,token=deviceKey)=>device('DELETE',{requestId},origin,token,'/device/review/cancel');
  const clear=(requestId,origin=app,token=deviceKey)=>device('DELETE',{requestId},origin,token,'/device/review/clear');
  const capabilities=await (await review('GET')).json();
  assert.equal(capabilities.canCancel,true);assert.equal(capabilities.canClear,true);
  assert.equal((await device('GET',null,'https://example.org',deviceKey,'/device/review')).status,403);
  assert.equal((await device('GET',null,app,connectKey,'/device/review')).status,401);
  const rr={period:'week',date:'2026-12-02',sample:true,prompt:'Synthetic review metrics only'};
  const first=await (await review('PUT',rr)).json();assert.equal(first.delivery,'manual');
  assert.equal((await cancel(first.requestId,'https://example.org')).status,403);
  assert.equal((await cancel(first.requestId,app,connectKey)).status,401);
  assert.equal((await cancel('invalid')).status,400);
  assert.equal((await clear(first.requestId,'https://example.org')).status,403);
  assert.equal((await clear(first.requestId,app,connectKey)).status,401);
  assert.equal((await clear('invalid')).status,400);
  const pendingClear=await clear(first.requestId);assert.equal(pendingClear.status,409);
  assert.equal((await pendingClear.json()).code,'review-not-completed');
  assert.equal((await (await review('GET')).json()).review.requestId,first.requestId);
  assert.equal((await device('DELETE',null,app,deviceKey,'/device/review/cancel')).status,400);
  assert.equal((await call('events/list',{})).events[0].name,'review.requested');
  const args={name:'review.requested',arguments:{},delivery:{mode:'webhook',url:webhook,secret:'whsec_'+key.toString('base64')}};
  assert.equal((await call('events/subscribe',{...args,delivery:{...args.delivery,url:'https://chatgpt.com.evil.test/event'}},true)).code,-32015);
  assert.equal((await call('events/subscribe',args,true)).data.reason,'challenge_failed');
  assert.equal((await (await review('GET')).json()).automatic,false);
  verificationStatus=200;
  const sub=await call('events/subscribe',args);
  assert.match(sub.id,/^ff-review-/);
  assert.equal((await call('events/subscribe',args)).id,sub.id);
  assert.equal((await (await review('GET')).json()).automatic,true);
  const sent=await (await review('PUT',rr)).json();
  assert.equal(sent.delivery,'queued');
  let status;for(let attempt=0;attempt<20;attempt++){
   status=(await (await review('GET')).json()).review.delivery;
   if(status==='accepted')break;
   await new Promise(resolve=>setTimeout(resolve,50));
  }
  const stale=await cancel(first.requestId);
  assert.equal(stale.status,409);
  assert.equal((await stale.json()).code,'review-not-pending');
  assert.equal((await (await review('GET')).json()).review.requestId,sent.requestId);
  assert.equal(status,'accepted');assert.equal(delivered.length,1);
  assert.deepEqual(delivered[0].data,{requestId:sent.requestId,sample:true});
  assert.equal((await tool('get_review_request',{requestId:first.requestId})).isError,true);
  const data=JSON.parse((await tool('get_review_request',{requestId:sent.requestId})).content[0].text);
  assert.equal(data.prompt,rr.prompt);assert.equal(data.from,'2026-11-30');assert.equal(data.to,'2026-12-06');
  assert.equal((await tool('stage_review_result',{requestId:first.requestId,result:'Wrong'})).isError,true);
  assert.equal((await tool('stage_review_result',{requestId:sent.requestId,result:' '})).isError,true);
  assert.equal((await tool('stage_review_result',{requestId:sent.requestId,result:'Sample review ready'})).isError,undefined);
  const dup=JSON.parse((await tool('stage_review_result',{requestId:sent.requestId,result:'Do not replace'})).content[0].text);
  assert.equal(dup.alreadyStaged,true);
  assert.equal((await cancel(sent.requestId)).status,409,'a staged result is not a pending review');
  assert.equal((await clear(first.requestId)).status,409,'stale ID cannot clear newer completed review');
  assert.equal((await (await review('GET')).json()).review.result,'Sample review ready');
  const cleared=await clear(sent.requestId);
  assert.equal(cleared.status,200);
  assert.deepEqual(await cleared.json(),{service:'fuel-and-flow-coach-v1',cleared:true,requestId:sent.requestId});
  const afterClear=await (await review('GET')).json();assert.equal(afterClear.review,null);assert.equal(afterClear.automatic,true);
  assert.equal((await tool('get_review_request',{requestId:sent.requestId})).isError,true);
  assert.equal((await tool('stage_review_result',{requestId:sent.requestId,result:'Do not restore the cleared review'})).isError,true);
  assert.equal((await (await device('GET')).json()).draft.days.length,7);
  assert.equal((await clear(sent.requestId)).status,409);
  let releaseDelivery;
  deferDelivery=new Promise(resolve=>{releaseDelivery=resolve;});
  try{
   const pending=await (await review('PUT',rr)).json();
   for(let attempt=0;!delivered.some(x=>x.data.requestId===pending.requestId)&&attempt<20;attempt++)await new Promise(resolve=>setTimeout(resolve,50));
   assert.equal(delivered.filter(x=>x.data.requestId===pending.requestId).length,1,'callback was already in flight');
   assert.equal((await clear(sent.requestId)).status,409,'stale completed ID cannot clear a new pending request');
   assert.equal((await clear(pending.requestId)).status,409,'current pending request requires Cancel, not Clear');
   const canceled=await cancel(pending.requestId);
   assert.equal(canceled.status,200);
   assert.deepEqual(await canceled.json(),{service:'fuel-and-flow-coach-v1',cancelled:true,requestId:pending.requestId});
   assert.equal((await (await review('GET')).json()).review,null);
   assert.equal((await tool('get_review_request',{requestId:pending.requestId})).isError,true);
   assert.equal((await tool('get_review_request',{})).isError,true);
   assert.equal((await tool('stage_review_result',{requestId:pending.requestId,result:'Late result'})).isError,true);
   assert.equal((await cancel(pending.requestId)).status,409);
   releaseDelivery(503);
   await new Promise(resolve=>setTimeout(resolve,1500));
   assert.equal(delivered.filter(x=>x.data.requestId===pending.requestId).length,1,'cancelled callback was not retried');
   assert.equal((await (await review('GET')).json()).review,null,'callback did not restore the request');
  }finally{releaseDelivery(503);}
  deferDelivery=null;
  assert.equal((await (await device('GET')).json()).draft.days.length,7);
  await call('events/unsubscribe',args);
  assert.equal((await (await review('GET')).json()).automatic,false);
  const manual=await (await review('PUT',rr)).json();assert.equal(manual.delivery,'manual');
  assert.equal((await cancel(manual.requestId)).status,200);
  const replace=await (await review('PUT',rr)).json();assert.notEqual(replace.requestId,manual.requestId);
  assert.equal((await tool('stage_review_result',{requestId:manual.requestId,result:'Late manual result'})).isError,true);
  assert.equal((await (await review('GET')).json()).review.requestId,replace.requestId);
  assert.equal((await review('DELETE')).status,200);
  assert.equal((await (await review('GET')).json()).review,null);
  assert.equal((await (await device('GET')).json()).draft.days.length,7);
  assert.equal((await device('DELETE')).status,200);assert.equal((await (await review('GET')).json()).review,null);
  assert.equal((await (await device('GET')).json()).draft,null);
  assert.equal((await tool('stage_plan_draft',{requestId:shared.requestId,plan})).isError,true);
 }finally{await mf.dispose();}
});
