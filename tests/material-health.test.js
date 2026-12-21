import test from 'node:test';
import assert from 'node:assert/strict';
import {DASHBOARD_CARDS,dashboardPreferences,moveDashboardCard,upcomingEvents,metricSeries,seriesStats} from '../material-health.js';
import {emptyState,validateBackup} from '../core.js';
import {recordForAccount,applyAccountSettings} from '../account-sync.js';
import {cleanDiary} from '../account-worker/worker.js';
import {mergeRecords} from '../device-sync.js';

test('dashboard preference normalization safely migrates partial and older layouts',()=>{
 const ids=DASHBOARD_CARDS.map(x=>x[0]),defaults=dashboardPreferences();
 assert.deepEqual(defaults.order,ids);assert.deepEqual(defaults.hidden,['recovery']);
 const normalized=dashboardPreferences({order:['hydration','unknown','hydration','nutrition'],hidden:['exercise','unknown','exercise'],density:'compact'});
 assert.deepEqual(normalized.order,['hydration','nutrition',...ids.filter(x=>!['hydration','nutrition'].includes(x))]);
 assert.deepEqual(normalized.hidden,['exercise']);assert.equal(normalized.density,'compact');
 assert.deepEqual(moveDashboardCard(normalized,'hydration',2).order.slice(0,3),['nutrition','next','hydration']);
 assert.deepEqual(moveDashboardCard(normalized,'hydration',-1),normalized);
 assert.deepEqual(dashboardPreferences(null),defaults);
});
test('dashboard preferences and theme survive encrypted-account normalization and independent diary changes',()=>{
 const base=emptyState(),local=structuredClone(base);local.dashboardPrefs=dashboardPreferences({order:['hydration','nutrition'],hidden:['totals'],density:'compact'});local.profile.theme='material-health-dark';
 const remote=structuredClone(base);remote.profile.hydrationGoal=96;
 const wire=recordForAccount(local);assert.deepEqual(wire.dashboardPrefs,local.dashboardPrefs);assert.equal(wire.profile.theme,'material-health-dark');
 assert.deepEqual(cleanDiary(wire),wire);
 const merged=mergeRecords(recordForAccount(base),wire,recordForAccount(remote));assert.deepEqual(merged.conflicts,[]);
 const restored=validateBackup(applyAccountSettings(merged.merged,remote));
 assert.deepEqual(restored.dashboardPrefs,local.dashboardPrefs);assert.equal(restored.profile.hydrationGoal,96);assert.equal(restored.profile.theme,'material-health-dark');
 assert.equal(validateBackup(base).dashboardPrefs,undefined);
});
test('upcoming events respect the local clock and sort valid times',()=>{
 assert.deepEqual(upcomingEvents({clock:'15:00',meals:[{time:'09:00'},{time:'17:00'},{time:''}],workouts:[{time:'18:00'}],checkpoint:{time:'16:00'}}).map(x=>x.time),['16:00','17:00','18:00']);
});
test('trend filters preserve missing values and use only recorded samples',()=>{
 const rows=[{date:'2026-12-01',type:'bjj',sleep:7},{date:'2026-12-02',type:'nonBjj',sleep:9},{date:'2026-12-03',type:'bjj',sleep:null}];
 assert.deepEqual(metricSeries(rows,'sleep','bjj').map(x=>x.value),[7,null,null]);
 assert.deepEqual(seriesStats(metricSeries(rows,'sleep','all')),{count:2,average:8,latest:9,total:16});
 assert.deepEqual(seriesStats(metricSeries(rows,'weight')),{count:0,average:null,latest:null,total:null});
});

test('fresh installations use Material Health and three water sizes; legacy selections survive',()=>{
 const fresh=emptyState();assert.equal(fresh.profile.theme,'material-health-light');assert.deepEqual(fresh.quickPrefs.waterOz,[8,16,24]);
 const older=structuredClone(fresh);older.profile.theme='light';older.quickPrefs.waterOz=[16,24];
 assert.deepEqual(validateBackup(older).quickPrefs.waterOz,[16,24]);assert.equal(validateBackup(older).profile.theme,'light');
 assert.deepEqual(cleanDiary(recordForAccount(fresh)).quickPrefs.waterOz,[8,16,24]);
});
