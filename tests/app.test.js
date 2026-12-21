import test from 'node:test';
import assert from 'node:assert/strict';
import {dateKey,nextWeek,range,addDays,emptyState} from '../core.js';
class Element {constructor(){this.innerHTML='';this.value='';this.style={};this.dataset={};this.listeners={};this.textContent='';this.attributes={};this.classList={toggle(){}};}addEventListener(event,fn){this.listeners[event]=fn;}querySelectorAll(selector){if(!/^\[data-(?:(?:edit|delete)-usual|meal-mode|training-day|import-step|gap-meal)\]$/.test(selector))return [];const key=selector.slice(1,-1);this.rows??=new Map();return [...this.innerHTML.matchAll(new RegExp(key+'="([^"]+)"','g'))].map(m=>{const id=key+'-'+m[1];if(!this.rows.has(id))this.rows.set(id,new Element());const row=this.rows.get(id);const attr=key.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase());row.dataset[attr]=m[1];return row;});}setAttribute(key,value){this.attributes[key]=value;}get isConnected(){return true;}querySelector(selector){return document.querySelector(selector);}showModal(){this.open=true;}close(){this.open=false;}focus(){}select(){}click(){} append(el){this.lastChild=el;}}
const elems=new Map();global.document={body:{classList:{toggle(){}}},querySelector:s=>{if(!elems.has(s))elems.set(s,new Element());const el=elems.get(s);if(s==='#meal-form')el.innerHTML=elems.get('#modal')?.innerHTML||'';return el;},createElement:()=>new Element()};
const memory=new Map();const legacySeed=emptyState();legacySeed.profile.theme='light';memory.set('fuel-and-flow-v1',JSON.stringify(legacySeed));global.localStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
global.window={addEventListener(){},scrollTo(){}};global.matchMedia=()=>({matches:false,addEventListener(){}});global.FormData=class {constructor(form){this.items=Object.entries(form.values||{});}[Symbol.iterator](){return this.items[Symbol.iterator]();}get(k){return this.getAll(k)[0]??null;}getAll(k){return this.items.filter(([key])=>key===k).flatMap(([,v])=>Array.isArray(v)?v:[v]);} };
const storage=()=>JSON.parse(memory.get('fuel-and-flow-v1'));
const element=s=>document.querySelector(s);
async function click(dataset){await element('#app').listeners.click({target:{closest:()=>({dataset})}});}
await import('../app.js');
test('all app tabs render without runtime errors and user input is escaped',async()=>{for(const view of ['today','plan','foods','insights','coach','settings','more']){await click({action:'nav',view});assert.match(element('#app').innerHTML,/Fuel & Flow/);assert.ok(element('#app').innerHTML.length>4000);} });
test('check-in stores entered metrics without manufacturing food eaten',async()=>{await click({action:'nav',view:'today',panel:'checkin'});element('#checkin').onsubmit({preventDefault(){},target:{values:{energyBefore:'4',energyAfter:'6',sleep:'7.5',water:'96',weight:'160',bjjMinutes:'90',liftMinutes:'',notes:'<script>test</script>',recovery:'Okay'}}});const saved=storage();assert.equal(saved.days[dateKey()].energyBefore,4);assert.equal(saved.days[dateKey()].meals.length,0);assert.ok(!Object.hasOwn(saved.days[dateKey()]));assert.equal(saved.days[dateKey()].bjjMinutes,null);assert.equal(saved.days[dateKey()].notes,'');});
test('ChatGPT prompt generation, preview and confirmed import populate only plans',async()=>{const start=nextWeek();await click({action:'nav',view:'coach'});await click({action:'coach-mode',mode:'plan'});element('#coach-week').value=start;await click({action:'generate'});assert.match(element('#app').innerHTML,/schemaVersion/);const meal={name:'Yogurt & banana',portion:'170g yogurt + banana',time:'15:00',calories:210,protein:18,carbs:32,fat:1};await click({action:'coach-mode',mode:'import'});element('#import-week').value=start;element('#plan-input').value=JSON.stringify({schemaVersion:1,weekStart:start,days:range(start,'week').map(date=>({date,meals:[meal]}))});await click({action:'preview-import'});assert.match(element('#import-preview').innerHTML,/Seven days validated/);await click({action:'commit-import'});element('#confirm-action').onclick();assert.equal(Object.keys(storage().plans).length,7);assert.equal(storage().days[dateKey()].meals.length,0);assert.match(element('#app').innerHTML,/Yogurt &amp; banana/);});
test('log eaten requires confirmation and then populates the correct date',async()=>{const start=nextWeek();await click({action:'eat-plan',date:start,index:'0'});assert.equal(storage().days[start],undefined);element('#confirm-action').onclick();assert.equal(storage().days[start].meals.length,1);assert.equal(storage().days[start].meals[0].calories,210);assert.equal(storage().days[start].complete,false);});
test('invalid ChatGPT JSON returns a recoverable visible error',async()=>{await click({action:'nav',view:'coach',panel:'import'});element('#import-week').value=nextWeek();element('#plan-input').value='bad JSON';await click({action:'preview-import'});assert.match(element('#import-preview').innerHTML,/Could not read JSON/);assert.equal(Object.keys(storage().plans).length,7);});
test('usual-food editor persists an edited entry and add meal supports week copies',async()=>{await click({action:'nav',view:'today'});await click({action:'add-meal'});assert.match(element('#modal').innerHTML,/Entire Monday–Sunday week/);assert.match(element('#modal').innerHTML,/Meal plan \(not eaten\)/);element('#meal-form').onsubmit({preventDefault(){},target:{values:{name:'Custom sandwich',portion:'PB & banana on sourdough',time:'15:00',date:dateKey(),calories:'400',protein:'14',carbs:'60',fat:'13',copyWeek:dateKey(),copyAll:'on',copyDestination:'plan',saveUsual:'on'}}});const s=storage();assert.ok(s.usualFoods.some(m=>m.name==='Custom sandwich'));const week=range(dateKey(),'week').filter(k=>k!==dateKey());for(const day of week)assert.ok(s.plans[day].meals.some(m=>m.name==='Custom sandwich'));assert.ok(s.days[dateKey()].meals.some(m=>m.name==='Custom sandwich'));await click({action:'favorites'});assert.match(element('#modal').innerHTML,/data-edit-usual/);assert.match(element('#modal').innerHTML,/data-delete-usual/);});
test('planned add and edit lists expose usual foods without logging eaten food',async()=>{await click({action:'nav',view:'plan'});await click({action:'add-plan'});assert.match(element('#modal').innerHTML,/Fill from Usual foods/);assert.match(element('#modal').innerHTML,/Custom sandwich/);await click({action:'edit-plan-day'});assert.match(element('#modal').innerHTML,/Add from Usual foods/);});
test('weekly schedule editor exposes session controls and blue logo appears',async()=>{await click({action:'training-schedule'});assert.match(element('#modal').innerHTML,/data-add-training/);assert.match(element('#modal').innerHTML,/No sessions/);assert.match(element('#app').innerHTML,/icons\/logo.svg/);});
test('planned Delete requires confirmation and leaves logged meals intact',async()=>{const date=nextWeek(),before=storage();const mealCount=before.plans[date].meals.length,logged=before.days[date].meals;await click({action:'delete-planned-meal',date,index:'0'});assert.equal(storage().plans[date].meals.length,mealCount);assert.match(element('#modal').innerHTML,/Delete this planned meal/);element('#confirm-action').onclick();assert.equal(storage().plans[date].meals.length,mealCount-1);assert.deepEqual(storage().days[date].meals,logged);});
test('nutrition settings preview updates before save and invalid values do not persist',async()=>{await click({action:'nav',view:'settings',panel:'goals'});assert.match(element('#app').innerHTML,/BJJ Training Day Goals/);assert.match(element('#app').innerHTML,/Non-BJJ Day Goals/);const fields={'goal-bjj-calories':'2400','goal-bjj-protein':'180','goal-bjj-carbs':'250','goal-bjj-fat':'70','goal-nonBjj-calories':'2100','goal-nonBjj-protein':'150','goal-nonBjj-carbs':'180','goal-nonBjj-fat':'60'};const form=element('#settings');form.values=fields;form.listeners.input();assert.match(element('#weekly-nutrition-preview').innerHTML,/2,100/);assert.match(element('#macro-info-bjj').innerHTML,/2,350/);const before=storage();form.onsubmit({preventDefault(){},target:{values:{...fields,'goal-bjj-protein':'-1'}}});assert.deepEqual(storage(),before);form.onsubmit({preventDefault(){},target:{values:fields}});assert.equal(storage().nutritionGoals.bjj.calories,2400);assert.equal(storage().nutritionGoals.nonBjj.protein,150);await click({action:'nav',view:'today'});assert.match(element('#app').innerHTML,/Non-BJJ Day/);assert.match(element('#app').innerHTML,/2,100 kcal goal/);});
test('saved nutrition profiles and meals survive reopening the application',async()=>{const before=storage();await import('../app.js?nutrition-reopen');assert.deepEqual(storage().days,before.days);assert.deepEqual(storage().nutritionGoals,before.nutritionGoals);assert.match(element('#app').innerHTML,/2,100 kcal goal/);});
test('new feature controls stay within existing tabs, and recovery saves without altering food',async()=>{await click({action:'nav',view:'today',panel:'training'});assert.match(element('#app').innerHTML,/Training &amp; fuel timeline|Training & fuel timeline/);await click({action:'section',group:'today',panel:'checkin'});assert.match(element('#app').innerHTML,/name="sleepQuality"/);assert.match(element('#app').innerHTML,/name="stress"/);const before=storage().days[dateKey()].meals;element('#checkin').onsubmit({preventDefault(){},target:{values:{sleepQuality:'4',soreness:'2',stress:'3',notes:'Recovered well',recovery:'Good'}}});assert.deepEqual(storage().days[dateKey()].meals,before);assert.equal(storage().days[dateKey()].stress,3);const saved=storage();element('#checkin').onsubmit({preventDefault(){},target:{values:{stress:'6'}}});assert.deepEqual(storage(),saved);await click({action:'nav',view:'insights'});assert.match(element('#app').innerHTML,/Weekly recovery & nutrition review/);await click({action:'section',group:'insights',panel:'weight'});assert.match(element('#app').innerHTML,/rolling seven-day average/);await click({action:'nav',view:'settings',panel:'app'});assert.match(element('#app').innerHTML,/Application updates/);await click({action:'section',group:'settings',panel:'data'});assert.match(element('#app').innerHTML,/Backup reminder/);});
test('recipe editor saves batch nutrition, and shared meal editor scales and persists one serving',async()=>{await click({action:'recipes'});element('#new-recipe').onclick();const recipeForm=element('#recipe-form');recipeForm.values={name:'Oat batch',time:'08:30',servings:'4',notes:'Prepare ahead'};for(const ingredient of [{name:'oats',amount:2,unit:'cup',calories:600,protein:20,carbs:100,fat:12},{name:'milk',amount:4,unit:'cup',calories:400,protein:20,carbs:60,fat:12}]){for(const [key,value] of Object.entries(ingredient))element('#recipe-item-'+key).value=String(value);element('#recipe-add-ingredient').onclick();}recipeForm.onsubmit({preventDefault(){}});assert.equal(element('#recipe-error').textContent,'');assert.equal(element('#recipe-ingredient-error').textContent,'');assert.equal(storage().recipes[0].servings,4);assert.equal(storage().recipes[0].ingredients[0].amount,2);await click({action:'add-meal'});assert.match(element('#modal').innerHTML,/Fill from Recipes/);assert.match(element('#modal').innerHTML,/Serving multiplier/);const form=element('#meal-form');form.values={name:'Toast',time:'12:00',portion:'1 slice bread',date:dateKey(),calories:'100',protein:'4',carbs:'18',fat:'1',servings:'1',copyWeek:dateKey(),copyDestination:'plan'};form.elements={namedItem:key=>({get value(){return form.values[key]},set value(v){form.values[key]=String(v)}})};element('#meal-servings').value='1.5';form.values.servings='1.5';element('#meal-servings').oninput();assert.equal(form.values.calories,'150');assert.equal(form.values.protein,'6');form.onsubmit({preventDefault(){},target:form});const meal=storage().days[dateKey()].meals.find(m=>m.name==='Toast');assert.equal(meal.calories,150);assert.equal(meal.servingBase.calories,100);assert.equal(meal.servings,1.5);});
test('plan swap retains its original, preview shows new targets and eaten logs remain untouched',async()=>{const before=storage(),date=Object.keys(before.plans).find(k=>before.plans[k].meals.length),original=before.plans[date].meals[0],actual=before.days[date]?.meals||[];await click({action:'swap-plan',date,index:'0'});const form=element('#swap-form');form.values={choice:'0',servings:'1'};form.listeners.input();assert.match(element('#swap-preview').innerHTML,/After swap/);form.onsubmit({preventDefault(){}});assert.deepEqual(storage().days[date]?.meals||[],actual);assert.equal(storage().plans[date].meals[0].originalPlan.name,original.name);assert.equal(storage().plans[date].meals[0].id,original.id);await click({action:'toggle-skip-plan',date,index:'0'});assert.equal(storage().plans[date].meals[0].skipped,true);await click({action:'toggle-skip-plan',date,index:'0'});assert.equal(storage().plans[date].meals[0].skipped,false);});
test('pantry and reminder settings persist, restore offers a review before replacement',async()=>{await click({action:'pantry'});const pantry=element('#pantry-form');pantry.values={pantry:'Oats\nMilk\nOats'};pantry.onsubmit({preventDefault(){},target:pantry});assert.deepEqual(storage().pantry,['oats','milk']);await click({action:'nav',view:'settings',panel:'data'});element('#backup-reminder').onsubmit({preventDefault(){},target:{values:{reminderDays:'30'}}});assert.equal(storage().backupSettings.reminderDays,30);const before=storage();await element('#backup-file').onchange({target:{files:[{size:100,text:async()=>JSON.stringify(before)}]}});assert.match(element('#modal').innerHTML,/Review backup before restoring/);assert.match(element('#modal').innerHTML,/Logged meals/);assert.match(element('#modal').innerHTML,/Download current backup/);assert.deepEqual(storage(),before);});
test('usual food Edit and Delete actions update the library only, retaining existing meal logs',async()=>{await click({action:'favorites'});const before=storage(),food=before.usualFoods[0];assert.ok(food);const edit=element('#modal').querySelectorAll('[data-edit-usual]')[0];edit.onclick();assert.match(element('#modal').innerHTML,/Edit usual food/);element('#meal-form').onsubmit({preventDefault(){},target:{values:{name:'Updated sandwich',portion:'One custom serving',time:'14:30',calories:'450',protein:'16',carbs:'65',fat:'15',servings:'1'}}});assert.equal(storage().usualFoods[0].id,food.id);assert.equal(storage().usualFoods[0].name,'Updated sandwich');assert.equal(storage().usualFoods[0].calories,450);assert.deepEqual(storage().days,before.days);await click({action:'favorites'});const remove=element('#modal').querySelectorAll('[data-delete-usual]')[0];remove.onclick();assert.match(element('#modal').innerHTML,/Remove usual food/);assert.equal(storage().usualFoods.length,before.usualFoods.length);element('#confirm-action').onclick();assert.equal(storage().usualFoods.length,before.usualFoods.length-1);assert.deepEqual(storage().days,before.days);});
test('food lookup fills the meal editor only after review, preserves source metadata, and leaves previous logs untouched',async()=>{const originalFetch=global.fetch;global.fetch=async url=>{assert.match(url,/api\/v3\/product\/3017624010701/);return new Response(JSON.stringify({status:1,product:{code:'3017624010701',product_name:'Test yogurt',brands:'Test brand',serving_quantity:100,serving_quantity_unit:'g',nutriments:{'energy-kcal_100g':100,proteins_100g:10,carbohydrates_100g:12,fat_100g:2}}}));};try{await click({action:'add-meal'});assert.match(element('#modal').innerHTML,/Search foods \/ scan barcode/);const before=storage(),form=element('#meal-form');form.values={name:'',time:'12:00',portion:'',date:dateKey(),calories:'',protein:'',carbs:'',fat:'',servings:'1',copyWeek:dateKey(),copyDestination:'plan'};form.elements={namedItem:key=>({get value(){return form.values[key]},set value(v){form.values[key]=String(v)}})};element('#food-barcode').value='3017624010701';await element('#lookup-barcode').onclick();assert.match(element('#food-review').innerHTML,/Test yogurt/);assert.deepEqual(storage(),before);element('#food-amount').value='1';element('#food-unit').value='serving';element('#food-amount').oninput();assert.match(element('#food-macros').innerHTML,/value="100"/);for(const [k,v] of Object.entries({calories:'100',protein:'10',carbs:'12',fat:'2'}))element('#lookup-'+k).value=v;element('#use-food-result').onclick();assert.equal(form.values.calories,'100');assert.equal(form.values.name,'Test yogurt (Test brand)');assert.deepEqual({...storage(),savedFoods:before.savedFoods},before);assert.equal(storage().savedFoods.length,before.savedFoods.length+1);form.onsubmit({preventDefault(){},target:form});assert.equal(storage().days[dateKey()].meals.find(m=>m.name==='Test yogurt (Test brand)').foodSource.provider,'off');assert.equal(storage().days[dateKey()].meals.length,before.days[dateKey()].meals.length+1);assert.deepEqual(storage().days[dateKey()].meals.filter(m=>m.name!=='Test yogurt (Test brand)'),before.days[dateKey()].meals);}finally{global.fetch=originalFetch;}});
test('focused pages separate data and forms instead of rendering every feature at once',async()=>{await click({action:'nav',view:'today'});assert.match(element('#app').innerHTML,/data-panel="overview"/);assert.doesNotMatch(element('#app').innerHTML,/<form|id="checkin"|Training & fuel timeline/);assert.match(element('#app').innerHTML,/Energy Levels/);await click({action:'section',group:'today',panel:'checkin'});assert.match(element('#app').innerHTML,/id="checkin"/);assert.doesNotMatch(element('#app').innerHTML,/id="settings"|class="swipe-meal"/);await click({action:'nav',view:'plan',panel:'meals'});assert.doesNotMatch(element('#app').innerHTML,/grocery-card|Your weekly rhythm/);await click({action:'section',group:'plan',panel:'groceries'});assert.match(element('#app').innerHTML,/Grocery list/);assert.doesNotMatch(element('#app').innerHTML,/data-action="add-plan"/);await click({action:'nav',view:'settings',panel:'profile'});assert.match(element('#app').innerHTML,/name="sex"/);assert.doesNotMatch(element('#app').innerHTML,/goal-bjj|id="lookup-settings"|id="backup-reminder"/);await click({action:'section',group:'settings',panel:'goals'});assert.match(element('#app').innerHTML,/goal-bjj/);assert.doesNotMatch(element('#app').innerHTML,/name="preferences"|id="backup-reminder"/);await click({action:'nav',view:'coach',panel:'review'});assert.doesNotMatch(element('#app').innerHTML,/id="plan-input"/);await click({action:'coach-mode',mode:'import'});assert.match(element('#app').innerHTML,/id="plan-input"/);assert.doesNotMatch(element('#app').innerHTML,/id="review-date"/);});
test('saving profile or appearance preserves custom nutrition goals and all diary records',async()=>{const before=storage();await click({action:'nav',view:'settings',panel:'profile'});element('#settings').onsubmit({preventDefault(){},target:{values:{name:'Test user',age:'40',sex:'Female',height:'5 ft 6 in',preferences:'Food preferences',restrictions:'None',startWeight:'',weight:'',goalWeight:''}}});assert.deepEqual(storage().nutritionGoals,before.nutritionGoals);assert.deepEqual(storage().days,before.days);await click({action:'section',group:'settings',panel:'app'});element('#settings').onsubmit({preventDefault(){},target:{values:{theme:'dark'}}});assert.equal(storage().profile.theme,'dark');assert.equal(storage().profile.name,'Test user');assert.deepEqual(storage().days,before.days);assert.deepEqual(storage().nutritionGoals,before.nutritionGoals);});
test('food library and history are searchable or paginated with Edit/Delete still discoverable',async()=>{await click({action:'nav',view:'foods',panel:'recipes'});assert.match(element('#app').innerHTML,/id="foods-filter"/);assert.match(element('#app').innerHTML,/data-action="edit-library"/);assert.match(element('#app').innerHTML,/data-action="delete-library"/);await click({action:'nav',view:'insights',panel:'history'});await click({action:'period',period:'month'});assert.ok((element('#app').innerHTML.match(/class="history-row"/g)||[]).length<=10);assert.match(element('#app').innerHTML,/Next →/);await click({action:'list-page',list:'history',page:'1'});assert.match(element('#app').innerHTML,/11–20/);});
test('unsaved check-in navigation requires a choice and does not modify stored metrics',async()=>{await click({action:'nav',view:'today',panel:'checkin'});const before=storage(),html=element('#app').innerHTML;element('#app').listeners.input({target:{id:'',value:'',closest:selector=>selector==='form'?{}:null}});await click({action:'section',group:'today',panel:'food'});assert.equal(element('#app').innerHTML,html);assert.match(element('#modal').innerHTML,/Leave without saving/);assert.deepEqual(storage(),before);element('#confirm-action').onclick();assert.match(element('#app').innerHTML,/data-panel="food"/);assert.deepEqual(storage(),before);});
test('meal entry source switching preserves typed values and the editor stays on one task',async()=>{await click({action:'add-meal'});const form=element('#meal-form');form.values={name:'Keep my typed meal',portion:'A custom portion',calories:'250'};const modes=form.querySelectorAll('[data-meal-mode]');assert.equal(modes.length,5);modes.find(m=>m.dataset.mealMode==='search').onclick();assert.equal(element('#meal-search-source').hidden,false);assert.equal(element('#meal-manual-fields').hidden,true);assert.equal(element('#save-meal').hidden,true);modes.find(m=>m.dataset.mealMode==='manual').onclick();assert.equal(element('#meal-manual-fields').hidden,false);assert.equal(element('#meal-search-source').hidden,true);assert.equal(element('#save-meal').hidden,false);assert.equal(form.values.name,'Keep my typed meal');assert.equal(form.values.calories,'250');});
test('weekly training editor shows one weekday at a time and all seven weekdays stay reachable',async()=>{await click({action:'training-schedule'});assert.equal((element('#modal').innerHTML.match(/class="training-day"/g)||[]).length,1);const dayButtons=element('#modal').querySelectorAll('[data-training-day]');assert.equal(dayButtons.length,7);dayButtons.find(b=>b.dataset.trainingDay==='5').onclick();assert.match(element('#modal').innerHTML,/<h3>Friday<\/h3>/);assert.equal((element('#modal').innerHTML.match(/class="training-day"/g)||[]).length,1);assert.match(element('#modal').innerHTML,/data-add-training="5"/);});
test('reopening a Meal Plan route selects the current local day and keeps saved diary/settings',async()=>{const before=storage(),oldLocation=global.location;global.location={hash:'#plan/meals'};try{await import('../app.js?redesign-reopen');assert.match(element('#app').innerHTML,/data-view="plan" data-panel="meals"/);assert.ok(element('#app').innerHTML.includes(`data-date="${dateKey()}" aria-current="date"`));assert.deepEqual(storage().days,before.days);assert.deepEqual(storage().profile,before.profile);assert.deepEqual(storage().nutritionGoals,before.nutritionGoals);assert.deepEqual(storage().lookupSettings,before.lookupSettings);}finally{if(oldLocation===undefined)delete global.location;else global.location=oldLocation;}});
test('meal/photo import has separate steps and keeps pasted data when switching',async()=>{await click({action:'meal-import'});const buttons=element('#modal').querySelectorAll('[data-import-step]');assert.equal(buttons.length,3);element('#meal-json').value='keep this response';buttons.find(b=>b.dataset.importStep==='photo').onclick();assert.equal(element('#photo-prompt-step').hidden,false);assert.equal(element('#meal-import-step').hidden,true);buttons.find(b=>b.dataset.importStep==='import').onclick();assert.equal(element('#meal-import-step').hidden,false);assert.equal(element('#photo-prompt-step').hidden,true);assert.equal(element('#meal-json').value,'keep this response');});
test('new meals default to current local time while existing meal times stay unchanged',async()=>{await click({action:'nav',view:'today',panel:'food'});const local=()=>{const n=new Date();return `${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`;};const before=local();await click({action:'add-meal'});const value=element('#modal').innerHTML.match(/name="time"[^>]*value="([^"]+)"/)[1];assert.ok([before,local()].includes(value));const meal=storage().days[dateKey()].meals[0],saved=structuredClone(storage());await click({action:'edit-meal',id:meal.id});assert.match(element('#modal').innerHTML,new RegExp(`name="time"[^>]*value="${meal.time}"`));assert.deepEqual(storage(),saved);});
test('dedicated water tracker saves, edits and deletes drinks with overview and timeline totals',async()=>{await click({action:'nav',view:'today',panel:'hydration'});assert.match(element('#app').innerHTML,/Water & drinks/);for(const amount of [8,12,16,24,32])assert.match(element('#app').innerHTML,new RegExp(`data-drink-oz="${amount}"`));assert.doesNotMatch(element('#app').innerHTML,/data-drink-oz="4"/);const date=dateKey(),before=structuredClone(storage().days[date]),form=element('#drink-entry');form.values={type:'Gatorade',time:'15:30',ounces:'32',calories:'80',protein:'0',carbs:'20',fat:'0'};form.onsubmit({preventDefault(){}});let saved=storage().days[date],drink=saved.drinks.at(-1);assert.equal(drink.ounces,32);assert.equal(drink.calories,80);assert.equal(saved.water,before.water);assert.deepEqual(saved.meals,before.meals);assert.equal(saved.complete,false);await click({action:'nav',view:'today',panel:'training'});assert.match(element('#app').innerHTML,/Gatorade/);assert.match(element('#app').innerHTML,/Logged through this drink/);await click({action:'edit-drink',id:drink.id});const edit=element('#edit-drink-form');edit.values={...drink,time:'16:00',ounces:'24',calories:'60',protein:'0',carbs:'15',fat:'0'};edit.onsubmit({preventDefault(){}});assert.equal(storage().days[date].drinks.find(x=>x.id===drink.id).time,'16:00');const good=storage();await click({action:'nav',view:'today',panel:'hydration'});element('#drink-entry').values={type:'Water',time:'17:00',ounces:'-1',calories:'0'};element('#drink-entry').onsubmit({preventDefault(){}});assert.deepEqual(storage(),good);await click({action:'delete-drink',id:drink.id});element('#confirm-action').onclick();assert.ok(!storage().days[date].drinks.some(x=>x.id===drink.id));});
test('copying a generated review refreshes it with drinks saved afterward',async()=>{await click({action:'nav',view:'coach',panel:'review'});element('#review-period').value='day';element('#review-date').value=dateKey();await click({action:'generate'});assert.doesNotMatch(element('#app').innerHTML,/Freshly logged drink/);await click({action:'nav',view:'today',panel:'hydration'});const form=element('#drink-entry');form.values={type:'Freshly logged drink',time:'16:45',ounces:'8',calories:'11',protein:'0',carbs:'2',fat:'0'};form.onsubmit({preventDefault(){}});await click({action:'nav',view:'coach',panel:'review'});element('#review-period').value='day';element('#review-date').value=dateKey();await click({action:'copy-prompt'});assert.match(element('#prompt-output').value,/Freshly logged drink/);assert.match(element('#prompt-output').value,/runningLoggedNutrition/);assert.match(element('#prompt-output').value,/totalFluidOz/);});
test('check-in saves whole-number steps without altering logs, rejects invalid counts and supports blank',async()=>{await click({action:'nav',view:'today',panel:'checkin'});assert.match(element('#app').innerHTML,/Steps count/);assert.match(element('#app').innerHTML,/name="steps"/);const previous=structuredClone(storage().days[dateKey()]),submit=value=>element('#checkin').onsubmit({preventDefault(){},target:{values:{steps:value}}});submit('8246');assert.equal(storage().days[dateKey()].steps,8246);assert.deepEqual(storage().days[dateKey()].meals,previous.meals);assert.deepEqual(storage().days[dateKey()].drinks,previous.drinks);assert.equal(storage().days[dateKey()].notes,previous.notes);const saved=storage();for(const value of ['-1','2.5','1000001']){submit(value);assert.deepEqual(storage(),saved);}submit('0');assert.equal(storage().days[dateKey()].steps,0);submit('');assert.equal(storage().days[dateKey()].steps,null);});
test('food prompt tab preserves pasted JSON and generated description while switching',async()=>{await click({action:'meal-import'});const buttons=element('#modal').querySelectorAll('[data-import-step]');element('#meal-json').value='retain response';buttons.find(b=>b.dataset.importStep==='food').onclick();assert.equal(element('#food-prompt-step').hidden,false);assert.equal(element('#meal-import-step').hidden,true);element('#food-prompt-date').value=dateKey();element('#food-prompt-time').value='12:15';element('#food-prompt-description').value='Turkey sandwich, no mayo';element('#copy-food-template').onclick();assert.match(element('#food-prompt-output').value,/Turkey sandwich, no mayo/);assert.match(element('#food-prompt-output').value,/"schemaVersion":1,"meals"/);assert.equal(element('#food-prompt-result').hidden,false);buttons.find(b=>b.dataset.importStep==='import').onclick();assert.equal(element('#food-prompt-step').hidden,true);assert.equal(element('#meal-json').value,'retain response');assert.equal(element('#food-prompt-description').value,'Turkey sandwich, no mayo');});
test('AI response review imports a meal and reusable food without changing prior entries',async()=>{await click({action:'nav',view:'today',panel:'food'});const before=structuredClone(storage()),meal={date:dateKey(),time:'12:15',name:'AI turkey sandwich',portion:'2 slices bread and 4 oz turkey, no mayo',calories:350,protein:32,carbs:40,fat:7};await click({action:'meal-import'});element('#meal-json').value=JSON.stringify({schemaVersion:1,meals:[meal]});element('#preview-meals').onclick();assert.match(element('#meal-import-review').innerHTML,/AI turkey sandwich/);assert.match(element('#meal-import-review').innerHTML,/textarea name="portion-0" rows="4"/);const form=element('#meal-import-form');form.values={destination:'actual',alsoUsual:'on',...Object.fromEntries(Object.entries(meal).map(([k,v])=>[`${k}-0`,String(v)]))};form.onsubmit({preventDefault(){},target:form});const saved=storage();assert.equal(saved.days[dateKey()].meals.length,before.days[dateKey()].meals.length+1);assert.equal(saved.usualFoods.length,before.usualFoods.length+1);assert.equal(saved.days[dateKey()].meals.find(x=>x.name===meal.name).protein,32);assert.deepEqual(saved.days[dateKey()].drinks,before.days[dateKey()].drinks);for(const original of before.days[dateKey()].meals)assert.deepEqual(saved.days[dateKey()].meals.find(x=>x.id===original.id),original);assert.equal(saved.days[dateKey()].complete,false);});
test('visual timeline places the four-hour fuel marker chronologically without changing logged totals',async()=>{const date='2026-09-01';await click({action:'open-day',date});await click({action:'meal-import'});const meals=[{date,time:'08:00',name:'Early meal',portion:'1 bowl',calories:300,protein:20,carbs:40,fat:7},{date,time:'13:30',name:'Later meal',portion:'1 plate',calories:500,protein:40,carbs:60,fat:11}];element('#meal-json').value=JSON.stringify({schemaVersion:1,meals});element('#preview-meals').onclick();const form=element('#meal-import-form');form.values={destination:'actual',...Object.fromEntries(meals.flatMap((meal,i)=>Object.entries(meal).map(([k,v])=>[`${k}-${i}`,String(v)])))};form.onsubmit({preventDefault(){},target:form});const before=structuredClone(storage());await click({action:'nav',view:'today',panel:'training'});const html=element('#app').innerHTML;assert.match(html,/fuel-legend/);assert.match(html,/fuel-event gap/);assert.match(html,/5h 30m/);assert.match(html,/12:00 PM/);assert.ok(html.indexOf('Early meal')<html.indexOf('<h3>Fueling opportunity</h3>'));assert.ok(html.indexOf('<h3>Fueling opportunity</h3>')<html.indexOf('Later meal'));assert.match(html,/Check for an unlogged meal/);assert.match(html,/Logged through this meal/);assert.deepEqual(storage(),before);});
test('timeline shows settings-based calorie and macro checkpoints and preserves diary values',async()=>{const date='2026-09-01';await click({action:'open-day',date});await click({action:'nav',view:'coach',panel:'import'});element('#import-week').value='2026-08-31';const meal={name:'Planned meal',portion:'1 plate',time:'12:00',calories:600,protein:30,carbs:70,fat:20};element('#plan-input').value=JSON.stringify({schemaVersion:1,weekStart:'2026-08-31',days:range('2026-08-31','week').map(date=>({date,meals:[meal]}))});await click({action:'preview-import'});await click({action:'commit-import'});element('#confirm-action').onclick();await click({action:'open-day',date});const before=storage();await click({action:'nav',view:'today',panel:'training'});const html=element('#app').innerHTML;assert.match(html,/Daily fuel goals/);assert.match(html,/fuel-event checkpoint/);assert.match(html,/More → Goals/);assert.match(html,/Daily goal finish/);assert.match(html,/checkpoint-macros/);assert.match(html,/checkpoint-range/);assert.match(html,/within range/);assert.match(html,/±10%/);assert.doesNotMatch(html,/By this planned meal/);assert.match(html,/not a validated optimum or a guarantee of energy levels/);assert.deepEqual(storage(),before);});
test('planned meals show green Logged state from linked food entries and reset when the entry is removed',async()=>{const before=storage();const [date,plan]=Object.entries(before.plans).find(([date,plan])=>plan.meals.some(m=>!(before.days[date]?.meals||[]).some(log=>log.planMealId===m.id)));const index=plan.meals.findIndex(m=>!(before.days[date]?.meals||[]).some(log=>log.planMealId===m.id));await click({action:'nav',view:'plan'});await click({action:'plan-day',date});await click({action:'eat-plan',date,index:String(index)});element('#confirm-action').onclick();let html=element('#app').innerHTML;const button=new RegExp('class="btn meal-logged"[^>]*data-date="'+date+'"[^>]*data-index="'+index+'"');assert.match(html,button);assert.match(html,/> Logged<\/button>/);const count=storage().days[date].meals.length;await click({action:'eat-plan',date,index:String(index)});assert.match(element('#modal').innerHTML,/Log another serving/);assert.equal(storage().days[date].meals.length,count);element('#modal').close();const logged=storage().days[date].meals.find(m=>m.planMealId===plan.meals[index].id);await click({action:'open-day',date});await click({action:'delete-meal',id:logged.id});element('#confirm-action').onclick();await click({action:'nav',view:'plan',panel:'meals'});assert.doesNotMatch(element('#app').innerHTML,button);assert.match(element('#app').innerHTML,/> Log eaten<\/button>/);await click({action:'nav',view:'today'});assert.match(element('#app').innerHTML,/>Timeline<\/button>/);});
test('usual food categories save, filter, sort, edit and survive reopen without changing diary entries',async()=>{await click({action:'nav',view:'foods',panel:'usual'});await click({action:'clear-filter',list:'foods'});const before=structuredClone(storage().days);for(const food of [{name:'AAA breakfast',category:'breakfast',protein:100},{name:'ZZZ snack',category:'snack',protein:300},{name:'MMM lunch',category:'lunch',protein:200}]){await click({action:'new-usual'});assert.match(element('#modal').innerHTML,/name="category"/);element('#meal-form').onsubmit({preventDefault(){},target:{values:{...food,time:'09:00',portion:'1 serving',calories:'500',protein:String(food.protein),carbs:'30',fat:'10',servings:'1'}}});}element('#usual-category').onchange({target:{value:'breakfast'}});assert.match(element('#app').innerHTML,/AAA breakfast/);assert.doesNotMatch(element('#app').innerHTML,/ZZZ snack/);element('#usual-category').onchange({target:{value:'all'}});element('#usual-sort').onchange({target:{value:'protein'}});element('#usual-direction').onchange({target:{value:'desc'}});assert.ok(element('#app').innerHTML.indexOf('ZZZ snack')<element('#app').innerHTML.indexOf('MMM lunch'));const index=storage().usualFoods.findIndex(f=>f.name==='AAA breakfast');await click({action:'edit-library',kind:'usual',index:String(index)});assert.match(element('#modal').innerHTML,/value="breakfast" selected/);element('#meal-form').onsubmit({preventDefault(){},target:{values:{name:'AAA breakfast',category:'dinner',time:'09:00',portion:'1 serving',calories:'500',protein:'100',carbs:'30',fat:'10',servings:'1'}}});assert.equal(storage().usualFoods[index].category,'dinner');assert.deepEqual(storage().days,before);const saved=structuredClone(storage());await import('../app.js?usual-categories-reopen');assert.deepEqual(storage().usualFoods,saved.usualFoods);});

test('Overview Copy writes the selected day stats to clipboard and offers a fallback without changing data',async()=>{const date='2026-09-01';await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});const html=element('#app').innerHTML;assert.match(html,/data-action="copy-day-stats"/);assert.ok(html.indexOf('data-action="copy-day-stats"')<html.indexOf('data-action="quick-food-dialog"',html.indexOf('data-action="copy-day-stats"')));const before=structuredClone(storage()),old=Object.getOwnPropertyDescriptor(navigator,'clipboard');let copied='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{copied=text;}}});try{await click({action:'copy-day-stats'});assert.match(copied,/stats for 2026-09-01/);assert.match(copied,/progressAgainstDailyGoals/);assert.match(copied,/loggedMeals/);assert.match(copied,/checkIn/);assert.match(copied,/rest of this day/);assert.deepEqual(storage(),before);element('#modal').close();navigator.clipboard.writeText=async()=>{throw Error('Clipboard denied');};await click({action:'copy-day-stats'});assert.match(element('#modal').innerHTML,/Copy your prompt/);assert.match(element('#modal').innerHTML,/copy-fallback/);assert.match(element('#modal').innerHTML,/2026-09-01/);assert.deepEqual(storage(),before);}finally{if(old)Object.defineProperty(navigator,'clipboard',old);else delete navigator.clipboard;}});
test('Plan shows a compact checkpoint selector and keeps meals and full daily totals available',async()=>{element('#modal').close();const before=structuredClone(storage()),date=Object.keys(before.plans).find(k=>before.plans[k].meals.length);await click({action:'nav',view:'plan'});await click({action:'plan-day',date});let html=element('#app').innerHTML;assert.match(html,/Fuel goals by time/);assert.equal((html.match(/data-action="plan-fuel-time"/g)||[]).length,6);assert.match(html,/<section class="plan-daily-totals" aria-label="Daily plan">/);assert.doesNotMatch(html,/<details class="plan-daily-totals"/);assert.match(html,/<h3>Daily plan<\/h3><div class="macro-row nutrition-row">/);assert.match(html,/plan-fuel-macros/);assert.match(html,/Planned totals · ±10% range/);assert.match(html,/data-action="add-plan"/);assert.ok(html.indexOf('plan-fuel-guide')<html.indexOf('swipe-meal'));await click({action:'plan-fuel-time',time:'12:00'});html=element('#app').innerHTML;assert.match(html,/data-time="12:00" aria-pressed="true"/);assert.match(html,/>By 12:00 PM</);assert.deepEqual(storage(),before);});
test('morning afternoon and evening check-ins persist independently and preserve historical ratings',async()=>{const date='2026-10-19';await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'checkin'});let html=element('#app').innerHTML;for(const key of ['energyMorning','energyAfternoon','energyEvening'])assert.match(html,new RegExp('name="'+key+'"'));assert.doesNotMatch(html,/name="energyBefore"|name="energyAfter"/);const before=structuredClone(storage());element('#checkin').onsubmit({preventDefault(){},target:{values:{energyMorning:'5',energyAfternoon:'',energyEvening:''}}});assert.equal(storage().days[date].energyMorning,5);assert.equal(storage().days[date].energyAfternoon,null);element('#checkin').onsubmit({preventDefault(){},target:{values:{energyAfternoon:'7',energyEvening:'8'}}});const saved=structuredClone(storage());assert.equal(saved.days[date].energyMorning,5);assert.equal(saved.days[date].energyAfternoon,7);assert.equal(saved.days[date].energyEvening,8);assert.deepEqual(saved.days[date].meals,before.days[date]?.meals||[]);assert.equal(saved.days[date].energyBefore,before.days[date]?.energyBefore??null);element('#checkin').onsubmit({preventDefault(){},target:{values:{energyMorning:'11'}}});assert.deepEqual(storage(),saved);await click({action:'nav',view:'today',panel:'overview'});html=element('#app').innerHTML;assert.match(html,/Morning/);assert.match(html,/Afternoon/);assert.match(html,/Evening/);await click({action:'nav',view:'today',panel:'training'});assert.match(element('#app').innerHTML,/Self-rated morning, afternoon and evening energy/);await import('../app.js?energy-dayparts-reopen');assert.deepEqual(storage().days,saved.days);});

