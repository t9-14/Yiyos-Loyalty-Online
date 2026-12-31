'use strict';
const name='yiyo-customer-shell-v4',files=['./','./index.html','./style.css','./config.js','./offline-qr.js','./app.js','./manifest.webmanifest','./loyalty-icon.png','./loyalty-icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(name).then(cache=>cache.addAll(files.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('yiyo-customer-shell-')&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url),scope=new URL(self.registration.scope);
 if(request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
 const file=files.map(f=>new URL(f,scope).href).includes(url.origin+url.pathname);
 if(request.mode==='navigate'){event.respondWith(fetch(request,{cache:'no-store'}).catch(()=>caches.open(name).then(c=>c.match('./index.html'))));return;}
 if(file)event.respondWith(fetch(request,{cache:'no-store'}).catch(()=>caches.open(name).then(c=>c.match(url.origin+url.pathname))));
});
