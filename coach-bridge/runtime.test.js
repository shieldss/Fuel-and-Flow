import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';

const base='https://fuel-coach.example.workers.dev', mcp=base+'/mcp', app='https://shieldss.github.io';
const client='https://chatgpt.com/oauth/client.json', callback='https://chatgpt.com/connector_platform_oauth_redirect';
const deviceKey='a'.repeat(64), connectKey='b'.repeat(64);
test('real Worker runtime: OAuth consent/PKCE, sharing, safe draft staging, retrieval and clearing',async()=>{
 execFileSync('node_modules/.bin/esbuild',['worker.js','--bundle','--format=esm','--external:cloudflare:workers','--outfile=dist/test-worker.mjs']);
 const mf=new Miniflare(await convertV4MiniflareOptions({compatibilityDate:'2026-11-29',compatibilityFlags:['global_fetch_strictly_public'],modules:true,scriptPath:'dist/test-worker.mjs',
  bindings:{APP_ORIGIN:app,MCP_RESOURCE:mcp,DEVICE_KEY:deviceKey,CONNECT_KEY:connectKey},kvNamespaces:['OAUTH_KV'],durableObjects:{COACH:{className:'CoachState',useSQLite:true}},
  outboundService:req=>{assert.equal(req.url,client);return Response.json({client_id:client,client_name:'ChatGPT sample',redirect_uris:[callback],grant_types:['authorization_code','refresh_token'],response_types:['code'],token_endpoint_auth_method:'none'});}
 }));
 try{
  const req=(path,opts)=>mf.dispatchFetch(base+path,opts);
  const device=(method,body,origin=app,token=deviceKey)=>req('/device',{method,headers:{origin,Authorization:'Bearer '+token,...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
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
  async function call(method,params){
   const r=await req('/mcp',{method:'POST',headers:{Authorization:'Bearer '+grant.access_token,'content-type':'application/json',accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
   const response=await r.json();assert.equal(r.status,200,JSON.stringify(response));assert.ok(response.result,JSON.stringify(response));return response.result;
  }
  const tool=(name,arguments_)=>call('tools/call',{name,arguments:arguments_});
  assert.equal((await call('initialize',{protocolVersion:'2025-06-18'})).protocolVersion,'2025-06-18');
  assert.equal((await call('tools/list')).tools.length,2);
  const weekStart='2026-12-07', plan={schemaVersion:1,weekStart,days:Array.from({length:7},(_,i)=>({date:'2026-12-'+String(7+i).padStart(2,'0'),meals:[{name:'Synthetic sample',time:'09:00',portion:'1 serving',calories:100,protein:10,carbs:10,fat:2}]}))};
  assert.equal((await device('PUT',{kind:'plan',sample:true,weekStart,prompt:'Synthetic only'})).status,200);
  const shared=JSON.parse((await tool('get_shared_request',{})).content[0].text);
  assert.equal(shared.prompt,'Synthetic only');assert.equal(shared.sample,true);
  assert.equal((await tool('stage_plan_draft',{requestId:'wrong',plan})).isError,true);
  assert.equal((await tool('stage_plan_draft',{requestId:shared.requestId,plan:{...plan,days:[]}})).isError,true);
  assert.equal(JSON.parse((await tool('stage_plan_draft',{requestId:shared.requestId,plan})).content[0].text).staged,true);
  const retrieved=await (await device('GET')).json();
  assert.equal(retrieved.sample,true);assert.equal(retrieved.draft.days.length,7);
  assert.equal((await device('DELETE')).status,200);
  assert.equal((await (await device('GET')).json()).draft,null);
  assert.equal((await tool('stage_plan_draft',{requestId:shared.requestId,plan})).isError,true);
 }finally{await mf.dispose();}
});
