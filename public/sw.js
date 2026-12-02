// 1.10.38 · Ágora Mobile dormida: este service worker reemplaza al anterior, borra las copias guardadas,
// se da de baja y lleva cada pestaña abierta (también la app instalada) al ERP en https://mi.agoradigital.app.
const CACHE='agora-shell-v25';const SHELL=[]; // nombre nuevo: obliga al navegador a cambiar el worker viejo por este
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())await caches.delete(k);
 await self.registration.unregister();
 for(const c of await self.clients.matchAll({type:'window'}))try{c.navigate('https://mi.agoradigital.app/')}catch{}
})()));
self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(Response.redirect('https://mi.agoradigital.app/',302))});
