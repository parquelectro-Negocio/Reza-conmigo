// Guarda la pagina para que abra sin senal. Los audios los guarda la propia pagina.
const C='app-2';
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.pathname.endsWith('.mp3'))return;
 const propio=u.origin==location.origin;if(!propio&&!/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(u.host))return;
 e.respondWith((async()=>{const c=await caches.open(C),h=await c.match(e.request);if(!propio&&h)return h;
  const red=fetch(e.request).then(r=>{if(r.ok||r.type=='opaque')c.put(e.request,r.clone());return r});
  if(!h)return red;red.catch(()=>{});return Promise.race([red.catch(()=>h),new Promise(r=>setTimeout(()=>r(h),4000))])})())});
