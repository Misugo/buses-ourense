const V='buses-ou-16',F=['./','index.html','app.js','motor.js','buscador.js','comun.js','mapa.js','app.css','maplibre.js','maplibre-worker.js','maplibre.css','mapa.bin','calles.json','data.json',...['Regular','Medium'].flatMap(f=>['0-255','256-511'].map(r=>`fonts/Noto%20Sans%20${f}/${r}.pbf`)),'manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('buses-ou-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
