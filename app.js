import {DASHBOARD_CARDS,dashboardPreferences,moveDashboardCard,upcomingEvents,metricSeries,seriesStats} from './material-health.js?v=2.24.49';
import {profileIdentity} from './account-profile.js?v=2.24.49';
import {bindHealthConnect,healthDay,effectiveCheckin,healthExercise,healthSourceIcon,healthUpdatedAt} from './health-view.js?v=2.24.74';
import {accountConfigured,readAccountBinding,readAccountSession,saveAccountSession,restoreAccountSession,renewAccountSession,ACCOUNT_SESSION_MARKER,bindAccount,forgetAccountSession,accountPair,recordForAccount,applyAccountSettings,getAccountCloud,putAccountCloud,exchangeGoogleToken,endAccountSession,renderGoogleButton} from './account-sync.js?v=2.24.49';
import {weeklyTaskFromHash,readWeeklyTaskLink,saveWeeklyTaskLink} from './weekly-task-link.js?v=2.24.35';
import {prepareAutomaticPlan} from './auto-plan.js?v=2.24.34';
import {SYNC_KEY,normalizePair,readPair,recordForSync,applyDeviceSettings,sameValue,mergeRecords,getCloud,putCloud,getSyncBase,setSyncBase,clearSyncBase} from './device-sync.js?v=2.24.34';
import {hydrationGuide,hydrationSchedules} from './hydration-checkpoints.js?v=2.24.33';
import {refreshLiquidGlass} from './liquid-glass-theme.js?v=2.24.29';
import {APP_VERSION,checkPublishedRelease} from './app-updates.js?v=2.24.74';
import {connectedReview,reviewPeriods,reviewWindow} from './coach-review.js?v=2.24.26';
import {readConnection,normalizeConnection,saveConnection,forgetConnection,coachRequest,coachReviewRequest,cancelCoachReview,clearCoachReview,coachWeeklyRequest} from './coach-connection.js?v=2.24.30';
import {weeklySnapshot,readWeeklyConsent,WEEKLY_KEY,WEEKLY_LEASE} from './coach-weekly.js?v=2.24.30';
import {pushSupported,readPushPreferences,pushError,onPushStatus,reconcilePush,enablePush,disablePush,testBrowserNotification,testPushDelivery,latestPushSync,describeReminderSync,describePushStatus,deviceTimeZone,scheduledPushTestStatus} from './push-reminders.js?v=2.24.15';
import {isAccentColor,accentPalette,basePalette,accentSuggestions,APP_FONTS,isAppFont} from './appearance-tools.js?v=2.22.0';
import {DRINK_TYPES,validateDrink,dayIntake,fluidTotal} from './hydration-tools.js?v=2.15.0';
import {USUAL_FOOD_CATEGORIES,usualFoodRows,PRIMARY_NAV,SECTIONS,resolveRoute,routeFromHash,pageOf,indexedFilter,groceryMatches} from './view-tools.js?v=2.24.49';
import {FOOD_NUTRIENTS,createFoodClient,convertFood,validBarcode,validateProxyUrl,foodSourceLabel} from './food-lookup.js?v=2.15.0';
import {FEATURE_VERSION,checkpointRanges,compareCheckpoint,scaleMeal,validateIngredients,validateRecipeIngredientNutrition,recipeIngredientTotals,scaleRecipeIngredientNutrition,recipeMeal,parseIngredients,validateRecipe,captureCompletedDays,snapshotDay,mealComparison,weightTrend,fuelEvents,mealFuelGaps,overviewMealGapWarning,fuelingCheckpoints,plannedFuelCheckpoints,trainingComparison,backupDue} from './upgrade-tools.js?v=2.22.0';
import {ENERGY_PERIODS,dailyEnergyAverage,validateSteps,CHECKIN_RATING_SCALES,emptyState,dateKey,dateObj,addDays,weekStart,nextWeek,range,dayType,freshDay,totals,plannedMealTotals,average,parsePlan,validateBackup,validateMeal,saveCatalogFood,catalogFoodKey,report,reviewPrompt,dailyFeedbackPrompt,planPrompt,validDate,sessionsFor,workoutsForDate,validateTraining,normalizeIntensity,EXERCISE_TYPES,actualExercises,exerciseAnalytics} from './core.js?v=2.24.49';
import {parseMeals,applyMeals,copyDates,foodPrompt,photoPrompt,captureTime} from './meal-tools.js?v=2.22.0';
import {groceryList,groceryText} from './grocery-tools.js?v=2.22.0';
import {NUTRIENTS,getNutritionGoalsForDate,nutritionProgress,nutritionGoalSummary,macroCalories,validateNutritionProfile,NUTRITION_SETTINGS_VERSION} from './nutrition-tools.js?v=2.22.0';
import {attachMealSwipes} from './swipe-tools.js?v=2.24.74';
import {addDateExercise,saveWorkout,saveDateWorkoutChange,removeDateWorkout,resetDateWorkoutTiming,saveExercise,removeExercise} from './workout-tools.js?v=2.24.74';
const KEY='fuel-and-flow-v1';let state=emptyState(),storageOK=true,lastDiaryRaw=null;
try{const saved=localStorage.getItem(KEY);lastDiaryRaw=saved??null;if(saved){const raw=JSON.parse(saved);state=validateBackup(raw);captureCompletedDays(state);if(raw.featureVersion!==FEATURE_VERSION||raw.nutritionSettingsVersion!==NUTRITION_SETTINGS_VERSION||!raw.nutritionGoals){lastDiaryRaw=JSON.stringify(state);localStorage.setItem(KEY,lastDiaryRaw);}}}catch(e){storageOK=false;}
let view='today',selected=dateKey(),period='week',planStart=weekStart(dateKey()),planDay=dateKey(),draft=null,coachPrompt='',coachMode='review',installEvent=null;
let panels={today:'overview',plan:'meals',foods:'usual',insights:'summary',settings:'home'},listQueries={foods:'',groceries:''},listPages={foods:0,groceries:0,history:0,hydration:0},groceryFilter='buy',usualView={category:'all',sort:'name',direction:'asc'},importText='',coachPrompts={},dirtyView=false,routeStarted=false,planFromToday=false,trainingDay=null,planFuelTime='17:00';
let prefilledWeeklyTask=weeklyTaskFromHash(globalThis.location?.hash);
const initialRoute=routeFromHash(String(globalThis.location?.hash||'').split('?')[0]);view=initialRoute.view;if(view==='coach')coachMode=initialRoute.panel;else if(panels[view]!==undefined)panels[view]=initialRoute.panel;
let reviewPoll=null,reviewFlight=false,reviewEpoch=0;
let updateStatus=`You are using v${APP_VERSION}. Check for updates when online.`,updateAvailable=false,updateChecking=false,swRegistration=null;
const $=s=>document.querySelector(s);const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={chevronRight:'<path d="m9 4 8 8-8 8"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',food:'<path d="M5 3v6a3 3 0 0 0 6 0V3M8 3v19M19 3v19m0-19c-4 3-4 9 0 10"/>',chart:'<path d="M4 3v17h17M8 15l4-6 4 3 5-7"/>',chat:'<path d="M21 11a9 9 0 0 1-9 9H5l-3 2 1-6a9 9 0 1 1 18-5Z"/><path d="M7 9h10M7 13h7"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="m10 2-1 3-3 1-3-1-2 4 2 2v3l-2 2 2 4 3-1 3 1 1 3h4l1-3 3-1 3 1 2-4-2-2v-3l2-2-2-4-3 1-3-1-1-3Z"/>',plus:'<path d="M12 5v14M5 12h14"/>',drop:'<path d="M12 2s-7 8-7 13a7 7 0 0 0 14 0c0-5-7-13-7-13Z"/>',bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-7Z"/>',copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',check:'<path d="m5 12 4 4L20 5"/>',trash:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',edit:'<path d="m4 16-1 5 5-1L21 7l-4-4Z M14 6l4 4"/>',weight:'<path d="M5 4h14l2 17H3Z"/><path d="M8 7a5 5 0 0 1 8 0m-4 1 2-2"/>',moon:'<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z"/>',arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>'};
Object.assign(icons,{barcode:'<path d="M4 5h3M4 5v3m16-3h-3m3 0v3M4 19h3m-3 0v-3m16 3h-3m3 0v-3M7 9v6m3-6v6m4-6v6m3-6v6"/>',book:'<path d="M4 3h13a3 3 0 0 1 3 3v15H7a3 3 0 0 1-3-3V3Zm0 14a3 3 0 0 1 3-3h13M8 6h8M8 9h5"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18M7 15h2m4 0h2"/>',menu:'<path d="M5 6h14M5 12h14M5 18h14"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>'});
Object.assign(icons,{home:'<path d="m3 10 9-7 9 7v10H5V10"/><path d="M9 20v-7h6v7"/>',chevronLeft:'<path d="m15 4-8 8 8 8"/>',chevronDown:'<path d="m5 9 7 7 7-7"/>',bowl:'<path d="M3 12h18c0 5-4 8-9 8s-9-3-9-8Zm3-4c2-3 3-3 5-1m3 1 5-5"/><path d="M8 21h8"/>',sandwich:'<path d="M3 11c0-5 4-7 9-7s9 2 9 7H3Zm0 4h18M4 18h16M6 11l4 4 4-4 4 4"/>',shake:'<path d="M6 5h12l-1 16H7L6 5Zm-1-2h14M10 9h4"/>',grain:'<path d="M12 22V3m0 9c-5 0-6-4-6-6 4 0 6 2 6 6Zm0 5c5 0 6-4 6-6-4 0-6 2-6 6Zm0 5c-5 0-6-4-6-6 4 0 6 2 6 6"/>',moon:'<path d="M20 15a9 9 0 1 1-11-11 9 9 0 0 0 11 11Z"/>',foot:'<path d="M7 4c4 0 4 4 3 7l-1 3-4-1-1-4c0-3 1-5 3-5Zm10 6c3 0 4 3 3 6l-2 4-4-1-1-4c0-3 1-5 4-5Z"/>'});
const icon=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n]||icons.sun}</svg>`;
const fmt=(v,unit='')=>v===null||v===undefined||v===''?'—':`${Number(v).toLocaleString(undefined,{maximumFractionDigits:1})}${unit}`;
const pretty=k=>dateObj(k).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
const currentMealTime=()=>{const now=new Date();return `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;};
const time=t=>{const [h,m]=t.split(':');return `${(+h%12)||12}:${m} ${+h>=12?'PM':'AM'}`;};
let quickUndo=null;const collapsedPlanDays=new Set();
function toast(s,undo=null){const el=$('#toast');quickUndo=undo;el.textContent=s;if(undo){const button=document.createElement('button');button.type='button';button.className='toast-undo';button.textContent='Undo';button.onclick=()=>undoQuick();el.append?.(button);}el.style.display='block';clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>{el.style.display='none';quickUndo=null;},undo?8500:3500);}
function commitQuick(next){const previous=state;state=next;if(!persist()){state=previous;return false;}return true;}
function undoQuick(){
 if(!quickUndo)return;
 const {date,collection,id,wasComplete,count,skipped,planId,planned,autoComplete,hadSnapshot}=quickUndo,day=planned?state.plans[date]:state.days[date];
 if(!day?.[collection]?.some(x=>x.id===id)){toast('This entry is no longer in your log.');return;}
 const next=structuredClone(state),changed=planned?next.plans[date]:next.days[date];
 changed[collection]=changed[collection].filter(x=>x.id!==id);
 if(skipped){
  const plan=next.plans[date]?.meals.find(x=>x.id===planId);
  if(plan&&!changed.meals.some(x=>x.planMealId===planId))plan.skipped=true;
 }
 if(!planned&&collection!=='exercises'&&changed.meals.length+(changed.drinks?.length||0)===count){
  if(autoComplete&&!wasComplete&&!allPlannedFoodLogged(next,date)){
   changed.complete=false;
   if(!hadSnapshot){delete changed.goalSnapshot;delete changed.trainingSnapshot;}
  }else if(wasComplete)changed.complete=true;
 }
 if(commitQuick(next)){render();toast('Entry undone.');}
}
function allPlannedFoodLogged(s,date){
 const meals=s.plans[date]?.meals||[], links=new Set((s.days[date]?.meals||[]).map(m=>m.planMealId));
 return meals.length>0&&meals.every(m=>m.id&&!m.skipped&&links.has(m.id));
}
function recordQuick(date,collection,entry,message,planId=null){
 const next=structuredClone(state),day=next.days[date]??=freshDay(date,next.weeklyTraining),id=crypto.randomUUID(),plan=planId?next.plans[date]?.meals.find(x=>x.id===planId):null;
 if(planId&&!plan)throw Error('The plan changed. Open the meal again.');
 const planWasComplete=plan&&allPlannedFoodLogged(next,date),skipped=!!plan?.skipped,wasComplete=day.complete,previousCount=day.meals.length+(day.drinks?.length||0),hadSnapshot=!!day.goalSnapshot;
 day[collection]??=[];day[collection].push({...entry,id});day[collection].sort((a,b)=>a.time.localeCompare(b.time));if(plan)plan.skipped=false;
 const autoComplete=!!(plan&&!planWasComplete&&date<=dateKey()&&allPlannedFoodLogged(next,date));
 const plainWater=collection==='drinks'&&entry.type==='Water'&&['calories','protein','carbs','fat'].every(k=>!entry[k]);
 day.complete=autoComplete||(wasComplete&&(plainWater||!!planWasComplete));
 if(autoComplete)snapshotDay(next,date);
 const undo={date,collection,id,wasComplete,count:previousCount,skipped,planId,autoComplete,hadSnapshot};
 if(!commitQuick(next))return false;if($('#modal').open)$('#modal').close();render();toast(message,undo);return true;
}
function addQuickFood(date,meal,destination){
 const time=destination==='actual'&&date===dateKey()?currentMealTime():meal.time,food=mealQuickValue(meal,time);
 if(destination==='actual')return recordQuick(date,'meals',food,'Logged as eaten: '+meal.name+'.');
 const next=structuredClone(state),id=crypto.randomUUID();applyMeals(next,[{...food,date,id}],'plan');if(!commitQuick(next))return false;
 if($('#modal').open)$('#modal').close();render();toast('Added to plan: '+meal.name+'.',{date,collection:'meals',id,planned:true});return true;
}
function saveReviewedLookup(food){
 const next=structuredClone(state);saveCatalogFood(next,{...food,time:food.time||currentMealTime()});if(!commitQuick(next))throw Error('Could not save this food on your device.');
}
function mealQuickValue(m,time,planId){const {id,skipped,originalPlan,planMealId,...meal}=validateMeal({...m,time});return {...meal,...(planId?{planMealId:planId}:{})};}
function quickPlan(date,id,quantity=1,allowDuplicate=false){
 const meal=state.plans[date]?.meals.find(x=>x.id===id);
 if(!meal)throw Error('This planned meal is no longer available.');
 if(!allowDuplicate&&state.days[date]?.meals.some(x=>x.planMealId===id))return false;
 const portion=quantity===1?meal:scaleMeal(meal,quantity*(meal.servings||1));
 return recordQuick(date,'meals',mealQuickValue(portion,date===dateKey()?currentMealTime():meal.time,id),'Logged '+meal.name+'.',id);
}
function portionSheet(date,meal,onSave,label='Log eaten'){
 openModal(`<h2>Change portion</h2><p><strong>${esc(meal.name)}</strong></p><p class="muted small">${esc(meal.portion)} · ${fmt(meal.calories)} kcal at the saved portion</p><form id="quick-portion-form"><label class="field">Portion multiplier<input name="multiplier" type="number" min="0.01" max="100" step="0.01" value="1" required></label><p class="small muted">0.5 = half the saved portion.</p><div class="modal-actions"><button class="btn secondary" type="button" data-close>Cancel</button><button class="btn">${esc(label)}</button></div></form>`);
 const form=$('#quick-portion-form');form.onsubmit=e=>{e.preventDefault();try{const qty=Number(new FormData(form).get('multiplier'));if(!Number.isFinite(qty)||qty<.01||qty>100)throw Error('Enter a portion between 0.01 and 100.');onSave(qty);}catch(err){toast(err.message);}};
}
function persist(){try{
 if((readSyncPair()?.active||readAccountBinding())&&(localStorage.getItem(KEY)??null)!==lastDiaryRaw){
  toast('Diary changed in another tab. Reopen the app before saving here.');return false;
 }
 captureCompletedDays(state);const saved=JSON.stringify(state);localStorage.setItem(KEY,saved);lastDiaryRaw=saved;storageOK=true;syncMealReminder();queueWeeklySync();queueDeviceSync();return true;}catch(e){storageOK=false;toast('Could not save on this device. Export a backup before closing.');return false;}}
function d(){return state.days[selected]||freshDay(selected,state.weeklyTraining);}
function ensure(){return state.days[selected]??=freshDay(selected,state.weeklyTraining);}
function target(date=selected){return getNutritionGoalsForDate(date,state);}
function stat(label,value,sub,i,color='',fraction=null){return `<div class="card stat"><div class="stat-top">${label}<span class="stat-icon ${color}">${icon(i)}</span></div><div class="stat-value">${value}</div><div class="small muted">${sub}</div>${fraction!==null?`<div class="track"><i style="width:${Math.min(100,Math.max(0,fraction*100))}%"></i></div>`:''}</div>`;}
function swipeSurface(body,actions,label,wrapperClass='',frontClass='meal'){const width=actions.length*72;return `<div class="swipe-meal${wrapperClass?' '+wrapperClass:''}" data-swipe-width="${width}" style="--swipe-width:${width}px"><div class="meal-swipe-actions" aria-hidden="true">${actions.map(a=>`<button type="button" class="swipe-action swipe-${a.kind}" tabindex="-1" ${a.attrs} aria-label="${a.label} ${esc(label)}">${icon(a.icon)}<span>${a.label}</span></button>`).join('')}</div><div class="${frontClass} meal-front" tabindex="0" role="group" aria-label="${esc(label)}. Swipe right or press Right Arrow for row actions." aria-expanded="false">${body}</div></div>`;}
function swipeRecord(body,actions,label){return swipeSurface(`<div class="meal-body">${body}</div>`,actions,label);}
function mealMacrosHTML(m){return `<div class="nutrition">${fmt(m.calories)} kcal · P ${fmt(m.protein)}g · C ${fmt(m.carbs)}g · F ${fmt(m.fat)}g</div>`;}
function mealsHTML(meals,planned=false,date=selected,interactive=true){return meals.length?meals.map((m,i)=>{const actionData=planned?`data-date="${date}" data-index="${i}"`:`data-id="${esc(m.id)}"`;const edit=planned?'edit-planned-meal':'edit-meal',remove=planned?'delete-planned-meal':'delete-meal',logged=planned&&!!m.id&&(state.days[date]?.meals||[]).some(entry=>entry.planMealId===m.id);const front=`<div class="meal${interactive?' meal-front':''}${planned&&interactive?' meal-time-swipe':''}" ${interactive?`tabindex="0" role="group" aria-label="${esc(m.name)}. Swipe right or press Right Arrow for Edit and Delete." aria-expanded="false"`:''}><div class="meal-time">${esc(time(m.time))}</div><div class="meal-body"><h3>${esc(m.name)}${m.skipped?' <span class="pill">Skipped</span>':''}</h3>${interactive?'':`<p>${esc(m.portion)}</p>`}${mealMacrosHTML(m)}${interactive?`<details class="meal-details"><summary>Portion & ingredients</summary><p>${esc(m.portion)}</p>${sourceInfoHTML(m)}</details>`:sourceInfoHTML(m)}</div>${planned&&interactive?`<div class="meal-buttons"><button class="btn ${logged?'meal-logged':'soft'}" data-action="eat-plan" data-date="${date}" data-index="${i}" ${logged?'title="Already logged. Select to log another serving."':''}>${icon('check')} ${logged?'Logged':'Log eaten'}</button></div>`:''}</div>`;return interactive?`<div class="swipe-meal" ${planned?'data-swipe-width="216" style="--swipe-width:216px"':''}><div class="meal-swipe-actions" aria-hidden="true">${planned?`<button class="swipe-action swipe-swap" tabindex="-1" data-action="swap-plan" ${actionData} aria-label="Swap ${esc(m.name)}">${icon('arrow')}<span>Swap</span></button>`:''}<button class="swipe-action swipe-edit" tabindex="-1" data-action="${edit}" ${actionData} aria-label="Edit ${esc(m.name)}">${icon('edit')}<span>Edit</span></button><button class="swipe-action swipe-delete" tabindex="-1" data-action="${remove}" ${actionData} aria-label="Delete ${esc(m.name)}">${icon('trash')}<span>Delete</span></button></div>${front}</div>`:front;}).join(''):`<div class="empty">${icon('food')}<p>${planned?'No plan for this day yet.':'Your food log starts here.'}</p><span class="small">${planned?'Import a week from ChatGPT or add your own meals.':'Add a meal, use a favorite, or log a planned meal as eaten.'}</span></div>`;}
function nutritionLabel(g){return `<span class="pill nutrition-profile ${g.type==='bjj'?'bjj-profile':''}">${icon(g.type==='bjj'?'bolt':'sun')} ${g.label}</span>`;}
function macroHTML(t,g,kind='Logged'){const progress=nutritionProgress(t,g);return `<div class="macro-row nutrition-row">${NUTRIENTS.map((k,i)=>{const p=progress[k],unit=k==='calories'?'kcal':'g';return `<div class="macro"><span class="small muted">${['Calories','Protein','Carbs','Fat'][i]} · ${kind}</span><strong>${fmt(t[k])}<span class="small muted"> / ${fmt(g[k])} ${unit}</span></strong><div class="track"><i style="width:${Math.min(100,p.percentage??0)}%"></i></div><div class="nutrition-remaining">${p.over>0?`${fmt(p.over)} ${unit} over`:`${fmt(p.remaining)} ${unit} left`} · ${p.percentage===null?'—':fmt(p.percentage)+'%'}</div></div>`;}).join('')}</div>`;}
function macroInfoHTML(goals){const calculated=macroCalories(goals),difference=Math.round((calculated-goals.calories)*100)/100;return `<span>Calories from macros: <strong>${fmt(calculated)} kcal</strong> (4 × protein + 4 × carbs + 9 × fat)</span>${difference!==0?`<span class="macro-warning">${difference>0?'+':''}${fmt(difference)} kcal vs your calorie target. Targets can be saved independently.</span>`:'<span>Matches your calorie target.</span>'}`;}
function readNutritionForm(form){const fields=Object.fromEntries(new FormData(form));return Object.fromEntries(['bjj','nonBjj'].map(type=>[type,validateNutritionProfile(Object.fromEntries(NUTRIENTS.map(key=>{const raw=fields[`goal-${type}-${key}`];return [key,raw===undefined||raw===''?NaN:Number(raw)];})),type==='bjj'?'BJJ Training Day Goals':'Non-BJJ Day Goals')]));}
function weeklyNutritionHTML(goals=state.nutritionGoals){const previewState={...state,nutritionGoals:goals,days:{}},summary=nutritionGoalSummary(range(dateKey(),'week'),previewState);return `<div class="table-scroll"><table class="nutrition-goal-table"><thead><tr><th>Day / date</th><th>Profile</th><th>kcal</th><th>Protein g</th><th>Carbs g</th><th>Fat g</th></tr></thead><tbody>${summary.daily.map(g=>`<tr><td>${dateObj(g.date).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}</td><td>${g.label}</td>${NUTRIENTS.map(k=>`<td>${fmt(g[k])}</td>`).join('')}</tr>`).join('')}<tr class="goal-total"><th>Weekly totals</th><td>${summary.bjjDays} BJJ days</td>${NUTRIENTS.map(k=>`<td>${fmt(summary.totals[k])}</td>`).join('')}</tr><tr><th>Daily averages</th><td>7 calendar days</td>${NUTRIENTS.map(k=>`<td>${fmt(summary.averages[k])}</td>`).join('')}</tr></tbody></table></div>`;}
function nutritionReportHTML(r){const s=r.nutritionSummary,matched=s.completeAttainment;return `<section class="card" style="margin:22px 0"><div class="card-head"><h2>Nutrition goals for this ${r.period}</h2><span class="pill">${s.calendarGoals.bjjDays} BJJ days</span></div><p class="small muted">Completed days retain saved goals; other dates reflect current profiles and recurring schedule. Confirmed progress uses only the ${s.completeDays} complete food logs, matched to their own dates.</p><div class="table-scroll"><table><thead><tr><th>Nutrient</th><th>All-date targets</th><th>Complete-day intake</th><th>Complete-day targets</th><th>Confirmed attainment</th></tr></thead><tbody>${NUTRIENTS.map(k=>`<tr><th>${k==='calories'?'Calories (kcal)':k+' (g)'}</th><td>${fmt(s.calendarGoals.totals[k])}</td><td>${s.completeDays?fmt(s.completeActual[k]):'—'}</td><td>${s.completeDays?fmt(s.completeTargets[k]):'—'}</td><td>${matched?.[k].percentage!=null?fmt(matched[k].percentage)+'%':'—'}</td></tr>`).join('')}</tbody></table></div><details style="margin-top:18px"><summary>Daily calorie and macro comparisons</summary><div class="table-scroll"><table><thead><tr><th>Date</th><th>Profile / log</th><th>kcal / goal / %</th><th>Protein / goal / %</th><th>Carbs / goal / %</th><th>Fat / goal / %</th></tr></thead><tbody>${r.nutritionByDate.map(day=>`<tr><td>${pretty(day.date)}</td><td>${day.goals.label} · ${day.foodLogStatus}${day.goals.historical?`<br><span class="small muted">${esc(day.goals.source)}</span>`:''}${day.attainment&&!day.confirmed?' (provisional)':''}</td>${NUTRIENTS.map(k=>`<td>${day.actual?fmt(day.actual[k]):'—'} / ${fmt(day.goals[k])} / ${day.attainment?.[k].percentage!=null?fmt(day.attainment[k].percentage)+'%':'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details></section>`;}
function legacyEnergyHTML(day,label='Previous workout energy'){return day?.energyBefore!=null||day?.energyAfter!=null?`<details class="legacy-energy"><summary>${esc(label)}</summary><p class="small muted">Before training: ${fmt(day.energyBefore)}/10 · After training: ${fmt(day.energyAfter)}/10. Preserved from the old check-in; time of day is unknown.</p></details>`:'';}
function energyHistoryText(day){if(dailyEnergyAverage(day)===null&&(day?.energyBefore!=null||day?.energyAfter!=null))return `Previous workout: ${fmt(day.energyBefore)} / ${fmt(day.energyAfter)}`;return `Energy M / A / E: ${fmt(day?.energyMorning)} / ${fmt(day?.energyAfternoon)} / ${fmt(day?.energyEvening)}`;}
function energyCard(day){return `<section class="card stat energy-card" aria-label="Morning, afternoon and evening energy levels"><div class="stat-top">Energy Levels<span class="stat-icon coral">${icon('bolt')}</span></div><div class="energy-metrics">${ENERGY_PERIODS.map(([key,label])=>[label,day[key]]).map(([label,value])=>`<div class="energy-metric"><span class="energy-caption">${label}</span><div class="energy-value">${fmt(value)} <span>/10</span></div><div class="track"><i style="width:${value==null?0:Math.min(100,Math.max(0,Number(value)*10))}%"></i></div></div>`).join('')}</div><div class="small muted">${state.profile.energyGoal!==''?`Target: ${esc(state.profile.energyGoal)}/10`:'Log energy during the day'}</div>${legacyEnergyHTML(day)}</section>`;}
const CHECKIN_RECOVERY_OPTIONS=['Poor','Okay','Good'];
const ratingOptions=({min,max})=>Array.from({length:max-min+1},(_,i)=>min+i);
const ratingHint=({min,max,minLabel,maxLabel})=>`${min} = ${minLabel} · ${max} = ${maxLabel}`;
function checkinOptionsHTML(options,value,placeholder='Not logged'){
 return `<option value="">${esc(placeholder)}</option>${options.map(x=>`<option value="${esc(x)}"${x===value?' selected':''}>${esc(x)}</option>`).join('')}`;
}
function recoveryFields(day){return Object.entries(CHECKIN_RATING_SCALES).map(([key,scale])=>`<label class="field">${esc(scale.label)}<select name="${key}">${checkinOptionsHTML(ratingOptions(scale),day[key])}</select><span class="small muted">${esc(ratingHint(scale))}</span></label>`).join('');}
function fuelMacroGoalsHTML(targets,actual=null){const labels={calories:'Calories',protein:'Protein',carbs:'Carbs',fat:'Fat'},ranges=checkpointRanges(targets),comparison=actual?compareCheckpoint(actual,targets):null,number=n=>Number(n).toLocaleString(undefined,{maximumFractionDigits:2});return `<div class="checkpoint-macros">${NUTRIENTS.map(k=>{const unit=k==='calories'?'kcal':'g',range=ranges[k],result=comparison?.[k];return `<div class="checkpoint-macro"><span class="small muted">${labels[k]}</span><strong>${actual?number(actual[k])+' / ':''}${number(targets[k])} <small>${unit}</small></strong><span class="checkpoint-range">${number(range.lower)}–${number(range.upper)} ${unit} (±10%)</span>${actual?`<div class="track"><i style="width:${range.upper>0?Math.min(100,actual[k]/range.upper*100):100}%"></i></div><span class="small checkpoint-result ${result.status}">${result.met?'✓ Within range':result.status==='below'?number(result.remaining)+' '+unit+' below range':number(result.over)+' '+unit+' above range'}</span>`:'<span class="small muted">Meeting range (±10%)</span>'}</div>`;}).join('')}</div>`;}
function timelineSwipeCard(body,label,action,attrs=''){
 return `<div class="swipe-meal timeline-swipe" data-swipe-width="72" style="--swipe-width:72px"><div class="meal-swipe-actions" aria-hidden="true"><button type="button" class="swipe-action swipe-edit" tabindex="-1" data-action="${action}" ${attrs} aria-label="Edit ${esc(label)}">${icon('edit')}<span>Edit</span></button></div><div class="fuel-event-card meal-front" tabindex="0" role="group" aria-label="${esc(label)}. Swipe right or press Right Arrow to edit." aria-expanded="false">${body}</div></div>`;
}
function fuelCheckpointHTML(point,progress){const upcoming=point.status==='upcoming',met=point.nutrients?NUTRIENTS.filter(k=>point.nutrients[k].met).length:0;return `<li class="fuel-event checkpoint ${point.bjj?'bjj-checkpoint':''}"><span class="event-symbol">${icon(point.bjj?'bolt':'check')}</span><div class="fuel-event-card"><span class="timeline-clock">${time(point.time)} <span class="timeline-kind">Nutrition checkpoint</span></span><h3>${esc(point.label)}</h3><p class="checkpoint-status ${point.status}">${upcoming?'Upcoming':met===4?'✓ All 4 within range':met+' of 4 within range'}</p>${fuelMacroGoalsHTML(point.targets,point.actual)}${point.bjj&&point.time==='21:00'?`<p class="small muted">Evening allocation since 5 PM: ${fmt(point.intervalTargets.calories)} kcal · ${fmt(point.intervalTargets.protein)}g protein · ${fmt(point.intervalTargets.carbs)}g carbs · ${fmt(point.intervalTargets.fat)}g fat. This is part of your daily total.</p>`:''}<p class="small muted">${upcoming?'Compared with intake logged by this time when it arrives.':progress.foodLogComplete?'Compared with your saved food and drink log.':'Based on logged intake; check for missing food or drinks.'}${point.time==='22:00'?' Final center targets match your '+(progress.historical?'saved historical':'More → Goals')+' daily profile.':''}</p></div></li>`;}
function fuelProgressHTML(progress){const current=progress.current,next=progress.points.find(p=>p.status==='upcoming'),preclass=progress.points.find(p=>p.time==='17:00');return `<div class="fuel-plan-summary"><div class="card-head"><h3>Daily fuel goals</h3><span class="pill">${esc(progress.profileLabel)}</span></div><p class="small muted">${fmt(progress.dailyCalorieGoal)} kcal daily goal from ${progress.historical?'this completed day’s saved profile':'More → Goals'}. Six cumulative calorie and macro checkpoints; 10 PM center targets match your daily settings. Within 10% below or above each calorie and macro target counts as meeting the goal. Meal plans do not set these goals.</p>${progress.profileType==='bjj'?`<details><summary>Before 6 PM BJJ · 5 PM targets</summary>${fuelMacroGoalsHTML(preclass.targets)}<p class="small muted">Build your fuel through the day, with a smaller carbohydrate-focused top-up near class. Evening goals reserve protein and carbohydrate for recovery.</p></details>`:''}${current?`<div class="fuel-status ${current.status}" role="status"><strong>${current.status==='met'?'✓ All current checkpoint goals within range':current.status==='above'?'Above current checkpoint ranges':current.status==='below'?'Below current checkpoint ranges':'Some current checkpoint goals outside range'}</strong><p class="small muted">By ${time(current.checkpointTime)}, compared with intake through ${time(current.time)}. ${current.status==='below'?'Check unlogged food and drinks before adjusting intake.':''}</p>${fuelMacroGoalsHTML(current.targets,current.actual)}</div>`:progress.phase==='today'?'<p class="small muted">Your first checkpoint is at 10 AM.</p>':''}${next?`<p class="small muted">Next: ${time(next.time)} · ${esc(next.label)} · ${fmt(next.targetCalories)} kcal cumulative.</p>`:''}<details><summary>How these goals work</summary><p class="small muted">BJJ timing assumes a 6 PM class. Carbohydrate is emphasized before class, protein is spread across the day, and evening intake supports recovery. Non-BJJ days use a steadier distribution. Exact percentages are this app’s suggested pacing, not a validated optimum or a guarantee of energy levels. A checkpoint is a cumulative guide, not an instruction to eat an extra meal at that time. The 10 PM goal is a finish marker; you can meet it earlier.</p><p class="small muted">Your calorie goal and macro grams are scaled independently, even when their calculated calories differ. The displayed meeting ranges are 90–110% of each center target, including both boundaries. Above range is shown separately from below range; it is not a prompt to eat more. Above a checkpoint does not mean above your daily goal. Completed days retain historical profiles. <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5596471/" target="_blank" rel="noopener noreferrer">Nutrient timing reference (ISSN)</a>.</p></details><p class="small muted">Meals and drinks count once. Future entries are excluded from current progress.${progress.untimedFoodCount?' Untimed entries cannot be matched to checkpoints.':''} Missing logs are unknown, not confirmed deficits.</p></div>`;}
function quickWaterButtons(){return state.quickPrefs.waterOz.map(oz=>`<button type="button" class="btn soft" data-action="quick-water" data-oz="${oz}">+${oz} oz${isMaterialHealth()?'':' water'}</button>`).join('');}
function hydrationOverviewHTML(guide){
 if(!guide||guide.phase!=='today')return '';
 const p=guide.current,next=guide.next,behind=p?.status==='behind',heading=behind?(p.stage==='pre'?'Behind your pre-BJJ hydration target':p.significant?'Well behind your hydration schedule':'Behind your hydration schedule'):p?.status==='goal'||(!p&&guide.loggedTotal>=guide.goal)?'Daily hydration goal reached':p?.status==='untimed'?'Some drinks have no time logged':p?'On track for hydration':'Hydration schedule';
 const body=behind?`${fmt(p.actual)} of ${fmt(p.target)} oz logged for your ${time(p.time)} checkpoint. Check for unlogged drinks; sip as comfortable.`:p?.status==='untimed'?'Your total may be on track, but some intake can’t be matched to this checkpoint.':'';
 return `<div class="hydration-pacing ${behind?'hydration-behind':''}"><strong>${isMaterialHealth()&&behind&&p.gap>0?esc(fmt(p.gap)+' oz behind pace'):heading}</strong>${body?`<p>${body}</p>`:''}${next&&guide.loggedTotal<guide.goal?`<p>Next: ${time(next.time)} · ${fmt(next.target)} oz total</p>`:''}</div>`;
}
function hydrationCheckpointHTML(point){
 const status={upcoming:'Upcoming',met:'✓ Met by this time',untimed:'Timing unknown',behind:'Below target at this time'}[point.status];
 return `<li class="fuel-event drink hydration-checkpoint" data-hydration-time="${point.time}"><span class="event-symbol">${icon('drop')}</span><div class="fuel-event-card"><span class="timeline-clock">${time(point.time)} <span class="timeline-kind">Hydration checkpoint</span></span><h3>${point.label}</h3><p class="small"><strong>${point.actual===null?'':fmt(point.actual)+' / '}${fmt(point.target)} oz</strong> · ${status}</p>${point.status==='untimed'?'<p class="small muted">Untimed fluids count in your daily total, but not here.</p>':''}</div></li>`;
}
function hydrationScheduleHTML(){
 const schedules=hydrationSchedules(state,selected);
 if(!schedules)return `<section class="card hydration-schedule" id="hydration-schedules" tabindex="-1"><h2>Hydration schedules</h2><p class="small muted">Set a daily hydration goal to see amounts for BJJ and non-BJJ days.</p><button type="button" class="btn secondary" data-action="nav" data-view="settings" data-panel="goals">Set hydration goal</button></section>`;
 const {goal,bjj,nonBjj,selected:active}=schedules;
 const reference={selected:'Selected day’s class',upcoming:'Next scheduled class',profile:'Saved BJJ time',example:'Example class'}[bjj.source];
 const format=t=>t==='12:00'?'Noon':time(t).replace(':00','');
 function panel(id,title,rows,subtitle){
  return `<section class="hydration-schedule-panel" aria-label="${title}"><div class="card-head"><h3>${title}</h3>${active===id?'<span class="pill">Selected day</span>':''}</div><p class="small muted">${subtitle}</p>
  <div class="hydration-schedule-key"><span>Time window</span><span>In window / by end</span></div><ol>${rows.map(row=>`<li><div><strong>${format(row.from)}${row.from===row.to?'':' – '+format(row.to)}</strong><small>${row.stage==='pre'?'Before class · ':row.stage==='post'?'Through class · ':''}${row.drinks}</small></div><div class="hydration-schedule-dose"><strong>${fmt(row.amount)} oz</strong><small>${fmt(row.target)} oz total</small></div></li>`).join('')}</ol></section>`;
 }
 return `<section class="card hydration-schedule" id="hydration-schedules" aria-labelledby="hydration-schedule-title" tabindex="-1"><div class="card-head"><h2 id="hydration-schedule-title">Hydration schedules</h2><span class="pill">${fmt(goal)} oz daily goal</span></div><p class="small muted">Use the first amount for each window and the running total to check your pace. This is a guide, not extra water to drink or log.</p><div class="hydration-schedule-grid">${panel('bjj','BJJ day',bjj.rows,reference+' · '+format(bjj.reference.time)+(bjj.reference.duration?' · '+fmt(bjj.reference.duration)+' min':''))}${panel('nonBjj','Non-BJJ day',nonBjj.rows,'Steady pace throughout the day')}</div></section>`;
}
function hydrationTimelineHTML(guide){
 if(!guide)return '';
 return `<div class="fuel-plan-summary hydration-plan"><div class="card-head"><h3>Hydration pacing</h3><span class="pill">${fmt(guide.loggedTotal)} / ${fmt(guide.goal)} oz logged</span></div><button type="button" class="text-button" data-action="hydration-schedule">View both hydration schedules</button><p class="small muted">Checkpoints show cumulative targets, not extra amounts to drink. ${guide.bjj&&!guide.sessionTime?'No BJJ start time saved, so standard timing is shown. ':''}Use them as a guide, not a reason to force fluids.</p>${guide.phase==='today'?`<div class="actions">${quickWaterButtons()}</div>`:''}</div>`;
}
function timelineHTML(date){const day=state.days[date],events=fuelEvents(state,date),gaps=mealFuelGaps(state,date),progress=fuelingCheckpoints(state,date),hydration=hydrationGuide(state,date),workouts=events.filter(x=>x.kind==='workout'&&x.time),minutes=t=>{const [h,m]=t.split(':').map(Number);return h*60+m;},duration=m=>`${Math.floor(m/60)}h${m%60?' '+m%60+'m':''}`,rows=[...events,...gaps,...progress.points,...(hydration?.points||[])].sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99')||((a.kind.endsWith('checkpoint')?2:a.kind==='gap'?0:1)-(b.kind.endsWith('checkpoint')?2:b.kind==='gap'?0:1)));return `<section class="card fuel-timeline" style="margin-top:22px"><div class="card-head"><h2>Training & fuel timeline</h2><span class="pill">${day?.trainingSnapshot?'Saved schedule':'Scheduled workouts'}</span></div><p class="small muted">Follow your logged meals and drinks through the day. Running nutrition includes intake logged at the workout time. Your daily nutrition profile sets checkpoint goals. Planned meals are excluded from logged intake. ${day?.complete?'Food log marked complete.':'Partial log · unlogged food is unknown.'}</p><div class="fuel-legend" aria-label="Timeline key"><span class="meal">${icon('food')} Meal</span><span class="drink">${icon('drop')} Drink</span><span class="workout">${icon('bolt')} Training</span><span class="gap">${icon('sun')} Fueling gap &gt; 4h</span><span class="checkpoint">${icon('check')} Nutrition goal</span></div><div class="fuel-check" role="group" aria-label="Self-rated morning, afternoon and evening energy"><h3>Energy levels</h3><dl class="fuel-energy-readings">${ENERGY_PERIODS.map(([key,label])=>[label,day?.[key]]).map(([label,value])=>`<div class="fuel-energy-reading"><dt>${label}</dt><dd>${value==null?'<span class="energy-unlogged">Not logged</span>':`${fmt(value)} <small>/ 10</small>`}</dd></div>`).join('')}</dl><p class="small muted">1 = very low energy · 10 = very high energy</p>${legacyEnergyHTML(day)}</div>${fuelProgressHTML(progress)}${hydrationTimelineHTML(hydration)}${gaps.length?`<p class="fuel-gap-summary">${gaps.length} fueling opportunit${gaps.length===1?'y':'ies'} · more than four hours between logged meals${gaps.some(x=>x.ongoing)?' or since your last meal':''}.</p>`:''}${rows.length?`<ol class="fuel-events">${rows.map(event=>{if(event.kind==='hydration-checkpoint')return hydrationCheckpointHTML(event);if(event.kind==='checkpoint')return fuelCheckpointHTML(event,progress);if(event.kind==='gap')return `<li class="fuel-event gap"><span class="event-symbol">${icon('sun')}</span>${timelineSwipeCard(`<span class="timeline-clock">${time(event.time)} <span class="timeline-kind">4-hour mark</span></span><h3>Fueling opportunity</h3><p class="fuel-gap-duration">${duration(event.minutes)} ${event.ongoing?'since your last logged meal':'between logged meals'}</p><p class="small muted">${time(event.from)} → ${event.ongoing?'Now ('+time(event.to)+')':time(event.to)}. ${day?.complete?'Consider a meal or snack during this window.':'Check for an unlogged meal, or consider a meal or snack.'}</p>${event.workoutsDuringGap?'<span class="gap-training-note">Training falls within this meal gap</span>':''}${event.drinkCalories?`<p class="small muted">${fmt(event.drinkCalories)} drink kcal logged in this interval. Drinks do not reset the meal-gap marker.</p>`:''}`,'fueling opportunity','edit-timeline-gap',`data-date="${date}" data-from="${event.from}" data-to="${event.to}"`)}</li>`;const nearest=event.kind==='meal'&&event.time&&workouts.length?workouts.reduce((best,w)=>Math.abs(minutes(w.time)-minutes(event.time))<Math.abs(minutes(best.time)-minutes(event.time))?w:best):null,delta=nearest?minutes(event.time)-minutes(nearest.time):null,inGap=event.time&&gaps.some(gap=>event.time>=gap.time&&event.time<gap.to),label=event.kind==='meal'?'Meal':event.kind==='drink'?'Drink':'Training';return `<li class="fuel-event ${event.kind}${inGap?' fuel-gap-active':''}"><span class="event-symbol">${icon(event.kind==='workout'?'bolt':event.kind==='drink'?'drop':'food')}</span>${timelineSwipeCard(`<span class="timeline-clock">${event.time?time(event.time):'Time unknown'} <span class="timeline-kind">${event.kind==='workout'?(event.workout.actual?'Logged training':'Scheduled'):label}</span></span><h3>${esc(event.name)}</h3><p class="small muted">${event.kind==='meal'?`${fmt(event.meal.calories)} kcal · P ${fmt(event.meal.protein)}g · C ${fmt(event.meal.carbs)}g · F ${fmt(event.meal.fat)}g${nearest?` · ${Math.abs(delta)} min ${delta<0?'before':delta>0?'after':'at'} ${esc(nearest.name)}`:''}`:event.kind==='drink'?`${fmt(event.drink.ounces)} oz · ${fmt(event.drink.calories)} kcal · P ${fmt(event.drink.protein||0)}g · C ${fmt(event.drink.carbs||0)}g · F ${fmt(event.drink.fat||0)}g`:`${esc(event.workout.type)} · ${event.workout.duration===null?'Duration not logged':fmt(event.workout.duration)+' min'+(event.workout.actual?' logged':'')}${event.workout.intensity?' · '+esc(event.workout.intensity):''}${!event.workout.actual&&day?.trainingTimingOverrides?.some(x=>x.id===event.workout.id)?' · Edited for this date':''}`}</p>${event.cumulative?`<div class="fuel-tally" aria-label="Running logged nutrition"><span class="fuel-tally-label">${event.kind==='meal'?'Logged through this meal':event.kind==='drink'?'Logged through this drink':'Logged by workout time'}</span><div><strong>${fmt(event.cumulative.calories)} <small>kcal</small></strong><span>Protein <b>${fmt(event.cumulative.protein)}g</b></span><span>Carbs <b>${fmt(event.cumulative.carbs)}g</b></span><span>Fat <b>${fmt(event.cumulative.fat)}g</b></span></div></div>`:'<p class="small muted">Time unknown · excluded from timed intake totals.</p>'}`,event.name,event.kind==='workout'?(event.workout.actual?'edit-exercise':'edit-timeline-workout'):event.kind==='drink'?'edit-drink':'edit-meal',`data-date="${date}" data-id="${esc((event.workout||event.drink||event.meal).id)}"`)}</li>`;}).join('')}</ol><p class="small muted">Amber markers flag your four-hour meal-spacing reminder, not a confirmed calorie deficit. Untimed meals cannot be included in gap timing.</p>`:'<div class="empty">Log a meal or drink, or add a scheduled workout to start your day’s path.</div>'}</section>`;}

function weightTrendHTML(date){const days=Array.from({length:14},(_,i)=>addDays(date,i-13)),points=days.map(k=>({...weightTrend(state,k),weight:state.days[k]?.weight})),values=points.flatMap(x=>[x.average,x.weight]).filter(x=>x!=null),min=values.length?Math.min(...values)-1:0,max=values.length?Math.max(...values)+1:1,y=n=>90-(n-min)/(max-min)*70,x=i=>20+i*20;const lines=points.map((p,i)=>i&&p.average!=null&&points[i-1].average!=null?`<line x1="${x(i-1)}" y1="${y(points[i-1].average)}" x2="${x(i)}" y2="${y(p.average)}" stroke="var(--green)" stroke-width="3"/>`:'').join('');return `<section class="card" style="margin-top:22px"><div class="card-head"><h2>Weight trend</h2><span class="pill">14 days</span></div><p class="small muted">Blue line: rolling seven-day average. Dots: individual weigh-ins. Missing entries are excluded; each average shows its sample count.</p>${values.length?`<svg class="weight-plot" viewBox="0 0 300 115" role="img" aria-label="Daily weight dots and rolling seven-day averages; exact values in table below"><line x1="15" y1="95" x2="290" y2="95" stroke="var(--line)"/>${lines}${points.map((p,i)=>p.weight==null?'':`<circle cx="${x(i)}" cy="${y(p.weight)}" r="3" fill="var(--violet)"><title>${pretty(p.date)}: ${p.weight} lb</title></circle>`).join('')}<text x="20" y="112" fill="var(--muted)" font-size="8">${esc(pretty(days[0]))}</text><text x="220" y="112" fill="var(--muted)" font-size="8">${esc(pretty(date))}</text></svg>`:'<div class="empty">Log morning weights to see your trend.</div>'}<details><summary>Daily weights and averages</summary><div class="table-scroll"><table><thead><tr><th>Date</th><th>Weight lb</th><th>7-day average lb</th><th>Samples / 7</th></tr></thead><tbody>${points.map(p=>`<tr><td>${pretty(p.date)}</td><td>${fmt(p.weight)}</td><td>${fmt(p.average)}</td><td>${p.count}</td></tr>`).join('')}</tbody></table></div></details></section>`;}
function weeklyReviewHTML(date){const dates=range(date,'week'),groups=trainingComparison(state,dates),complete=dates.filter(k=>state.days[k]?.complete).length;return `<section class="card"><div class="card-head"><div><h2>Weekly recovery & nutrition review</h2><span class="small muted">${pretty(dates[0])} – ${pretty(dates.at(-1))} · ${complete}/7 complete food logs</span></div><button class="btn soft" data-action="copy-week-review">${icon('copy')} Copy ChatGPT review</button></div><div class="review-grid">${groups.map(g=>`<article class="review-group"><h3>${g.label}</h3><p class="small muted">${g.dates.length} calendar days · ${g.completeDays} complete food logs</p><div class="review-metrics"><span>Energy · morning / afternoon / evening<strong>${fmt(g.energyMorning)} / ${fmt(g.energyAfternoon)} / ${fmt(g.energyEvening)}</strong></span><span>Sleep hours / quality<strong>${fmt(g.sleep)} / ${fmt(g.sleepQuality)}</strong></span><span>Soreness / stress<strong>${fmt(g.soreness)} / ${fmt(g.stress)}</strong></span><span>Calorie attainment<strong>${g.attainment?fmt(g.attainment.calories.percentage)+'%':'—'}</strong></span></div><div class="small muted">${NUTRIENTS.slice(1).map(k=>`${k}: ${g.attainment?fmt(g.attainment[k].percentage)+'%':'—'}`).join(' · ')}</div>${legacyEnergyHTML(g,'Historical workout averages')}</article>`).join('')}</div><p class="small muted">Nutrition percentages use complete logs only. Energy averages use recorded morning, afternoon and evening ratings only. Recovery averages use available entries. Quality, soreness and stress use a 1–5 scale; these comparisons show patterns, not causes.</p></section>`;}
function comparisonHTML(date){const rows=mealComparison(state,date),unlinked=(state.days[date]?.meals||[]).filter(m=>!m.planMealId);return `<details class="comparison-panel" style="margin-top:20px"><summary><strong>Planned versus eaten</strong> · ${rows.filter(x=>x.status==='Logged').length}/${rows.length} linked meals</summary><p class="small muted">Only meals logged through “Log eaten” are matched. “Not logged” does not mean skipped. Existing unlinked food entries remain unchanged.</p>${rows.length?`<div class="table-scroll"><table><thead><tr><th>Plan / status</th><th>Eaten</th><th>kcal change</th><th>P / C / F change (g)</th><th>Actions</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${esc(r.plan.name)}<br><span class="pill">${r.status}${r.changed?' · changed':''}</span>${r.plan.originalPlan?`<div class="small muted">Originally: ${esc(r.plan.originalPlan.name)} · ${fmt(r.plan.originalPlan.calories)} kcal</div>`:''}</td><td>${r.actual.length?r.actual.map(m=>`${esc(m.name)} · ${esc(m.portion)}`).join('<br>'):'—'}</td><td>${r.actual.length?fmt(r.difference.calories):'—'}</td><td>${r.actual.length?['protein','carbs','fat'].map(k=>fmt(r.difference[k])).join(' / '):'—'}</td><td><button class="btn secondary" data-action="toggle-skip-plan" data-date="${date}" data-index="${i}">${r.plan.skipped?'Undo skip':'Mark skipped'}</button></td></tr>`).join('')}</tbody></table></div>`:''}<p class="small muted">${unlinked.length} other logged meal${unlinked.length===1?'':'s'}${unlinked.length?': '+unlinked.map(x=>esc(x.name)).join(', '):''}.</p></details>`;}
function backupStatusHTML(){const b=state.backupSettings,due=backupDue(state);return `<div class="hint ${due?'backup-due':''}"><strong>${due?'Backup reminder':'Backup status'}</strong><p class="small">Last downloaded: ${b.lastExportAt?esc(new Date(b.lastExportAt).toLocaleString()):'No export recorded on this device'}. ${b.reminderDays?`Reminder after ${b.reminderDays} days.`:'Reminders off.'}</p></div><form id="backup-reminder" class="actions" style="margin:16px 0"><label class="field">Backup reminder<select name="reminderDays">${[[0,'Off'],[1,'Daily'],[7,'Weekly'],[30,'Monthly']].map(([n,label])=>`<option value="${n}" ${b.reminderDays===n?'selected':''}>${label}</option>`).join('')}${![0,1,7,30].includes(b.reminderDays)?`<option value="${b.reminderDays}" selected>Every ${b.reminderDays} days</option>`:''}</select></label><button class="btn secondary">Save reminder</button></form>`;}
function updateStatusHTML(){return `<section class="card"><div class="card-head"><h2>Application updates</h2><span class="pill">v${APP_VERSION}</span></div><p class="small muted" id="update-status" role="status">${esc(updateStatus)}</p><div class="actions"><button class="btn secondary" data-action="check-update" ${updateChecking?'disabled':''}>Check for updates</button><button class="btn" id="apply-update" data-action="apply-update" ${updateAvailable?'':'hidden'}>Update available · Reload</button></div><p class="small muted">Save open edits before reloading. Your data stays on this device.</p></section>`;}
function showUpdateStatus(){
 const status=$('#update-status');
 if(!status)return;
 status.textContent=updateStatus;
 const check=$('[data-action="check-update"]'),apply=$('#apply-update');
 if(check)check.disabled=updateChecking;
 if(apply)apply.hidden=!updateAvailable;
}
function pantryDialog(){openModal(`<h2>Your pantry</h2><p class="small muted">List foods you already have, one name per line. Use the same ingredient names as your plan. Pantry items remain visible in the app and are omitted from the copied shopping list.</p><form id="pantry-form"><label class="field">Ingredient names<textarea name="pantry" rows="8" maxlength="20000">${esc(state.pantry.join('\n'))}</textarea></label><div class="modal-actions"><button class="btn secondary" type="button" data-close>Cancel</button><button class="btn">Save pantry</button></div></form>`);$('#pantry-form').onsubmit=e=>{e.preventDefault();try{const items=String(new FormData(e.target).get?.('pantry')??Object.fromEntries(new FormData(e.target)).pantry).split('\n').map(x=>x.trim().toLowerCase()).filter(Boolean);if(items.length>1000||items.some(x=>x.length>250))throw Error('Use up to 1,000 ingredient names, at most 250 characters each.');state.pantry=[...new Set(items)];persist();$('#modal').close();render();toast('Pantry saved.');}catch(err){toast(err.message);}};}
function recipeDialog(){openModal(`<div class="card-head"><h2>Your recipes</h2><button class="btn" id="new-recipe">${icon('plus')} Add recipe</button></div><p class="small muted">Save whole-recipe nutrition and ingredient quantities. A serving is calculated from the recipe yield; logged meals keep their saved nutrition after recipe edits.</p>${state.recipes.length?state.recipes.map((r,i)=>swipeRecord(`<h3>${esc(r.name)}</h3><p class="small muted">${fmt(r.servings)} servings · ${fmt(r.calories/r.servings)} kcal per serving</p><div class="actions"><button class="btn soft" data-recipe-use="${i}">Add serving to plan</button><button class="btn secondary" data-recipe-plan="${i}">Add to plan</button></div>`,[{kind:'edit',label:'Edit',icon:'edit',attrs:`data-recipe-edit="${i}"`},{kind:'delete',label:'Delete',icon:'trash',attrs:`data-recipe-delete="${i}"`}],r.name)).join(''):'<div class="empty">Your recipe library starts here.</div>'}<div class="modal-actions"><button class="btn secondary" data-close>Close</button></div>`);$('#new-recipe').onclick=()=>{$('#modal').close();recipeEditor();};for(const [selector,fn] of [['data-recipe-use',i=>mealDialog(recipeMeal(state.recipes[i]))],['data-recipe-plan',i=>mealDialog(recipeMeal(state.recipes[i]),true)],['data-recipe-edit',i=>recipeEditor(state.recipes[i])],['data-recipe-delete',i=>{const r=state.recipes[i];confirmDialog('Delete recipe?',`${r.name}. Existing meals and plans will keep their saved ingredients and nutrition.`,()=>{state.recipes=state.recipes.filter(x=>x.id!==r.id);persist();recipeDialog();});}]])$('#modal').querySelectorAll(`[${selector}]`).forEach(b=>b.onclick=()=>{const i=Number(b.getAttribute(selector));$('#modal').close();fn(i);});}
function recipeEditor(recipe=null){
 const r=recipe||{name:'',time:'12:00',servings:4,ingredients:[],notes:'',calories:'',protein:'',carbs:'',fat:''};
 let rows=r.ingredients.map((item,i)=>({ingredient:structuredClone(item),nutrition:structuredClone(r.ingredientNutrition?.[i]??null)})),editing=null,
 mode=recipe?(r.nutritionMode||'manual'):'ingredients';
 openModal(`<h2>${recipe?'Edit':'Add'} recipe</h2><form id="recipe-form" novalidate><p class="small muted">Add foods for the whole batch. Ingredient macros are added together, then divided by your serving yield.</p><div class="fields"><label class="field wide">Recipe name<input name="name" required maxlength="150" value="${esc(r.name)}"></label><label class="field">Recipe yield (servings)<input name="servings" id="recipe-yield" type="number" min="0.01" max="1000" step="any" required value="${r.servings}"></label><label class="field">Usual meal time<input name="time" type="time" required value="${r.time}"></label></div><label class="field" style="margin-top:16px">Calculate nutrition<select id="recipe-mode"><option value="ingredients">Sum ingredient macros automatically</option><option value="manual">Use entered / saved batch totals</option></select></label><p id="recipe-mode-hint" class="small muted"></p><section class="recipe-ingredients"><h3>Ingredients in this batch</h3><div id="recipe-ingredient-list"></div></section><details class="form-group"><summary>Add from Usual foods</summary><label class="field">Saved food (one serving)<select id="recipe-usual"><option value="">Choose a saved food…</option>${state.usualFoods.map((f,i)=>`<option value="${i}">${esc(f.name)}</option>`).join('')}</select></label><button class="btn secondary" id="recipe-add-usual" type="button">Add saved food as ingredient</button></details>${inlineScanButton('recipe-scan-barcode')}${foodLookupHTML()}<details class="form-group" id="recipe-manual-ingredient"><summary id="recipe-ingredient-title">Enter an ingredient manually</summary><p class="small muted">Enter macros for the full amount below, not per 100 g. Changing an existing ingredient’s amount scales its macros.</p><div class="fields"><label class="field wide">Ingredient name<input id="recipe-item-name" maxlength="200"></label><label class="field">Amount<input id="recipe-item-amount" type="number" min="0.01" max="100000" step="any" value="1"></label><label class="field">Unit<input id="recipe-item-unit" maxlength="30" placeholder="g, cup, tbsp, serving"></label>${NUTRIENTS.map(k=>`<label class="field">${k==='calories'?'Calories (kcal)':k[0].toUpperCase()+k.slice(1)+' (g)'}<input id="recipe-item-${k}" type="number" min="0" max="10000" step="any"></label>`).join('')}</div><div class="actions" style="margin-top:14px"><button class="btn secondary" id="recipe-add-ingredient" type="button">Add ingredient</button><button class="text-button" id="recipe-cancel-ingredient" type="button">Clear / cancel</button></div><p id="recipe-ingredient-error" class="small" role="alert"></p></details><details class="form-group" id="recipe-batch-fields"><summary>Entered / saved whole-batch nutrition</summary><p class="small muted">Existing recipe totals are preserved. Ingredient changes do not change these totals in manual mode.</p><div class="fields">${NUTRIENTS.map(k=>`<label class="field">Whole recipe ${k} (${k==='calories'?'kcal':'g'})<input name="${k}" type="number" min="0" max="10000" step="any" value="${r[k]}"></label>`).join('')}</div></details><details class="form-group"><summary>Prep notes</summary><label class="field wide">Prep notes<textarea name="notes" maxlength="3000">${esc(r.notes)}</textarea></label></details><div id="recipe-source-info">${sourceInfoHTML(r)}</div><div class="hint" id="recipe-preview" role="status" aria-live="polite"></div><p id="recipe-error" class="recipe-error" role="alert"></p><div class="modal-actions"><button class="btn secondary" type="button" data-close>Cancel</button><button class="btn" type="submit">Save recipe</button></div></form>`);
 const form=$('#recipe-form'),number=(raw,label)=>{if(raw===''||raw==null||!Number.isFinite(Number(raw))||Number(raw)<0)throw Error('Enter valid '+label+'.');return Number(raw);},ingredients=()=>rows.map(x=>x.ingredient),nutrition=()=>rows.map(x=>x.nutrition),values=()=>Object.fromEntries(new FormData(form));
 const totalsNow=()=>{if(mode==='ingredients')return recipeIngredientTotals(ingredients(),nutrition());const f=values();return Object.fromEntries(NUTRIENTS.map(k=>[k,number(f[k],k+' for the whole batch')]));};
 const preview=()=>{try{const total=totalsNow(),yieldValue=number($('#recipe-yield').value,'serving yield');if(yieldValue<=0||yieldValue>1000)throw Error('Enter a serving yield greater than 0 and at most 1,000.');$('#recipe-preview').innerHTML=`<strong>Whole batch</strong><p>${NUTRIENTS.map(k=>`${k==='calories'?'Calories':k[0].toUpperCase()+k.slice(1)} ${fmt(total[k])}${k==='calories'?' kcal':'g'}`).join(' · ')}</p><strong>Per serving · ${fmt(yieldValue)} servings</strong><p>${NUTRIENTS.map(k=>`${k==='calories'?'Calories':k[0].toUpperCase()+k.slice(1)} ${fmt(total[k]/yieldValue)}${k==='calories'?' kcal':'g'}`).join(' · ')}</p>`;}catch(err){$('#recipe-preview').textContent=err.message;}};
 const clearDraft=()=>{editing=null;for(const k of ['name','unit',...NUTRIENTS])$('#recipe-item-'+k).value='';$('#recipe-item-amount').value='1';$('#recipe-add-ingredient').textContent='Add ingredient';$('#recipe-ingredient-title').textContent='Enter an ingredient manually';$('#recipe-ingredient-error').textContent='';};
 const draw=()=>{
  $('#recipe-ingredient-list').innerHTML=rows.length?rows.map((x,i)=>`<article class="recipe-ingredient-row"><div><strong>${esc(x.ingredient.name)}</strong><span class="small muted">${fmt(x.ingredient.amount)} ${esc(x.ingredient.unit)}</span><p class="small">${x.nutrition?`${fmt(x.nutrition.calories)} kcal · P ${fmt(x.nutrition.protein)}g · C ${fmt(x.nutrition.carbs)}g · F ${fmt(x.nutrition.fat)}g`:'Macros not supplied · saved batch totals retained'}</p></div><div class="actions"><button class="iconbtn" type="button" data-recipe-item-edit="${i}" aria-label="Edit ${esc(x.ingredient.name)}">${icon('edit')}</button><button class="iconbtn recipe-remove" type="button" data-recipe-item-remove="${i}" aria-label="Remove ${esc(x.ingredient.name)}">${icon('trash')}</button></div></article>`).join(''):'<p class="small muted">No ingredients yet. Search foods, choose a usual food, or enter one manually.</p>';
  $('#recipe-ingredient-list').querySelectorAll('[data-recipe-item-edit]').forEach(button=>button.onclick=()=>{editing=Number(button.dataset.recipeItemEdit);const item=rows[editing];for(const k of ['name','amount','unit'])$('#recipe-item-'+k).value=item.ingredient[k];for(const k of NUTRIENTS)$('#recipe-item-'+k).value=item.nutrition?.[k]??'';$('#recipe-manual-ingredient').open=true;$('#recipe-add-ingredient').textContent='Update ingredient';$('#recipe-ingredient-title').textContent='Edit ingredient';$('#recipe-item-name').focus();});
  $('#recipe-ingredient-list').querySelectorAll('[data-recipe-item-remove]').forEach(button=>button.onclick=()=>{const index=Number(button.dataset.recipeItemRemove);rows.splice(index,1);clearDraft();draw();});
  $('#recipe-source-info').innerHTML=sourceInfoHTML({foodSources:mode==='ingredients'?rows.flatMap(x=>x.nutrition?.foodSource?[x.nutrition.foodSource]:[]):r.foodSources||[]});preview();
 };
 const add=(ingredient,macros)=>{if(rows.length>=100)throw Error('Use up to 100 ingredients per recipe.');const candidate=[...rows,{ingredient,nutrition:macros}];if(mode==='ingredients'&&candidate.every(x=>x.nutrition!==null))recipeIngredientTotals(candidate.map(x=>x.ingredient),candidate.map(x=>x.nutrition));rows=candidate;draw();};
 clearDraft();$('#recipe-yield').value=r.servings;$('#recipe-mode').value=mode;
 const setMode=()=>{mode=$('#recipe-mode').value;$('#recipe-batch-fields').hidden=mode!=='manual';$('#recipe-mode-hint').textContent=mode==='ingredients'?'Batch and per-serving totals update when you add, edit or remove ingredients.':'Manual mode keeps your saved batch totals. Add per-ingredient macros before switching to automatic totals.';preview();};$('#recipe-mode').onchange=()=>{setMode();draw();};setMode();draw();
 $('#recipe-item-amount').onchange=()=>{if(editing===null||!rows[editing].nutrition)return;try{const item=rows[editing],scaled=scaleRecipeIngredientNutrition(item.nutrition,number($('#recipe-item-amount').value,'ingredient amount')/item.ingredient.amount);for(const k of NUTRIENTS)$('#recipe-item-'+k).value=scaled[k];}catch(err){$('#recipe-ingredient-error').textContent=err.message;}};
 $('#recipe-cancel-ingredient').onclick=clearDraft;
 $('#recipe-add-ingredient').onclick=()=>{try{const ingredient={name:$('#recipe-item-name').value.trim(),amount:number($('#recipe-item-amount').value,'ingredient amount'),unit:$('#recipe-item-unit').value.trim()},raw=NUTRIENTS.map(k=>$('#recipe-item-'+k).value),letMacros=mode==='manual'&&raw.every(x=>x==='')?null:validateRecipeIngredientNutrition(Object.fromEntries(NUTRIENTS.map(k=>[k,number($('#recipe-item-'+k).value,k+' for this ingredient')]))),macros=letMacros&&editing!==null&&rows[editing].nutrition?.foodSource?{...letMacros,foodSource:{...rows[editing].nutrition.foodSource,amount:rows[editing].nutrition.foodSource.amount*ingredient.amount/rows[editing].ingredient.amount,manualAdjusted:true}}:letMacros;validateIngredients([ingredient]);if(editing===null)add(ingredient,macros);else{const candidate=rows.map((x,i)=>i===editing?{ingredient,nutrition:macros}:x);if(mode==='ingredients'&&candidate.every(x=>x.nutrition!==null))recipeIngredientTotals(candidate.map(x=>x.ingredient),candidate.map(x=>x.nutrition));rows=candidate;draw();}clearDraft();}catch(err){$('#recipe-ingredient-error').textContent=err.message;}};
 $('#recipe-add-usual').onclick=()=>{try{const choice=$('#recipe-usual').value;if(choice===''||!state.usualFoods[Number(choice)])throw Error('Choose a saved food first.');const food=state.usualFoods[Number(choice)];add({name:food.name,amount:1,unit:'serving'},validateRecipeIngredientNutrition({...Object.fromEntries(NUTRIENTS.map(k=>[k,food[k]])),...(food.foodSource?{foodSource:food.foodSource}:{})}));$('#recipe-usual').value='';$('#recipe-error').textContent='';}catch(err){$('#recipe-error').textContent=err.message;}};
 const lookup=bindFoodLookup(food=>{if(editing!==null||$('#recipe-item-name').value.trim())throw Error('Add or clear the ingredient you are editing first.');const ingredient=food.ingredients[0];add(ingredient,validateRecipeIngredientNutrition({...Object.fromEntries(NUTRIENTS.map(k=>[k,food[k]])),foodSource:food.foodSource}));},{applyLabel:'Add ingredient to recipe',successText:'Ingredient added. Search or scan another food to keep building your recipe.'});
 $('#recipe-scan-barcode').onclick=lookup.startScan;
 form.addEventListener('input',preview);
 form.onsubmit=e=>{e.preventDefault();try{if(editing!==null||$('#recipe-item-name').value.trim())throw Error('Use Add / Update ingredient first, or clear the ingredient editor.');const f=values(),clean=validateRecipe({...f,id:recipe?.id||crypto.randomUUID(),servings:number(f.servings,'serving yield'),nutritionMode:mode,ingredients:ingredients(),ingredientNutrition:nutrition(),...totalsNow(),...(mode==='manual'&&r.foodSources?{foodSources:r.foodSources}:{})}),previous=state.recipes;state.recipes=recipe?state.recipes.map(x=>x.id===recipe.id?clean:x):[...state.recipes,clean];if(!persist()){state.recipes=previous;throw Error('Recipe was not saved. Device storage may be full or unavailable. Export a backup before closing.');}$('#modal').close();render();if(view!=='foods')recipeDialog();toast('Recipe saved.');}catch(err){$('#recipe-error').textContent=err.message;$('#recipe-error').scrollIntoView?.({block:'nearest'});}};
}
function swapDialog(date,index){const old=state.plans[date]?.meals[index];if(!old)return;const choices=[...state.usualFoods.map(m=>({...m,id:undefined})),...state.recipes.map(recipeMeal)];openModal(`<h2>Swap planned meal</h2><p class="small muted">Replace ${esc(old.name)} with a saved meal. Its original plan is retained for comparison; eaten food is unchanged.</p><form id="swap-form"><label class="field">Saved food or recipe<select name="choice" id="swap-choice" required><option value="">Choose a replacement…</option>${choices.map((m,i)=>`<option value="${i}">${esc(m.name)}</option>`).join('')}</select></label><label class="field">Servings<input type="number" name="servings" value="1" min="0.01" max="100" step="0.01" required></label><div id="swap-preview" class="meal-goal-preview"></div><div class="modal-actions"><button class="btn secondary" type="button" data-close>Cancel</button><button class="btn" ${!choices.length?'disabled':''}>Save swap</button></div></form>${choices.length?'':'<p>Add a usual food or recipe first.</p>'}`);const read=()=>{const f=Object.fromEntries(new FormData($('#swap-form')));if(f.choice===''||!choices[Number(f.choice)])throw Error('Choose a saved food or recipe.');return scaleMeal({...choices[Number(f.choice)],time:old.time},Number(f.servings));};$('#swap-form').addEventListener('input',()=>{try{const meal=read(),others=state.plans[date].meals.filter((m,i)=>i!==index&&!m.skipped);$('#swap-preview').innerHTML=`<h3>After swap · ${esc(meal.name)}</h3>${macroHTML(totals([...others,meal]),target(date),'Planned')}`;}catch(err){$('#swap-preview').textContent=err.message;}});$('#swap-form').onsubmit=e=>{e.preventDefault();try{const meal=read();if(state.plans[date]?.meals[index]!==old)throw Error('The plan changed. Reopen the meal before swapping.');state.plans[date].meals[index]={...meal,id:old.id,originalPlan:old.originalPlan||validateMeal(old),skipped:false};persist();$('#modal').close();render();toast('Planned meal swapped.');}catch(err){toast(err.message);}};}
function restorePreview(restored){const currentDays=Object.keys(state.days).length,dates=Object.keys(restored.days).sort(),meals=Object.values(restored.days).reduce((n,d)=>n+d.meals.length,0);openModal(`<h2>Review backup before restoring</h2><div class="hint">Restore replaces this device’s current data. It does not merge backups.</div><div class="table-scroll"><table><tbody>${[['Diary days',dates.length],['Logged meals',meals],['Planned days',Object.keys(restored.plans).length],['Usual foods',restored.usualFoods.length],['Recipes',restored.recipes.length],['Scheduled workouts',restored.weeklyTraining.length],['Pantry items',restored.pantry.length],['Diary date range',dates.length?`${dates[0]} – ${dates.at(-1)}`:'No diary entries'],['Current diary days to replace',currentDays]].map(([k,v])=>`<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div><details style="margin-top:15px"><summary>Nutrition profiles and saved history</summary>${['bjj','nonBjj'].map(k=>`<p class="small">${k==='bjj'?'BJJ':'Non-BJJ'}: ${NUTRIENTS.map(n=>`${n} ${fmt(restored.nutritionGoals[k][n])}`).join(' · ')}</p>`).join('')}<p class="small muted">${Object.values(restored.days).filter(d=>d.goalSnapshot).length} days with saved goals. Weight, hydration, energy, recovery and profile details are included.</p></details><div class="modal-actions"><button class="btn secondary" type="button" data-close>Cancel</button><button class="btn secondary" id="backup-before-restore">Download current backup</button><button class="btn" id="confirm-restore">Restore this backup</button></div>`);$('#backup-before-restore').onclick=exportBackup;$('#confirm-restore').onclick=()=>confirmDialog('Replace current data with this backup?',`${dates.length} diary days and ${Object.keys(restored.plans).length} planned days will be restored.`,()=>{captureCompletedDays(restored);if(!commitQuick(restored))return;render();toast('Backup restored.');});}

let foodClient=null,foodClientProxy='';
function lookupClient(){const proxy=state.lookupSettings.proxyUrl;if(!foodClient||foodClientProxy!==proxy){foodClient=createFoodClient({proxyUrl:proxy});foodClientProxy=proxy;}return foodClient;}
function scanBarcodeButton(destination='plan'){
 return `<button type="button" class="btn secondary barcode-shortcut" data-action="quick-barcode" data-destination="${destination}">${icon('barcode')} Scan barcode</button>`;
}
function inlineScanButton(id){
 return `<button type="button" class="btn secondary barcode-shortcut" id="${id}">${icon('barcode')} Scan barcode</button>`;
}
function foodLookupHTML(cameraFirst=false,open=cameraFirst){return `<details class="food-lookup" ${open?'open':''}><summary>${icon('food')} Search foods / scan barcode</summary><div class="food-text-search" ${cameraFirst?'hidden':''}><p class="small muted">Choose a food, confirm your portion, then review the macros before using them. Lookup sends your search or barcode, not your profile or diary.</p><div class="fields"><label class="field">Food database<select id="food-provider"><option value="off">Open Food Facts · packaged foods</option><option value="usda" ${state.lookupSettings.proxyUrl?'':'disabled'}>USDA · ${state.lookupSettings.proxyUrl?'foods & ingredients':'setup needed'}</option></select></label><label class="field">Food name<input id="food-query" maxlength="120" placeholder="e.g. Greek yogurt"></label></div><button class="btn secondary" id="search-food" type="button">Search foods</button></div><div id="scanner-panel" hidden><video id="barcode-video" autoplay muted playsinline></video><button class="btn secondary" id="stop-scan" type="button">Stop camera</button></div><details id="barcode-controls" class="barcode-controls" ${cameraFirst?'open':''}><summary>Scan or enter a barcode</summary><label class="field">Product barcode<input id="food-barcode" inputmode="numeric" maxlength="24" placeholder="Digits below the barcode"></label><div class="actions"><button class="btn secondary" id="lookup-barcode" type="button">Look up barcode</button><button class="btn soft" id="scan-barcode" type="button">Scan with camera</button><button class="btn secondary" id="barcode-photo-button" type="button">Read barcode photo</button><input id="barcode-photo" type="file" accept="image/*" hidden></div></details><p id="food-lookup-status" class="small muted" role="status" aria-live="polite"></p><div id="food-results"></div><div id="food-review"></div><p class="small muted food-attribution">Sources: <a href="https://world.openfoodfacts.org/" target="_blank" rel="noopener">Open Food Facts</a> (<a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL</a>) and <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener">USDA FoodData Central</a>. Check the product label and match cooked/raw foods and measured portions.</p>${state.lookupSettings.proxyUrl?'':'<p class="small muted">USDA requires a food proxy configured in Settings → Food search. Packaged-food lookup needs no key.</p>'}</details>`;}
function sourceInfoHTML(meal){const sources=meal.foodSource?[meal.foodSource]:meal.foodSources||[];return sources.length?`<div class="small muted food-source">${sources.map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(foodSourceLabel(s))}</a>`).join('<br>')}</div>`:'';}
function lookupSettingsHTML(){return `<section class="card"><h2>Food search</h2><p class="small muted">Open Food Facts search and barcode lookup work without an API key. USDA uses a protected backend; its key stays on the server.</p><form id="lookup-settings"><label class="field">USDA food proxy URL<input name="proxyUrl" type="url" value="${esc(state.lookupSettings.proxyUrl)}" placeholder="https://your-host/api/food"></label><button class="btn secondary" style="margin-top:14px">Save food search settings</button></form><p class="small muted">${state.lookupSettings.proxyUrl?'USDA proxy configured. Use food search in a meal or recipe editor.':'USDA setup pending: register a key and deploy the proxy first.'}</p><a href="https://fdc.nal.usda.gov/api-key-signup/" target="_blank" rel="noopener">USDA key registration ↗</a></section>`;}
function bindFoodLookup(onApply,{applyLabel='Use reviewed food',saveToCatalog=true,successText='Saved to Foods → Saved foods. Review the entry before adding it.'}={}){const modal=document.querySelector('#modal'),scope=modal.querySelector('.food-lookup'),$=selector=>scope.querySelector(selector);const live=()=>modal.open&&scope.isConnected;const status=text=>{const element=$('#food-lookup-status');if(element)element.textContent=text;};let chosen=null,converted=null,sequence=0,stream=null,scanTimer=null,scanRun=0;const stop=()=>{++scanRun;clearTimeout(scanTimer);stream?.getTracks().forEach(track=>track.stop());stream=null;$('#barcode-video').srcObject=null;const panel=$('#scanner-panel');if(panel)panel.hidden=true;};$('#stop-scan').onclick=()=>{stop();status('Camera stopped. Restart it or enter the barcode.');};const cleanup=()=>{if(live())return;++sequence;stop();modal.removeEventListener('close',cleanup);};modal.addEventListener('close',cleanup);scope.addEventListener('toggle',()=>{if(!scope.open)stop();});const summary=()=>{try{const amount=Number($('#food-amount').value),unit=$('#food-unit').value;converted=convertFood(chosen,amount,unit);$('#food-macros').innerHTML=FOOD_NUTRIENTS.map(k=>`<label class="field">${k==='calories'?'Calories (kcal)':k+' (g)'}<input id="lookup-${k}" type="number" min="0" max="10000" step="0.01" value="${converted[k]??''}" placeholder="${converted[k]===null?'Unknown — enter from label':''}"></label>`).join('');$('#food-source-note').textContent=`${chosen.provider==='off'?'Open Food Facts':'USDA FoodData Central'} · per ${chosen.basis.amount} ${chosen.basis.unit}. Retrieved ${new Date(chosen.fetchedAt).toLocaleDateString()}.${chosen.energyConverted?' Calories converted from kJ.':''} ${FOOD_NUTRIENTS.some(k=>converted[k]===null)?'Some macros are missing; enter them before using this food.':''}`;}catch(err){converted=null;status(err.message);}};const review=food=>{chosen=food;$('#food-results').hidden=true;$('#food-review').hidden=false;$('#food-review').innerHTML=`<section class="lookup-review"><button class="text-button" id="food-back-results" type="button">← Search results</button><h3>${esc(food.name)}</h3><p class="small muted">${esc(food.brand)}${food.servingLabel?' · Label serving: '+esc(food.servingLabel):''}</p><div class="fields"><label class="field">Portion amount<input id="food-amount" type="number" min="0.01" max="100000" step="0.01" value="${food.servingAmount?1:100}"></label><label class="field">Portion unit<select id="food-unit">${food.servingAmount?'<option value="serving">Label servings</option>':''}<option value="${food.basis.unit}">${food.basis.unit==='g'?'Grams':'Milliliters'}</option>${food.basis.unit==='g'?'<option value="oz">Ounces by weight</option>':''}</select></label>${food.portions?.length?`<label class="field wide">Measured USDA portions<select id="food-usda-portion"><option value="">Choose a measured portion…</option>${food.portions.map((p,i)=>`<option value="${i}">${esc(p.label)} · ${fmt(p.amount)} g</option>`).join('')}</select></label>`:''}</div><p id="food-source-note" class="small muted"></p><div class="fields" id="food-macros"></div><p class="small muted">Values remain editable. Missing values are unknown, including calories; no zero is assumed.</p><button id="use-food-result" class="btn" type="button">${esc(applyLabel)}</button></section>`;$('#food-amount').oninput=summary;$('#food-unit').onchange=summary;if(food.portions?.length)$('#food-usda-portion').onchange=e=>{if(e.target.value==='')return;$('#food-amount').value=food.portions[Number(e.target.value)].amount;$('#food-unit').value='g';summary();};summary();$('#food-back-results').onclick=()=>{$('#food-review').hidden=true;$('#food-results').hidden=false;converted=null;};$('#use-food-result').onclick=()=>{try{if(!converted)throw Error('Choose a valid portion first.');const entered=Object.fromEntries(FOOD_NUTRIENTS.map(k=>{const raw=$('#lookup-'+k).value,value=raw===''?NaN:Number(raw);if(!Number.isFinite(value)||value<0||value>10000)throw Error(`Enter valid ${k} from the label or another source.`);return [k,value];}));const meal={...converted,...entered};meal.foodSource.manualAdjusted=FOOD_NUTRIENTS.some(k=>entered[k]!==converted[k]);if(saveToCatalog)saveReviewedLookup(meal);onApply(meal);const reviewBox=$('#food-review');if(reviewBox)reviewBox.innerHTML='';status(successText);}catch(err){status(err.message);}};};const details=async(source,id,{barcode=false}={})=>{const token=++sequence;status('Loading food nutrition…');try{const response=await lookupClient().details(source,id);if(token!==sequence||!live())return;review(response.food);if(barcode)$('#food-review').scrollIntoView?.({block:'nearest'});status(response.stale?'Offline / cached food. Check its label before use.':response.cached?'Saved lookup loaded.':'Food loaded. Confirm your portion.');}catch(err){if(token===sequence)status(err.message);}};$('#food-query').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#search-food').click();}};$('#food-barcode').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#lookup-barcode').click();}};$('#search-food').onclick=async()=>{const token=++sequence,source=$('#food-provider').value,searchButton=$('#search-food');searchButton.disabled=true;status(source==='off'?'Searching Open Food Facts…':'Searching USDA…');$('#food-results').hidden=false;$('#food-review').hidden=false;$('#food-results').innerHTML='';$('#food-review').innerHTML='';try{const r=await lookupClient().search(source,$('#food-query').value);if(token!==sequence)return;status(`${r.foods.length} results.${r.stale?' Cached results; connect for updates.':''}`);const drawResults=(page=0)=>{const batch=pageOf(r.foods.map((food,index)=>({food,index})),page,6);$('#food-results').innerHTML=r.foods.length?batch.items.map(({food:f,index:i})=>`<button class="food-result" data-food-result="${i}" type="button"><strong>${esc(f.name)}</strong><span class="small muted">${esc(f.brand)} · ${fmt(f.nutrients.calories)} kcal per ${f.basis.amount} ${f.basis.unit}</span></button>`).join('')+(batch.pages>1?`<div class="pagination"><button id="food-results-prev" class="btn secondary" type="button" ${batch.page===0?'disabled':''}>← Previous</button><span class="small muted">${batch.from}–${batch.to} of ${batch.count}</span><button id="food-results-next" class="btn secondary" type="button" ${batch.page===batch.pages-1?'disabled':''}>Next →</button></div>`:''):'<p class="small muted">No results. Try another name, barcode, source, or enter macros manually.</p>';if(batch.pages>1){$('#food-results-prev').onclick=()=>drawResults(batch.page-1);$('#food-results-next').onclick=()=>drawResults(batch.page+1);}$('#food-results').querySelectorAll('[data-food-result]').forEach(b=>b.onclick=()=>{const food=r.foods[Number(b.dataset.foodResult)];return details(source,food.id);});};drawResults();}catch(err){if(token===sequence)status(err.message);}finally{searchButton.disabled=false;}};const lookupCode=()=>{try{const code=validBarcode($('#food-barcode').value);$('#food-provider').value='off';stop();return details('off',code,{barcode:true});}catch(err){status(err.message);}};$('#lookup-barcode').onclick=lookupCode;const detector=async()=>{if(!globalThis.BarcodeDetector)throw Error('Camera scanning is not supported here. Type the barcode instead.');const formats=(await BarcodeDetector.getSupportedFormats()).filter(x=>['ean_13','ean_8','upc_a','upc_e'].includes(x));if(!formats.length)throw Error('Product barcode scanning is unavailable. Type the barcode instead.');return new BarcodeDetector({formats});};const startScan=async()=>{stop();scope.open=true;$('#barcode-controls').open=true;const run=scanRun,active=()=>run===scanRun&&live();status('Opening camera…');$('#barcode-controls').scrollIntoView?.({block:'nearest'});try{const reader=await detector();if(!active())return;if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera unavailable. Type the barcode or choose a photo.');const acquired=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});if(!active()){acquired.getTracks().forEach(t=>t.stop());return;}stream=acquired;$('#scanner-panel').hidden=false;const video=$('#barcode-video');video.srcObject=stream;await video.play();if(!active())return;status('Point the camera at a product barcode.');$('#scanner-panel').scrollIntoView?.({block:'nearest'});const tick=async()=>{if(!active())return;try{const found=await reader.detect(video);if(!active())return;if(found.length){$('#food-barcode').value=validBarcode(found[0].rawValue);await lookupCode();return;}}catch{}if(active())scanTimer=setTimeout(tick,350);};void tick();}catch(err){if(!active())return;stop();status(err.name==='NotAllowedError'?'Camera permission was declined. Type the barcode instead.':err.message);}};$('#scan-barcode').onclick=startScan;$('#barcode-photo-button').onclick=()=>$('#barcode-photo').click();$('#barcode-photo').onchange=async e=>{try{const file=e.target.files?.[0];if(!file)return;if(file.size>15e6)throw Error('Choose a barcode photo under 15MB.');const reader=await detector(),bitmap=await createImageBitmap(file);let codes;try{codes=await reader.detect(bitmap);}finally{bitmap.close();}if(!live())return;if(!codes.length)throw Error('No product barcode found. Try a clearer photo or enter the digits.');$('#food-barcode').value=codes[0].rawValue;await lookupCode();}catch(err){status(err.message);}};return {startScan,stop};}

function sectionNav(group){if(isMaterialHealth()&&['today','plan'].includes(group))return materialSectionNav(group);const current=panels[group];return `<nav class="section-nav" aria-label="${({today:'Today',plan:'Plan',foods:'Foods',insights:'Trends',settings:'Settings'})[group]} sections">${SECTIONS[group].filter(x=>(group!=='settings'||x[0]!=='home')&&(group!=='today'||x[0]!=='log')).map(([id,label])=>`<button type="button" data-action="section" data-group="${group}" data-panel="${id}" class="${current===id?'active':''}" ${current===id?'aria-current="page"':''}>${label}</button>`).join('')}</nav>`;}
function routeButton(view,panel,label,i='arrow',extra=''){return `<button class="destination" data-action="nav" data-view="${view}" data-panel="${panel}"><span class="destination-icon">${icon(i)}</span><span><strong>${label}</strong>${extra?`<small>${extra}</small>`:''}</span>${icon('arrow')}</button>`;}
function pageControls(p,key){return p.pages>1?`<div class="pagination" aria-label="List pages"><button class="btn secondary" data-action="list-page" data-list="${key}" data-page="${p.page-1}" ${p.page===0?'disabled':''}>← Previous</button><span class="small muted">${p.from}–${p.to} of ${p.count} · ${p.page+1}/${p.pages}</span><button class="btn secondary" data-action="list-page" data-list="${key}" data-page="${p.page+1}" ${p.page===p.pages-1?'disabled':''}>Next →</button></div>`:'';}
function searchList(key,placeholder){return `<form id="${key}-filter" class="list-search"><label class="sr-only" for="${key}-query">${placeholder}</label><input id="${key}-query" name="query" type="search" value="${esc(listQueries[key])}" placeholder="${placeholder}" maxlength="150"><button class="btn secondary">Search</button>${listQueries[key]?`<button class="iconbtn" type="button" data-action="clear-filter" data-list="${key}" aria-label="Clear search">×</button>`:''}</form>`;}
function drinkFields(drink={type:'Water',ounces:8,time:currentMealTime(),calories:0,protein:0,carbs:0,fat:0},scope='entry'){return `<div class="fields"><label class="field">Drink type<input name="type" list="drink-types-${scope}" value="${esc(drink.type)}" maxlength="100" required><datalist id="drink-types-${scope}">${DRINK_TYPES.map(type=>`<option value="${esc(type)}"></option>`).join('')}</datalist></label><label class="field">Time consumed<input type="time" name="time" value="${esc(drink.time)}" required></label><label class="field">Amount (oz)<input type="number" name="ounces" min="0.01" max="500" step="0.01" value="${drink.ounces}" required></label><label class="field">Calories (kcal)<input type="number" name="calories" min="0" max="10000" step="0.1" value="${drink.calories}" required></label></div><div class="drink-quick" role="group" aria-label="Quick drink amounts">${[8,12,16,24,32].map(oz=>`<button class="btn soft" type="button" data-drink-oz="${oz}">${oz} oz</button>`).join('')}</div><details class="form-group"><summary>Optional drink macros</summary><div class="fields">${['protein','carbs','fat'].map(k=>`<label class="field">${k} (g)<input type="number" name="${k}" min="0" max="10000" step="0.1" value="${drink[k]||0}"></label>`).join('')}</div></details><p class="small muted">All drink types count toward fluid intake. Enter label calories; types do not assign nutrition automatically. Avoid logging the same drink again as a meal.</p>`;}
function hydrationHTML(){const day=d(),total=fluidTotal(day),goal=Number(state.profile.hydrationGoal)||0,drinks=[...(day.drinks||[])].sort((a,b)=>b.time.localeCompare(a.time)),page=pageOf(drinks,listPages.hydration);listPages.hydration=page.page;return `<section class="card focus-card"><div class="card-head"><div><h2>Water & drinks</h2><span class="small muted">${pretty(selected)} · ${fmt(total)}${goal?' / '+fmt(goal):''} oz</span></div><div class="actions"><button type="button" class="text-button" data-action="hydration-schedule">Hydration schedule</button><span class="pill">${fmt(totals(day.drinks).calories)} drink kcal</span></div></div><form id="drink-entry">${drinkFields()}<div class="save-bar"><span class="small muted" data-save-status>Select an amount, then save</span><button class="btn">${icon('plus')} Log drink</button></div></form></section>${hydrationScheduleHTML()}<section class="card" style="margin-top:18px"><div class="card-head"><div><h2>Consumption log</h2><span class="small muted">${drinks.length} servings</span></div><span class="pill">${fmt(total??0)} oz total</span></div>${page.items.length?page.items.map(drink=>swipeSurface(`<span class="small muted">${time(drink.time)}</span><div><strong>${esc(drink.type)}</strong><p class="small muted">${fmt(drink.ounces)} oz · ${fmt(drink.calories)} kcal</p></div>`,[{kind:'edit',icon:'edit',label:'Edit',attrs:`data-action="edit-drink" data-id="${esc(drink.id)}"`},{kind:'delete',icon:'trash',label:'Delete',attrs:`data-action="delete-drink" data-id="${esc(drink.id)}"`}],drink.type,'drink-swipe','drink-row')).join(''):'<p class="empty">No drinks logged yet.</p>'}${pageControls(page,'hydration')}<details class="form-group"><summary>Previously tracked amount · ${fmt(day.water??0)} oz</summary><p class="small muted">Your original daily total is preserved separately and added to new servings. It has no recorded consumption time. Adjust it if those ounces are also entered above.</p><form id="legacy-water"><label class="field">Previously tracked fluids (oz)<input name="water" type="number" min="0" max="10000" step="0.01" value="${day.water??''}"></label><button class="btn secondary" style="margin-top:12px">Save previous amount</button></form></details></section>`;}
function saveDrink(form,date,id=null){const raw=Object.fromEntries(new FormData(form)),drink=validateDrink({...raw,id:id||crypto.randomUUID(),...Object.fromEntries(['ounces','calories','protein','carbs','fat'].map(k=>[k,Number(raw[k]||0)]))}),next=structuredClone(state),day=next.days[date]??=freshDay(date,next.weeklyTraining);day.drinks??=[];if(id){const index=day.drinks.findIndex(x=>x.id===id);if(index<0)throw Error('This drink was removed in another tab.');day.drinks[index]=drink;}else{if(day.drinks.length>=1000)throw Error('This day already has 1,000 drinks.');day.drinks.push(drink);}day.complete=false;const previous=state;state=next;if(!persist()){state=previous;return false;}return true;}
function bindDrinkForm(form,date,id=null){form.querySelectorAll('[data-drink-oz]').forEach(button=>button.onclick=()=>{form.elements.namedItem('ounces').value=button.dataset.drinkOz;form.dispatchEvent(new Event('input',{bubbles:true}));});form.onsubmit=e=>{e.preventDefault();try{if(!saveDrink(form,date,id))return;if(id)$('#modal').close();render();toast(id?'Drink updated.':'Drink logged.');}catch(err){toast(err.message);}};}
function drinkDialog(drink){const date=selected;openModal(`<h2>Edit drink</h2><form id="edit-drink-form">${drinkFields(drink,'edit')}<div class="modal-actions"><button class="btn secondary" type="button" data-close>Cancel</button><button class="btn">Save drink</button></div></form>`);bindDrinkForm($('#edit-drink-form'),date,drink.id);}
function bindHydration(){if($('#drink-entry'))bindDrinkForm($('#drink-entry'),selected);if($('#legacy-water'))$('#legacy-water').onsubmit=e=>{e.preventDefault();try{const raw=Object.fromEntries(new FormData(e.target)).water,value=raw===''?null:Number(raw);if(value!==null&&(!Number.isFinite(value)||value<0||value>10000))throw Error('Enter a valid previous fluid amount.');ensure().water=value;if(!persist()){dirtyView=true;return;}render();toast('Previous fluid amount saved.');}catch(err){toast(err.message);}};}

function checkinHTML(){const day=d(),field=(key,label,min,max,step=1,placeholder='')=>`<label class="field">${label}<input name="${key}" type="number" min="${min}" max="${max}" step="${step}" value="${day[key]??''}" placeholder="${placeholder}"></label>`;return `<section class="card focus-card"><div class="card-head checkin-heading"><div><h2 class="checkin-title">${icon('bolt')}<span>Daily check-in</span></h2><span class="small muted">${pretty(selected)} · leave unknown values blank</span></div></div><form id="checkin"><div class="fields energy-checkin-fields">${ENERGY_PERIODS.map(([key,label])=>`<label class="field">${esc(label)} energy /10<select name="${key}">${checkinOptionsHTML(Array.from({length:10},(_,i)=>i+1),day[key])}</select></label>`).join('')}</div><p class="small muted">General energy throughout the day · 1 = very low · 10 = very high. Leave future or unknown ratings blank.</p>${legacyEnergyHTML(day)}<div class="fields">${field('steps','Steps count',0,1000000,1,'Leave blank if unknown')}</div><details class="form-group"><summary>Sleep & recovery</summary><div class="fields">${field('sleep','Sleep last night (hours)',0,24,.1)}${recoveryFields(day)}<label class="field">Recovery<select name="recovery">${checkinOptionsHTML(CHECKIN_RECOVERY_OPTIONS,day.recovery)}</select></label></div></details><details class="form-group"><summary>Weight</summary><div class="fields">${field('weight','Morning weight (lb)',1,1000,.1)}</div></details><div class="save-bar"><span class="small muted" data-save-status>Only entered values are tracked</span><button class="btn">${icon('check')} Save check-in</button></div></form></section>`;}
function plannedMealTotalsHTML(date){
 const plan=plannedMealTotals(state,date);
 return plan?planDailyTotalsHTML(plan,target(date)):'';
}
function overviewPlanIngredientsHTML(meal){
 const ingredients=meal.ingredients||[];
 return `<details class="quick-plan-ingredients"><summary>Portion &amp; ingredients</summary><p>${esc(meal.portion)}</p>${ingredients.length?`<ul>${ingredients.map(({amount,unit,name})=>`<li>${esc([amount,unit,name].filter(Boolean).join(' '))}</li>`).join('')}</ul>`:''}</details>`;
}
function foodCompletionHTML(date,id="complete"){
 return `<div class="completion-row"><label class="check"><input type="checkbox" id="${id}" data-food-completion${state.days[date]?.complete?' checked':''}> All food and drinks logged</label><span class="small muted">Partial logs aren’t confirmed deficits.</span></div>`;
}
function quickPlanRows(date){
 const meals=state.plans[date]?.meals||[],logged=new Set((state.days[date]?.meals||[]).map(x=>x.planMealId)),clock=date===dateKey()?currentMealTime():'00:00',pending=meals.filter(m=>!logged.has(m.id)&&!m.skipped),next=pending.find(m=>m.time>=clock)||pending.at(-1);
 const row=m=>{
  const attrs=`data-date="${date}" data-id="${esc(m.id)}"`,eaten=logged.has(m.id);
  const body=`<div class="quick-plan-row"><div class="quick-plan-text"><span class="quick-kicker">${m===next?'Next · ':''}${esc(time(m.time))}${m.skipped?' · Skipped':''}</span><strong>${esc(m.name)}</strong>${mealMacrosHTML(m)}</div><div class="quick-row-actions">${eaten?`<span class="pill meal-logged today-logged-badge">${icon('check')} Logged</span><button type="button" class="text-button" data-action="quick-extra" ${attrs}>Extra serving</button>`:`<button type="button" class="btn soft" data-action="quick-eat" ${attrs}>Log eaten</button><button type="button" class="text-button" data-action="quick-portion" ${attrs}>Change portion</button>`}</div></div>`;
  const actions=[['swap','arrow','Swap','swap-plan'],['edit','edit','Edit','edit-planned-meal'],['delete','trash','Delete','delete-planned-meal']].map(([kind,icon,label,action])=>({kind,icon,label,attrs:`data-action="${action}" ${attrs}`}));
  return swipeRecord(body+overviewPlanIngredientsHTML(m),actions,m.name);
 };
 const rest=meals.filter(m=>m!==next);
 return `<section class="card quick-plan"><div class="card-head"><h2 class="overview-section-title">${overviewTitle('food','Planned meals')}</h2><div class="quick-plan-actions" role="group" aria-label="Add planned food"><button type="button" class="btn quick-plan-add" data-action="quick-food-dialog" data-destination="plan">${icon('plus')} Add food</button>${scanBarcodeButton()}</div></div>${plannedMealTotalsHTML(date)}${next?row(next):''}${rest.length?`<details class="quick-more-meals" id="today-other-meals" ${collapsedPlanDays.has(date)?'':'open'}><summary>${next?'Other planned meals':'All planned meals'} · ${rest.length}</summary>${rest.map(row).join('')}</details>`:''}${!meals.length?'<p class="small muted">No meals planned for this date. You can still log food below.</p>':''}${foodCompletionHTML(date)}</section>`;
}
function quickWaterSettings(){
 const picks=[8,12,16,24,32],current=state.quickPrefs.waterOz;
 openModal(`<h2>Quick water sizes</h2><form id="quick-water-form"><div class="fields">${[0,1,2].map(i=>`<label class="field">Button ${i+1}<select name="size${i}">${i===2?'<option value="">Off</option>':''}${picks.map(oz=>`<option value="${oz}" ${oz===current[i]?'selected':''}>${oz} oz</option>`).join('')}</select></label>`).join('')}</div><div class="modal-actions"><button class="btn secondary" type="button" data-close>Cancel</button><button class="btn">Save sizes</button></div></form>`);
 const form=$('#quick-water-form');form.onsubmit=e=>{e.preventDefault();const f=new FormData(form),waterOz=[0,1,2].map(i=>f.get('size'+i)).filter(x=>x!==''&&x!=null).map(Number);if(waterOz.length<2||new Set(waterOz).size!==waterOz.length||waterOz.some(n=>!picks.includes(n))){toast('Choose two or three different sizes.');return;}const next=structuredClone(state);next.quickPrefs.waterOz=waterOz;if(commitQuick(next)){$('#modal').close();render();toast('Water sizes saved.');}};
}
function quickFoodDialog(date=selected,destination='plan'){
 const label=()=>destination==='actual'?'Log as eaten':'Add to plan',find=(key,kind)=>kind==='usual'?state.usualFoods.find(x=>x.id===key):Object.values(state.days).flatMap(x=>x.meals).find(x=>x.id===key);
 const foodRow=(m,kind)=>`<div class="quick-plan-row"><div class="quick-plan-text"><strong>${esc(m.name)}</strong><small>${esc(m.portion)} · ${fmt(m.calories)} kcal</small></div><div class="quick-row-actions"><button type="button" class="btn soft" data-quick-food="log" data-kind="${kind}" data-id="${esc(m.id)}" aria-label="${label()}: ${esc(m.name)}">${label()}</button><button type="button" class="text-button" data-quick-food="portion" data-kind="${kind}" data-id="${esc(m.id)}" aria-label="Change portion for ${esc(m.name)}">Change portion</button></div></div>`;
 const pinned=state.quickPrefs.pins.map(id=>find(id,'usual')).filter(Boolean),seen=new Set(pinned.map(m=>m.name.toLowerCase())),recent=[];
 for(const [,day] of Object.entries(state.days).sort(([a],[b])=>b.localeCompare(a))){for(const m of [...day.meals].reverse()){const key=m.name.toLowerCase();if(m.id&&!seen.has(key)){seen.add(key);recent.push(m);}if(recent.length===5)break;}if(recent.length===5)break;}
 const editable=state.usualFoods.filter(m=>!pinned.some(p=>p.id===m.id));
 openModal(`<h2>Add food</h2><p class="small muted">${esc(pretty(date))}</p><label class="field quick-destination">Add to<select id="quick-food-destination"><option value="plan" ${destination==='plan'?'selected':''}>Meal plan (not eaten)</option><option value="actual" ${destination==='actual'?'selected':''}>Food log (already eaten)</option></select></label><p class="small muted" id="quick-food-destination-note">${destination==='actual'?'Counts in your daily intake.':'Planned food does not count toward your logged intake.'}</p><div class="actions barcode-action-row"><button type="button" class="btn secondary barcode-shortcut" data-quick-entry="barcode">${icon('barcode')} Scan barcode</button></div><div class="quick-food-choices">${pinned.length?`<section><h3>Pinned foods</h3>${pinned.map(m=>foodRow(m,'usual')).join('')}</section>`:''}${recent.length?`<section><h3>Recent meals</h3>${recent.map(m=>foodRow(m,'recent')).join('')}</section>`:''}<details ${!pinned.length&&!recent.length?'open':''}><summary>Usual foods</summary>${editable.length?editable.slice(0,5).map(m=>foodRow(m,'usual')).join(''):'<p class="small muted">No additional foods saved.</p>'}</details></div><div class="quick-entry-options" aria-label="Other ways to add food"><button class="btn secondary" data-quick-entry="search">Search foods</button><button class="btn secondary" data-quick-entry="usual">All usual foods</button><button class="btn secondary" data-quick-entry="saved">Saved foods</button><button class="btn secondary" data-quick-entry="recipe">Recipes</button><button class="btn secondary" data-quick-entry="manual">Manual</button><button class="btn secondary" data-quick-entry="import">AI import</button><button class="btn secondary" data-quick-entry="pins">Manage pins</button></div><div class="modal-actions"><button class="btn secondary" data-close>Close</button></div>`);
 const modal=$('#modal'),dest=$('#quick-food-destination');
 dest.onchange=()=>{destination=dest.value;$('#quick-food-destination-note').textContent=destination==='actual'?'Counts in your daily intake.':'Planned food does not count toward your logged intake.';modal.querySelectorAll('[data-quick-food="log"]').forEach(b=>{b.textContent=label();b.setAttribute('aria-label',label()+': '+(find(b.dataset.id,b.dataset.kind)?.name||'food'));});};
 modal.querySelectorAll('[data-quick-food]').forEach(b=>b.onclick=()=>{const {id,kind,quickFood}=b.dataset,m=find(id,kind);if(!m){toast('This food is no longer available.');return;}const log=q=>{const food=q===1?m:scaleMeal(m,q*(m.servings||1));return addQuickFood(date,food,destination);};if(quickFood==='portion'){modal.close();portionSheet(date,m,log,label());}else{try{log(1);}catch(err){toast(err.message);}}});
 modal.querySelectorAll('[data-quick-entry]').forEach(b=>b.onclick=()=>{modal.close();const entry=b.dataset.quickEntry;if(entry==='import')importDialog(destination,date);else if(entry==='pins')quickPinsDialog(date,destination);else mealDialog(null,destination==='plan',null,false,entry,date);});
}
function quickPinsDialog(date=selected,destination='plan'){
 const ids=state.quickPrefs.pins;
 openModal(`<h2>Pin usual foods</h2><p class="small muted">Choose up to four to show first when you log food.</p><form id="quick-pin-form"><div class="quick-pin-list">${state.usualFoods.map(m=>`<label class="check"><input name="pin" type="checkbox" value="${esc(m.id)}" ${ids.includes(m.id)?'checked':''}> ${esc(m.name)}</label>`).join('')||'<p>No usual foods yet.</p>'}</div><div class="modal-actions"><button class="btn secondary" type="button" data-close>Cancel</button><button class="btn">Save pins</button></div></form>`);
 const form=$('#quick-pin-form');form.onsubmit=e=>{e.preventDefault();const pins=new FormData(form).getAll('pin');if(pins.length>4){toast('Choose no more than four foods.');return;}const next=structuredClone(state);next.quickPrefs.pins=pins.filter(id=>next.usualFoods.some(m=>m.id===id));if(commitQuick(next)){$('#modal').close();quickFoodDialog(date,destination);}};
}
function quickBjjDialog(){
 const date=selected,day=d(),hasBjj=actualExercises(day).some(x=>x.type==='BJJ');
 const trialLine=/^Snack trial \(([AB])\): pre-class energy (—|10|[1-9])\/10, last-round energy (—|10|[1-9])\/10, stomach discomfort (—|[0-3])\/3$/m,existing=(day.notes||'').match(trialLine),snack=[...(day.meals||[]),...(state.plans[date]?.meals||[]).filter(x=>!x.skipped)].map(m=>m.name.match(/^Pre-BJJ ([AB]):/i)?.[1]?.toUpperCase()).find(Boolean),trial=hasBjj?(existing?.[1]||snack||''):'';
 const notes=(hasBjj?(day.notes||'').replace(trialLine,''):day.notes||'').trim(),rating=(label,name,value,max,min=1)=>`<label class="field">${label}<input type="number" name="${name}" min="${min}" max="${max}" step="1" value="${value&&value!=='—'?value:''}"></label>`;
 openModal(`<h2>${hasBjj?'BJJ notes':'Training notes'}</h2><p class="small muted">${esc(pretty(date))}</p><form id="quick-bjj-form"><div class="fields"><label class="field wide">Training notes (optional)<textarea name="notes" rows="2" maxlength="3000">${esc(notes)}</textarea></label></div>${trial?`<details class="form-group" open><summary>Snack trial · ${esc(trial)} (optional)</summary><div class="fields">${rating('Pre-class energy /10','pre',existing?.[2],10)}${rating('Last-round energy /10','late',existing?.[3],10)}${rating('Stomach discomfort /3','comfort',existing?.[4],3,0)}</div><p class="small muted">0 = none · 3 = affected rolling.</p></details>`:''}<div class="modal-actions"><button class="btn secondary" type="button" data-close>Cancel</button><button class="btn">Save BJJ</button></div></form>`);
 const form=$('#quick-bjj-form');form.onsubmit=e=>{e.preventDefault();try{const f=Object.fromEntries(new FormData(form));const metrics=['pre','late','comfort'];for(const k of metrics){if(!f[k])continue;const n=Number(f[k]);if(!Number.isInteger(n)||n<(k==='comfort'?0:1)||n>(k==='comfort'?3:10))throw Error('Check the snack trial ratings.');}const scores=trial&&metrics.some(k=>f[k])?`Snack trial (${trial}): pre-class energy ${f.pre||'—'}/10, last-round energy ${f.late||'—'}/10, stomach discomfort ${f.comfort||'—'}/3`:'';const note=[f.notes?.trim(),scores].filter(Boolean).join('\n');if(note.length>3000)throw Error('Shorten the notes to 3,000 characters including the snack trial.');const next=structuredClone(state),updated=next.days[date]??=freshDay(date,next.weeklyTraining);updated.notes=note;if(commitQuick(next)){$('#modal').close();render();toast('Training notes saved.');}}catch(err){toast(err.message);}};
}
const overviewCheckinFields=[
 ...ENERGY_PERIODS.map(([key,period])=>({key,label:period+' energy',options:Array.from({length:10},(_,i)=>i+1),unit:'/10',hint:'1 = very low · 10 = very high'})),
 {key:'steps',label:'Steps',min:0,max:1000000},
 {key:'sleep',label:'Sleep',min:0,max:24,step:.1,unit:' h'},
 ...Object.entries(CHECKIN_RATING_SCALES).map(([key,scale])=>({key,label:scale.label,unit:'/'+scale.max,options:ratingOptions(scale),hint:ratingHint(scale)})),
 {key:'recovery',label:'Recovery',options:CHECKIN_RECOVERY_OPTIONS},
 {key:'weight',label:'Weight',min:1,max:1000,step:.1,unit:' lb'}
];
const legacyOverviewCheckinFields=[['energyBefore','Before training'],['energyAfter','After training']].map(([key,label])=>({key,label,options:Array.from(new Set([...Array.from({length:10},(_,i)=>i+1),...(typeof d()[key]==='number'?[d()[key]]:[])])).sort((a,b)=>a-b),unit:'/10'}));
const hasCheckinValue=value=>value!==null&&value!==undefined&&value!=='';
const checkinValue=(day,key,date=selected)=>effectiveCheckin(day,healthDay(date),key);
const checkinTileFilled=(field,day)=>hasCheckinValue(checkinValue(day,field.key).value);
function checkinWeightAverage(){
 const entries=Array.from({length:7},(_,i)=>{const date=addDays(selected,i-6);return checkinValue(state.days[date],'weight',date);}).filter(x=>typeof x.value==='number');
 const average=entries.length?entries.reduce((sum,x)=>sum+x.value,0)/entries.length:null;
 const imported=entries.some(x=>x.source==='health');
 return `<div class="checkin-weight-average"><span>7-day average</span><strong>${average===null?'—':fmt(average)}${average===null?'':'<span> lb</span>'}</strong>${imported?healthSourceIcon():''}</div>`;
}
function checkinTile(field,day){
 const {key,label,unit}=field,{value,source}=checkinValue(day,key),filled=hasCheckinValue(value);
 const labelHTML=`<dt>${isMaterialHealth()?icon(key==='sleep'?'moon':key==='steps'?'foot':key==='weight'?'weight':'check'):''}${esc(label)}${source==='health'?healthSourceIcon():''}</dt>`;
 const display=typeof value==='number'?fmt(value):value;
 const content=filled?`<button type="button" class="checkin-inline-trigger checkin-value-trigger" data-action="edit-overview-checkin" data-key="${key}" aria-label="Edit ${esc(label)}: ${esc(display)}${esc(unit||'')}"><strong>${esc(display)}${unit?`<span>${esc(unit)}</span>`:''}</strong></button>`:
  `<button type="button" class="checkin-inline-trigger checkin-add-trigger" data-action="edit-overview-checkin" data-key="${key}" aria-label="Enter ${esc(label)}">${icon('plus')}</button>`;
 if(key==='weight'&&!isMaterialHealth())return `${labelHTML}<dd class="checkin-weight-split"><div class="checkin-weight-day"><span>Day’s weight</span>${content}</div>${checkinWeightAverage()}</dd>`;
 return `${labelHTML}<dd>${content}</dd>`;
}
function checkinHighlights(day){
 const fields=[...overviewCheckinFields];
 if(!ENERGY_PERIODS.some(([key])=>hasCheckinValue(day[key])))fields.push(...legacyOverviewCheckinFields.filter(({key})=>hasCheckinValue(day[key])));
 if(isMaterialHealth()){
 const primary=['sleep','steps','weight'].map(k=>fields.find(x=>x.key===k));
 const tile=field=>`<div class="checkin-highlight${checkinTileFilled(field,day)?'':' checkin-unlogged'}" data-checkin-stat="${field.key}" tabindex="-1">${checkinTile(field,day)}</div>`;
 return `<section class="card today-checkin-highlights mh-checkin"><div class="card-head"><h2 class="overview-section-title">${overviewTitle('check','Logged check-in')}</h2></div><dl class="mh-checkin-primary">${primary.map(tile).join('')}</dl><details id="mh-checkin-more" ${mhCheckinExpanded?'open':''}><summary>More check-in values</summary><div class="mh-average" id="mh-checkin-average">${checkinWeightAverage()}</div><dl class="checkin-highlight-grid">${fields.filter(f=>!primary.includes(f)).map(tile).join('')}</dl></details></section>`;
 }
 return `<section class="card today-checkin-highlights" aria-labelledby="today-checkin-heading"><div class="card-head"><h2 class="overview-section-title" id="today-checkin-heading">${overviewTitle('check','Logged check-in')}</h2></div><p class="small muted checkin-inline-hint">Tap any tile to add or edit a value.</p><dl class="checkin-highlight-grid">${fields.map(field=>`<div class="checkin-highlight${checkinTileFilled(field,day)?'':' checkin-unlogged'}${field.key==='weight'?' checkin-weight-tile':''}" data-checkin-stat="${field.key}" tabindex="-1">${checkinTile(field,day)}</div>`).join('')}</dl></section>`;
}
let overviewCheckinEdit=null;
function openOverviewCheckin(key){
 const day=d(),field=overviewCheckinFields.find(x=>x.key===key)||legacyOverviewCheckinFields.find(x=>x.key===key&&hasCheckinValue(day[key]));
 if(!field)return;
 if(overviewCheckinEdit){$('#overview-checkin-value')?.focus();return;}
 const tile=$(`[data-checkin-stat="${key}"]`);if(!tile)return;
 const {label,min,max,step:defaultStep=1,options:defaultOptions,hint}=field,date=selected,resolved=checkinValue(day,key),value=resolved.value??'';
 const storedIncrements=defaultStep===.1&&typeof value==='number'?(value-min)/defaultStep:0;
 const step=defaultStep==='any'||defaultStep===.1&&Math.abs(storedIncrements-Math.round(storedIncrements))>1e-8?'any':defaultStep;
 const options=key==='recovery'&&value&&!defaultOptions.includes(value)?[...defaultOptions,value]:defaultOptions;
 overviewCheckinEdit={field,tile};
 const control=options?`<select required id="overview-checkin-value" name="value"${hint?' aria-describedby="overview-checkin-scale"':''}>${checkinOptionsHTML(options,value,'Choose…')}</select>${hint?`<span class="small muted" id="overview-checkin-scale">${esc(hint)}</span>`:''}`:
 `<input id="overview-checkin-value" name="value" type="number" min="${min}" max="${max}" step="${step}" inputmode="${step===1?'numeric':'decimal'}" value="${esc(value)}" required>`;
 tile.innerHTML=`<dt><label for="overview-checkin-value">${esc(label)}</label></dt><dd${key==='weight'?' class="checkin-weight-split"':''}><form id="overview-checkin-entry">${control}${resolved.source==='health'?'<p class="small muted">Saving a value creates a manual override.</p>':''}<div class="checkin-inline-actions"><button type="submit" class="btn">Save</button><button type="button" class="text-button" data-action="cancel-overview-checkin">Cancel</button></div>${resolved.source==='manual'&&resolved.imported!==null?'<button type="button" class="text-button health-reset" id="overview-use-health">Use Health Connect</button>':''}<p id="overview-checkin-error" class="small" role="alert"></p></form>${key==='weight'?checkinWeightAverage():''}</dd>`;
 const form=$('#overview-checkin-entry');
 const reset=$('#overview-use-health');
 if(reset&&resolved.source==='manual'&&resolved.imported!==null)reset.onclick=()=>{
  if(selected!==date||overviewCheckinEdit?.tile!==tile)return;
  const next=structuredClone(state);if(next.days[date])next.days[date][key]=null;
  if(commitQuick(next)){render();toast(label+' now uses Health Connect.');}
 };
 form.onsubmit=e=>{
  e.preventDefault();
  try{
   if(selected!==date||overviewCheckinEdit?.tile!==tile)return;
   const raw=new FormData(form).get('value')??'';
   if(!raw)throw Error('Enter a value before saving.');
   let value;
   if(options){
    const choice=options.find(option=>String(option)===raw);
    if(choice===undefined)throw Error('Choose a rating from the list.');
    value=choice;
   }else{
    value=Number(raw);
    const increments=(value-min)/step;
    if(!Number.isFinite(value)||value<min||value>max||step!=='any'&&Math.abs(increments-Math.round(increments))>1e-8)throw Error(`Enter a value from ${min} to ${max}${step===1?' in whole numbers':''}.`);
    if(key==='steps')value=validateSteps(value);
   }
   const next=structuredClone(state),updated=next.days[date]??=freshDay(date,next.weeklyTraining);
   updated[key]=value;
   if(!commitQuick(next))return;
   render();const savedTile=$(`[data-checkin-stat="${key}"]`);(savedTile?.querySelector('.checkin-inline-trigger')||savedTile)?.focus({preventScroll:true});toast(label+' saved.');
  }catch(err){$('#overview-checkin-error').textContent=err.message;}
 };
 form.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();cancelOverviewCheckin();}});
 $('#overview-checkin-value')?.focus({preventScroll:true});
}
function cancelOverviewCheckin(){
 if(!overviewCheckinEdit)return;
 const {field,tile}=overviewCheckinEdit;overviewCheckinEdit=null;dirtyView=false;
 tile.classList.toggle('checkin-unlogged',!checkinTileFilled(field,d()));tile.innerHTML=checkinTile(field,d());tile.querySelector('.checkin-inline-trigger')?.focus({preventScroll:true});
}
const overviewTitle=(name,label)=>`<span class="overview-section-icon">${icon(name)}</span><span>${label}</span>`;
icons.dumbbell='<path d="M6 8v8m12-8v8M3 10v4m18-4v4M6 12h12M3 12h3m12 0h3"/>';
function overviewMacros(t,g){
 const labels={calories:'Calories',protein:'Protein',carbs:'Carbs',fat:'Fat'};
 const progress=nutritionProgress(t,g);
 return `<section class="overview-macros" aria-labelledby="overview-macros-heading"><h3 class="overview-section-title" id="overview-macros-heading">${overviewTitle('chart','Logged so far')}</h3><p class="small muted overview-macros-subtitle">Logged intake vs. your daily goals</p><dl>${NUTRIENTS.map(k=>{
  const {percentage,over}=progress[k],value=percentage===null?0:Math.min(100,Math.max(0,percentage));
  const label=percentage===null?'No\u00a0goal':percentage>=1000?'999%+':fmt(percentage)+'%';
  const description=percentage===null?'No daily goal set':fmt(percentage)+'% of daily goal'+(over>0?', over goal':'');
  const ring=`<div class="macro-ring" role="img" aria-label="${esc(description)}"><svg viewBox="0 0 72 72" aria-hidden="true"><circle class="macro-ring-track" cx="36" cy="36" r="29"/>${value>0?`<circle class="macro-ring-progress" cx="36" cy="36" r="29" pathLength="100" stroke-dasharray="${value} 100" transform="rotate(-90 36 36)"/>`:''}</svg><span aria-hidden="true">${label}</span></div>`;
  return `<div class="overview-macro" data-overview-nutrient="${k}"${over>0&&percentage!==null?' data-over-goal':''}><dt>${labels[k]}</dt><dd><strong>${fmt(t[k])}</strong><small> / ${fmt(g[k])} ${k==='calories'?'kcal':'g'}</small>${ring}${over>0&&percentage!==null?'<span class="macro-over-label">Over goal</span>':''}</dd></div>`;
 }).join('')}</dl></section>`;
}
function overviewHealthExercise(day){
 const minutes=healthExercise(healthDay(selected));if(minutes===null)return '';
 const timestamp=healthUpdatedAt();
 return `<div class="health-exercise-summary"><div><strong>${healthSourceIcon()} Health Connect</strong><span class="small muted">${actualExercises(day).length?'Device total · may overlap with logged exercise':'Imported daily exercise total'}${timestamp?' · Synced '+esc(new Date(timestamp).toLocaleString()):''}</span></div><strong class="health-exercise-minutes">${fmt(minutes)} <span>min</span></strong></div>`;
}
function refreshOverviewHealth(){
 if(view!=='today'||panels.today!=='overview')return;
 const day=d();
 const averageRegion=$('#mh-checkin-average');if(isMaterialHealth()&&averageRegion)averageRegion.innerHTML=checkinWeightAverage();
 for(const field of overviewCheckinFields.filter(x=>['sleep','steps','weight'].includes(x.key))){
  const tile=$(`[data-checkin-stat="${field.key}"]`);if(!tile||overviewCheckinEdit?.tile===tile)continue;
  tile.classList.toggle('checkin-unlogged',!checkinTileFilled(field,day));tile.innerHTML=checkinTile(field,day);
 }
 const exercise=$('#health-connect-exercise');if(exercise){exercise.innerHTML=overviewHealthExercise(day);exercise.hidden=!exercise.innerHTML;}
}
function overviewTraining(day,sessions){
 const actual=actualExercises(day),planned=sessions.filter(x=>x.type!=='Rest'&&!actual.some(a=>!a.exerciseLog&&a.type===x.type)),shown=new Set();
 const duration=x=>x.duration===null?'Duration not set':fmt(x.duration)+' min';
 const timing=x=>[x.time?time(x.time):'No start time',duration(x)].join(' · ');
 const actualTile=x=>swipeSurface(`<button type="button" class="btn exercise-tile exercise-done" data-swipe-primary data-action="edit-exercise" data-id="${esc(x.id)}" aria-label="Edit ${esc(x.title)}, ${esc(duration(x))}"><span>${icon('check')} <strong>${esc(x.title)}</strong></span><small>${esc(timing(x))} · Logged</small></button>`,[{kind:'edit',icon:'edit',label:'Edit',attrs:`data-action="edit-exercise" data-id="${esc(x.id)}"`}],x.title,'exercise-planned','exercise-swipe-front');
 const tiles=planned.map(x=>{
  const logged=actual.find(a=>a.scheduleId===x.id);
  if(logged){shown.add(logged.id);return actualTile(logged);}
  const scheduleId=esc(x.id),title=esc(x.title);
  return `<div class="swipe-meal exercise-planned" data-swipe-width="72" style="--swipe-width:72px"><div class="meal-swipe-actions" aria-hidden="true"><button type="button" class="swipe-action swipe-edit" tabindex="-1" data-action="edit-timeline-workout" data-date="${selected}" data-id="${scheduleId}" aria-label="Edit exercise: ${title}">${icon('edit')}<span>Edit</span></button></div><div class="meal-front" role="group" aria-label="${title} workout actions" aria-expanded="false"><button type="button" class="btn soft exercise-tile" data-swipe-primary data-action="quick-exercise" data-schedule-id="${scheduleId}" aria-label="Log ${title}, ${esc(duration(x))}"><span>${icon('plus')} <strong>${title}</strong></span><small>${esc(timing(x))} · Planned</small></button></div></div>`;
 });
 const additional=actual.filter(x=>!shown.has(x.id)).map(actualTile),hasBjj=actual.some(x=>x.type==='BJJ');
 return `<section class="card quick-exercises" id="overview-exercise" aria-labelledby="quick-exercises-heading"><div class="card-head"><div><h2 class="overview-section-title" id="quick-exercises-heading">${overviewTitle('dumbbell','Exercise')}</h2><span class="small muted">Tap to log</span></div><button type="button" class="text-button" data-action="add-exercise">${icon('plus')} Add exercise</button></div><div id="health-connect-exercise"${healthExercise(healthDay(selected))===null?' hidden':''}>${overviewHealthExercise(day)}</div>${tiles.length||additional.length?`<div class="exercise-grid">${[...tiles,...additional].join('')}</div>`:'<p class="small muted">No workouts scheduled or manually logged for this date.</p>'}<button type="button" class="text-button exercise-notes" data-action="quick-bjj">${hasBjj?'BJJ notes':'Training notes'}</button></section>`;
}
function saveOverviewExercise(date,entry,editId=null){
 const next=structuredClone(state),logged=saveExercise(next,date,entry,editId);
 if(!logged||!commitQuick(next))return false;
 if($('#modal').open)$('#modal').close();
 render();const tile=globalThis.CSS?.escape?$(`[data-action="edit-exercise"][data-id="${CSS.escape(logged.id)}"]`):null;if(tile)tile.focus({preventScroll:true});toast(editId?'Exercise updated.':`Logged ${logged.title} · ${fmt(logged.duration)} min.`,editId?null:{date,collection:'exercises',id:logged.id});
 return true;
}
function exerciseDialog(date,entry={},editing=false){
 const adding=!editing&&!entry.scheduleId&&!entry.preset;
 const legacy=editing&&!entry.exerciseLog,limit=legacy?Math.max(entry.type==='Walk'?1440:500,entry.duration??0):600;
 const heading=editing?'Edit logged exercise':entry.scheduleId?'Log exercise':'Add exercise',title=entry.title??'',type=entry.type??'Other';
 openModal(`<h2>${heading}</h2><p class="small muted">${esc(pretty(date))} · This day only. Your weekly schedule stays the same.</p><form id="exercise-entry"><div class="fields"><label class="field wide">Exercise name<input name="title" value="${esc(title)}" maxlength="150" ${legacy?'readonly':'required'} placeholder="e.g. Bike ride"></label><label class="field">Type<select name="type" ${legacy||!editing&&(entry.scheduleId||entry.preset)?'disabled':''}>${EXERCISE_TYPES.map(x=>`<option ${x===type?'selected':''} value="${x}">${{Walk:'Walking',Weights:'Lifting',BJJ:'BJJ',Other:'Other'}[x]}</option>`).join('')}</select></label><label class="field">Minutes<input type="number" name="duration" value="${entry.duration??''}" min="${legacy?0:1}" max="${limit}" step="${legacy&&entry.type!=='Walk'?'any':1}" ${legacy?'':'required'}></label><label class="field">Start time (optional)<input name="time" type="time" value="${esc(entry.time??'')}"></label></div><div class="modal-actions">${editing?'<button class="text-button" type="button" id="remove-exercise">Remove from log</button>':''}<button class="btn secondary" type="button" data-close>Cancel</button><button class="btn" type="submit" name="intent" value="${adding?'plan':'log'}">${editing?'Save exercise':adding?'Add exercise':'Log completed'}</button>${adding?'<button class="btn secondary" type="submit" name="intent" value="log">Log completed</button>':''}</div></form>`);
 const form=$('#exercise-entry');
 form.onsubmit=e=>{e.preventDefault();try{const raw=Object.fromEntries(new FormData(form));const input={...entry,...raw,type:legacy||!editing&&(entry.scheduleId||entry.preset)?entry.type:raw.type,duration:raw.duration===''?null:Number(raw.duration)};if(adding&&e.submitter?.value!=='log'){const next=structuredClone(state);addDateExercise(next,date,input);if(commitQuick(next)){$('#modal').close();render();toast('Exercise added to this day’s plan.');}}else saveOverviewExercise(date,input,editing?entry.id:null);}catch(err){toast(err.message);}};
 if(editing)$('#remove-exercise').onclick=()=>{
  $('#modal').close();
  confirmDialog('Remove this logged exercise?',entry.title+' will be removed from this date only.',()=>{
   const next=structuredClone(state);
   if(removeExercise(next,date,entry.id)&&commitQuick(next)){render();toast('Exercise removed.');}
  });
 };
}
function mealGapMessage(gap){
 const hours=Math.floor(gap.minutes/60),minutes=gap.minutes%60;
 return `${hours}h${minutes?' '+minutes+'m':''} since your last logged meal at ${time(gap.from)}.`;
}
function overviewMealGapHTML(day){
 const gap=overviewMealGapWarning(day,selected);
 return `<div id="overview-meal-gap-announcement" class="sr-only" role="status">${gap?'Over 4 hours since your last logged meal.':''}</div><section class="overview-meal-gap" id="overview-meal-gap" aria-labelledby="overview-meal-gap-heading" ${gap?'':'hidden'}>${icon('sun')}<div><h3 id="overview-meal-gap-heading">Meal gap over 4 hours</h3><p id="overview-meal-gap-duration">${gap?mealGapMessage(gap):''}</p></div><button class="btn secondary" data-action="quick-food-dialog" data-destination="actual">Log food</button></section>`;
}
function isMaterialHealth(){return String(state.profile.theme).startsWith('material-health');}
function materialSchedule(date){
 const logged=new Set((state.days[date]?.meals||[]).map(x=>x.planMealId));
 const meals=(state.plans[date]?.meals||[]).map((m,index)=>({time:m.time,title:m.name,kind:'meal',done:logged.has(m.id),detail:'Planned meal',id:m.id,index,skipped:m.skipped})).filter(m=>!m.skipped);
 const workouts=fuelEvents(state,date).filter(e=>e.kind==='workout'&&e.workout.type!=='Rest').map(e=>({time:e.time,title:e.name,kind:'exercise',id:e.workout.id,done:e.workout.actual===true,detail:e.workout.duration==null?'Workout':fmt(e.workout.duration)+' min'}));
 const guide=hydrationGuide(state,date),water=(guide?.points||[]).map(p=>({time:p.time,title:'Hydration checkpoint',kind:'hydration',done:p.status==='met',detail:fmt(p.target)+' oz total'}));
 return [...meals,...workouts,...water].filter(e=>/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time||'')).sort((a,b)=>a.time.localeCompare(b.time));
}
function materialNextHTML(date){
 const today=dateKey(),clock=date===today?currentMealTime():'00:00';
 const next=date<today?null:upcomingEvents({meals:materialSchedule(date).filter(e=>!e.done),clock})[0];
 return `<section class="card mh-next"><div class="mh-next-content"><span class="mh-icon">${icon(next?.kind==='hydration'?'drop':next?.kind==='exercise'?'dumbbell':'calendar')}</span><div><span class="small muted">Up next</span><h2>${esc(next?.title||(date<today?'Past date':'Nothing else scheduled'))}</h2>${next?`<p class="small muted">${time(next.time)} · ${esc(next.detail)}</p>`:''}</div></div><button class="btn secondary" data-action="section" data-group="today" data-panel="training">View timeline ${icon('chevronRight')}</button></section>`;
}
function materialNutritionHTML(t,g){
 const trainingProfile=g,planned=plannedMealTotals(state,selected);g=planned||g;
 const progress=nutritionProgress(t,g),labels={protein:'Protein',carbs:'Carbs',fat:'Fat'},glyphs={protein:'dumbbell',carbs:'grain',fat:'drop'};
 const track=k=>{const v=progress[k].percentage;return `<div class="mh-track" role="img" aria-label="${v==null?'No goal':esc(fmt(v)+'% of goal')}"><i style="width:${v==null?0:Math.max(0,Math.min(100,v))}%"></i></div>`;};
 return `<section class="card mh-nutrition"><div class="mh-nutrition-heading"><h2>Daily nutrition</h2>${nutritionLabel(trainingProfile)}</div><div class="mh-nutrition-hero"><span class="mh-icon">${icon('food')}</span><div><div class="mh-calorie-number"><strong>${fmt(t.calories)}</strong><span> / ${fmt(g.calories)} kcal</span></div></div></div>${track('calories')}<dl class="mh-macro-list">${['protein','carbs','fat'].map(k=>`<div class="mh-macro mh-${k}"><dt>${icon(glyphs[k])}<span>${labels[k]}</span></dt><dd>${track(k)}<div class="mh-macro-value"><strong>${fmt(t[k])}</strong><span> / ${fmt(g[k])} g</span></div></dd></div>`).join('')}</dl><div class="mh-nutrition-caption"><span>${d().complete?'Food log complete':'Food log partial'}</span>${planned?'<span class="pill nutrition-profile">Planned macros</span>':`<span class="small muted">No meals planned · ${esc(g.label)}</span>`}</div></section>`;
}
function materialHydrationHTML(day,goal){
 const total=fluidTotal(day)??0,fill=goal>0?Math.min(100,Math.max(0,total/goal*100)):0;
 return `<section class="card quick-water mh-hydration"><div class="mh-hydration-hero"><span class="mh-icon">${icon('drop')}</span><div><h2>Hydration</h2><p class="quick-water-progress"><strong class="quick-water-total">${fmt(total)}</strong>${goal?`<span class="quick-water-divider">/</span><span class="quick-water-target">${fmt(goal)}</span>`:''} <span class="quick-water-unit">oz</span></p></div></div><div class="mh-track" role="img" aria-label="${goal?esc(fmt(fill)+'% of hydration goal'):'No hydration goal set'}"><i style="width:${fill}%"></i></div><div id="overview-hydration-pacing" aria-live="polite">${hydrationOverviewHTML(hydrationGuide(state,selected))}</div><div class="mh-water-buttons">${quickWaterButtons()}</div><div class="mh-water-actions"><button class="text-button" data-action="section" data-group="today" data-panel="hydration">Other drink</button><button class="text-button" data-action="hydration-schedule">Schedule</button><button class="text-button" data-action="quick-water-settings">Water sizes</button></div></section>`;
}
function materialTimelineCurrent(events,date){
 const clock=currentMealTime();
 return date===dateKey()?events.reduce((last,e,i)=>e.time<=clock?i:last,-1):-1;
}
function materialTimelineHTML(date){
 const events=materialSchedule(date),current=materialTimelineCurrent(events,date);
 return `<section class="card mh-timeline"><div class="card-head"><h2 class="overview-section-title">${overviewTitle('calendar','Today’s timeline')}</h2><button class="text-button" data-action="section" data-group="today" data-panel="training">Full timeline →</button></div>${events.length?`<ol class="mh-timeline-items">${events.map((e,i)=>{
 const body=`<span class="mh-event-icon">${icon(e.kind==='hydration'?'drop':e.kind==='exercise'?'dumbbell':'food')}</span><div><strong>${esc(time(e.time))}</strong><span>${esc(e.title)}</span><small class="muted">${esc(e.detail)}</small></div>${e.done?`<span class="mh-timeline-complete" role="status">${icon('check')}<span>${e.kind==='hydration'?'Met':e.kind==='meal'?'Eaten':'Completed'}</span></span>`:''}`;
 const attrs=`data-date="${date}" data-index="${e.index}" data-id="${esc(e.id||'')}"`;
 const actions=e.kind==='meal'?[['edit','edit','Edit','edit-planned-meal'],['delete','trash','Delete','delete-planned-meal'],['swap','arrow','Swap','swap-plan'],['log','check',e.done?'Logged':'Log eaten','quick-eat'],['portion','food','Portion','quick-portion']].map(([kind,icon,label,action])=>({kind,icon,label,attrs:`data-action="${action}" ${attrs}`})):e.kind==='hydration'?state.quickPrefs.waterOz.map(oz=>({kind:'water',icon:'drop',label:`+${oz} oz`,attrs:`data-action="quick-water" data-oz="${oz}"` })):e.kind==='exercise'?[{kind:'edit',icon:'edit',label:'Edit',attrs:`data-action="${e.done?'edit-exercise':'edit-timeline-workout'}" ${attrs}`},...(!e.done?[{kind:'log',icon:'check',label:'Log exercise',attrs:`data-action="quick-exercise" data-schedule-id="${esc(e.id)}"`}]:[])]:[];
 return `<li class="mh-timeline-entry${i===current?' mh-timeline-current':''}" data-timeline-time="${e.time}" ${i===current?'aria-current="time"':''}>${actions.length?swipeSurface(body,actions,e.title,'mh-timeline-swipe','mh-event mh-event-'+e.kind):`<div class="mh-event mh-event-${e.kind}">${body}</div>`}</li>`;
 }).join('')}</ol>`:'<p class="small muted">No timed plan or hydration checkpoints for this date.</p>'}${foodCompletionHTML(date,'timeline-complete')}</section>`;
}
function refreshMaterialTimelineCurrent(){
 const rows=[...document.querySelectorAll('.mh-timeline-entry')],current=materialTimelineCurrent(rows.map(row=>({time:row.dataset.timelineTime})),selected);
 rows.forEach((row,i)=>{row.classList.toggle('mh-timeline-current',i===current);if(i===current)row.setAttribute('aria-current','time');else row.removeAttribute('aria-current');});
}
function materialDashboardHTML(day,t,g,sessions,goal){
 const prefs=dashboardPreferences(state.dashboardPrefs),cards={
 next:()=>materialNextHTML(selected),nutrition:()=>materialNutritionHTML(t,g),hydration:()=>materialHydrationHTML(day,goal),
 checkin:()=>checkinHighlights(day),exercise:()=>overviewTraining(day,sessions),meals:()=>quickPlanRows(selected),timeline:()=>materialTimelineHTML(selected),
 totals:()=>`<details class="card quick-today-details"><summary>${overviewTitle('bolt','Daily totals & energy')}</summary>${macroHTML(t,g)}${energyCard(day)}</details>`,
 recovery:()=>`<section class="card mh-recovery"><div class="card-head"><h2>${overviewTitle('check','Recovery & vitals')}</h2><button class="text-button" data-action="section" data-group="today" data-panel="checkin">Edit check-in</button></div><dl class="mh-recovery-grid">${[['Recovery',day.recovery||'—'],['Stress',day.stress==null?'—':fmt(day.stress)+' / 5'],['Soreness',day.soreness==null?'—':fmt(day.soreness)+' / 5'],['Sleep quality',day.sleepQuality==null?'—':fmt(day.sleepQuality)+' / 5'],['Energy',dailyEnergyAverage(day)==null?'—':fmt(dailyEnergyAverage(day))+' / 10']].map(([label,val])=>`<div><dt>${label}</dt><dd>${esc(val)}</dd></div>`).join('')}</dl></section>`
 };
 return `${overviewMealGapHTML(day)}<div id="material-health-dashboard" data-density="${prefs.density}">${prefs.order.filter(id=>!prefs.hidden.includes(id)).map(id=>`<div class="mh-dashboard-item mh-item-${id}" data-dashboard-card="${id}">${cards[id]()}</div>`).join('')}${prefs.hidden.length===prefs.order.length?'<p class="small muted">All cards are hidden. Choose Customize to show cards again.</p>':''}</div>${backupDue(state)?'<div class="quiet-reminder"><span>Backup reminder due</span><button class="text-button" data-action="export">Download backup</button></div>':''}`;
}
function openDashboardCustomizer(){
 let draft=dashboardPreferences(state.dashboardPrefs);
 openModal('<div id="mh-customizer"></div>');
 const host=$('#mh-customizer');
 const paint=()=>{
  host.innerHTML=`<div class="card-head"><h2>Customize dashboard</h2><button class="btn" id="mh-done">Done</button></div><p class="small muted">Show, hide and reorder cards. Preferences sync with your Google account when connected.</p><div class="mh-custom-list">${draft.order.map((id,i)=>{const [,label,glyph]=DASHBOARD_CARDS.find(row=>row[0]===id);return `<div class="mh-custom-row" data-mh-row="${id}"><button type="button" class="mh-drag" data-mh-drag="${id}" aria-label="Drag ${esc(label)} to reorder" title="Drag to reorder">⠿</button><span class="mh-icon">${icon(glyph)}</span><span class="mh-custom-label">${esc(label)}</span><div class="mh-reorder"><button type="button" class="iconbtn" data-mh-move="${id}" data-dir="-1" aria-label="Move ${esc(label)} up" ${i===0?'disabled':''}>↑</button><button type="button" class="iconbtn" data-mh-move="${id}" data-dir="1" aria-label="Move ${esc(label)} down" ${i===draft.order.length-1?'disabled':''}>↓</button></div><label class="mh-switch"><input type="checkbox" data-mh-toggle="${id}" aria-label="Show ${esc(label)}" ${draft.hidden.includes(id)?'':'checked'}><span></span></label></div>`;}).join('')}</div><h3>Display density</h3><div class="filter-row" role="group" aria-label="Display density">${['comfortable','compact'].map(x=>`<button type="button" class="${draft.density===x?'active':''}" aria-pressed="${draft.density===x}" data-mh-density="${x}">${x==='comfortable'?'Comfortable':'Compact'}</button>`).join('')}</div><div class="modal-actions"><button type="button" class="text-button" id="mh-default">Restore default layout</button><button type="button" class="btn secondary" id="mh-cancel">Cancel</button></div>`;
  host.querySelectorAll('[data-mh-toggle]').forEach(el=>el.onchange=()=>{const id=el.dataset.mhToggle;draft.hidden=el.checked?draft.hidden.filter(x=>x!==id):[...new Set([...draft.hidden,id])];});
  host.querySelectorAll('[data-mh-move]').forEach(el=>el.onclick=()=>{const id=el.dataset.mhMove;draft=moveDashboardCard(draft,id,draft.order.indexOf(id)+Number(el.dataset.dir));paint();});
  host.querySelectorAll('[data-mh-drag]').forEach(el=>{
   el.onpointerdown=e=>{if(e.button!==0)return;el.setPointerCapture(e.pointerId);el.closest('[data-mh-row]')?.classList.add('mh-dragging');};
   el.onpointerup=e=>{if(!el.hasPointerCapture(e.pointerId))return;el.releasePointerCapture(e.pointerId);const row=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-mh-row]');const target=draft.order.indexOf(row?.dataset.mhRow);draft=moveDashboardCard(draft,el.dataset.mhDrag,target);paint();};
   el.onpointercancel=()=>el.closest('[data-mh-row]')?.classList.remove('mh-dragging');
  });
  host.querySelectorAll('[data-mh-density]').forEach(el=>el.onclick=()=>{draft.density=el.dataset.mhDensity;paint();});
  $('#mh-default').onclick=()=>{draft=dashboardPreferences();paint();};
  $('#mh-cancel').onclick=()=>$('#modal').close();
  $('#mh-done').onclick=()=>{if(commitQuick({...state,dashboardPrefs:dashboardPreferences(draft)})){$('#modal').close();render();toast('Dashboard preferences saved.');}};
 };
 paint();
}
let materialTrendFilter='all';
function materialTrendRows(keys){
 return keys.map(date=>{const day=state.days[date],health=healthDay(date);
  return {date,type:target(date).type,weight:effectiveCheckin(day,health,'weight').value,sleep:effectiveCheckin(day,health,'sleep').value,hydration:fluidTotal(day),training:actualExercises(day).length||null};
 });
}
function materialChart(series,line=false,unit=''){
 const values=series.map(x=>x.value).filter(v=>v!=null);if(!values.length)return '<p class="small muted mh-chart-empty">No recorded data for this filter.</p>';
 const low=Math.min(...values),high=Math.max(...values),min=line?Math.max(0,Math.floor(low-1)):0,max=line?Math.max(min+2,Math.ceil(high+1)):Math.max(1,Math.ceil(high/4)*4),w=300,h=110,left=30,bottom=88,top=8,point=(v,i)=>[series.length===1?(w+left)/2:left+7+i*(w-left-14)/(series.length-1),bottom-(v-min)/(max-min)*(bottom-top)];
 const ticks=Array.from({length:5},(_,i)=>min+(max-min)*i/4),grid=ticks.map(v=>{const py=point(v,0)[1];return `<line class="mh-grid-line" x1="${left}" x2="${w-3}" y1="${py}" y2="${py}"/><text x="${left-5}" y="${py+3}" text-anchor="end">${fmt(v)}</text>`;}).join('');
 const shape=line?series.map((x,i)=>{if(x.value==null)return '';const [px,py]=point(x.value,i),previous=i&&series[i-1].value!=null?point(series[i-1].value,i-1):null;return `${previous?`<line class="mh-data-line" x1="${previous[0]}" y1="${previous[1]}" x2="${px}" y2="${py}"/>`:''}<circle cx="${px}" cy="${py}" r="3"><title>${esc(pretty(x.date))}: ${fmt(x.value)} ${unit}</title></circle>`;}).join(''):series.map((x,i)=>{if(x.value==null)return '';const bw=Math.min(22,(w-left-14)/Math.max(series.length,1)*.7),[px,py]=point(x.value,i);return `<rect x="${px-bw/2}" y="${py}" width="${bw}" height="${Math.max(0,bottom-py)}" rx="2"><title>${esc(pretty(x.date))}: ${fmt(x.value)} ${unit}</title></rect>`;}).join('');
 const labels=series.map((x,i)=>{if(series.length>7&&i!==0&&i!==series.length-1&&i%7!==0)return '';const px=point(min,i)[0],txt=series.length<=7?dateObj(x.date).toLocaleDateString(undefined,{weekday:'short'}):String(dateObj(x.date).getDate());return `<text x="${px}" y="104" text-anchor="middle">${esc(txt)}</text>`;}).join('');
 return `<div class="mh-chart"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(series.filter(x=>x.value!=null).map(x=>pretty(x.date)+': '+fmt(x.value)+' '+unit).join('; '))}">${grid}${shape}${labels}</svg></div>`;
}
function materialTrendCards(){
 const keys=range(selected,period),rows=materialTrendRows(keys),prior=materialTrendRows(range(addDays(keys[0],-1),period));
 return [['weight','Weight','weight','lb',true],['hydration','Hydration','drop','oz',false],['sleep','Sleep','moon','hr',false],['training','Training','dumbbell','sessions',false]].map(([key,label,glyph,unit,line])=>{
  const series=metricSeries(rows,key,materialTrendFilter),stats=seriesStats(series),previous=seriesStats(metricSeries(prior,key,materialTrendFilter));
  const number=key==='weight'?stats.latest:key==='training'?stats.total:stats.average,prev=key==='weight'?previous.latest:key==='training'?previous.total:previous.average,delta=number!=null&&prev!=null?number-prev:null;
  return `<section class="card mh-trend mh-trend-${key}"><div class="mh-trend-meta"><h2><span class="mh-trend-icon">${icon(glyph)}</span>${esc(label)}</h2><div class="mh-trend-number"><strong>${fmt(number)}</strong> <span>${unit}${key==='sleep'||key==='hydration'?' avg':''}</span></div><p class="small muted">${stats.count} recorded day${stats.count===1?'':'s'}${delta!=null?' · '+(delta>0?'+':'')+fmt(delta)+' vs previous '+period:''}</p>${key==='training'?'<p class="small muted">Logged sessions only</p>':''}</div>${materialChart(series,line,unit)}</section>`;
 }).join('');
}
function materialTrendsHTML(){
 return `<div class="mh-trend-period">${['week','month','day'].map(x=>`<button aria-pressed="${period===x}" class="${period===x?'active':''}" data-action="period" data-period="${x}">${x[0].toUpperCase()+x.slice(1)}</button>`).join('')}</div><div class="mh-period-caption">${pretty(range(selected,period)[0])} – ${pretty(range(selected,period).at(-1))}</div><div class="filter-row mh-trend-filters" role="group" aria-label="Filter training days">${[['all','All days'],['bjj','BJJ'],['nonBjj','Non-BJJ']].map(([id,label])=>`<button class="${materialTrendFilter===id?'active':''}" aria-pressed="${materialTrendFilter===id}" data-action="material-trend-filter" data-filter="${id}">${label}</button>`).join('')}</div><div id="material-health-trend-cards">${materialTrendCards()}</div><div class="destination-grid">${routeButton('insights','nutrition','Nutrition attainment','food','Complete logs and date-specific goals')}${routeButton('insights','weight','Weight trend','weight','Rolling averages')}${routeButton('insights','exercise','Exercise details','dumbbell','Logged training')}${routeButton('insights','history','Daily history','calendar','Open any logged date')}${routeButton('coach','review','Review with ChatGPT','chat','Review your results')}</div>`;
}
function refreshMaterialTrends(){
 if(view==='insights'&&panels.insights==='summary'&&isMaterialHealth()){
  const region=$('#material-health-trend-cards');if(region)region.innerHTML=materialTrendCards();
 }
}
const mhGlyphs={today:'home',plan:'calendar',foods:'bowl',insights:'chart',more:'menu'};
let mhCheckinExpanded=false;
function materialSectionNav(group){
 const current=panels[group],items=group==='today'?[['overview','Overview'],['training','Timeline'],['log','Log']]:group==='plan'?[['meals','Meals'],['groceries','Grocery'],['training','Training']]:SECTIONS[group];
 const active=group==='today'&&['food','hydration','checkin'].includes(current)?'log':current;
 const tabs=(rows,selected,cls)=>`<nav class="${cls}" aria-label="${group==='today'?'Today':group==='plan'?'Plan':'Section'} navigation">${rows.map(([id,label])=>`<button type="button" data-action="section" data-group="${group}" data-panel="${id}" class="${selected===id?'active':''}" ${selected===id?'aria-current="page"':''}>${label}</button>`).join('')}</nav>`;
 return tabs(items,active,'section-nav mh-segmented')+(group==='today'&&['food','hydration','checkin'].includes(current)?tabs([['food','Food'],['hydration','Water'],['checkin','Check-in']],current,'mh-log-subnav filter-row'):'');
}
function materialDateControl(){
 const label=dateObj(selected).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}),overview=view==='today'&&panels.today==='overview';
 return `<div class="mh-date-row"><div class="mh-date-control" role="group" aria-label="Choose date"><button class="iconbtn" data-action="prev-day" aria-label="Previous day">${icon('chevronLeft')}</button><label class="mh-date-picker">${icon('calendar')}<span>${esc(label)}</span>${icon('chevronDown')}<input type="date" id="selected-date" value="${selected}" aria-label="Selected date" required></label><button class="iconbtn" data-action="next-day" aria-label="Next day">${icon('chevronRight')}</button></div>${overview?`${selected!==dateKey()?'<button class="btn secondary mh-today-button" data-action="date-today">Today</button>':''}<button class="btn secondary mh-customize-button" data-action="dashboard-customize">${icon('settings')} Customize</button>`:selected!==dateKey()?'<button class="text-button" data-action="date-today">Today</button>':''}</div>`;
}
function materialAppHeader(names){
 const date=view==='today'||view==='insights',label=view==='today'?dateObj(selected).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}):'';
 return `<header class="app-header mh-app-header"><div class="mh-desktop-title"><h1>${names[view]}</h1>${label?`<p>${esc(label)}</p>`:''}</div>${date?materialDateControl():view==='plan'?`<div class="mh-plan-header-controls">${planWeekControlHTML()}${(panels.plan==='meals'?planDay!==dateKey():planStart!==weekStart(dateKey()))?'<button class="btn secondary mh-today-button" data-action="plan-today">Today</button>':''}</div>`:''}</header>`;
}
function materialLogHTML(day,t,g){
 const actual=actualExercises(day),water=fluidTotal(day),summary=[['food','Food','food',fmt(t.calories)+' kcal logged','food'],['hydration','Water','drop',water===null?'No drinks logged':fmt(water)+' oz logged','hydration'],['checkin','Check-in','check','Sleep, weight, steps & recovery','checkin']];
 return `<section class="mh-log-hub"><div class="card-head"><h2>Log your day</h2><button class="text-button" data-action="copy-day-stats">${icon('copy')} Copy day</button></div><div class="mh-log-grid">${summary.map(([id,label,glyph,detail,panel])=>`<section class="card mh-log-card mh-log-${id}"><span class="mh-icon">${icon(glyph)}</span><div><h3>${label}</h3><p class="small muted">${esc(detail)}</p></div><button class="btn secondary" data-action="section" data-group="today" data-panel="${panel}">Open</button></section>`).join('')}<section class="card mh-log-card mh-log-exercise"><span class="mh-icon">${icon('dumbbell')}</span><div><h3>Exercise</h3><p class="small muted">${actual.length} logged session${actual.length===1?'':'s'}</p></div><button class="btn secondary" data-action="add-exercise">Log</button></section></div><section class="card mh-log-quick"><h2>Quick add</h2><div class="actions"><button class="btn" data-action="quick-food-dialog" data-destination="actual">${icon('plus')} Food</button>${quickWaterButtons()}<button class="btn secondary" data-action="section" data-group="today" data-panel="hydration">Other drink</button></div></section>${overviewTraining(day,workoutsForDate(state,selected))}</section>`;
}
function materialMealLabel(meal){
 const category=meal.category||'',hour=Number(String(meal.time||'').slice(0,2));
 return category==='breakfast'||!category&&hour<11?['Breakfast','bowl']:category==='lunch'||!category&&hour<14?['Lunch','sandwich']:category==='dinner'||!category&&hour>=17?['Dinner','bowl']:['Snack','shake'];
}
function materialPlanHTML(days,p,t,g){
 const meals=p?.meals||[],logged=new Set((state.days[planDay]?.meals||[]).map(m=>m.planMealId)),sorted=[...meals].sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'));
 return `<div class="mh-week-strip" role="group" aria-label="Select plan day">${days.map(k=>`<button class="${k===planDay?'active':''}" data-action="plan-day" data-date="${k}" ${k===planDay?'aria-current="date"':''}><span>${dateObj(k).toLocaleDateString(undefined,{weekday:'short'})}</span><strong>${dateObj(k).getDate()}</strong></button>`).join('')}</div><div class="mh-plan-date"><span>${esc(dateObj(planDay).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}))}</span>${nutritionLabel(g)}</div>${materialSectionNav('plan')}<div class="mh-plan-actions"><button class="btn secondary" data-action="quick-food-dialog" data-destination="plan">${icon('plus')} Add food</button><details class="mh-plan-tools"><summary>Plan options</summary><div class="actions"><button class="btn secondary" data-action="plan-coach">Plan with ChatGPT</button><button class="btn secondary" data-action="weekly-import">Import weekly plan</button>${(panels.plan==='meals'?planDay!==dateKey():planStart!==weekStart(dateKey()))?'<button class="btn secondary" data-action="plan-today">Today</button>':''}<button class="btn secondary" data-action="next-week">Upcoming week</button>${scanBarcodeButton()}${weeklyTaskButton()}</div></details></div><div class="mh-meal-list">${sorted.length?sorted.map(m=>{const [label,glyph]=materialMealLabel(m),i=meals.indexOf(m),eaten=logged.has(m.id),attrs=`data-date="${planDay}" data-index="${i}" data-id="${esc(m.id)}"`;const body=`<div class="mh-meal-main"><span class="mh-icon mh-meal-${label.toLowerCase()}">${icon(glyph)}</span><div class="mh-meal-info"><span class="small muted">${label} · ${esc(time(m.time))}${m.skipped?' · Skipped':''}</span><h3>${esc(m.name)}</h3><p>${fmt(m.calories)} kcal · ${fmt(m.protein)} g P · ${fmt(m.carbs)} g C · ${fmt(m.fat)} g F</p></div>${m.skipped?'':eaten?`<span class="mh-timeline-complete mh-plan-logged" role="status">${icon('check')}<span>Logged</span></span>`:`<button class="btn soft" data-swipe-primary data-action="quick-eat" ${attrs}>Log meal</button>`}</div><details class="mh-meal-detail"><summary>Portion & options</summary><p class="small">${esc(m.portion)}</p>${sourceInfoHTML(m)}<div class="actions">${eaten?`<button class="text-button" data-action="quick-extra" ${attrs}>Extra serving</button>`:''}${m.skipped?'':`<button class="text-button" data-action="quick-portion" ${attrs}>Change portion</button>`}<button class="text-button" data-action="toggle-skip-plan" ${attrs}>${m.skipped?'Undo skip':'Skip'}</button></div></details>`;const actions=[['swap','arrow','Swap','swap-plan'],['edit','edit','Edit','edit-planned-meal'],['delete','trash','Delete','delete-planned-meal']].map(([kind,icon,label,action])=>({kind,icon,label,attrs:`data-action="${action}" ${attrs}`}));return swipeSurface(body,actions,m.name,'mh-plan-swipe','card mh-meal-card'+(m.skipped?' mh-meal-skipped':''));}).join(''):'<section class="card"><p class="small muted">No meals planned for this day.</p><button class="btn" data-action="plan-coach">Plan with ChatGPT</button></section>'}</div><section class="card mh-plan-total"><div class="card-head"><h2>Daily total <small>(planned)</small></h2><strong>${fmt(t.calories)} kcal</strong></div><div class="mh-plan-total-macros">${[['protein','P'],['carbs','C'],['fat','F']].map(([k,label])=>`<span class="mh-${k}"><i></i>${fmt(t[k])} g ${label}</span>`).join('')}</div></section><details class="card compact-disclosure"><summary>Fuel goals by time</summary>${planFuelGuideHTML(planDay)}</details>${comparisonHTML(planDay)}${p?.notes?`<details class="card compact-disclosure"><summary>Plan notes</summary><p>${esc(p.notes)}</p></details>`:''}`;
}
function openMaterialAccountMenu(){
 const identity=currentIdentity(),session=readAccountSession();
 openModal(`<div class="mh-account-menu"><div class="card-head"><h2>Account</h2><button type="button" class="iconbtn" data-close aria-label="Close">×</button></div><div class="profile-account-summary">${profileAvatar(identity)}<div><strong>${esc(identity.name||'Your profile')}</strong><p class="small muted">${esc(session?.email||'Local profile')}</p></div></div><p class="mh-account-state">${session?.active?'Account sync connected':session?'Signed in · first sync pending':'Not signed in'}</p>${[['profile','Profile settings','settings'],['data','Account & Health Connect','check'],['app','Appearance & updates','sun']].map(([panel,label,glyph])=>`<button class="mh-account-row" data-mh-account-panel="${panel}">${icon(glyph)}<span>${label}</span>${icon('chevronRight')}</button>`).join('')}<button class="btn secondary" id="mh-sign-action">${session?'Sign out':'Sign in with Google'}</button></div>`);
 $('#modal').querySelectorAll('[data-mh-account-panel]').forEach(b=>b.onclick=()=>{$('#modal').close();navigate('settings',b.dataset.mhAccountPanel);});
 $('#mh-sign-action').onclick=()=>{$('#modal').close();navigate('settings','data');$(session?'#account-logout':'#account-sign-in')?.click();};
 profilePhotoFallback();
}

function todayHTML(){const day=d(),t=totals(dayIntake(day)),g=target(selected),sessions=workoutsForDate(state,selected);const top=sectionNav('today'),warning=!storageOK?'<div class="banner" role="alert">Device storage could not be read or saved. Export a backup before closing; existing stored data has not been overwritten.</div>':'';
if(panels.today==='log')return top+warning+materialLogHTML(day,t,g);
if(panels.today==='hydration')return top+warning+hydrationHTML();
if(panels.today==='checkin')return top+warning+checkinHTML();
if(panels.today==='food')return top+warning+`<section class="card"><div class="card-head"><div><h2>Food log</h2><span class="small muted">${day.meals.length} meals · ${day.complete?'complete':'partial'} log</span></div><div class="actions"><button class="btn secondary" data-action="meal-import">AI import</button><button class="btn" data-action="quick-food-dialog">${icon('plus')} Add food</button>${scanBarcodeButton('actual')}</div></div>${nutritionLabel(g)}${macroHTML(t,g)}${mealsHTML(day.meals)}${foodCompletionHTML(selected)}</section>`;
if(panels.today==='training')return top+warning+`<div class="context-bar"><span>${sessions.filter(x=>x.type!=='Rest').length} scheduled · ${actualExercises(day).length} logged</span><button class="btn secondary" data-action="training-schedule">Edit schedule</button></div><details class="card compact-disclosure"><summary>Training fuel guide</summary><p class="small muted">Use Exercise on Overview to log workouts. Edit or view logged sessions in the timeline below.</p><button type="button" class="text-button" data-action="open-overview-exercise">Open Exercise</button>${g.type==='bjj'?`<div class="timeline"><div class="timeline-row"><span class="dot"></span><strong>${esc(fuelLabel(-180))}</strong><span>Carbs + protein · 40–60g carbs / 15–25g protein</span></div><div class="timeline-row"><span class="dot"></span><strong>${esc(fuelLabel(-45))}</strong><span>Optional quick fuel · 20–30g carbs</span></div><div class="timeline-row"><span class="dot"></span><strong>${esc(bjjLabel(selected))}</strong><span>BJJ · water and electrolytes</span></div><div class="timeline-row"><span class="dot"></span><strong>After</strong><span>Meal or snack with protein and carbohydrate</span></div></div>`:'<p class="small muted">No BJJ fuel guide for this day’s profile.</p>'}</details><div id="fuel-timeline-region">${timelineHTML(selected)}</div>`;
const goal=Number(state.profile.hydrationGoal)||0;
if(isMaterialHealth())return top+warning+materialDashboardHTML(day,t,g,sessions,goal);
return top+warning+`<div class="daily-heading quick-today-heading"><div><h2 class="overview-section-title">${overviewTitle('sun','Your day')}</h2><p class="small muted">${day.complete?'Food log complete':'Food log partial'}</p></div><button class="btn secondary" data-action="copy-day-stats" aria-label="Copy this day’s current stats for ChatGPT">${icon('copy')} Copy</button></div>
${overviewMacros(t,g)}
${overviewMealGapHTML(day)}
${overviewTraining(day,sessions)}
${quickPlanRows(selected)}
<section class="card quick-water"><div class="card-head"><h2 class="overview-section-title">${overviewTitle('drop','Water')}</h2><div class="actions"><button type="button" class="text-button" data-action="hydration-schedule">Hydration schedule</button><button class="text-button" data-action="quick-water-settings">Water sizes</button></div></div><p class="quick-water-progress"><strong class="quick-water-total">${fmt(fluidTotal(day)??0)}</strong>${goal?`<span class="sr-only"> of </span><span class="quick-water-divider" aria-hidden="true">/</span><span class="quick-water-target">${fmt(goal)}</span>`:''} <span class="quick-water-unit">oz${goal?' <span class="sr-only">target</span>':''}</span></p><div id="overview-hydration-pacing" aria-live="polite">${hydrationOverviewHTML(hydrationGuide(state,selected))}</div><div class="actions">${quickWaterButtons()}<button class="text-button" data-action="section" data-group="today" data-panel="hydration">Other drink</button></div></section>
${checkinHighlights(day)}
<details class="card quick-today-details"><summary><span class="overview-section-title">${overviewTitle('bolt','Daily totals & energy · '+fmt(g.calories)+' kcal goal')}</span></summary><div class="card-head"><h2>Nutrition</h2>${nutritionLabel(g)}</div>${macroHTML(t,g)}${energyCard(day)}</details>
${backupDue(state)?'<div class="quiet-reminder"><span>Backup reminder due</span><button class="text-button" data-action="export">Download backup</button><button class="text-button" data-action="nav" data-view="settings" data-panel="data">Manage</button></div>':''}`;}

function planWeekControlHTML(){
 const format=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'});
 const start=dateObj(planStart),end=dateObj(addDays(planStart,6));
 const label=format.formatRange?.(start,end)??format.format(start)+' – '+format.format(end);
 return `<div class="week-title plan-week-control" role="group" aria-label="Plan week"><button type="button" class="iconbtn" data-action="plan-prev" aria-label="Previous week">←</button><div><span class="eyebrow">Selected week</span><strong>${esc(label)}</strong></div><button type="button" class="iconbtn" data-action="plan-next" aria-label="Next week">→</button></div>`;
}
function weekToolbarHTML(){
 return `<div class="week-toolbar"><div class="actions plan-week-actions" role="group" aria-label="Plan shortcuts">${(panels.plan==='meals'?planDay!==dateKey():planStart!==weekStart(dateKey()))?'<button type="button" class="btn secondary" data-action="plan-today">Today</button>':''}<button type="button" class="btn secondary" data-action="next-week">Upcoming week</button>${panels.plan==='meals'?weeklyTaskButton():''}${panels.plan==='meals'?`<button type="button" class="btn secondary" data-action="weekly-import">${icon('download')} Import weekly plan</button>`:''}</div></div>`;
}
function groceryHTML(){const list=groceryList(state,planStart),checked=state.groceryChecks[planStart]||[],rows=indexedFilter(list.items,listQueries.groceries).filter(({item})=>groceryMatches(item,groceryFilter,checked)),p=pageOf(rows,listPages.groceries,10);listPages.groceries=p.page;return `<section class="card grocery-card"><div class="card-head"><div><h2>Grocery list</h2><span class="small muted">${list.mealCount} planned meals · ${list.items.filter(i=>!i.inPantry&&!checked.includes(i.key)).length} items to buy</span></div><div class="actions"><button class="btn secondary" data-action="pantry">Pantry</button><button class="btn soft" data-action="copy-groceries">${icon('copy')} Copy list</button></div></div><div class="filter-row" role="group" aria-label="Grocery filter">${[['buy','To buy'],['all','All items'],['checked','Checked']].map(([id,label])=>`<button data-action="grocery-filter" data-filter="${id}" aria-pressed="${groceryFilter===id}" class="${groceryFilter===id?'active':''}">${label}</button>`).join('')}</div>${searchList('groceries','Find a grocery item')}${p.items.length?`<div class="grocery-grid">${p.items.map(({item,index:i})=>`<div class="grocery-item ${checked.includes(item.key)?'grocery-done':''}"><label class="check grocery-main"><input type="checkbox" data-grocery-index="${i}" ${checked.includes(item.key)?'checked':''}><span class="grocery-copy"><strong>${esc(item.name)}</strong><span class="small muted grocery-amount">${item.amount===null?'Amount not specified':fmt(item.amount)+(item.unit?' '+esc(item.unit):'')+' planned'}</span></span>${item.inPantry?'<span class="pill pantry-badge">In pantry</span>':''}</label><details class="small muted grocery-details"><summary>Portions & pantry</summary><label class="check small"><input type="checkbox" data-pantry-index="${i}" ${item.inPantry?'checked':''}> Already in pantry</label><p>${item.descriptions.map(esc).join(' / ')}</p><p>${item.sources.map(x=>`${esc(pretty(x.date))}: ${esc(x.meal)}`).join('<br>')}</p></details></div>`).join('')}</div>`:`<div class="empty">${list.items.length?'No items match this view. Try All items or clear your search.':'Add meals to this week’s plan to build your list.'}</div>`}${pageControls(p,'groceries')}<details class="small muted list-help"><summary>How quantities are combined</summary><p>Matching food names and compatible units are added together. Review unclear portions. Pantry items are omitted from the copied list.</p></details></section>`;}
function planFuelGuideHTML(date){const guide=plannedFuelCheckpoints(state,date),point=guide.points.find(p=>p.time===planFuelTime)||guide.points[0],number=n=>Number(n).toLocaleString(undefined,{maximumFractionDigits:1}),rangeNumber=n=>Number(n).toLocaleString(undefined,{maximumFractionDigits:2}),labels={calories:'Calories',protein:'Protein',carbs:'Carbs',fat:'Fat'},shortTime=t=>{const hour=Number(t.slice(0,2));return `${hour>12?hour-12:hour}${hour<12?'am':'pm'}`;};return `<section class="plan-fuel-guide" aria-label="Planned nutrition checkpoints"><div class="plan-fuel-heading"><h3>Fuel goals by time</h3><span class="small muted">Planned totals · ±10% range</span></div><div class="plan-fuel-times" role="group" aria-label="Choose a nutrition checkpoint">${guide.points.map(p=>`<button type="button" id="plan-fuel-${p.time.replace(':','')}" class="plan-fuel-time ${p.time===point.time?'active':''}" data-action="plan-fuel-time" data-time="${p.time}" aria-pressed="${p.time===point.time}" aria-label="By ${time(p.time)}: ${p.metCount} of 4 planned targets in range"><span>${shortTime(p.time)}</span><span class="plan-fuel-mini" aria-hidden="true"><i style="width:${p.metCount*25}%"></i></span></button>`).join('')}</div><div class="plan-fuel-caption"><strong>By ${time(point.time)}</strong><span>${esc(point.label)} · ${point.mealCount} planned meal${point.mealCount===1?'':'s'}</span></div><div class="plan-fuel-macros">${NUTRIENTS.map(k=>{const n=point.nutrients[k],unit=k==='calories'?'kcal':'g';return `<div class="plan-fuel-macro ${k}"><span>${labels[k]}</span><strong>${number(point.planned[k])}<small> / ${number(point.targets[k])} ${unit}</small></strong><div class="plan-fuel-track" aria-hidden="true"><i style="width:${n.upper>0?Math.min(100,n.actual/n.upper*100):n.actual>0?100:0}%"></i><b></b></div><small class="muted">Range ${rangeNumber(n.lower)}–${rangeNumber(n.upper)} ${unit}</small><small class="plan-fuel-result ${n.status}">${!point.mealCount?'No meals planned yet':n.met?'✓ In range':n.status==='below'?rangeNumber(n.remaining)+' '+unit+' to range':rangeNumber(n.over)+' '+unit+' above range'}</small></div>`;}).join('')}</div><p class="plan-fuel-help">Tap a time. Totals include non-skipped planned meals up to that time.${guide.untimedCount?' '+guide.untimedCount+' untimed meals excluded.':''} Goals follow your saved ${guide.profileType==='bjj'?'BJJ':'Non-BJJ'} profile.</p></section>`;}
function planDailyTotalsHTML(t,g){return `<section class="plan-daily-totals" aria-label="Daily plan"><h3>Daily plan</h3>${macroHTML(t,g,'Planned')}</section>`;}
function planHTML(){const days=range(planStart,'week'),p=state.plans[planDay],t=plannedMealTotals(state,planDay)||totals(),g=target(planDay),top=sectionNav('plan')+weekToolbarHTML();if(panels.plan==='groceries')return top+groceryHTML();if(panels.plan==='training')return top+`<section class="card"><div class="card-head"><div><h2>Weekly training</h2><span class="small muted">Your recurring schedule selects daily nutrition goals.</span></div><button class="btn" data-action="training-schedule">${icon('edit')} Edit schedule</button></div>${days.map(k=>`<div class="schedule-row"><b>${dateObj(k).toLocaleDateString(undefined,{weekday:'short'})}<small>${dateObj(k).getDate()}</small></b><span>${esc(sessionsFor(k,state.weeklyTraining).map(x=>x.title+(x.time?' · '+time(x.time):'')).join(' / ')||'No sessions / rest')}</span><span class="pill">${target(k).type==='bjj'?'BJJ goals':'Non-BJJ'}</span></div>`).join('')}<div class="actions" style="margin-top:18px"><button class="btn secondary" data-action="nav" data-view="settings" data-panel="goals">Nutrition goal settings</button></div></section>`;
if(isMaterialHealth())return materialPlanHTML(days,p,t,g);
return top+`<div class="week-strip">${days.map(k=>`<button class="daybtn ${k===planDay?'active':''}" data-action="plan-day" data-date="${k}" ${k===planDay?'aria-current="date"':''}><span class="small">${dateObj(k).toLocaleDateString(undefined,{weekday:'short'})}</span><strong>${dateObj(k).getDate()}</strong><span class="mini">${dayType(k,state.weeklyTraining).includes('BJJ')?'BJJ':dayType(k,state.weeklyTraining).toUpperCase()}</span><div class="mini">${state.plans[k]?.meals.length||0} meals</div></button>`).join('')}</div><section class="card"><div class="card-head"><div><h2>${pretty(planDay)}</h2>${nutritionLabel(g)}</div><div class="actions"><button class="btn secondary" data-action="plan-coach">${icon('chat')} Plan with ChatGPT</button><button class="btn" data-action="add-plan">${icon('plus')} Add food</button>${scanBarcodeButton()}</div></div>${planDailyTotalsHTML(t,g)}${planFuelGuideHTML(planDay)}${mealsHTML(p?.meals||[],true,planDay)}${comparisonHTML(planDay)}${p?.notes?`<details class="list-help"><summary>Plan notes</summary><p>${esc(p.notes)}</p></details>`:''}${p?.meals.length?'<button class="text-button" data-action="edit-plan-day">Manage this day’s meals</button>':''}<span class="small muted block-note">Planned food counts as eaten only after you log it.</span></section>`;}
function usualFoodControlsHTML(){return `<div class="usual-food-controls" role="group" aria-label="Filter and sort usual foods"><label class="field">Meal type<select id="usual-category">${[['all','All meal types'],...USUAL_FOOD_CATEGORIES,['uncategorized','Uncategorized']].map(([key,label])=>`<option value="${key}" ${usualView.category===key?'selected':''}>${label}</option>`).join('')}</select></label><label class="field">Sort by<select id="usual-sort">${[['name','Name'],['calories','Calories'],['protein','Protein'],['carbs','Carbs'],['fat','Fat']].map(([key,label])=>`<option value="${key}" ${usualView.sort===key?'selected':''}>${label}</option>`).join('')}</select></label><label class="field">Order<select id="usual-direction"><option value="asc" ${usualView.direction==='asc'?'selected':''}>${usualView.sort==='name'?'A–Z':'Low to high'}</option><option value="desc" ${usualView.direction==='desc'?'selected':''}>${usualView.sort==='name'?'Z–A':'High to low'}</option></select></label><p class="small muted">Nutrition sorting compares the calories or grams in each food’s saved serving.</p></div>`;}
function savedFoodRows(items,query=''){return indexedFilter(items,query).sort(({item:a},{item:b})=>a.name.localeCompare(b.name,undefined,{sensitivity:'base'}));}
function libraryNutritionHTML(m){if(!isMaterialHealth())return mealMacrosHTML(m);return `<div class="mh-library-macros" aria-label="Nutrition per serving">${[['calories','Calories','kcal'],['protein','Protein','g'],['carbs','Carbs','g'],['fat','Fat','g']].map(([key,label,unit])=>`<div class="mh-library-macro mh-library-${key}"><span>${label}</span><strong>${fmt(m[key])}<small> ${unit}</small></strong></div>`).join('')}</div>`;}
function savedFoodsHTML(){
 const items=state.savedFoods,p=pageOf(savedFoodRows(items,listQueries.foods),listPages.foods,10);listPages.foods=p.page;
 return sectionNav('foods')+`<section class="card mh-food-library"><div class="card-head"><div><h2>Saved foods</h2><p class="small muted">${items.length} saved · Separate from your usual foods</p></div><div class="actions"><button class="btn secondary" data-action="find-food">${icon('search')} Find food</button>${scanBarcodeButton()}<button class="btn" data-action="new-saved-food">${icon('plus')} Add food</button></div></div><p class="small muted">Add a food yourself or save one from search or barcode lookup. Use saved foods again without an online lookup.</p>${searchList('foods','Search saved foods')}${p.items.length?p.items.map(({item:m,index:i})=>swipeSurface(`<h3>${esc(m.name)}</h3><p class="small muted">${esc(m.portion)}</p>${libraryNutritionHTML(m)}${sourceInfoHTML(m)}<div class="actions"><button class="btn soft" data-action="use-library" data-kind="saved" data-index="${i}" data-destination="plan">Add to plan</button><button class="btn secondary" data-action="use-library" data-kind="saved" data-index="${i}" data-destination="actual">Log as eaten</button><button class="btn secondary" data-action="move-to-usual" data-kind="saved" data-index="${i}">Move to Usual</button></div>`,[{kind:'edit',icon:'edit',label:'Edit',attrs:`data-action="edit-library" data-kind="saved" data-index="${i}"`},{kind:'delete',icon:'trash',label:'Remove',attrs:`data-action="delete-library" data-kind="saved" data-index="${i}"`}],m.name,'saved-food-swipe','saved-food-row')).join(''):`<div class="empty">${items.length?'No saved foods match.':'No saved foods yet. Add a food or find one by name or barcode.'}</div>`}${pageControls(p,'foods')}</section>`;
}
function foodsHTML(){if(panels.foods==='saved')return savedFoodsHTML();const recipes=panels.foods==='recipes',items=recipes?state.recipes:state.usualFoods,p=pageOf(recipes?indexedFilter(items,listQueries.foods):usualFoodRows(items,listQueries.foods,usualView),listPages.foods,10);listPages.foods=p.page;return sectionNav('foods')+`<section class="card mh-food-library"><div class="card-head"><div><h2>${recipes?'Recipe library':'Your usual foods'}</h2><span class="small muted">${items.length} saved</span></div><div class="actions">${!recipes?'<button class="btn secondary" data-action="meal-import" data-destination="usual">AI import</button>':''}<button class="btn secondary" data-action="find-food">${icon('search')} Find food</button>${scanBarcodeButton()}<button class="btn" data-action="${recipes?'new-recipe':'new-usual'}">${icon('plus')} ${recipes?'Add recipe':'Add food'}</button></div></div>${searchList('foods',recipes?'Find a recipe':'Find a saved food')}${!recipes?usualFoodControlsHTML():''}${p.items.length?p.items.map(({item:m,index:i})=>{const serving=recipes?{...m,portion:m.ingredients.map(x=>`${fmt(x.amount/m.servings)} ${x.unit} ${x.name}`).join(', '),...Object.fromEntries(NUTRIENTS.map(k=>[k,m[k]/m.servings]))}:m;return swipeRecord(`<h3>${esc(m.name)}</h3>${!recipes?`<span class="pill usual-category" data-meal-type="${esc(m.category||'uncategorized')}">${USUAL_FOOD_CATEGORIES.find(([key])=>key===m.category)?.[1]||'Uncategorized'}</span>`:''}${libraryNutritionHTML(serving)}<details class="meal-details"><summary>${recipes?fmt(m.servings)+' servings · ingredients':'Portion & source'}</summary><p>${esc(serving.portion)}</p>${sourceInfoHTML(serving)}</details><div class="actions"><button class="btn soft" data-action="use-library" data-kind="${recipes?'recipe':'usual'}" data-index="${i}" data-destination="plan">Add to plan</button><button class="btn secondary" data-action="use-library" data-kind="${recipes?'recipe':'usual'}" data-index="${i}" data-destination="actual">Log as eaten</button>${!recipes?`<button class="btn secondary" data-action="archive-usual" data-index="${i}">Move to Saved</button>`:`<button class="btn secondary" data-action="move-to-usual" data-kind="recipe" data-index="${i}">Move to Usual</button>`}</div>`,[{kind:'edit',icon:'edit',label:'Edit',attrs:`data-action="edit-library" data-kind="${recipes?'recipe':'usual'}" data-index="${i}"`},{kind:'delete',icon:'trash',label:'Delete',attrs:`data-action="delete-library" data-kind="${recipes?'recipe':'usual'}" data-index="${i}"`}],m.name);}).join(''):`<div class="empty">${items.length?'No matches. Try another category or clear your search.':recipes?'Save a recipe with its ingredients and batch nutrition.':'Save foods you use often for quick logging.'}</div>`}${pageControls(p,'foods')}</section>`;}
function trendsPeriodHTML(){return `<div class="period-toolbar"><span class="small muted">${pretty(range(selected,period)[0])} – ${pretty(range(selected,period).at(-1))}</span><div class="filter-row" role="group" aria-label="Report period">${['day','week','month'].map(x=>`<button aria-pressed="${period===x}" class="${period===x?'active':''}" data-action="period" data-period="${x}">${x[0].toUpperCase()+x.slice(1)}</button>`).join('')}</div></div>`;}
function exerciseTrendsHTML(analytics){
 const {totals,steps,categories,days}=analytics,plural=(n,word)=>n===1?word:word+'s';
 const metric=(label,value,sub='')=>`<div class="mini-metric"><span>${label}</span><strong>${value}</strong>${sub?`<small>${sub}</small>`:''}</div>`;
 const categoryNames={BJJ:'BJJ',Weights:'Lifting',Walk:'Walking',Other:'Other'};
 const maxMinutes=Math.max(1,...categories.flatMap(x=>[x.planned.minutes??0,x.logged.minutes??0]));
 const fill=(value,max,kind)=>`<div class="exercise-trend-track" aria-hidden="true"><i class="${kind}" style="width:${(Math.min(1,(value??0)/max)*100).toFixed(2)}%"></i></div>`;
 const categoryMetric=(name,entry,kind)=>`<div class="exercise-trend-pair"><span>${name}</span>${fill(entry.minutes,maxMinutes,kind)}<strong>${entry.minutes===null?'—':fmt(entry.minutes)+' min'}</strong></div>`;
 const planStatuses={logged:'Logged from plan',notLogged:'Not logged',upcoming:'Upcoming'};
 const logStatuses={fromPlan:'Logged from plan',extra:'Extra exercise',unmatched:'No confirmed plan match'};
 const sessionLine=(x,label)=>`<li><strong>${esc(x.title)}</strong><small>${esc([label,x.startTime?time(x.startTime):'',x.durationMinutes===null?'Duration unknown':fmt(x.durationMinutes)+' min'].filter(Boolean).join(' · '))}</small></li>`;
 const dayDetails=x=>{
  const pending=x.planned.filter(p=>p.status!=='logged'),sessionCount=x.logged.length;
  const label=dateObj(x.date).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
  return `<details class="exercise-trend-day" ${days.length===1?'open':''}><summary><strong>${esc(label)}</strong><span>${sessionCount} logged</span><span>${x.steps===null?'No steps logged':fmt(x.steps)+' steps'}</span>${fill(x.steps,Math.max(1,steps.peak??0),'steps')}</summary><div class="exercise-trend-day-body">
   ${x.logged.length||pending.length?`<ul>${x.logged.map(y=>sessionLine(y,logStatuses[y.classification])).join('')}${pending.map(y=>sessionLine(y,planStatuses[y.status])).join('')}</ul>`:'<p class="small muted">No workouts scheduled or logged.</p>'}
   <button type="button" class="text-button" data-action="open-exercise-day" data-date="${x.date}">Open this day’s Exercise</button></div></details>`;
 };
 return `<div class="exercise-trends">
 <section class="card exercise-trend-panel" aria-labelledby="exercise-totals-heading">
  <div class="card-head"><h2 id="exercise-totals-heading">Training at a glance</h2></div>
  <div class="exercise-trend-metrics">
   ${metric('Logged sessions',fmt(totals.logged.sessions),`${fmt(totals.daysWithExercise)} active ${plural(totals.daysWithExercise,'day')}`)}
   ${metric('Minutes logged',fmt(totals.logged.minutes),totals.logged.unknownDuration?`${totals.logged.unknownDuration} with no duration`:'')}
   ${metric('Scheduled',fmt(totals.planned.sessions),totals.planned.minutes===null?'':fmt(totals.planned.minutes)+' min planned')}
   ${metric('Logged from plan',fmt(totals.fromPlan))}
   ${metric('Extra workouts',fmt(totals.extra))}
   ${metric('Not logged',fmt(totals.notLogged),totals.upcoming?fmt(totals.upcoming)+' upcoming':'')}
  </div>
  <p class="small muted">${totals.unmatched?`${totals.unmatched} logged ${plural(totals.unmatched,'session')} could not be matched to the plan. `:''}“Not logged” means no linked entry, not necessarily a missed workout. Extra workouts are logged outside the plan.</p>
 </section>
 <section class="card exercise-trend-panel" aria-labelledby="exercise-categories-heading">
  <div class="card-head"><h2 id="exercise-categories-heading">By activity</h2></div>
  <div class="exercise-trend-categories">${categories.map(x=>`<div class="exercise-trend-category" data-exercise-category="${x.type}"><h3>${categoryNames[x.type]}</h3>${categoryMetric('Planned',x.planned,'planned')}${categoryMetric('Logged',x.logged,'logged')}<p class="small muted">${x.planned.sessions} scheduled · ${x.logged.sessions} logged · ${x.extra} extra</p></div>`).join('')}</div>
  <p class="small muted">Minutes use known durations only. Logged minutes include extra workouts.</p>
 </section>
 <section class="card exercise-trend-panel" aria-labelledby="exercise-steps-heading">
  <div class="card-head"><h2 id="exercise-steps-heading">Steps</h2></div>
  <div class="exercise-trend-metrics exercise-step-metrics">${metric('Total steps',fmt(steps.total))}${metric('Average / recorded day',fmt(steps.average))}${metric('Days recorded',`${steps.daysRecorded}<small> / ${days.length}</small>`)}${metric('Highest day',fmt(steps.peak))}</div>
  <p class="small muted">Blank days are excluded from the average. An entered zero counts.</p>
 </section>
 <section class="card exercise-trend-panel" aria-labelledby="exercise-days-heading">
  <div class="card-head"><h2 id="exercise-days-heading">Activity by date</h2></div>
  <div class="exercise-trend-days">${[...days].reverse().map(dayDetails).join('')}</div>
 </section>
 </div>`;
}
function insightsHTML(){const top=sectionNav('insights')+trendsPeriodHTML();if(panels.insights==='exercise')return top+exerciseTrendsHTML(exerciseAnalytics(state,selected,period));const r=report(state,selected,period);if(isMaterialHealth()&&panels.insights==='summary')return materialTrendsHTML();if(panels.insights==='nutrition')return top+`<div class="review-overview"><div class="mini-metric"><span>Complete-day calories</span><strong>${fmt(r.averages.caloriesOnCompleteDays)}<small> kcal</small></strong></div><div class="mini-metric"><span>Complete-day protein</span><strong>${fmt(r.averages.proteinOnCompleteDays)}<small> g</small></strong></div><div class="mini-metric"><span>Complete-day carbs</span><strong>${fmt(r.averages.carbsOnCompleteDays)}<small> g</small></strong></div></div>`+nutritionReportHTML(r);if(panels.insights==='weight'){const current=weightTrend(state,selected),previous=weightTrend(state,addDays(selected,-7)),change=current.average!=null&&previous.average!=null?Math.round((current.average-previous.average)*10)/10:null;return top+`<div class="review-overview"><div class="mini-metric"><span>Last 7 days · ${current.count} weights</span><strong>${fmt(current.average)}<small> lb</small></strong></div><div class="mini-metric"><span>Previous 7 · ${previous.count} weights</span><strong>${fmt(previous.average)}<small> lb</small></strong></div><div class="mini-metric"><span>Average change</span><strong>${change>0?'+':''}${fmt(change)}<small> lb</small></strong></div></div>`+weightTrendHTML(selected);}if(panels.insights==='history'){const page=pageOf(range(selected,period).reverse(),listPages.history,10);listPages.history=page.page;return top+`<section class="card"><div class="card-head"><h2>Daily history</h2><button class="btn secondary" data-action="copy-review">${icon('copy')} Copy ${period} review</button></div>${page.items.map(k=>{const x=state.days[k],t=totals(x?.meals);return `<button class="history-row" data-action="open-day" data-date="${k}"><span><strong>${pretty(k)}</strong><small>${esc(x?.type||dayType(k,state.weeklyTraining))} · ${!x?'No entry':x.complete?'Complete log':'Partial log'}</small></span><span><b>${x?.meals.length||x?.complete?fmt(t.calories)+' kcal':'—'}</b><small>${energyHistoryText(x)}</small></span>${icon('arrow')}</button>`;}).join('')}${pageControls(page,'history')}<p class="small muted">Open a date to see its food, metrics and training. Energy is morning / afternoon / evening, out of 10; older workout ratings are labeled separately.</p></section>`;}
return top+`<div class="trends-summary-stack"><div class="review-overview"><div class="mini-metric"><span>Complete food logs</span><strong>${r.completedFoodLogs}<small> / ${range(selected,period).length}</small></strong></div><div class="mini-metric"><span>Average energy</span><strong>${fmt(r.averages.energy)}<small> /10</small></strong></div><div class="mini-metric"><span>Average sleep</span><strong>${fmt(r.averages.sleepHours)}<small> h</small></strong></div></div>${weeklyReviewHTML(selected)}<div class="destination-grid">${routeButton('insights','nutrition','Nutrition attainment','food','Compare complete logs with date-specific goals')}${routeButton('insights','weight','Weight trend','weight','Rolling averages and individual weigh-ins')}${routeButton('insights','history','Daily history','calendar','Open any logged date')}${routeButton('coach','review','Review with ChatGPT','chat',`Copy context for this ${period}`)}</div><details class="card compact-disclosure"><summary>Last 7 days · average daily energy</summary><div class="chart">${Array.from({length:7},(_,i)=>addDays(selected,i-6)).map(k=>{const e=dailyEnergyAverage(state.days[k]);return `<div class="bar-item"><div class="bar" style="height:${e?e*10:1}%;background:${e>=6?'var(--green)':'var(--coral)'}"><span>${e??'—'}</span></div><small>${dateObj(k).toLocaleDateString(undefined,{weekday:'short'})}</small></div>`;}).join('')}</div><p class="small muted">Energy averages use available morning, afternoon and evening ratings; blank days are unknown. Legacy workout ratings are excluded. Recovery comparisons show patterns, not causes.</p></details></div>`;}
function refreshCoachPrompt(){if(coachMode==='review'){const nextPeriod=$('#review-period').value,nextDate=$('#review-date').value;if(!['day','week','month'].includes(nextPeriod)||!validDate(nextDate))throw Error('Choose a valid review date and period.');period=nextPeriod;selected=nextDate;coachPrompt=reviewPrompt(state,selected,period);}else if(coachMode==='plan'){planStart=normalizedWeek($('#coach-week').value);coachPrompt=planPrompt(state,planStart);}else throw Error('Choose Review or Plan to generate a prompt.');coachPrompts[coachMode]=coachPrompt;return coachPrompt;}
function coachConnectCard(){const ready=Boolean(readConnection());return `<section class="card focus-card"><div class="card-head"><h2>Connected ChatGPT</h2><button class="text-button" data-action="nav" data-view="settings" data-panel="connections">${ready?'Connection settings':'Set up in Connections'}</button></div><p class="small muted">Optional private connection. Nothing is shared unless you request it.</p>${ready&&coachMode!=='review'?`<div class="actions">${coachMode==='import'?'':'<button class="btn secondary" data-action="coach-share">Preview and share</button>'}<button class="btn secondary" data-action="coach-fetch">Get ChatGPT draft</button><button class="text-button" data-action="coach-demo">Send a sample request</button><a class="text-button" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Open ChatGPT</a></div>`:''}</section>`;}
const reviewTaskInstruction='When the private @Fuel & Flow plugin sends review.requested, use get_review_request with the exact event requestId. Use only that request to write a concise results review and return it with stage_review_result and the same requestId. Do not change my diary, plans, or settings. Label samples as fictional.';
function reviewFormHTML(){
 const ready=!!readConnection();
 const connectionStatus=ready
  ? '<span class="review-connection-status is-connected"><span aria-hidden="true" class="review-connection-dot"></span>Connected</span>'
  : '<a class="review-connection-status is-disconnected" href="#settings/connections"><span aria-hidden="true" class="review-connection-dot"></span>Connect</a>';
 return `<section class="card focus-card"><div class="card-head review-card-head"><h2>Review your results</h2>${connectionStatus}</div><div class="fields"><label class="field">Review period<select id="review-period">${Object.entries(reviewPeriods).map(([value,label])=>`<option value="${value}" ${period===value?'selected':''}>${label}</option>`).join('')}</select></label><label class="field">Date in period<input type="date" id="review-date" value="${esc(selected)}" max="${dateKey()}" required></label></div>
 <p class="small muted" id="review-range"></p>${ready?`<p class="small muted">Requesting a review shares only the selected period’s nutrition, training, and check-in metrics with your connected ChatGPT workspace. No names, journal notes, or meal titles are sent. Use an approved private workspace for your logs.</p><div class="actions"><button class="btn" data-action="connected-review">${icon('bolt')} Get ChatGPT review</button><button class="text-button" data-action="connected-review-sample">Try a sample</button></div>
 <div id="connected-review-progress" class="review-progress" role="progressbar" aria-label="Review request in progress" hidden></div><p class="small" id="connected-review-status" role="status">Checking your connection…</p><div class="actions"><button class="text-button" id="connected-review-refresh" type="button" data-action="connected-review-refresh" hidden>Check for review</button><button class="btn secondary" id="connected-review-cancel" type="button" data-action="connected-review-cancel" hidden>Cancel review</button><button class="btn secondary" id="connected-review-clear" type="button" aria-label="Clear completed review" data-action="connected-review-clear" hidden>Clear</button></div><div id="connected-review-output"></div>
 `:`<p class="small muted">Set up your private ChatGPT connection to get a review here.</p>`}
 <details class="form-group" ${coachPrompt?'open':''}><summary>Use a prompt manually</summary><div class="actions">${ready?'<button class="btn secondary" data-action="coach-share">Preview and share full prompt</button>':''}<button class="btn secondary" data-action="generate">${icon('bolt')} Generate prompt</button>${coachPrompt?'<button class="btn soft" data-action="copy-prompt">'+icon('copy')+' Copy prompt</button>':''}</div>${coachPrompt?`<textarea id="prompt-output" aria-label="Generated review prompt" class="prompt-box" readonly>${esc(coachPrompt)}</textarea>`:''}</details></section>`;
}
function setReviewRange(){
 const node=$('#review-range');
 if(!node)return;
 try{
  const r=reviewWindow($('#review-period').value,$('#review-date').value);
  node.textContent=r.from===r.to?pretty(r.from):pretty(r.from)+' to '+pretty(r.to);
  period=r.period;selected=r.date;
 }catch{node.textContent='Choose a date to see the review range.';}
}
function reviewFeedback(text,{busy=false,retry=false}={}){
 const status=$('#connected-review-status'),progress=$('#connected-review-progress'),refresh=$('#connected-review-refresh');
 if(status&&status.textContent!==text)status.textContent=text;
 if(progress)progress.hidden=!busy;
 if(refresh)refresh.hidden=!retry;
}
function setReviewActions(info={}){
 const review=info.review;
 for(const [action,selected,supported] of [['cancel',review&&!review.result,info.canCancel],['clear',review?.result,info.canClear]]){
  const button=$('#connected-review-'+action);
  if(!button)continue;
  button.hidden=!selected;
  button.dataset.requestId=selected?review.requestId:'';
  button.dataset.supported=supported===true?'yes':'no';
  button.disabled=reviewFlight;
 }
}
function reviewStatus(info,{timedOut=false}={}){
 const out=$('#connected-review-output');
 if(!out)return;
 const review=info.review;
 setReviewActions(info);
 if(!review){
  reviewFeedback(info.automatic?'Automatic reviews are ready.':'Automatic reviews are not connected. You can still request a review and ask the plugin to return it.');
  if(out.innerHTML)out.replaceChildren();
  return;
 }
 const dates=review.from===review.to?pretty(review.from):pretty(review.from)+' to '+pretty(review.to);
 const label=(review.sample?'Sample · ':'')+(reviewPeriods[review.period]||'Results')+' review · '+dates;
 if(review.result){
  reviewFeedback('Review received.');
  out.innerHTML=`<article class="review-response"><h3>${esc(label)}</h3><div class="review-response-text">${esc(review.result)}</div></article>`;
 }else{
  const manual=review.delivery==='manual';
  const message=manual?'Request ready. In ChatGPT, ask @Fuel & Flow to read the latest review request and send the result back.'
   :timedOut?'Still waiting. Automatic checks paused; check again when you’re ready.'
   :review.delivery==='accepted'?'ChatGPT is preparing your review…':'Sending the review request…';
  reviewFeedback(message,{busy:!manual&&!timedOut,retry:timedOut});
  const key=`${review.requestId}:${label}:${manual}`;
  if(out.dataset.pending!==key||!out.firstElementChild){
   out.dataset.pending=key;
   out.innerHTML=`<p class="small muted">${esc(label)}</p>${manual?'<a class="btn secondary" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Open ChatGPT</a>':''}`;
  }
 }
}
function stopReviewPoll(){clearTimeout(reviewPoll);reviewPoll=null;reviewEpoch++;}
function pollReviews(wait=0,tries=0){
 clearTimeout(reviewPoll);
 const mark=reviewEpoch;
 reviewPoll=setTimeout(async()=>{
  const connection=readConnection();
  if(view!=='coach'||coachMode!=='review'||!connection||!$('#connected-review-status')||reviewFlight)return;
  try{
   const info=await coachReviewRequest(connection,'GET');
   if(mark!==reviewEpoch||view!=='coach'||coachMode!=='review')return;
   reviewStatus(info,{timedOut:tries>=55});
   if(info.review&&!info.review.result&&tries<55)pollReviews(tries<12?2500:5500,tries+1);
  }catch(err){if(mark===reviewEpoch)reviewFeedback(err.message,{retry:true});}
 },wait);
}
function setReviewFlight(busy){
 reviewFlight=busy;
 for(const b of document.querySelectorAll('[data-action="connected-review"],[data-action="connected-review-sample"],[data-action="connected-review-cancel"],[data-action="connected-review-clear"]'))b.disabled=busy;
}
async function removeConnectedReview(button,completed){
 const connection=readConnection(),{requestId,supported}=button.dataset;
 if(!connection||!requestId||reviewFlight)return;
 if(supported!=='yes'){
  toast('Update your Fuel & Flow coach Worker to '+(completed?'clear':'cancel')+' this review.');
  return;
 }
 stopReviewPoll();const mark=reviewEpoch;
 setReviewFlight(true);
 reviewFeedback(completed?'Clearing the review…':'Cancelling the review…');
 let checkAgain=false;
 try{
  const removed=await (completed?clearCoachReview:cancelCoachReview)(connection,requestId);
  if(mark!==reviewEpoch)return;
  setReviewActions();
  $('#connected-review-output')?.replaceChildren();
  if(removed)reviewFeedback((completed?'Review cleared. ':'Review cancelled. ')+'Your logs and plans are unchanged.');
  else{
   toast(completed?'That completed review is no longer available.':'That review is no longer pending.');
   reviewFeedback('Checking for your review…');
   checkAgain=true;
  }
 }catch(err){
  if(mark===reviewEpoch)reviewFeedback(err.message,{retry:true});
 }finally{
  setReviewFlight(false);
  if((checkAgain||mark!==reviewEpoch)&&view==='coach'&&coachMode==='review')pollReviews();
 }
}
async function requestConnectedReview(button,sample){
 const connection=readConnection();
 if(!connection||reviewFlight)return;
 const payload=connectedReview(state,$('#review-period').value,$('#review-date').value,{sample});
 stopReviewPoll();const mark=reviewEpoch;
 setReviewFlight(true);
 setReviewActions();
 reviewFeedback('Saving the review request…',{busy:true});
 $('#connected-review-output')?.replaceChildren();
 try{
  await coachReviewRequest(connection,'PUT',payload);
  if(mark===reviewEpoch)pollReviews();
 }catch(err){if(mark===reviewEpoch)reviewFeedback(err.message,{retry:true});}
 finally{
  setReviewFlight(false);
  if(mark!==reviewEpoch&&view==='coach'&&coachMode==='review')pollReviews();
 }
}
let weeklyTimer,weeklyBusy=false,weeklyText='',weeklyLastBody='';
function weeklyTaskLinkHTML(){
 const current=readWeeklyTaskLink(),value=prefilledWeeklyTask||current;
 return `<section class="card" aria-labelledby="weekly-manual-heading"><div class="card-head"><h2 id="weekly-manual-heading">Manual weekly run</h2>${current?weeklyTaskButton():''}</div><p class="small muted">If Sunday’s plan didn’t run, open its task in ChatGPT and choose <strong>More task actions → Run now</strong>. This does not change the schedule. Check delivery separately to fetch a plan that was already queued.</p><details class="form-group" ${!current||prefilledWeeklyTask?'open':''}><summary>${current?'Change the task link':'Add a task shortcut'}</summary><form id="weekly-task-link-form"><label class="field">ChatGPT scheduled task link<input name="url" type="url" value="${esc(value)}" placeholder="https://chatgpt.com/scheduled/automation/…"></label><p class="small muted">Saved on this device only. Leave blank and save to remove.</p><p class="small" id="weekly-task-link-status" role="status"></p><button class="btn secondary" type="submit">Save task shortcut</button></form></details></section>`;
}
function weeklyTaskButton(){
 const url=readWeeklyTaskLink();
 return url?`<a class="btn secondary" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open weekly task</a>`:'';
}
function bindWeeklyTaskLink(){
 const f=$('#weekly-task-link-form');if(!f)return;
 f.onsubmit=e=>{e.preventDefault();try{const value=new FormData(f).get('url'),saved=saveWeeklyTaskLink(value);prefilledWeeklyTask='';render();toast(saved?'Weekly task shortcut saved.':'Weekly task shortcut removed.');}catch{$('#weekly-task-link-status').textContent='Paste the link to a single task from ChatGPT Scheduled.';}};
}
function weeklySharingHTML(){
 const saved=readWeeklyConsent(), connection=readConnection(), on=saved?.url===connection?.url&&!!saved&&!saved.revoking;
 const status=weeklyText||(saved?.revoking?'Off here. Waiting to remove the Worker copy.':on?(saved.syncedAt?'Last synced: '+new Date(saved.syncedAt).toLocaleString():'Waiting for first sync.'):connection?'Off by default.':'Save the ChatGPT connection above to start.');
 return `<section class="card focus-card"><div class="card-head"><h2>Share weekly summary with Ben</h2><span class="pill">${on?'On':'Off'}</span></div>
 <p class="small muted">Uses your logged food and drinks (names, portions, times and macros), weigh-ins, energy ratings and exercise to help adjust next week’s meal plan. No journal notes or full backups. Sharing alone is read-only. Automatic meal-plan delivery is a separate opt-in below.</p>
 <p class="small muted">Syncs when this app is open and online. Your private Worker keeps one rolling snapshot (this week and last week), expires it after 8 days without a sync, and lets ChatGPT read only the most recent Sunday-ending week. Turning this off clears the Worker copy when online, not past ChatGPT messages.</p>
 <p id="weekly-status" class="small" role="status">${esc(status)}</p>
 <div class="actions"><button type="button" class="btn ${on?'secondary':''}" id="weekly-toggle" ${connection?'':'disabled'}>${saved?.revoking?'Retry removing shared data':on?'Turn off & clear':'Turn on weekly sharing'}</button>${on?'<button type="button" class="btn secondary" id="weekly-sync">Sync now</button>':''}</div>
 ${on?`<details class="form-group" ${saved.autoPlan||saved.autoPlanOffPending?'open':''}><summary>Sunday meal-plan delivery · ${saved.autoPlan?'On':'Off'}</summary><p class="small muted">When your Sunday task sends a plan, this device adds it when you open the app online. It fills only an untouched week; any existing plan or food log protects the whole week. It never marks food as eaten.</p><p class="small" id="auto-plan-status" role="status">${esc(autoPlanText||(saved.autoPlanOffPending?'Waiting to turn off on the Worker.':''))}</p><div class="actions"><button class="btn secondary" id="auto-plan-toggle" type="button">${saved.autoPlan?'Turn off delivery':saved.autoPlanOffPending?'Retry turning off':'Turn on delivery'}</button>${saved.autoPlan?'<button class="text-button" id="auto-plan-now" type="button">Check delivery now</button>':''}</div></details>`:''}</section>`;
}
function setWeeklyStatus(message){weeklyText=message;const status=$('#weekly-status');if(status)status.textContent=message;}
function queueWeeklySync(){
 clearTimeout(weeklyTimer);if(readWeeklyConsent())weeklyTimer=setTimeout(()=>void runWeeklySync(),1300);
}
function saveWeeklyConsent(value){if(value)localStorage.setItem(WEEKLY_KEY,JSON.stringify(value));else localStorage.removeItem(WEEKLY_KEY);}
function liveWeeklySnapshot(){
 if(!storageOK)throw Error('Local diary could not be saved. Weekly sync was skipped.');
 const raw=localStorage.getItem(KEY);
 return weeklySnapshot(raw?JSON.parse(raw):state);
}
async function runWeeklySync(action='sync',force=false){
 if(weeklyBusy){if(action==='sync'&&!force)queueWeeklySync();else setWeeklyStatus('A sync is in progress. Try again in a moment.');return;}
 const connection=readConnection(),saved=readWeeklyConsent();
 if(!connection||action!=='enable'&&saved?.url!==connection.url)return;
 if(saved?.revoking&&action==='sync')action='disable';
 if(action==='disable'&&!saved?.revoking)saveWeeklyConsent({...saved,revoking:true});
 if(navigator.onLine===false){setWeeklyStatus(action==='disable'?'Off here. Reopen online to remove the Worker copy.':'Offline. Weekly sharing will sync when online.');if(action==='disable'&&$('#weekly-toggle'))render();return;}
 weeklyBusy=true;
 try{
  if(action==='disable'){
   const r=await coachWeeklyRequest(connection,'DELETE');
   if(r.cleared!==true)throw Error('The connection did not confirm removal.');
   saveWeeklyConsent(null);weeklyLastBody='';setWeeklyStatus('Off. The shared weekly copy was removed.');if($('#weekly-toggle'))render();return;
  }
  const snapshot=liveWeeklySnapshot(),body=JSON.stringify(snapshot);
  if(action==='sync'&&!force&&body===weeklyLastBody&&Date.now()-Date.parse(saved.syncedAt)<6*3600000)return;
  const r=await coachWeeklyRequest(connection,'PUT',{action,snapshot,...(action==='sync'?{lease:saved.lease}:{})});
  if(r.code==='weekly-consent-revoked'){
   if(readWeeklyConsent()?.lease===saved.lease){saveWeeklyConsent(null);weeklyLastBody='';setWeeklyStatus('Sharing was turned off or moved to another device. To resume here, turn it on again.');if($('#weekly-toggle'))render();}
   return;
  }
  if(!r.weeklySharing||!Number.isFinite(Date.parse(r.syncedAt))||action==='enable'&&!WEEKLY_LEASE.test(r.lease||''))throw Error('The connection did not confirm the weekly sync.');
  if(action==='sync'&&readWeeklyConsent()?.lease!==saved.lease)return;
  saveWeeklyConsent({...(action==='sync'?readWeeklyConsent():{}),url:connection.url,lease:action==='enable'?r.lease:saved.lease,syncedAt:r.syncedAt});
  weeklyLastBody=body;setWeeklyStatus('Last synced: '+new Date(r.syncedAt).toLocaleString());
  if(action==='enable'&&$('#weekly-toggle'))render();
 }catch(err){
  setWeeklyStatus(action==='disable'?'Off here. Could not remove the Worker copy yet. Retry when online. '+err.message:err.message);
  if(action==='disable'&&$('#weekly-toggle'))render();
 }finally{weeklyBusy=false;}
}
let autoPlanBusy=false,autoPlanText='';
function deliveryStatus(message){autoPlanText=message;const el=$('#auto-plan-status');if(el)el.textContent=message;}
async function setAutoPlan(enabled){
 const old=readWeeklyConsent(),connection=readConnection();
 if(!old||old.revoking||connection?.url!==old.url||autoPlanBusy)return;
 if(!enabled){saveWeeklyConsent({...old,autoPlan:false,autoPlanOffPending:true});if($('#auto-plan-toggle'))render();}
 autoPlanBusy=true;
 try{
  const response=await coachWeeklyRequest(connection,'PUT',{action:'plan-setting',lease:old.lease,enabled});
  const current=readWeeklyConsent();
  if(current?.lease!==old.lease)return;
  if(response.autoPlan!==enabled)throw Error('The Worker did not confirm the setting.');
  saveWeeklyConsent({...current,autoPlan:enabled,autoPlanOffPending:false});
  deliveryStatus(enabled?'Enabled. Waiting for your next Sunday plan.':'Sunday delivery is off.');if($('#auto-plan-toggle'))render();
 }catch(err){deliveryStatus((!enabled?'Off here; reconnect to finish turning it off. ':'')+err.message);}
 finally{autoPlanBusy=false;}
}
async function pollAutoPlan(manual=false){
 const local=readWeeklyConsent(),connection=readConnection();
 if(!local||local.revoking||!connection||connection.url!==local.url||autoPlanBusy||navigator.onLine===false)return;
 if(local.autoPlanOffPending){await setAutoPlan(false);return;}
 if(!local.autoPlan||!syncSafe())return;
 autoPlanBusy=true;
 const call=(action,other={})=>coachWeeklyRequest(connection,'PUT',{action,lease:local.lease,...other});
 const stillOn=()=>{const s=readWeeklyConsent();return s?.lease===local.lease&&s.autoPlan&&!s.revoking;};
 try{
  const received=await call('plan-poll'),item=received.delivery;
  if(!stillOn())return;
  if(received.code==='weekly-consent-revoked'||received.autoPlan===false){
   saveWeeklyConsent({...readWeeklyConsent(),autoPlan:false});deliveryStatus('Delivery is off on the Worker.');if($('#auto-plan-toggle'))render();return;
  }
  if(!item){if(manual)deliveryStatus('No Sunday meal plan is waiting yet.');return;}
  const textFor={applied:'Added to Plan',protected:'Not added: this week already has a plan or food log',expired:'Not added: the week has already started'};
  if(item.status!=='pending'){deliveryStatus(`${textFor[item.status]||'Processed'} · ${pretty(item.weekStart)}`);return;}
  if((readSyncPair()?.active||readAccountBinding())&&!(await runDeviceSync())){
   if(manual)deliveryStatus('Waiting for private device sync before adding the plan.');return;
  }
  if(!stillOn()||!syncSafe()||(localStorage.getItem(KEY)??null)!==lastDiaryRaw)return;
  const result=prepareAutomaticPlan(state,item,dateKey());
  if(result.next&&!commitQuick(result.next))return;
  deliveryStatus(`${textFor[result.status]} · ${pretty(item.weekStart)}`);
  if(result.next){render();toast('Sunday meal plan added to Plan.');}
  await call('plan-ack',{id:item.id,status:result.status});
 }catch(err){if(manual||$('#auto-plan-status'))deliveryStatus(err.message);}
 finally{autoPlanBusy=false;}
}
function bindWeeklySharing(){
 const toggle=$('#weekly-toggle'), sync=$('#weekly-sync');if(!toggle)return;
 toggle.onclick=()=>{if(readWeeklyConsent()?.url===readConnection()?.url&&readWeeklyConsent())void runWeeklySync('disable');
 else confirmDialog('Share your weekly Fuel & Flow data?','This shares logged food and drinks, weight, energy and exercise with your private ChatGPT connection for weekly planning. Nothing is shared until you confirm.',()=>void runWeeklySync('enable'));};
 if(sync)sync.onclick=()=>void runWeeklySync('sync',true);
 const auto=$('#auto-plan-toggle'),now=$('#auto-plan-now');
 if(auto)auto.onclick=()=>{const saved=readWeeklyConsent();if(saved?.autoPlan||saved?.autoPlanOffPending)void setAutoPlan(false);
 else confirmDialog('Turn on Sunday meal-plan delivery?','Allow the Sunday task to fill an untouched upcoming week. Existing food logs and plans are protected.',()=>void setAutoPlan(true));};
 if(now)now.onclick=()=>void pollAutoPlan(true);
}
function coachConnectionSettingsHTML(){
 const current=readConnection();
 return `<section class="card focus-card"><div class="card-head"><h2>ChatGPT connection</h2><span class="pill">${current?'Saved on this device':'Not set up'}</span></div><p class="small muted">Use your own configured Fuel &amp; Flow coach Worker. The device key is saved on this device and is not included in backups.</p><form id="coach-connect-form"><label class="field">Worker address<input name="url" type="url" value="${esc(current?.url||'')}" required></label><label class="field">Device key<input name="token" type="password" required autocomplete="off" spellcheck="false"></label><p class="small" id="coach-connect-status" role="status"></p><div class="actions"><button class="btn" type="submit">Test and save</button>${current?'<button class="btn secondary" type="button" id="coach-clear">Clear shared data</button><button class="btn secondary" type="button" id="coach-forget">Forget this device</button>':''}</div></form><details class="form-group"><summary>Set up automatic reviews</summary><p class="small muted">One-time setup in ChatGPT Work on the web. Rescan the Fuel &amp; Flow plugin after updating the coach Worker, then ask it to run this event-triggered task:</p><p class="small">${esc(reviewTaskInstruction)}</p><a class="text-button" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Open ChatGPT</a></details></section>`;
}
function bindCoachConnectionSettings(){
 const form=$('#coach-connect-form'), status=$('#coach-connect-status');
 if(!form||!status)return;
 const current=readConnection();
 const perform=async (b,fn)=>{if(!b||form.dataset.busy)return;form.dataset.busy='true';for(const button of form.querySelectorAll('button'))button.disabled=true;try{await fn();}catch(err){if(form.isConnected)status.textContent=err.message;}finally{delete form.dataset.busy;for(const button of form.querySelectorAll('button'))button.disabled=false;}};
 form.onsubmit=e=>{e.preventDefault();return perform(e.submitter||form.querySelector('[type="submit"]'),async()=>{status.textContent='Testing connection…';const next=normalizeConnection(Object.fromEntries(new FormData(form)));if(readWeeklyConsent()&&current?.url!==next.url)throw Error('Turn off weekly sharing before switching Worker addresses.');await coachRequest(next,'GET');if(!form.isConnected)return;saveConnection(next);render();toast('Connection saved. Nothing shared.');});};
 if(current){
  $('#coach-clear').onclick=e=>perform(e.currentTarget,async()=>{if(weeklyBusy)throw Error('A weekly sync is running. Try again in a moment.');weeklyBusy=true;try{await coachRequest(current,'DELETE');saveWeeklyConsent(null);weeklyLastBody='';weeklyText='';if(form.isConnected){render();toast('Shared requests, drafts and weekly data cleared. Local logs unchanged.');}}finally{weeklyBusy=false;}});
  $('#coach-forget').onclick=()=>{if(readWeeklyConsent()||weeklyBusy){toast('Turn off weekly sharing first so the Worker copy can be removed.');return;}forgetConnection();weeklyText='';render();toast('Device key removed. Clearing shared data is a separate action.');};
 }
}
function coachShareDialog(){
 const connection=readConnection();if(!connection)return;
 refreshCoachPrompt();
 const safeState={...state,profile:{...state.profile,name:''}};
 const payload=coachMode==='plan'?{kind:'plan',weekStart:planStart,prompt:planPrompt(safeState,planStart)}:{kind:'review',prompt:reviewPrompt(safeState,selected,period)};
 openModal(`<h2>Share this prompt with ChatGPT</h2><p>Review the text and remove anything you don’t want to share. The private connection holds one request for up to 24 hours. Sharing a new request clears the old draft.</p><label class="field">Text to share<textarea id="coach-share-text" class="prompt-box" rows="8">${esc(payload.prompt)}</textarea></label><p id="coach-share-status" role="status"></p><div class="modal-actions"><button class="btn secondary" data-close>Cancel</button><button class="btn" id="coach-send">Share selected prompt</button></div>`);
 const status=$('#coach-share-status');
 $('#coach-send').onclick=async e=>{const b=e.currentTarget;b.disabled=true;try{await coachRequest(connection,'PUT',{...payload,prompt:$('#coach-share-text').value});if(b.isConnected&&$('#modal').open){$('#modal').close();toast('Prompt shared. Ask the Fuel & Flow plugin to use it.');}}catch(err){status.textContent=err.message;}finally{b.disabled=false;}};
}
async function sendCoachSample(button){
 const connection=readConnection();if(!connection)return;
 button.disabled=true;
 try{
  const week=nextWeek();
  const prompt=`This is a Fuel & Flow connection test, not a real recommendation. Create a synthetic meal plan with one fictional test breakfast per day for the week starting ${week}. Call stage_plan_draft with schemaVersion: 1, weekStart: "${week}", and days (seven dated entries with date YYYY-MM-DD and meals array). Each meal has name, time (HH:MM), portion, and numeric calories, protein, carbs, fat. This sample uses no personal information.`;
  await coachRequest(connection,'PUT',{kind:'plan',sample:true,weekStart:week,prompt});
  toast('Sample sent. Ask @Fuel & Flow in ChatGPT to read the sample and send back a draft.');
 }finally{button.disabled=false;}
}
async function fetchCoachDraft(button){
 const connection=readConnection();if(!connection)return;
 button.disabled=true;
 try{
  const {draft:incoming,sample}=await coachRequest(connection,'GET');
  if(!button.isConnected)return;
  if(dirtyView){toast('Save or cancel your edits before getting the draft.');return;}
  if(!incoming){toast('No draft waiting. Ask the Fuel & Flow plugin to send one back.');return;}
  const week=normalizedWeek(incoming.weekStart), raw=JSON.stringify(incoming);
  if(week<weekStart(dateKey()))throw Error('This draft is for a past week.');
  const verified=parsePlan(raw,week);
  if(sample){
   openModal(`<h2>Sample draft received</h2><p>Seven days validated. This is a connection test and won’t change your plan.</p><ul>${Object.entries(verified).map(([date,value])=>`<li>${pretty(date)}: ${esc(value.meals.map(m=>m.name).join(', '))}</li>`).join('')}</ul><div class="modal-actions"><button class="btn" data-close>Done</button></div>`);
   return;
  }
  draft=null;importText=raw;planStart=week;coachMode='import';render();previewImport();
 }finally{button.disabled=false;}
}
function coachHTML(){const tabs=`<nav class="section-nav" aria-label="ChatGPT tasks">${[['review','Review results'],['plan','Plan a week'],['import','Import a plan']].map(([id,label])=>`<button data-action="coach-mode" data-mode="${id}" class="${coachMode===id?'active':''}" ${coachMode===id?'aria-current="page"':''}>${label}</button>`).join('')}</nav>`;if(coachMode==='import')return tabs+coachConnectCard()+`<section class="card focus-card"><div class="card-head"><h2>Import a meal plan</h2><button class="text-button" data-action="meal-import">Import meal macros / photo</button></div><label class="field">Monday starting the plan<input type="date" id="import-week" value="${planStart}" required></label><label class="field" style="margin-top:16px">ChatGPT JSON response<textarea id="plan-input" class="prompt-box" rows="6" placeholder='{"schemaVersion":1,"weekStart":"…","days":[…]}'>${esc(importText)}</textarea></label><div class="actions" style="margin-top:16px"><button class="btn" data-action="preview-import">${icon('check')} Validate & preview</button></div><div id="import-preview"></div><p class="small muted">Review before importing. Replaces that week’s planned meals; eaten food and check-ins stay intact.</p></section>`;
if(coachMode==='review')return tabs+reviewFormHTML();
return tabs+coachConnectCard()+`<section class="card focus-card"><div class="card-head"><h2>Plan your week</h2><button class="text-button" data-action="meal-import">Import meal macros</button></div><p class="small muted">Generate context from your device, then copy it into ChatGPT.</p><label class="field">Monday starting the plan<input type="date" id="coach-week" value="${planStart}" required></label><div class="actions" style="margin-top:18px"><button class="btn" data-action="generate">${icon('bolt')} Generate prompt</button>${coachPrompt?'<button class="btn soft" data-action="copy-prompt">'+icon('copy')+' Copy prompt</button><a class="btn secondary" href="https://chatgpt.com/" target="_blank" rel="noopener">Open ChatGPT ↗</a>':''}</div>${coachPrompt?`<div class="hint success">Copy refreshes this prompt with the latest saved data and selected dates. Your data is sent only when you paste it into ChatGPT.</div><details class="form-group"><summary>Read generated prompt</summary><textarea id="prompt-output" class="prompt-box" readonly>${esc(coachPrompt)}</textarea></details><button class="text-button" data-action="coach-mode" data-mode="import">Next: import ChatGPT’s plan →</button>`:'<p class="small muted">No API key needed for the copy-and-paste workflow.</p>'}</section>`;}
function nutritionSettingsHTML(){return `<p class="small muted">Scheduled BJJ automatically selects training-day goals. Completed days retain their saved goals.</p>${['bjj','nonBjj'].map((type,i)=>`<details class="goal-profile-card form-group ${type==='bjj'?'bjj-goals':''}" name="nutrition-profiles" ${i===0?'open':''}><summary>${type==='bjj'?'BJJ Training Day Goals':'Non-BJJ Day Goals'}<span id="goal-calorie-summary-${type}">${fmt(state.nutritionGoals[type].calories)} kcal</span></summary><div class="fields">${NUTRIENTS.map(key=>`<label class="field">${({calories:'Daily calories (kcal)',protein:'Protein (g)',carbs:'Carbohydrates (g)',fat:'Fat (g)'})[key]}<input name="goal-${type}-${key}" type="number" required min="0" max="10000" step="0.1" value="${state.nutritionGoals[type][key]}"></label>`).join('')}</div><div class="macro-info" id="macro-info-${type}">${macroInfoHTML(state.nutritionGoals[type])}</div></details>`).join('')}<details class="form-group"><summary>Weekly Nutrition Goals · preview</summary><div id="weekly-nutrition-preview">${weeklyNutritionHTML()}</div></details>`;}
function syncMealReminder(){void reconcilePush(pushScheduleState);}
function pushScheduleState(){
 try{return JSON.parse(localStorage.getItem(KEY))||state;}catch{return state;}
}
function pushSettingsHTML(){
 const p=readPushPreferences(),supported=pushSupported(),help='https://github.com/shieldss/Fuel-and-Flow/tree/main/push-worker';
 return `<section class="card focus-card"><div class="card-head"><h2>Notifications</h2><span class="pill">${p.enabled?'On · this device':'Off'}</span></div><h3>Four-hour meal gap</h3><p class="small muted">Get one push alert four hours after your last timed, logged meal, even when the app is closed. Planned meals and drinks do not reset the timer. No alerts after 10 PM or on a day marked complete.</p><p class="small muted">Only this device’s push address, encryption keys, and next alert time are sent to your reminder server. Food logs and backups stay on your device.</p>
 <p class="small muted">Time zone: <strong>${esc(deviceTimeZone())}</strong> (from this device)</p>
 <p class="small" id="push-status" role="status">${esc(pushError()||(!supported?'Web Push is unavailable here. On iPhone, install and open Fuel & Flow from the Home Screen.':p.cancelPending?'Off on this device. Server cleanup is pending.':p.enabled?(describeReminderSync(latestPushSync())||'Reminders enabled. Tap Sync now to check your next alert.'):'Off until you connect a reminder server and allow notifications.'))}</p>
 ${p.enabled?`<div class="actions"><button class="btn" type="button" id="push-sync">Sync now</button><button class="btn secondary" type="button" id="push-test">Send test push</button><button class="btn secondary" type="button" id="push-scheduled-test">Test in 1 minute</button><button class="btn secondary" type="button" id="push-off">Turn off notifications</button></div>
 <p class="small muted">An instant test checks delivery. The one-minute test checks the same cloud alarm used for meal reminders. Neither changes your diary or real reminder. <a href="${help}#update-an-existing-worker" target="_blank" rel="noopener noreferrer">Update your Worker</a> if it predates the test button.</p><button class="text-button" type="button" id="push-browser-test">Test browser notification only</button>`:supported?`<form id="push-settings"><label class="field">Reminder server URL<input type="url" name="url" placeholder="https://your-worker.workers.dev" value="${esc(p.url||'')}" required></label><label class="field">Pairing key<input type="password" name="key" placeholder="${p.key?'Saved on this device':'64-character key'}" ${p.key?'':'required'} autocomplete="off" maxlength="64"></label><div class="actions"><button class="btn" type="submit">Turn on notifications</button><a class="btn secondary" href="${help}" target="_blank" rel="noopener noreferrer">Free server setup</a></div></form>`:''}
 <p class="small muted">Meal edits need an internet connection to reach the reminder server. Keep the app open until sync completes if you just changed a log while offline.</p></section>`;
}
function bindPushSettings(){
 const form=$('#push-settings'),off=$('#push-off');
 const run=(selector,action)=>{const btn=$(selector);if(btn)btn.onclick=async()=>{
  btn.disabled=true;
  const status=$('#push-status'),report=text=>{if(status?.isConnected)status.textContent=text;};
  report('Checking…');
  try{report(await action());}
  catch(err){report(navigator.onLine===false&&selector!=='#push-browser-test'?'You’re offline. Reconnect and try again.':err.message);}
  finally{btn.disabled=false;}
 };};
 run('#push-sync',async()=>{
  const result=await reconcilePush(pushScheduleState,{force:true});
  if(!result)return pushError()||'Could not sync. Check that notifications are enabled on this device.';
  const scheduled=await scheduledPushTestStatus().catch(()=>null),test=describePushStatus(scheduled,'Scheduled test');
  return describeReminderSync(result)+(test?' '+test:'');
 });
 run('#push-test',async()=>{await testPushDelivery();return 'Push service accepted the test. Look for “Fuel & Flow · Test push” on this device.';});
 run('#push-scheduled-test',async()=>{
  const queued=await testPushDelivery({scheduled:true});
  if(queued.status!=='queued')throw Error('The Worker did not confirm a scheduled test. Tap Sync now to check.');
  return describePushStatus(queued,'Scheduled test')+' Close the app and look for “Fuel & Flow · Scheduled test” in about a minute.';
 });
 run('#push-browser-test',async()=>{await testBrowserNotification();return 'Browser test requested. Check your notifications. This does not test background push.';});

 if(form)form.onsubmit=async e=>{
  e.preventDefault();const data=new FormData(form),button=form.querySelector('button');button.disabled=true;
  try{await enablePush(data.get('url'),data.get('key'),pushScheduleState);render();toast('Meal-gap notifications enabled.');}
  catch(err){const status=$('#push-status');if(status)status.textContent=err.message;button.disabled=false;}
 };
 if(off)off.onclick=async()=>{
  off.disabled=true;
  try{await disablePush();render();toast(pushError()?'Notifications turned off on this device. Server cleanup will retry when online.':'Meal-gap notifications turned off.');}
  catch(err){const status=$('#push-status');if(status)status.textContent=err.message;off.disabled=false;}
 };
}
let deviceTimer,deviceBusy=false,deviceNote='',deviceReview=null;
function readSyncPair(){return readPair()||accountPair();}
const syncRecord=(state,pair)=>pair.kind==='account'?recordForAccount(state):recordForSync(state);
const syncApply=(record,local,pair)=>pair.kind==='account'?applyAccountSettings(record,local):applyDeviceSettings(record,local);
const syncGet=pair=>pair.kind==='account'?getAccountCloud(pair):getCloud(pair);
const syncPut=(pair,rev,record)=>pair.kind==='account'?putAccountCloud(pair,rev,record):putCloud(pair,rev,record);
let accountNote='';
const currentIdentity=()=>profileIdentity(state.profile,readAccountSession());
function profileAvatar(identity=currentIdentity()){
 return `<span class="avatar profile-avatar" aria-hidden="true"><span>${esc(identity.initials)}</span>${identity.photo?`<img class="profile-photo" src="${esc(identity.photo)}" alt="" referrerpolicy="no-referrer">`:''}</span>`;
}
function profileLink(className,identity=currentIdentity()){
 return `<button type="button" class="profile-link ${className}" data-action="${isMaterialHealth()?'material-account-menu':'nav'}" data-view="settings" data-panel="profile" aria-label="Open profile${identity.name?': '+esc(identity.name):''}">${profileAvatar(identity)}<span class="profile-link-name">${esc(identity.name||'Your profile')}</span></button>`;
}
function profilePhotoFallback(){
 for(const image of [...$('#app').querySelectorAll('.profile-photo'),...$('#modal').querySelectorAll('.profile-photo')]){
  const hide=()=>{image.hidden=true;};
  image.addEventListener('error',hide);
  if(image.complete&&!image.naturalWidth)hide();
 }
}
function accountHTML(){
 const session=readAccountSession(),binding=readAccountBinding(),privatePair=readPair();
 return `<section class="card focus-card"><div class="card-head"><h2>Fuel & Flow account</h2><span class="pill">${session?'Signed in':binding?'Signed out':'Optional'}</span></div>${session?`<div class="profile-account-summary">${profileAvatar()}<div><strong>${esc(currentIdentity().name||'Google account')}</strong><div class="small muted">${esc(session.email||'Signed in with Google')}</div></div></div>`:''}<p class="small muted">Sign in with Google to sync your diary and settings. This browser remembers your account and renews active sessions. Account data is encrypted with server-managed keys; the private sync key is not required. Health Connect and ChatGPT sharing remain separate.</p><p id="account-status" class="small" role="status">${esc(accountNote||(session?session.email||session.name||'Google account':binding?'Sign in with the same account to resume sync. Your local diary remains on this browser.':'Local-only use is available.'))}</p>${!accountConfigured()?'<p class="small muted">Account service not configured by the application owner yet.</p>':privatePair?'<p class="small muted">Finish your private sync, export a backup, then forget the old pairing before linking an account.</p>':session?`<div class="actions"><button type="button" class="btn" id="account-sync-now">${session.active?'Sync now':'Preview first sync'}</button><button type="button" class="btn secondary" id="account-logout">Sign out</button></div><p class="small muted">Signing out stops cloud sync but keeps the local diary. This browser is reserved for this account after first sync.</p><p class="small" id="account-sync-detail">${esc(deviceNote)}</p>`:'<button class="btn" id="account-sign-in" type="button">Sign in with Google</button><div id="account-google-button"></div>'}</section>`;
}
function accountStatus(note){accountNote=note;const el=$('#account-status');if(el)el.textContent=note;}
function bindAccountUI(){
 const login=$('#account-sign-in'),sync=$('#account-sync-now'),logout=$('#account-logout');
 if(login)login.onclick=async()=>{if(deviceBusy||readPair())return;login.disabled=true;try{await renderGoogleButton($('#account-google-button'),async(challenge,credential)=>{
   if(readPair()||deviceBusy)return;deviceBusy=true;try{const session=await exchangeGoogleToken(challenge,credential);const persistent=await saveAccountSession(session);accountStatus(persistent?(readAccountSession()?.active?'Signed in. Your account will stay connected on this device.':'Signed in. Preview the first sync before uploading local data.'):'Signed in for this tab. Browser storage did not allow remembering your session.');render();}catch(e){accountStatus(e.message);login.disabled=false;const button=$('#account-google-button');if(button)button.replaceChildren();}finally{deviceBusy=false;}
  });}catch(e){accountStatus(e.message);login.disabled=false;}};
 if(sync)sync.onclick=()=>void runDeviceSync({manual:true});
 if(logout)logout.onclick=()=>{if(deviceBusy)return;confirmDialog('Sign out?','Local data stays in this browser; automatic account sync stops. Use a separate browser profile for another account.',async()=>{
  const session=readAccountSession();if(deviceBusy)return;deviceBusy=true;clearTimeout(deviceTimer);let note='Signed out. Local diary preserved.';
  try{if(session)await endAccountSession(session);}catch{note='Signed out on this device; server revocation could not be confirmed.';}finally{await forgetAccountSession();deviceBusy=false;accountStatus(note);render();}
 });};
}
function deviceSyncHTML(){
 if(readAccountBinding()||readAccountSession())return '';
 const pair=readPair(),status=(!pair&&readAccountBinding()?'Account sync is selected for this browser.':deviceNote)||(pair?.last?'Last synced: '+new Date(pair.last).toLocaleString():pair?'Paired. Preview the first sync before enabling.':'Off · no account required.');
 return `<section class="card focus-card" id="device-sync"><div class="card-head"><h2>Private device sync</h2><span class="pill">${pair?.active?'On':pair?'Paired':'Off'}</span></div><p class="small muted">Fuel & Flow works offline without an account. If you have a private Sync Worker, pair each device with the same address and key. The diary is encrypted before it leaves this browser. The Cloudflare connection for ChatGPT reviews is separate.</p>
 <p id="device-sync-status" class="small" role="status">${esc(status)}</p>
 ${!pair&&(readAccountBinding()||readAccountSession())?'':!pair?`<details><summary>Pair with a private Sync Worker</summary><form id="device-sync-form"><label class="field">Sync Worker address<input name="url" type="url" required placeholder="https://…workers.dev"></label><label class="field">Private pairing key<input name="key" type="password" autocomplete="off" spellcheck="false" required maxlength="64"></label><p class="small muted">Use your private sync key, not your ChatGPT device key. Save the key somewhere safe. It isn’t included in backups.</p><div class="actions"><button type="submit" class="btn">Test pairing</button></div></form></details>`:`<div class="actions"><button type="button" class="btn" id="device-sync-now">${pair.active?'Sync now':'Preview first sync'}</button><button type="button" class="btn secondary" id="device-sync-forget">Forget this device</button></div>`}</section>`;
}
function deviceStatus(note){deviceNote=note;const el=$('#device-sync-status');if(el)el.textContent=note;const account=$('#account-sync-detail');if(account)account.textContent=note;}
function queueDeviceSync(){
 clearTimeout(deviceTimer);if(readSyncPair()?.active)deviceTimer=setTimeout(()=>void runDeviceSync(),1800);
}
function syncSafe(){return storageOK&&!dirtyView&&!$('#modal')?.open&&!document.activeElement?.matches?.('input,select,textarea,[contenteditable=true]');}
const matchingPair=(a,b)=>a?.url===b?.url&&a?.key===b?.key&&!!a;
function deviceCounts(data){
 return `${Object.keys(data.days).length} diary days · ${Object.keys(data.plans).length} planned days · ${data.savedFoods?.length??0} saved foods`;
}
function showDevicePreview(result){
 deviceReview=result;
 const label={days:'Diary',plans:'Plan',profile:'Profile',weeklyTraining:'Training schedule',usualFoods:'Usual foods',savedFoods:'Saved foods',recipes:'Recipes',nutritionGoals:'Nutrition goals',showHydrationCheckpoints:'Hydration settings',dashboardPrefs:'Dashboard preferences'};
 const shown=v=>v===undefined?'Removed':esc(JSON.stringify(v,null,1).slice(0,380));
 const conflicts=result.conflicts;
 const descriptions=conflicts.slice(0,12).map(c=>`<details><summary>${esc(c.path.map((v,i)=>i===0?(label[v]||v):v).join(' › ')||'Diary')}</summary><p class="small">This device: <code>${shown(c.local)}</code></p><p class="small">Cloud: <code>${shown(c.cloud)}</code></p></details>`).join('');
 openModal(`<h2>${conflicts.length?'Review sync conflicts':'Preview first sync'}</h2><p class="small">This device: ${deviceCounts(result.local)}<br>Cloud: ${result.cloud?deviceCounts(result.cloud):'No diary uploaded yet'}<br>Combined: ${deviceCounts(result.merged)}</p><p>${conflicts.length?`Both copies changed ${conflicts.length} item${conflicts.length===1?'':'s'}. Your choice applies only to conflicts; other edits merge normally. Download a backup before resolving if you want to keep both versions.`:'No conflicting edits. Turn on sync to combine the records and keep this device up to date.'}</p>${descriptions}${conflicts.length>12?'<p class="small muted">Showing the first 12 conflicts.</p>':''}<div class="modal-actions"><button type="button" class="btn secondary" data-close>Cancel</button><button type="button" class="btn secondary" id="device-preview-backup">Download local backup</button>${conflicts.length?'<button type="button" class="btn secondary" id="device-preview-cloud">Keep cloud for conflicts</button>':''}<button type="button" class="btn" id="device-preview-local">${conflicts.length?'Keep this device for conflicts':'Turn on sync'}</button></div>`);
 $('#device-preview-backup').onclick=()=>{exportBackup();};
 const apply=choice=>{const approved=deviceReview;deviceReview=null;$('#modal').close();void runDeviceSync({manual:true,approved,choice});};
 $('#device-preview-local').onclick=()=>apply('local');
 if(conflicts.length)$('#device-preview-cloud').onclick=()=>apply('cloud');
}
async function runDeviceSync({manual=false,approved=null,choice=null}={}){
 const pair=readSyncPair();
 if(!pair||(!pair.active&&!manual)||!syncSafe()||deviceBusy)return;
 if((localStorage.getItem(KEY)??null)!==lastDiaryRaw){deviceStatus('Diary changed in another tab. Reopen the app before syncing here.');return;}
 if(navigator.onLine===false){deviceStatus('Offline. Your diary stays here and will sync when you reopen online.');return;}
 deviceBusy=true;
 const check=()=>matchingPair(readSyncPair(),pair)&&syncSafe();
 try{
  if(manual)deviceStatus('Checking your cloud copy…');
  const original=localStorage.getItem(KEY),localState=original?validateBackup(JSON.parse(original)):state,local=syncRecord(localState,pair);
  const [snapshot,savedBase]=await Promise.all([syncGet(pair),getSyncBase(pair)]);
  if(!check()||localStorage.getItem(KEY)!==original){if(manual)deviceStatus('The local diary changed. Tap Sync now to check again.');return;}
  const cloud=snapshot.record?syncRecord(validateBackup(snapshot.record),pair):null;
  const initialized=pair.active&&!!savedBase;
  if(initialized&&snapshot.rev<savedBase.rev)throw Error('The cloud copy has been reset. Export a local backup and pair again before syncing.');
  const base=initialized?savedBase.record:syncRecord(emptyState(),pair);
  const result=cloud?mergeRecords(base,local,cloud,choice):{merged:local,conflicts:[]};
  if(approved&&(approved.rev!==snapshot.rev||!sameValue(approved.local,local))){
   deviceStatus('One copy changed. Review the updated sync preview.');
   showDevicePreview({...result,local,cloud,rev:snapshot.rev});return;
  }
  if(!approved&&(!initialized||result.conflicts.length)){
   if(result.conflicts.length&&!manual&&deviceNote!=='Conflicting edits. Sync paused until you review.')toast('Device sync paused. Review conflicting edits in Backups & data.');
   deviceStatus(result.conflicts.length?'Conflicting edits. Sync paused until you review.':'Preview the first sync to enable it.');
   if(manual)showDevicePreview({...result,local,cloud,rev:snapshot.rev});return;
  }
  const combined=validateBackup(syncApply(result.merged,localState,pair));
  const record=syncRecord(combined,pair);
  if(pair.kind==='account'&&!pair.active)bindAccount(pair);
  const written=sameValue(cloud,record)?{rev:snapshot.rev}:await syncPut(pair,snapshot.rev,record);
  if(written.retry){deviceStatus('Another device synced first. Try again to merge the latest changes.');if(!manual)queueDeviceSync();return;}
  if(!check()||localStorage.getItem(KEY)!==original){deviceStatus('New local edits are still saved. Sync again to merge them.');queueDeviceSync();return;}
  const changed=!sameValue(local,record);
  if(changed){
   if(!commitQuick(combined))throw Error('The combined diary could not be saved here. Your prior local copy is unchanged.');
  }
  await setSyncBase(pair,{rev:written.rev,record});
  if(!matchingPair(readSyncPair(),pair))return;
  const last=new Date().toISOString();if(pair.kind!=='account')localStorage.setItem(SYNC_KEY,JSON.stringify({...pair,active:true,last}));
  deviceStatus('Last synced: '+new Date(last).toLocaleString());
  if(changed||!pair.active)render();
  if(manual)toast('Device sync complete.');return true;
 }catch(err){deviceStatus(err.message||'Synchronization did not finish.');}
 finally{deviceBusy=false;}
}
function bindDeviceSync(){
 const form=$('#device-sync-form');
 if(form)form.onsubmit=async e=>{
  e.preventDefault();if(deviceBusy||readAccountBinding()||readAccountSession())return;
  const button=e.submitter||form.querySelector('button');button.disabled=true;deviceBusy=true;
  try{
   const pair=normalizePair(Object.fromEntries(new FormData(form)));
   const cloud=await getCloud(pair);if(cloud.record)validateBackup(cloud.record);
   if(!form.isConnected)return;
   await clearSyncBase(pair);
   localStorage.setItem(SYNC_KEY,JSON.stringify({...pair,active:false}));
   deviceStatus('Paired. No diary data has been uploaded.');render();
  }catch(err){deviceStatus(err.message);}finally{deviceBusy=false;button.disabled=false;}
 };
 const sync=$('#device-sync-now'),forget=$('#device-sync-forget');
 if(sync)sync.onclick=()=>void runDeviceSync({manual:true});
 if(forget)forget.onclick=()=>{
  const pair=readPair();if(!pair||deviceBusy)return;
  confirmDialog('Forget private sync on this device?','This removes the pairing key here. Your local diary and the encrypted cloud copy are not deleted.',async()=>{
   if(deviceBusy)return;
   clearTimeout(deviceTimer);localStorage.removeItem(SYNC_KEY);
   try{await clearSyncBase(pair);}catch{}
   deviceStatus('Off. Your diary stays on this device.');render();
  });
 };
}
function settingsHTML(){const p=state.profile,identity=currentIdentity(),field=(key,label,type='text')=>`<label class="field">${label}<input name="${key}" type="${type}" value="${esc(p[key])}" ${type==='number'?'min="0" max="10000" step="0.1"':''}></label>`,top=panels.settings==='home'?'':`<button class="text-button back-link" data-action="section" data-group="settings" data-panel="home">← All settings</button>${sectionNav('settings')}`;if(panels.settings==='home')return `<div class="settings-grid">${[['profile','Profile','settings','Personal details and food preferences'],['goals','Daily goals','bolt','BJJ / non-BJJ macros, hydration and energy'],['connections','Connections','search','Food search and ChatGPT settings'],['data','Backups & data','download','Export, restore and reminders'],['notifications','Notifications','sun','Four-hour meal-gap alerts'],['app','Appearance & updates','sun','Theme, install and application version']].map(([id,label,i,sub])=>routeButton('settings',id,label,i,sub)).join('')}</div><div class="context-bar"><span>Fuel & Flow v${APP_VERSION} · data stays on your device</span><button class="text-button" data-action="nav" data-view="plan" data-panel="training">Training schedule →</button></div>`;
if(panels.settings==='notifications')return top+pushSettingsHTML();
if(panels.settings==='connections')return top+`<div class="more-intro"><h2>Connections</h2><p class="small muted">Manage food search and the optional private ChatGPT connection.</p></div><div class="settings-app-grid">${lookupSettingsHTML()}${coachConnectionSettingsHTML()}${weeklySharingHTML()}${weeklyTaskLinkHTML()}</div>`;
if(panels.settings==='data')return top+`<section class="card focus-card"><h2>Backups & data</h2><p class="small muted">Your diary, plans and settings are stored in this browser.</p><div class="actions" style="margin:18px 0"><button class="btn" data-action="export">${icon('download')} Download backup</button><button class="btn secondary" data-action="restore">Restore backup</button></div><input type="file" id="backup-file" accept="application/json,.json" hidden>${backupStatusHTML()}<details class="form-group"><summary>Storage & privacy</summary><p class="small muted">Each browser keeps its own copy unless you enable account sync or private device sync. Clearing browser storage removes the local copy. Restore shows a preview before replacing data.</p></details></section>`+accountHTML()+'<section class="card"><h2>Health Connect</h2><p class="small muted">Optional read-only Android companion. Uploaded summaries are encrypted and kept separate from your diary and ChatGPT sharing.</p><div id="health-connect-control">Checking status…</div></section>'+deviceSyncHTML();
if(panels.settings==='app')return top+`<div class="settings-app-grid"><section class="card"><h2>Appearance</h2><form id="settings"><label class="field">Theme<select name="theme">${themeOptionsHTML(p.theme)}</select></label><p class="small muted">Choose Light or Dark to keep that look, or System to follow your device.</p>${fontPickerHTML(p)}${accentPickerHTML(p)}<div class="save-bar"><button class="btn">Save appearance</button></div></form></section>${updateStatusHTML()}<details class="card compact-disclosure"><summary>Install & offline use</summary><p class="small muted">Chrome on Android: browser menu → Install app / Add to Home screen. Open online once before using offline.</p>${installEvent?'<button class="btn" data-action="install">Install app</button>':''}<p class="small muted">Installed and browser versions use the same local data when opened at the same hosting address.</p></details></div>`;
if(panels.settings==='goals')return top+`<section class="card focus-card"><h2>Daily nutrition goals</h2><form id="settings">${nutritionSettingsHTML()}<details class="form-group"><summary>Hydration & energy goals</summary><div class="fields">${field('hydrationGoal','Hydration goal (oz/day)','number')}${field('energyGoal','Energy goal /10','number')}${field('energyBaseline','Starting energy /10 (optional)','number')}</div><label class="check"><input type="checkbox" name="showHydrationCheckpoints" ${state.showHydrationCheckpoints?'checked':''}> Show hydration checkpoints and Overview warnings</label></details><div class="save-bar"><span class="small muted" data-save-status>Changes apply after saving</span><button class="btn">${icon('check')} Save goals</button></div></form></section>`;
return top+`<section class="card focus-card"><h2>Your profile</h2><div class="profile-account-summary profile-settings-summary">${profileAvatar(identity)}<div><strong>${esc(identity.name||'Your profile')}</strong><p class="small muted">${identity.signedIn?'Google account · Name and photo supplied at sign-in.':'Local profile · Sign in to use your Google identity.'}</p></div></div><p class="small muted">Personal details stay on this device and sync if account or private sync is enabled. Blank values stay unknown.</p>${!identity.signedIn?'<button class="text-button" data-action="nav" data-view="settings" data-panel="data">Manage account →</button>':''}<form id="settings"><div class="fields">${identity.googleName?`<label class="field">Full name (Google)<input value="${esc(identity.googleName)}" readonly></label>`:field('name','Name')}${field('age','Age','number')}<label class="field">Sex<select name="sex"><option value="">Not set</option>${['Male','Female'].map(x=>`<option value="${x}" ${p.sex===x?'selected':''}>${x}</option>`).join('')}</select></label>${field('height','Height (e.g. 5 ft 10 in)')}</div><details class="form-group"><summary>Weight references</summary><div class="fields">${field('startWeight','Starting weight (lb)','number')}${field('weight','Latest reported weight (lb)','number')}${field('goalWeight','Goal weight (optional)','number')}</div></details><details class="form-group"><summary>Food preferences & restrictions</summary><div class="fields"><label class="field wide">Food preferences & meal timing<textarea name="preferences" rows="4" maxlength="3000">${esc(p.preferences)}</textarea></label><label class="field wide">Allergies, restrictions & context<textarea name="restrictions" rows="4" maxlength="3000">${esc(p.restrictions)}</textarea></label></div></details><div class="save-bar"><span class="small muted" data-save-status>Personal details stay private</span><button class="btn">${icon('check')} Save profile</button></div></form></section>`;}
function moreHTML(){return `<div class="more-intro"><h2>Tools & settings</h2><p class="small muted">Plan with ChatGPT, manage your data, or personalize your goals.</p></div><div class="settings-grid">${routeButton('coach','review','ChatGPT','chat','Review results, plan a week or import a plan')}${routeButton('settings','goals','Daily goals','bolt','Nutrition, hydration and energy targets')}${routeButton('settings','profile','Your profile','settings','Personal details and food preferences')}${routeButton('settings','data','Backups & data','download',backupDue(state)?'Backup reminder due':'Export, restore and reminders')}${routeButton('settings','connections','Connections','search','Food search and ChatGPT settings')}${routeButton('settings','notifications','Notifications','sun','Four-hour meal-gap alerts')}${routeButton('settings','app','Appearance & updates','sun',updateAvailable?'Update available':'Theme, installation and app version')}</div><details class="card compact-disclosure" style="margin-top:18px"><summary>About Fuel & Flow</summary><p class="small muted">Track food, training, energy and recovery. Review observations with ChatGPT. Persistent unexplained fatigue deserves a clinical assessment; the app does not diagnose fatigue.</p></details>`;}

const THEME_GROUPS=[
 ['Classic',[['light','Light'],['dark','Dark'],['system','System']]],
 ['Liquid Glass',[['liquid-glass-light','Liquid Glass Light'],['liquid-glass-dark','Liquid Glass Dark'],['liquid-glass','Liquid Glass System']]],
 ['Glass',[['glass-light','Glass Light'],['glass','Glass Dark']]],
 ['Cards',[['cards','Cards']]],
 ['iOS',[['ios-light','iOS Light'],['ios-dark','iOS Dark'],['ios','iOS System']]],
 ['Material Health',[['material-health-light','Material Health Light'],['material-health-dark','Material Health Dark'],['material-health','Material Health System']]],
 ['Material You',[['material-you-light','Material You Light'],['material-you-dark','Material You Dark'],['material-you','Material You System']]]
];
const APP_THEMES=new Set(THEME_GROUPS.flatMap(([,options])=>options.map(([key])=>key)));
function themeOptionsHTML(theme){
 const current=APP_THEMES.has(theme)?theme:'light';
 return THEME_GROUPS.map(([group,options])=>`<optgroup label="${group}">${options.map(([value,label])=>`<option value="${value}"${current===value?' selected':''}>${label}</option>`).join('')}</optgroup>`).join('');
}
function themeMode(theme){
 const family=theme.startsWith('liquid-glass')?'liquid-glass':theme.startsWith('glass')?'glass':theme.startsWith('ios')?'ios':theme.startsWith('material-health')?'material-health':theme.startsWith('material-you')?'material-you':theme==='cards'?'cards':null;
 const followsSystem=['system','ios','material-you','material-health','liquid-glass'].includes(theme);
 const dark=theme==='dark'||theme==='glass'||theme.endsWith('-dark')||followsSystem&&matchMedia('(prefers-color-scheme: dark)').matches;
 return {family,dark};
}
function defaultAccent(theme){
 const {family,dark}=themeMode(theme);
 return family==='liquid-glass'?(dark?'#8adbff':'#15557f'):family==='glass'?(dark?'#67eacd':'#006355'):family==='ios'?(dark?'#8abaff':'#075fcb'):family==='material-health'?(dark?'#a9c7ff':'#245fbb'):family==='material-you'?(dark?'#adc9ff':'#1d55a5'):family==='cards'?'#162224':(dark?'#7daeff':'#245cba');
}
function defaultBase(theme){
 const {family,dark}=themeMode(theme);
 return family==='liquid-glass'?(dark?'#244267':'#508eca'):family==='glass'?(dark?'#193e77':'#2770bd'):family==='ios'?(dark?'#42424a':'#aeb9ce'):family==='material-health'?(dark?'#223344':'#aac7e8'):family==='material-you'?(dark?'#213552':'#6194df'):family==='cards'?'#a1eadf':(dark?'#304567':'#6095df');
}
function suggestionsHTML(base){
 return accentSuggestions(base).map(({label,color})=>`<button type="button" class="accent-suggestion" data-accent-suggestion="${color}" aria-label="Use ${label}, ${color}"><span class="accent-swatch" style="--swatch:${color}" aria-hidden="true"></span>${label}<small>${color.toUpperCase()}</small></button>`).join('');
}
const BASE_PRESETS=[
 ['iOS',[['Slate','#8194af'],['Sea Glass','#7eb6b2'],['Lilac','#aba0bd'],['Rose','#bd969e']]],
 ['Material Health',[['Sky','#aac7e8'],['Sage','#94bba0'],['Lavender','#b3a2d8'],['Sand','#cbbca4']]],
 ['Material You',[['Denim','#567ebc'],['Iris','#8a77c4'],['Sage','#709b82'],['Clay','#b98466']]]
];
function basePresetsHTML(selected,id='base-presets'){
 return `<div id="${id}" class="base-presets"><h3 class="small">Suggested base colors</h3>${BASE_PRESETS.map(([family,swatches])=>`<div class="base-preset-group" role="group" aria-label="${family} base colors"><strong class="small">${family}</strong><div class="base-preset-grid">${swatches.map(([label,color])=>`<button type="button" class="base-preset" data-base-preset="${color}" aria-label="${family} ${label}" aria-pressed="${color===selected}"><span class="accent-swatch" style="--swatch:${color}" aria-hidden="true"></span><span>${label}</span></button>`).join('')}</div></div>`).join('')}</div>`;
}
function paletteTrigger(kind,color){
 const caption=kind==='base'?'Base color':'Accent color',name=kind==='base'?'themeBase':'themeAccent';
 return `<div class="accent-picker-label"><span>${caption}</span><button id="choose-theme-${kind}" type="button" class="btn secondary color-chooser-trigger" aria-label="Choose ${caption.toLowerCase()}" aria-haspopup="dialog"><span class="accent-swatch" style="--swatch:${color}" aria-hidden="true"></span><span>Choose color</span></button><input type="hidden" id="theme-${kind}" name="${name}" value="${color}"></div>`;
}
const ACCENT_FAVORITES=[['Cobalt','#245cba'],['Teal','#007d75'],['Iris','#654aa3'],['Berry','#a84472'],['Rust','#ac593b'],['Slate','#486480']];
function themeColorDialog(kind,color,base,onApply){
 const title=kind==='base'?'Choose a base color':'Choose an accent color';
 const swatches=kind==='base'?basePresetsHTML(color,'dialog-base-presets'):`<div class="base-preset-group" role="group" aria-label="Accent favorites"><strong class="small">Accent favorites</strong><div class="base-preset-grid color-dialog-accents">${ACCENT_FAVORITES.map(([label,value])=>`<button type="button" class="base-preset" data-accent-suggestion="${value}" aria-pressed="${value===color}"><span class="accent-swatch" style="--swatch:${value}" aria-hidden="true"></span>${label}</button>`).join('')}</div></div><h3 class="small">Suggested for your base</h3><div class="color-dialog-suggestions">${suggestionsHTML(base)}</div>`;
 openModal(`<form id="theme-color-dialog"><h2 id="theme-color-title">${title}</h2><p class="small muted">Pick a swatch or enter a custom color.</p>${swatches}<div class="color-dialog-custom"><span id="theme-color-preview" class="accent-swatch" style="--swatch:${color}" aria-hidden="true"></span><label class="field">Hex color<input name="hex" id="theme-color-hex" value="${color.toUpperCase()}" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="7" pattern="#?[0-9a-fA-F]{6}" required></label></div><details class="color-dialog-fine"><summary>Fine-tune with the device picker</summary><label class="field">Custom color<input type="color" id="theme-color-native" value="${color}"></label></details><div class="modal-actions"><button type="button" class="btn secondary" data-close>Cancel</button><button class="btn" type="submit">Use color</button></div></form>`);
 const modal=$('#modal'),form=$('#theme-color-dialog'),input=$('#theme-color-hex'),native=$('#theme-color-native'),preview=$('#theme-color-preview');
 modal.setAttribute('aria-labelledby','theme-color-title');
 modal.addEventListener('close',()=>{if(modal.getAttribute('aria-labelledby')==='theme-color-title')modal.removeAttribute('aria-labelledby');},{once:true});
 const normalize=value=>value.startsWith('#')?value.toLowerCase():'#'+value.toLowerCase();
 const refresh=()=>{
  const value=normalize(input.value);
  for(const btn of form.querySelectorAll('[data-base-preset],[data-accent-suggestion]'))btn.setAttribute('aria-pressed',String(value===(btn.dataset.basePreset??btn.dataset.accentSuggestion)));
  if(isAccentColor(value)){native.value=value;preview.style.setProperty('--swatch',value);}
 };
 form.onclick=e=>{
  const btn=e.target.closest('[data-base-preset],[data-accent-suggestion]'),value=btn?.dataset.basePreset??btn?.dataset.accentSuggestion;
  if(isAccentColor(value)){input.value=value.toUpperCase();refresh();}
 };
 input.oninput=refresh;
 native.oninput=native.onchange=()=>{input.value=native.value.toUpperCase();refresh();};
 form.onsubmit=e=>{e.preventDefault();const value=normalize(input.value);if(isAccentColor(value)){modal.close();onApply(value);}};
 refresh();
}
function accentPickerHTML(profile){
 const theme=APP_THEMES.has(profile.theme)?profile.theme:'light';
 const customBase=isAccentColor(profile.themeBase),customAccent=isAccentColor(profile.themeAccent);
 const base=customBase?profile.themeBase:defaultBase(theme),accent=customAccent?profile.themeAccent:defaultAccent(theme);
 return `<div class="appearance-colors" role="group" aria-labelledby="appearance-colors-title"><h3 id="appearance-colors-title" class="appearance-group-title">Theme colors</h3><p class="small muted">Base tints backgrounds and cards. Accent colors buttons, links and selected tabs. Custom colors apply across themes and adapt to light or dark mode.</p><div class="appearance-accent">${paletteTrigger('base',base)}<label class="check"><input type="checkbox" name="customBase" id="custom-base"${customBase?' checked':''}> Use custom base</label></div>${basePresetsHTML(customBase?base:'')}<div class="appearance-accent">${paletteTrigger('accent',accent)}<label class="check"><input type="checkbox" name="customAccent" id="custom-accent"${customAccent?' checked':''}> Use custom accent</label></div><div id="accent-ideas" ${customBase?'':'hidden'}><h3 class="small">Suggested accents</h3><div id="accent-suggestions">${customBase?suggestionsHTML(base):''}</div><p class="small muted">Choose a suggestion or pick your own accent above.</p></div></div>`;
}
function fontPickerHTML(profile){
 const current=isAppFont(profile.themeFont)?profile.themeFont:'';
 return `<div class="appearance-fonts" role="group" aria-labelledby="appearance-fonts-title"><h3 id="appearance-fonts-title" class="appearance-group-title">App font</h3><div class="font-picker-controls"><label class="field" for="theme-font">Font</label><select id="theme-font" name="themeFont"><option value="">Theme default</option>${Object.entries(APP_FONTS).map(([font,label])=>`<option value="${font}"${font===current?' selected':''}>${label}</option>`).join('')}</select><button type="button" class="btn secondary" id="reset-theme-font" aria-label="Restore default font">Default</button></div><div class="font-preview" id="theme-font-preview"${current?` data-app-font="${current}"`:''}><span class="small muted">Preview</span><strong>Fuel & Flow</strong><span>Today · 1,845 kcal · 128 g protein</span></div></div>`;
}
function bindFontPicker(form){
 const select=form.querySelector?.('#theme-font'),preview=form.querySelector?.('#theme-font-preview'),reset=form.querySelector?.('#reset-theme-font');
 if(!select||!preview||!reset)return;
 const refresh=()=>{if(isAppFont(select.value))preview.setAttribute('data-app-font',select.value);else preview.removeAttribute('data-app-font');};
 select.onchange=refresh;
 reset.onclick=()=>{
  const next={...state,profile:{...state.profile}};
  if(Object.hasOwn(next.profile,'themeFont')){
   delete next.profile.themeFont;
   if(!commitQuick(next))return;
   applyTheme();
  }
  select.value='';refresh();toast('Default font restored.');
 };
}
function bindAccentPicker(form){
 const selector=form.querySelector?.('[name="theme"]'),base=form.querySelector?.('#theme-base'),baseOn=form.querySelector?.('#custom-base'),accent=form.querySelector?.('#theme-accent'),accentOn=form.querySelector?.('#custom-accent'),ideas=form.querySelector?.('#accent-ideas'),choices=form.querySelector?.('#accent-suggestions'),presets=form.querySelector?.('#base-presets'),baseButton=form.querySelector?.('#choose-theme-base'),accentButton=form.querySelector?.('#choose-theme-accent');
 if(!selector||!base||!baseOn||!accent||!accentOn||!ideas||!choices||!presets||!baseButton||!accentButton)return;
 const refresh=()=>{
  ideas.hidden=!baseOn.checked;
  if(baseOn.checked)choices.innerHTML=suggestionsHTML(base.value);
  for(const button of presets.querySelectorAll('[data-base-preset]'))button.setAttribute('aria-pressed',String(baseOn.checked&&button.dataset.basePreset===base.value));
  for(const [button,input] of [[baseButton,base],[accentButton,accent]])button.querySelector('.accent-swatch')?.style?.setProperty?.('--swatch',input.value);
 };
 const setBase=color=>{base.value=color;baseOn.checked=true;dirtyView=true;refresh();};
 const setAccent=color=>{accent.value=color;accentOn.checked=true;dirtyView=true;refresh();};
 baseButton.onclick=()=>themeColorDialog('base',base.value,base.value,setBase);
 accentButton.onclick=()=>themeColorDialog('accent',accent.value,base.value,setAccent);
 baseOn.onchange=()=>{if(!baseOn.checked)base.value=defaultBase(selector.value);refresh();};
 accentOn.onchange=()=>{if(!accentOn.checked)accent.value=defaultAccent(selector.value);refresh();};
 selector.onchange=()=>{if(!baseOn.checked)base.value=defaultBase(selector.value);if(!accentOn.checked)accent.value=defaultAccent(selector.value);refresh();};
 presets.onclick=e=>{
  const color=e.target.closest('[data-base-preset]')?.dataset.basePreset;
  if(isAccentColor(color))setBase(color);
 };
 choices.onclick=e=>{
  const color=e.target.closest('[data-accent-suggestion]')?.dataset.accentSuggestion;
  if(isAccentColor(color)){setAccent(color);accentButton.focus({preventScroll:true});}
 };
}
function applyTheme(){
 const theme=APP_THEMES.has(state.profile.theme)?state.profile.theme:'light';
 const {family,dark}=themeMode(theme);
 const body=document.body;body.classList.toggle('dark',dark);
 if(family)body.setAttribute?.('data-theme',family);else body.removeAttribute?.('data-theme');
 if(isAppFont(state.profile.themeFont))body.setAttribute?.('data-app-font',state.profile.themeFont);else body.removeAttribute?.('data-app-font');
 const base=basePalette(state.profile.themeBase,dark);
 const accent=accentPalette(state.profile.themeAccent,dark);
 const apply=(attribute,tokens,active)=>{
  if(active)body.setAttribute?.(attribute,'');else body.removeAttribute?.(attribute);
  for(const [key,value] of Object.entries(tokens)){
   if(value)body.style?.setProperty(key,value);else body.style?.removeProperty(key);
  }
 };
 apply('data-custom-base',{'--bg':base?.bg,'--surface':base?.surface,'--line':base?.line,'--theme-chrome':base?.chrome,'--theme-field':base?.field,'--theme-glass':base&&base.chrome+'e8','--theme-card':base&&base.surface+'e8','--base-glow':base?.glow},!!base);
 apply('data-custom-accent',{'--green':accent?.accent,'--lime':accent?.tonal,'--theme-on-primary':accent?.onAccent},!!accent);
 const chrome=base?.chrome??(family==='liquid-glass'?(dark?'#102238':'#e8f2fa'):family==='glass'?(dark?'#0a1020':'#e8eef4'):family==='ios'?(dark?'#121214':'#f2f2f7'):family==='material-health'?(dark?'#141b24':'#f8f7f4'):family==='material-you'?(dark?'#101a2b':'#e1ebfa'):family==='cards'?'#d8f3ee':'#245cba');
 $('meta[name="theme-color"]')?.setAttribute?.('content',chrome);
 refreshLiquidGlass();
}
function currentPanel(){return view==='coach'?coachMode:panels[view]||'';}
function rememberRoute(){if(!window.history||!globalThis.location)return;const hash=`#${view}${currentPanel()?'/'+currentPanel():''}`;if(location.hash!==hash){const method=routeStarted?'pushState':'replaceState';window.history[method](null,'',hash);}routeStarted=true;}
function navigate(viewName,panel){const next=resolveRoute(viewName,panel);view=next.view;if(view==='coach'){coachPrompts[coachMode]=coachPrompt;coachMode=next.panel;coachPrompt=coachPrompts[coachMode]||'';}else if(panels[view]!==undefined)panels[view]=next.panel;if(view==='plan'&&next.panel==='meals'&&viewName==='plan'&&planFromToday){planDay=selected;planStart=weekStart(selected);planFromToday=false;}render();window.scrollTo(0,0);$('#main-content')?.focus?.({preventScroll:true});}
let glassTitleObserver;
function groupGlassHeader(){
 glassTitleObserver?.disconnect();glassTitleObserver=undefined;
 if(document.body.getAttribute?.('data-theme')!=='glass')return;
 const content=$('#view-content'),nav=content?.firstElementChild,title=$('.app-header');
 if(!title||!nav?.classList.contains('section-nav'))return;
 const card=document.createElement('div');
 card.className='glass-page-card';
 title.before(card);card.append(title,nav);
 // Let the title scroll away while the tabs remain pinned.
 const update=()=>card.style.setProperty('--glass-title-height',title.offsetHeight+'px');
 update();
 if(typeof ResizeObserver==='function'){glassTitleObserver=new ResizeObserver(update);glassTitleObserver.observe(title);}
}
function render(){stopReviewPoll();applyTheme();dirtyView=false;overviewCheckinEdit=null;const names={today:'Today',plan:'Plan',foods:'Foods',insights:'Trends',more:'More',coach:'ChatGPT',settings:'Settings'},descriptions={today:'Your daily rhythm',plan:'Meals, shopping & training',foods:'Your food library',insights:'Patterns over time',more:'Tools & settings',coach:'Reviews and meal planning',settings:'Make it yours'};$('#app').innerHTML=`<div class="shell"><a class="skip-link" href="#main-content">Skip to content</a><aside class="sidebar"><div class="brand"><img class="brandmark" src="./icons/logo.svg?v=2.24.74" alt="Fuel & Flow logo"><div class="brand-title">Fuel & Flow<small>ENERGY IN. LIFE OUT.</small></div>${isMaterialHealth()?'<div class="mh-mobile-page-title">'+esc(names[view])+'</div>':''}${profileLink('mobile-profile')}</div><nav class="nav" aria-label="Main navigation">${PRIMARY_NAV.map(([id,label,i])=>{const active=id==='more'?['more','settings','coach'].includes(view):view===id;return `<button data-action="nav" data-view="${id}" class="${active?'active':''} ${id==='more'?'mobile-more':''}" ${active?'aria-current="page"':''}>${icon(isMaterialHealth()?mhGlyphs[id]||i:i)}<span>${label}</span></button>`;}).join('')}</nav><nav class="secondary-nav" aria-label="Tools"><span class="eyebrow">Tools</span>${[['coach','ChatGPT','chat'],['settings','Settings','settings']].map(([id,label,i])=>`<button data-action="nav" data-view="${id}" ${view===id?'aria-current="page"':''} class="${view===id?'active':''}">${icon(i)}${label}</button>`).join('')}</nav><div class="sidebar-footer">${profileLink('desktop-profile')}<button class="text-button" data-action="nav" data-view="settings" data-panel="app">v${APP_VERSION}${updateAvailable?' · Update available':''}</button></div></aside><main id="main-content" tabindex="-1" data-view="${view}" data-panel="${currentPanel()}">${isMaterialHealth()?materialAppHeader(names):`<header class="app-header"><div><div class="eyebrow">${descriptions[view]}</div><h1>${names[view]}</h1></div>${view==='plan'?planWeekControlHTML():['today','insights'].includes(view)?`<div class="date-control"><button class="iconbtn" data-action="prev-day" aria-label="Previous day">←</button><label><span class="sr-only">Selected date</span><input type="date" id="selected-date" value="${selected}" required></label><button class="iconbtn" data-action="next-day" aria-label="Next day">→</button>${selected!==dateKey()?'<button class="text-button" data-action="date-today">Today</button>':''}</div>`:''}</header>`}<div id="view-content">${({today:todayHTML,plan:planHTML,foods:foodsHTML,insights:insightsHTML,more:moreHTML,coach:coachHTML,settings:settingsHTML}[view])()}</div></main></div>`;profilePhotoFallback();groupGlassHeader();refreshLiquidGlass();bindForms();bindViewForms();rememberRoute();$('.section-nav [aria-current="page"]')?.scrollIntoView?.({block:'nearest',inline:'nearest'});}
function bindViewForms(){const moreCheckin=$('#mh-checkin-more');if(moreCheckin)moreCheckin.ontoggle=()=>{mhCheckinExpanded=moreCheckin.open;};if(view==='coach'&&coachMode==='review'){setReviewRange();for(const id of ['review-period','review-date'])$('#'+id)?.addEventListener('change',setReviewRange);if(readConnection())pollReviews();}if(view==='today'&&panels.today==='overview'){const more=$('#today-other-meals'),date=selected;if(more)more.ontoggle=()=>{if(more.open)collapsedPlanDays.delete(date);else collapsedPlanDays.add(date);};}if(view==='foods'&&panels.foods==='usual')for(const [key,id] of [['category','usual-category'],['sort','usual-sort'],['direction','usual-direction']])$('#'+id).onchange=e=>{usualView[key]=e.target.value;listPages.foods=0;render();};for(const key of ['foods','groceries'])if($('#'+key+'-filter'))$('#'+key+'-filter').onsubmit=e=>{e.preventDefault();listQueries[key]=String(Object.fromEntries(new FormData(e.target)).query||'');listPages[key]=0;render();};}
function openModal(html){const modal=$('#modal');modal.innerHTML=html;modal.showModal();modal.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>modal.close());}
function confirmDialog(title,text,action){openModal(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="modal-actions"><button class="btn secondary" data-close>Cancel</button><button class="btn" id="confirm-action">Confirm</button></div>`);$('#confirm-action').onclick=()=>{$('#modal').close();action();};}

function fuelLabel(minutes){const session=workoutsForDate(state,selected).find(x=>x.type==='BJJ');if(!session?.time)return 'Flexible';const [h,m]=session.time.split(':').map(Number),t=((h*60+m+minutes)%1440+1440)%1440;return time(`${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`);}
function bjjLabel(date){const session=workoutsForDate(state,date).find(x=>x.type==='BJJ');return session?.time?time(session.time):'scheduled';}
function timelineGapDialog(date,from,to){
 const meals=(state.days[date]?.meals||[]).filter(m=>m.time===from||m.time===to);
 openModal(`<h2>Edit fueling gap</h2><p class="small muted">${esc(pretty(date))} · ${time(from)}–${time(to)}. This reminder is calculated from meal times. Edit a surrounding meal or add a missing meal to update it.</p>${meals.map(m=>`<button type="button" class="btn secondary gap-edit-meal" data-gap-meal="${esc(m.id)}">${icon('edit')} ${esc(time(m.time))} · ${esc(m.name)}</button>`).join('')}<div class="modal-actions"><button type="button" class="btn secondary" data-close>Cancel</button><button type="button" class="btn" id="gap-add-meal">${icon('plus')} Add meal</button></div>`);
 $('#modal').querySelectorAll('[data-gap-meal]').forEach(button=>button.onclick=()=>{const meal=state.days[date]?.meals.find(m=>m.id===button.dataset.gapMeal);if(meal){selected=date;$('#modal').close();mealDialog(meal,false);}});
 $('#gap-add-meal').onclick=()=>{selected=date;$('#modal').close();quickFoodDialog(date);};
}
function timelineWorkoutDialog(date,id){
 const workout=workoutsForDate(state,date).find(x=>x.id===id);
 if(!workout){toast('This workout no longer exists. Reopen the exercise list.');return;}
 const overridden=!id.startsWith('date-exercise-')&&state.days[date]?.trainingTimingOverrides?.some(x=>x.id===id);
 const types=workout.type==='Rest'?[...EXERCISE_TYPES,'Rest']:EXERCISE_TYPES;
 openModal(`<h2>Edit planned exercise</h2><p class="small muted">${esc(pretty(date))} · Applies to this date only. Your weekly schedule and exercise log stay the same.</p><form id="timeline-workout-form" novalidate><div class="fields"><label class="field wide">Exercise name<input name="title" value="${esc(workout.title)}" maxlength="150" required></label><label class="field">Type<select name="type">${types.map(x=>`<option value="${x}"${x===workout.type?' selected':''}>${{Walk:'Walking',Weights:'Lifting',BJJ:'BJJ',Other:'Other',Rest:'Rest'}[x]}</option>`).join('')}</select></label><label class="field">Start time<input name="time" type="time" value="${esc(workout.time)}"></label><label class="field">Duration (minutes)<input name="duration" type="number" min="0" max="600" step="1" value="${workout.duration??''}"></label></div><p id="timeline-workout-error" class="error small" role="alert"></p><div class="modal-actions">${overridden?'<button type="button" class="text-button" id="reset-workout-timing">Reset to schedule</button>':''}<button type="button" class="text-button" id="delete-planned-exercise">Delete from this day</button><button type="button" class="btn secondary" data-close>Cancel</button><button class="btn" type="submit">Save workout</button></div></form>`);
 const save=(change,message)=>{
  try{
   const next=structuredClone(state);change(next);
   if(!commitQuick(next)){const error=$('#timeline-workout-error');if(error)error.textContent='Could not save on this device.';return;}
   $('#modal').close();render();toast(message);
  }catch(err){const error=$('#timeline-workout-error');if(error)error.textContent=err.message;else toast(err.message);}
 };
 $('#timeline-workout-form').onsubmit=e=>{
  e.preventDefault();const raw=Object.fromEntries(new FormData(e.target));
  const type=raw.type??workout.type,title=raw.title??workout.title;
  save(next=>saveDateWorkoutChange(next,date,id,{...(type==='Rest'&&workout.type==='Rest'?{}:{type}),title,time:raw.time??'',duration:raw.duration===''?null:Number(raw.duration)}),'Exercise plan updated.');
 };
 if(overridden)$('#reset-workout-timing').onclick=()=>save(next=>resetDateWorkoutTiming(next,date,id),'Exercise plan reset.');
 $('#delete-planned-exercise').onclick=()=>{
  $('#modal').close();
  confirmDialog('Delete this planned exercise?',workout.title+' will be removed from this date only. Your weekly schedule and logged exercises stay the same.',()=>{
   save(next=>removeDateWorkout(next,date,id),'Planned exercise removed for this day.');
  });
 };
}
function trainingDialog(day=trainingDay??dateObj(view==='plan'?planDay:selected).getDay()){trainingDay=day;const names=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];openModal(`<h2>Weekly training schedule</h2><p class="small muted">Your recurring week. Changes apply to planned days and ChatGPT prompts; historical logs keep their recorded training type.</p><div class="training-day-tabs" role="group" aria-label="Training weekday">${[1,2,3,4,5,6,0].map(d=>`<button type="button" data-training-day="${d}" aria-pressed="${d===day}" class="${d===day?'active':''}">${names[d].slice(0,3)}</button>`).join('')}</div>${[day].map(day=>{const sessions=state.weeklyTraining.filter(x=>x.day===day);return `<section class="training-day"><div class="card-head"><h3>${names[day]}</h3><button class="btn secondary" data-add-training="${day}">${icon('plus')} Add session</button></div>${sessions.length?sessions.map(x=>swipeRecord(`<h3>${esc(x.title)}</h3><p>${esc(x.type)} · ${x.time?esc(time(x.time)):'Time flexible'}${x.duration!==null?' · '+x.duration+' min':''}${x.intensity?' · '+esc(x.intensity):''}</p>`,[{kind:'copy',icon:'copy',label:'Copy',attrs:`data-copy-training="${esc(x.id)}"`},{kind:'edit',icon:'edit',label:'Edit',attrs:`data-edit-training="${esc(x.id)}"`},{kind:'delete',icon:'trash',label:'Delete',attrs:`data-delete-training="${esc(x.id)}"`}],x.title)).join(''):'<p class="small muted">No sessions · rest day</p>'}</section>`;}).join('')}<div class="modal-actions"><button class="btn secondary" data-close>Close</button></div>`);$('#modal').querySelectorAll('[data-training-day]').forEach(b=>b.onclick=()=>{$('#modal').close();trainingDialog(Number(b.dataset.trainingDay));});$('#modal').querySelectorAll('[data-add-training]').forEach(b=>b.onclick=()=>{$('#modal').close();trainingForm({day:Number(b.dataset.addTraining),type:'Weights',title:'',time:'',duration:null,intensity:'Moderate'});});$('#modal').querySelectorAll('[data-copy-training]').forEach(b=>b.onclick=()=>{$('#modal').close();trainingForm(state.weeklyTraining.find(x=>x.id===b.dataset.copyTraining),true);});$('#modal').querySelectorAll('[data-edit-training]').forEach(b=>b.onclick=()=>{$('#modal').close();trainingForm(state.weeklyTraining.find(x=>x.id===b.dataset.editTraining));});$('#modal').querySelectorAll('[data-delete-training]').forEach(b=>b.onclick=()=>{const id=b.dataset.deleteTraining;$('#modal').close();confirmDialog('Delete this recurring session?','This removes it from your weekly schedule, leaving historical food and training logs intact.',()=>{state.weeklyTraining=state.weeklyTraining.filter(x=>x.id!==id);persist();render();trainingDialog();});});}
function trainingForm(session,copyOpen=false){const names=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];openModal(`<h2>${session.id?'Edit':'Add'} training session</h2><form id="training-form"><div class="fields"><label class="field">Day<select name="day">${names.map((n,i)=>`<option value="${i}" ${i===session.day?'selected':''}>${n}</option>`).join('')}</select></label><label class="field">Training type<select name="type">${['BJJ','Weights','Walk','Rest','Other'].map(t=>`<option ${t===session.type?'selected':''}>${t}</option>`).join('')}</select></label><label class="field wide">Session name<input name="title" maxlength="150" value="${esc(session.title)}" required placeholder="e.g. Upper body or Jiu-jitsu"></label><label class="field">Start time (optional)<input name="time" type="time" value="${session.time}"></label><label class="field">Duration in minutes (optional)<input name="duration" type="number" min="0" max="600" step="1" value="${session.duration??''}"></label><label class="field wide">Intensity<select name="intensity">${['Light','Moderate','Hard'].map(i=>`<option value="${i}" ${i===normalizeIntensity(session.intensity)?'selected':''}>${i}</option>`).join('')}</select></label></div><details style="margin-top:20px" ${copyOpen?'open':''}><summary><strong>Copy workout to other days</strong></summary><div class="hint">Copies add this workout to your recurring schedule with the same time, duration and intensity. Existing workouts and historical logs stay intact.</div><label class="check" style="margin:14px 0"><input type="checkbox" name="copyWorkoutAll" id="copy-workout-all"> Entire Monday–Sunday week</label><div class="copy-grid" id="copy-workout-days">${[1,2,3,4,5,6,0].map(day=>`<label class="check"><input type="checkbox" name="copyWorkoutDays" value="${day}"> ${names[day]}</label>`).join('')}</div><p class="small muted">The workout’s selected day is saved once and excluded from additional copies.</p></details><div class="modal-actions"><button type="button" class="btn secondary" data-close>Cancel</button><button class="btn">Save workout & selected copies</button></div></form>`);$('#copy-workout-all').onchange=e=>$('#copy-workout-days').querySelectorAll('input').forEach(x=>x.disabled=e.target.checked);$('#training-form').onsubmit=e=>{e.preventDefault();try{const form=new FormData(e.target),raw=Object.fromEntries(form);const days=raw.copyWorkoutAll==='on'?[0,1,2,3,4,5,6]:form.getAll('copyWorkoutDays').map(Number);trainingDay=Number(raw.day);const count=saveWorkout(state,{...raw,day:Number(raw.day),duration:raw.duration===''?null:Number(raw.duration)},days,session.id||null);persist();$('#modal').close();render();trainingDialog();toast(`Workout saved${count?` with ${count} copies`:''}.`);}catch(err){toast(err.message);}};}

function usualDialog(){openModal(`<div class="card-head"><h2>Your usual foods</h2><button class="btn" id="new-usual">${icon('plus')} Add food</button></div><p class="small muted">Edit your own portions and macros. Changes here don’t alter meals you already logged.</p>${state.usualFoods.length?state.usualFoods.map((m,i)=>swipeRecord(`<h3>${esc(m.name)}</h3><p>${esc(m.portion)}</p><p>${fmt(m.calories)} kcal · P ${fmt(m.protein)} · C ${fmt(m.carbs)} · F ${fmt(m.fat)}</p>${sourceInfoHTML(m)}<button class="btn soft" data-use-usual="${i}">Add to plan</button>`,[{kind:'edit',icon:'edit',label:'Edit',attrs:`data-edit-usual="${i}"`},{kind:'delete',icon:'trash',label:'Delete',attrs:`data-delete-usual="${i}"`}],m.name)).join(''):'<div class="empty">No usual foods yet. Add your first food above.</div>'}<div class="modal-actions"><button class="btn secondary" data-close>Close</button></div>`);$('#new-usual').onclick=()=>{$('#modal').close();mealDialog(null,false,null,true);};$('#modal').querySelectorAll('[data-use-usual]').forEach(b=>b.onclick=()=>{$('#modal').close();mealDialog({...state.usualFoods[Number(b.dataset.useUsual)],id:undefined},true,null,false,'manual',selected);});$('#modal').querySelectorAll('[data-edit-usual]').forEach(b=>b.onclick=()=>{$('#modal').close();mealDialog(state.usualFoods[Number(b.dataset.editUsual)],false,null,true);});$('#modal').querySelectorAll('[data-delete-usual]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.deleteUsual);$('#modal').close();confirmDialog('Remove usual food?',state.usualFoods[i].name,()=>{state.usualFoods.splice(i,1);persist();usualDialog();});});}
function mealDialog(meal=null,planned=true,index=null,usual=false,initialMode='manual',entryDate=null,{savedOnly=false,offerSaveToCatalog=false}={}){const cameraFirst=initialMode==='barcode',libraryOnly=usual||savedOnly,explicitCatalog=savedOnly||offerSaveToCatalog;let lookup;const source=entryDate||(planned?planDay:selected),switchable=!libraryOnly&&!meal?.id&&index===null,destLabel=value=>value?'Add to plan':'Log as eaten',m={...(meal||{name:'',portion:'',calories:'',protein:'',carbs:'',fat:''}),time:meal?.time||currentMealTime()};openModal(`<h2>${cameraFirst?'Scan a barcode':savedOnly?(meal?.id?'Edit saved food':'Add saved food'):usual?(meal?'Edit usual food':'Add usual food'):switchable?'Add food':planned?'Edit planned meal':'Edit eaten meal'}</h2><p class="small muted">${cameraFirst?'Scan a packaged food, then review the portion before adding it.':`Enter the nutrition for one serving. ${savedOnly?'Save it for later without adding it to your plan or food log.':usual?'Save it for quick reuse.':'Save here and optionally copy that serving to other days.'}`}</p><form id="meal-form">${switchable?`<label class="field quick-destination">Add to<select name="destination" id="meal-destination"><option value="plan" ${planned?'selected':''}>Meal plan (not eaten)</option><option value="actual" ${!planned?'selected':''}>Food log (already eaten)</option></select></label><p class="small muted" id="meal-destination-note">${planned?'Does not count toward logged intake until you mark it eaten.':'Counts in your daily intake.'}</p>`:''}<div class="filter-row meal-entry-tabs" role="group" aria-label="Choose meal entry method">${[['manual','Manual'],['search','Search foods'],...(!libraryOnly?[['usual','Usual foods'],['saved','Saved foods'],['recipe','Recipes']]:[])].map(([id,label])=>`<button type="button" data-meal-mode="${id}" aria-pressed="${id==='manual'}" class="${id==='manual'?'active':''}">${label}</button>`).join('')}${!cameraFirst?inlineScanButton('meal-scan-barcode'):''}</div><div id="meal-search-source" hidden>${foodLookupHTML(cameraFirst,true)}</div><details class="form-group" id="meal-source-disclosure" ${m.foodSource||m.foodSources?.length?'':'hidden'}><summary>Nutrition sources</summary><div id="meal-source-info">${sourceInfoHTML(m)}</div></details>${!libraryOnly?`<div id="meal-usual-source" hidden><label class="field" style="margin-bottom:18px">Fill from Usual foods<select id="meal-usual"><option value="">Choose a saved food…</option>${state.usualFoods.map((f,i)=>`<option value="${i}">${esc(f.name)}</option>`).join('')}</select></label></div>`:''}${!libraryOnly?`<div id="meal-saved-source" hidden><label class="field" style="margin-bottom:12px">Search saved foods<input id="meal-saved-query" type="search" placeholder="Food name or portion"></label><div id="meal-saved-matches"></div></div><div id="meal-recipe-source" hidden><label class="field" style="margin-bottom:18px">Fill from Recipes<select id="meal-recipe"><option value="">Choose a recipe…</option>${state.recipes.map((r,i)=>`<option value="${i}">${esc(r.name)}</option>`).join('')}</select></label></div>`:''}<div id="meal-manual-fields"><div class="fields"><label class="field wide">Meal / food name<input name="name" required maxlength="150" value="${esc(m.name)}"></label>${!libraryOnly?`<label class="field">Meal date<input name="date" type="date" required value="${source}"></label>`:''}${usual?`<label class="field">Meal type<select name="category"><option value="">Uncategorized</option>${USUAL_FOOD_CATEGORIES.map(([key,label])=>`<option value="${key}" ${m.category===key?'selected':''}>${label}</option>`).join('')}</select></label>`:''}${savedOnly?`<input type="hidden" name="time" value="${m.time}">`:`<label class="field">${usual?'Usual time':'Meal time'}<input name="time" type="time" required value="${m.time}"></label>`}<label class="field wide">Portion / ingredients<textarea name="portion" rows="4" required maxlength="1000" placeholder="Include amount and units">${esc(m.portion)}</textarea></label><label class="field wide">Serving multiplier<input name="servings" id="meal-servings" type="number" min="0.01" max="100" step="0.01" value="${m.servings||1}"><span class="small muted">Scale the current base portion and all macros together. 0.5 = half; 1.5 = one and a half.</span></label>${['calories','protein','carbs','fat'].map(k=>`<label class="field">${k==='calories'?'Calories (kcal)':k[0].toUpperCase()+k.slice(1)+' (g)'}<input name="${k}" type="number" min="0" max="10000" step="0.01" required value="${m[k]}"></label>`).join('')}</div>${!libraryOnly?`<details class="form-group"><summary>Goals after this meal</summary><div id="meal-goal-preview" class="meal-goal-preview"></div></details><label class="check"><input type="checkbox" name="saveUsual"> Also save as a usual food</label>${offerSaveToCatalog?'<label class="check"><input type="checkbox" name="saveToCatalog"> Add to saved foods</label>':''}<details style="margin-top:18px"><summary>${icon('copy')} Copy this meal to other days</summary><div class="hint">Copies add servings; they do not replace meals. Future meals normally belong in your meal plan. Eaten-food copies are recorded only when you choose that destination.</div><div class="fields"><label class="field">Week containing dates<input name="copyWeek" id="copy-week" type="date" value="${weekStart(source)}"></label><label class="field">Copy destination<select name="copyDestination"><option value="plan">Meal plan (not eaten)</option><option value="actual">Eaten-food log</option></select></label></div><label class="check" style="margin:15px 0"><input type="checkbox" name="copyAll" id="copy-all"> Entire Monday–Sunday week</label><div id="copy-days" class="copy-grid"></div><p class="small muted">The saved meal’s date is excluded from copies. For another week, choose a date within that week above.</p></details>`:''}</div><div class="modal-actions"><button class="btn secondary" type="button" data-close>Cancel</button><button class="btn" id="save-meal">${savedOnly?'Save to saved foods':usual?'Save usual food':switchable?destLabel(planned):planned?'Save planned meal':'Save eaten meal'}</button></div></form>`);
 const setMealMode=mode=>{if(mode!=='search')lookup?.stop();for(const [id,key] of [['meal-search-source','search'],['meal-usual-source','usual'],['meal-saved-source','saved'],['meal-recipe-source','recipe'],['meal-manual-fields','manual']]){const el=$('#'+id);if(el)el.hidden=mode!==key;}$('#save-meal').hidden=mode!=='manual';$('#meal-form').querySelectorAll('[data-meal-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.mealMode===mode);b.setAttribute('aria-pressed',String(b.dataset.mealMode===mode));});};$('#meal-form').querySelectorAll('[data-meal-mode]').forEach(b=>b.onclick=()=>{if(b.dataset.mealMode==='search'){lookup?.stop();$('.food-text-search').hidden=false;}setMealMode(b.dataset.mealMode);});if(initialMode!=='manual')setMealMode(cameraFirst?'search':initialMode);
 let servingMeal=structuredClone(m),servingInput=$('#meal-servings');const fields=()=>$('#meal-form').elements;const readServing=()=>{const f=Object.fromEntries(new FormData($('#meal-form')));return {...servingMeal,...validateMeal({...f,servings:Number(f.servings)||1,...Object.fromEntries(NUTRIENTS.map(k=>[k,Number(f[k])]))})};};const fillServing=food=>{food={...food,time:food.time||currentMealTime()};setMealMode('manual');servingMeal=structuredClone(food);$('#meal-source-info').innerHTML=sourceInfoHTML(food);$('#meal-source-disclosure').hidden=!(food.foodSource||food.foodSources?.length);for(const key of ['name','portion','time',...NUTRIENTS])fields().namedItem(key).value=food[key];servingInput.value=food.servings||1;};servingInput.oninput=()=>{try{const food=readServing(),multiplier=Number(servingInput.value),scaled=scaleMeal(food,multiplier);if(explicitCatalog&&scaled.foodSource){scaled.foodSource={...scaled.foodSource,amount:Number((scaled.foodSource.amount*multiplier/(servingMeal.servings||1)).toPrecision(12))};scaled.foodSource=validateMeal(scaled).foodSource;}servingMeal=scaled;for(const key of ['portion',...NUTRIENTS])fields().namedItem(key).value=servingMeal[key];}catch(err){toast(err.message);}};$('#meal-form').addEventListener('input',e=>{if(!['portion',...NUTRIENTS].includes(e.target?.name))return;if(servingMeal.foodSource)servingMeal.foodSource.manualAdjusted=true;if(servingMeal.foodSources)servingMeal.foodSources.forEach(x=>x.manualAdjusted=true);$('#meal-source-info').innerHTML=sourceInfoHTML(servingMeal);if(e.target.name==='portion'){delete servingMeal.ingredients;delete servingMeal.recipeId;}delete servingMeal.servingBase;delete servingMeal.servings;servingInput.value=1;});
 lookup=bindFoodLookup(food=>{fillServing({...food,time:fields().namedItem('time').value||m.time});if(!libraryOnly){$('#meal-usual').value='';$('#meal-recipe').value='';}$('#meal-form').dispatchEvent?.(new Event('input',{bubbles:true}));},explicitCatalog?{saveToCatalog:false,successText:'Food loaded. Review the entry before saving.'}:{});if(cameraFirst)void lookup.startScan();else $('#meal-scan-barcode').onclick=()=>{$('.food-text-search').hidden=true;setMealMode('search');void lookup.startScan();};
 if(!libraryOnly){const updateMealGoals=()=>{try{const values=Object.fromEntries(new FormData($('#meal-form'))),toPlan=switchable?(values.destination??(planned?'plan':'actual'))!=='actual':planned,date=values.date||source;if(!validDate(date))return;const base=toPlan?(state.plans[date]?.meals||[]).filter((x,i)=>!x.skipped&&(date!==source||i!==index)):dayIntake(state.days[date]).filter(x=>date!==source||x.id!==meal?.id);const total=totals([...base,Object.fromEntries(NUTRIENTS.map(k=>[k,Number(values[k])||0]))]);$('#meal-goal-preview').innerHTML=`<h3>After saving this meal · ${pretty(date)}</h3>${nutritionLabel(target(date))}${macroHTML(total,target(date),toPlan?'Planned':'Logged')}<p class="small muted">${target(date).historical?'Uses this date’s saved goals.':'Uses this date’s scheduled workouts.'} Food values are not altered to match goals.</p>`;}catch{}};$('#meal-form').addEventListener('input',updateMealGoals);updateMealGoals();const showSaved=()=>{const results=$('#meal-saved-matches');results.innerHTML=indexedFilter(state.savedFoods,$('#meal-saved-query').value).slice(0,10).map(({item:m,index})=>`<div class="quick-plan-row"><div class="quick-plan-text"><strong>${esc(m.name)}</strong><small>${esc(m.portion)}</small></div><button class="btn soft" type="button" data-pick-saved="${index}" aria-label="Use ${esc(m.name)}">Use</button></div>`).join('')||'<p class="small muted">No matching saved foods.</p>';results.querySelectorAll('[data-pick-saved]').forEach(b=>b.onclick=()=>{const food=state.savedFoods[Number(b.dataset.pickSaved)];if(food){fillServing({...food,id:undefined,planMealId:undefined});updateMealGoals();}});};$('#meal-saved-query').oninput=showSaved;showSaved();if(switchable)$('#meal-destination').onchange=e=>{const toPlan=e.target.value==='plan';$('#save-meal').textContent=destLabel(toPlan);$('#meal-destination-note').textContent=toPlan?'Does not count toward logged intake until you mark it eaten.':'Counts in your daily intake.';updateMealGoals();};$('#meal-usual').onchange=e=>{if(e.target.value==='')return;const food=state.usualFoods[Number(e.target.value)];fillServing({...food,id:undefined,planMealId:undefined});$('#meal-recipe').value='';updateMealGoals();};$('#meal-recipe').onchange=e=>{if(e.target.value==='')return;fillServing(recipeMeal(state.recipes[Number(e.target.value)]));$('#meal-usual').value='';updateMealGoals();};const updateDays=()=>{const start=$('#copy-week').value;if(!start)return;$('#copy-days').innerHTML=range(start,'week').map(k=>`<label class="check"><input type="checkbox" name="copyDates" value="${k}"> ${dateObj(k).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}</label>`).join('');};updateDays();$('#copy-week').onchange=updateDays;$('#copy-all').onchange=e=>$('#copy-days').querySelectorAll('input').forEach(x=>{x.disabled=e.target.checked;});}
 $('#meal-form').onsubmit=e=>{
  e.preventDefault();
  try{
   const form=new FormData(e.target),raw=Object.fromEntries(form);
   for(const k of NUTRIENTS)raw[k]=Number(raw[k]);
   const clean=validateMeal({...servingMeal,...raw,...(meal?.planMealId?{planMealId:meal.planMealId}:{}),servings:raw.servings===undefined?(servingMeal.servings||1):Number(raw.servings)});
   const toPlan=switchable?(raw.destination??(planned?'plan':'actual'))!=='actual':planned,newState=structuredClone(state),date=raw.date;
   const alsoSaved=offerSaveToCatalog&&raw.saveToCatalog==='on';
   let count=0,added=null;
   if(savedOnly){
    if(meal?.id){
     const oldIndex=newState.savedFoods.findIndex(x=>x.id===meal.id);
     if(oldIndex<0)throw Error('This saved food no longer exists.');
     if(newState.savedFoods.some(x=>x.id!==meal.id&&catalogFoodKey(x)===catalogFoodKey(clean)))throw Error('Another saved food already has this serving.');
     newState.savedFoods.splice(oldIndex,1);
     added=saveCatalogFood(newState,clean,()=>meal.id);
    }else added=saveCatalogFood(newState,clean);
   }
   else if(usual){
    delete clean.planMealId;delete clean.originalPlan;delete clean.skipped;
    if(meal?.id)newState.usualFoods=newState.usualFoods.map(x=>x.id===meal.id?{...clean,id:x.id}:x);
    else newState.usualFoods.push({...clean,id:crypto.randomUUID()});
   }else{
    if(!validDate(date))throw Error('Choose a valid meal date.');
    const copyTo=copyDates(raw.copyWeek,form.getAll('copyDates'),raw.copyAll==='on',date);
    if(toPlan){
     if(index!==null){
      const savedIndex=meal?.id?newState.plans[source].meals.findIndex(x=>x.id===meal.id):index;
      if(savedIndex<0)throw Error('This planned meal changed in another tab. Reopen it before editing.');
      newState.plans[source].meals.splice(savedIndex,1);
     }
     applyMeals(newState,[{...clean,date,...(meal?.id?{id:meal.id}:{})}],'plan');
    }else{
     if(meal?.id){newState.days[source].meals=newState.days[source].meals.filter(x=>x.id!==meal.id);newState.days[source].complete=false;}
     applyMeals(newState,[{...clean,date}],'actual');
    }
    if(raw.saveUsual==='on')applyMeals(newState,[clean],'usual');
    if(alsoSaved)saveCatalogFood(newState,clean);
    count=applyMeals(newState,copyTo.map(date=>({...clean,date,planMealId:undefined})),raw.copyDestination);
   }
   if(!commitQuick(newState))return;
   if(savedOnly){
    listQueries.foods='';
    listPages.foods=Math.floor(savedFoodRows(state.savedFoods).findIndex(({item})=>item.id===added.id)/10);
   }else if(!usual){
    if(!toPlan||view==='today')selected=date;
    if(toPlan){planDay=date;planStart=weekStart(date);}
   }
   $('#modal').close();render();
   toast(savedOnly?(meal?.id?'Saved food updated.':'Added to Saved foods.'):usual?'Usual food saved.':`${toPlan?'Added to meal plan':'Logged as eaten'}${count?` with ${count} copies`:''}.${alsoSaved?' Also added to Saved foods.':''}`);
  }catch(err){toast(err.message);}
 };
}
function importDialog(destination='plan',entryDate=selected){destination=['actual','plan','usual'].includes(destination)?destination:'plan';let currentPrompt='',stampSource='Manually confirmed date/time',reading=0;openModal(`<h2>Import meals & macros</h2><div class="filter-row" role="group" aria-label="Meal import steps"><button type="button" data-import-step="import" aria-pressed="true" class="active">Import meals</button><button type="button" data-import-step="food" aria-pressed="false">Food prompt</button><button type="button" data-import-step="photo" aria-pressed="false">Photo prompt</button></div><div id="food-prompt-step" hidden><h3>Request import-ready macros</h3><p class="small muted">Describe a food here, or leave it blank for a reusable template you can paste into ChatGPT before your next food question.</p><div class="fields"><label class="field wide">Food & portion (optional)<textarea id="food-prompt-description" rows="4" maxlength="5000" placeholder="e.g. turkey and cheese sandwich: 2 slices sourdough, 4 oz turkey, 1 slice cheese; no mayo"></textarea></label><label class="field">Meal date<input type="date" id="food-prompt-date" value="${entryDate}" required></label><label class="field">Meal time<input type="time" id="food-prompt-time" value="${currentMealTime()}" required></label></div><button class="btn" id="copy-food-template" type="button" style="margin-top:16px">${icon('copy')} Copy food prompt</button><div id="food-prompt-result" hidden><p class="small muted">Paste this prompt into ChatGPT. Request your food’s macros, copy its JSON response, then return to Import meals to review and save.</p><a class="btn secondary" href="https://chatgpt.com/" target="_blank" rel="noopener">Open ChatGPT ↗</a><details class="form-group"><summary>Read food prompt</summary><label class="field"><span class="sr-only">Food prompt</span><textarea id="food-prompt-output" class="prompt-box" readonly></textarea></label></details></div></div><div id="photo-prompt-step" hidden><details open><summary><strong>1. Create a photo / meal prompt</strong></summary><div class="hint">Select the same original photo here to read its capture time when available, then attach that photo separately in ChatGPT. This app does not upload your photo.</div><label class="field">Optional original photo<input type="file" id="meal-photo" accept="image/*"></label><p id="photo-status" class="small muted">Photos without capture metadata need a manually confirmed date and time.</p><div class="fields"><label class="field">Capture / meal date<input type="date" id="photo-date"></label><label class="field">Capture / meal time<input type="time" id="photo-time"></label><label class="field wide">Portion & ingredient notes<textarea id="photo-context" placeholder="e.g. 2 tacos, 93% lean beef, corn tortillas; amounts if known"></textarea></label></div><button class="btn secondary" type="button" id="make-photo-prompt" style="margin:15px 0">Generate photo / meal prompt</button><div id="photo-prompt-result" hidden><div class="actions" style="margin:12px 0"><button class="btn soft" id="copy-photo-prompt" type="button">Copy prompt</button><a class="btn secondary" href="https://chatgpt.com/" target="_blank" rel="noopener">Open ChatGPT ↗</a></div><details class="form-group"><summary>Read photo prompt</summary><label class="field"><span class="sr-only">Photo prompt</span><textarea id="photo-prompt-output" class="prompt-box" readonly></textarea></label></details></div></details></div><div id="meal-import-step"><h3>Paste ChatGPT’s JSON response</h3><p class="small muted">Need the right format? Use Food prompt for text questions or Photo prompt for a meal photo. Import one meal or several, then confirm the portions and macros below.</p><button class="btn soft" id="paste-meal-response" type="button" style="margin-bottom:12px">Paste & review</button><label class="field">Meal data<textarea id="meal-json" class="prompt-box" placeholder='{"schemaVersion":1,"meals":[{"date":"2026-10-12","time":"12:00","name":"…","portion":"…","calories":500,"protein":30,"carbs":50,"fat":20}]}'></textarea></label><label class="field small" style="margin-top:10px">Or choose a JSON file<input type="file" id="meal-json-file" accept=".json,application/json"></label><button class="btn" id="preview-meals" type="button" style="margin-top:15px">Validate & review meals</button><div id="meal-import-review"></div></div><div class="modal-actions"><button class="btn secondary" data-close>Close</button></div>`);
 $('#modal').querySelectorAll('[data-import-step]').forEach(b=>b.onclick=()=>{const step=b.dataset.importStep;$('#food-prompt-step').hidden=step!=='food';$('#photo-prompt-step').hidden=step!=='photo';$('#meal-import-step').hidden=step!=='import';$('#modal').querySelectorAll('[data-import-step]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});});$('#modal').addEventListener('close',()=>{reading++;},{once:true});
 $('#copy-food-template').onclick=()=>{try{const prompt=foodPrompt({date:$('#food-prompt-date').value,time:$('#food-prompt-time').value,description:$('#food-prompt-description').value});$('#food-prompt-output').value=prompt;$('#food-prompt-result').hidden=false;copy(prompt,'#food-prompt-output');}catch(err){toast(err.message);}};
 $('#paste-meal-response').onclick=async()=>{try{if(!navigator.clipboard?.readText)throw Error('Clipboard reading is unavailable.');const field=$('#meal-json'),text=await navigator.clipboard.readText();if(!$('#modal').open||$('#meal-json')!==field)return;if(!text.trim())throw Error('Clipboard is empty.');if(text.length>1e6)throw Error('Use a response under 1MB.');$('#meal-json').value=text;$('#meal-import-review').innerHTML='';$('#preview-meals').onclick();}catch(err){toast('Paste the JSON into Meal data, then tap Validate & review meals.');$('#meal-json')?.focus();}};
 $('#meal-photo').onchange=async e=>{const file=e.target.files?.[0],token=++reading;if(!file)return;$('#photo-date').value='';$('#photo-time').value='';stampSource='Capture metadata unavailable; use manually confirmed values if entered';try{if(file.size>30e6)throw Error('Use a photo under 30MB.');const stamp=captureTime(await file.arrayBuffer());if(token!==reading)return;if(stamp){$('#photo-date').value=stamp.date;$('#photo-time').value=stamp.time;stampSource=stamp.source;$('#photo-status').textContent=`Capture time found: ${stamp.date} ${stamp.time}. Confirm it matches your local meal time.`;}else $('#photo-status').textContent='No readable original capture time found. Enter the date/time from your photo’s Details screen, or leave them blank and fill them during import.';}catch(err){$('#photo-status').textContent=err.message;}};
 for(const sel of ['#photo-date','#photo-time'])$(sel).oninput=()=>{stampSource='Date/time manually confirmed by user';};
 $('#make-photo-prompt').onclick=()=>{currentPrompt=photoPrompt({date:$('#photo-date').value,time:$('#photo-time').value,source:stampSource,context:$('#photo-context').value});$('#photo-prompt-output').value=currentPrompt;$('#photo-prompt-result').hidden=false;};
 $('#copy-photo-prompt').onclick=()=>{if(!currentPrompt){toast('Generate your prompt first.');return;}copy(currentPrompt);};
 const invalidate=()=>{$('#meal-import-review').innerHTML='';};$('#meal-json').oninput=invalidate;
 $('#meal-json-file').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>1e6)throw Error('Use a JSON file under 1MB.');$('#meal-json').value=await file.text();invalidate();}catch(err){toast(err.message);}};
 $('#preview-meals').onclick=()=>{try{const entries=parseMeals($('#meal-json').value);$('#meal-import-review').innerHTML=`<div class="banner success">${entries.length} meal(s) ready for review. Edit any estimates below. Missing dates default to the selected day and missing times to the current local time; confirm them before saving.</div><form id="meal-import-form"><label class="field">Save to<select name="destination"><option value="actual" ${destination==='actual'?'selected':''}>Eaten-food log</option><option value="plan" ${destination==='plan'?'selected':''}>Meal plan (not eaten)</option><option value="usual" ${destination==='usual'?'selected':''}>Usual foods only</option></select></label>${entries.map((m,i)=>`<details class="import-entry" ${i===0?'open':''}><summary>Meal ${i+1} · ${esc(m.name)}</summary><div class="fields"><label class="field wide">Name<input name="name-${i}" value="${esc(m.name)}" required maxlength="150"></label><label class="field">Date<input type="date" name="date-${i}" value="${m.date||$('#photo-date').value||entryDate}" required></label><label class="field">Time<input type="time" name="time-${i}" value="${m.time||$('#photo-time').value||currentMealTime()}" required></label><label class="field wide">Portions & assumptions<textarea name="portion-${i}" rows="4" required maxlength="1000">${esc(m.portion)}</textarea></label>${['calories','protein','carbs','fat'].map(k=>`<label class="field">${k==='calories'?'Calories (kcal)':k+' (g)'}<input type="number" name="${k}-${i}" min="0" max="10000" step="0.1" value="${m[k]}" required></label>`).join('')}</div></details>`).join('')}<label class="check" style="margin:15px 0"><input type="checkbox" name="alsoUsual"> Also save imported meals as usual foods</label><p class="small muted">Saves add servings, including repeats. Imported food logs remain partial until you mark the day complete. Photo nutrition is approximate.</p><button class="btn">Save reviewed meals</button></form>`;
 $('#meal-import-form').querySelector('select').onchange=e=>{$('#meal-import-form').querySelectorAll('input[type=date]').forEach(x=>x.required=e.target.value!=='usual');};
 $('#meal-import-form').onsubmit=e=>{e.preventDefault();try{const f=Object.fromEntries(new FormData(e.target));const cleaned=entries.map((_,i)=>({date:f[`date-${i}`],time:f[`time-${i}`],name:f[`name-${i}`],portion:f[`portion-${i}`],...Object.fromEntries(['calories','protein','carbs','fat'].map(k=>[k,Number(f[`${k}-${i}`])]))}));const newState=structuredClone(state);const count=applyMeals(newState,cleaned,f.destination);if(f.alsoUsual==='on'&&f.destination!=='usual')applyMeals(newState,cleaned,'usual');if(newState.usualFoods.length>1000)throw Error('Your usual foods list is full. Remove an item before importing.');const previous=state;state=newState;if(!persist()){state=previous;return;}$('#modal').close();if(f.destination==='actual')selected=cleaned[0].date;if(f.destination==='plan'){planDay=cleaned[0].date;planStart=weekStart(planDay);if(view==='today')selected=planDay;}render();toast(`${count} meal(s) imported.`);}catch(err){toast(err.message);}};
 }catch(err){$('#meal-import-review').innerHTML=`<div class="banner" role="alert">${esc(err.message)}</div>`;}};
}

function bindForms(){bindHydration();bindPushSettings();bindCoachConnectionSettings();bindWeeklySharing();bindWeeklyTaskLink();bindDeviceSync();bindAccountUI();void bindHealthConnect(selected,()=>{refreshOverviewHealth();refreshMaterialTrends();});if($('#lookup-settings'))$('#lookup-settings').onsubmit=e=>{e.preventDefault();try{state.lookupSettings={proxyUrl:validateProxyUrl(Object.fromEntries(new FormData(e.target)).proxyUrl.trim())};foodClient=null;if(!persist()){dirtyView=true;return;}render();toast('Food search settings saved.');}catch(err){toast(err.message);}};if($('#backup-reminder'))$('#backup-reminder').onsubmit=e=>{e.preventDefault();const value=Number(Object.fromEntries(new FormData(e.target)).reminderDays);if(!Number.isInteger(value)||value<0||value>365){toast('Choose a valid reminder.');return;}state.backupSettings.reminderDays=value;if(!persist()){dirtyView=true;return;}render();toast('Backup reminder saved.');};if($('#checkin')){const checkinForm=$('#checkin'),editedHealthFields=new Set();checkinForm.addEventListener('input',e=>{if(['sleep','steps','weight'].includes(e.target.name))editedHealthFields.add(e.target.name);});checkinForm.onsubmit=e=>{e.preventDefault();try{const f=Object.fromEntries(new FormData(e.target)),day={...d()},limits={energyMorning:[1,10],energyAfternoon:[1,10],energyEvening:[1,10],energyBefore:[1,10],energyAfter:[1,10],sleep:[0,24],water:[0,500],weight:[1,1000],sleepQuality:[1,5],soreness:[1,5],stress:[1,5]};for(const [k,[min,max]] of Object.entries(limits))if(k in f&&(!['sleep','weight'].includes(k)||editedHealthFields.has(k))){const v=f[k]===''?null:Number(f[k]);if(v!==null&&(!Number.isFinite(v)||v<min||v>max||['sleepQuality','soreness','stress'].includes(k)&&!Number.isInteger(v)))throw Error(`Check your ${k} value.`);day[k]=v;}if('steps' in f&&editedHealthFields.has('steps'))day.steps=validateSteps(f.steps===''?null:Number(f.steps));day.recovery=f.recovery??day.recovery;state.days[selected]=day;if(!persist()){dirtyView=true;return;}render();toast('Check-in saved.');}catch(err){toast(err.message);}};}if($('#settings')){const form=$('#settings');if(panels.settings==='app'){bindAccentPicker(form);bindFontPicker(form);}form.addEventListener('input',()=>{try{if(!Object.keys(Object.fromEntries(new FormData(form))).some(k=>k.startsWith('goal-')))return;const goals=readNutritionForm(form);for(const type of ['bjj','nonBjj']){$('#macro-info-'+type).innerHTML=macroInfoHTML(goals[type]);$('#goal-calorie-summary-'+type).textContent=fmt(goals[type].calories)+' kcal';}$('#weekly-nutrition-preview').innerHTML=weeklyNutritionHTML(goals);}catch(err){$('#weekly-nutrition-preview').innerHTML=`<div class="hint" role="status">${esc(err.message)}</div>`;}});form.onsubmit=e=>{e.preventDefault();try{const raw=Object.fromEntries(new FormData(e.target));if('theme' in raw&&!APP_THEMES.has(raw.theme))throw Error('Choose an available theme.');const nutritionGoals=Object.keys(raw).some(k=>k.startsWith('goal-'))?readNutritionForm(e.target):state.nutritionGoals;const f=Object.fromEntries(Object.entries(raw).filter(([key])=>!key.startsWith('goal-')&&!['themeBase','customBase','themeAccent','customAccent','themeFont','showHydrationCheckpoints'].includes(key)));const removePreferences=[];if(currentIdentity().googleName)delete f.name;if('theme' in raw&&'themeFont' in raw){if(raw.themeFont==='')removePreferences.push('themeFont');else if(isAppFont(raw.themeFont))f.themeFont=raw.themeFont;else throw Error('Choose an available font.');}for(const [key,flag,label] of [['themeBase','customBase','base'],['themeAccent','customAccent','accent']])if('theme' in raw&&key in raw){if(raw[flag]==='on'){if(!isAccentColor(raw[key]))throw Error('Choose a valid '+label+' color.');f[key]=raw[key].toLowerCase();}else removePreferences.push(key);}for(const k of ['age','weight','startWeight','goalWeight','energyBaseline','energyGoal','hydrationGoal'])if(k in f&&f[k]!==''){const value=Number(f[k]);if(!Number.isFinite(value)||value<0||value>10000)throw Error('Enter valid profile values.');f[k]=value;}for(const k of ['energyGoal','energyBaseline'])if(k in f&&f[k]!==''&&(f[k]<1||f[k]>10))throw Error('Energy values must be 1–10 or blank.');if('hydrationGoal' in f&&f.hydrationGoal!==''&&(f.hydrationGoal<=0||f.hydrationGoal>500))throw Error('Hydration goal must be between 1 and 500 oz, or blank.');const next={...state,profile:{...state.profile,...f},nutritionGoals,nutritionSettingsVersion:NUTRITION_SETTINGS_VERSION};if(form.elements?.namedItem?.('showHydrationCheckpoints')||panels.settings==='goals')next.showHydrationCheckpoints=raw.showHydrationCheckpoints==='on';for(const key of removePreferences)delete next.profile[key];const saved=commitQuick(next);if(!saved){dirtyView=true;return;}render();if(saved)toast(panels.settings==='goals'?'Nutrition, hydration and energy goals saved.':panels.settings==='app'?'Appearance saved.':'Profile saved.');}catch(err){toast(err.message);}};}for(const control of document.querySelectorAll('#complete,[data-food-completion]'))control.onchange=e=>{const next=structuredClone(state);(next.days[selected]??=freshDay(selected,next.weeklyTraining)).complete=e.target.checked;if(e.target.checked)snapshotDay(next,selected);commitQuick(next);render();};if($('#selected-date'))$('#selected-date').onchange=e=>{if(e.target.value){const date=e.target.value;if(dirtyView){e.target.value=selected;confirmDialog('Leave without saving?','Save your current form first, or confirm to change the date.',()=>{dirtyView=false;selected=date;render();});}else{selected=date;render();}}};if($('#backup-file'))$('#backup-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>5e6)throw Error('Backup is too large (maximum 5MB).');const restored=validateBackup(JSON.parse(await file.text()));restorePreview(restored);}catch(err){toast(err.message);}};}
async function copy(text,fallbackSelector=null){try{await navigator.clipboard.writeText(text);toast('Copied. Paste into ChatGPT.');}catch{if(fallbackSelector&&$(fallbackSelector)){const detail=$(fallbackSelector).closest?.('details');if(detail)detail.open=true;$(fallbackSelector).focus();$(fallbackSelector).select();toast('Select and copy the prompt manually.');return;}if($('#modal').open&&$('#photo-prompt-output')){$('#photo-prompt-output').focus();$('#photo-prompt-output').select();toast('Select and copy the prompt manually.');return;}openModal(`<h2>Copy your prompt</h2><p>Select all and copy the text below.</p><textarea id="copy-fallback" class="prompt-box" style="width:100%" readonly>${esc(text)}</textarea><div class="modal-actions"><button class="btn" data-close>Done</button></div>`);$('#copy-fallback').focus();$('#copy-fallback').select();}}
function exportBackup(){state.backupSettings.lastExportAt=new Date().toISOString();persist();const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`fuel-and-flow-backup-${dateKey()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);if(view==='settings'&&!dirtyView)render();toast('Backup downloaded.');}
function normalizedWeek(value){if(!value)throw Error('Choose a starting date.');const s=weekStart(value);if(s!==value)throw Error('Choose a Monday as the week starting date.');return s;}
$('#app').addEventListener('input',e=>{if(e.target.id==='plan-input')importText=e.target.value;if(e.target.closest?.('form')&&!e.target.closest?.('.list-search')||e.target.id==='plan-input'||e.target.id==='import-week'){dirtyView=true;const status=$('[data-save-status]');if(status)status.textContent='Unsaved changes';}if(['plan-input','import-week'].includes(e.target.id)&&draft){draft=null;$('#import-preview').innerHTML='<div class="hint">Response changed. Validate and review it again before importing.</div>';}});
function previewImport(){try{importText=$('#plan-input').value;planStart=normalizedWeek($('#import-week').value);draft=parsePlan($('#plan-input').value,planStart);const days=Object.keys(draft).sort();$('#import-preview').innerHTML=`<div class="banner success">Seven days validated. Review estimated daily totals below.</div><div class="table-scroll"><table><thead><tr><th>Day</th><th>Meals</th><th>kcal</th><th>P / C / F</th></tr></thead><tbody>${days.map(k=>{const t=totals(draft[k].meals);return `<tr><td>${pretty(k)}</td><td>${draft[k].meals.length}</td><td>${fmt(t.calories)}</td><td>${fmt(t.protein)} / ${fmt(t.carbs)} / ${fmt(t.fat)}</td></tr>`;}).join('')}</tbody></table></div><details style="margin:15px 0"><summary>Review all meal names and portions</summary>${days.map(k=>`<h3 style="margin-top:15px">${pretty(k)}</h3>${mealsHTML(draft[k].meals,false,selected,false).replace(/<div class="meal-buttons">[\s\S]*?<\/div>/g,'')}`).join('')}</details><button class="btn" data-action="commit-import">Import reviewed week</button>`;}catch(err){draft=null;$('#import-preview').innerHTML=`<div class="banner" role="alert">${esc(err.message)}</div>`;}}
$('#app').addEventListener('change',e=>{if(e.target.closest?.('#settings,#lookup-settings,#backup-reminder,#checkin,#drink-entry,#legacy-water')){dirtyView=true;const status=$('[data-save-status]');if(status)status.textContent='Unsaved changes';}if(e.target.dataset.pantryIndex!==undefined){const item=groceryList(state,planStart).items[Number(e.target.dataset.pantryIndex)];if(!item)return;const key=item.name.toLowerCase(),pantry=new Set(state.pantry);if(e.target.checked)pantry.add(key);else pantry.delete(key);state.pantry=[...pantry];persist();render();}if(e.target.dataset.groceryIndex!==undefined){const item=groceryList(state,planStart).items[Number(e.target.dataset.groceryIndex)];if(!item)return;const checked=new Set(state.groceryChecks[planStart]||[]);if(e.target.checked)checked.add(item.key);else checked.delete(item.key);state.groceryChecks[planStart]=[...checked];persist();render();}});
attachMealSwipes($('#app'));
attachMealSwipes($('#modal'));
const guardedActions=new Set(['nav','section','prev-day','next-day','date-today','open-day','plan-day','plan-prev','plan-next','plan-today','next-week','period','coach-mode','list-page','edit-drink','delete-drink','weekly-import','open-overview-exercise','coach-fetch','dashboard-customize','material-trend-filter','material-account-menu']);
$('#app').addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b)return;if(dirtyView&&(guardedActions.has(b.dataset.action)||overviewCheckinEdit&&!['edit-overview-checkin','cancel-overview-checkin'].includes(b.dataset.action))){confirmDialog('Leave without saving?','Your current form has unsaved changes. Save it first, or confirm to leave this form.',()=>{dirtyView=false;runAction(b).catch(err=>toast(err.message));});return;}try{await runAction(b);}catch(err){toast(err.message);}});
function plannedMealIndex(button){
 const {date,id,index}=button.dataset;
 return id?(state.plans[date]?.meals.findIndex(x=>x.id===id)??-1):Number(index);
}
async function runAction(b){const action=b.dataset.action;
if(action==='material-account-menu'){openMaterialAccountMenu();return;}
if(action==='dashboard-customize'){openDashboardCustomizer();return;}
if(action==='material-trend-filter'){if(['all','bjj','nonBjj'].includes(b.dataset.filter)){materialTrendFilter=b.dataset.filter;render();}return;}
if(action==='edit-overview-checkin'){openOverviewCheckin(b.dataset.key);return;}
if(action==='cancel-overview-checkin'){cancelOverviewCheckin();return;}
if(action==='weekly-import'){draft=null;navigate('coach','import');window.scrollTo(0,0);return;}
if(action==='quick-water'){const ounces=Number(b.dataset.oz);if(!state.quickPrefs.waterOz.includes(ounces))return;const date=selected,drink=validateDrink({id:crypto.randomUUID(),type:'Water',ounces,time:currentMealTime(),calories:0,protein:0,carbs:0,fat:0});recordQuick(date,'drinks',drink,`Logged ${ounces} oz water.`);return;}
if(action==='hydration-schedule'){if(view!=='today'||panels.today!=='hydration')navigate('today','hydration');$('#hydration-schedules')?.focus?.({preventScroll:true});$('#hydration-schedules')?.scrollIntoView?.({block:'start'});return;}
if(action==='quick-water-settings'){quickWaterSettings();return;}
if(action==='quick-bjj'){quickBjjDialog();return;}
if(action==='quick-exercise'){
 const date=selected,{scheduleId}=b.dataset,choice=workoutsForDate(state,date).find(x=>x.id===scheduleId&&x.type!=='Rest');
 if(!choice||actualExercises(d()).some(x=>x.scheduleId===scheduleId||!x.exerciseLog&&x.type===choice.type))return;
 const entry={title:choice.title,type:choice.type,duration:choice.duration,time:choice.time||'',scheduleId};
 if(!Number.isInteger(entry.duration)||entry.duration<1)exerciseDialog(date,entry);else saveOverviewExercise(date,entry);
 return;
}
if(action==='add-exercise'){exerciseDialog(selected,{time:selected===dateKey()?currentMealTime():''});return;}
if(action==='edit-exercise'){const date=b.dataset.date||selected,entry=actualExercises(state.days[date]).find(x=>x.id===b.dataset.id);if(entry)exerciseDialog(date,entry,true);return;}
if(['quick-eat','quick-portion','quick-extra'].includes(action)){const {date,id}=b.dataset,meal=state.plans[date]?.meals.find(x=>x.id===id);if(!meal)return;if(action==='quick-eat')quickPlan(date,id);else if(action==='quick-portion')portionSheet(date,meal,q=>quickPlan(date,id,q));else confirmDialog('Log another serving?',`${meal.name} · ${meal.portion}`,()=>{try{quickPlan(date,id,1,true);}catch(err){toast(err.message);}});return;}
if(action==='section'){const next=resolveRoute(b.dataset.group,b.dataset.panel);view=next.view;panels[view]=next.panel;listPages.foods=0;render();window.scrollTo(0,0);}
if(action==='list-page'){const key=b.dataset.list;if(key in listPages){listPages[key]=Math.max(0,Number(b.dataset.page)||0);render();window.scrollTo(0,0);}}
if(action==='clear-filter'){listQueries[b.dataset.list]='';listPages[b.dataset.list]=0;render();}
if(action==='grocery-filter'){if(['buy','all','checked'].includes(b.dataset.filter)){groceryFilter=b.dataset.filter;listPages.groceries=0;render();}}
if(action==='new-usual')mealDialog(null,false,null,true);
if(action==='new-saved-food')mealDialog(null,false,null,false,'manual',null,{savedOnly:true});
if(action==='new-recipe')recipeEditor();
if(action==='use-library'){const i=Number(b.dataset.index),kind=b.dataset.kind,food=kind==='recipe'?(state.recipes[i]?recipeMeal(state.recipes[i]):null):(kind==='saved'?state.savedFoods:state.usualFoods)[i];if(!food)return;mealDialog({...food,id:undefined,planMealId:undefined},b.dataset.destination!=='actual',null,false,'manual',selected);}
if(action==='move-to-usual'){const recipe=b.dataset.kind==='recipe',item=(recipe?state.recipes:state.savedFoods)[Number(b.dataset.index)];if(!item)return;const food=recipe?recipeMeal(item):item;const clean=validateMeal({...food,time:food.time||currentMealTime()});if(state.usualFoods.some(m=>catalogFoodKey(m)===catalogFoodKey(clean))){toast('This serving is already in Usual foods.');return;}confirmDialog('Move to Usual foods?',item.name+(recipe?' will become a single-serving usual food. The original recipe will be removed.':' will be removed from Saved foods.')+' Previous logs are unchanged.',()=>{const next=structuredClone(state);next.usualFoods.push({...clean,id:crypto.randomUUID()});if(recipe)next.recipes=next.recipes.filter(x=>x.id!==item.id);else next.savedFoods=next.savedFoods.filter(x=>x.id!==item.id);if(commitQuick(next)){render();toast('Moved to Usual foods.');}});return;}
if(action==='archive-usual'){const food=state.usualFoods[Number(b.dataset.index)];if(!food)return;const next=structuredClone(state),existing=next.savedFoods.some(m=>catalogFoodKey(m)===catalogFoodKey(food));if(!existing)saveCatalogFood(next,food);next.usualFoods=next.usualFoods.filter(x=>x.id!==food.id);next.quickPrefs.pins=next.quickPrefs.pins.filter(id=>id!==food.id);if(commitQuick(next)){render();toast('Moved to Saved foods. Previous logs are unchanged.');}return;}
if(action==='edit-library'){const i=Number(b.dataset.index);if(b.dataset.kind==='recipe')recipeEditor(state.recipes[i]);else if(b.dataset.kind==='saved'){const item=state.savedFoods[i];if(item)mealDialog(item,false,null,false,'manual',null,{savedOnly:true});}else mealDialog(state.usualFoods[i],false,null,true);}
if(action==='delete-library'&&b.dataset.kind==='saved'){const food=state.savedFoods[Number(b.dataset.index)];if(food)confirmDialog('Remove saved food?',food.name+' will be removed from Saved foods only.',()=>{const next=structuredClone(state);next.savedFoods=next.savedFoods.filter(m=>m.id!==food.id);if(commitQuick(next)){render();toast('Saved food removed.');}});return;}
if(action==='delete-library'){const recipe=b.dataset.kind==='recipe',list=recipe?state.recipes:state.usualFoods,item=list[Number(b.dataset.index)];if(item)confirmDialog(recipe?'Delete recipe?':'Remove usual food?',item.name+'. Existing logged meals stay intact.',()=>{if(recipe)state.recipes=state.recipes.filter(x=>x.id!==item.id);else state.usualFoods=state.usualFoods.filter(x=>x.id!==item.id);persist();render();toast('Library item removed.');});}
if(action==='edit-drink'){const drink=(d().drinks||[]).find(x=>x.id===b.dataset.id);if(drink)drinkDialog(drink);}
if(action==='delete-drink'){const date=selected;confirmDialog('Delete drink?','Remove this serving from hydration and calorie totals?',()=>{const day=state.days[date];day.drinks=(day.drinks||[]).filter(x=>x.id!==b.dataset.id);day.complete=false;persist();render();});}
if(action==='find-food'){openModal(`<h2>Find a food</h2>${inlineScanButton('find-scan-barcode')}${foodLookupHTML(false,true)}<div class="modal-actions"><button class="btn secondary" data-close>Close</button></div>`);const lookup=bindFoodLookup(food=>{$('#modal').close();render();mealDialog(food,true,null,false,'manual',selected);},{applyLabel:'Save & use food'});$('#find-scan-barcode').onclick=lookup.startScan;}

if(action==='recipes')recipeDialog();
if(action==='pantry')pantryDialog();
if(action==='swap-plan')swapDialog(b.dataset.date,plannedMealIndex(b));
if(action==='toggle-skip-plan'){const meal=state.plans[b.dataset.date]?.meals[Number(b.dataset.index)];if(meal){meal.skipped=!meal.skipped;persist();render();}}
if(action==='copy-day-stats')await copy(dailyFeedbackPrompt(state,selected));
if(action==='copy-week-review')copy(reviewPrompt(state,selected,'week'));
if(action==='check-update')await checkForUpdate();
if(action==='apply-update'&&updateAvailable&&!updateChecking){if(swRegistration?.waiting)swRegistration.waiting.postMessage({type:'SKIP_WAITING'});location.reload();}
if(action==='nav'){if(view==='today'&&b.dataset.view==='plan'&&b.dataset.panel==='meals')planFromToday=true;navigate(b.dataset.view,b.dataset.panel);}
if(action==='prev-day'||action==='next-day'){selected=addDays(selected,action==='prev-day'?-1:1);render();}
if(action==='open-day'){selected=b.dataset.date;navigate('today','food');}
if(action==='open-exercise-day'&&validDate(b.dataset.date)){selected=b.dataset.date;navigate('today','overview');$('#overview-exercise')?.scrollIntoView?.({block:'start'});}
if(action==='date-today'){selected=dateKey();render();}
if(action==='quick-barcode')mealDialog(null,b.dataset.destination!=='actual',null,false,'barcode',view==='plan'?planDay:selected);
if(action==='quick-food-dialog')quickFoodDialog(view==='plan'?planDay:selected,b.dataset.destination==='actual'?'actual':'plan');
if(action==='add-meal')mealDialog(null,false);
if(action==='edit-meal'){const meal=d().meals.find(x=>x.id===b.dataset.id);if(meal)mealDialog(meal,false);}
if(action==='delete-meal')confirmDialog('Remove this food entry?','This removes the serving from this day’s actual food log.',()=>{ensure().meals=d().meals.filter(x=>x.id!==b.dataset.id);ensure().complete=false;persist();render();});
if(action==='training-schedule')trainingDialog();
if(action==='edit-timeline-workout')timelineWorkoutDialog(b.dataset.date,b.dataset.id);
if(action==='open-overview-exercise'){navigate('today',isMaterialHealth()&&dashboardPreferences(state.dashboardPrefs).hidden.includes('exercise')?'log':'overview');$('#overview-exercise')?.scrollIntoView?.({block:'start'});}
if(action==='edit-timeline-gap')timelineGapDialog(b.dataset.date,b.dataset.from,b.dataset.to);
if(action==='favorites')usualDialog();
if(action==='meal-import')importDialog(b.dataset.destination);
if(action==='plan-prev'||action==='plan-next'){planStart=addDays(planStart,action==='plan-prev'?-7:7);planDay=planStart;render();}
if(action==='plan-today'){planDay=dateKey();planStart=weekStart(planDay);render();}
if(action==='next-week'){planStart=nextWeek();planDay=planStart;render();}
if(action==='copy-groceries'){const text=groceryText(groceryList(state,planStart),planStart,addDays(planStart,6));try{await navigator.clipboard.writeText(text);toast('Grocery list copied.');}catch{openModal(`<h2>Copy grocery list</h2><textarea id="grocery-copy" class="prompt-box" style="width:100%" readonly>${esc(text)}</textarea><div class="modal-actions"><button class="btn secondary" data-close>Close</button></div>`);$('#grocery-copy').focus();$('#grocery-copy').select();}}
if(action==='plan-fuel-time'&&['10:00','12:00','15:00','17:00','21:00','22:00'].includes(b.dataset.time)){planFuelTime=b.dataset.time;render();$('#plan-fuel-'+planFuelTime.replace(':','')).focus();}
if(action==='plan-day'){planDay=b.dataset.date;render();}
if(action==='add-plan')mealDialog(null,true,null,false,'manual',null,{offerSaveToCatalog:true});
if(action==='edit-plan-day'){const meals=state.plans[planDay].meals;openModal(`<div class="card-head"><h2>Edit planned meals</h2><button class="btn soft" id="add-planned-usual">Add from Usual foods</button></div>${meals.map((m,i)=>`<div class="meal"><div class="meal-body"><h3>${esc(m.name)}</h3><p>${esc(m.portion)}</p></div><button class="iconbtn" data-plan-edit="${i}" aria-label="Edit ${esc(m.name)}">${icon('edit')}</button><button class="iconbtn" data-plan-delete="${i}" aria-label="Remove ${esc(m.name)}">${icon('trash')}</button></div>`).join('')}<div class="modal-actions"><button class="btn secondary" data-close>Close</button></div>`);$('#add-planned-usual').onclick=()=>{$('#modal').close();mealDialog(null,true);};$('#modal').querySelectorAll('[data-plan-edit]').forEach(x=>x.onclick=()=>{$('#modal').close();mealDialog(meals[Number(x.dataset.planEdit)],true,Number(x.dataset.planEdit));});$('#modal').querySelectorAll('[data-plan-delete]').forEach(x=>x.onclick=()=>{$('#modal').close();confirmDialog('Remove planned meal?','Only the plan will change.',()=>{meals.splice(Number(x.dataset.planDelete),1);persist();render();});});}
if(action==='delete-planned-meal'){const date=b.dataset.date,index=plannedMealIndex(b),meal=state.plans[date]?.meals[index];if(meal)confirmDialog('Delete this planned meal?',meal.name+' will be removed from the plan. Logged food stays intact.',()=>{if(state.plans[date]?.meals[index]!==meal){toast('The plan changed. Reopen the meal before deleting.');return;}state.plans[date].meals.splice(index,1);persist();render();toast('Planned meal deleted.');});}
if(action==='edit-planned-meal'){const date=b.dataset.date,index=plannedMealIndex(b),meal=state.plans[date]?.meals[index];if(meal)mealDialog(meal,true,index,false,'manual',date);}
if(action==='eat-plan'){const date=b.dataset.date,m=state.plans[date]?.meals[Number(b.dataset.index)];if(!m)return;const alreadyLogged=!!m.id&&(state.days[date]?.meals||[]).some(entry=>entry.planMealId===m.id);confirmDialog(alreadyLogged?'Log another serving?':'Log this meal as eaten?',`${m.name} · ${m.portion}. ${alreadyLogged?'This meal is already logged. Confirm to add another serving to':'This adds one serving to'} ${pretty(date)}.`,()=>recordQuick(date,'meals',mealQuickValue(m,m.time,m.id),`Logged eaten for ${pretty(date)}.`,m.id));}
if(action==='period'){period=b.dataset.period;listPages.history=0;render();}
if(action==='review-coach'){coachMode='review';coachPrompt=reviewPrompt(state,selected,period);view='coach';render();}
if(action==='plan-coach'){coachMode='plan';coachPrompt=planPrompt(state,planStart);view='coach';render();}
if(action==='copy-review')copy(reviewPrompt(state,selected,period));
if(action==='coach-mode'){navigate('coach',b.dataset.mode);}
if(action==='generate'){try{refreshCoachPrompt();render();toast('Prompt ready to copy.');}catch(err){toast(err.message);}}
if(action==='copy-prompt'){const prompt=refreshCoachPrompt();if($('#prompt-output'))$('#prompt-output').value=prompt;await copy(prompt);}
if(action==='coach-share')coachShareDialog();
if(action==='connected-review'||action==='connected-review-sample')await requestConnectedReview(b,action==='connected-review-sample');
if(action==='connected-review-refresh'&&!reviewFlight){reviewFeedback('Checking for your review…');pollReviews();}
if(action==='connected-review-cancel'||action==='connected-review-clear')await removeConnectedReview(b,action==='connected-review-clear');
if(action==='coach-demo')confirmDialog('Send a sample request?','No personal data will be shared. This replaces any existing shared prompt or pending draft on your private connection.',()=>sendCoachSample(b).catch(err=>toast(err.message)));
if(action==='coach-fetch')await fetchCoachDraft(b);
if(action==='preview-import')previewImport();
if(action==='commit-import'&&draft){const imported=draft;const dates=Object.keys(imported).sort();confirmDialog('Import this reviewed week?',`Replace planned meals for ${pretty(dates[0])} through ${pretty(dates.at(-1))}? Your eaten food and check-ins stay separate.`,()=>{for(const k of dates)state.plans[k]={...imported[k],meals:imported[k].meals.map(m=>({...m,id:crypto.randomUUID()}))};persist();draft=null;planDay=dates[0];planStart=dates[0];view='plan';panels.plan='meals';importText='';render();toast('Meal plan imported.');});}
if(action==='export')exportBackup();
if(action==='restore')$('#backup-file').click();
if(action==='install'&&installEvent){await installEvent.prompt();installEvent=null;render();}
}
$('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;if(view==='settings'&&!dirtyView)render();});
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){if(dirtyView){try{state=validateBackup(JSON.parse(e.newValue));toast('Updated data from another tab; your unsaved form is still here.');}catch{toast('Could not read an update from another tab.');}return;}try{state=validateBackup(JSON.parse(e.newValue));render();toast('Updated from another tab.');}catch{toast('Could not read an update from another tab.');}}});
window.addEventListener('hashchange',()=>{if(location.hash==='#main-content')return;const incoming=weeklyTaskFromHash(location.hash);if(incoming)prefilledWeeklyTask=incoming;const next=routeFromHash(location.hash.split('?')[0]);if(next.view===view&&next.panel===currentPanel()){if(incoming)render();return;}const change=()=>navigate(next.view,next.panel);if(dirtyView){window.history.replaceState(null,'',`#${view}/${currentPanel()}`);confirmDialog('Leave without saving?','Save your form first, or confirm to open the previous view.',()=>{dirtyView=false;change();});}else change();});
const revealInvalid=e=>{let detail=e.target?.closest?.('details');while(detail){detail.open=true;detail=detail.parentElement?.closest?.('details');}};
$('#app').addEventListener('invalid',revealInvalid,true);$('#modal').addEventListener('invalid',revealInvalid,true);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);
async function checkForUpdate({quiet=false}={}){
 if(updateChecking)return;
 updateChecking=true;
 if(!quiet){updateAvailable=false;updateStatus='Checking for an update…';showUpdateStatus();}
 try{
  const {latest,available}=await checkPublishedRelease();
  const newlyAvailable=available&&!updateAvailable;
  updateAvailable=available;
  updateStatus=available?`Version ${latest} is available. Save open edits, then reload.`:`You are up to date · v${APP_VERSION}.`;
  if(quiet&&newlyAvailable&&!$('#update-status'))toast('Update available · open Settings to reload.');
  if(!quiet&&available)void swRegistration?.update().catch(()=>{});
 }catch{
  if(!quiet){updateAvailable=false;updateStatus='Could not verify updates. Check your connection and try again.';}
 }finally{
  updateChecking=false;
  showUpdateStatus();
 }
}
onPushStatus(()=>{const el=$('#push-status');if(el)el.textContent=pushError()||(readPushPreferences().enabled?(describeReminderSync(latestPushSync())||'Reminders enabled.'):'Reminders off.');});
let maintainingAccount=false;
async function maintainAccountSession(){
 if(maintainingAccount||deviceBusy)return;
 maintainingAccount=true;
 const before=readAccountSession();
 try{
  await restoreAccountSession();
  if(globalThis.navigator?.onLine!==false)await renewAccountSession();
  const after=readAccountSession();
  if(before?.token!==after?.token){
   if(!after)accountNote='';
   if(!dirtyView&&!overviewCheckinEdit&&!$('#modal')?.open)render();
   queueDeviceSync();
  }
 }catch{}finally{maintainingAccount=false;}
}
render();void maintainAccountSession();queueWeeklySync();queueDeviceSync();if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(registration=>{
 swRegistration=registration;
 void navigator.serviceWorker.ready.then(syncMealReminder);
 if(registration.waiting)void checkForUpdate({quiet:true});
 registration.addEventListener('updatefound',()=>{
  const worker=registration.installing;
  worker?.addEventListener('statechange',()=>{
   if(worker.state==='installed'&&navigator.serviceWorker.controller)void checkForUpdate({quiet:true});
  });
 });
}).catch(()=>{});

function refreshVisibleFuelTimeline(){const region=$('#fuel-timeline-region');if(view==='today'&&panels.today==='training'&&!dirtyView&&!$('#modal').open&&region&&!region.contains(document.activeElement)&&!region.querySelector('.swipe-open,.swipe-dragging'))region.innerHTML=timelineHTML(selected);}
function refreshMealGap(now=new Date()){
 const region=$('#overview-meal-gap');
 if(!region)return;
 const gap=overviewMealGapWarning(state.days[selected],selected,now),duration=$('#overview-meal-gap-duration');
 if(gap){const message=mealGapMessage(gap);if(duration.textContent!==message)duration.textContent=message;}
 if(region.hidden===!gap)return;
 region.hidden=!gap;
 $('#overview-meal-gap-announcement').textContent=gap?'Over 4 hours since your last logged meal.':'';
}
function refreshFuelViews(){
 if(view==='today'&&panels.today==='overview'){refreshMealGap();if(isMaterialHealth()){refreshMaterialTimelineCurrent();const next=$('[data-dashboard-card="next"]');if(next&&!next.contains(document.activeElement)&&!$('#modal').open)next.innerHTML=materialNextHTML(selected);}const el=$('#overview-hydration-pacing'),html=hydrationOverviewHTML(hydrationGuide(state,selected));if(el&&el.dataset.lastHydration!==html){el.innerHTML=html;el.dataset.lastHydration=html;}}
 else refreshVisibleFuelTimeline();
}
window.setInterval?.(()=>{refreshFuelViews();if(!document.hidden){syncMealReminder();queueWeeklySync();}},60000);
document.addEventListener?.('visibilitychange',()=>{if(!document.hidden){refreshFuelViews();syncMealReminder();queueWeeklySync();}});

window.addEventListener('online',syncMealReminder);
window.addEventListener('pageshow',syncMealReminder);
window.addEventListener('storage',event=>{if(event.key===KEY||event.key==='fuel-and-flow-gap-push-v1')syncMealReminder();});

window.addEventListener('online',queueWeeklySync);
window.addEventListener('pageshow',queueWeeklySync);

window.addEventListener('online',()=>void maintainAccountSession());
window.addEventListener('pageshow',()=>void maintainAccountSession());
document.addEventListener?.('visibilitychange',()=>{if(!document.hidden)void maintainAccountSession();});
window.setInterval?.(()=>{if(!document.hidden)void maintainAccountSession();},180000);
window.addEventListener('storage',event=>{if(event.key===ACCOUNT_SESSION_MARKER){clearTimeout(deviceTimer);accountNote='';if(!dirtyView&&!overviewCheckinEdit&&!$('#modal')?.open)render();void maintainAccountSession();}});
window.addEventListener('online',queueDeviceSync);
window.addEventListener('pageshow',queueDeviceSync);
document.addEventListener?.('visibilitychange',()=>{if(!document.hidden)queueDeviceSync();});
window.setInterval?.(()=>{if(!document.hidden)queueDeviceSync();},180000);
window.addEventListener('storage',event=>{
 if(event.key===SYNC_KEY){if(!readPair()?.active)clearTimeout(deviceTimer);return;}
 if(event.key!==KEY||event.newValue===null||!(readSyncPair()?.active||readAccountBinding())||!syncSafe()||deviceBusy)return;
 try{const updated=validateBackup(JSON.parse(event.newValue));state=updated;lastDiaryRaw=event.newValue;render();}catch{}
});

window.addEventListener('online',()=>void pollAutoPlan());
window.addEventListener('pageshow',()=>void pollAutoPlan());
document.addEventListener?.('visibilitychange',()=>{if(!document.hidden)void pollAutoPlan();});
window.setInterval?.(()=>{if(!document.hidden)void pollAutoPlan();},180000);
