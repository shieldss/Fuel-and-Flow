const CACHE='fuel-and-flow-shell-v2-24-52';const FILES=['./','./index.html','./app.js?v=2.24.73','./health-view.js?v=2.24.73','./account-sync.js?v=2.24.49','./account-profile.js?v=2.24.49','./material-health.js?v=2.24.49','./material-health.css?v=2.24.73','./core.js?v=2.24.49','./account-config.js?v=2.24.49','./app-updates.js?v=2.24.73','./weekly-task-link.js?v=2.24.35','./device-sync.js?v=2.24.34','./auto-plan.js?v=2.24.34','./coach-connection.js?v=2.24.30','./coach-weekly.js?v=2.24.30','./coach-review.js?v=2.24.26','./push-reminders.js?v=2.24.15','./appearance-tools.js?v=2.22.0','./core.js?v=2.24.73','./core.js?v=2.24.15','./core.js?v=2.24.18','./core.js?v=2.24.31','./core.js?v=2.24.34','./hydration-checkpoints.js?v=2.24.33','./meal-tools.js?v=2.22.0','./workout-tools.js?v=2.24.73','./grocery-tools.js?v=2.22.0','./swipe-tools.js?v=2.24.73','./nutrition-tools.js?v=2.22.0','./upgrade-tools.js?v=2.22.0','./food-lookup.js?v=2.15.0','./view-tools.js?v=2.18.0','./view-tools.js?v=2.24.13','./view-tools.js?v=2.24.49','./hydration-tools.js?v=2.15.0','./styles.css?v=2.24.73','./themes.css?v=2.24.73','./liquid-glass-theme.js?v=2.24.29','./vendor/liquid-glass-engine.js?v=2.24.27','./fonts/atkinsonhyperlegiblenext.woff2','./fonts/manrope.woff2','./fonts/sourceserif4.woff2','./manifest.webmanifest','./manifest.webmanifest?v=2.24.73','./icons/logo.svg','./icons/logo.svg?v=2.24.73','./icons/icon-192.png','./icons/icon-192.png?v=2.24.73','./icons/icon-512.png','./icons/icon-512.png?v=2.24.73','./icons/maskable-512.png','./icons/maskable-512.png?v=2.24.73'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('fuel-and-flow-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||event.request.headers?.has('Authorization')||url.pathname.startsWith('/v1/')||url.origin!==self.location.origin||url.pathname===new URL('./version.json',self.registration.scope).pathname)return;event.respondWith(fetch(event.request).then(response=>{if(response.ok&&!response.redirected){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));}return response;}).catch(()=>caches.match(event.request).then(cached=>cached||(event.request.mode==='navigate'?caches.match('./index.html'):Response.error()))));});

self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting();if(event.data?.type==='PUSH_TEST_SUPPORT')event.ports[0]?.postMessage({testPush:true,scheduledTest:true});});

self.addEventListener('push',event=>{
 let kind='meal-gap';
 try{kind=event.data?.json()?.kind||kind;}catch{}
 const test=kind==='test',scheduled=kind==='scheduled-test';
 const tag=scheduled?'fuel-and-flow-scheduled-test':test?'fuel-and-flow-test-push':'fuel-and-flow-meal-gap';
 const title=scheduled?'Fuel & Flow · Scheduled test':test?'Fuel & Flow · Test push':'Fuel & Flow · Meal reminder';
 const body=scheduled?'The background alarm fired. Your food log was not changed.':test?'Background push reached this device. Your food log was not changed.':'It has been four hours since your last logged meal. If you already ate, update your log.';
 event.waitUntil(self.registration.showNotification(title,{
  body,icon:'./icons/icon-192.png?v=2.24.73',badge:'./icons/icon-192.png?v=2.24.73',tag,renotify:true,
  data:{type:tag}
 }));
});
self.addEventListener('notificationclick',event=>{
 if(!['fuel-and-flow-meal-gap','fuel-and-flow-test-push','fuel-and-flow-scheduled-test'].includes(event.notification.data?.type))return;
 event.notification.close();
 const url=new URL('./',self.registration.scope).href;
 event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
  const client=list.find(c=>c.url.startsWith(url));
  return client?client.focus():clients.openWindow(url);
 }));
});
