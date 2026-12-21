import {readAccountSession,getHealthConsent,setHealthConsent,getHealthSnapshot} from './account-sync.js?v=2.24.44';
export function healthMetrics(day){
 const n=(v,fn)=>typeof v==='number'&&Number.isFinite(v)?fn(v):'Not recorded';
 return [
 ['Steps',n(day?.steps,v=>v.toLocaleString())],
 ['Sleep',n(day?.sleepMinutes,v=>(v/60).toFixed(1)+' hr')],
 ['Weight',n(day?.weightKg,v=>(v*2.2046226218).toFixed(1)+' lb')],
 ['Exercise',n(day?.exerciseMinutes,v=>Math.round(v)+' min')]
 ];
}
export async function bindHealthConnect(date){
 const control=document.querySelector('#health-connect-control'),overview=document.querySelector('#health-connect-overview');
 if(!control&&!overview)return;
 const session=readAccountSession();
 const current=el=>el?.isConnected&&readAccountSession()?.token===session?.token;
 const msg=(el,message)=>{if(current(el))el.textContent=message;};
 const element=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;};
 if(!session){msg(control,'Sign in to your Fuel & Flow account to manage Health Connect.');if(overview)overview.hidden=true;return;}
 try{
  const c=await getHealthConsent(session);
  if(current(control)){
   control.replaceChildren(element('p',c.available?(c.enabled?(c.deviceId?'Health Connect companion paired.':'Enabled — open Fuel & Flow Connect on your Android phone.'):'Health sharing is off.'):'Health Connect is not yet enabled on the account service.','small muted'));
   if(c.available||c.deviceId||c.rev>0){
    const b=element('button',c.enabled||c.deviceId||c.rev>0?'Disable & delete uploaded health data':'Enable Health Connect','btn secondary');b.type='button';control.append(b);
    b.onclick=async()=>{
     const enable=!(c.enabled||c.deviceId||c.rev>0);
     if(!enable&&!confirm('Disable Health Connect and permanently delete uploaded health summaries? Your diary and original Android records are unchanged.'))return;
     b.disabled=true;
     try{await setHealthConsent(session,enable);if(current(control))await bindHealthConnect(date);}
     catch{msg(control,'Could not change Health Connect settings. Try again.');}
    };
   }
  }
  if(!current(overview))return;
  if(!c.enabled){overview.hidden=true;return;}
  const data=await getHealthSnapshot(session);
  if(!current(overview))return;
  overview.hidden=false;
  const day=data.record?.days?.find(d=>d.date===date);
  overview.replaceChildren(element('h2','Health Connect'),element('p',data.updatedAt?'Last synced '+new Date(data.updatedAt).toLocaleString():'Waiting for the first sync','small muted'));
  if(!day){overview.append(element('p','No imported summary for this date.','small muted'));return;}
  const dl=element('dl','','');for(const [label,value] of healthMetrics(day)){dl.append(element('dt',label),element('dd',value));}overview.append(dl,element('p','Daily imported totals · separate from manually logged data. Sleep uses local calendar days.','small muted'));
 }catch{
  msg(control,'Health Connect status unavailable. Your diary is unchanged.');
  if(current(overview))overview.hidden=true;
 }
}