test('Timeline workout editor saves date-only time and duration, validates, restores and survives reopening',async()=>{const seeded=storage();seeded.weeklyTraining.push({id:'timeline-test-bjj',day:1,title:'Evening BJJ',type:'BJJ',time:'18:00',duration:60,intensity:'Moderate'});memory.set('fuel-and-flow-v1',JSON.stringify(seeded));await import('../app.js?timeline-workout-test');await click({action:'open-day',date:'2026-10-19'});await click({action:'nav',view:'today',panel:'training'});assert.match(element('#app').innerHTML,/data-action="edit-timeline-workout"/);await click({action:'edit-timeline-workout',date:'2026-10-19',id:'timeline-test-bjj'});assert.match(element('#modal').innerHTML,/Applies to this date only/);const before=structuredClone(storage());const submit=(time,duration)=>element('#timeline-workout-form').onsubmit({preventDefault(){},target:{values:{time,duration}}});submit('19:15','75');let saved=storage();assert.deepEqual(saved.weeklyTraining,before.weeklyTraining);assert.deepEqual(saved.days['2026-10-19'].meals,before.days['2026-10-19'].meals);assert.equal(saved.days['2026-10-19'].trainingTimingOverrides[0].time,'19:15');assert.match(element('#app').innerHTML,/7:15 PM/);assert.match(element('#app').innerHTML,/75 min/);await click({action:'edit-timeline-workout',date:'2026-10-19',id:'timeline-test-bjj'});submit('19:15','-1');assert.match(element('#timeline-workout-error').textContent,/whole-number duration/);assert.deepEqual(storage(),saved);const oldSetItem=localStorage.setItem;try{localStorage.setItem=()=>{throw Error('Storage full');};submit('20:30','45');assert.match(element('#timeline-workout-error').textContent,/Could not save/);assert.deepEqual(storage(),saved);assert.equal(element('#modal').open,true);}finally{localStorage.setItem=oldSetItem;}await import('../app.js?timeline-workout-reopen');assert.deepEqual(storage().days,saved.days);await click({action:'open-day',date:'2026-10-19'});await click({action:'edit-timeline-workout',date:'2026-10-19',id:'timeline-test-bjj'});element('#reset-workout-timing').onclick();assert.deepEqual(storage().days['2026-10-19'].trainingTimingOverrides,[]);});

