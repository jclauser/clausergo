// ClauserGo service worker: caches the app so it opens with no signal.
const CACHE='clausergo-v51';
const FILES=['./','index.html','sync.js','confirm.js','parks.js','packing-templates.json','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','fonts/jakarta.woff2','fonts/worksans.woff2','fonts/caveat.woff2','fonts/bricolage.woff2','airports.json','airport-zones.json','country-facts.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// Network first (so updates arrive), fall back to cache when offline.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return r})
    .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});
