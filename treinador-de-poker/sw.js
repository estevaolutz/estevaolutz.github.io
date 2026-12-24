/* Libera vários núcleos para o solver: o GitHub Pages não manda estes cabeçalhos. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request;if(new URL(r.url).origin!==location.origin||(r.cache==='only-if-cached'&&r.mode!=='same-origin'))return;
 e.respondWith(fetch(r).then(x=>{if(!x.status||x.type==='opaqueredirect')return x;const h=new Headers(x.headers);h.set('Cross-Origin-Opener-Policy','same-origin');h.set('Cross-Origin-Embedder-Policy','require-corp');h.set('Cross-Origin-Resource-Policy','same-origin');return new Response([204,304].includes(x.status)?null:x.body,{status:x.status,statusText:x.statusText,headers:h})}))});