test('timeline records and gaps retain swipe Edit while nutrition checkpoints have no edit action',async()=>{const date='2026-10-19';const seed=storage();seed.days[date].meals.push({id:'swipe-meal-early',time:'08:00',name:'Timeline breakfast',portion:'1 serving',calories:300,protein:20,carbs:40,fat:8},{id:'swipe-meal-late',time:'14:00',name:'Timeline lunch',portion:'1 serving',calories:500,protein:40,carbs:60,fat:12});seed.days[date].drinks=[...(seed.days[date].drinks||[]),{id:'swipe-drink',time:'10:00',type:'Water',ounces:16,calories:0,protein:0,carbs:0,fat:0}];memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?all-timeline-swipes');await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'training'});let html=element('#app').innerHTML;assert.match(html,/timeline-swipe/);assert.match(html,/data-action="edit-timeline-workout"/);assert.doesNotMatch(html,/data-action="edit-timeline-goals"/);assert.match(html,/data-action="edit-meal"/);assert.match(html,/data-action="edit-drink"/);assert.match(html,/data-action="edit-timeline-gap"/);assert.equal((html.match(/class="fuel-event /g)||[]).length-6,(html.match(/class="swipe-meal timeline-swipe"/g)||[]).length);for(const checkpoint of html.matchAll(/<li class="fuel-event checkpoint [\s\S]*?<\/li>/g)){assert.doesNotMatch(checkpoint[0],/swipe-meal|data-action|data-swipe-toggle/);}assert.doesNotMatch(html,/timeline-workout-heading/);const before=structuredClone(storage());await click({action:'edit-meal',id:before.days[date].meals[0].id});assert.match(element('#modal').innerHTML,/Edit eaten meal/);element('#modal').close();const saved=structuredClone(storage());await click({action:'edit-timeline-gap',date,from:before.days[date].meals[0].time,to:'23:59'});assert.match(element('#modal').innerHTML,/This reminder is calculated from meal times/);assert.match(element('#modal').innerHTML,/data-gap-meal/);element('#gap-add-meal').onclick();assert.match(element('#modal').innerHTML,/<h2>Add food/);assert.deepEqual(storage(),saved);});

test('timeline drink and surrounding meal editors save into the timeline without changing other entries',async()=>{const date='2026-10-19';await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'training'});let before=structuredClone(storage());await click({action:'edit-drink',id:'swipe-drink'});assert.match(element('#modal').innerHTML,/Edit drink/);const drinkForm=element('#edit-drink-form');drinkForm.values={type:'Water',time:'10:30',ounces:'24',calories:'0',protein:'0',carbs:'0',fat:'0'};drinkForm.onsubmit({preventDefault(){},target:drinkForm});assert.equal(storage().days[date].drinks.find(x=>x.id==='swipe-drink').ounces,24);assert.deepEqual(storage().days[date].meals,before.days[date].meals);assert.match(element('#app').innerHTML,/10:30 AM/);await click({action:'edit-timeline-gap',date,from:'08:00',to:'14:00'});const buttons=element('#modal').innerHTML;assert.match(buttons,/Timeline breakfast/);assert.match(buttons,/Timeline lunch/);element('#modal').querySelectorAll('[data-gap-meal]').find(x=>x.dataset.gapMeal==='swipe-meal-early').onclick();assert.match(element('#modal').innerHTML,/Edit eaten meal/);before=structuredClone(storage());element('#meal-form').onsubmit({preventDefault(){},target:{values:{name:'Timeline breakfast',portion:'1 serving',time:'09:15',date,calories:'320',protein:'22',carbs:'42',fat:'8',servings:'1',copyWeek:date,copyDestination:'plan'}}});assert.match(element('#app').innerHTML,/9:15 AM/);assert.equal(storage().days[date].meals.find(x=>x.name==='Timeline breakfast').calories,320);assert.deepEqual(storage().days[date].drinks,before.days[date].drinks);assert.deepEqual(storage().weeklyTraining,before.weeklyTraining);});
test('completed timeline checkpoints remain read-only and preserve saved historical goals',async()=>{const date='2026-10-20',seed=storage();seed.days[date]={meals:[],complete:true,goalSnapshot:{type:'bjj',label:'BJJ Training Day',calories:2200,protein:165,carbs:235,fat:67,capturedAt:'2026-10-20T23:00:00Z',source:'Completed food log'}};memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?readonly-saved-goals');await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'training'});const before=structuredClone(storage());assert.match(element('#app').innerHTML,/saved historical/);assert.doesNotMatch(element('#app').innerHTML,/edit-timeline-goals/);await import('../app.js?readonly-saved-goals-reopen');assert.deepEqual(storage().days[date].goalSnapshot,before.days[date].goalSnapshot);assert.deepEqual(storage().nutritionGoals,before.nutritionGoals);});

test('legacy exercise logs open in the Exercise editor from the timeline, not Check-in',async()=>{
 const date='2026-10-26',seed=storage();
 seed.weeklyTraining=[{id:'legacy-bjj-plan',day:1,title:'Scheduled BJJ',type:'BJJ',time:'18:00',duration:90,intensity:'Moderate'}];
 seed.days[date]={meals:[],complete:true,bjjMinutes:60,bjjTimeOfDay:'18:15',walkMinutes:0,walkTimeOfDay:'08:20',notes:'Older entry'};
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?exercise-legacy');
 await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'checkin'});
 assert.doesNotMatch(element('#app').innerHTML,/name="(?:bjjMinutes|walkMinutes|bjjTimeOfDay|notes)"/);
 await click({action:'nav',view:'today',panel:'training'});let html=element('#app').innerHTML;
 assert.match(html,/6:15 PM/);assert.match(html,/60 min logged/);assert.doesNotMatch(html,/90 min/);assert.match(html,/data-action="edit-exercise" data-date="2026-10-26" data-id="actual-BJJ"/);
 await click({action:'edit-exercise',date,id:'actual-BJJ'});assert.match(element('#modal').innerHTML,/Edit logged exercise/);assert.match(element('#modal').innerHTML,/name="duration" value="60"/);
 const before=structuredClone(storage()),form=element('#exercise-entry'),submit=(time,duration)=>{form.values={time,duration};form.onsubmit({preventDefault(){}});};
 submit('25:00','61');assert.deepEqual(storage(),before);submit('18:20','61');
 const saved=storage();assert.equal(saved.days[date].bjjMinutes,61);assert.equal(saved.days[date].bjjTimeOfDay,'18:20');assert.equal(saved.days[date].walkMinutes,0);assert.deepEqual(saved.days[date].meals,before.days[date].meals);assert.deepEqual(saved.weeklyTraining,before.weeklyTraining);
 assert.match(element('#app').innerHTML,/61 min logged/);
 await click({action:'open-overview-exercise'});assert.match(element('#app').innerHTML,/Edit BJJ training, 61 min/);assert.match(element('#app').innerHTML,/Edit Walking, 0 min/);
 await click({action:'edit-exercise',date,id:'actual-Walk'});submit('08:30','2.5');assert.equal(storage().days[date].walkMinutes,0);
 await click({action:'edit-exercise',date,id:'actual-Walk'});element('#remove-exercise').onclick();element('#confirm-action').onclick();
 assert.equal(storage().days[date].walkTimeOfDay,null);assert.equal(storage().days[date].walkMinutes,null);
 assert.equal(storage().days[date].notes,'Older entry');assert.equal(storage().days[date].complete,true);
});

