import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';import {resolve} from 'node:path';import vm from 'node:vm';
test('updated service worker caches every shell asset and serves modules and navigation offline',async()=>{const root=resolve(import.meta.dirname,'..');const code=readFileSync(resolve(root,'sw.js'),'utf8'),listeners={},stores=new Map([['fuel-and-flow-shell-previous',new Map()],['another-app-cache',new Map()]]);const origin='https://example.test/';const key=request=>new URL(typeof request==='string'?request:request.url,origin).href;const caches={async open(name){if(!stores.has(name))stores.set(name,new Map());const store=stores.get(name);return {async addAll(requests){for(const req of requests){const u=new URL(key(req));const path=u.pathname==='/'?'index.html':u.pathname.slice(1);assert.ok(existsSync(resolve(root,path)),`Missing offline asset: ${path}`);store.set(key(req),new Response(readFileSync(resolve(root,path))));}},async put(req,response){store.set(key(req),response);}};},async keys(){return [...stores.keys()];},async delete(name){stores.delete(name);return true;},async match(req){for(const store of stores.values())if(store.has(key(req)))return store.get(key(req)).clone();}};class RequestStub{constructor(url,options){this.url=key(url);this.method='GET';this.cache=options?.cache;}}const context={self:{location:{origin:'https://example.test'},registration:{scope:origin},addEventListener:(name,fn)=>listeners[name]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}},caches,Request:RequestStub,Response,URL,fetch:async()=>{throw Error('Offline');}};vm.runInNewContext(code,context);let pending;listeners.install({waitUntil:p=>pending=p});await pending;listeners.activate({waitUntil:p=>pending=p});await pending;assert.ok(!stores.has('fuel-and-flow-shell-previous'));assert.ok(stores.has('another-app-cache'));let response;listeners.fetch({request:{url:origin+'nutrition-tools.js?v=2.22.0',method:'GET',mode:'cors'},respondWith:p=>response=p});assert.match(await (await response).text(),/getNutritionGoalsForDate/);listeners.fetch({request:{url:origin+'?offline=1',method:'GET',mode:'navigate'},respondWith:p=>response=p});assert.match(await (await response).text(),/Fuel & Flow/);response=null;listeners.fetch({request:{url:origin+'version.json?check=fresh',method:'GET',mode:'cors'},respondWith:p=>response=p});assert.equal(response,null,'Release metadata must bypass the service worker cache');});

test('all versioned module imports are precached at their exact offline URLs',()=>{
 const root=resolve(import.meta.dirname,'..'),sw=readFileSync(resolve(root,'sw.js'),'utf8');
 const assets=[...sw.matchAll(/'\.\/([^']+\.js\?v=[^']+)'/g)].map(m=>m[1]);
 for(const asset of assets)for(const [,dependency] of readFileSync(resolve(root,asset.split('?')[0]),'utf8').matchAll(/from '\.\/([^']+)'/g)){
  assert.ok(assets.includes(dependency),asset+' depends on uncached '+dependency);
 }
});

test('optional themes stylesheet is loaded and precached at the same version',()=>{
 const root=resolve(import.meta.dirname,'..'),index=readFileSync(resolve(root,'index.html'),'utf8'),sw=readFileSync(resolve(root,'sw.js'),'utf8');
 const css=index.match(/href="(\.\/themes\.css\?v=[^"]+)"/)?.[1];
 assert.ok(css);assert.ok(sw.includes("'" + css + "'"));
 assert.ok(existsSync(resolve(root,css.split('?')[0])));
});

test('optional web fonts are bundled and precached',()=>{
 const root=resolve(import.meta.dirname,'..'),css=readFileSync(resolve(root,'themes.css'),'utf8'),sw=readFileSync(resolve(root,'sw.js'),'utf8');
 const fonts=[...css.matchAll(/url\('(\.\/fonts\/[^']+\.woff2)'\)/g)].map(match=>match[1]);
 assert.equal(new Set(fonts).size,3);
 for(const font of fonts){assert.ok(existsSync(resolve(root,font)));assert.ok(sw.includes("'" + font + "'"));}
});

test('Liquid Glass can load its optional local engine offline without a CDN',()=>{
 const root=resolve(import.meta.dirname,'..');
 const read=name=>readFileSync(resolve(root,name),'utf8');
 const app=read('app.js'),sw=read('sw.js'),adapter=read('liquid-glass-theme.js');
 for(const theme of ['liquid-glass','liquid-glass-light','liquid-glass-dark']){
  assert.ok(app.includes("['"+theme+"','Liquid Glass "));
 }
 const engine=adapter.match(/import\('(\.\/vendor\/liquid-glass-engine\.js\?v=[^']+)'\)/)?.[1];
 assert.ok(engine&&sw.includes("'"+engine+"'"));
 assert.ok(existsSync(resolve(root,engine.split('?')[0])));
 assert.match(read('vendor/liquid-glass.LICENSE.txt'),/Copyright \(c\) 2026 Bilal Abdullah/);
});

test('brand logo escapes XML text and all current launcher icon URLs are precached',()=>{
 const root=resolve(import.meta.dirname,'..');
 const read=name=>readFileSync(resolve(root,name),'utf8');
 const svg=read('icons/logo.svg'),html=read('index.html'),sw=read('sw.js');
 assert.doesNotMatch(svg,/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[\da-f]+;)/i);
 assert.match(svg,/aria-label="Fuel &amp; Flow"/);
 const version=JSON.parse(read('version.json')).version;
 const manifest=JSON.parse(read('manifest.webmanifest'));
 assert.ok(html.includes('./manifest.webmanifest?v='+version));
 assert.ok(sw.includes("'./manifest.webmanifest?v="+version+"'"));
 assert.ok(html.includes('./icons/icon-192.png?v='+version));
 for(const {src} of manifest.icons){
  assert.ok(src.endsWith('?v='+version));
  assert.ok(sw.includes("'"+src+"'"));
  assert.ok(existsSync(resolve(root,src.split('?')[0])));
 }
 assert.ok(read('app.js').includes('./icons/logo.svg?v='+version));
 assert.ok(sw.includes("'./icons/logo.svg?v="+version+"'"));
});
