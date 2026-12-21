/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
/* 2.52.2 · Colores del manual de marca de Ágora Digital, repartidos sin repetir vecinos (pedido del usuario).
   Solo se usan los colores del manual: Vino #AD103C, Azul profundo #282E49 y Oro #FABD4B (en el tema oscuro el
   Azul profundo no se ve sobre el fondo, así que su lugar lo toma el Blanco de marca #EFEFEF).
   2.52.3 · Pedido del usuario: «no tanto amarillo». Ajedrez Vino / Azul profundo (Blanco en oscuro) según (fila + columna) % 2;
   el Oro solo aparece de acento en algunas casillas del Azul (fila % 3 === 2), así nunca queda junto a otra igual.
   Antes (2.52.2): (fila + columna) % 3. Así ninguna tarjeta tiene
   el mismo color que la de al lado, la de arriba o la de abajo, con 3, 2 o 1 columnas y con cualquier cantidad de módulos.
   Se aplica a: tarjetas de Módulos del Inicio, Acceso reciente, categorías y submódulos del menú Inicio y listas de
   módulos de los menús. Se vuelve a calcular al cambiar la pantalla, el tamaño de la ventana o el tema. */
(function () {
  'use strict';
  var D = document, W = window;
  var CLARO = [['vino', '#AD103C'], ['azul', '#282E49'], ['oro', '#FABD4B']];
  var OSCURO = [['vino', '#AD103C'], ['blanco', '#EFEFEF'], ['oro', '#FABD4B']];
  /* contenedor → elementos que llevan color → variable CSS que se pinta (en el propio elemento o en un hijo) */
  var GRUPOS = [
    ['.mod-tiles', ':scope > .mod-tile', '--module-color'],
    ['.launch-chips', ':scope > .launch-chip', '--module-color'],
    ['.mi-cats', ':scope > .mi-cat', '--c'],
    ['.mi-cat-list', '.mi-ic', '--c'], ['.mi-recs', '.mi-ic', '--c'], ['.mi-sec', '.mi-ic', '--c'],
    ['#app', '.mdm-ic', '--c'], ['body', '.mdm-ic', '--c']
  ];
  var oscuro = function () {
    var t = D.documentElement.dataset.theme;
    if (t === 'dark') return true; if (t === 'light') return false;
    try { return matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; }
  };
  /* Fila y columna reales de cada elemento (por su posición en pantalla), para que valga con cualquier número de columnas. */
  function filasColumnas(items) {
    var tops = [], out = [];
    items.forEach(function (el) { var r = el.getBoundingClientRect(); out.push({ el: el, y: Math.round(r.top), x: Math.round(r.left), h: r.height }); });
    out.forEach(function (o) { if (!tops.some(function (t) { return Math.abs(t - o.y) < 6; })) tops.push(o.y); });
    tops.sort(function (a, b) { return a - b; });
    out.forEach(function (o) { o.f = tops.findIndex(function (t) { return Math.abs(t - o.y) < 6; }); });
    tops.forEach(function (_, f) {
      var fila = out.filter(function (o) { return o.f === f; }).sort(function (a, b) { return a.x - b.x; });
      fila.forEach(function (o, c) { o.c = c; });
    });
    return out;
  }
  function pintar() {
    var P = oscuro() ? OSCURO : CLARO, hecho = new Set();
    GRUPOS.forEach(function (g) {
      D.querySelectorAll(g[0]).forEach(function (cont) {
        var items = [].slice.call(cont.querySelectorAll(g[1])).filter(function (el) { return !hecho.has(el) && el.getClientRects().length; });
        items.forEach(function (el) { hecho.add(el); });
        if (!items.length) return;
        /* Los iconos de una lista vertical cuentan como una columna: van alternando hacia abajo. */
        filasColumnas(items).forEach(function (o) {
          var k = (o.f + o.c) % 2 === 0 ? P[0] : (o.f % 3 === 2 ? P[2] : P[1]), el = o.el; // 2.52.3 · ajedrez vino/azul; oro solo de acento
          if (el.dataset.marca === k[0] && el.style.getPropertyValue(g[2]) === k[1]) return;
          el.dataset.marca = k[0]; el.style.setProperty(g[2], k[1]);
        });
      });
    });
  }
  var pend = 0;
  function pronto() { if (pend) return; pend = requestAnimationFrame(function () { pend = 0; try { pintar(); } catch (e) { } }); }
  W.AgoraMarca = { pintar: pintar, colores: function () { return (oscuro() ? OSCURO : CLARO).map(function (k) { return k[1]; }); } };
  var arrancar = function () {
    pronto();
    try { new MutationObserver(function (m) { for (var i = 0; i < m.length; i++) { if (m[i].type === 'attributes' && m[i].attributeName === 'data-marca') continue; pronto(); return; } })
      .observe(D.body, { childList: true, subtree: true }); } catch (e) { }
    try { new MutationObserver(pronto).observe(D.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); } catch (e) { }
    W.addEventListener('resize', pronto);
    try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', pronto); } catch (e) { }
  };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();
