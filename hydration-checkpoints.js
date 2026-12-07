import {actualExercises,addDays,dateKey,workoutsForDate} from './core.js?v=2.24.31';
import {fluidTotal} from './hydration-tools.js?v=2.15.0';

const clock=/^([01]\d|2[0-3]):[0-5]\d$/;
const minute=t=>clock.test(t||'')?Number(t.slice(0,2))*60+Number(t.slice(3)):null;
const timeString=n=>[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':');
const round=x=>Math.round(x*10)/10;
const common=[[600,24,'Morning'],[720,40,'Midday']];
const regular=[...common,[900,64,'Afternoon'],[1080,80,'Early evening'],[1200,96,'Daily goal']];

function dailyGoal(state){
 const goal=Number(state.profile?.hydrationGoal);
 return Number.isFinite(goal)&&goal>0?goal:null;
}
function bjjForDate(state,date){
 const planned=workoutsForDate(state,date).filter(x=>x.type==='BJJ');
 const logged=actualExercises(state.days[date]).filter(x=>x.type==='BJJ');
 const candidates=[...planned.map(p=>{const tally=logged.find(x=>x.scheduleId===p.id);return {time:tally?.time||p.time,duration:tally?.duration??p.duration};}),...logged.filter(x=>!planned.some(p=>p.id===x.scheduleId))];
 return {bjj:planned.length>0||logged.length>0,session:candidates.filter(x=>minute(x.time)!==null).sort((a,b)=>minute(a.time)-minute(b.time))[0]};
}
function pacingRows(session){
 const start=session?minute(session.time):null;
 const pre=start===null?null:Math.max(0,start-60);
 const end=start!==null&&Number.isFinite(session.duration)&&session.duration>0?Math.round(start+session.duration):null;
 const finish=end===null?1260:Math.min(1439,Math.max(1260,end+60));
 const baseline=[...common,[900,56,'Afternoon']];
 const preOz=pre===null?0:pre<600?24:pre<720?40:pre<900?56:72;
 const postOz=end===null?0:end<720?40:end<900?56:end<1020?72:88;
 return pre===null?regular:[
  ...baseline.filter(([at])=>at<pre),
  [pre,preOz,'Before BJJ','pre'],
  ...(end!==null&&end<finish?[[end,Math.max(preOz,postOz),'End of BJJ','post']]:[]),
  ...regular.filter(([at,oz])=>end!==null&&end<1020&&at>end&&at<finish&&oz>Math.max(preOz,postOz)),
  [finish,96,'Daily goal']
 ].sort(([a],[b])=>a-b);
}
export function hydrationSchedules(state,date){
 const goal=dailyGoal(state);if(goal===null)return null;
 const current=bjjForDate(state,date);
 let reference=current.session,source='selected';
 if(!reference){
  for(let offset=1;offset<=7&&!reference;offset++){
   reference=bjjForDate(state,addDays(date,offset)).session;
   if(reference)source='upcoming';
  }
 }
 if(!reference){
  const configured=state.profile?.bjjTime,duration=Number(state.profile?.bjjMinutes);
  reference=minute(configured)!==null?{time:configured,duration:duration>0?duration:null}:{time:'18:00',duration:60};
  source=minute(configured)!==null?'profile':'example';
 }
 function intervals(rows){
  let from=Math.min(420,rows[0][0]),previous=0;
  return rows.map(([at,oz,label,stage],i)=>{
   const target=round(goal*oz/96),result={from:timeString(from),to:timeString(at),amount:round(target-previous),target,label,stage,
    drinks:i===0?'Water, coffee or electrolyte water':stage==='post'?'Water or electrolyte water':'Water'};
   from=at;previous=target;return result;
  });
 }
 return {goal,bjj:{rows:intervals(pacingRows(reference)),reference,source},nonBjj:{rows:intervals(pacingRows(null))},selected:current.bjj?'bjj':'nonBjj'};
}
export function hydrationGuide(state,date,now=new Date()){
 const goal=dailyGoal(state);
 if(state.showHydrationCheckpoints===false||goal===null)return null;
 const day=state.days[date],today=dateKey(now),phase=date===today?'today':date>today?'future':'past';
 const {bjj,session}=bjjForDate(state,date),rows=pacingRows(session);
 const untimed=Number(day?.water)||0;
 const drinks=(day?.drinks||[]).flatMap(x=>{const at=minute(x.time);return at===null?[]:[{at,oz:x.ounces}];});
 const sumUntil=m=>round(drinks.reduce((sum,x)=>x.at<=m?sum+x.oz:sum,0));
 const nowMinute=phase==='future'?-1:phase==='past'?1439:now.getHours()*60+now.getMinutes();
 const status=(actual,target)=>actual>=target?'met':actual+untimed>=target?'untimed':'behind';
 const points=rows.map(([at,oz,label,stage])=>{
  const target=round(goal*oz/96),actual=at<=nowMinute?sumUntil(at):null;
  return {kind:'hydration-checkpoint',time:timeString(at),at,target,actual,label,stage,status:actual===null?'upcoming':status(actual,target)};
 });
 const last=points.filter(p=>p.at<=nowMinute).at(-1),next=points.find(p=>p.at>nowMinute);
 const actual=nowMinute<0?0:sumUntil(nowMinute),loggedTotal=phase==='past'?(fluidTotal(day)??0):round(actual+untimed);
 const gap=last?Math.max(0,round(last.target-loggedTotal)):0;
 const current=phase==='today'&&last?{...last,actual:loggedTotal,gap,status:loggedTotal>=goal?'goal':status(actual,last.target),significant:gap>=goal/6}:null;
 return {goal,phase,points,current,next,loggedTotal,untimed,bjj,sessionTime:session?.time??null};
}
