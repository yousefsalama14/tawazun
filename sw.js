const VER='tz-v10';
const CORE=['./','./index.html','./manifest.webmanifest?v=8','./icon-192.png?v=8','./icon-512.png?v=8','./apple-touch-icon.png?v=8','./cairo-500.woff','./cairo-600.woff','./cairo-700.woff','./tajawal-400.woff','./tajawal-500.woff','./tajawal-700.woff','./nx.css','./nx.js','./nx-art.js','./readex-ar.woff2','./readex-la.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VER).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VER).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
function timeout(p,ms){return new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('t')),ms);p.then(v=>{clearTimeout(t);res(v)},e=>{clearTimeout(t);rej(e)})})}
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    if(r.mode==='navigate'){
      e.respondWith(timeout(fetch(r),3500).then(res=>{const cp=res.clone();caches.open(VER).then(c=>c.put('./index.html',cp));return res}).catch(()=>caches.match('./index.html').then(m=>m||caches.match('./'))));return}
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(VER).then(c=>c.put(r,cp));return res})));return}
  if(/gstatic\.com|googleapis\.com\/css|fonts\./.test(u.host+u.pathname)||u.host==='fonts.gstatic.com'||u.host==='fonts.googleapis.com'||(u.host==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/'))){
    e.respondWith(caches.match(r).then(m=>{const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(VER).then(c=>c.put(r,cp))}return res}).catch(()=>m);return m||net}))}
});
