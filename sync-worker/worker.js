const LIMIT=5_593_000;
const PATH='/v1/diary';
const service='fuel-and-flow-device-sync-v1';
const cleanHeaders={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
const json=(data,status=200,headers={})=>Response.json({service,...data},{status,headers:{...cleanHeaders,...headers}});
const hex=/^[a-f0-9]{64}$/;
const enc=new TextEncoder();
const authorized=(provided,secret)=>hex.test(provided??'')&&hex.test(secret??'')&&crypto.subtle.timingSafeEqual(enc.encode(provided),enc.encode(secret));
async function readPut(req){
 const reader=req.body?.getReader();
 if(!reader)return null;
 const decoder=new TextDecoder('utf-8',{fatal:true});let size=0,text='';
 try {
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   size+=value.byteLength;if(size>LIMIT){await reader.cancel();return null;}
   text+=decoder.decode(value,{stream:true});
  }
  const v=JSON.parse(text+decoder.decode());
  return Number.isSafeInteger(v?.rev)&&v.rev>=0&&typeof v.envelope==='string'&&v.envelope.length>=40&&v.envelope.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(v.envelope)?{rev:v.rev,envelope:v.envelope}:null;
 }catch{return null;}
}
export class SyncOwner{
 constructor(ctx){this.storage=ctx.storage;}
 async fetch(req){
  if(req.method==='GET'){const s=await this.storage.get('diary');return json(s??{rev:0,envelope:null});}
  if(req.method!=='PUT')return json({error:'Method not allowed'},405);
  const incoming=await readPut(req);
  if(!incoming)return json({error:'Invalid or oversized encrypted diary'},400);
  return this.storage.transaction(async tx=>{
   const curr=await tx.get('diary'),rev=curr?.rev??0;
   if(rev!==incoming.rev)return json({error:'Diary changed on another device'},409);
   await tx.put('diary',{rev:rev+1,envelope:incoming.envelope});
   return json({rev:rev+1});
  });
 }
}
export default {async fetch(req,env){
 if(new URL(req.url).pathname!==PATH)return json({error:'Not found'},404);
 const origin=req.headers.get('origin');
 if(!env.APP_ORIGIN||origin!==env.APP_ORIGIN)return json({error:'Origin not allowed'},403);
 const headers={'access-control-allow-origin':origin,vary:'Origin','access-control-allow-methods':'GET, PUT, OPTIONS','access-control-allow-headers':'Authorization, Content-Type'};
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...cleanHeaders,...headers}});
 if(!['GET','PUT'].includes(req.method))return json({error:'Method not allowed'},405,headers);
 if(!authorized(req.headers.get('authorization')?.replace(/^Bearer /,''),env.SYNC_ACCESS))return json({error:'Unauthorized'},401,headers);
 if(req.method==='PUT'){
  const length=Number(req.headers.get('content-length'));
  if(length>LIMIT)return json({error:'Diary too large'},413,headers);
 }
 const object=env.SYNC.get(env.SYNC.idFromName('private-owner-v1'));
 const res=await object.fetch('https://sync-state/diary',{method:req.method,...(req.method==='PUT'?{body:req.body}:{})});
 return new Response(res.body,{status:res.status,headers:{...cleanHeaders,...headers,'content-type':'application/json'}});
}};
