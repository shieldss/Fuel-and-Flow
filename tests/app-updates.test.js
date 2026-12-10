import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {APP_VERSION,checkPublishedRelease,isNewerRelease} from '../app-updates.js';

test('only a strictly newer published release is an available update',()=>{
 assert.equal(isNewerRelease(APP_VERSION),false);
 assert.equal(isNewerRelease('2.24.21'),false);
 assert.equal(isNewerRelease('2.24.40'),true);
 assert.equal(isNewerRelease('2.9.9','2.10.0'),false);
 assert.equal(isNewerRelease('3.0.0'),true);
});

test('malformed versions never count as updates',()=>{
 for(const bad of [null,undefined,'','2.24','02.24.22','2.24.22-rc','2.24.9007199254740999',22]){
  assert.throws(()=>isNewerRelease(bad),/Invalid release version/);
 }
});

test('each check fetches fresh release metadata rather than reusing an offline copy',async()=>{
 const calls=[];
 const send=async(url,options)=>{calls.push({url,options});return Response.json({version:APP_VERSION});};
 for(let i=0;i<3;i++)assert.deepEqual(await checkPublishedRelease(send),{latest:APP_VERSION,available:false});
 assert.equal(new Set(calls.map(x=>x.url)).size,3);
 assert.ok(calls.every(x=>x.url.startsWith('./version.json?check=')&&x.options.cache==='no-store'));
 await assert.rejects(()=>checkPublishedRelease(async()=>new Response('',{status:503})),/Release check failed/);
 await assert.rejects(()=>checkPublishedRelease(async()=>Response.json({version:'bad'})),/Invalid release version/);
 await assert.rejects(()=>checkPublishedRelease(async()=>{throw Error('offline');}),/offline/);
});

test('the app entry point, offline shell, and release metadata use the same version',()=>{
 const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
 assert.equal(JSON.parse(read('version.json')).version,APP_VERSION);
 assert.equal(JSON.parse(read('package.json')).version,APP_VERSION);
 assert.ok(read('index.html').includes('app.js?v='+APP_VERSION));
 assert.ok(read('app.js').includes('app-updates.js?v='+APP_VERSION));
 assert.ok(read('sw.js').includes('fuel-and-flow-shell-v'+APP_VERSION.replaceAll('.','-')));
 assert.ok(read('sw.js').includes('app-updates.js?v='+APP_VERSION));
 assert.ok(!read('sw.js').includes(",'./version.json'"));
});
