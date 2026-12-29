/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
/* =====================================================================================
   Agora Digital App · trabajador de servicio
   -------------------------------------------------------------------------------------
   Nació del de Ágora 1.10.0. Desde 2.34.0 los avisos push son los del ERP: cualquier
   notificación de la campana (mensaje, lead, convenio, tarea…), y tocarla abre lo que avisa.
   ===================================================================================== */
const CACHE="agora-digital-app-2.50.27-20261223";
const SHELL=["/", "/manifest.webmanifest", "/assets/backend-client.js", "/assets/marca.css", "/assets/diseno.css", "/assets/ecosistema.css", "/assets/agora-new.css", "/assets/criterio.css", "/assets/patrones-base.css", "/assets/patrones-capas.css", "/assets/patrones-comercio.css", "/assets/pulido.css", "/assets/estandar.css", "/assets/inicio-249.css", "/assets/inicio-2512.css", "/assets/marca-2522.css", "/assets/conversaciones.css", "/assets/formularios.css", "/assets/marca-2522.js", "/assets/pulido.js", "/assets/bordes.css", "/assets/entrada.css", "/assets/login-2514.css", "/assets/login-2522.css", "/assets/bienvenida.css", "/assets/bienvenida.js", "/assets/menu-inicio.css", "/assets/finanzas.css", "/assets/athena/athena-saludo.webp", "/assets/fonts/Author-Variable.woff2", "/assets/fonts/Author-VariableItalic.woff2", "/assets/sistema.css", "/assets/modulos.css", "/assets/config.js", "/assets/agora-modulos.js", "/assets/agora-app.js", "/assets/widgets.js", "/assets/menu-inicio.js", "/assets/diagnostico.js", "/assets/etapas8.js", "/assets/uso.js", "/assets/vidrio.js", "/assets/tutorial.js", "/assets/agora-logo.png", "/assets/agora-mark.png", "/assets/favicon.ico", "/assets/icons/icon-192.png", "/assets/icons/icon-512.png", "/assets/icons/badge-96.png", "/assets/icons/apple-touch-icon.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('message',e=>{
 if(e.data?.type==='ACTIVATE')self.skipWaiting();
 // La app pregunta qué versión atiende los avisos, para notar si se quedó atrás.
 if(e.data?.type==='VERSION')e.ports?.[0]?.postMessage({cache:CACHE});
});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('agora-shell-')||k.startsWith('agora-digital-app-'))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// 2.34.0 · Avisos push del ERP (teléfono y escritorio): cada notificación de la campana llega también aquí.
// Si Ágora está abierta y a la vista, no se muestra el aviso del sistema: la campana lo muestra sola.
self.addEventListener('push',event=>{
 let data={};
 try{data=event.data?event.data.json():{}}catch{data={}}
 const source=data.notification&&typeof data.notification==='object'?data.notification:data;
 const title=typeof source.title==='string'&&source.title?source.title.slice(0,160):'Ágora';
 const body=typeof source.body==='string'?source.body.slice(0,300):'';
 const path=typeof data.data?.path==='string'?data.data.path:'/centro';
 const safe=/^\/[A-Za-z0-9/_-]{0,120}$/.test(path)?path:'/centro';
 const tag=typeof data.tag==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(data.tag)?data.tag:safe;
 const unread=Number.isFinite(Number(data.unread))?Math.max(0,Number(data.unread)):null;
 event.waitUntil((async()=>{
  const open=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>new URL(c.url).origin===self.location.origin);
  open.forEach(c=>{try{c.postMessage({type:'agora-aviso'})}catch{}});
  const prueba=tag==='agora-prueba';
  const badge=!prueba&&unread!==null&&self.navigator?.setAppBadge?(unread>0?self.navigator.setAppBadge(unread):self.navigator.clearAppBadge()).catch(()=>{}):Promise.resolve();
  // 2.46.62 · Safari (iPhone, iPad y Mac) da de baja la suscripción si un aviso llega y no se muestra: ahí siempre se muestra.
  const safari=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Safari\//.test(navigator.userAgent)&&!/Chrome|Chromium|Edg|OPR|Android/.test(navigator.userAgent));
  if(!prueba&&!safari&&open.some(c=>c.focused&&c.visibilityState==='visible'))return badge;
  const mostrar=()=>self.registration.showNotification(title,{body,data:{path:safe},tag,renotify:true,icon:'/assets/icons/icon-192.png',badge:'/assets/icons/badge-96.png'});
  if(!prueba||typeof data.pruebaId!=='string')return Promise.all([badge,mostrar()]);
  let mostrado=false;
  try{await mostrar();mostrado=true}catch{}
  open.forEach(c=>{try{c.postMessage({type:'agora-prueba-resultado',id:data.pruebaId,mostrado})}catch{}});
 })());
});
// 2.46.62 · Si el navegador cambia la suscripción (lo hace solo de vez en cuando), se crea la nueva al momento y Ágora la anota en el
// servidor la próxima vez que se abra (pushRenovar). Antes ese equipo dejaba de recibir avisos sin decir nada.
self.addEventListener('pushsubscriptionchange',event=>{
 event.waitUntil((async()=>{
  try{
   const key=event.oldSubscription?.options?.applicationServerKey;
   if(key&&!(await self.registration.pushManager.getSubscription()))await self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
  }catch{}
  const open=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>new URL(c.url).origin===self.location.origin);
  open.forEach(c=>{try{c.postMessage({type:'agora-push-renovar'})}catch{}});
 })());
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const path=/^\/[A-Za-z0-9/_-]{0,120}$/.test(event.notification.data?.path||'')?event.notification.data.path:'/centro';
 // La dirección completa de Ágora, no sólo la ruta: así el sistema sabe a qué app instalada pertenece.
 const target=new URL(path,self.location.origin).href;
 event.waitUntil((async()=>{
  const open=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>new URL(c.url).origin===self.location.origin);
  // Si Ágora ya está abierta, se usa esa ventana: se trae al frente y va a lo que avisa, sin recargar.
  for(const client of open){
   try{const f=await client.focus();(f||client).postMessage({type:'agora-ir',path});return}catch(error){}
  }
  await self.clients.openWindow(target);
 })());
});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/api/'))return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request,{cache:'no-store'}).catch(()=>caches.match(u.pathname).then(hit=>hit||caches.match('/'))));return}
 // 2.20.0: la página (navegación) se pide sin la caché del navegador.
 // 2.3.1 · primero la red: así una versión nueva nunca queda tapada por archivos viejos guardados. Sin red, lo guardado.
 if(SHELL.includes(u.pathname))e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(k=>k.put(u.pathname,c)).catch(()=>{})}return r}).catch(()=>caches.match(u.pathname)));
});