test('Today quick logging preserves the plan and uses actual-log links, with duplicate protection and undo',async()=>{
 const date=dateKey(),seed=storage(),meal={id:'quick-plan-seed',name:'Pre-BJJ A: Trial snack',time:'17:00',portion:'1 banana',calories:200,protein:2,carbs:48,fat:0};
 seed.plans[date]={meals:[meal],notes:'keep'};seed.days[date]={meals:[],drinks:[],complete:false};
 seed.profile.hydrationGoal=96;
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?quick-regression');
 assert.match(element('#app').innerHTML,/data-action="quick-eat"/);
 await click({action:'quick-eat',date,id:meal.id});assert.equal(storage().days[date].meals[0].planMealId,meal.id);
 await click({action:'quick-eat',date,id:meal.id});assert.equal(storage().days[date].meals.length,1);
 assert.match(element('#app').innerHTML,/Extra serving/);assert.match(element('#app').innerHTML,/today-logged-badge[^>]*><svg[^>]*aria-hidden="true"[^>]*>.*?<\/svg> Logged/);assert.doesNotMatch(element('#app').innerHTML,/today-destination-grid/);assert.equal(storage().plans[date].meals[0].calories,200);
 element('#toast').lastChild.onclick();assert.equal(storage().days[date].meals.length,0);
 await click({action:'quick-portion',date,id:meal.id});const form=element('#quick-portion-form');form.values={multiplier:'0.5'};form.onsubmit({preventDefault(){}});
 assert.equal(storage().days[date].meals[0].calories,100);
 await click({action:'quick-water',oz:'16'});assert.equal(storage().days[date].drinks[0].ounces,16);
 assert.match(element('#app').innerHTML,/<strong class="quick-water-total">16<\/strong>/);
 assert.match(element('#app').innerHTML,/<span class="quick-water-target">[\d,.]+<\/span>/);
 element('#toast').lastChild.onclick();assert.deepEqual(storage().days[date].drinks,[]);
 assert.equal(storage().days[date].meals.length,1);
 await click({action:'quick-water-settings'});const water=element('#quick-water-form');water.values={size0:'12',size1:'32'};water.onsubmit({preventDefault(){}});
 await click({action:'quick-water',oz:'12'});assert.equal(storage().days[date].drinks[0].ounces,12);
});

