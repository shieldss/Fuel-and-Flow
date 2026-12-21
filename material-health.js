// Dashboard preferences are part of the normal encrypted account diary, not a second sync channel.
export const DASHBOARD_CARDS=Object.freeze([
 ['next','Up next','calendar'],['nutrition','Daily nutrition','food'],['hydration','Hydration','drop'],
 ['checkin','Logged check-in','check'],['exercise','Exercise','dumbbell'],['meals','Planned meals','food'],
 ['timeline','Today’s timeline','calendar'],['totals','Daily totals & energy','bolt'],['recovery','Recovery & vitals','check']
]);
const cardIds=DASHBOARD_CARDS.map(([id])=>id);
export function dashboardPreferences(value){
 const known=items=>Array.isArray(items)?[...new Set(items.filter(x=>cardIds.includes(x)))]:[];
 const order=known(value?.order);
 return {order:[...order,...cardIds.filter(x=>!order.includes(x))],hidden:Array.isArray(value?.hidden)?known(value.hidden):['recovery'],density:value?.density==='compact'?'compact':'comfortable'};
}
export function moveDashboardCard(prefs,id,target){
 const p=dashboardPreferences(prefs),from=p.order.indexOf(id);
 if(from<0||!Number.isInteger(target)||target<0||target>=p.order.length)return p;
 p.order.splice(from,1);p.order.splice(target,0,id);return p;
}
export function upcomingEvents({meals=[],workouts=[],checkpoint=null,clock='00:00'}={}){
 const events=[...meals,...workouts,...(checkpoint?[checkpoint]:[])].filter(e=>/^([01]\d|2[0-3]):[0-5]\d$/.test(e?.time||'')&&e.time>=clock);
 return events.sort((a,b)=>a.time.localeCompare(b.time));
}
export function metricSeries(rows,key,filter='all'){
 return rows.map(row=>({date:row.date,value:(filter==='all'||row.type===filter)&&typeof row[key]==='number'&&Number.isFinite(row[key])?row[key]:null}));
}
export function seriesStats(series){
 const values=series.map(x=>x.value).filter(v=>v!==null);
 return {count:values.length,average:values.length?values.reduce((a,b)=>a+b,0)/values.length:null,latest:values.at(-1)??null,total:values.length?values.reduce((a,b)=>a+b,0):null};
}
