/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
/* =====================================================================================
   2.44.0 · Paneles fijos (pedido del usuario, con video de referencia de la Configuración de Windows)
   En las vistas de dos paneles, la lista con la información clave queda fija y el otro lado
   se desplaza por su cuenta. La pantalla no se mueve: cada panel tiene su propio scroll.
   Aplica a: Bandeja de conversaciones, Contactos, Mensajes (y la sala de una reunión).
   Mide dónde empieza el bloque y le da el alto exacto que queda en la ventana (mínimo 480 px).
   En el teléfono (≤ 760 px) se ve un panel a la vez y la página baja normal.
   ===================================================================================== */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;
  const SEL = '.live-inbox-layout'; // 2.50.6 · Ágora: solo Conversaciones (Contactos conserva su propia disposición)
  const MARGEN = 24, MINIMO = 480, MOVIL = 760;
  function ajustar() {
    const app = document.querySelector('main#app'); if (!app) return;
    app.querySelectorAll(SEL).forEach(el => {
      if (!el.offsetParent) return;
      if (innerWidth <= MOVIL) { el.style.removeProperty('--pf-alto'); el.classList.remove('pf-fijo'); return; }
      const top = el.getBoundingClientRect().top + scrollY;
      const alto = Math.max(MINIMO, Math.round(innerHeight - top - MARGEN));
      el.style.setProperty('--pf-alto', alto + 'px');
      el.classList.add('pf-fijo');
    });
  }
  let pend = 0;
  const pedir = () => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; ajustar(); }); };
  function arrancar() {
    new MutationObserver(pedir).observe(document.body, {childList: true, subtree: true});
    addEventListener('resize', pedir, {passive: true});
    pedir();
  }
  if (document.body) arrancar(); else document.addEventListener('DOMContentLoaded', arrancar, {once: true});
  window.AgoraPaneles = {ajustar};
})();