test('Exercise BJJ notes preserves trial scores without creating or changing workouts',async()=>{
 const date=dateKey(),day=new Date().getDay(),seed=storage();
 seed.weeklyTraining.push({id:'bjj-quick',day,title:'BJJ session',type:'BJJ',time:'18:00',duration:60,intensity:'Moderate'});
 seed.days[date]={meals:[],drinks:[],complete:false,notes:'Existing context',sleep:7.5};
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?quick-bjj-regression');
 await click({action:'quick-exercise',scheduleId:'bjj-quick'});const before=storage();await click({action:'quick-bjj'});assert.match(element('#modal').innerHTML,/Snack trial · A/);
 const f=element('#quick-bjj-form');f.values={notes:'Existing context',pre:'5',late:'8',comfort:'0'};f.onsubmit({preventDefault(){}});
 const saved=storage();assert.equal(saved.days[date].bjjMinutes,null);assert.deepEqual(saved.days[date].exercises,before.days[date].exercises);assert.match(saved.days[date].notes,/Existing context\nSnack trial \(A\).*8\/10.*0\/3/);assert.equal(saved.days[date].sleep,7.5);assert.deepEqual(saved.weeklyTraining,before.weeklyTraining);
 await click({action:'nav',view:'plan'});assert.match(element('#app').innerHTML,/Import weekly plan/);await click({action:'weekly-import'});assert.match(element('#app').innerHTML,/Import a meal plan/);
});

test('Adding food from Plan defaults to the plan, and explicit eaten selection keeps the edit destinations separate',async()=>{
 const date=dateKey(),before=storage();
 await click({action:'nav',view:'plan'});await click({action:'plan-today'});await click({action:'add-plan'});
 assert.match(element('#modal').innerHTML,/value="plan" selected/);
 const f=element('#meal-form');f.values={name:'Plan-only food',date,time:'17:00',portion:'1 bowl',calories:'140',protein:'5',carbs:'21',fat:'4',copyWeek:date,copyDestination:'plan'};f.onsubmit({preventDefault(){},target:f});
 assert.ok(storage().plans[date].meals.some(m=>m.name==='Plan-only food'));assert.deepEqual(storage().days,before.days);
 await click({action:'add-plan'});f.values={...f.values,name:'Actually eaten',destination:'actual'};f.onsubmit({preventDefault(){},target:f});
 assert.ok(storage().days[date].meals.some(m=>m.name==='Actually eaten'));assert.ok(!storage().plans[date].meals.some(m=>m.name==='Actually eaten'));
});

test('Today shows all check-in categories, preserves a recorded zero and never treats schedule data as logged',async()=>{
 const date='2026-10-22',seed=storage();seed.weeklyTraining.push({id:'highlight-planned-bjj',day:4,type:'BJJ',title:'BJJ planned only',time:'18:00',duration:60,intensity:'Hard'});
 seed.days[date]={meals:[],complete:false,energyMorning:7,steps:0,sleep:7.5,liftMinutes:45,liftTimeOfDay:'12:15',weight:174};
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?checkin-highlights');
 await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});let html=element('#app').innerHTML;
 assert.match(html,/Logged check-in/);assert.match(html,/data-checkin-stat="energyMorning"[^>]*><dt>Morning energy<\/dt><dd><button[^>]*aria-label="Edit Morning energy: 7\/10"[^>]*><strong>7<span>\/10<\/span>/);assert.match(html,/data-checkin-stat="steps"[^>]*><dt>Steps<\/dt><dd><button[^>]*aria-label="Edit Steps: 0"[^>]*><strong>0<\/strong>/);
 const keys=['energyMorning','energyAfternoon','energyEvening','steps','sleep','sleepQuality','soreness','stress','recovery','weight'];
 for(const key of keys)assert.match(html,new RegExp('data-checkin-stat="'+key+'"'));
 for(const key of ['energyAfternoon','stress'])assert.match(html,new RegExp('class="checkin-highlight checkin-unlogged[^"]*" data-checkin-stat="'+key+'"'));
 assert.doesNotMatch(html,/data-checkin-stat="(?:bjj|lift|walk)(?:TimeOfDay|Minutes)"/);
 assert.match(html,/Edit Weights training, 45 min[\s\S]*?12:15 PM · 45 min · Logged/);
 assert.match(html,/data-action="edit-overview-checkin" data-key="steps"/);
 await click({action:'open-day',date:'2026-07-03'});await click({action:'nav',view:'today',panel:'overview'});html=element('#app').innerHTML;
 assert.equal((html.match(/class="checkin-highlight checkin-unlogged[^"]*"/g)||[]).length,keys.length);
});

test('inline check-in validates, saves only the selected field and date, and supports cancel, select and zero',async()=>{
 const date='2026-07-03',before=structuredClone(storage());await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});
 const form=element('#overview-checkin-entry'),submit=value=>{form.values={value};form.onsubmit({preventDefault(){}});};
 await click({action:'edit-overview-checkin',key:'energyAfternoon'});submit('11');assert.deepEqual(storage(),before);assert.match(element('#overview-checkin-error').textContent,/1 to 10/);
 await click({action:'cancel-overview-checkin'});assert.deepEqual(storage(),before);
 for(const [key,raw,value] of [['energyAfternoon','8',8],['sleep','7.5',7.5],['steps','0',0],['recovery','Good','Good']]){
  await click({action:'edit-overview-checkin',key});submit(raw);assert.equal(storage().days[date][key],value);
 }
 const saved=storage();assert.deepEqual(saved.plans,before.plans);assert.deepEqual(saved.weeklyTraining,before.weeklyTraining);assert.deepEqual(saved.days[date].meals,[]);assert.equal(saved.days[date].energyMorning,null);
 assert.match(element('#app').innerHTML,/data-checkin-stat="steps"[^>]*><dt>Steps<\/dt><dd><button[^>]*aria-label="Edit Steps: 0"[^>]*><strong>0<\/strong>/);
 await import('../app.js?inline-checkin-reopen');await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});
 assert.match(element('#app').innerHTML,/data-checkin-stat="recovery"[^>]*><dt>Recovery<\/dt><dd><button[^>]*aria-label="Edit Recovery: Good"[^>]*><strong>Good<\/strong>/);
});

test('recorded check-in tiles reopen prefilled, validate changes and keep other stored metrics intact',async()=>{
 const date='2026-07-03',seed=storage();seed.days[date].energyBefore=6;delete seed.days[date].energyAfternoon;
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?filled-checkin-edits');
 await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});
 const form=element('#overview-checkin-entry'),submit=value=>{form.values={value};form.onsubmit({preventDefault(){}});};
 const tile=key=>element(`[data-checkin-stat="${key}"]`);
 await click({action:'edit-overview-checkin',key:'steps'});assert.match(tile('steps').innerHTML,/name="value"[^>]*value="0"/);
 await click({action:'cancel-overview-checkin'});
 await click({action:'edit-overview-checkin',key:'recovery'});assert.match(tile('recovery').innerHTML,/<option value="Good" selected>/);
 submit('Okay');assert.equal(storage().days[date].recovery,'Okay');
 await click({action:'edit-overview-checkin',key:'energyBefore'});assert.match(tile('energyBefore').innerHTML,/name="value"[^>]*value="6"/);
 const before=structuredClone(storage());submit('11');assert.deepEqual(storage(),before);submit('7');
 assert.deepEqual(storage().days[date],{...before.days[date],energyBefore:7});
 await click({action:'edit-overview-checkin',key:'sleep'});assert.match(tile('sleep').innerHTML,/name="value"[^>]*value="7.5"/);submit('8.1');
 assert.equal(storage().days[date].sleep,8.1);assert.equal(storage().days[date].steps,0);
});

test('Overview uses the Check-in rating options, preserves stored types, and leaves numeric editors alone',async()=>{
 const date='2026-07-04';await click({action:'open-day',date});
 await click({action:'nav',view:'today',panel:'checkin'});
 const page=element('#app').innerHTML,form=element('#overview-checkin-entry');
 const submit=value=>{form.values={value};form.onsubmit({preventDefault(){}});};
 const tile=key=>element(`[data-checkin-stat="${key}"]`);
 const options=html=>[...html.matchAll(/<option value="([^"]+)"(?: selected)?>[^<]*<\/option>/g)].map(m=>m[1]);
 await click({action:'nav',view:'today',panel:'overview'});
 for(const [key,value,expected] of [['sleepQuality','4',4],['soreness','2',2],['stress','3',3],['recovery','Good','Good']]){
  await click({action:'edit-overview-checkin',key});
  const field=page.split(`<select name="${key}">`)[1].split('</select>')[0];
  const inline=tile(key).innerHTML.match(/<select[^>]*>[\s\S]*?<\/select>/)[0];
  assert.deepEqual(options(inline),options(field));
  const before=storage();submit('invalid');assert.deepEqual(storage(),before);
  submit(value);assert.equal(storage().days[date][key],expected);
  await click({action:'edit-overview-checkin',key});
  assert.ok(tile(key).innerHTML.includes(`<option value="${value}" selected>`));
  await click({action:'cancel-overview-checkin'});
 }
 await click({action:'edit-overview-checkin',key:'sleep'});
 assert.match(tile('sleep').innerHTML,/<input[^>]*type="number"/);
 await click({action:'cancel-overview-checkin'});
});

test('Today shows all logged macros, not planned food, and updates on Eat and Undo',async()=>{
 const date=dateKey(),seed=storage();
 const food=(id,calories,protein,carbs,fat)=>({id,name:id,portion:'1 serving',time:'12:00',calories,protein,carbs,fat});
 seed.days[date]={meals:[food('Breakfast',250,15,35,6)],drinks:[{...food('Shake',120,20,7,1),type:'Shake',ounces:12}],complete:false};
 seed.plans[date]={meals:[food('Lunch',400,30,40,12)],notes:''};
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?overview-macros');
 const macros=()=>element('#app').innerHTML.match(/<section class="overview-macros"[\s\S]*?<\/section>/)[0];
 assert.ok(element('#app').innerHTML.indexOf('>Your day</span></h2>')<element('#app').innerHTML.indexOf('class="overview-macros"'));
 for(const [key,value] of Object.entries({calories:370,protein:35,carbs:42,fat:7}))assert.match(macros(),new RegExp(`data-overview-nutrient="${key}"[^>]*><dt>[^<]+</dt><dd><strong>${value}</strong>`));
 await click({action:'quick-eat',date,id:'Lunch'});assert.match(macros(),/<strong>770<\/strong>/);
 element('#toast').lastChild.onclick();assert.match(macros(),/<strong>370<\/strong>/);
});

