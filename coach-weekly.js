import {actualExercises, addDays, dateKey, validateMeal, validDate, weekStart} from './core.js?v=2.24.18';
import {fluidTotal} from './hydration-tools.js?v=2.15.0';

export const WEEKLY_PATH='/device/weekly';
export const WEEKLY_KEY='fuel-and-flow-weekly-sharing-v1';
export const WEEKLY_TTL=8*86400000;
export const WEEKLY_LEASE=/^[a-f0-9-]{36}$/;
const nutrients=['calories','protein','carbs','fat'];
const energyKeys=['energyMorning','energyAfternoon','energyEvening','energyBefore','energyAfter'];
const hm=/^([01]\d|2[0-3]):[0-5]\d$/;
const numeric=(value,min,max)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
const take=(v,min,max)=>numeric(v,min,max)?v:null;
const pick=(value,keys)=>Object.fromEntries(keys.map(k=>[k,value[k]]));
const trainTypes=['BJJ','Weights','Walk','Other'];
const empty=(date)=>({date,foodLogComplete:false,weightLb:null,energy:pick(Object.fromEntries(energyKeys.map(k=>[k,null])),energyKeys),waterOz:null,meals:[],drinks:[],training:[]});
const makeDates=day=>Array.from({length:7+((new Date(day+'T12:00:00Z').getUTCDay()+6)%7)+1},(_,i)=>addDays(weekStart(day),i-7));
export function weeklySnapshot(state,asOf=dateKey(),timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone){
 return {schemaVersion:1,asOf,timeZone,days:makeDates(asOf).map(date=>{
  const d=state.days[date];if(!d)return empty(date);
  return {date,foodLogComplete:d.complete===true,weightLb:take(d.weight,1,10000),
   energy:Object.fromEntries(energyKeys.map(k=>[k,take(d[k],1,10)])),waterOz:fluidTotal(d),
   meals:(d.meals||[]).map(m=>pick(m,['time','name','portion',...nutrients])),
   drinks:(d.drinks||[]).map(m=>pick(m,['time','type','ounces',...nutrients])),
   training:actualExercises(d).filter(x=>trainTypes.includes(x.type)).map(x=>({type:x.type,time:hm.test(x.time)?x.time:null,duration:take(x.duration,0,10000)}))};
 })};
}
export function dayInZone(date,timeZone){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
 const val=k=>parts.find(p=>p.type===k)?.value;return [val('year'),val('month'),val('day')].join('-');
}
export function validateWeeklySnapshot(x,now=new Date()){
 if(x?.schemaVersion!==1||!validDate(x.asOf)||typeof x.timeZone!=='string'||!x.timeZone||x.timeZone.length>80||x.asOf!==dayInZone(now,x.timeZone))throw Error('Invalid snapshot date.');
 const dates=makeDates(x.asOf);
 if(!Array.isArray(x.days)||x.days.length!==dates.length)throw Error('Invalid snapshot range.');
 return {schemaVersion:1,asOf:x.asOf,timeZone:x.timeZone,days:x.days.map((r,i)=>{
  if(r?.date!==dates[i]||typeof r.foodLogComplete!=='boolean'||!Array.isArray(r.meals)||!Array.isArray(r.drinks)||!Array.isArray(r.training))throw Error('Invalid diary day.');
  const meals=r.meals.map(m=>pick(validateMeal(pick(m,['time','name','portion',...nutrients])),['time','name','portion',...nutrients]));
  const drinks=r.drinks.map(m=>{
   if(typeof m?.type!=='string'||!m.type.trim()||m.type.length>100||typeof m.time!=='string'||!hm.test(m.time)||!numeric(m.ounces,0.00001,500)||!nutrients.every(k=>numeric(m[k],0,10000)))throw Error('Invalid drink.');
   return pick(m,['time','type','ounces',...nutrients]);
  });
  const training=r.training.map(t=>{
   if(!trainTypes.includes(t?.type)||!(t.time===null||typeof t.time==='string'&&hm.test(t.time))||!(t.duration===null||numeric(t.duration,0,10000)))throw Error('Invalid exercise.');
   return pick(t,['type','time','duration']);
  });
  const energy=Object.fromEntries(energyKeys.map(k=>[k,take(r.energy?.[k],1,10)]));
  return {date:r.date,foodLogComplete:r.foodLogComplete,weightLb:take(r.weightLb,1,10000),energy,waterOz:take(r.waterOz,0,1000000),meals,drinks,training};
 })};
}
export function weeklyContext(record,planWeekStart,now=new Date()){
 if(!validDate(planWeekStart)||weekStart(planWeekStart)!==planWeekStart)throw Error('Pass the upcoming Monday as planWeekStart (YYYY-MM-DD).');
 const from=addDays(planWeekStart,-7),to=addDays(planWeekStart,-1);
 if(!record?.snapshot||record.expires<=+now)return {available:false,from,to,reason:'No recent weekly data is shared. Use the usual targets without inferring results.'};
 const s=record.snapshot;
 const localToday=dayInZone(now,s.timeZone);
 const lastSunday=addDays(weekStart(localToday),localToday===addDays(weekStart(localToday),6)?6:-1);
 if(to!==lastSunday)return {available:false,from,to,reason:'Only the most recent Sunday-ending week is available.'};
 const days=s.days.filter(d=>d.date>=from&&d.date<=to).map(d=>{
  const intake=[...d.meals,...d.drinks];
  const totals=intake.length?Object.fromEntries(nutrients.map(k=>[k,Math.round(intake.reduce((sum,m)=>sum+m[k],0)*100)/100])):null;
  return {...d,intake:totals};
 });
 if(!days.length)return {available:false,from,to,reason:'The device has not synced this week.'};
 return {available:true,from,to,syncedThrough:days.at(-1).date,lastSyncedAt:new Date(record.syncedAt).toISOString(),timeZone:s.timeZone,foodLogCompleteDays:days.filter(d=>d.foodLogComplete).length,weightUnit:'lb',energyScale:'1–10',days};
}
export function readWeeklyConsent(storage=localStorage){
 try {const s=JSON.parse(storage.getItem(WEEKLY_KEY));return typeof s?.url==='string'&&typeof s.lease==='string'&&WEEKLY_LEASE.test(s.lease)?s:null;}catch{return null;}
}
