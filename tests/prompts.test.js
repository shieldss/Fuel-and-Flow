import test from 'node:test';import assert from 'node:assert/strict';
import {emptyState,freshDay,report,reviewPrompt,dailyFeedbackPrompt,planPrompt,nutritionTimeline} from '../core.js';
import {photoPrompt} from '../meal-tools.js';
const date='2026-10-13';
function fixture(){const s=emptyState();s.profile.hydrationGoal=96;s.profile.energyGoal=8;s.weeklyTraining=[{id:'w',day:2,title:'BJJ',type:'BJJ',time:'18:00',duration:90,intensity:'Hard'}];s.days[date]={...freshDay(date),water:16,energyBefore:6,energyAfter:7,sleep:6,sleepQuality:2,soreness:3,stress:4,weight:174,bjjMinutes:80,liftMinutes:40,notes:'Test notes',drinks:[{id:'drink',type:'Gatorade',time:'17:00',ounces:32,calories:140,protein:0,carbs:36,fat:0}],meals:[{id:'meal',name:'Rice',portion:'1 cup',time:'12:00',calories:200,protein:4,carbs:45,fat:0}],complete:true};s.plans[date]={meals:[{id:'p',name:'Rice',portion:'1 cup',time:'12:00',calories:200,protein:4,carbs:45,fat:0}],notes:'Prep rice'};s.pantry=['rice'];s.usualFoods=[s.days[date].meals[0]];return s;}
test('day/week/month reports expose complete hydration, recovery, timeline and planned context without mutation',()=>{const s=fixture(),before=structuredClone(s);for(const period of ['day','week','month']){const r=report(s,date,period),record=r.records.find(x=>x.date===date);assert.equal(record.hydration.totalFluidOz,48);assert.equal(record.hydration.remainingOz,48);assert.equal(record.hydration.goalPercentage,50);assert.equal(record.hydration.drinkNutrition.calories,140);const lastTimed=record.timeline.filter(x=>x.runningLoggedNutrition!==null).at(-1);assert.equal(lastTimed.runningLoggedNutrition.calories,340);assert.equal(lastTimed.runningTimedFluidOz,32);assert.equal(r.averages.sleepQuality,2);assert.equal(r.averages.stress,4);assert.equal(r.averages.fluidOzOnTrackedDays,48);assert.equal(r.plannedVersusLogged[0].meals[0].status,'Not logged');const prompt=reviewPrompt(s,date,period);for(const field of ['goalPercentage','runningLoggedNutrition','runningTimedFluidOz','sleepQuality','soreness','stress','bjjMinutes','liftMinutes','goalSnapshot','pantry']){if(field!=='goalSnapshot')assert.ok(prompt.includes(field),field);}assert.match(prompt,/scheduled workouts|Scheduled workouts/);assert.match(prompt,/partial logs are unknown/);}assert.deepEqual(s,before);});
test('plan and photo prompts describe current features while retaining supported import schemas',()=>{const s=fixture(),prompt=planPrompt(s,'2026-10-12');for(const text of ['existingPlan','groceryList','pantry','Hydration totals','drinks separately','whole-batch','hydration','BJJ','schemaVersion'])assert.ok(prompt.toLowerCase().includes(text.toLowerCase()),text);assert.match(prompt,/do not add a drinks array/);assert.match(prompt,/count it once/);const photo=photoPrompt({date,time:'17:00',context:'32 oz electrolyte drink'});assert.match(photo,/Water\/drink logging/);assert.match(photo,/does not populate Water/);assert.match(photo,/same drink in both tools/);assert.match(photo,/"schemaVersion":1,"meals"/);assert.match(photo,/do not substitute the current time/i);});
test('unknown hydration stays unknown and timelines use saved historical schedules',()=>{const s=fixture();s.days[date].water=null;s.days[date].drinks=[];s.days[date].trainingSnapshot=[{...s.weeklyTraining[0],time:'19:00'}];s.weeklyTraining=[];s.days[date].bjjMinutes=null;assert.equal(report(s,date,'day').records[0].hydration.totalFluidOz,null);const bjj=nutritionTimeline(s,date).find(x=>x.kind==='workout'&&x.workoutType==='BJJ');assert.equal(bjj.time,'19:00');assert.equal(bjj.scheduleBasis,'Saved schedule');});
test('all review periods and planning prompts explain each check-in scale and preserve ratings',()=>{const s=fixture(),before=structuredClone(s);s.days[date].soreness=2;before.days[date].soreness=2;for(const period of ['day','week','month']){const scales=report(s,date,period).ratingScales;assert.deepEqual(scales.soreness,{label:'Muscle soreness',min:1,max:5,minLabel:'none',maxLabel:'very sore',higherMeans:'more soreness'});assert.equal(scales.sleepQuality.maxLabel,'excellent');assert.equal(scales.stress.maxLabel,'very high');}for(const prompt of [...['day','week','month'].map(period=>reviewPrompt(s,date,period)),planPrompt(s,'2026-10-12')]){assert.match(prompt,/Sleep quality \(sleepQuality\): 1–5; 1 = poor, 5 = excellent/);assert.match(prompt,/Muscle soreness \(soreness\): 1–5; 1 = none, 5 = very sore/);assert.match(prompt,/Stress \(stress\): 1–5; 1 = low, 5 = very high/);assert.match(prompt,/soreness 2 is 2 out of 5/);assert.match(prompt,/Sleep duration is hours, not a rating/);assert.match(prompt,/Blank\/null ratings are unknown, never zero/);}assert.deepEqual(s,before);});

