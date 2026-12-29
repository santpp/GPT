// © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"use strict";
/* 2.50.27 · Refracción del vidrio en el teléfono: el borde de cada pieza dobla lo que pasa por debajo, como una lente.
   Solo cambia la variable --lente, que usan conversaciones.css y agora-new.css; sin ella queda el vidrio de CSS.
   Los navegadores que no son Chromium (iPhone) no admiten filtros SVG sobre el fondo y se quedan con el de CSS. */
(() => {
  const chromium = (navigator.userAgentData?.brands || []).some(b => b.brand === 'Chromium');
  const ancho = matchMedia('(max-width:1000px)'), quieto = matchMedia('(prefers-reduced-transparency: reduce)');
  if (!chromium || quieto.matches || !window.ResizeObserver) return;
  const PIEZAS = '.cv .live-chat-header>.cv-v,.cv .cv-redondo.cv-v,.cv .cv-campo,#tabbar';
  const NS = 'http://www.w3.org/2000/svg', TOPE = 40, hechos = new Map(), vistos = new WeakSet();
  let svg = null;

  // Mapa de desplazamiento: neutro en el centro; cerca del borde empuja hacia dentro, cada vez más.
  function mapa(w, h, r) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), d = g.createImageData(w, h), banda = Math.min(18, h * .36);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const px = x + .5 - w / 2, py = y + .5 - h / 2, qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
      const fx = Math.max(qx, 0), fy = Math.max(qy, 0), l = Math.hypot(fx, fy);
      const dentro = -(l + Math.min(Math.max(qx, qy), 0) - r), t = Math.max(0, Math.min(1, 1 - dentro / banda)), f = t * t;
      let nx = 0, ny = 0;
      if (l > 0) { nx = fx / l; ny = fy / l; } else if (qx > qy) nx = 1; else ny = 1;
      d.data[i] = 128 - Math.sign(px) * nx * f * 127; d.data[i + 1] = 128 - Math.sign(py) * ny * f * 127; d.data[i + 2] = 128; d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    return c.toDataURL();
  }
  function crear(nombre, attrs, padre) {
    const e = document.createElementNS(NS, nombre);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return padre.appendChild(e);
  }
  function filtro(w, h, r) {
    const id = `lente-${w}-${h}-${r}`;
    if (hechos.has(id)) return id;
    if (!svg) { svg = crear('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute;pointer-events:none' }, document.body); }
    if (hechos.size >= TOPE) { const [viejo, e] = hechos.entries().next().value; e.remove(); hechos.delete(viejo); }
    const f = crear('filter', { id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, svg);
    crear('feImage', { href: mapa(w, h, r), x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'm' }, f);
    crear('feDisplacementMap', { in: 'SourceGraphic', in2: 'm', scale: Math.round(Math.min(44, h * .8)), xChannelSelector: 'R', yChannelSelector: 'G' }, f);
    hechos.set(id, f);
    return id;
  }
  const medir = new ResizeObserver(lista => {
    for (const { target: e } of lista) {
      const w = Math.round(e.offsetWidth), h = Math.round(e.offsetHeight);
      if (!ancho.matches || w < 24 || h < 24) { e.style.removeProperty('--lente'); continue; }
      const r = Math.round(Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, w / 2, h / 2));
      e.style.setProperty('--lente', `url(#${filtro(w, h, r)})`);
    }
  });
  let turno = 0;
  const buscar = () => { turno = 0; document.querySelectorAll(PIEZAS).forEach(e => { if (!vistos.has(e)) { vistos.add(e); medir.observe(e); } }); };
  const pedir = () => { turno ||= requestAnimationFrame(buscar); };
  new MutationObserver(pedir).observe(document.body, { childList: true, subtree: true });
  pedir();
})();
