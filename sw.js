const cacheName="ngsl16-8ba7a91a3e9fd64";
const base = new URL('./',self.location.href);
const page = base.href;
const staticFiles = ['manifest.webmanifest','icon-180.png','icon-512.png','resources/pair-m4.mp3','resources/pair-f4.mp3'].map(p=>new URL(p,base).href);
const valid = async res => res.ok && !res.redirected && (await res.clone().text()).includes('content="english-speed-7"');
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache = await caches.open(cacheName);
    const res=await fetch(page,{cache:'reload',credentials:'omit',redirect:'error'});
    if(!await valid(res)) throw Error('App shell unavailable');
    await cache.put(page,res);
    await Promise.allSettled(staticFiles.map(path=>cache.add(new Request(path,{credentials:'omit',redirect:'error'}))));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('ngsl16-') && k!==cacheName).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==base.origin) return;
  if(event.request.mode==='navigate' && [base.pathname,base.pathname+'index.html'].includes(url.pathname)) {
    // Prefer the authenticated online response. Only a network failure
    // may reuse this device's previously opened copy of the vocabulary.
    event.respondWith((async()=>{
      try{return await fetch(event.request);}catch(err){
        const saved=await (await caches.open(cacheName)).match(page);
        if(saved)return saved;
        throw err;
      }
    })());
  } else if(staticFiles.includes(url.href)) {
    event.respondWith(caches.open(cacheName).then(c=>c.match(event.request)).then(res=>res||fetch(event.request)));
  }
});