test('quick daily feedback copies current totals and remaining goals with ratings, notes and timing context',()=>{const s=fixture();s.days[date].steps=6543;s.days[date].meals[0].planMealId='p';s.plans[date].meals.push({...s.plans[date].meals[0],id:'evening',name:'Evening rice',time:'20:00'});const before=structuredClone(s),prompt=dailyFeedbackPrompt(s,date,new Date(2026,9,13,16,30)),snapshot=JSON.parse(prompt.split('Current daily snapshot:\n')[1].split('\nRating scales:')[0]);assert.equal(snapshot.selectedDate,date);assert.equal(snapshot.isToday,true);assert.deepEqual(snapshot.copiedAtDeviceLocal,{date,time:'16:30'});assert.equal(snapshot.overviewLoggedIntake.calories,340);assert.equal(snapshot.progressAgainstDailyGoals.calories.remaining,1860);assert.equal(snapshot.timedIntakeThroughCopyTime.calories,200);assert.equal(snapshot.futureTimedEntriesCount,1);assert.equal(snapshot.hydration.loggedOunces,48);assert.equal(snapshot.hydration.remainingOunces,48);assert.equal(snapshot.checkIn.steps,6543);assert.equal(snapshot.checkIn.bjjMinutes,80);assert.equal(snapshot.checkIn.liftMinutes,40);assert.equal(snapshot.checkIn.notes,'Test notes');assert.equal(snapshot.unloggedPlannedMeals.length,1);assert.equal(snapshot.unloggedPlannedMeals[0].name,'Evening rice');assert.equal(snapshot.fuelCheckpoints.points.length,6);assert.match(prompt,/1 = none, 5 = very sore/);assert.match(prompt,/rest of this day/);assert.deepEqual(s,before);});
test('quick feedback respects a selected historical date and missing metrics without manufacturing entries',()=>{const s=emptyState(),before=structuredClone(s),prompt=dailyFeedbackPrompt(s,date,new Date(2026,9,19,21,48)),snapshot=JSON.parse(prompt.split('Current daily snapshot:\n')[1].split('\nRating scales:')[0]);assert.equal(snapshot.isToday,false);assert.equal(snapshot.selectedDate,date);assert.equal(snapshot.checkIn.steps,null);assert.equal(snapshot.hydration.loggedOunces,null);assert.equal(snapshot.checkIn.energyBefore,null);assert.equal(snapshot.foodLogStatus,'No food or drinks logged');assert.equal(snapshot.timedIntakeThroughCopyTime,undefined);assert.deepEqual(s,before);});

test('generated prompts match current Overview weight, meal warning and exercise log without changing the import schema',()=>{
 const state=fixture(),next='2026-10-14',now=new Date(2026,9,13,16,15);
 const day=state.days[date];day.complete=false;day.exercises=[{id:'bike',type:'Other',title:'Bike ride',time:'14:00',duration:35}];day.notes='Snack trial (A): pre-class energy 5/10, last-round energy 8/10, stomach discomfort 0/3';
 state.days['2026-10-07']={...freshDay('2026-10-07'),weight:176};
 state.days['2026-10-06']={...freshDay('2026-10-06'),weight:200};
 state.days[next]={...freshDay(next),weight:150};
 const copy=day=>JSON.parse(dailyFeedbackPrompt(state,day,now).split('Current daily snapshot:\n')[1].split('\nRating scales:')[0]);
 const snapshot=copy(date);
 assert.deepEqual(snapshot.rollingWeight7Day,{averageLb:175,loggedDays:2});
 assert.deepEqual(snapshot.overviewMealGapWarning,{from:'12:00',to:'16:15',minutes:255});
 assert.equal(snapshot.actualTrainingSessions.find(x=>x.title==='Bike ride').durationMinutes,35);
 assert.match(snapshot.checkIn.notes,/Snack trial \(A\)/);
 assert.equal(copy(next).overviewMealGapWarning,null);
 day.complete=true;assert.equal(copy(date).overviewMealGapWarning,null);
 const record=report(state,date,'day').records[0];
 assert.deepEqual(record.rollingWeight7Day,{averageLb:175,loggedDays:2});
 for(const prompt of [reviewPrompt(state,date,'week'),planPrompt(state,'2026-10-19')]){
  assert.match(prompt,/Today → Exercise/);assert.match(prompt,/rolling 7-day average/);assert.match(prompt,/overview warning/i);
  assert.match(prompt,/adding food defaults to the meal plan/i);assert.doesNotMatch(prompt,/waist/i);
 }
 assert.match(planPrompt(state,'2026-10-19'),/"schemaVersion":1,"weekStart":"2026-10-19","days"/);
});

test('Today feedback gives plan totals independently of logged intake and remaining planned meals',()=>{
 const s=fixture(),planned=s.plans[date].meals[0];
 s.days[date].meals[0].planMealId=planned.id;
 s.plans[date].meals.push({...planned,id:'skipped',skipped:true});
 const copy=()=>JSON.parse(dailyFeedbackPrompt(s,date).split('Current daily snapshot:\n')[1].split('\nRating scales:')[0]);
 const snapshot=copy();
 assert.deepEqual(snapshot.overviewPlannedMealTotals,{calories:200,protein:4,carbs:45,fat:0});
 assert.equal(snapshot.overviewLoggedIntake.calories,340);
 assert.deepEqual(snapshot.unloggedPlannedMeals,[]);
 s.plans[date].meals[0].skipped=true;
 assert.equal(copy().overviewPlannedMealTotals,null);
});
