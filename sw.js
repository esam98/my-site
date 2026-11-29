/* ESAM PERFUME - service worker: يفتح الموقع من النسخة المحفوظة عند ضعف أو انقطاع الشبكة */
const VER = "ep-v1";
const PAGES = ["/", "/admin.html"];
const NET_TIMEOUT = 4500;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(["/", "/logo.png"]).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function pageFirstNetwork(req, key){
  const cache = await caches.open(VER);
  const net = fetch(req).then(res => { if(res && res.ok) cache.put(key, res.clone()); return res; });
  net.catch(() => {});
  let timer;
  try{
    return await Promise.race([net, new Promise((_, rej) => { timer = setTimeout(() => rej(new Error("slow")), NET_TIMEOUT); })]);
  }catch(err){
    const hit = await cache.match(key);
    return hit || net;
  }finally{ clearTimeout(timer); }
}
async function assetCacheFirst(req){
  const cache = await caches.open(VER), hit = await cache.match(req);
  if(hit) return hit;
  const res = await fetch(req);
  if(res && res.ok) cache.put(req, res.clone());
  return res;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if(req.method !== "GET") return;
  const u = new URL(req.url);
  if(u.origin !== self.location.origin) return;
  if(req.mode === "navigate"){
    const key = (u.pathname === "/admin.html" || u.pathname === "/admin") ? "/admin.html" : "/";
    e.respondWith(pageFirstNetwork(req, key));
    return;
  }
  if(/\.(png|jpg|jpeg|webp|svg|ico)$/i.test(u.pathname)) e.respondWith(assetCacheFirst(req));
});
