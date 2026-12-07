import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyState,freshDay,range,validateBackup} from '../core.js';
import {prepareAutomaticPlan} from '../auto-plan.js';
import {mergeRecords} from '../device-sync.js';
const monday='2026-12-07',date=monday;
const item={id:'weekly-'+monday+'-'+'a'.repeat(64),weekStart:monday,plan:{schemaVersion:1,weekStart:monday,days:range(monday,'week').map(date=>({date,meals:[{name:'Synthetic meal',time:'08:00',portion:'1 bowl',calories:400,protein:30,carbs:42,fat:12}]}))}};
test('automatic delivery fills only plans and carries a durable receipt to stop re-import',()=>{
 const state=emptyState(), result=prepareAutomaticPlan(state,item,date);
 assert.equal(result.status,'applied');assert.equal(Object.keys(result.next.plans).length,7);
 assert.equal(Object.keys(state.plans).length,0);assert.deepEqual(result.next.days,state.days);
 const restored=validateBackup(result.next);delete restored.plans[date];
 assert.equal(prepareAutomaticPlan(restored,item,date).next,undefined);
});
test('any existing plan or food log protects the entire week; late or wrong dates never import',()=>{
 const state=emptyState();state.plans['2026-12-12']={meals:[],notes:'Saved upcoming prep'};
 assert.deepEqual(prepareAutomaticPlan(state,item,date),{status:'protected'});
 delete state.plans['2026-12-12'];state.days[date]={...freshDay(date),meals:[item.plan.days[0].meals[0]]};
 assert.deepEqual(prepareAutomaticPlan(state,item,date),{status:'protected'});
 assert.deepEqual(prepareAutomaticPlan(emptyState(),item,'2026-12-08'),{status:'expired'});
 assert.throws(()=>prepareAutomaticPlan(emptyState(),{...item,plan:{...item.plan,weekStart:'2026-12-14'}},date),/week/);
});
test('independent plans for the same date do not concatenate during device sync',()=>{
 const base={plans:{}},a={plans:{[date]:{meals:[{id:'x',name:'Local'}]}}},b={plans:{[date]:{meals:[{id:'y',name:'Cloud'}]}}};
 const merged=mergeRecords(base,a,b);assert.equal(merged.conflicts.length,1);assert.equal(merged.merged.plans[date].meals.length,1);
});
