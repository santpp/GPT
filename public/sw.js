// 1.10.38 · Ágora Mobile dormida: este service worker reemplaza al anterior, borra las copias guardadas y se da de baja.
// Las pestañas abiertas (también la app instalada) se recargan: el servidor ya entrega la página de mudanza.
const CACHE='agora-shell-v25';const SHELL=[]; // nombre nuevo: obliga al navegador a cambiar el worker viejo por este
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())await caches.delete(k);
 await self.registration.unregister();
 for(const c of await self.clients.matchAll({type:'window'}))try{c.navigate(c.url)}catch{}
})()));
