import {readAccountSession,getHealthConsent,setHealthConsent,getHealthSnapshot} from './account-sync.js?v=2.24.49';
// Imported values stay in memory; a manual diary entry always takes priority.
let snapshot=null;
export function healthDay(date){
 const session=readAccountSession();
 return session&&snapshot?.token===session.token?snapshot.days.get(date)||null:null;
}
export function importedCheckin(day,key){
 const value={steps:day?.steps,sleep:day?.sleepMinutes==null?null:day.sleepMinutes/60,weight:day?.weightKg==null?null:day.weightKg*2.2046226218}[key];
 return typeof value==='number'&&Number.isFinite(value)&&value>=0?Math.round(value*10)/10:null;
}
export function effectiveCheckin(day,health,key){
 const manual=day?.[key],imported=importedCheckin(health,key);
 if(manual!==null&&manual!==undefined&&manual!=='')return {value:manual,source:'manual',imported};
 return {value:imported,source:imported!==null?'health':null,imported};
}
export function healthExercise(day){
 const v=day?.exerciseMinutes;
 return typeof v==='number'&&Number.isFinite(v)&&v>=0?Math.round(v):null;
}
// Original linked-loop icon; identifies the read-only Health Connect source.
export const healthSourceIcon=()=>'<span class="health-source-icon" role="img" aria-label="From Health Connect" title="From Health Connect"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.1"><path stroke="#0879d1" d="M12 6.8 9.7 4.5a4 4 0 0 0-5.7 5.7l4.1 4.1a4 4 0 0 0 5.7 0l2-2"/><path stroke="#07866d" d="m12 17.2 2.3 2.3a4 4 0 0 0 5.7-5.7l-4.1-4.1a4 4 0 0 0-5.7 0l-2 2"/></svg></span>';
export async function bindHealthConnect(date,onSnapshot=()=>{}){
 const control=document.querySelector('#health-connect-control'),overview=document.querySelector('#health-connect-exercise')||document.querySelector('#material-health-trend-cards')||document.querySelector('#material-health-dashboard');
 if(!control&&!overview)return;
 const session=readAccountSession();
 const current=el=>el?.isConnected&&readAccountSession()?.token===session?.token;
 const msg=(el,message)=>{if(current(el))el.textContent=message;};
 const element=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;};
 if(!session){snapshot=null;msg(control,'Sign in to your Fuel & Flow account to manage Health Connect.');if(overview)onSnapshot();return;}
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
     try{await setHealthConsent(session,enable);snapshot=null;if(current(control))await bindHealthConnect(date,onSnapshot);}
     catch{msg(control,'Could not change Health Connect settings. Try again.');}
    };
   }
  }
  if(!current(overview))return;
  if(!c.enabled){snapshot=null;onSnapshot();return;}
  const data=await getHealthSnapshot(session);
  if(!current(overview))return;
  snapshot={token:session.token,days:new Map((data.record?.days||[]).map(d=>[d.date,d])),updatedAt:data.updatedAt};
  onSnapshot();
 }catch{
  msg(control,'Health Connect status unavailable. Your diary is unchanged.');
  // A failed refresh must not discard other imported metrics for this session.
  if(current(overview))onSnapshot();
 }
}
export function healthUpdatedAt(){
 const session=readAccountSession();
 return session&&snapshot?.token===session.token?snapshot.updatedAt:null;
}