test('exercise taps log once, preserve completed food logs and weekly plans, and update the timeline',async()=>{
 const date='2026-11-23',seed=storage(),schedule=[{id:'bjj-a',day:1,title:'No-gi',type:'BJJ',time:'18:00',duration:90,intensity:'Moderate'},{id:'bjj-b',day:1,title:'Drills',type:'BJJ',time:'19:30',duration:30,intensity:'Light'},{id:'lift-a',day:1,title:'Upper body',type:'Weights',time:'',duration:null,intensity:'Moderate'}];
 seed.days[date]={meals:[],complete:true};seed.weeklyTraining=schedule;
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?overview-exercise');await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});
 const html=()=>element('#app').innerHTML,entries=()=>storage().days[date].exercises||[];
 assert.match(html(),/Log No-gi, 90 min/);assert.match(html(),/data-swipe-primary data-action="quick-exercise" data-schedule-id="bjj-a"/);assert.match(html(),/meal-swipe-actions" aria-hidden="true"><button[^>]*data-action="edit-timeline-workout"[^>]*aria-label="Edit exercise: No-gi"/);assert.doesNotMatch(html(),/Log Walk, 20 min/);assert.match(html(),/Log Upper body, Duration not set/);
 await click({action:'quick-exercise',scheduleId:'bjj-a'});await click({action:'quick-exercise',scheduleId:'bjj-a'});assert.equal(entries().length,1);
 assert.match(html(),/Edit No-gi, 90 min/);assert.match(html(),/Log Drills, 30 min/);assert.equal(storage().days[date].complete,true);
 await click({action:'quick-bjj'});assert.match(element('#modal').innerHTML,/BJJ notes/);assert.doesNotMatch(element('#modal').innerHTML,/name="minutes"/);
 const bjjNotes=element('#quick-bjj-form');bjjNotes.values={notes:'Notes work'};bjjNotes.onsubmit({preventDefault(){}});assert.equal(storage().days[date].bjjMinutes,null);
 await click({action:'edit-timeline-workout',date,id:'bjj-b'});element('#timeline-workout-form').onsubmit({preventDefault(){},target:{values:{time:'19:15',duration:'35'}}});
 assert.match(html(),/7:15 PM · 35 min · Planned/);
 await click({action:'quick-exercise',scheduleId:'bjj-b'});assert.equal(entries().find(x=>x.scheduleId==='bjj-b').time,'19:15');
 element('#toast').lastChild.onclick();assert.equal(entries().length,1);assert.equal(storage().days[date].complete,true);
 await click({action:'quick-exercise',scheduleId:'lift-a'});assert.match(element('#modal').innerHTML,/Log exercise/);assert.equal(entries().length,1);element('#modal').close();
 await click({action:'add-exercise'});const form=element('#exercise-entry');form.values={title:'Bike & hills',type:'Other',duration:'35',time:'16:00'};
 form.onsubmit({preventDefault(){}});assert.equal(entries().length,2);assert.match(html(),/Edit Bike &amp; hills, 35 min/);
 await click({action:'edit-exercise',id:entries().at(-1).id});form.values={...form.values,duration:'40'};form.onsubmit({preventDefault(){}});assert.equal(entries().at(-1).duration,40);
 await click({action:'nav',view:'today',panel:'training'});assert.match(html(),/40 min logged/);assert.match(html(),/data-action="edit-exercise"/);
 assert.deepEqual(storage().weeklyTraining,schedule);assert.deepEqual(storage().days[date].meals,[]);
 await import('../app.js?overview-exercise-reopen');await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});assert.match(html(),/Edit Bike &amp; hills, 40 min/);
 await click({action:'edit-exercise',id:entries().at(-1).id});element('#remove-exercise').onclick();element('#confirm-action').onclick();assert.equal(entries().length,1);
});

test('Overview weight shows a separate seven-day average, refreshes it on save and leaves Trends available',async()=>{
 const date='2026-08-15',seed=storage();
 for(const [delta,weight] of [[-7,200],[-6,174],[-2,176],[0,172],[1,150]])seed.days[addDays(date,delta)]={meals:[],weight};
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?overview-weight-average');
 await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});
 const html=()=>element('#app').innerHTML;
 assert.doesNotMatch(html(),/today-destination-grid/);
 assert.match(html(),/Edit Weight: 172 lb/);
 assert.match(html(),/7-day average<\/span><strong>174<span> lb/);
 await click({action:'edit-overview-checkin',key:'weight'});assert.match(element('[data-checkin-stat="weight"]').innerHTML,/7-day average<\/span><strong>174<span> lb/);
 const form=element('#overview-checkin-entry');form.values={value:'173.5'};form.onsubmit({preventDefault(){}});
 assert.match(html(),/Edit Weight: 173.5 lb/);assert.match(html(),/7-day average<\/span><strong>174.5<span> lb/);
 await click({action:'open-day',date:addDays(date,-1)});await click({action:'nav',view:'today',panel:'overview'});
 assert.match(html(),/aria-label="Enter Weight"/);assert.match(html(),/7-day average<\/span><strong>183.3<span> lb/);
 await click({action:'open-day',date:'2026-06-01'});await click({action:'nav',view:'today',panel:'overview'});
 assert.match(html(),/7-day average<\/span><strong>—<\/strong>/);
 await click({action:'nav',view:'insights',panel:'weight'});assert.match(html(),/Last 7 days/);
});

test('Exercise Trends shows an activity breakdown and steps across periods and drills into a date',async()=>{
 const date='2026-11-23',seed=storage();
 seed.days[date]={meals:[],steps:8000,exercises:[{id:'copy-x',type:'Walk',title:'Extra & walk',time:'10:00',duration:22}]};
 seed.weeklyTraining=[{id:'weekly-lift',day:1,title:'Lifting',type:'Weights',time:'08:00',duration:45,intensity:'Moderate'}];
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?exercise-trends');
 await click({action:'open-day',date});await click({action:'nav',view:'insights',panel:'exercise'});
 await click({action:'period',period:'day'});
 const html=()=>element('#app').innerHTML;
 for(const word of ['Training at a glance','By activity','Extra workouts','Total steps','8,000','Activity by date','Extra &amp; walk','22 min','45 min'])assert.ok(html().includes(word),word);
 assert.equal((html().match(/class="exercise-trend-day"/g)||[]).length,1);
 await click({action:'period',period:'week'});assert.equal((html().match(/class="exercise-trend-day"/g)||[]).length,7);
 await click({action:'period',period:'month'});assert.equal((html().match(/class="exercise-trend-day"/g)||[]).length,30);
 await click({action:'open-exercise-day',date});assert.match(html(),/id="overview-exercise"/);assert.match(html(),/Edit Extra &amp; walk, 22 min/);
});

test('Overview planned meal swipe actions target the selected date and leave the actual food log intact',async()=>{
 const date='2026-10-18',seed=storage();
 const meal={id:'overview-plan-action',name:'Planned oats',time:'08:00',portion:'1 bowl',calories:240,protein:15,carbs:36,fat:5};
 seed.plans[date]={meals:[meal],notes:''};
 seed.usualFoods=[{...meal,id:'replacement',name:'Usual yogurt'}];
 seed.days[date]={meals:[{...meal,id:'already-eaten',planMealId:meal.id}]};
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?overview-meal-swipe');
 await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});
 const html=()=>element('#app').innerHTML,saved=()=>storage().plans[date].meals;
 for(const action of ['swap-plan','edit-planned-meal','delete-planned-meal'])assert.ok(html().includes(`data-action="${action}" data-date="${date}" data-id="${meal.id}"`));
 assert.match(html(),/data-swipe-width="216"/);assert.match(html(),/today-logged-badge/);
 await click({action:'edit-planned-meal',date,id:meal.id});assert.match(element('#modal').innerHTML,/Edit planned meal/);
 const edit=element('#meal-form');edit.values={...meal,name:'Updated oats',date,servings:'1',copyWeek:date,copyDestination:'plan'};
 edit.onsubmit({preventDefault(){},target:edit});assert.equal(saved()[0].name,'Updated oats');assert.equal(saved()[0].id,meal.id);
 await click({action:'swap-plan',date,id:meal.id});const swap=element('#swap-form');swap.values={choice:'0',servings:'1'};swap.onsubmit({preventDefault(){}});
 assert.equal(saved()[0].name,'Usual yogurt');
 await click({action:'delete-planned-meal',date,id:meal.id});assert.match(element('#modal').innerHTML,/Logged food stays intact/);
 element('#confirm-action').onclick();assert.equal(saved().length,0);assert.deepEqual(storage().days[date].meals,seed.days[date].meals);
});

test('empty check-in tiles show only the plus and retain an accessible action label',async()=>{
 await click({action:'open-day',date:'2026-06-04'});await click({action:'nav',view:'today',panel:'overview'});
 const html=element('#app').innerHTML;
 assert.match(html,/checkin-add-trigger[^>]+aria-label="Enter Steps"><svg[^>]+aria-hidden="true"[^>]*>/);
 assert.doesNotMatch(html,/>Enter value</);
 await click({action:'edit-overview-checkin',key:'steps'});
 assert.match(element('[data-checkin-stat="steps"]').innerHTML,/name="value" type="number"/);
 await click({action:'cancel-overview-checkin'});
});

test('Overview planned exercise edit renames, retypes and deletes only the selected occurrence',async()=>{
 const date='2026-11-24',seed=storage();
 seed.weeklyTraining=[{id:'lift-date-only',day:2,title:'Upper body',type:'Weights',time:'12:00',duration:45,intensity:'Moderate'}];
 seed.days[date]={meals:[],complete:false};
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?planned-exercise-full-edit');
 await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});
 const edit=()=>click({action:'edit-timeline-workout',date,id:'lift-date-only'});
 await edit();assert.match(element('#modal').innerHTML,/Edit planned exercise/);
 assert.match(element('#modal').innerHTML,/name="title" value="Upper body"/);
 assert.match(element('#modal').innerHTML,/<select name="type">/);
 element('#timeline-workout-form').onsubmit({preventDefault(){},target:{values:{title:'Bike ride',type:'Other',time:'13:15',duration:'35'}}});
 assert.match(element('#app').innerHTML,/Log Bike ride, 35 min/);assert.equal(storage().days[date].exercises,undefined);
 await click({action:'quick-exercise',scheduleId:'lift-date-only'});
 const entry=storage().days[date].exercises[0];assert.equal(entry.title,'Bike ride');assert.equal(entry.type,'Other');
 await click({action:'edit-exercise',date,id:entry.id});
 assert.match(element('#modal').innerHTML,/<select name="type" >/);
 const form=element('#exercise-entry');form.values={title:'Long walk',type:'Walk',duration:'35',time:'13:15'};form.onsubmit({preventDefault(){}});
 assert.equal(storage().days[date].exercises[0].type,'Walk');
 await edit();element('#delete-planned-exercise').onclick();
 assert.match(element('#modal').innerHTML,/removed from this date only/);
 element('#confirm-action').onclick();
 assert.equal(storage().days[date].trainingTimingOverrides[0].removed,true);
 assert.equal(storage().days[date].exercises[0].title,'Long walk');
 assert.deepEqual(storage().weeklyTraining,seed.weeklyTraining);
 await import('../app.js?planned-exercise-full-edit-reopen');
 await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});
 assert.doesNotMatch(element('#app').innerHTML,/Log (Bike ride|Upper body)/);
 assert.match(element('#app').innerHTML,/Edit Long walk, 35 min/);
 await click({action:'open-day',date:'2026-12-01'});await click({action:'nav',view:'today',panel:'overview'});assert.match(element('#app').innerHTML,/Log Upper body, 45 min/);
});

test('appearance offers explicit theme variants and keeps all saved content intact',async()=>{
 const before=storage();
 await click({action:'nav',view:'settings',panel:'app'});
 assert.match(element('#app').innerHTML,/<option value="glass"[^>]*>Glass Dark<\/option>/);
 assert.match(element('#app').innerHTML,/<option value="ios"[^>]*>iOS System<\/option>/);
 assert.match(element('#app').innerHTML,/<option value="material-you"[^>]*>Material You System<\/option>/);
 const save=theme=>element('#settings').onsubmit({preventDefault(){},target:{values:{theme}}});
 for(const theme of ['glass','glass-light','cards','ios','ios-light','ios-dark','material-you','material-you-light','material-you-dark','system','dark','light']){
  save(theme);
  assert.deepEqual(storage(),{...before,profile:{...before.profile,theme}});
 }
 save('unknown');assert.equal(storage().profile.theme,'light');
});

test('appearance can save a selected font or clear it without changing other data',async()=>{
 const before=storage();
 await click({action:'nav',view:'settings',panel:'app'});
 assert.match(element('#app').innerHTML,/id="reset-theme-font"/);
 const save=themeFont=>element('#settings').onsubmit({preventDefault(){},target:{values:{theme:before.profile.theme,themeFont}}});
 save('atkinson');assert.deepEqual(storage(),{...before,profile:{...before.profile,themeFont:'atkinson'}});
 save('invalid');assert.equal(storage().profile.themeFont,'atkinson');
 save('');assert.deepEqual(storage(),before);
});

test('Overview macro rings distinguish partial, empty, over-goal and unset targets',async()=>{
 const date='2026-10-24',seed=storage();
 seed.weeklyTraining=[];
 seed.nutritionGoals.nonBjj={calories:2000,protein:100,carbs:20,fat:0};
 seed.days[date]={meals:[{id:'ring-lunch',name:'Lunch',portion:'1 serving',time:'12:00',calories:500,protein:0,carbs:30,fat:4}]};
 seed.plans[date]={meals:[{id:'planned-only',name:'Later',portion:'1 serving',time:'18:00',calories:900,protein:50,carbs:40,fat:10}],notes:''};
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?overview-color-rings');
 await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});
 const html=element('#app').innerHTML;
 assert.match(html,/data-overview-nutrient="calories"[\s\S]*?aria-label="25% of daily goal"[\s\S]*?stroke-dasharray="25 100"/);
 assert.match(html,/data-overview-nutrient="protein"[\s\S]*?aria-label="0% of daily goal"/);
 assert.match(html,/data-overview-nutrient="carbs" data-over-goal[\s\S]*?aria-label="150% of daily goal, over goal"[\s\S]*?stroke-dasharray="100 100"/);
 assert.match(html,/data-overview-nutrient="fat"[\s\S]*?aria-label="No daily goal set"/);
 assert.ok((html.match(/class="overview-section-icon"/g)||[]).length>=7);
});

