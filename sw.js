const VER='tz-v13';
const EXT='tz-ext';
const CORE=['./','./index.html','./manifest.webmanifest?v=8','./icon-192.png?v=8','./icon-512.png?v=8','./apple-touch-icon.png?v=8','./cairo-500.woff','./cairo-600.woff','./cairo-700.woff','./tajawal-400.woff','./tajawal-500.woff','./tajawal-700.woff','./nx.css','./nx.js','./nx-art.js','./readex-ar.woff2','./readex-la.woff2'];
/* install: every core file is fetched fresh from the network (never from the browser's HTTP cache),
   and the new cache only counts if ALL of them arrived, so old and new files can never mix. */
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(VER);
  await Promise.all(CORE.map(async u=>{
    const res=await fetch(new Request(u,{cache:'reload'}));
    if(!res.ok)throw new Error('core '+u+' '+res.status);
    await c.put(u,res);
  }));
  await self.skipWaiting();
})())});
/* activate: delete only this app's own old caches (names starting with "tz-"); never touch other apps on this domain */
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  const ks=await caches.keys();
  await Promise.all(ks.filter(k=>k.startsWith('tz-')&&k!==VER&&k!==EXT).map(k=>caches.delete(k)));
  await self.clients.claim();
})())});
const EXTRE=/gstatic\.com|googleapis\.com\/css|fonts\./;
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    if(r.mode==='navigate'){
      /* open from the cache straight away; a new version arrives through the service worker update (all files together) */
      e.respondWith((async()=>{
        const c=await caches.open(VER);
        const m=await c.match('./index.html')||await c.match('./');
        if(m)return m;
        try{const res=await fetch(r);if(res.ok){c.put('./index.html',res.clone())}return res}catch(_){return Response.error()}
      })());return}
    e.respondWith((async()=>{
      const c=await caches.open(VER);
      const m=await c.match(r);if(m)return m;
      const res=await fetch(r);
      if(res&&res.ok&&res.status===200){c.put(r,res.clone())}
      return res;
    })());return}
  if(EXTRE.test(u.host+u.pathname)||(u.host==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/'))){
    e.respondWith((async()=>{
      const c=await caches.open(EXT);
      const m=await c.match(r);
      const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque')){c.put(r,res.clone())}return res}).catch(()=>m);
      return m||net;
    })())}
});
