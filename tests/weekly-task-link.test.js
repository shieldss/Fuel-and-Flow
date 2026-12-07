import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWeeklyTaskUrl,readWeeklyTaskLink,saveWeeklyTaskLink,weeklyTaskFromHash} from '../weekly-task-link.js';
const id='a'.repeat(32),url='https://chatgpt.com/scheduled/automation/'+id;
test('only ChatGPT scheduled task links can be saved; browser-only storage supports remove',()=>{
 const m=new Map(), storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 assert.equal(readWeeklyTaskLink(storage),'');
 assert.equal(saveWeeklyTaskLink(url,storage),url);assert.equal(readWeeklyTaskLink(storage),url);
 for(const bad of ['https://chatgpt.com.example.com/scheduled/automation/'+id,'javascript:alert(1)',url+'?token=a',url+'/next','https://name@chatgpt.com/scheduled/automation/'+id])assert.throws(()=>normalizeWeeklyTaskUrl(bad));
 assert.equal(saveWeeklyTaskLink('',storage),'');assert.equal(readWeeklyTaskLink(storage),'');
});
test('setup fragment can prefill only the Connections screen and does not auto-save',()=>{
 assert.equal(weeklyTaskFromHash('#settings/connections?weeklyTask='+id),url);
 assert.equal(weeklyTaskFromHash('#today/overview?weeklyTask='+id),'');
 assert.equal(weeklyTaskFromHash('#settings/connections?weeklyTask='+encodeURIComponent('https://other.example/')),'');
});
