const KEY='fuel-and-flow-weekly-task-link-v1';
const taskId=/^[a-f0-9]{32}$/;
const origin='https://chatgpt.com';
const path='/scheduled/automation/';
export function normalizeWeeklyTaskUrl(value){
 const url=new URL(value);
 if(url.origin!==origin||url.username||url.password||url.search||url.hash||!url.pathname.startsWith(path)||!taskId.test(url.pathname.slice(path.length)))throw Error('Use the link to a single task from ChatGPT Scheduled.');
 return url.href;
}
export function weeklyTaskFromHash(hash){
 const [route,query]=String(hash||'').split('?');
 if(route!=='#settings/connections'||!query)return '';
 const id=new URLSearchParams(query).get('weeklyTask');
 return taskId.test(id||'')?origin+path+id:'';
}
export function readWeeklyTaskLink(storage=localStorage){
 try{return normalizeWeeklyTaskUrl(storage.getItem(KEY));}catch{return '';}
}
export function saveWeeklyTaskLink(value,storage=localStorage){
 if(!String(value??'').trim()){storage.removeItem(KEY);return '';}
 const url=normalizeWeeklyTaskUrl(String(value).trim());storage.setItem(KEY,url);return url;
}
