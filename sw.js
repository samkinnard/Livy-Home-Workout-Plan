/* Offline support. When online, the page always comes fresh from the network, so a new upload reaches the phone
   the next time the app opens. No version number needs changing. */
const CACHE='magnolia', FILES=['./','manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{ self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c=>Promise.all(FILES.map(f=>fetch(f,{cache:'reload'}).then(r=>{ if(!r.ok) throw Error(f); return c.put(f,r); }))))); });
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url), root=new URL('./',self.location).pathname;
  if(e.request.method!=='GET'||u.origin!==location.origin||u.search.startsWith('?check')) return;
  if(e.request.mode==='navigate'){
    if(u.pathname!==root&&u.pathname!==root+'index.html') return;
    const net=fetch(root,{cache:'no-cache'}).then(async r=>{ if(!r.ok) throw Error(r.status); await (await caches.open(CACHE)).put('./',r.clone()); return r; });
    const saved=()=>caches.match('./');
    e.waitUntil(net.catch(()=>{}));
    e.respondWith(Promise.race([net,new Promise(ok=>setTimeout(ok,3000)).then(saved)]).then(r=>r||net).catch(async()=>(await saved())||Response.error()));
    return;
  }
  const net=fetch(e.request).then(async r=>{ if(r.ok) await (await caches.open(CACHE)).put(e.request,r.clone()); return r; });
  e.waitUntil(net.catch(()=>{})); e.respondWith(caches.match(e.request).then(h=>h||net));
});
