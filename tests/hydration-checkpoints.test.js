import test from 'node:test';
import assert from 'node:assert/strict';
import {hydrationGuide} from '../hydration-checkpoints.js';
import {emptyState,validateBackup} from '../core.js';

const date='2026-12-07', now=(h,m=0)=>new Date(2026,11,7,h,m);
const make=()=>{const s=emptyState();s.profile.hydrationGoal=96;return s;};
const drink=(time,ounces)=>({time,ounces});
const bjj=(s,time='18:00',duration=60)=>s.weeklyTraining.push({id:'bjj',title:'No-gi',day:1,type:'BJJ',time,duration});
const targets=g=>g.points.map(p=>[p.time,p.target]);
test('standard and BJJ hydration schedules scale to the saved goal',()=>{
 const s=make();
 assert.deepEqual(targets(hydrationGuide(s,date,now(12))),[['10:00',24],['12:00',40],['15:00',64],['18:00',80],['20:00',96]]);
 bjj(s);
 assert.deepEqual(targets(hydrationGuide(s,date,now(12))),[['10:00',24],['12:00',40],['15:00',56],['17:00',72],['19:00',88],['21:00',96]]);
 s.profile.hydrationGoal=72;
 assert.deepEqual(hydrationGuide(s,date,now(12)).points.map(p=>p.target),[18,30,42,54,66,72]);
});
test('date-only timing edits, exercise logs, durations, and late sessions resolve to chronological checkpoints',()=>{
 const s=make();bjj(s);
 s.days[date]={trainingTimingOverrides:[{id:'bjj',time:'17:30',duration:90}]};
 assert.deepEqual(hydrationGuide(s,date,now(12)).points.filter(x=>x.stage).map(x=>x.time),['16:30','19:00']);
 s.days[date].exercises=[{scheduleId:'bjj',type:'BJJ',time:'19:30',duration:90}];
 assert.deepEqual(hydrationGuide(s,date,now(12)).points.slice(-3).map(x=>x.time),['18:30','21:00','22:00']);
 s.days[date].exercises[0].time='23:30';
 assert.deepEqual(hydrationGuide(s,date,now(12)).points.slice(-2).map(x=>x.time),['22:30','23:59']);
 s.days[date].exercises[0].time='08:30';
 const morning=hydrationGuide(s,date,now(12)).points;
 assert.equal(morning[0].target,24);
 assert.ok(morning.every((p,i)=>!i||p.target>=morning[i-1].target));
});
test('late drinks clear the live warning but do not rewrite the checkpoint history or include future drinks',()=>{
 const s=make();bjj(s);s.days[date]={drinks:[drink('09:15',24),drink('11:00',16),drink('17:10',9),drink('19:00',32)]};
 const a=hydrationGuide(s,date,now(17,30));
 assert.equal(a.current.status,'behind');assert.equal(a.current.stage,'pre');assert.equal(a.current.actual,49);assert.equal(a.current.significant,true);
 s.days[date].drinks.push(drink('17:25',23));
 const b=hydrationGuide(s,date,now(17,30));
 assert.equal(b.current.status,'met');assert.equal(b.points.find(p=>p.stage==='pre').actual,40);
 assert.equal(b.points.find(p=>p.stage==='post').status,'upcoming');
});
test('missing times stay unknown, plans are not drinks, other dates do not show current warnings, and off persists',()=>{
 const s=make();s.days[date]={water:40};s.plans[date]={meals:[{name:'Water'}]};
 const a=hydrationGuide(s,date,now(12));
 assert.equal(a.current.status,'untimed');assert.equal(a.points[1].actual,0);
 assert.equal(hydrationGuide(s,date,now(9)).current,null);
 assert.equal(hydrationGuide(s,'2026-12-08',now(20)).current,null);
 assert.equal(hydrationGuide(s,'2026-12-06',now(20)).current,null);
 const off=make();off.showHydrationCheckpoints=false;assert.equal(hydrationGuide(validateBackup(off),date,now(12)),null);
 off.showHydrationCheckpoints=true;off.profile.hydrationGoal='';assert.equal(hydrationGuide(off,date,now(12)),null);
});
