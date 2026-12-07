import {addDays,parsePlan,validDate,weekStart} from './core.js?v=2.24.34';

export function prepareAutomaticPlan(state,delivery,today,makeId=()=>crypto.randomUUID()){
 const monday=delivery?.weekStart;
 if(!validDate(monday)||weekStart(monday)!==monday||!validDate(today)||!new RegExp('^weekly-'+monday+'-[a-f0-9]{64}$').test(delivery?.id))throw Error('Invalid automatic meal plan.');
 if(state.autoPlanReceipt?.id===delivery.id)return {status:'applied'};
 if(today>monday||today<addDays(monday,-1))return {status:'expired'};
 const draft=parsePlan(JSON.stringify(delivery.plan),monday),dates=Object.keys(draft);
 if(dates.some(date=>Object.hasOwn(state.plans,date)||(state.days[date]?.meals||[]).length||state.days[date]?.complete))return {status:'protected'};
 const plans={...state.plans};
 for(const date of dates)plans[date]={...draft[date],meals:draft[date].meals.map(m=>({...m,id:makeId()}))};
 return {status:'applied',next:{...state,plans,autoPlanReceipt:{id:delivery.id,weekStart:monday}}};
}
