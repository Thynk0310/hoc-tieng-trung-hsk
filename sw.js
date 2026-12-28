/* Có mạng thì lấy bản mới, mất mạng thì dùng bản đã lưu. Nét chữ được lưu khi mở lần đầu. */
const K='hsk',F=["./", "index.html", "style.css", "app.js", "hanzi-writer.min.js", "sach.js", "lib/fflate.js", "data/index.json", "data/viet.json", "data/hsk1.json", "data/hsk2.json", "data/hsk3.json", "data/hsk4.json", "data/hsk5.json", "data/hsk6.json"];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(K).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const font=/^https:\/\/fonts\./.test(r.url);if(!font&&!r.url.startsWith(self.location.origin))return;
 const moi=()=>fetch(r).then(x=>{if(x.ok){const y=x.clone();e.waitUntil(caches.open(K).then(c=>c.put(r,y)))}return x}),cu=()=>caches.match(r,{ignoreSearch:true});
 e.respondWith(font||r.url.includes('/strokes/')?cu().then(x=>x||moi()):moi().catch(()=>cu().then(x=>x||Response.error())))});
