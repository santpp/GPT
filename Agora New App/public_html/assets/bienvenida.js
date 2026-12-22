/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
/* =====================================================================================
   2.48.0 · Entrada con el video de presentación de Ágora y bienvenida «Hola, <nombre>» escrita a mano.
   Reemplaza la entrada del logo animado (2.18.8–2.20.0) en los mismos momentos: al abrir o recargar la página,
   al iniciar sesión y al entrar a una subcuenta (window.AgoraEntrada.mostrar(), como antes).

   Sonido OBLIGATORIO (2.48.1, pedido del usuario): el video nunca se reproduce en silencio; el audio va con la animación desde el segundo 0.
   Los navegadores no dejan sonar un video si la persona todavía no tocó la página:
   - Al iniciar sesión o al entrar a una subcuenta hubo un toque («Continuar», «Ir a subcuenta»): arranca con sonido.
   - Al abrir o recargar no lo hubo: se intenta con sonido y, si el navegador lo bloquea, se muestra «Toca para entrar»
     (logo de Ágora); con ese toque el video empieza desde el inicio con su sonido.
   - Safari (iPhone y Mac) exige que el mismo video se haya «tocado» antes: el primer toque en la página lo prepara.
   2.50.6 · Se repite siempre: cada vez que se inicia sesión o se entra a una subcuenta.

   (2.48.2: sin «Saltar» ni Esc.) Con «reducir movimiento» no hay video:
   el saludo aparece sin trazo. En navegadores automatizados (pruebas) no hay video ni saludo, salvo localStorage agora.intro.forzar = 1.
   La entrada se va cuando la pantalla de abajo terminó de cargar (sin esqueletos y quieta 0,4 s), como mucho a los 25 s.
   ===================================================================================== */
/* 2.48.2 · Pedido del usuario: la presentación se ve DESPUÉS de iniciar sesión (y al entrar a una subcuenta), con audio, sin pedir
   permiso ni avisar, y sin «Saltar» (ni Esc) en el video ni en el saludo. Como siempre viene de un toque («Continuar», «Ir a subcuenta»),
   el navegador la deja sonar. Al abrir o recargar la página no hay video ni saludo: solo un fondo blanco hasta que la pantalla carga.
   Si aun así el navegador no deja sonar, no se pide nada: se pasa directo al saludo. */
