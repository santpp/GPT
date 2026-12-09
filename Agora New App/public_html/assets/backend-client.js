/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
/* API de producción: CSRF y contexto por pestaña; nunca guarda credenciales en localStorage. */
(() => {
 const original=window.fetch.bind(window);let csrf='',csrfPending=null,workspace=null,actuacion=null;
 const csrfToken=()=>csrf?Promise.resolve(csrf):(csrfPending||=(async()=>{const r=await original('/api/session/csrf',{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw new Error('No se pudo iniciar la sesión segura.');const d=await r.json();return csrf=d.csrf;})().finally(()=>csrfPending=null));
 window.fetch=async(input,init={})=>{
  const url=new URL(typeof input==='string'?input:input.url,location.href);
  if(url.origin!==location.origin||!url.pathname.startsWith('/api/'))return original(input,init);
  const method=(init.method||(input instanceof Request?input.method:'GET')).toUpperCase();const headers=new Headers(init.headers||(input instanceof Request?input.headers:undefined));
  if(workspace)headers.set('X-Workspace-ID',String(workspace));
  if(!['GET','HEAD'].includes(method)){
   if(actuacion)headers.set('X-Agora-Actuacion',actuacion);
   headers.set('X-CSRF-Token',await csrfToken());
  }
  const response=await original(input,{...init,headers,credentials:'same-origin'});
  if(response.ok&&['/api/me','/api/login','/api/workspace/active','/api/logout','/api/agency/entrar-como','/api/entrar-como/salir'].includes(url.pathname)){
   const d=await response.clone().json();if(d.csrf)csrf=d.csrf;
   if(url.pathname==='/api/agency/entrar-como'&&d.contextoActuacion)actuacion=d.contextoActuacion;
   if(url.pathname==='/api/me'&&actuacion===null)actuacion=d.viendoComo?.contexto||'';
   if(['/api/logout','/api/entrar-como/salir'].includes(url.pathname))actuacion='';
   if(url.pathname==='/api/workspace/active')workspace=d.accountId;
   else if(url.pathname==='/api/logout')workspace=null;
   else if(url.pathname==='/api/login'||d.activeTenantId!==null&&'activeTenantId' in d)workspace=d.activeTenantId;
  }
  if(response.status===419)csrf='';
  return response;
 };
 window.agoraWorkspace=()=>workspace;
})();