test('Appearance includes platform-inspired base swatches alongside the custom picker',async()=>{
 await click({action:'nav',view:'settings',panel:'app'});
 const html=element('#app').innerHTML;
 assert.match(html,/aria-label="iOS base colors"/);
 assert.match(html,/aria-label="Material You base colors"/);
 assert.match(html,/aria-label="Material Health base colors"/);
 assert.equal((html.match(/data-base-preset="#[0-9a-f]{6}"/g)||[]).length,12);
 assert.match(html,/id="choose-theme-base"[^>]*aria-haspopup="dialog"/);
});

test('Overview keeps Add food in Planned meals without the Open plan or Check in shortcuts',async()=>{
 const date='2026-11-22';
 await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});
 const html=element('#app').innerHTML;
 assert.match(html,/<section class="card quick-plan"><div class="card-head">[\s\S]*?<button[^>]*data-action="quick-food-dialog" data-destination="plan"[^>]*>[\s\S]*?Add food<\/button><button[^>]*data-action="quick-barcode"[^>]*>[\s\S]*?Scan barcode<\/button><\/div><\/div>/);
 assert.doesNotMatch(html,/quick-today-actions|show-today-plan|>Open plan<|>Check in<\/button>/);
 assert.match(html,/>Check-in<\/button>/);
 await click({action:'quick-food-dialog',destination:'plan'});
 assert.match(element('#modal').innerHTML,/Add food/);element('#modal').close();
 await click({action:'nav',view:'plan',panel:'meals'});
 assert.match(element('#app').innerHTML,/data-view="plan" data-panel="meals"/);
 assert.match(element('#app').innerHTML,/data-date="2026-11-22" aria-current="date"/);
});

test('appearance uses named groups with headings inside the font and color cards',async()=>{
 await click({action:'nav',view:'settings',panel:'app'});
 const html=element('#app').innerHTML;
 assert.match(html,/<div class="appearance-fonts" role="group" aria-labelledby="appearance-fonts-title"><h3 id="appearance-fonts-title" class="appearance-group-title">App font<\/h3>/);
 assert.match(html,/<div class="appearance-colors" role="group" aria-labelledby="appearance-colors-title"><h3 id="appearance-colors-title" class="appearance-group-title">Theme colors<\/h3>/);
});

test('Overview shows the selected day’s full non-skipped plan totals below the title, independently of actual intake',async()=>{
 const date='2026-05-18',other='2026-05-19',allSkipped='2026-05-20',seed=storage();
 const meal={id:'overview-planned-logged',name:'Planned breakfast',time:'08:00',portion:'1 serving',calories:345.5,protein:23,carbs:50,fat:10};
 const dinner={...meal,id:'overview-planned-dinner',name:'Planned dinner',time:'19:00',calories:500,protein:30,carbs:40,fat:20};
 seed.plans[date]={meals:[meal,dinner,{...meal,id:'overview-planned-skipped',name:'Skipped snack',time:'13:00',skipped:true}]};
 seed.plans[other]={meals:[{...dinner,id:'other-date',calories:222}]};
 seed.plans[allSkipped]={meals:[{...meal,skipped:true}]};
 seed.days[date]={meals:[{...meal,id:'overview-actual',planMealId:meal.id,calories:180,protein:12}],drinks:[{id:'overview-drink',type:'Other',time:'10:00',ounces:12,calories:135,protein:0,carbs:25,fat:0}],complete:false};
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?overview-planned-totals');
 const html=()=>element('#app').innerHTML;
 const summary=()=>html().match(/<section class="plan-daily-totals" aria-label="Daily plan">[\s\S]*?<\/section>/)?.[0]||'';
 await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});
 assert.match(html(),/Planned meals<\/span><\/h2>[\s\S]*?Add food<\/button><button[^>]*data-action="quick-barcode"[^>]*>[\s\S]*?Scan barcode<\/button><\/div><\/div><section class="plan-daily-totals"/);
 for(const [label,value] of [['Calories','845.5'],['Protein','53'],['Carbs','90'],['Fat','30']]){
  assert.ok(summary().includes(label+' · Planned</span><strong>'+value+'<span class="small muted"> / '),label);
 }
 assert.match(html(),/data-overview-nutrient="calories"[\s\S]*?315/);
 const overviewTotal=summary(),before=storage();
 await click({action:'nav',view:'plan',panel:'meals'});await click({action:'plan-day',date});
 assert.equal(summary(),overviewTotal);
 await click({action:'nav',view:'today',panel:'overview'});
 assert.deepEqual(storage(),before);
 await click({action:'delete-planned-meal',date,id:dinner.id});element('#confirm-action').onclick();
 assert.match(summary(),/<strong>345\.5<span class="small muted"> \/ /);
 assert.equal(storage().days[date].meals[0].calories,180);
 await click({action:'next-day'});assert.match(summary(),/<strong>222<span class="small muted"> \/ /);
 await click({action:'next-day'});assert.equal(summary(),'');assert.match(html(),/Skipped/);
 await click({action:'next-day'});assert.equal(summary(),'');assert.match(html(),/No meals planned for this date/);
});

test('Overview shows planned macros for each meal with independently collapsed ingredients',async()=>{
 const date='2026-10-05',seed=storage();
 const breakfast={id:'plan-macro-a',name:'Breakfast bowl',time:'08:00',portion:'1 bowl & toppings',calories:327.5,protein:21.5,carbs:42,fat:8,ingredients:[{name:'Oats <dry>',amount:0.25,unit:'cup'},{name:'Banana',amount:1,unit:''}]};
 const lunch={id:'plan-macro-b',name:'Turkey sandwich',time:'12:00',portion:'Turkey on sourdough',calories:280,protein:25,carbs:32,fat:5};
 const skipped={...lunch,id:'plan-macro-c',name:'Skipped toast',time:'13:00',skipped:true};
 seed.plans[date]={meals:[breakfast,lunch,skipped]};
 seed.days[date]={meals:[{...lunch,id:'logged-lunch',planMealId:lunch.id,calories:140}],complete:false};
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?overview-meal-macros');
 await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});
 const before=storage(),html=()=>element('#app').innerHTML;
 const row=name=>html().slice(html().indexOf('<strong>'+name+'</strong>')).split('</details>')[0];
 assert.match(html(),/<details class="quick-more-meals" id="today-other-meals" open>/);
 const macros=/<div class="nutrition">327\.5 kcal · P 21\.5g · C 42g · F 8g<\/div>/;
 assert.match(row(breakfast.name),macros);
 assert.match(row(breakfast.name),/^<strong>Breakfast bowl<\/strong><div class="nutrition">[^<]+<\/div><\/div><div class="quick-row-actions">/);
 assert.match(row(breakfast.name),/<\/div><details class="quick-plan-ingredients"><summary>Portion &amp; ingredients<\/summary><p>1 bowl &amp; toppings<\/p><ul><li>0\.25 cup Oats &lt;dry&gt;<\/li><li>1 Banana<\/li><\/ul>/);
 assert.match(row(lunch.name),/<div class="nutrition">280 kcal · P 25g · C 32g · F 5g<\/div>.*Logged/);
 assert.match(row(lunch.name),/<details class="quick-plan-ingredients"><summary>Portion &amp; ingredients<\/summary><p>Turkey on sourdough<\/p>$/);
 assert.equal((html().match(/<details class="quick-plan-ingredients">/g)||[]).length,3);
 assert.match(html(),/<section class="card quick-plan">.*Calories · Planned<\/span><strong>607\.5/);
 await click({action:'nav',view:'plan',panel:'meals'});await click({action:'plan-day',date});
 assert.match(html(),macros);
 await click({action:'nav',view:'today',panel:'overview'});
 const more=element('#today-other-meals');more.open=false;more.ontoggle();
 await click({action:'nav',view:'today',panel:'overview'});
 assert.doesNotMatch(html(),/<details class="quick-more-meals" id="today-other-meals" open>/);
 assert.deepEqual(storage(),before);
});

test('one tap opens barcode mode for the selected day and keeps typed lookup available if permission is denied',async()=>{
 const date='2026-12-03',before=structuredClone(storage());let cameraCalls=0;
 const barcodePrior=Object.getOwnPropertyDescriptor(globalThis,'BarcodeDetector');
 const mediaPrior=Object.getOwnPropertyDescriptor(navigator,'mediaDevices');
 globalThis.BarcodeDetector=class{static async getSupportedFormats(){return ['ean_13'];}};
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{async getUserMedia(options){
  cameraCalls++;assert.equal(options.video.facingMode.ideal,'environment');assert.equal(options.audio,false);
  throw new DOMException('Blocked','NotAllowedError');
 }}});
 try{
  await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'overview'});
  assert.equal(cameraCalls,0);
  await click({action:'quick-barcode'});await new Promise(resolve=>setImmediate(resolve));
  assert.equal(cameraCalls,1);
  assert.match(element('#modal').innerHTML,/<details id="barcode-controls" class="barcode-controls" open>/);
  assert.match(element('#modal').innerHTML,/name="date"[^>]+value="2026-12-03"/);
  assert.equal(element('#meal-search-source').hidden,false);
  assert.match(element('#food-lookup-status').textContent,/Camera permission was declined/);
  assert.equal(typeof element('#lookup-barcode').onclick,'function');
  assert.deepEqual(storage(),before);
 }finally{
  element('#modal').close();
  if(barcodePrior)Object.defineProperty(globalThis,'BarcodeDetector',barcodePrior);else delete globalThis.BarcodeDetector;
  if(mediaPrior)Object.defineProperty(navigator,'mediaDevices',mediaPrior);else delete navigator.mediaDevices;
 }
});

test('barcode shortcuts are visible across Foods, Plan and Food log and keep entry context',async()=>{
 const date='2026-12-04',before=structuredClone(storage());
 await click({action:'open-day',date});
 for(const panel of ['usual','saved','recipes']){
  await click({action:'nav',view:'foods',panel});
  assert.match(element('#app').innerHTML,/data-action="quick-barcode" data-destination="plan"/);
 }
 await click({action:'nav',view:'plan',panel:'meals'});
 await click({action:'plan-day',date});
 assert.match(element('#app').innerHTML,/data-action="quick-barcode" data-destination="plan"/);
 await click({action:'quick-barcode',destination:'plan'});
 assert.match(element('#modal').innerHTML,/name="date"[^>]+value="2026-12-04"/);
 element('#modal').close();
 await click({action:'nav',view:'today',panel:'food'});
 assert.match(element('#app').innerHTML,/data-action="quick-barcode" data-destination="actual"/);
 await click({action:'quick-barcode',destination:'actual'});
 assert.match(element('#modal').innerHTML,/<option value="actual" selected>/);
 element('#modal').close();
 await click({action:'quick-food-dialog',destination:'actual'});
 assert.match(element('#modal').innerHTML,/data-quick-entry="barcode"/);
 element('#modal').close();
 await click({action:'add-meal'});
 assert.match(element('#modal').innerHTML,/id="meal-scan-barcode"/);
 element('#modal').close();
 assert.deepEqual(storage(),before);
});


test('Planned meals footer auto-completes the shared food log only after the final linked item, and Undo rolls back the flag and new snapshot',async()=>{
 const date=dateKey(),seed=storage(),meal={id:'finish-a',name:'Breakfast',time:'08:00',portion:'1 bowl',calories:300,protein:20,carbs:40,fat:7};
 seed.plans[date]={meals:[meal,{...meal,id:'finish-b',name:'Lunch',time:'12:00'}],notes:''};
 seed.days[date]={meals:[{...meal,id:'unlinked'}],complete:false};
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?auto-complete-overview');
 const html=()=>element('#app').innerHTML, checked=()=>/id="complete" checked/.test(html());
 assert.match(html(),/class="card quick-plan"[\s\S]*id="complete"[^>]*> All food and drinks logged[\s\S]*?<\/section>/);
 assert.equal(checked(),false);
 await click({action:'quick-eat',date,id:'finish-a'});
 assert.equal(checked(),false);assert.equal(storage().days[date].complete,false);
 await click({action:'quick-portion',date,id:'finish-b'});
 const form=element('#quick-portion-form');form.values={multiplier:'0.5'};form.onsubmit({preventDefault(){}});
 assert.equal(checked(),true);assert.equal(storage().days[date].complete,true);
 assert.equal(storage().days[date].goalSnapshot.source,'Completed food log');
 element('#toast').lastChild.onclick();
 assert.equal(checked(),false);assert.equal(storage().days[date].complete,false);assert.equal(storage().days[date].goalSnapshot,undefined);
 assert.equal(storage().days[date].meals.length,2);
 await click({action:'quick-eat',date,id:'finish-b'});
 await click({action:'quick-water',oz:String(seed.quickPrefs.waterOz[0])});
 assert.equal(checked(),true);assert.equal(storage().days[date].complete,true);
 await click({action:'section',group:'today',panel:'food'});
 assert.equal(checked(),true);
 element('#complete').onchange({target:{checked:false}});
 await click({action:'section',group:'today',panel:'overview'});
 assert.equal(checked(),false);
 await click({action:'quick-extra',date,id:'finish-b'});element('#confirm-action').onclick();
 assert.equal(checked(),false);
 await import('../app.js?auto-complete-override-reload');assert.equal(checked(),false);
});