(function () {
  'use strict';
  var D = document;
  var SRC = { h: '/assets/video/agora-horizontal.mp4?v=2.50.2', v: '/assets/video/agora-vertical.mp4?v=2.50.2' };
  /* 2.50.8 · Pedido del usuario: el video dura mucho y queda apartado por ahora. Queda solo «Hola, nombre», y el video no se descarga.
     Para volver a encenderlo basta con poner true. Las pruebas lo encienden con localStorage agora.intro.video = 1. */
  var CON_VIDEO = false;
  var hayVideo = function () { try { return CON_VIDEO || localStorage.getItem('agora.intro.video') === '1'; } catch (e) { return CON_VIDEO; } };
  var CLAVE = 'agora.intro.oido', VELOCIDAD = 1.5;
  var el = D.getElementById('ag-entrada'), plantilla = el ? el.outerHTML : '';
  var conPresentacion = false, video = null, fase = '', ini = 0, mov = Date.now(), obs = null, tVig = 0, tTope = 0, tArranque = 0, tLinea = 0, saltarHola = false, listoPreparado = false;

  var quieto = function () { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  /* 2.48.1 · Tamaño proporcional: el vertical solo en pantallas de teléfono (ancho/alto < 0,65). En una tableta parada el horizontal
     se ve más grande (ocupa el ancho), y en pantallas muy anchas se ajusta al alto. Siempre entero, sin recortes (object-fit: contain). */
  var orient = function () { return innerWidth / innerHeight < 0.65 ? 'v' : 'h'; };
  var automatizado = function () { try { return !!navigator.webdriver && localStorage.getItem('agora.intro.forzar') !== '1'; } catch (e) { return !!navigator.webdriver; } };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function nombre() {
    try { if (typeof window.AgoraNombre === 'function') return String(window.AgoraNombre() || '').trim(); } catch (e) { }
    return '';
  }

  /* ---------- el video (uno solo, se reutiliza: así Safari recuerda que ya se tocó) ---------- */
  function crearVideo() {
    if (video) return video;
    var v = D.createElement('video');
    v.className = 'agb-video';
    v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    v.setAttribute('disablepictureinpicture', ''); v.setAttribute('disableremoteplayback', '');
    v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.preload = 'auto';
    v.dataset.o = orient(); v.src = SRC[v.dataset.o];
    video = v; return v;
  }
  /* El primer toque en la página prepara el video para que después pueda sonar (Safari). No se oye nada: se pausa en el acto. */
  /* 2.51.1 · Solo cuenta un toque en «Continuar» (o Google, Apple, llave, huella, elegir empresa) o en «Ir a subcuenta»: ahí se prepara el
     video y se anota la hora. Sin ese toque reciente (menos de 6 min, lo que dura el código por correo) NUNCA sale el video: así jamás aparece al abrir o recargar la página. */
  var BOTONES = '#lg .lg-paso input, #lg .lg-paso button, #lg .lg-go, #lg [data-pv], #lg .lg-sub-op, #lg .lg-bio, [data-agency-open], [data-acc-abrir], #ag-abrir, [data-task="abrir"], #nav-sub-account, #profile-sub-account';
  var pedidoEn = 0;
  function preparar(ev) {
    var t = ev && ev.target && ev.target.closest ? ev.target.closest(BOTONES) : null;
    if (!t && !(ev && ev.type === 'keydown' && ev.key === 'Enter' && ev.target && ev.target.closest && ev.target.closest('#lg form'))) return;
    pedidoEn = Date.now();
    if (listoPreparado || fase || !hayVideo()) return;
    /* 2.50.6 · En una pantalla táctil, «pointerdown» todavía no es un toque para el navegador: prepararlo ahí fallaba y ya no se volvía
       a intentar, así que salía el saludo sin el video. Se prepara al soltar el dedo (click). */
    if (ev.type === 'pointerdown' && ev.pointerType !== 'mouse') { crearVideo(); return; }
    listoPreparado = true;
    try { var v = crearVideo(); v.style.visibility = 'hidden'; v.muted = false; var p = v.play(); v.pause(); if (p && p.catch) p.catch(function () { }); } catch (e) { }
  }
  D.addEventListener('pointerdown', preparar, true); D.addEventListener('click', preparar, true); D.addEventListener('keydown', preparar, true);
  var pedidoReciente = function () { return Date.now() - pedidoEn < 360000; };

  function armarTopes(v) {
    clearTimeout(tArranque); clearTimeout(tTope);
    tArranque = setTimeout(function () { if (fase === 'video' && v.currentTime < .05) finVideo(); }, 9000); // no arrancó (red lenta): se sigue sin video
    tTope = setTimeout(finVideo, 18000); // 2.50.6 · con red lenta, el tope viejo (11 s) lo cortaba
  }

  /* ---------- ¿ya cargó la pantalla de abajo? (igual que la entrada anterior) ---------- */
  function quieta() {
    var a = D.querySelector('main#app'); if (!a) return false;
    if (!obs && window.MutationObserver) { obs = new MutationObserver(function () { mov = Date.now(); }); obs.observe(a, { childList: true, subtree: true, characterData: true }); }
    return Date.now() - mov > 400;
  }
  function enLogin() { return !!D.querySelector('#lg .lg-panel'); }
  function lista() {
    if (enLogin()) return true;
    var a = D.querySelector('main#app'); if (!a || !a.children.length) return false;
    return !D.querySelector('main#app [data-placeholder]:not([data-final]), main#app .sk:not([hidden])');
  }

  /* ---------- fases: video → espera → hola → sale ---------- */
  function correr(conVideo) {
    clearTimeout(tTope); clearTimeout(tArranque); clearInterval(tVig); clearTimeout(tLinea);
    ini = Date.now(); saltarHola = false; mov = Date.now();
    if (!conVideo || !hayVideo() || quieto() || automatizado()) { fase = 'espera'; esperar(); return; }
    fase = 'video';
    var v = crearVideo(), o = orient();
    if (v.dataset.o !== o) { v.dataset.o = o; v.src = SRC[o]; }
    el.querySelector('.agb-escena').appendChild(v);
    try { v.currentTime = 0; } catch (e) { }
    v.onended = finVideo; v.onerror = finVideo;
    v.muted = false; v.style.visibility = '';
    /* 2.52.1 · Pedido del usuario: «hazlo más rápido». El video corre a 1,5× (la voz y la música conservan su tono): de 10,6 s a unos 7 s. */
    try { v.preservesPitch = true; v.defaultPlaybackRate = VELOCIDAD; v.playbackRate = VELOCIDAD; } catch (e) { }
    var p; try { p = v.play(); } catch (e) { p = Promise.reject(e); }
    /* Con sonido o nada: si el navegador no deja sonar, nunca se sigue en silencio ni se pide nada: se pasa al saludo (2.48.2). */
    Promise.resolve(p).then(function () { if (fase === 'video' && v.muted) finVideo(); }, function () { listoPreparado = false; if (fase === 'video') finVideo(); });
    armarTopes(v);
  }
  function finVideo() {
    if (fase !== 'video') return;
    clearTimeout(tTope); clearTimeout(tArranque);
    var v = video;
    try { if (v && !v.muted && v.duration && v.currentTime >= v.duration * .8) sessionStorage.setItem(CLAVE, String(Date.now())); } catch (e) { }
    try { v.pause(); } catch (e) { }
    fase = 'espera'; esperar();
  }
  function esperar() {
    var fuente = false; try { D.fonts.ready.then(function () { fuente = true; }); } catch (e) { fuente = true; }
    try { D.fonts.load('600 100px Author'); } catch (e) { }
    tLinea = setTimeout(function () { var l = el && el.querySelector('.agb-linea'); if (l && fase === 'espera') l.hidden = false; }, 500);
    var minimo = video && video.parentNode ? 0 : 700;
    tVig = setInterval(function () {
      var pasado = Date.now() - ini; if (pasado < minimo) return;
      if ((fuente && lista() && quieta()) || pasado > 25000) { clearInterval(tVig); clearTimeout(tLinea); hola(); }
    }, 120);
  }
  function hola() {
    if (!el) return;
    var l = el.querySelector('.agb-linea'); if (l) l.hidden = true;
    var n = nombre().split(/\s+/)[0];
    if (!n || enLogin() || saltarHola || automatizado() || !conPresentacion) { salir(); return; }
    fase = 'hola';
    if (video && video.parentNode) video.parentNode.removeChild(video);
    var c = el.querySelector('.agb-hola');
    c.innerHTML = '<svg role="img" aria-label="Hola, ' + esc(n) + '"><text x="0" y="0" font-size="100" font-weight="600"><tspan class="agb-t1">Hola, </tspan><tspan class="agb-t2">' + esc(n) + '</tspan></text></svg>';
    c.hidden = false; c.style.opacity = '0';
    var listo = false, dibujar = function () {
      if (listo || fase !== 'hola') return; listo = true;
      var svg = c.querySelector('svg'), t = svg.querySelector('text'), bb;
      try { bb = t.getBBox(); } catch (e) { bb = { x: 0, y: -90, width: 600, height: 120 }; }
      var pad = 24; svg.setAttribute('viewBox', [bb.x - pad, bb.y - pad, bb.width + pad * 2, bb.height + pad * 2].join(' '));
      c.style.opacity = '';
      if (quieto() || !svg.animate) { // sin trazo: aparece y se queda un momento
        if (svg.animate) svg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: 'both' });
        setTimeout(salir, 1000); return;
      }
      /* Como el «hello» de Apple: se escribe de izquierda a derecha (el trazo se dibuja y luego se rellena). */
      var dur = Math.min(1500, 800 + n.length * 70), L = 1400; // 2.52.1 · más corto (antes hasta 2,6 s)
      t.style.strokeDasharray = L + ' ' + L;
      svg.animate([{ clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% -2% -20% 0)' }], { duration: dur, easing: 'cubic-bezier(.42,0,.3,1)', fill: 'both' });
      t.animate([{ strokeDashoffset: L, fillOpacity: 0 }, { strokeDashoffset: 0, fillOpacity: 0, offset: .7 }, { strokeDashoffset: 0, fillOpacity: 1 }], { duration: dur + 300, easing: 'ease-in-out', fill: 'both' });
      setTimeout(salir, dur + 300 + 500);
    };
    try { D.fonts.load('600 100px Author').then(dibujar, dibujar); } catch (e) { dibujar(); }
    setTimeout(dibujar, 1200); // si la letra tarda, se escribe con la que haya
  }
  function salir() {
    if (!el || fase === 'sale') return;
    fase = 'sale'; clearInterval(tVig); clearTimeout(tTope); clearTimeout(tArranque); clearTimeout(tLinea);
    var e = el;
    var quitar = function () {
      if (video) { try { video.pause(); } catch (x) { } if (video.parentNode) video.parentNode.removeChild(video); }
      if (e.parentNode) e.parentNode.removeChild(e);
      if (el === e) { el = null; fase = ''; }
    };
    if (e.animate) { var a = e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: quieto() ? 150 : 300, easing: 'ease', fill: 'forwards' }); a.onfinish = quitar; setTimeout(quitar, 600); }
    else quitar();
  }
  addEventListener('resize', function () { // se giró el teléfono antes de que el video empezara: se cambia de versión
    if (fase === 'video' && video && video.currentTime < .3 && video.dataset.o !== orient()) { video.dataset.o = orient(); video.src = SRC[video.dataset.o]; var p = video.play(); if (p && p.catch) p.catch(function () { }); }
  });

  window.AgoraEntrada = {
    /* motivo: 'login' | 'subcuenta' (lo llama agora-app.js). El video se repite cada vez (2.50.6). */
    mostrar: function (motivo) {
      if (el && fase && fase !== 'sale') { if (fase === 'espera' || fase === 'hola') { ini = Date.now(); } return; }
      if (el && fase === 'sale') { try { el.remove(); } catch (e) { } el = null; }
      var d = D.createElement('div'); d.innerHTML = plantilla; el = d.firstElementChild; D.body.appendChild(el);
      conPresentacion = pedidoReciente() || (!!navigator.webdriver && !automatizado()); /* pruebas con agora.intro.forzar */ pedidoEn = 0;
      correr(conPresentacion);
    },
    salir: salir
  };
  if (el) correr(false); // al abrir o recargar: sin video ni saludo, solo el fondo blanco hasta que cargue
})();