test('Logging from Plan shares the same completion rule; skipped and empty plans do not automatically complete',async()=>{
 const date=addDays(dateKey(),-1),emptyDate=addDays(date,-1),seed=storage();
 const a={id:'plan-complete-a',name:'Snack',time:'15:00',portion:'1 bowl',calories:210,protein:18,carbs:32,fat:1},b={...a,id:'plan-complete-b',name:'Dinner',time:'19:00',skipped:true};
 seed.plans[date]={meals:[a,b],notes:''};delete seed.days[date];delete seed.plans[emptyDate];delete seed.days[emptyDate];
 memory.set('fuel-and-flow-v1',JSON.stringify(seed));await import('../app.js?auto-complete-plan');
 await click({action:'open-day',date:emptyDate});
 await click({action:'section',group:'today',panel:'overview'});
 assert.match(element('#app').innerHTML,/No meals planned[\s\S]*id="complete">/);
 assert.equal(storage().days[emptyDate],undefined);
 await click({action:'eat-plan',date,index:'0'});element('#confirm-action').onclick();
 assert.equal(storage().days[date].complete,false);
 await click({action:'eat-plan',date,index:'1'});element('#confirm-action').onclick();
 assert.equal(storage().days[date].complete,true);
 assert.equal(storage().days[date].meals[1].time,'19:00');
 await click({action:'open-day',date});assert.match(element('#app').innerHTML,/id="complete" checked/);
 await click({action:'section',group:'today',panel:'food'});
 await click({action:'delete-meal',id:storage().days[date].meals[1].id});element('#confirm-action').onclick();
 assert.equal(storage().days[date].complete,false);
});

test('Saved foods Add food saves the catalog entry only and deduplicates the same food and portion',async()=>{
 await click({action:'nav',view:'foods',panel:'saved'});
 assert.match(element('#app').innerHTML,/data-action="new-saved-food">[\s\S]*?Add food<\/button>/);
 const before=storage(),name='Manual saved seed crunch';
 const submit=async calories=>{
  await click({action:'new-saved-food'});
  const html=element('#modal').innerHTML;
  assert.match(html,/Save to saved foods/);
  assert.doesNotMatch(html,/name="(?:date|destination|saveUsual|copyWeek)"/);
  const f=element('#meal-form');f.values={name,portion:'3 crackers',time:'12:00',calories:String(calories),protein:'4',carbs:'16',fat:'5',servings:'1'};
  f.onsubmit({preventDefault(){},target:f});
 };
 await submit(125);
 const saved=storage().savedFoods.find(m=>m.name===name);
 assert.equal(saved.calories,125);
 assert.match(element('#app').innerHTML,/Manual saved seed crunch/);
 await submit(130);
 const after=storage();
 assert.equal(after.savedFoods.filter(m=>m.name===name).length,1);
 assert.equal(after.savedFoods.find(m=>m.name===name).id,saved.id);
 assert.equal(after.savedFoods.find(m=>m.name===name).calories,130);
 assert.deepEqual({...after,savedFoods:before.savedFoods},before);
});

test('Plan Add food offers a separate unchecked Saved foods checkbox under the Usual foods checkbox',async()=>{
 const date=dateKey(),before=storage();
 await click({action:'nav',view:'plan',panel:'meals'});await click({action:'plan-today'});
 const submit=async (name,extras={})=>{
  await click({action:'add-plan'});
  const html=element('#modal').innerHTML;
  assert.match(html,/name="saveUsual"> Also save as a usual food<\/label><label class="check"><input type="checkbox" name="saveToCatalog"> Add to saved foods/);
  const f=element('#meal-form');f.values={name,date,time:'15:00',portion:'1 bowl',calories:'250',protein:'15',carbs:'30',fat:'8',copyWeek:date,copyDestination:'plan',...extras};
  f.onsubmit({preventDefault(){},target:f});
 };
 await submit('Opt-out meal');assert.deepEqual(storage().savedFoods,before.savedFoods);
 await submit('Saved plan meal',{saveToCatalog:'on'});
 assert.equal(storage().savedFoods.filter(x=>x.name==='Saved plan meal').length,1);
 assert.deepEqual(storage().usualFoods,before.usualFoods);
 await submit('Both library lists meal',{saveToCatalog:'on',saveUsual:'on'});
 const after=storage();
 for(const name of ['Opt-out meal','Saved plan meal','Both library lists meal'])assert.ok(after.plans[date].meals.some(m=>m.name===name));
 assert.equal(after.savedFoods.filter(x=>x.name==='Both library lists meal').length,1);
 assert.equal(after.usualFoods.filter(x=>x.name==='Both library lists meal').length,1);
 assert.deepEqual(after.days,before.days);
});

test('Plan lookup does not save during review and an opted-in scaled portion has its own catalog key',async()=>{
 const oldFetch=global.fetch,date=dateKey(),name='Opt-in lookup yogurt';
 global.fetch=async url=>{assert.match(url,/api\/v3\/product\/4006381333931/);return new Response(JSON.stringify({status:1,product:{code:'4006381333931',product_name:name,serving_quantity:100,serving_quantity_unit:'g',nutriments:{'energy-kcal_100g':100,proteins_100g:10,carbohydrates_100g:12,fat_100g:2}}}));};
 try{
  const before=storage();
  await click({action:'nav',view:'plan',panel:'meals'});await click({action:'plan-today'});await click({action:'add-plan'});
  const form=element('#meal-form');
  form.values={name:'',time:'12:00',portion:'',date,calories:'',protein:'',carbs:'',fat:'',servings:'1',copyWeek:date,copyDestination:'plan'};
  form.elements={namedItem:key=>({get value(){return form.values[key]},set value(v){form.values[key]=String(v)}})};
  element('#food-barcode').value='4006381333931';await element('#lookup-barcode').onclick();
  element('#food-amount').value='1';element('#food-unit').value='serving';element('#food-amount').oninput();
  for(const [k,v] of Object.entries({calories:100,protein:10,carbs:12,fat:2}))element('#lookup-'+k).value=String(v);
  element('#use-food-result').onclick();
  assert.deepEqual(storage(),before);
  element('#meal-servings').value='1.5';form.values.servings='1.5';element('#meal-servings').oninput();
  form.values.saveToCatalog='on';form.onsubmit({preventDefault(){},target:form});
  const saved=storage().savedFoods.find(m=>m.name===name);
  assert.equal(saved.calories,150);assert.equal(saved.foodSource.amount,1.5);
  assert.ok(storage().plans[date].meals.some(m=>m.name===name&&m.calories===150));
  assert.deepEqual(storage().days,before.days);
 }finally{global.fetch=oldFetch;}
});

test('Material Health is selectable and provides customizable overview and filtered Trends',async()=>{
 const previous=storage().profile.theme;
 await click({action:'nav',view:'settings',panel:'app'});
 assert.match(element('#app').innerHTML,/Material Health Light/);
 element('#settings').onsubmit({preventDefault(){},target:{values:{theme:'material-health-light'}}});
 assert.equal(storage().profile.theme,'material-health-light');
 await click({action:'nav',view:'today',panel:'overview'});
 const html=element('#app').innerHTML;
 assert.match(html,/id="material-health-dashboard"/);
 assert.match(html,/data-dashboard-card="next"/);
 assert.match(html,/data-dashboard-card="hydration"/);
 assert.match(html,/data-dashboard-card="checkin"/);
 assert.doesNotMatch(html,/data-dashboard-card="recovery"/);
 assert.match(html,/dashboard-customize/);
 await click({action:'dashboard-customize'});
 assert.match(element('#mh-customizer').innerHTML,/Restore default layout/);
 assert.match(element('#mh-customizer').innerHTML,/Display density/);
 element('#mh-done').onclick();
 assert.equal(storage().dashboardPrefs.density,'comfortable');
 assert.ok(storage().dashboardPrefs.hidden.includes('recovery'));
 await click({action:'nav',view:'insights',panel:'summary'});
 assert.match(element('#app').innerHTML,/material-health-trend-cards/);
 await click({action:'material-trend-filter',filter:'bjj'});
 assert.match(element('#app').innerHTML,/aria-pressed="true" data-action="material-trend-filter" data-filter="bjj"/);
 await click({action:'nav',view:'settings',panel:'app'});
 element('#settings').onsubmit({preventDefault(){},target:{values:{theme:previous}}});
 assert.equal(storage().profile.theme,previous);
});

test('Material Health redesign groups logging, uses meal cards, and provides the account menu',async()=>{
 const fixture=emptyState(),date=dateKey();fixture.profile.name='Design test';fixture.profile.theme='material-health-light';
 fixture.plans[date]={meals:[{id:'mh-breakfast',name:'Protein oats',portion:'1 bowl',time:'09:00',calories:420,protein:35,carbs:45,fat:12}],notes:''};
 memory.set('fuel-and-flow-v1',JSON.stringify(fixture));
 await import('../app.js?material-health-redesign');
 await click({action:'nav',view:'today',panel:'overview'});
 const dashboard=element('#app').innerHTML;
 assert.match(dashboard,/mh-date-picker/);assert.match(dashboard,/mh-segmented/);assert.match(dashboard,/data-panel="log"/);
 assert.match(dashboard,/mh-checkin-primary/);assert.match(dashboard,/mh-nutrition-hero/);
 assert.match(dashboard,/icons\/logo.svg\?v=2.24.52/);
 await click({action:'section',group:'today',panel:'log'});
 assert.match(element('#app').innerHTML,/Log your day/);
 assert.match(element('#app').innerHTML,/mh-log-grid/);
 await click({action:'section',group:'today',panel:'hydration'});
 assert.match(element('#app').innerHTML,/mh-log-subnav/);
 await click({action:'nav',view:'plan',panel:'meals'});
 await click({action:'plan-day',date});
 assert.match(element('#app').innerHTML,/mh-week-strip/);
 assert.match(element('#app').innerHTML,/Protein oats/);
 assert.match(element('#app').innerHTML,/Log meal/);
 await click({action:'quick-eat',date,id:'mh-breakfast'});
 assert.equal(storage().days[date].meals[0].planMealId,'mh-breakfast');
 assert.equal(storage().days[date].meals[0].calories,420);
 assert.match(element('#app').innerHTML,/Logged/);
 await click({action:'material-account-menu'});
 assert.match(element('#modal').innerHTML,/Account & Health Connect/);
 assert.match(element('#modal').innerHTML,/Design test/);
 element('#modal').close();
});

test('Material Health restores swipe actions on planned meals, drinks and saved foods without visible hint icons',async()=>{
 const fixture=emptyState(),date=dateKey();
 fixture.profile.theme='material-health-dark';
 fixture.plans[date]={meals:[{id:'swipe-plan',name:'Planned oats',portion:'1 bowl',time:'09:00',calories:420,protein:35,carbs:45,fat:12}],notes:''};
 fixture.days[date]={meals:[],drinks:[{id:'swipe-water',type:'Water',time:'10:00',ounces:16,calories:0,protein:0,carbs:0,fat:0}]};
 fixture.savedFoods=[{id:'swipe-saved',name:'Saved oats',time:'09:00',portion:'1 bowl',calories:420,protein:35,carbs:45,fat:12}];
 memory.set('fuel-and-flow-v1',JSON.stringify(fixture));
 await import('../app.js?restored-swipes');
 const html=()=>element('#app').innerHTML;
 await click({action:'nav',view:'plan',panel:'meals'});await click({action:'plan-day',date});
 assert.match(html(),/class="swipe-meal mh-plan-swipe" data-swipe-width="216"/);
 assert.match(html(),/class="card mh-meal-card meal-front"/);
 for(const action of ['swap-plan','edit-planned-meal','delete-planned-meal'])assert.match(html(),new RegExp('swipe-action[^>]*data-action="'+action+'"'));
 assert.doesNotMatch(html(),/swipe-hint|data-swipe-toggle/);
 await click({action:'open-day',date});await click({action:'nav',view:'today',panel:'hydration'});
 assert.match(html(),/swipe-meal drink-swipe/);assert.match(html(),/swipe-action[^>]*data-action="edit-drink"/);
 assert.doesNotMatch(html(),/swipe-hint|data-swipe-toggle/);
 await click({action:'nav',view:'foods',panel:'saved'});
 assert.match(html(),/swipe-meal saved-food-swipe/);assert.match(html(),/swipe-action[^>]*data-action="edit-library" data-kind="saved"/);
 assert.doesNotMatch(html(),/swipe-hint|data-swipe-toggle/);
 await click({action:'edit-library',kind:'saved',index:'0'});assert.match(element('#modal').innerHTML,/Edit saved food/);
 const form=element('#meal-form');form.values={...fixture.savedFoods[0],name:'Edited oats',servings:'1'};
 form.onsubmit({preventDefault(){},target:form});
 assert.equal(storage().savedFoods.length,1);assert.equal(storage().savedFoods[0].id,'swipe-saved');assert.equal(storage().savedFoods[0].name,'Edited oats');
 assert.deepEqual(storage().days[date].meals,[]);
 element('#modal').close();
});
