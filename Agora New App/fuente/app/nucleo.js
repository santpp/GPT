/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · núcleo: utilidades, estado, sesión, menús, router. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */

/* =====================================================================================
   Agora Digital App
   -------------------------------------------------------------------------------------
   Un solo sistema para toda la operación comercial:

     Operación       Resumen · ARP Comercial · Bandeja de conversaciones · Contactos ·
                     Oportunidades · Tareas
     Contratos       Contratos · Con convenio · Registro
     Administración  Auditoría · Usuarios y roles · Ajustes · Ayuda

   La barra de arriba lleva la marca, el módulo en uso con su menú, el periodo, los
   accesos a Inicio, Ajustes y Auditoría, el estado del espacio, el historial y Atenea.

   Cada módulo habla con la API de su sistema; las dos bases se configuran en
   assets/config.js. Go High Level entra por el servidor, no desde aquí.
   ===================================================================================== */

const IC = {"home": "<path d=\"M3 11l9-7 9 7\"/><path d=\"M5 10v10h14V10\"/>", "trend": "<path d=\"M3 17l6-6 4 4 8-8\"/><path d=\"M15 7h6v6\"/>", "receipt": "<path d=\"M6 3h12v18l-3-2-3 2-3-2-3 2z\"/><path d=\"M9 8h6M9 12h6\"/>", "invoice": "<path d=\"M7 3h7l5 5v13H7z\"/><path d=\"M14 3v5h5\"/><path d=\"M10 13h6M10 17h4\"/>", "pie": "<path d=\"M12 3v9h9\"/><path d=\"M20.5 15A9 9 0 1 1 9 3.5\"/>", "wallet": "<rect x=\"3\" y=\"6\" width=\"18\" height=\"13\" rx=\"2.5\"/><path d=\"M16 12.5h2\"/><path d=\"M3 9h18\"/>", "users": "<circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.5 20a6.5 6.5 0 0 1 13 0\"/><path d=\"M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6\"/>", "calendar": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2.5\"/><path d=\"M3 10h18M8 3v4M16 3v4\"/>", "pause": "<rect x=\"6\" y=\"5\" width=\"4\" height=\"14\" rx=\"1\"/><rect x=\"14\" y=\"5\" width=\"4\" height=\"14\" rx=\"1\"/>", "rocket": "<path d=\"M5 15c-1.5 1.5-2 4-2 6 2 0 4.5-.5 6-2\"/><path d=\"M9 15l-3-3 9-9c2 0 4 .5 6 2 0 2-.5 4-2 6z\"/><circle cx=\"15\" cy=\"9\" r=\"1.5\"/>", "team": "<circle cx=\"12\" cy=\"7\" r=\"3\"/><path d=\"M6 21v-1a6 6 0 0 1 12 0v1\"/>", "check": "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"4\"/><path d=\"M8 12.5l3 3 5-6\"/>", "gear": "<path d=\"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>", "stocks": "<path d=\"M3 3v18h18\"/><path d=\"M8 8.5v9M13 5.5v8M18 3.5v8\"/><rect x=\"6.5\" y=\"10.5\" width=\"3\" height=\"5\" rx=\".6\"/><rect x=\"11.5\" y=\"7.5\" width=\"3\" height=\"4\" rx=\".6\"/><rect x=\"16.5\" y=\"5\" width=\"3\" height=\"4\" rx=\".6\"/>", "info": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 11v6M12 7.5v.01\"/>", "upload": "<path d=\"M12 16V4M7 9l5-5 5 5\"/><path d=\"M4 16v4h16v-4\"/>", "lock": "<rect x=\"5\" y=\"11\" width=\"14\" height=\"10\" rx=\"2\"/><path d=\"M8 11V8a4 4 0 0 1 8 0v3\"/>", "unlock": "<rect x=\"5\" y=\"11\" width=\"14\" height=\"10\" rx=\"2\"/><path d=\"M8 11V8a4 4 0 0 1 7.5-2\"/>", "sync": "<path d=\"M20 11a8 8 0 0 0-14.5-4.5L4 8\"/><path d=\"M4 4v4h4\"/><path d=\"M4 13a8 8 0 0 0 14.5 4.5L20 16\"/><path d=\"M20 20v-4h-4\"/>", "edit": "<path d=\"M4 20h4L19 9l-4-4L4 16z\"/>", "download": "<path d=\"M12 4v11M7 10l5 5 5-5\"/><path d=\"M4 18v2h16v-2\"/>", "coins": "<ellipse cx=\"9\" cy=\"6.5\" rx=\"6\" ry=\"2.5\"/><path d=\"M3 6.5v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-4\"/><path d=\"M9 17c-3.3 0-6-1.1-6-2.5v-4\"/><path d=\"M15 11.5c3.3 0 6 1.1 6 2.5v4c0 1.4-2.7 2.5-6 2.5s-6-1.1-6-2.5v-4c0-1.4 2.7-2.5 6-2.5z\"/>", "shield": "<path d=\"M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z\"/><path d=\"M8.5 12l2.5 2.5 4.5-5\"/>", "chev": "<path d=\"M6 9l6 6 6-6\"/>", "plus": "<path d=\"M12 5v14M5 12h14\"/>", "split": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 3v9l6.4 6.4\"/><path d=\"M12 12H3\"/>", "spark": "<path d=\"M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z\"/><path d=\"M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z\"/>", "history": "<path d=\"M3.5 12a8.5 8.5 0 1 0 2.6-6.1\"/><path d=\"M3 4.5v4.5h4.5\"/><path d=\"M12 7.5V12l3 2\"/>", "agenda": "<rect x=\"3\" y=\"4.5\" width=\"18\" height=\"16.5\" rx=\"3.5\"/><path d=\"M3 9.5h18M8 2.5v4M16 2.5v4\"/><path d=\"M7.5 13.5h2M11 13.5h2M14.5 13.5h2M7.5 17h2M11 17h2\"/>", "pulse": "<path d=\"M3 12h4l2.2-5.5L13.5 18l2.2-6H21\"/>", "clock": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7.5V12l3 2\"/>", "pin": "<path d=\"M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z\"/><circle cx=\"12\" cy=\"10\" r=\"2.4\"/>", "chevL": "<path d=\"M15 6l-6 6 6 6\"/>", "chevR": "<path d=\"M9 6l6 6-6 6\"/>", "chat": "<path d=\"M4 18.5V6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H8z\"/><path d=\"M8.5 9.5h7M8.5 12.5h4\"/>", "mail": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2.5\"/><path d=\"M3.5 7l8.5 6 8.5-6\"/>", "phone": "<path d=\"M5 4h3.5l1.5 4.2-2.2 1.4a11 11 0 0 0 6.6 6.6l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5C10.6 20 4 13.4 3.5 5.6A1.5 1.5 0 0 1 5 4z\"/>", "video": "<rect x=\"3\" y=\"6\" width=\"13\" height=\"12\" rx=\"2.5\"/><path d=\"M16 10.5l5-3v9l-5-3\"/>", "warn": "<path d=\"M12 3.5l9.5 16.5h-19z\"/><path d=\"M12 10v4.5M12 17.5v.01\"/>", "search": "<circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"M20 20l-4.2-4.2\"/>", "sidebar": "<rect x=\"3\" y=\"4.5\" width=\"18\" height=\"15\" rx=\"3\"/><path d=\"M9.5 4.5v15\"/><path d=\"M5.5 8h1.8M5.5 11h1.8\"/>", "bell": "<path d=\"M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z\"/><path d=\"M10 20.5a2 2 0 0 0 4 0\"/>", "keyboard": "<rect x=\"2.5\" y=\"6\" width=\"19\" height=\"12\" rx=\"2.5\"/><path d=\"M6 9.5h.01M9 9.5h.01M12 9.5h.01M15 9.5h.01M18 9.5h.01M6.5 14.5h11\"/>", "hand": "<path d=\"M8 12V6.5a1.5 1.5 0 0 1 3 0V11\"/><path d=\"M11 10.5V5a1.5 1.5 0 0 1 3 0v6\"/><path d=\"M14 10.5V6.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5a6 6 0 0 1-5-2.7L3 15.5a1.6 1.6 0 0 1 2.6-1.8L8 16\"/>", "scribble": "<path d=\"M4 17c2.5-6 4.5-9 6-9 2 0-1.5 8 .5 8 1.6 0 3-4 4.5-4s.5 3 2 3 2-1 3-2\"/><path d=\"M15.5 4.5l3 3L10 16l-3.5.5.5-3.5z\" opacity=\".0\"/>", "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4\"/>", "moon": "<path d=\"M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z\"/>", "auto": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 3.5v17a8.5 8.5 0 0 0 0-17z\" fill=\"currentColor\" stroke=\"none\"/>", "mic": "<rect x=\"9\" y=\"3\" width=\"6\" height=\"11\" rx=\"3\"/><path d=\"M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21\"/>", "send": "<path d=\"M4 12l16-8-6 16-2.5-6.5z\"/><path d=\"M11.5 13.5L20 4\"/>", "more": "<circle cx=\"5.5\" cy=\"12\" r=\"1.3\"/><circle cx=\"12\" cy=\"12\" r=\"1.3\"/><circle cx=\"18.5\" cy=\"12\" r=\"1.3\"/>", "logout": "<path d=\"M15 4h4v16h-4\"/><path d=\"M10 17l5-5-5-5\"/><path d=\"M15 12H3\"/>", "user": "<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4.5 20.5a7.5 7.5 0 0 1 15 0\"/>", "refresh": "<path d=\"M20 11a8 8 0 0 0-14.5-4.5L4 8\"/><path d=\"M4 4v4h4\"/><path d=\"M4 13a8 8 0 0 0 14.5 4.5L20 16\"/><path d=\"M20 20v-4h-4\"/>", "install": "<rect x=\"6\" y=\"2.5\" width=\"12\" height=\"19\" rx=\"3\"/><path d=\"M12 8v6M9.5 11.5L12 14l2.5-2.5\"/><path d=\"M10.5 18.5h3\"/>", "palette": "<path d=\"M12 3.5a8.5 8.5 0 0 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.2-1-1.6-1-2.6 0-1 .8-1.7 1.8-1.7H17a3.5 3.5 0 0 0 3.5-3.5c0-4.2-3.8-7.5-8.5-7.5z\"/><circle cx=\"7.5\" cy=\"11\" r=\"1.1\"/><circle cx=\"10\" cy=\"7.5\" r=\"1.1\"/><circle cx=\"14.5\" cy=\"7.5\" r=\"1.1\"/>", "rate": "<path d=\"M4 7h13l-3-3M20 17H7l3 3\"/>", "help": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M9.6 9.3a2.5 2.5 0 1 1 3.6 2.3c-.7.4-1.2 1-1.2 1.8v.4\"/><path d=\"M12 16.8v.01\"/>", "athena": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M8.5 13.5c1 1.4 2.2 2 3.5 2s2.5-.6 3.5-2\"/><path d=\"M9 9.5v.5M15 9.5v.5\"/>"};
/* 2.45.0 · Íconos de la barra superior del colega (pedido del usuario): Inicio (botón del menú), Menú (teléfono) y Comunicación interna. */
IC.inicio = '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M3 10h18M10 10v11"/>';
IC.menu = '<path d="M4 7h16M4 12h16M4 17h16"/>';
IC.msj = '<path d="M4 16.5V6.5A2.5 2.5 0 0 1 6.5 4h9A2.5 2.5 0 0 1 18 6.5v5a2.5 2.5 0 0 1-2.5 2.5H8z"/><path d="M8 18a2.5 2.5 0 0 0 2.5 2H17l3 2.5V11.5A2.5 2.5 0 0 0 18 9"/>';
const LOGO = "<svg width=\"62\" height=\"26\" role=\"img\" aria-label=\"Ágora\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 1427.98 591.9\">\n  \n  <g>\n    <path fill=\"var(--iso,#AD103C)\" d=\"M267.09,0C128.79,0,16.67,111.74,16.67,249.59v92.72c0,137.84,112.12,249.59,250.42,249.59s250.42-111.74,250.42-249.59v-92.72c0-68.92-28.02-131.32-73.34-176.49C398.84,27.93,336.24,0,267.09,0ZM472.38,341.81c0,113.01-91.91,204.61-205.29,204.61S61.8,454.82,61.8,341.81v-91.73c0-112.99,91.91-204.61,205.29-204.61,56.69,0,108.01,22.91,145.17,59.94,37.14,37.02,60.12,88.18,60.12,144.67v91.73Z\"/>\n    <polygon fill=\"var(--iso,#AD103C)\" points=\"107.44 363.83 212.07 363.83 138.08 437.58 170.34 469.73 244.33 395.99 244.33 500.28 289.96 500.28 289.96 395.99 363.95 469.73 396.21 437.58 322.22 363.83 426.85 363.83 426.85 318.36 107.44 318.36 107.44 363.83\"/>\n    <polygon fill=\"var(--iso,#AD103C)\" points=\"396.21 153.66 363.95 121.5 289.96 195.24 289.96 90.96 244.33 90.96 244.33 195.24 170.34 121.5 138.08 153.66 212.07 227.4 107.44 227.4 107.44 272.87 426.85 272.87 426.85 227.4 322.22 227.4 396.21 153.66\"/>\n  </g>\n  <g>\n    <path d=\"M664.69,136.33l-56.12,319.9h45.51l11.5-74.1h66.92l12.58,74.1h46.01l-60.17-319.9h-66.23ZM671.37,344.82l26.18-168.63,28.62,168.63h-54.8Z\"/>\n    <polygon points=\"770.87 45.84 719.8 45.84 678.34 112.79 717.27 112.79 770.87 45.84\"/>\n    <path d=\"M905.84,247c-1.47-4.64-3.74-8.38-6.88-11.17-5.9-5.24-13.76-7.86-23.59-7.86h-17.69c-15.07,0-26.21,3.69-33.42,11.06-7.21,7.37-10.81,18.27-10.81,32.68v137.83c0,14.42,3.6,25.31,10.81,32.68,7.2,7.37,18.34,11.06,33.42,11.06h17.69c9.83,0,17.69-2.62,23.59-7.86,3.14-2.78,5.41-6.53,6.88-11.17v40.65c0,5.57-.98,9.34-2.95,11.3-1.97,1.97-5.9,2.95-11.8,2.95h-69.29v34.89h82.07c16.05,0,27.76-3.69,35.14-11.06,7.37-7.37,11.06-18.11,11.06-32.19v-252.83h-44.23v19.03ZM901.91,413.47c-2.63,2.63-6.72,3.93-12.29,3.93h-17.2c-5.9,0-9.83-.98-11.8-2.95-1.97-1.96-2.95-5.73-2.95-11.3v-125.06c0-5.9.98-9.75,2.95-11.55,1.97-1.8,5.9-2.7,11.8-2.7h17.2c5.57,0,9.66,1.31,12.29,3.93,2.62,2.63,3.93,7.05,3.93,13.27v119.16c0,6.23-1.31,10.65-3.93,13.27Z\"/>\n    <path d=\"M1089.45,227.97h-52.59c-15.72,0-27.2,3.69-34.4,11.06-7.21,7.37-10.81,18.27-10.81,32.68v141.27c0,14.09,3.6,24.82,10.81,32.19,7.2,7.37,18.67,11.06,34.4,11.06h52.59c16.05,0,27.68-3.69,34.89-11.06,7.2-7.37,10.81-18.1,10.81-32.19v-141.27c0-14.41-3.61-25.31-10.81-32.68-7.21-7.37-18.84-11.06-34.89-11.06ZM1091.42,377.6v29c0,5.9-.91,9.83-2.71,11.8-1.8,1.97-5.82,2.95-12.04,2.95h-27.03c-5.57,0-9.34-.98-11.3-2.95-1.97-1.97-2.95-5.9-2.95-11.8v-128.99c0-6.22.98-10.24,2.95-12.04,1.97-1.8,5.73-2.7,11.3-2.7h27.03c6.22,0,10.24.91,12.04,2.7,1.8,1.8,2.71,5.82,2.71,12.04v99.99Z\"/>\n    <path d=\"M1238.04,233.87c-6.07,4.26-10.65,9.75-13.76,16.46-1.1,2.37-1.99,4.75-2.7,7.14v-29.5h-44.23v228.26h44.23v-154.05c0-24.24,10.32-36.37,30.96-36.37h17.69v-38.33h-9.83c-8.85,0-16.3,2.14-22.36,6.39Z\"/>\n    <path d=\"M1383.75,227.97v19.03c-1.47-4.64-3.74-8.38-6.88-11.17-5.9-5.24-13.76-7.86-23.59-7.86h-17.69c-15.07,0-26.21,3.69-33.42,11.06-7.21,7.37-10.81,18.27-10.81,32.68v141.27c0,14.09,3.6,24.82,10.81,32.19,7.2,7.37,18.34,11.06,33.42,11.06h17.69c9.83,0,17.69-2.62,23.59-7.86,3.14-2.79,5.41-6.53,6.88-11.17v19.03h44.23v-228.26h-44.23ZM1379.82,416.67c-2.63,2.46-6.72,3.69-12.29,3.69h-17.2c-5.9,0-9.83-.98-11.8-2.95-1.97-1.97-2.95-5.73-2.95-11.3v-128c0-5.9.98-9.75,2.95-11.55,1.97-1.8,5.9-2.7,11.8-2.7h17.2c5.57,0,9.66,1.31,12.29,3.93,2.62,2.63,3.93,7.05,3.93,13.27v122.11c0,6.56-1.31,11.06-3.93,13.51Z\"/>\n  </g>\n</svg>";
const $ = s => document.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get: (k, d) => { try { const v = localStorage.getItem('agora_' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem('agora_' + k, JSON.stringify(v)); } catch { /* modo privado */ } },
};
const IS_MAC = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
const MODK = IS_MAC ? '⌘' : 'Ctrl';

/* ---------- Formatos ---------- */
const NF = new Intl.NumberFormat('es-VE', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const NI = new Intl.NumberFormat('es-VE', {maximumFractionDigits: 0});
const num = s => { const n = Number(String(s ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const money = s => s == null || s === '' ? '—' : '$' + NF.format(num(s));
const int = n => n == null ? '—' : NI.format(n);
const pct = x => x == null || !isFinite(x) ? '—' : NI.format(Math.round(x * 100)) + ' %';
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
/* El servidor guarda la hora en UTC («2026-11-02 14:10:00»); se muestra en la hora del equipo. */
const utc = s => s ? new Date(String(s).replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? '' : 'Z')) : null;
const fday = ymd => { if (!ymd) return '—'; const [y, m, d] = String(ymd).slice(0, 10).split('-').map(Number); return `${d} ${MESES[m - 1].slice(0, 3)} ${y}`; };
const fstamp = s => { const d = utc(s); return d && !isNaN(d) ? d.toLocaleString('es-VE', {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'}) : '—'; };
const fdate = s => { const d = utc(s); return d && !isNaN(d) ? d.toLocaleDateString('es-VE', {day: 'numeric', month: 'short', year: 'numeric'}) : '—'; };
const when = s => {
  const d = utc(s); if (!d || isNaN(d)) return '—';
  const sec = (Date.now() - d) / 1000;
  if (sec < 60) return 'hace un momento'; if (sec < 3600) return `hace ${Math.round(sec / 60)} min`; if (sec < 86400) return `hace ${Math.round(sec / 3600)} h`;
  if (sec < 86400 * 7) return `hace ${Math.round(sec / 86400)} d`;
  return fdate(s);
};
const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();

/* ---------- API de Contratos (las mismas rutas de siempre) ---------- */
async function api(path, {method = 'GET', body} = {}) {
  const epoch = NAV_EPOCH;
  if (SWITCHING) throw staleContext();
  let r;
  try {
    r = await navigationFetch(CONTRATOS_API + path, {method, credentials: 'same-origin', cache: 'no-store', headers: body !== undefined ? {'Content-Type': 'application/json'} : {}, body: body !== undefined ? JSON.stringify(body) : undefined});
  } catch {
    throw new Error(navigator.onLine ? 'No se pudo conectar con el servidor. Inténtalo de nuevo.' : 'Sin conexión. Revisa tu internet.');
  }
  let d = {}; try { d = await r.json(); } catch { if (r.ok && r.status !== 204) throw new Error('El servidor no devolvió una respuesta válida. Revisa la conexión de la API.'); }
  checkContext(epoch);
  // Si caduca la sesión de Contratos pero sigue abierta la de Ágora, no se echa a nadie.
  if (r.status === 401 && !/^(login|yo|clave\/(olvido|restablecer)|biometria\/(entrar|opciones-entrar))(\/|$)/.test(path)) { // 2.13.0: los pasos de acceso devuelven 401 sin que haya sesión que cerrar
    ME = null; DATA.reset();
    AGORA_ME = null; go('/entrar', {replace: true});
  }
  if (!r.ok) throw Object.assign(new Error(d.error || `No se pudo completar (código ${r.status}).`), {status: r.status, retryAfter: Number(d.retryAfter || r.headers.get("Retry-After")) || 0});
  return d;
}

/* ---------- Datos en memoria ---------- */
const DATA = {
  contratos: null, detalle: {}, usuarios: null, eventos: null,
  reset() { this.contratos = null; this.detalle = {}; this.usuarios = null; this.eventos = null; },
};
const loadContratos = async (force) => { if (force || !DATA.contratos) DATA.contratos = (await api('contratos')).contratos || []; return DATA.contratos; };
const loadDetalle = async (uid, force) => { if (force || !DATA.detalle[uid]) DATA.detalle[uid] = await api('contratos/' + uid); return DATA.detalle[uid]; };
const loadUsuarios = async (force) => { if (force || !DATA.usuarios) DATA.usuarios = (await api('usuarios')).usuarios || []; return DATA.usuarios; };
const loadEventos = async (force) => { if (force || !DATA.eventos) DATA.eventos = (await api('registro')).eventos || []; return DATA.eventos; };
/* Personas con convenio: los contratos agrupados por correo */
function clientes() {
  const by = new Map();
  for (const c of DATA.contratos || []) {
    const k = norm(c.correo) || norm(c.cliente);
    const g = by.get(k) || {k, nombre: c.cliente, correo: c.correo, total: 0, n: {BORRADOR: 0, ENVIADO: 0, FIRMADO: 0, REVOCADA: 0}, ultimo: '', estado: '', uid: '', lista: []};
    g.total++; g.n[c.estado] = (g.n[c.estado] || 0) + 1; g.lista.push(c);
    if (!g.ultimo || String(c.creado_en) > g.ultimo) { g.ultimo = String(c.creado_en); g.estado = c.estado; g.nombre = c.cliente; g.uid = c.uid; }
    by.set(k, g);
  }
  return [...by.values()].sort((a, b) => b.ultimo.localeCompare(a.ultimo));
}
const convPorCorreo = correo => (DATA.contratos || []).filter(c => correo && norm(c.correo) === norm(correo));

/* =====================================================================================
   Rutas: /contratos, /contratos/nuevo, /contratos/:uid, /contactos, /usuarios, /registro, /entrar
   En un archivo abierto desde el disco se usa #/ruta (no hay servidor que atienda las rutas).
   ===================================================================================== */
const HASH = location.protocol === 'file:' || window.__CONTRATOS_HASH === true;
const path = () => (HASH ? location.hash.slice(1).split('?')[0] : location.pathname).replace(/\/+$/, '') || '/';
const href = p => (HASH ? '#' : '') + p;
function go(p, {replace} = {}) {
  if (SWITCHING) return;
  if (HASH && path() === p) { render(true); return; }
  if (HASH) { if (replace) history.replaceState(null, '', location.pathname + location.search + '#' + p); else location.hash = p; if (replace) render(true); return; }
  if (replace) history.replaceState(null, '', p); else history.pushState(null, '', p);
  render(true);
}
// 2.34.4 · Con una conversación abierta en el teléfono, «atrás» solo la cierra (la Bandeja no se vuelve a cargar).
window.addEventListener(HASH ? 'hashchange' : 'popstate', () => { if (!HASH && R?.view === 'ag_inbox' && window.agoraChatAtras?.()) return; render(true); });
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || a.target || a.hasAttribute('download') || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  const h = a.getAttribute('href');
  if (HASH ? h.startsWith('#/') : (h.startsWith('/') && !h.startsWith('/api/'))) { e.preventDefault(); closeAll(); go(HASH ? h.slice(1) : h); }
});

/* =====================================================================================
   Los módulos, en tres grupos
   -------------------------------------------------------------------------------------
   Las direcciones de Ágora siguen valiendo (/bandeja, /contactos, /oportunidades,
   /conversations/{id}); /tablero y /conexiones quedan como alias de las nuevas.
   ===================================================================================== */
const GRUPOS = {
  general: {name: 'General', slug: 'general', icon: 'pie', c: 'var(--cat-general)', desc: 'Las cifras del día, los anuncios y la rentabilidad.'},
  ingresos: {name: 'Ventas', slug: 'ventas', icon: 'coins', c: 'var(--cat-ventas)', desc: 'El reporte del mes, el Dashboard, las ventas y el catálogo.'},
  facturacion: {name: 'Facturación', slug: 'facturacion', icon: 'invoice', c: 'var(--cat-facturacion)', desc: 'Cobros del mes, facturas fiscales y simples, libro de ventas, datos fiscales y tasa BCV.'},
  clientes: {name: 'Clientes y atención', slug: 'clientes', icon: 'chat', c: 'var(--cat-clientes)', desc: 'Conversaciones, contactos, oportunidades y tareas del equipo.'},
  gestion: {name: 'Gestión y resultados', slug: 'gestion', icon: 'stocks', c: 'var(--cat-gestion)', desc: 'Equipo, publicidad, costos, tendencias y calidad de los datos.'},
  contratos: {name: 'Contratos', slug: 'contratos', icon: 'invoice', c: 'var(--cat-contratos)', desc: 'Convenios, alumnos con convenio y su registro.'},
  administracion: {name: 'Administración', slug: 'administracion', icon: 'gear', c: 'var(--cat-admin)', desc: 'Auditoría, configuración, usuarios, ajustes y ayuda.'},
};
const MODS = {
  centro: {g: 'general', fijo: true, view: 'centro', name: 'Inicio', icon: 'home', path: '/centro', c: 'var(--brand)', desc: 'Todos los módulos de tu subcuenta, en un solo lugar.', ok: () => !!ME || agoraReady()},
  inicio: {g: 'ingresos', view: 'tc_resumen', name: 'Gestión Comercial', icon: 'trend', path: '/inicio', c: 'var(--brand)', periodo: true,
    desc: 'El reporte del mes: identidad, ventas y tendencia del año.', ok: () => tableroHay('resumen')},
  comercial: {g: 'ingresos', view: 'ag_dashboard', ag: 'dashboard', name: 'Dashboard', icon: 'pie', path: '/comercial', c: 'var(--mod-vino)',
    desc: 'Las cifras del día, los anuncios y la rentabilidad.', ok: () => agoraReady() && puede('datos.consultar')},
  bandeja: {g: 'clientes', view: 'ag_inbox', ag: 'inbox', name: 'Bandeja de conversaciones', icon: 'chat', path: '/bandeja', c: 'var(--mod-azul)',
    desc: 'Todos los canales en una sola lista.', ok: () => agoraReady() && puede('datos.consultar'), n: () => unread || null},
  contactos: {g: 'clientes', view: 'ag_contacts', ag: 'contacts', name: 'Contactos', icon: 'users', path: '/contactos', c: 'var(--mod-azul)',
    desc: 'Las fichas de la subcuenta y su historial.', ok: () => agoraReady() && puede('datos.consultar')},
  oportunidades: {g: 'clientes', view: 'ag_board', ag: 'board', name: 'Oportunidades', icon: 'trend', path: '/oportunidades', c: 'var(--mod-oro)',
    desc: 'Los embudos por etapa y las ventas ganadas.', ok: () => agoraReady() && puede('datos.consultar'), n: () => wonPendientes || null},
  tareas: {g: 'clientes', view: 'tareas', name: 'Tareas', icon: 'check', path: '/tareas', c: 'var(--mod-azul)',
    desc: 'Lo que cada ejecutivo tiene pendiente hoy.', ok: () => (!!ME || agoraReady()) && puede('datos.consultar'), n: () => tareasPendientes()},
  equipo: {g: 'gestion', view: 'tc_equipo', name: 'Equipo', icon: 'team', path: '/equipo', c: 'var(--mod-vino)', periodo: true,
    desc: 'Ventas, cobranza y comisiones de cada asesora.', ok: () => tableroHay('equipo')},
  publicidad: {g: 'gestion', view: 'tc_marketing', name: 'Embudo y publicidad', icon: 'rocket', path: '/publicidad', c: 'var(--mod-azul)', periodo: true,
    desc: 'Campañas de Meta, contactos por canal y ocupación de cupos.', ok: () => tableroHay('marketing') || campPuede()},
  ventas: {g: 'ingresos', view: 'tc_ventas', name: 'Ventas', icon: 'trend', path: '/ventas', c: 'var(--mod-vino)', periodo: true,
    desc: 'El detalle de cada venta con todos sus montos.', ok: () => tableroHay('ventas')},
  facturacion: {g: 'facturacion', view: 'tc_facturas', name: 'Cobros', icon: 'wallet', path: '/cobros', c: 'var(--mod-oro)', periodo: true,
    desc: 'Lo que toca cobrar en el mes, lo pagado y lo vencido.', ok: () => tableroHay('facturas')},
  costos: {g: 'gestion', view: 'tc_costos', name: 'Costos', icon: 'coins', path: '/costos', c: 'var(--mod-azul)', periodo: true,
    desc: 'Gastos fijos, variables y la inversión prevista.', ok: () => tableroHay('costos')},
  catalogo: {g: 'ingresos', view: 'tc_catalogo', name: 'Catálogo', icon: 'receipt', path: '/catalogo', c: 'var(--mod-azul)', periodo: true,
    desc: 'Programas, mensualidad, duración y lo inscrito.', ok: () => tableroHay('catalogo')},
  tendencias: {g: 'gestion', view: 'tc_tendencias', name: 'Tendencias', icon: 'pulse', path: '/tendencias', c: 'var(--mod-oro)', periodo: true,
    desc: 'Cómo se mueve el negocio mes a mes y año a año.', ok: () => tableroHay('tendencias')},
  calidad: {g: 'gestion', view: 'tc_calidad', name: 'Calidad de datos', icon: 'warn', path: '/calidad', c: 'var(--mod-seguridad)',
    desc: 'Lo que conviene corregir antes de cerrar números.', ok: () => tableroHay('calidad')},
  convenios: {g: 'contratos', view: 'contratos', name: 'Contratos', icon: 'invoice', path: '/contratos', c: 'var(--mod-oro)',
    desc: 'Convenios de pago: estado, firma y documentos.', ok: () => can('ver') && puede('datos.consultar'), n: () => DATA.contratos?.length},
  conConvenio: {g: 'contratos', view: 'contactos', name: 'Con convenio', icon: 'user', path: '/con-convenio', c: 'var(--mod-oro)',
    desc: 'Personas con convenio y búsqueda en la cartera.', ok: () => can('ver') && puede('datos.consultar'), n: () => DATA.contratos ? clientes().length : null},
  registro: {g: 'contratos', view: 'registro', name: 'Registro', icon: 'history', path: '/registro', c: 'var(--mod-oro)',
    desc: 'Todo lo que pasa con los convenios, con su hora.', ok: () => puede('auditoria.ver')},
  auditoria: {g: 'administracion', view: 'auditoria', name: 'Auditoría', icon: 'shield', path: '/auditoria', c: 'var(--mod-seguridad)', periodo: true,
    desc: 'Quién tocó qué contacto, cuándo y desde dónde.', ok: () => puede('auditoria.ver')},
  configuracion: {g: 'administracion', view: 'tc_configuracion', name: 'Configuración mensual', icon: 'edit', path: '/configuracion', c: 'var(--mod-azul)', periodo: true,
    desc: 'Metas, umbrales y costos manuales de cada mes.', ok: () => tableroHay('configuracion')},
  usuarios: {g: 'administracion', view: 'usuarios', name: 'Usuarios y roles', icon: 'team', path: '/usuarios', c: 'var(--mod-seguridad)',
    desc: 'Quién entra, con qué rol y la identidad del espacio.', ok: () => puede('usuarios.administrar')},
  conexiones: {g: 'administracion', view: 'ag_settings', ag: 'settings', name: 'Ajustes', icon: 'gear', path: '/ajustes', c: 'var(--mod-seguridad)',
    desc: 'Cuentas conectadas, equipo importado y avisos.', ok: () => puede('ajustes.editar')},
  ayuda: {g: 'administracion', view: 'ag_help', ag: 'help', name: 'Ayuda', icon: 'info', path: '/ayuda', c: 'var(--mod-azul)',
    desc: 'El manual de uso del sistema.', ok: () => agoraReady() || !!ME},
};
/** Los módulos a los que llega quien entró, en el orden de los grupos. */
const ALL = () => Object.keys(GRUPOS).flatMap(g => Object.keys(MODS).filter(k => MODS[k].g === g && !MODS[k].dentro && (esSuperAdmin() || !moduloOculto(k)) && moduleAllowed(k)));
/* 2.1.17: un módulo que vive dentro de otro (Catálogo dentro de Productos y servicios) marca a su padre en el menú. */
const modMenu = () => MODS[R?.mod]?.dentro || R?.mod;
/** Los 6 módulos principales con sus submódulos (Inicio va aparte: es fijo). */
const gruposMenu = () => { const available = ALL().filter(k => !MODS[k].fijo); return Object.keys(GRUPOS).map(g => [g, available.filter(k => MODS[k].g === g)]).filter(([, ids]) => ids.length); };
/* 2.4.0 · Permisos reales: el servidor dice qué puede hacer esta persona en la subcuenta activa (ESPACIO.permisos).
   El menú, el inicio y el buscador muestran solo los módulos permitidos; el servidor sigue comprobando cada petición. */
const puede = k => { if (SIN_ROL) return true; const p = ESPACIO?.permisos; if (p && k in p) return !!p[k]; return esSuperAdmin() || (k === 'datos.consultar' && (!!ME || agoraReady())); };
const hayReporte = () => !!ESPACIO?.hayReporte;
const conectada = () => !!ESPACIO?.conectada;
/** Módulos cuyos datos se leen y escriben en la cuenta cuando la subcuenta está conectada. */
const EN_VIVO = ['contactos', 'oportunidades', 'tareas'];
/* 2.8.6 · Los dueños de Ágora (Master y Superadmin) ven todos los módulos, sin importar permisos, reporte cargado ni módulos apagados. */
const moduleAllowed = id => { if (agenciaApagado(id)) return false; if (MODS[id] && esSuperAdmin()) return true;
  /* 2.30.0 · con permisos por persona: «Ver» del módulo y que el módulo aplique a la subcuenta (datos, reporte, conexión), sin mirar el rol */
  const mods = ESPACIO?.permisos?.mods; if (mods && mods[id]) { if (!mods[id].ver) return false; SIN_ROL = true; try { return !!MODS[id]?.ok(); } catch { return false; } finally { SIN_ROL = false; } }
  if (!puedeMod(id)) return false; try { return !!MODS[id]?.ok(); } catch { return false; } };
const moduleCaption = id => moduleAllowed(id) ? MODS[id].desc : 'Acceso restringido para tu rol · Consulta al administrador.';
const homeMod = () => ALL()[0] || null;
/* Nombre del módulo de agencia que antes se llamaba "Gobierno de agencia" (2.1.7). Cambiarlo aquí lo cambia en todo el panel. */
const AG_GOB_NOMBRE = 'Centro de mando';
const homePath = () => { if (esSuperAdmin() && AGENCY_CONTEXT) return '/agencia'; const m = homeMod(); return m ? MODS[m].path : '/entrar'; };
const homeRoute = () => { const m = homeMod() || 'convenios'; return {view: MODS[m].view, mod: m}; };
/** La clave de filtro de cada vista, para las tarjetas que filtran al pulsarlas. */
const FKEY = {contratos: 'estado', tareas: 'estado', usuarios: 'rol'};

function route() {
  const p = path();
  if (p === '/entrar') return {view: 'entrar'};
  if (p === '/agencia/control') return {view:'agencyControl'};
  if (/^\/agencia\/subcuenta\/\d+$/.test(p)) return {view:'agencyAccount', id: p.split('/').pop()};
  if (p === '/agencia/usuarios') return {view:'agencyTeam'};
  if (p === '/agencia/actividad') return {view:'agencyActivity'};
  if (p === '/agencia/consumos') return {view:'agencyConsumos'};
  if (p === '/agencia/consolidado') return {view:'agencyConsolidado'}; // 2.18.0
  if (p === '/agencia/accesos') return {view:'agencyAccesos'}; // 2.18.15
  if (p === '/agencia/errores') return {view:'agencyErrores'}; // 2.19.0
  if (p === '/agencia/textos') return {view:'agencyTexts'};
  if (p === '/agencia/estudio-ia') return {view:'agencyStudio'};
  if (p === '/perfil') return {view:'perfil'};
  if (p === '/agencia') return {view: 'agencia'};
  for (const id of Object.keys(MODS)) if (p === MODS[id].path) return {view: MODS[id].view, mod: id};
  if (p === '/tablero') return {view: 'ag_dashboard', mod: 'comercial'};
  if (p === '/facturacion') return {view: 'tc_facturas', mod: 'facturacion'}; // 2.11.0: Facturación pasó a llamarse Cobros
  if (p === '/personas') return {view: 'usuarios', mod: 'usuarios'};
  if (p === '/conexiones' || p === '/consumos') return {view: 'ag_settings', mod: 'conexiones'};
  if (p === '/contratos/nuevo') return {view: 'nuevo', mod: 'convenios'};
  let m = p.match(/^\/contratos\/([a-f0-9]{24})$/); if (m) return {view: 'detalle', mod: 'convenios', uid: m[1]};
  m = p.match(/^\/contactos\/([A-Za-z0-9_-]{1,80})$/); // 2.34.0 · el aviso de un lead abre su ficha
  if (m) return {view: MODS.contactos.view, mod: 'contactos', contact: m[1]};
  m = p.match(/^\/conversations\/([A-Za-z0-9_-]{1,80})$/);
  if (m) return {view: 'ag_inbox', mod: 'bandeja', conversation: m[1]};
  m = p.match(/^\/modulos\/([a-z-]{2,30})$/);
  if (m) { const g = Object.keys(GRUPOS).find(k => GRUPOS[k].slug === m[1]); if (g === 'general') return homeRoute(); /* 2.12.14 · M2: General no tiene submódulos propios: va al Inicio */ if (g) return {view: 'grupo', mod: 'centro', grupo: g}; }
  if (p === '/') return homeRoute();
  return {...homeRoute(), unknown: true};
}

/* =====================================================================================
   Componentes (los del v3)
   ===================================================================================== */
/* Esqueleto común de la agencia (2.1.9): cabecera de sección con icono, título y una línea de ayuda. */
const secH = (ic, titulo, desc = '', acts = '') => `<header class="pf-sec-h"><span class="pf-sec-ic" aria-hidden="true">${icon(ic)}</span><div class="pf-sec-tx"><h2>${titulo}</h2>${desc ? `<p>${desc}</p>` : ''}</div>${acts ? `<div class="pf-sec-acts">${acts}</div>` : ''}</header>`;
/* 2.10.1 · Pedido del usuario: si el texto pequeño de arriba dice lo mismo que el título («Gestión comercial» / «Gestión Comercial»), no se repite. */
const headMismo = (a, b) => { const t = x => String(x ?? '').replace(/<[^>]*>/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); return !!t(a) && t(a) === t(b); };
const head = (eyebrow, title, lede = '', acts = '') => `<div class="mod-h"><div>${headMismo(eyebrow, title) ? '' : `<p class="t-label">${eyebrow}</p>`}<h1 class="t-module">${title}</h1>${lede ? `<p class="lede">${lede}</p>` : ''}</div>${acts ? `<div class="acts">${acts}</div>` : ''}</div>`;
const panel = (title, sub, body, extra = '', cls = '') => `<section class="panel ${cls}"><div class="panel-h"><div><h2 class="t-panel">${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${extra}</div>${body}</section>`;
const metric = (l, v, f = '', {filter, on, cls = ''} = {}) => filter !== undefined
  ? `<button type="button" class="micro ${on ? 'is-on' : ''} ${cls}" data-filter="${esc(filter)}" aria-pressed="${!!on}"><h3>${l}</h3><p class="t-metric" style="margin:0">${v}</p>${f ? `<span class="f">${f}</span>` : ''}</button>`
  : `<div class="micro ${cls}"><h3>${l}</h3><p class="t-metric" style="margin:0">${v}</p>${f ? `<span class="f">${f}</span>` : ''}</div>`;
function seg(key, options, value, label, cls = '') {
  return `<div class="seg ${cls}" role="radiogroup" aria-label="${esc(label)}" data-seg="${key}"><span class="seg-thumb"></span>${options.map(([v, l, n]) => `<button type="button" class="seg-b ${String(v) === String(value) ? 'is-on' : ''}" role="radio" aria-checked="${String(v) === String(value)}" data-v="${esc(v)}">${l}${n != null ? ` <span class="n">${int(n)}</span>` : ''}</button>`).join('')}</div>`;
}
function placeThumbs(root = document, animate = false) {
  $$('.seg', root).forEach(s => {
    const on = s.querySelector('.seg-b.is-on'), th = s.querySelector('.seg-thumb'); if (!th) return;
    if (!on || !on.offsetWidth) { th.style.opacity = 0; return; }
    if (!animate) th.style.transition = 'none';
    th.style.opacity = 1; th.style.width = on.offsetWidth + 'px'; th.style.transform = `translateX(${on.offsetLeft}px)`;
    if (!animate) { void th.offsetWidth; th.style.transition = ''; }
  });
}
function table(cols, rows, {sortKey, sortDir, rowHref, empty, foot} = {}) {
  const th = cols.map(c => `<th class="${c.n ? 'n' : ''}" ${c.sort ? `aria-sort="${sortKey === c.k ? (sortDir > 0 ? 'ascending' : 'descending') : 'none'}"` : ''}>${c.sort ? `<button type="button" data-sort="${c.k}">${esc(c.l)}${sortKey === c.k ? (sortDir > 0 ? ' ↑' : ' ↓') : ''}</button>` : esc(c.l)}</th>`).join('');
  const body = rows.length ? rows.map(r => `<tr${rowHref ? ` data-href="${esc(rowHref(r))}" tabindex="0"` : ''}>${cols.map(c => `<td class="${c.n ? 'n' : ''} ${c.cls || ''}">${c.f ? c.f(r[c.k], r) : esc(r[c.k] ?? '—')}</td>`).join('')}</tr>`).join('')
    : `<tr><td colspan="${cols.length}" class="empty">${empty || '<b>No hay registros con estos filtros</b>Prueba con otra búsqueda o quita los filtros.<br><button class="btn btn-sm" type="button" data-clear>Quitar filtros</button>'}</td></tr>`;
  return `<div class="tw full"><table><thead><tr>${th}</tr></thead><tbody>${body}</tbody>${foot || ''}</table></div>`;
}
function sortRows(rows, st) { if (!st.sk) return rows; const k = st.sk, d = st.sd; return [...rows].sort((a, b) => { const x = a[k] ?? '', y = b[k] ?? ''; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es')) * d; }); }
function pager(st, total, per) { const pages = Math.max(1, Math.ceil(total / per)); st.p = Math.min(st.p, pages - 1); return pages < 2 ? `<div class="pager"><span>${int(total)} registro${total === 1 ? '' : 's'}</span></div>` : `<div class="pager"><span>${int(total)} registros · página ${st.p + 1} de ${pages}</span><div><button class="btn btn-sm" data-page="-1" ${st.p ? '' : 'disabled'}>Anterior</button><button class="btn btn-sm" data-page="1" ${st.p >= pages - 1 ? 'disabled' : ''}>Siguiente</button></div></div>`; }
const searchFld = (val, ph, key = 'q') => `<label class="fld grow">Buscar<span class="search-in">${icon('search')}<input type="search" data-f="${key}" value="${esc(val)}" placeholder="${esc(ph)}" autocomplete="off" enterkeyhint="search"></span></label>`;
const loading = (title = '') => `<span data-placeholder hidden></span>${title ? head(title, '<span class="sk w40" style="height:30px"></span>') : ''}<div class="grid g4">${'<div class="micro"><span class="sk w60"></span><span class="sk big"></span></div>'.repeat(4)}</div><div class="panel mt"><span class="sk w40"></span><span class="sk w80"></span><span class="sk w60"></span><span class="sk w80"></span></div>`;
const failed = (msg) => `<span data-placeholder data-final hidden></span><div class="panel"><p class="empty"><b>No se pudo cargar</b>${esc(msg)}<br><button class="btn btn-sm" type="button" data-retry>Intentar de nuevo</button></p></div>`;
const noAccess = () => `<span data-placeholder data-final hidden></span><section class="panel"><p class="empty"><b>${esc(MODS[R.mod]?.name || 'Módulo')} · Acceso restringido</b>Tu acceso no incluye esta pantalla en ${esc(ws?.name() || 'esta subcuenta')}. Si la necesitas, pídela a la administración.<br><a class="btn btn-cta" href="${href(homePath())}">${icon('home')}Volver al inicio</a><button class="btn" type="button" data-open-modules>${icon('sidebar')}Ver todos los módulos</button></p></section>`;
const kv = pairs => `<dl class="kv">${pairs.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
const V = {};
function render(focus) {
  try { aplicarNombres(); } catch { /* aún no hay módulos */ }
  closeTip?.();
  R = route();
  if (SWITCHING) { topbar(); paint(loading()); return; }
  const root = document.documentElement;
  if (!ME || !AGORA_ME) { root.classList.add('is-auth'); return V.entrar.render(); }
  if (R.view === 'entrar') { go(homePath(), {replace: true}); return; }
  if (esSuperAdmin() && AGENCY_CONTEXT && !['agencia','perfil','agencyControl','agencyAccount','agencyTeam','agencyTexts','agencyStudio','agencyActivity','agencyConsumos','agencyConsolidado','agencyAccesos','agencyErrores'].includes(R.view)) { toast('Selecciona una subcuenta para abrir sus módulos.'); go('/agencia', {replace:true}); return; }
  if (R.view === 'agencia' && !esSuperAdmin()) { go(homePath(), {replace:true}); return; }
  if (R.view === 'agencia' && esSuperAdmin() && !AGENCY_CONTEXT) { resetAccountData(); AGENCY_CONTEXT = true; }
  root.classList.remove('is-auth'); $('#lg')?.remove();
  // Un enlace a una conversación concreta: la bandeja la abre al cargar.
  if (R.conversation && ws) {
    ws.pendingConversation = {id: R.conversation, explicit: false};
    history.replaceState(null, '', HASH ? location.pathname + '#/bandeja' : '/bandeja');
    R = {view: 'ag_inbox', mod: 'bandeja'};
  }
  if (R.contact && ws) {
    ws.pendingContact = R.contact;
    history.replaceState(null, '', HASH ? location.pathname + '#/contactos' : '/contactos');
    R = {view: MODS.contactos.view, mod: 'contactos'};
  }
  if (R.unknown) { toast('Esa dirección no existe. Te llevamos al inicio.'); go(homePath(), {replace:true}); return; }
  if (['agencyControl','agencyAccount','agencyTeam','agencyTexts','agencyStudio','agencyActivity','agencyConsumos','agencyConsolidado','agencyAccesos','agencyErrores'].includes(R.view) && !esSuperAdmin()) { topbar();paint(agencyRouteDenied());return; }
  topbar();
  const gen = ++GEN;
  const v = V[R.view];
  if (!v) { paint(failed('Esta pantalla no existe.')); return; }
  if (R.mod && agenciaApagado(R.mod)) { paint(moduloSinActivar()); return; }
  if (R.mod && !moduleAllowed(R.mod)) { paint(noAccess()); return; }
  if (R.mod && moduloOculto(R.mod) && !esSuperAdmin()) { paint(moduloApagado()); return; }
  try { paint(v.render(), true); } catch (err) { paint(failed('No se pudo mostrar el módulo. Vuelve a intentarlo.')); return; }
  if (v.need) {
    v.need().then(() => { if (gen === GEN && !SWITCHING) { topbar(); paint(R.mod && !moduleAllowed(R.mod) ? noAccess() : v.render()); } })
      .catch(err => { if (gen === GEN && !err.staleContext) { paint(failed(err.message || 'No se pudo cargar el módulo.')); } });
  }
  if (R.mod) anotarHistorial();
  document.title = `${R.view === 'nuevo' ? 'Nuevo convenio' : MODS[R.mod]?.name || (R.view === 'perfil' ? 'Tú' : 'Inicio')} · Ágora Digital App`;
  if (focus) $('#app').focus({preventScroll: true});
  if (focus) scrollTo({top: 0});
}
function paint(html, enter) {
  try { if (window.AgoraDiag) { window.AgoraDiag.puede = esSuperAdmin(); window.AgoraDiag.pintar(); } } catch {} // 2.19.0: el panel de ?debug=1 solo para dueños
  if (ME) notifIniciar(); // 2.20.0: campana de notificaciones
  const app = $('#app');
  // Si lo que había era un módulo de Ágora, se suelta antes de reemplazarlo: así para
  // sus relojes, sus consultas en vivo y sus escuchas, como hacía en su propia cáscara.
  disposeAgora();
  // El lienzo cálido del reporte de gestión solo se enciende en la pantalla de inicio.
  document.body.classList.toggle('nv-on', R.view === 'tc_resumen' && typeof TB !== 'undefined' && TB.estado === 'listo');
  // En la barra no cabe el periodo cuando la pantalla es estrecha: baja al lienzo.
  const per = MODS[R.mod]?.periodo ? `<div class="per-m">${periodBar()}</div>` : '';
  app.dataset.erpView = R.view;
  app.dataset.erpGroup = MODS[R.mod]?.g || R.grupo || (R.view.startsWith('agency') || R.view === 'agencia' ? 'agencia' : 'general');
  const group = MODS[R.mod]?.g;
  const mobileParent = R.view === 'grupo' ? ['/centro', 'Inicio']
    : R.view === 'agencyControl' ? ['/agencia', 'Agencia']
    : R.view.startsWith('agency') ? ['/agencia/control', AG_GOB_NOMBRE]
    : group && group !== 'general' ? ['/modulos/' + GRUPOS[group].slug, GRUPOS[group].name] : null;
  const mobileBack = mobileParent && !['nuevo', 'detalle', 'agencyAccount'].includes(R.view) && !html.includes('data-placeholder')
    ? `<nav class="erp-mobile-back" aria-label="Volver"><a href="${href(mobileParent[0])}" aria-label="Volver a ${esc(mobileParent[1])}">${icon('chevL')}Volver</a><span>${esc(mobileParent[1])}</span></nav>` : '';
  app.innerHTML = `${mobileBack}${per}<div class="${enter ? 'view-enter' : ''}">${html}</div>`;
  placeThumbs(document);
  // Agora New App: sobre «cargando», «error» o «sin acceso» no se ejecuta el código del módulo (antes, Ajustes se quedaba cargando).
  if (!app.querySelector('[data-placeholder]')) V[R.view]?.mounted?.(app);
  try { if (ME && window.AgoraTutorial) { if (window.AgoraTutorial.activo() && window.AgoraTutorial.modulo?.() !== R.mod) window.AgoraTutorial.cerrar(); /* 2.41.1: repintar el mismo módulo (cambiar de pestaña) no corta el tutorial */ window.AgoraTutorial.alPintar(R.mod, ME.id); } } catch {} // 2.21.0: tutorial la primera vez en cada módulo
  // 2.4.0 · quien solo ve «lo asignado» y no está enlazado con la cuenta no verá nada: se le dice por qué.
  if (['bandeja', 'contactos', 'oportunidades', 'comercial'].includes(R.mod) && sinEnlace()) {
    // 2.12.14 · M3: el aviso de enlace basta; se esconde el «No tienes permiso…» que la pantalla repetía debajo.
    const tapar = () => app.querySelectorAll('p, div, span, li').forEach(e => { if (!e.children.length && /^No tienes permiso para consultar esta cuenta\.?$/.test(e.textContent.trim())) e.hidden = true; });
    tapar(); new MutationObserver(tapar).observe(app, {childList: true, subtree: true});
  }
  if (['bandeja', 'contactos', 'oportunidades', 'comercial'].includes(R.mod) && sinEnlace())
    app.insertAdjacentHTML('afterbegin', `<p class="aviso-enlace" role="status">${icon('info')}<span><b>Tu usuario no está enlazado con la cuenta.</b> Por eso no ves conversaciones, contactos ni oportunidades. Pídele a quien administra tu subcuenta que te enlace en Usuarios y roles.</span></p>`);
  applyUiTexts();
  aplicarPaleta(); arpVigilar(); tgVigilar();
  try { window.AgoraWidgets?.montar(app); } catch (e) { console.warn('widgets', e); } // 2.15.0
  syncAgencyRail();
}
const sinEnlace = () => !!(conectada() && ESPACIO?.permisos?.soloAsignado && !ESPACIO?.enlace);
const repaint = () => { if (V[R.view]) { topbar(); paint(V[R.view].render()); } };
window.addEventListener('resize', () => placeThumbs(document));

/* ---------- Capas: menús, hojas, avisos (las del v3) ---------- */
let pop = null, popAnchor = null, modal = null, lastFocus = null, toastT = 0;
function closePop() { if (!pop) return; const p = pop; pop = null; popAnchor?.setAttribute('aria-expanded', 'false'); popAnchor = null; if (reduced()) p.remove(); else { p.classList.add('out'); setTimeout(() => p.remove(), 180); } }
function openPop(anchor, html, cls, {align = 'left'} = {}) {
  const same = popAnchor && popAnchor === anchor; closePop(); if (same) return null;
  const el = document.createElement('div'); el.className = 'pop ' + cls; el.innerHTML = html; $('#layer').append(el);
  const r = anchor.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
  let left = align === 'right' ? r.right - w : r.left; left = Math.max(12, Math.min(innerWidth - w - 12, left));
  let top = r.bottom + 8;
  const opensAbove = top + h > innerHeight - 12;
  if (opensAbove) top = Math.max(12, r.top - h - 8);
  el.classList.toggle('opens-above', opensAbove);
  el.style.left = left + 'px'; el.style.top = top + 'px'; el.style.setProperty('--ox', Math.max(16, (r.left + r.width / 2) - left) + 'px');
  pop = el; popAnchor = anchor; anchor.setAttribute('aria-expanded', 'true');
  return el;
}
function openModal(html, {cls = 'modal', wide} = {}) {
  closeModal(true); closePop(); lastFocus = document.activeElement;
  const s = document.createElement('div'); s.className = 'scrim';
  s.innerHTML = `<div class="${cls} ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  $('#layer').append(s); modal = s; placeThumbs(s);
  (s.querySelector('[autofocus]') || s.querySelector('input, select, button:not(.x), a'))?.focus({preventScroll: true});
  return s;
}
function closeModal(instant) { if (!modal) return; const m = modal; modal = null; if (instant || reduced()) m.remove(); else { m.classList.add('out'); setTimeout(() => m.remove(), 160); } if (!instant) lastFocus?.focus?.({preventScroll: true}); }
const modalHead = (t, sub = '') => `<div class="modal-h"><div><h2>${t}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button class="x" type="button" data-close aria-label="Cerrar">${icon('plus')}</button></div>`;
function closeAll() { closePop(); closeModal(); }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2800); }
const busy = (btn, on, label) => { if (!btn) return; if (on) { btn.dataset.l = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span class="spin" aria-hidden="true"></span>${esc(label || 'Un momento…')}`; } else { btn.disabled = false; if (btn.dataset.l) btn.innerHTML = btn.dataset.l; } };
/* 2.17.0 · Confirmación para lo que no tiene vuelta atrás: hay que resolver una operación aritmética.
   La pregunta la hace el servidor (firmada) y el servidor vuelve a comprobar la respuesta. */
async function confirmarOperacion({titulo, aviso, consecuencias = [], pedir, hacer, boton = 'Eliminar', campos = ''}) {
  let d; try { d = await pedir(); } catch (x) { toast(x.message); return; }
  const s = openModal(modalHead(esc(titulo)) + `<div class="op-conf"><p class="op-aviso">${aviso}</p>${consecuencias.length ? `<ul class="op-lista">${consecuencias.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
    ${campos}
    <label class="fld">Para confirmar, resuelve: <b class="op-preg">${esc(d.pregunta)}</b><input name="respuesta" inputmode="numeric" autocomplete="off" pattern="-?[0-9]*" maxlength="5" placeholder="Resultado"></label>
    <p class="fld-err" role="alert"></p><div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-danger" type="button" data-ok disabled>${esc(boton)}</button></div></div>`);
  const inp = s.querySelector('[name="respuesta"]'), ok = s.querySelector('[data-ok]'), err = s.querySelector('.fld-err');
  const opcion = s.querySelector('select[required]');
  (opcion || inp).focus();
  const validar = () => { ok.disabled = (opcion && !opcion.value) || !/^-?\d+$/.test(inp.value.trim()); err.textContent = ''; };
  inp.addEventListener('input', validar);
  opcion?.addEventListener('change', validar);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !ok.disabled) ok.click(); });
  ok.onclick = async () => {
    const respuesta = inp.value.trim();
    busy(ok, true, 'Procesando…');
    inp.disabled = true;
    if (opcion) opcion.disabled = true;
    try { await hacer(d.token, respuesta, s); if (modal === s) closeModal(); }
    catch (x) {
      if (modal !== s) return;
      busy(ok, false); err.textContent = x.message;
      inp.disabled = false;
      if (opcion) opcion.disabled = false;
      // una respuesta mala o vencida pide una operación nueva
      try { const n = await pedir(); d.token = n.token; d.pregunta = n.pregunta; s.querySelector('.op-preg').textContent = n.pregunta; inp.value = ''; ok.disabled = true; inp.focus(); } catch {}
    }
  };
}
function confirmModal(title, text, label, fn, danger) {
  const s = openModal(modalHead(esc(title)) + `<p style="margin:0">${text}</p><p class="fld-err" role="alert"></p><div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn ${danger ? 'btn-danger' : 'btn-cta'}" type="button" data-ok>${esc(label)}</button></div>`);
  s.querySelector('[data-ok]').onclick = async e => {
    const b = e.currentTarget; busy(b, true);
    try { await fn(); closeModal(); } catch (x) { busy(b, false); s.querySelector('.fld-err').textContent = x.message; }
  };
}
async function copy(text, msg = 'Copiado') {
  try { await navigator.clipboard.writeText(text); toast(msg); }
  catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); try { document.execCommand('copy'); toast(msg); } catch { toast('Selecciona el texto y cópialo a mano.'); } t.remove(); }
}

/* ---------- Tooltip para métricas que lo usan ---------- */
const tipEl = () => $('#tip');
function closeTip() { tipEl()?.classList.remove('on'); }

/* =====================================================================================
   Vistas
   ===================================================================================== */
const state = {
  contratos: {q: '', estado: '', p: 0, sk: 'creado_en', sd: -1},
  contactos: {tab: 'clientes', q: '', p: 0, sk: 'ultimo', sd: -1, consulta: '', resultados: null, aviso: '', buscando: false, error: ''},
  nuevo: null,
  detalle: {verPdf: true}, // 2.39.1 · la vista previa se ve abierta
  personas: {q: '', p: 0},
  registro: {q: '', tipo: '', p: 0},
  tareas: {q: '', estado: 'abiertas', resp: '', p: 0, sk: 'vence', sd: 1},
  auditoria: {q: '', modulo: '', actor: '', p: 0},
  usuarios: {q: '', rol: '', p: 0},
};
const INITIAL_VIEW_STATE = JSON.parse(JSON.stringify(state));
const erpPagina = normal => matchMedia('(max-width: 600px)').matches ? Math.min(8, normal) : normal;

/* ---------- Cuenta, tema y clave ---------- */
const ACENTOS = [['vino', 'Vino de marca', '#AD103C'], ['azul', 'Azul profundo', '#282E49'], ['oro', 'Oro', '#C9971F'], ['apple', 'Azul sistema', '#0071E3'], ['grafito', 'Grafito', '#6E6E73']];
function applyTheme() {
  const t = store.get('tema', 'auto'), dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  const root = document.documentElement;
  root.dataset.theme = dark ? 'dark' : 'light';
  const acento = store.get('acento', 'vino');
  root.dataset.accent = 'vino'; // 2.12.0: solo los colores de Ágora (el usuario quitó los colores a elegir)
  root.classList.toggle('nav-side', menuModo() === 'side' && !!ME);
  const b = $('#b-theme'); if (b) b.innerHTML = icon(dark ? 'sun' : 'moon');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#000000' : '#F5F5F7');
  try { aplicarPaleta(); } catch { /* aún no hay sesión */ }
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
function toggleTheme() { store.set('tema', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); applyTheme(); toast(document.documentElement.dataset.theme === 'dark' ? 'Tema oscuro' : 'Tema claro'); }
function openAccount(anchor = $('#b-acct')) {
  const bloqueada = ESPACIO?.bloqueado === true, puedeBloquear = esSuperAdmin();
  const opcion = (attrs, icono, rotulo, atajo = '') => `<button class="acct-op" type="button" ${attrs}>${icon(icono)}<span>${rotulo}</span>${atajo ? `<kbd>${atajo}</kbd>` : ''}</button>`;
  // 2.34.3 · Sin la fila «Sesión unificada · Activa» (pedido del usuario): el menú empieza en Apariencia.
  if (!anchor) return;
  const el = openPop(anchor, `${aparienciaHtml()}
    <div class="acct-ops">
      ${opcion(`data-ir="${href('/perfil')}"`, 'user', 'Perfil de cuenta')}
      ${opcion(`data-ir="${href(homePath())}"`, 'home', 'Ir al inicio')}
      ${esSuperAdmin() && !AGENCY_CONTEXT ? opcion('data-agency-back', 'briefcase', 'Volver a Agencia') : ''}
      ${opcion(`data-ir="${href(MODS.conexiones.path)}"`, 'gear', 'Ajustes')}
      ${ME && !esSuperAdmin() ? opcion('data-clave', 'lock', 'Cambiar mi clave') : ''}
      ${opcion('data-keys', 'keyboard', 'Atajos del teclado', '?')}
      ${ME && window.PublicKeyCredential ? opcion('data-biometria', 'finger', 'Acceso biométrico') : ''}
      ${ME ? opcion('data-push', 'bell', 'Avisos en este equipo') : ''}
      ${!instalada() ? opcion('data-instalar', 'download', 'Instalar Ágora en este equipo') : ''}
      ${ME ? opcion('data-reportar', 'warn', 'Reportar un problema') : ''}
    </div>
    ${ESPACIO ? `<div class="acct-est">
      <h4>Estado del espacio</h4>
      <div class="est-h"><span class="lt ${bloqueada ? 'lt-bad' : 'lt-ok'}"><i aria-hidden="true"></i>${bloqueada ? 'Bloqueada' : 'Activa'}</span></div>
      <p>${bloqueada
        ? 'El equipo ve la pantalla de mantenimiento. Quien administra sigue entrando con normalidad.'
        : 'El equipo entra con normalidad. Al bloquearla, solo quien administra sigue trabajando.'}</p>
      ${puedeBloquear ? `<button class="btn btn-sm ${bloqueada ? 'btn-cta' : 'btn-danger'}" type="button" data-bloqueo>${icon(bloqueada ? 'unlock' : 'lock')}${bloqueada ? 'Reabrir el espacio' : 'Bloquear el espacio'}</button>` : '<p class="src">Solo quien administra lo cambia.</p>'}
    </div>` : ''}
    <div class="acct-ft"><button class="acct-op acct-out" type="button" data-logout>${icon('logout')}<span>Cerrar sesión</span></button></div>`, 'acct', {align: 'right'});
  if (!el) return;
  placeThumbs(el);
  aparienciaMounted(el);
  el.querySelector('[data-agency-back]')?.addEventListener('click', volverAgencia);
  el.querySelector('[data-reportar]')?.addEventListener('click', () => { closePop(); reportarProblema(); });
  el.querySelector('[data-instalar]')?.addEventListener('click', () => { closePop(); instalar(); }); // 2.32.0
  el.querySelector('[data-biometria]')?.addEventListener('click', () => { closePop(); bioVentana(); }); // 2.32.0
  el.querySelector('[data-push]')?.addEventListener('click', () => { closePop(); pushVentana(); }); // 2.34.0
  el.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', e => { closePop(); go(e.currentTarget.dataset.ir.replace(/^#/, '')); }));
  const bl = el.querySelector('[data-bloqueo]');
  if (bl) bl.onclick = async e => {
    const b = e.currentTarget; busy(b, true, 'Guardando…');
    try {
      await agoraApi('admin/maintenance', {method: 'POST', body: {on: !bloqueada}});
      ESPACIO = {...(ESPACIO || {}), bloqueado: !bloqueada};
      closePop(); topbar(); toast(bloqueada ? 'El espacio quedó abierto.' : 'El espacio quedó bloqueado.');
    } catch (x) { busy(b, false); toast(x.message); }
  };
}
function aparienciaHtml() {
  const tema = store.get('tema', 'auto'), menu = menuModo(), acento = store.get('acento', 'vino');
  const vista = (v, rotulo, ico) => `<button type="button" class="ap-theme ${tema === v ? 'is-on' : ''}" data-tema="${v}" role="radio" aria-checked="${tema === v}"><span class="ap-prev ap-prev-${v}" aria-hidden="true"><i></i><b></b></span><span class="ap-l">${icon(ico)}${rotulo}</span></button>`;
  return `<section class="ap" aria-label="Apariencia"><h4>Apariencia</h4>
    <div class="ap-themes" role="radiogroup" aria-label="Tema">${vista('auto', 'Automático', 'auto')}${vista('light', 'Claro', 'sun')}${vista('dark', 'Oscuro', 'moon')}</div>
    <label class="ap-fijar"><span class="ap-fijar-t">${icon('sidebar')}<span>Fijar menú lateral<small>${menu === 'side' ? 'Los módulos quedan a la izquierda.' : 'Los módulos se abren desde el botón Inicio.'}</small></span></span><span class="pz-sw"><input type="checkbox" role="switch" data-menu-lateral ${menu === 'side' ? 'checked' : ''}><i aria-hidden="true"></i></span></label>
</section>`;
}
function aparienciaMounted(el) {
  /* 2.41.1 · «Fijar menú lateral» vive aquí, en el menú de Usuario (pedido del usuario). Sin fijar: menú desplegable (por defecto). */
  el.querySelectorAll('[data-menu-lateral]').forEach(c => c.onchange = () => {
    store.set('menuModo', c.checked ? 'side' : 'top'); applyTheme(); topbar(); try { sideNav(); } catch {}
    const sm = c.closest('.ap-fijar')?.querySelector('small'); if (sm) sm.textContent = c.checked ? 'Los módulos quedan a la izquierda.' : 'Los módulos se abren desde el botón Inicio.';
  });
  el.querySelectorAll('[data-tema]').forEach(b => b.onclick = () => {
    store.set('tema', b.dataset.tema); applyTheme();
    el.querySelectorAll('[data-tema]').forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); });
  });
  el.querySelectorAll('[data-acento]').forEach(b => b.onclick = () => {
    store.set('acento', b.dataset.acento); applyTheme();
    el.querySelectorAll('[data-acento]').forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); });
  });
}
function claveModal() {
  const s = openModal(modalHead('Cambiar mi clave', 'Al cambiarla se cierran tus otras sesiones.') + `<form class="form" novalidate><label class="fld">Clave actual<input name="a" type="password" autocomplete="current-password" autofocus></label><label class="fld">Clave nueva (mínimo 12 caracteres)<input name="b" type="password" autocomplete="new-password"></label><label class="fld">Repite la clave nueva<input name="c" type="password" autocomplete="new-password"></label><p class="fld-err" role="alert"></p><div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Cambiar clave</button></div></form>`);
  const f = s.querySelector('form');
  f.onsubmit = async e => {
    e.preventDefault(); const err = f.querySelector('.fld-err');
    if (f.b.value.length < 12) { err.textContent = 'La clave nueva debe tener al menos 12 caracteres.'; return; }
    if (f.b.value !== f.c.value) { err.textContent = 'Las claves nuevas no coinciden.'; return; }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Cambiando…');
    try { await api('clave', {method: 'POST', body: {clave_actual: f.a.value, clave_nueva: f.b.value}}); closeModal(); ME=null; AGORA_ME=null; go('/entrar'); toast('Clave cambiada. Inicia sesión de nuevo.'); } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
function keysModal() {
  const mods = ALL().slice(0, 10);
  openModal(modalHead('Atajos de teclado', 'Funcionan cuando no estás escribiendo en un campo.') + `<div class="keys"><div><h3>Ir a</h3><dl>${mods.map((id, i) => `<dt><kbd>${(i + 1) % 10}</kbd></dt><dd>${esc(MODS[id].name)}</dd>`).join('')}</dl></div>
    <div><h3>Acciones</h3><dl><dt><kbd>J</kbd></dt><dd>Preguntarle a Atenea</dd>${can('editar') ? '<dt><kbd>N</kbd></dt><dd>Nuevo convenio</dd>' : ''}<dt><kbd>/</kbd></dt><dd>Buscar en la vista</dd><dt><kbd>D</kbd></dt><dd>Tema claro u oscuro</dd><dt><kbd>Esc</kbd></dt><dd>Cerrar</dd><dt><kbd>?</kbd></dt><dd>Esta ayuda</dd></dl></div></div>`);
}

/* =====================================================================================
   La barra de arriba
   ===================================================================================== */
const LOGO_ESPACIO = () => ESPACIO?.logo
  ? `<img class="esp-logo" src="${esc(ESPACIO.logo)}" alt="${esc(ESPACIO.nombre || 'Logo del cliente')}">`
  : '';

/** La ubicación: texto plano (grupo / módulo) con su contador. 2.45.0 · Como la del colega: ya no abre el menú, eso lo hace el botón Inicio. */
function crumb() {
  /* En las pantallas de inicio (Inicio de la subcuenta y Subcuentas de la agencia) no se repite «/ Inicio»: ya lo dice el botón. */
  if (R.mod === 'centro' || R.view === 'agencia') return '';
  const m = R.grupo && GRUPOS[R.grupo] ? {...GRUPOS[R.grupo], n: null} : MODS[R.mod];
  const agNombres = {perfil: 'Tú', agencyAccount: 'Subcuenta', agencyControl: AG_GOB_NOMBRE, agencia: 'Subcuentas', agencyTeam: 'Gestión de usuarios', agencyActivity: 'Registro de actividad',
    agencyConsumos: 'Consumos', agencyConsolidado: 'Consolidado', agencyAccesos: 'Accesos con código', agencyErrores: 'Errores y reportes', agencyTexts: 'Textos del panel', agencyStudio: 'Estudio IA'};
  if (!m) { const t = agNombres[R.view]; if (!t) return ''; const sup = R.view !== 'agencia' && R.view !== 'perfil' ? `<a class="crumb crumb-g" href="${href('/agencia')}">Agencia</a><span class="crumb-sep" aria-hidden="true">/</span>` : '';
    return `${sup}<span class="crumb crumb-here" aria-current="location"><span>${esc(t)}</span></span>`; }
  const n = moduleAllowed(R.mod) && m.n ? m.n() : null;
  const g = !R.grupo && m.g && GRUPOS[m.g] && !m.fijo && norm(GRUPOS[m.g].name) !== norm(m.name) ? `<a class="crumb crumb-g" href="${href('/modulos/' + GRUPOS[m.g].slug)}">${esc(GRUPOS[m.g].name)}</a><span class="crumb-sep" aria-hidden="true">/</span>` : '';
  return `${g}<span class="crumb crumb-here" aria-current="location"><span>${esc(m.name)}</span>${n ? `<b class="nav-b" aria-label="${int(n)} pendientes">${int(n)}</b>` : ''}</span>`;
}

/** Los meses: el anterior, el de ahora y el que viene, con su estado. */
function periodBar() {
  if (!MODS[R.mod]?.periodo) return '';
  const periodo = periodoVisible(), registradas = esPeriodoVentasRegistradas();
  const meses = [mesSuma(periodo, -1), periodo, mesSuma(periodo, 1)];
  const anio = periodo.slice(0, 4), primerAnio = Number(VENTAS_DESDE.slice(0, 4));
  const ultimoAnio = Number(mesActualYM().slice(0, 4)) + 1;
  const anios = registradas ? Array.from({length: Math.max(0, ultimoAnio - primerAnio + 1)}, (_, i) => String(ultimoAnio - i)) : [];
  if (registradas && !anios.includes(anio)) anios.unshift(anio);
  const punto = ym => mesEstado(ym) === 'curso' ? '<i class="pt pt-curso" aria-hidden="true"></i>' : mesEstado(ym) === 'proximo' ? '<i class="pt pt-prox" aria-hidden="true"></i>' : '';
  const desactivado = ym => registradas && !mesVentaValido(ym) ? ' disabled' : '';
  return `<nav class="per" aria-label="Periodo">
    ${registradas
      ? `<select class="per-year" data-ventas-anio aria-label="Año de ventas">${anios.map(y => `<option value="${y}"${y === anio ? ' selected' : ''}>${y}</option>`).join('')}</select>`
      : `<button class="per-b" type="button" data-mes="${mesSuma(periodo, -12)}" title="Un año atrás" aria-label="Un año atrás">${icon('chevL')}</button>`}
    ${meses.map(ym => `<button class="per-b ${ym === periodo ? 'is-on' : ''}" type="button" data-mes="${ym}" aria-current="${ym === periodo}" aria-label="${mesNombre(ym)}"${desactivado(ym)}>${mesCorto(ym)}${registradas && ym === periodo ? ' ' + ym.slice(0, 4) : ''}${punto(ym)}</button>`).join('')}
    <button class="per-b" type="button" data-mes="${mesActualYM()}" title="Volver al mes en curso" aria-label="Mes en curso">${icon('home')}</button>
  </nav>`;
}

/** Los accesos fijos de la derecha, como en el ecosistema. */
/* El retrato de Atenea. Va embebido para que el archivo de pruebas de una sola pieza
   lo lleve consigo; en el paquete también está suelto en assets/athena.webp. */
const ATHENA_IMG = 'data:image/webp;base64,UklGRvAXAABXRUJQVlA4WAoAAAAQAAAAfwAAfwAAQUxQSIoDAAABDjra/qeRpLKrosZ4KGOeOcPM8kZT0eItZi/AnPIBmDljZmaKGKLmdul5Si6y9VvIfn//9ZcjgoEjqW24Q64hvdnwAVaKrNujx9Kx/rk7n3nzp1+23BDRpH3mznP9Y0v0SN2MYULMSKb9l936wo8rbio0bRLb3yPZDbEiTySXLrntvTXnMdhOBUXKIkKmVN6ItbYxv5peHpZ0lZy/9L4f3RDFFkV0KogwUodo7dKmw7wbUI7k0Ru+9Ls2bNMZIYyiqs0NRzukBZPLLnh41deIVoKRDVxlmwWRyZU8+6JT3Sq0UjCqqpz12133vUa2L/nLXLRijGzqSy1pWb1LnXrcaUGtCaRq29S4kBgXr111g6Q1IonGa62uypw8/yOnW1ozomoyMq+l29ztpQNXOySpRnashm5H35piJTWuQ45W3UuEV/8xfqn6F/rDKFKtjRucJg0ISZVVmlAu3T/RZhAm728rY5e7XhrXLaReLxm7FemeT7yGSGHHqtFPvYbJT6tg7jVpoEie+cy6o6QBU2Zkposvj7aG2miLucz0tJUH3aYLGpvOpDsDjTeW82FnG9oMeqXX8NlMzZyH/h4U4Qvl7zilgUzn3nFDBaDGuekMGO8o1yFUJdpUet5gWzBEkpxHm6Ju4bNyHUaVxVwmp9e5pDBIahOTnEdXiwGOCOPRSQaNj/kUKbEJifH0oFAoUE6PZ9573aGJvp7ysWnfKxr745Isfw1RmjGGjWeKocKRzWiS85FRK1hGmhHDykNrAwcISbFM4w0+RUw4Upz7RgtEobZz5fRir5iMPjHe67YwJeq9NGZc/MkNMEX0J2M2LHtFZaT1eJsvoxYbJtp7vidqx9Y63LuOXGgjeZlPcRPr8FbfgtsgzF7QbVxJ+oIsl546uA0/LR9bwZbmWF8cNKR/jW9BbrA70cWe0QJZqO2b6NKWbEGb+hldfo4OHFH/9wO/C74h/Oce/nMf/72H/97H/+7B/+7D/+7F/+7H/++B/+/D/+/9B/jvxx/3wB/3wR/3wh/3gx/3xB/3hR/3xh/3x5/3gJ/3wZ/3gp/3w5/3hJ/3xZ/3hp/3x/d7gPf7wPd7gff7gfd7wvf7gvd7g/f7g/d7xPf7hPd7hff7hfd7hvf7hvd7h/f7h497gI/7gI97gY/7QY97go/7go97Q4/7g497RI/7RI97RY/7RY97Ro/7/seMe4eP+ydWUDggQBQAALBJAJ0BKoAAgAA+PRqJQ6IhoRULnxQgA8SygGagDDZjvZRN10xfdonXHmTPlelPb7eZbzhvTNvLG9AWiTwT+8/jx+0/rT+N/Qv4T8r+VHux9Ef5L98vyn9s/bv2g/4fh7+T/vn/D9Qj8Z/l3+R/Lv0Ld8LqH+a9BH2w+p/6L8z/796e+sH4E/43uCfzj+ef6b81/Wk/uXkWeWewF/OP61/r/8D+7P+W+mD+f/6n+Y/db/te4z86/wX/Y/0H7xf5j7Bv5L/Rf9H/ff3d/wX///6/3h+0D9lfZW/W/5/3d7kzO3TJbA8Tv3WcPECVoApgc/Y9WLb9Bh+aXP8tEWuxr/3PrtUhAOkpWCr2dBprNHJi9lxKYzCrPK+GoyvGqTihBKcl5e8zikDVHicFXgFWaAp6CiX1suFw2RjBMJOKf93w+RIJi73BlGM0pPfUU/v+qbqyu8TR0yMZnvMDdtiUeSS9ljUeUfidOA32HRmms5OwYPSIoKeko+kgl1jJ5jNC7QjTePrYAle2NFmIjcivrTLkp6+Txcj1hFxOAJWPtSHDhVxa4acnr3AUZDnB1tvMETpl5HZuL/a+hSDc/n5YWV2v/Ut7BKi13Tsdyeu0f84m8ewimfN2GBp5VWflge5w2v4yFfs0h3ihtcsJTpbRt9LIJr+g75S6k6MJWR4Bw6m3ZvDrloB5Vqn3qySqPwcA3S5Pxsvxlzcux2OfyS0q9W5jpRZbmoXdrrVXy8wRMq5XuMcPbZFmldPvzuT+GAKOZbBI8/dGLAf9XpZ3IiCoHhyL/+PcIgAA/v9gHSWp52SQKhZ7kFvXWk////vtoWx/q6Df7Id9sGFSx0DHeSzifaoDaRs2Bwnh8JPVDyWmHuT0oP9NBSzhYhzD8kLaIpzyCmMJYSB4+fJIJeVz8Iav9d8c/x7qHqu3odTllCDrueOUNLz5kfqdvHu/oB8tQFTp4WL55VhLucJil7yDXuk9MY/KM3f+FzMMzViVbMjjio7LZlOqYHpy+s5XF27Dkop1l4owiFbKDax5LAXsRKdWxYokugcv9+Q/vNZzA1tlsEJR3Qjr58Qa+OmYYpqNj34vBtTNuvBUzyOyJ61g1FCYI3ENinSlIvYyBCAou1oQvbXYYQgpZsgd7kTOt38IdCXIXE3b6pqUO8NN/CZt2Rbk7o7pA17Z17b1f/ZsvWPJT5ov/A3HlZONyRNM2Szqujb9+kUEDTbQjyHUECSfCZaCSf2nQlGJwmZV0aorxOAm17rHyzzVjY7kgcMpl12hTLch353iAi2fJvg0nfYnedl4MIjI6sE0gPkz7PYsma7gAqkI+Gx4y4SH8mVxsS89pYfOqFSsuEYIIKoC5Bp7GjHiYl+L33oTTcFJjAMG+nlOFeBwfOaMFYXLbNrrPHw6prGmyff8gPP/ac+g//8b0ZfvKdU73ZHLcLSCwfzahGqgXBCf//4N8HNdwuANe5usvxllf5LFwsxwNJWGayDwo6TZ0EuEkczTCvJV11L4wheJNYjkHqyK7cOmAIqCiv8lBDSV2PhQzMwMW1f5UBfpRrKlCDPcJHY3WlqXaJLfWsNmag/pU3JT4xwg7azKLRtz+O0NGF4lXHHnBt8fJDb0raHc3Jiyb69nmR9dgOfIk1DRiAY/hJnOY7BULdJX7tui53BpMD7emeYHv2tJ88R2nmmYnkvamDTqe1Kvs25RYeGpFHt2GyVY/sZD1Y74MZh2bUGGb6d7/W+DCJuO5QmvtN8YUvOG1rQvirM/CbRtCSfkU6PFrfpprgj0yN+IvKY/6+9eBejpH9JE+9JrFq9P1z+/xPzD337TBX9TusS0b+HrCM9IMMOj+MllAR0IHDA9Ie3lUR4Fjmm/BtaVnxNU041yALYTGBeTgfukwQiZ3z7+20GNbiI9tbwb4lf1iwQOu01mWQpNQah4j1Lwbmw1+KzDV1xjnn5iUAO+6vyCIud2xSfS8Kn2zO6IN0QnIqPeSr6/k9vDdA9OAWaQBa8cKNbXjJyLBnuyVdvJ1/yW59gsugGPGAAideSDJ1NkHfvAdrDirMIp1h2l/V3Xh9gMP+jAkwhxcMaK2OfIe8egqkwlAt+fcYgj1Jau9cph7fHeM9fS+UJpKMNPH6pkiS+Dd/YORD00mlgpP5wNVr5CQRyg3p1WhCUJSZCnu/lOwnx0cuAtpJzAQ4+b9wG2yjA+NZZfSjrjpu/1ZboJcRU9ktXQfVCT0KbfY6LQmLyd08kw8odWIc6n9tkQ+9RCBfmJcC3xJMq3vgVfbQt6ehFEmtio7fmnztaIXySxbElzy8432BV2um+v9hvaHRv0OG6sLOKmygjhD9z/o7MdgnLCzAZRaPc57PfysUXO+j90YUDpg0/xCvzarpRTYFIXBO8rrf6bMM1sH7/saHn+o3hZi+qEx/WyTRHwFn3qIrFxPvW8M3xM4PxmWfLv77OLjd4L4vQ/YiYGP01kZA92iHf0Hwev1I815T3zz1lNhBEsJ5HLnCXq2LrY29P0k4zZEiWGzLum0m3cU5mwbtyZ7TyY8wyDdD8JN132p5Z4Z1EvDTWya7DJR0GKA11Trm/9INFCUr6ukzMK1D+6EVywWphv4FzJyQVwRj0dC5/UqfZBoKMNz5jaHx/KELDzestKv5cESSDpriPAgzYcMMriBkxc1fujG/7J6ucSdCw+hs2jIgPhQI0bcyTmLYcZ1jYTrBk6+d/RFsg8YV8Uh5xUDQRAVRZDZdC6zJLMFZIhBX3qEyoWuq16d4Ktgyb6g/iuxtRfZtGga3pNPijbCOi+qtvyOWeUMwGJeQideT+fDaj2s5udkmMHoaev8xTOoEe2UvG0LaVGSGASOMQQ1L+Gx2njVVHoz+up1MyZcnKD5CdsLAIZzSi/V7aPhQyCtr8lA4ZAgDTibPnWEJLJr2jDekjZxOMSxDTmV5KLXSkt7KaIMu7UhC3SgfufyaMVq8/cpZSiJHdLxJWyyC4eydTqsQWFiLFVlh0xuCwxk3zCQILA9uD+JyBvcxjsh5taZ1K51UxqoB3rXD1paSmDpWNMfZIld3r/rZD538WS+obe4QrCf+WtMEyLHs7cv47vtV2+5NyZnO1JzMiAaOPnc1PmZYHnwgM3W8DSHZiffsaG+eTtR8B0OHjX76bcPfU1D97WfI7LzlRfssbUv50mb/sangxM3jlru2hhmRgMsgCSV6j9Ui+CusS4QhWLgzqhRUkRmmdqJHFdelr832WiSCboJXFFLgR0L0jD24E49QwnLw8DdQMN6l/m75k9m9AU2pTEQNE+cPt0uEyo8coFUiVVTU6ETn09+5gwc/TDRvh29wNidcztWGstXA6lulLY86wzBbI8cYoJs2o/KrxsVkXJC6oPjBXz3wjmLgOA8sS8Vq3LDz0vkJkM3bttgpwxM/mJVAH/PZB3TJA0mAYENpuHPbYdffwd8fNSrUj1ObukhM5U6KWDc1ZKIDSLBFWTs5boSVjjH+G41Zjqx64AGoInIMlDTnHOGKZ6QLCM1KgP2OIwGJGKCoEr2nuSAXT/XMgxZVmMCb7ScEKB2bgSI0GkzcQq8D88WN6xHsaLxkkUt4KEGRJAj4+nep3v8mXWv749v9nRQwugdhb8CbZT+w2q6AFflXphTCF3eOPiwg+BY3aC1pI1S36zJ1vi/gj/3v98y3UjJAcnD9f4gjE3KoCx5WRH8EaeuHNcOfV5IaQLsreGh2XCu+GU7WWLJntAqJh4fKo72Ec8/gXlrlAtBkWVs1n90urjsXV8r5/pdx0WvXyARZ3ml4efpk3K4rT1t0yyEjsK21gHIi3+l9YPd8Q8r6rtDliA4Qgy8LEDDFyewN/FPoQoA8ZazUfofjNZJTnm2+A/SahNUgD5wN9tIiokWwHSy78gXecTTU4JRrvqQ4Rml4K7oOmWYIiu+QrRE8LZfarsoEkXNF6yx/0t9Hmzfz5ScJSMbBSUEzBr8rTjaEcZESvv6y0VQwze/CxLc59UjIWzwHR9AkF5rrf4ISvpx4cQIx+Qan2Wha2+piYjY0CbilFv5eRHiBjxDOcchWrXrppYaH2+yOcid21km+WY3ZynV/yZ+mqdcdblI+BNSMLKBHFDDmyN3zNtJGUxPUxBc945sEScua+T2BZFfWHv6D6sH6cCB/rk3cIqunwGa15OSRAfz1qCv7+9iCHKoP2glH2yU8MsEYdP350EWYrrYLE197PYS8Epvihfg6qWauAkI1dwsjQlK5i7A4i0z3UuPgjKMV4Drve8EOk19V2/5niASekCQ/4Ww2evd6jnHLNcHZcWEt8KMKlSmmG9NnNti7n7iE9GyiYQrFOAMb9PK9D32Q5xMthb+BT+WS8SHxHVbDyq2R4zfVmUsB3COHTEj10ea2a2jmyQ5rlFg/6PycGU+w+QkTZb0eK+tng3udwG5hpdShjhonTJCpyOkK6TV+SPNHd9NURaAAhcQS+Zs9dcI8apD3i4PEfQCyDZL9al5AHS4RixdQB0CLRabtyo7QeSMW18atl1mnr7MnyEnlcGyD27NdWFHnt4S3zVUUHrdYnd0ZrlQ86xpy8aZft5Y3zj6M0EnJ5Rpp29eEH+C9uF6Ct0xasuew9m+dE04/CqmFcaPVh5tWHHSwTK5Yog4TrI3DXV/BZH7nau+FpFK+dhtrZmKfpJzkYDkyAJsy0hplSgd8b7UdYn9uQ27ssrBc/T3fRdaQYWF3tozqoYUdEapQrw/BVoJbN0V7L82cUKVKqhuIMShlh7foL0vfvt69xSXRDV8JxsTE4T9vYjI2mVYjE7ffiji+h1Jc9elMuOHw2mzAeKLiQdLOna/klYH4Kb+QLCWeR66IuPGklyg3ae/2w8qywUj49HFKWjS4oZtlzxdPvNPa7h7s+b6MVSLpsn6IA6GR5ETYg8MwSOnAm/9XB90PYx44aqk9C3l5xUax+l8Wia4DYDImKEqDDP0Nt9OrlB8eFVrf8dJFSPo/PpQe0+0HIUoUO6BSBFWNoQlIRcGZNJRJxNA4KXZOTqkXd+yEbMGcASrg/5gPm2W+sm/ESkL+gXMck0lZ/tduX5RPXc6WX1lRh/HiicyXQT/SpSi/OW2ij0cAdI/7yBURjhGtJT1MX/34tw7XpX/hPTXiK+ApTLi7juzObbtmKR6C5pzp0qU+AENuvxj5w5RzHZ1/pTABwVNnQb/EAeGdrof/MHkxGHzA/XmJ257/n93JZY2jhOpE2/2RXKU8uLFzRPBRLfFP/q9JKNOiqiSco0AkKtBvtb68EwB4E/fVbHIHAYsBXxGizw0lQA+m3YqxLQ0wx0y/wA6mfa9+oPZRZg9qFno9jQfRZzUzlADMTHafYjVXn//vJPgCYFNN1VaS7LaVKTjXqj9jUJFLqcWTz0+o1e0PLGqU706QnmWIVqOLKJiN8pCIlzR3Xh+1GOJWh7XHLTyln6nZmvL6t6se+Z+r8TP4FwoHUdHeNfgctrHAnZioOU5rDJCqzdhYSTP7Dsxpeo0kkEsRyL6+2j+8yovKvlfPysCzgn9Bpue9E+f2ifiFt+VgyJmapdKODCWcxBPF2UK0KRawYAX//+Jr7WE3quIMMCQau6eShUqC/WYMzNp2GCH9uSFqAZcHY81fj1OfuWjXYyFkuDZuZUufwD5FFn1eN0BmYCqsrUcCaBJHwW+ljmET1lM4nGd4gU6GAwDKERPmbeaX3AiI4xj/EREG6+5mAigvp+Apuf7Srf9p8TM1J3deD6cdynNWfkYaV7KmyckN9TsWAFA68ltHR1sfe1+8dgRsEDKEnEHZ7JFqjGtTF+C0UocIZJuLDmcaUOw7uRtATy9TFBFaTcB7iSXlf4Yy7lvlaRm1OyDwuUJoAh77plL9GenqDOPw+FgSkrKFJYv9KyYPeyqUYGpH5Gd+Nn3mpRUG0AbED99VoazLs8K5kVlAYYjm1Yjta3myQWXVAQR5vhqhvfLG6jCiVpgPAETn4A40W7/SdC+bvpTT/X0RLs6RsLRJMRGnUEksHcTORB9fqGRAXOL0a4stCG2MuGT5eTqWjwkuvTB/vxqt4PpOq3l9rLScUWTVJWSEnWo6DqRy++jRpkX7BnDyAIz8MVyegD5HLj6OzErM4M4AZxNy9m5QcetI4hP68Jr9t1OcBfQrg6KPU6Sy9lOfFlACJRsyYdKcKzw9OwPn606Ny0MgmZwW/9UEp+Fckf0YshjX60lcovXoAXHxjb1quuqVboFzvlyyYBq/+u+grO6MFan1DMGXXitWEo2DZ1djfbwE99eKBODtLDXvGIfgw4iLo/5oqFhNHcoQpK6h/su0R2sTSrHP21gEL57PraL8s7lOHY/FSnAQs/n27AQnAmA6MpRpPJkDs7PU579m2b4HKDB3mYrik7EUeLhtsVHUHPdO3xZy3EkCFnuKkZgSowL1vowOpZWAs1Kml8spvCu2wt8dmiZUKBpb09Ej2J2Hbmc07gM4uYFCnw5GTHD1084KduI8ix1ndPiePoeMeEKy4XH6uir2y0+MRZlmH+b/D4NC+EPF/ETOz54rjnoI/eEF/mQvyZelQY8GfslayySkFvkLmT3RuCfY2VkWbX2ODjmi8wmUc/TpOwmJ9X+bIAhCLJj358/F85voLRGCjGUNbchRGHw1hc6wbCkQHYeWhnNMkejqJfc4xgM1Ca4Z6QkM85YY8KTDTZLAKKSlB4CEHHJ7h+Dy2XPXAs73TCmyKGj6VuqsEEj1OvlkQ6Hr0WZ1LovUAiqUwsgjuqnzRXm+9vX0U2eCyQakk8gU72UzDkiicYvhmXtceK7c80Q906Tp8/ebrlMmuEj0rNGYuH/wJi9bQz/sVaLs5trInQHzOdRPzY/ZpwWoM0j94sjRMiEEy4L6iC1mYDzqK64ROFgkcUb+h3m7/owFfeXfTcXFdEMNBsvDEZlXGlCeUoAAFv/9RvAAAAAA==';
const athenaAvatar = (cls = '') => `<img class="ath-av ${cls}" src="${ATHENA_IMG}" alt="" width="28" height="28">`;

function rightCluster() {
  /* 2.45.0 · El tema (claro u oscuro) vive solo en el menú de Usuario → Apariencia; «Inicio» ya es el botón de la izquierda. */
  const bloqueada = ESPACIO?.bloqueado === true;
  return `
    <button class="tb-ic" id="b-hist" type="button" aria-haspopup="true" aria-expanded="false" title="Historial de lo que has visto">${icon('history')}</button>
    ${ME ? `<button class="tb-ic tb-notif" id="b-notif" type="button" aria-haspopup="true" aria-expanded="false" title="Notificaciones" aria-label="Notificaciones${NOTIF.n ? `, ${NOTIF.n} sin leer` : ''}">${icon('bell')}<span class="notif-n" ${NOTIF.n ? '' : 'hidden'}>${NOTIF.n > 99 ? '99+' : NOTIF.n}</span></button>` : ''}
    <button class="tb-ath" id="b-ath" type="button" aria-expanded="false" aria-controls="athena-options" title="Atenea y ayuda" aria-label="Atenea y ayuda">${athenaAvatar()}<span>Atenea</span></button>
    ${ME ? `<button class="tb-you${bloqueada ? ' is-off' : ''}" id="b-acct" type="button" aria-expanded="false" title="Tu perfil y opciones">Tú</button>` : ''}`;
}

const quienSoy = () => ME ? ME.nombre : (AGORA_ME?.user?.email || '');

function topbar() {
  try { aplicarNombres(); } catch { /* aún no hay módulos */ }
  /* 2.45.0 · Botón Inicio (menú del colega, como el de Windows 11) y la ubicación en texto plano. */
  $('#tb').innerHTML = `<a class="brand" href="${href(homePath())}" title="Ir al inicio" aria-label="Ágora Digital App, ir al inicio">${LOGO}<small>Digital App</small></a>
    ${ME || AGORA_ME ? `<button class="tb-start" id="b-start" type="button" aria-haspopup="dialog" aria-expanded="${!!window.AgoraMenuInicio?.abiertoDesde('#b-start')}" aria-controls="mi-panel" title="Abrir el menú Inicio">${icon('inicio')}<span>Inicio</span></button>` : ''}
    ${(() => { const c = crumb(); return c ? `<span class="crumb-sep" aria-hidden="true">/</span>${c}` : ''; })()}
    ${''/* 2.1.11: la barra superior solo lleva la marca Ágora; el logo del cliente vive en su Inicio. */}
    <div class="tb-mid">${periodBar()}</div>
    <div class="tb-r">${rightCluster()}</div>`;
  // La barra móvil muestra los accesos habilitados y conserva el menú de módulos en «Más».
  const cur = k => R?.mod === k ? ' aria-current="page"' : '';
  const nombreTab = {bandeja: 'Conversaciones', ventas: 'Ventas'};
  const agency = esSuperAdmin() && (AGENCY_CONTEXT || path().startsWith('/agencia'));
  const tabs = agency ? [
    `<a href="${href('/agencia')}"${['agencia', 'agencyAccount'].includes(R.view) ? ' aria-current="page"' : ''}>${icon('users')}Subcuentas</a>`,
    `<a href="${href('/agencia/actividad')}"${R.view === 'agencyActivity' ? ' aria-current="page"' : ''}>${icon('shield')}Actividad</a>`,
  ] : [`<a href="${href(homePath())}"${cur(homeMod())}>${icon('inicio')}Inicio</a>`,
    ...['bandeja', 'ventas'].filter(k => MODS[k] && moduleAllowed(k)).map(k => { let n = 0; try { n = +(MODS[k].n?.() || 0); } catch {}
      return `<a href="${href(MODS[k].path)}"${cur(k)} class="tab-mod">${icon(MODS[k].icon)}${nombreTab[k]}${n ? `<b class="tab-n" aria-label="${n} ${k === 'bandeja' ? 'mensajes sin leer' : 'pendientes'}">${n > 99 ? '99+' : n}</b>` : ''}</a>`; })];
  const more = `<button type="button" data-open-modules aria-haspopup="dialog" aria-expanded="${!!window.AgoraMenuInicio?.abiertoDesde('[data-open-modules]')}" aria-controls="mi-panel">${icon('menu')}${agency ? 'Menú' : 'Más'}</button>`;
  if (agency) tabs.push(more);
  tabs.push(`<a data-nav-profile aria-label="Tú" href="${href('/perfil')}"${R.view === 'perfil' ? ' aria-current="page"' : ''}>${personalAvatar()}Tú</a>`);
  if (!agency) tabs.push(more);
  $('#tabbar').style.setProperty('--tabs', tabs.length);
  $('#tabbar').innerHTML = tabs.join('');
  $('#navigation-context')?.remove();
  sideNav();
  const abiertas = [
    ME ? (ROLES_SISTEMA?.[ME.rol]?.l || ROLES[ME.rol]?.l || 'Tu cuenta') : '',
  ].filter(Boolean);
  $('#foot').textContent = abiertas.join('   ·   ') || 'Sin sesión';
}

/* ---------- Barra lateral opcional (Cuenta → Apariencia → Menú de módulos) ---------- */
/* Barra lateral de la subcuenta: Inicio fijo arriba y los 6 módulos principales en
   acordeón. Solo un módulo abierto a la vez; al entrar se abre el que contiene la
   pantalla actual. El grupo abierto sobrevive al repintado (SIDE_ABIERTO). */
let SIDE_ABIERTO = null;
function sideNav() {
  const root = document.documentElement, side = $('#side');
  root.classList.toggle('nav-side', menuModo() === 'side' && !!ME);
  const visible = root.classList.contains('nav-side') && !!MODS[R.mod] && R.view !== 'agencia';
  root.classList.toggle('side-closed', !visible);
  if (!side) return;
  if (!visible) { side.innerHTML = ''; side.hidden = true; return; }
  side.hidden = false;
  const grupos = gruposMenu();
  const actual = R.grupo || (MODS[R.mod]?.fijo ? null : MODS[R.mod]?.g), lugar = R.grupo ? 'g:' + R.grupo : R.mod;
  if (SIDE_ABIERTO === null || (actual && side.dataset.mod !== lugar)) SIDE_ABIERTO = actual || (SIDE_ABIERTO ?? '');
  side.dataset.mod = lugar;
  const item = id => {
    const m = MODS[id], allowed = moduleAllowed(id), n = allowed ? m.n?.() : null;
    const on = id === modMenu() && !R.grupo;
    return `<a class="mdm-i ${on ? 'is-on' : ''}" href="${href(m.path)}" ${on ? 'aria-current="page"' : ''}><span class="mdm-ic" style="--c:${m.c}">${icon(m.icon)}</span><span class="tx"><b>${esc(m.name)}</b>${!allowed ? '<small>Acceso restringido</small>' : ''}</span>${n ? `<b class="nav-b">${int(n)}</b>` : ''}</a>`;
  };
  const home = MODS.centro && moduleAllowed('centro') ? `<nav class="side-home" aria-label="Inicio">${item('centro')}</nav>` : '';
  side.innerHTML = home + `<nav class="side-acc" aria-label="Módulos">${grupos.map(([g, ids]) => {
    const open = SIDE_ABIERTO === g, tiene = ids.includes(modMenu());
    const badge = ids.reduce((t, id) => t + (moduleAllowed(id) ? Number(MODS[id].n?.() || 0) : 0), 0);
    return `<section class="acc-g ${open ? 'is-open' : ''} ${tiene ? 'has-current' : ''}">
      <h2 class="acc-h"><a class="acc-b ${R.grupo === g ? 'is-on' : ''}" href="${href('/modulos/' + GRUPOS[g].slug)}" ${R.grupo === g ? 'aria-current="page"' : ''}>
        <span class="mdm-ic" style="--c:${GRUPOS[g].c}">${icon(GRUPOS[g].icon)}</span><span class="acc-t">${esc(GRUPOS[g].name)}</span>${badge ? `<b class="nav-b" aria-label="${int(badge)} pendientes">${int(badge)}</b>` : ''}</a><button type="button" class="acc-tg" id="acc-b-${g}" aria-expanded="${open}" aria-controls="acc-p-${g}" data-acc="${g}" aria-label="${open ? 'Plegar' : 'Desplegar'} ${esc(GRUPOS[g].name)} (${ids.length} submódulos)"><span class="acc-n" aria-hidden="true">${ids.length}</span><span class="acc-chev" aria-hidden="true">${icon('chev')}</span></button></h2>
      <div class="acc-p" id="acc-p-${g}" role="region" aria-labelledby="acc-b-${g}" ${open ? '' : 'inert'}><div class="acc-in">${ids.map(item).join('')}</div></div>
    </section>`;
  }).join('')}<section class="acc-g acc-prox"><h2 class="acc-h"><span class="acc-b"><span class="mdm-ic" style="--c:var(--mod-azul)">${icon('msj')}</span><span class="acc-t">Comunicación interna<small>Próximamente</small></span></span></h2></section></nav>`;
  side.querySelectorAll('[data-acc]').forEach(b => b.onclick = () => {
    const g = b.dataset.acc, abrir = SIDE_ABIERTO !== g;
    SIDE_ABIERTO = abrir ? g : '';
    side.querySelectorAll('.acc-g').forEach(sec => {
      const btn = sec.querySelector('[data-acc]'), on = abrir && btn.dataset.acc === g, panel = sec.querySelector('.acc-p');
      sec.classList.toggle('is-open', on); btn.setAttribute('aria-expanded', on); panel.inert = !on;
      btn.setAttribute('aria-label', btn.getAttribute('aria-label').replace(/^(Plegar|Desplegar)/, on ? 'Plegar' : 'Desplegar'));
    });
  });
}

/* ---------- El menú de módulos ----------
   2.45.0 · Pedido del usuario: se adopta el menú Inicio del colega (menu-inicio.js, como el de Windows 11) y se deroga
   el desplegable anterior (.wm-*). Se abre con el botón «Inicio» de arriba o «Menú» en el teléfono, sin atajos de teclado.
   El menú lateral sigue a elegir: «Fijar menú lateral» en el menú de Usuario (2.41.1). */
function menuModo() { return store.get('menuModo', 'top') === 'side' ? 'side' : 'top'; }
function moduleMenu(trigger) {
  if (SWITCHING) return;
  window.AgoraMenuInicio?.abrir(trigger);
}

function launcherRecent(agency = false) {
  const title = agency ? 'Subcuentas recientes' : 'Acceso reciente';
  let chips = '';
  if (agency) {
    const key = 'agency-recent:' + String(ME?.id || '');
    const saved = store.get(key, []);
    const ids = Array.isArray(saved) ? saved : [];
    chips = ids.map(id => AGENCY_ACCOUNTS?.find(a => String(a.id) === String(id))).filter(Boolean).slice(0,4).map(a => `<button class="launch-chip" type="button" data-agency-open="${esc(a.id)}">${icon('users')}${esc(a.nombre || a.name)}${icon('chevR')}</button>`).join('');
  } else {
    const saved = store.get(navigationHistoryKey(), []);
    const items = Array.isArray(saved) ? saved : [];
    const seen = new Set();
    chips = items.map(item => Object.entries(MODS).find(([id,m]) => id !== 'centro' && m.path === item.p)).filter(item => item && !seen.has(item[0]) && seen.add(item[0])).slice(0,4).map(([id,m]) => `<a class="launch-chip" href="${href(m.path)}" style="--module-color:${m.c}">${icon(m.icon)}<span class="launch-chip-label">${esc(m.name)}</span>${icon(moduleAllowed(id) ? 'chevR' : 'lock')}</a>`).join('');
  }
  return `<section class="launch-recent" aria-label="${title}"><h2>${title}</h2><div class="launch-chips">${chips || `<p class="launch-empty">${agency ? 'Las empresas que abras aparecerán aquí.' : 'Tus últimos módulos aparecerán aquí al comenzar a trabajar.'}</p>`}</div></section>`;
}
const AGENCY_LINKS = [
  ['control', 'agencyControl', 'pie', 'vino', 'Resumen'],
  ['usuarios', 'agencyTeam', 'team', 'azul', 'Gestión de usuarios'],
  ['actividad', 'agencyActivity', 'shield', 'seguridad', 'Registro de actividad'],
  ['accesos', 'agencyAccesos', 'lock', 'seguridad', 'Accesos con código'],
  ['errores', 'agencyErrores', 'warn', 'seguridad', 'Errores y reportes'],
  ['consumos', 'agencyConsumos', 'wallet', 'oro', 'Consumos'],
  ['consolidado', 'agencyConsolidado', 'stocks', 'azul', 'Consolidado'],
];
function agencyMobileLinksHtml() {
  return AGENCY_LINKS.map(([route, view, ic, color, label]) => `<a href="${href('/agencia/' + route)}" ${R.view === view ? 'aria-current="page"' : ''}><span class="mdm-ic" style="--c:var(--mod-${color})">${icon(ic)}</span><span>${label}</span>${icon('chevR')}</a>`).join('');
}
function launcherFrame(mode, content) {
  const agency = mode === 'agencia';
  /* 2.46.0 · Como el colega (pedido del usuario): la Agencia tampoco lleva riel lateral; Subcuentas y Centro de mando salen del menú Inicio. */
  return `<div class="launch-layout launch-no-rail"><div class="launch-content">${content}</div></div>`;
  const name = ME?.nombre || AGORA_ME?.user?.name || 'Mi cuenta';
  const groupIcons = {general:'home',ingresos:'invoice',clientes:'users',gestion:'stocks',contratos:'receipt',administracion:'gear'};
  return `<div class="launch-layout"><aside class="launch-rail" aria-label="Navegación de ${agency ? 'Agencia' : 'subcuenta'}"><div class="launch-brand launch-brand-logo" aria-label="Ágora Digital App">${LOGO}</div><p class="launch-rail-label">${agency ? 'Agencia' : esc(ws?.name() || 'Mi subcuenta')}</p><nav class="launch-primary"><a class="${R.view==='agencia'?'is-current':''}" href="${href(agency ? '/agencia' : '/centro')}" ${R.view==='agencia'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--brand)">${icon(agency ? 'users' : 'home')}</span>${agency ? 'Subcuentas' : 'Inicio de subcuenta'}</a>${!agency && esSuperAdmin() ? `<button type="button" data-agency-return>${icon('users')}Ir a subcuentas</button>` : ''}${agency ? '' : Object.entries(GRUPOS).map(([id,g]) => `<button type="button" data-launch-group="group-${id}">${icon(groupIcons[id])}${esc(g.name)}</button>`).join('')}</nav><div class="launch-system"><p class="launch-rail-label">${AG_GOB_NOMBRE}</p><a href="${href('/agencia/control')}" ${R.view==='agencyControl'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--mod-vino)">${icon('pie')}</span>Resumen</a><a href="${href('/agencia/usuarios')}" ${R.view==='agencyTeam'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--mod-azul)">${icon('team')}</span>Gestión de usuarios</a><a href="${href('/agencia/actividad')}" ${R.view==='agencyActivity'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--mod-seguridad)">${icon('shield')}</span>Registro de actividad</a><a href="${href('/agencia/accesos')}" ${R.view==='agencyAccesos'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--mod-seguridad)">${icon('lock')}</span>Accesos con código</a><a href="${href('/agencia/errores')}" ${R.view==='agencyErrores'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--mod-seguridad)">${icon('warn')}</span>Errores y reportes</a><a href="${href('/agencia/consumos')}" ${R.view==='agencyConsumos'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--mod-oro)">${icon('wallet')}</span>Consumos</a><a href="${href('/agencia/consolidado')}" ${R.view==='agencyConsolidado'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--mod-azul)">${icon('stocks')}</span>Consolidado</a>${!agency ? `<p class="launch-rail-label">Mi espacio</p><a href="${href('/ajustes')}">${icon('gear')}Ajustes</a><a href="${href('/ayuda')}">${icon('info')}Ayuda</a>` : ''}</div><a class="launch-person" href="${href('/perfil')}" ${R.view==='perfil'?'aria-current="page"':''}><span class="launch-avatar">${personalAvatar()}</span><span><b>${esc(name)}</b><small>${esSuperAdmin() ? (esMaster() ? 'Master · Dueño' : 'Superadmin de Agencia') : 'Mi perfil y cuenta'}</small></span>${icon('chevR')}</a></aside><div class="launch-content">${content}</div></div>`;
}
document.addEventListener('click', e => {
  const button = e.target.closest('[data-launch-group]');
  if (!button) return;
  const target = document.getElementById(button.dataset.launchGroup);
  if (target) { target.setAttribute('tabindex','-1'); target.focus({preventScroll:true}); target.scrollIntoView({behavior:reduced() ? 'instant' : 'smooth',block:'start'}); }
});
/* Inicio de la subcuenta: la marca, el acceso reciente y los 6 módulos principales.
   Cada módulo es un icono que abre su pantalla con los submódulos adentro. */
/* 2.45.1 · Comunicación interna: módulo a la vista en el Inicio con solo «Próximamente» (pedido del usuario), sin enlace ni submódulos. */
function moduloProximo(i) {
  return `<div class="mod-tile mod-tile-prox" style="--module-color:var(--mod-azul);--card-order:${i}" aria-disabled="true">
    <span class="mod-tile-ic">${icon('msj')}</span>
    <span class="mod-tile-tx"><h3>Comunicación interna</h3><p>Próximamente</p></span></div>`;
}
function moduloTile(g, ids, i) {
  const G = GRUPOS[g], habil = ids.filter(moduleAllowed).length;
  const badge = ids.reduce((t, id) => t + (moduleAllowed(id) ? Number(MODS[id].n?.() || 0) : 0), 0);
  /* 2.9.4 · Toda la tarjeta lleva al módulo (enlace que la cubre) y cada etiqueta, directo a su herramienta. */
  return `<div class="mod-tile" style="--module-color:${G.c};--card-order:${i}">
    <a class="mod-tile-link" href="${href('/modulos/' + G.slug)}" aria-label="Entrar a ${esc(G.name)}"></a>
    <span class="mod-tile-ic">${icon(G.icon)}</span>${badge ? `<span class="operation-badge">${badge > 99 ? '99+' : int(badge)}</span>` : ''}
    <span class="mod-tile-end" aria-hidden="true">${icon('chevR')}</span>
    <span class="mod-tile-tx"><h3>${esc(G.name)}</h3><p>${esc(G.desc)}</p></span>
    <span class="mod-tile-subs">${ids.map(id => moduleAllowed(id) ? `<a href="${href(MODS[id].path)}">${esc(MODS[id].name)}</a>` : `<span title="Sin acceso">${esc(MODS[id].name)}</span>`).join('')}</span>
    <span class="mod-tile-ft"><span>${ids.length} ${ids.length === 1 ? 'submódulo' : 'submódulos'}${habil < ids.length ? ` · ${habil} habilitados` : ''}</span></span>
  </div>`;
}
/* Marca del Inicio de subcuenta (2.1.10): logo de Ágora + logo de la empresa dueña de la subcuenta, lado a lado
   y a la misma altura óptica. El logo sale solo de Identidad del espacio (ESPACIO.logo); mientras no haya uno,
   se muestra la inicial y el nombre de la empresa en su lugar. */
function marcaInicio(account, saludo = '') {
  const nombre = ESPACIO?.nombre || 'la empresa';
  const logo = typeof ESPACIO?.logo === 'string' && /^(data:image\/|\/assets\/|https:\/\/)/.test(ESPACIO.logo) ? ESPACIO.logo : '';
  /* Sin logo cargado solo se ve la marca Ágora: el nombre o el código de la subcuenta nunca acompañan a la marca. */
  const ag = `<span class="home-brand-logo">${LOGO}<small class="home-brand-app">Digital App</small></span>`;
  if (!logo) return `<div class="home-brand home-brand-duo is-solo">${ag}${saludo}</div>`;
  return `<div class="home-brand home-brand-duo">${ag}${saludo}<span class="home-brand-client"><img src="${esc(logo)}" alt="Logo de ${esc(nombre)}" decoding="async"></span></div>`;
}
V.centro = {
  render() {
    const grupos = gruposMenu(), ids = grupos.flatMap(([, x]) => x);
    const name = String(AGORA_ME?.user?.name || ME?.nombre || 'equipo').split(' ')[0];
    const account = ws?.name() || ESPACIO?.nombre || 'Tu subcuenta';
    try { localStorage.removeItem('agora_ultima_cuenta'); } catch { /* modo privado */ }
    /* 2.9.4 · Encabezado en una franja: «Ágora Digital App / Hola, nombre», con el logo de la empresa a la derecha si lo tiene. */
    const content = `<div class="operations-home home-v2"><header class="operations-heading home-franja">${marcaInicio(account, `<span class="home-franja-sep" aria-hidden="true">/</span><h1>Hola, <em>${esc(name)}</em></h1>`)}<p class="operations-lede home-franja-lede">Elige un módulo para ver sus herramientas · <strong>${grupos.length} módulos</strong> · ${ids.length} herramientas a tu alcance.</p></header>${tableroInicioHtml()}${launcherRecent()}
      <section class="operations-group" aria-labelledby="group-modulos"><h2 id="group-modulos">Módulos<span>${grupos.length}</span></h2><div class="mod-tiles">${grupos.map(([g, x], i) => moduloTile(g, x, i)).join('')}${moduloProximo(grupos.length)}</div></section></div>`;
    return launcherFrame('centro', content);
  }
};
/* Pantalla de un módulo principal: sus submódulos como tarjetas. */
V.grupo = {
  render() {
    const g = R.grupo, G = GRUPOS[g];
    if (!G) return launcherFrame('centro', '<p class="empty">Ese módulo no existe.</p>');
    const ids = gruposMenu().find(([k]) => k === g)?.[1] || [];
    const otros = gruposMenu().filter(([k]) => k !== g);
    const content = `<div class="operations-home grupo-v"><nav class="grupo-crumbs" aria-label="Ruta"><a href="${href('/centro')}">${icon('home')}Inicio</a><span aria-hidden="true">${icon('chevR')}</span><b>${esc(G.name)}</b></nav>
      <header class="grupo-head" style="--module-color:${G.c}"><span class="grupo-ic">${icon(G.icon)}</span><div><p class="operations-eyebrow"><span></span>Módulo</p><h1>${esc(G.name)}</h1><p class="operations-lede">${esc(G.desc)}</p></div></header>
      <section class="operations-group" aria-label="Submódulos de ${esc(G.name)}"><h2>Submódulos<span>${ids.length}</span></h2><div class="operations-grid">${ids.map((id, i) => {
        const m = MODS[id], allowed = moduleAllowed(id), n = allowed ? m.n?.() : null;
        return `<a class="operation-card" href="${href(m.path)}" style="--module-color:${m.c};--card-order:${i}"><span class="operation-icon">${icon(m.icon)}</span>${n ? `<span class="operation-badge">${int(n)}</span>` : ''}<h3>${esc(m.name)}</h3><p>${esc(m.desc)}</p><span class="operation-open">${allowed ? 'Abrir' : 'Acceso restringido'} ${icon(allowed ? 'chevR' : 'lock')}</span></a>`;
      }).join('')}</div></section>
      <section class="grupo-otros" aria-label="Otros módulos"><h2>Otros módulos</h2><div>${otros.map(([k]) => `<a href="${href('/modulos/' + GRUPOS[k].slug)}" style="--module-color:${GRUPOS[k].c}"><span class="mdm-ic" style="--c:${GRUPOS[k].c}">${icon(GRUPOS[k].icon)}</span>${esc(GRUPOS[k].name)}</a>`).join('')}</div></section></div>`;
    return launcherFrame('centro', content);
  }
};

/* Perfil personal: foto por identidad; nunca por subcuenta compartida. */
function profilePhotoKey() {
  const email = String(AGORA_ME?.user?.email || ME?.correo || '').trim().toLowerCase();
  return 'agora_personal_photo_v2:' + String(AGORA_ME?.user?.id || ME?.id || email);
}
function profilePhoto() {
  if (!ME && !AGORA_ME) return '';
  try { const value = ME?.foto ?? (localStorage.getItem(profilePhotoKey()) || ''); return /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(value) && value.length < 500000 ? value : ''; } catch { return ''; }
}
function personalAvatar() {
  const photo = profilePhoto();
  return photo ? `<img class="personal-avatar" src="${photo}" alt="Tu foto de perfil">` : icon('user');
}
async function prepareProfilePhoto(file) {
  if (!file || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('Selecciona una imagen JPG, PNG o WebP.');
  if (file.size > 5 * 1024 * 1024) throw new Error('La foto debe pesar como máximo 5 MB.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((resolve,reject) => { img.onload=resolve; img.onerror=()=>reject(new Error('No se pudo leer esta imagen. Prueba con otra foto.')); img.src=url; });
    if (!img.naturalWidth || !img.naturalHeight || img.naturalWidth * img.naturalHeight > 20000000) throw new Error('Usa una imagen de hasta 20 megapíxeles.');
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Tu navegador no pudo preparar la imagen.');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,256,256);
    const side = Math.min(img.naturalWidth,img.naturalHeight);
    ctx.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,256,256);
    return canvas.toDataURL('image/jpeg',0.88);
  } finally { URL.revokeObjectURL(url); }
}
/* Perfil (2.1.8): tarjeta de identidad a la izquierda y secciones ordenadas a la derecha.
   En la agencia se muestra dentro del marco con riel, para no perder la orientación. */
function perfilRolTexto() {
  if (esMaster()) return 'Tienes el acceso completo: creas subcuentas, anotas sus cobros y defines los roles del equipo.';
  if (esSuperAdmin()) return 'Administras las subcuentas que te asignaron. Los cobros y los roles clave los maneja el Master.';
  if (ME?.rol === 'ADMIN') return 'Administras tu empresa: su equipo, sus módulos y su configuración.';
  return 'Usas los módulos que te asignó quien administra tu empresa.';
}
V.perfil = {
  render() {
    const name = ME?.nombre || AGORA_ME?.user?.name || 'Mi cuenta';
    const email = AGORA_ME?.user?.email || ME?.correo || '';
    const role = esMaster() ? 'Master · Dueño' : esSuperAdmin() ? 'Superadmin de Agencia' : ME?.rol === 'ADMIN' ? 'Administrador de subcuenta' : ROLES[ME?.rol]?.l || 'Equipo';
    const agencia = esSuperAdmin() && AGENCY_CONTEXT;
    const foto = profilePhoto();
    const espacio = agencia ? `Agencia${Array.isArray(AGENCY_ACCOUNTS) ? ` · ${AGENCY_ACCOUNTS.length} ${AGENCY_ACCOUNTS.length === 1 ? 'subcuenta' : 'subcuentas'}` : ''}` : (ws?.name?.() || 'Mi subcuenta');
    const seccion = (ic, titulo, desc, cuerpo, extra = '') => `<section class="panel pf-sec" ${extra}><header class="pf-sec-h"><span class="pf-sec-ic" aria-hidden="true">${icon(ic)}</span><div><h2>${titulo}</h2><p>${desc}</p></div></header>${cuerpo}</section>`;
    const fila = (titulo, desc, accion) => `<div class="pf-row"><div class="pf-row-tx"><b>${titulo}</b><small>${desc}</small></div>${accion}</div>`;
    const accesos = agencia ? `<div class="pf-links"><a class="pf-link" href="${href('/agencia/control')}">${icon('pie')}${esc(AG_GOB_NOMBRE)}${icon('chevR')}</a><a class="pf-link" href="${href('/agencia/usuarios')}">${icon('team')}Gestión de usuarios${icon('chevR')}</a><a class="pf-link" href="${href('/agencia/actividad')}">${icon('shield')}Registro de actividad${icon('chevR')}</a></div>` : '';
    const accesoPerfil = (hrefValue, ic, label) => `<a class="pf-link" href="${href(hrefValue)}">${icon(ic)}<span>${label}</span>${icon('chevR')}</a>`;
    const contenido = `<div class="pf pf-you"><header class="pf-you-heading"><h1>Tú</h1><button type="button" class="btn" data-nav-account aria-expanded="false">${icon('gear')}Opciones</button></header>
      <div class="pf-grid">
        <aside class="panel pf-card" aria-label="Tu identidad">
          <div class="pf-avatar">${personalAvatar()}<label class="pf-cam" for="personal-photo-input" title="${foto ? 'Cambiar foto' : 'Agregar foto'}"><span class="sr-only">${foto ? 'Cambiar foto' : 'Agregar foto'}</span>${icon('upload')}</label></div>
          <input id="personal-photo-input" class="profile-file sr-only" type="file" accept="image/jpeg,image/png,image/webp">
          <h2 class="pf-name">${esc(name)}</h2>
          <p class="pf-mail">${icon('mail')}${esc(email)}</p>
          <span class="sc sc-info pf-role">${esc(role)}</span>
          <div class="pf-photo-acts"><label class="btn btn-sm btn-cta" for="personal-photo-input">${icon('upload')}${foto ? 'Cambiar foto' : 'Agregar foto'}</label><button class="btn btn-sm" type="button" data-photo-remove ${foto ? '' : 'disabled'}>Quitar foto</button></div>
          <p class="pf-hint">JPG, PNG o WebP de hasta 5 MB. La recortamos en cuadrado, al centro.${window.__DEMO__ ? ' En la demo se guarda mientras dure la sesión.' : ''}</p>
          <p id="profile-photo-status" class="pf-status" role="status" aria-live="polite"></p>
          <dl class="pf-meta"><div><dt>Espacio</dt><dd>${esc(espacio)}</dd></div><div><dt>Rol</dt><dd>${esc(role)}</dd></div></dl>
        </aside>
        <div class="pf-main">
          <nav class="panel pf-you-links" aria-label="Tus accesos">
            <button type="button" class="pf-link" data-pf-details>${icon('user')}<span>Editar datos personales</span>${icon('chevR')}</button>
            ${!agencia && moduleAllowed('contactos') ? accesoPerfil(MODS.contactos.path, 'users', 'Contactos') : ''}
            ${moduleAllowed('conexiones') ? accesoPerfil(MODS.conexiones.path, 'gear', 'Ajustes') : ''}
            <button type="button" class="pf-link" data-pf-help>${icon('info')}<span>Atenea y ayuda</span>${icon('chevR')}</button>
          </nav>
          ${profileEditForm()}
          ${seccion('lock', 'Seguridad', 'Protege tu acceso a Ágora.', (esSuperAdmin() ? fila('Clave', 'La clave de un dueño se cambia solo desde la terminal del servidor. Pídelo a quien administra el servidor (php servidor/bin/cambiar-clave.php).', '') : fila('Clave', 'Al cambiarla se cierran tus otras sesiones abiertas.', `<button class="btn btn-sm" type="button" data-pf-clave>${icon('lock')}Cambiar clave</button>`)) + fila('Cerrar sesión', 'Sal de Ágora en este equipo.', `<button class="btn btn-sm" type="button" data-pf-salir>${icon('logout')}Cerrar sesión</button>`))}
          ${seccion('briefcase', 'Tu rol', esc(role), `<p class="pf-text">${perfilRolTexto()}</p>${accesos}`)}
        </div>
      </div></div>`;
    return agencia ? launcherFrame('agencia', contenido) : contenido;
  },
  mounted(root) {
    const input = root.querySelector('#personal-photo-input'), status = root.querySelector('#profile-photo-status');
    input.addEventListener('change',async () => {
      const file = input.files?.[0]; if (!file) return;
      const key = profilePhotoKey(), epoch = NAV_EPOCH;
      input.disabled = true; status.textContent = 'Preparando tu foto…';
      try {
        const photo = await prepareProfilePhoto(file);
        if (key !== profilePhotoKey() || epoch !== NAV_EPOCH || (!ME && !AGORA_ME)) return;
        const saved=await agoraApi('profile',{method:'PUT',body:{foto:photo}});
        if(!saved.usuario)throw new Error('El servidor no confirmó la foto.');
        updateProfileIdentity(saved.usuario);
        if (R.view === 'perfil') repaint(); else topbar();
        toast('Foto de perfil actualizada.');
      } catch (err) { if (status.isConnected) status.textContent = err.message; }
      finally { input.disabled = false; input.value = ''; }
    });
    root.querySelector('[data-pf-details]')?.addEventListener('click', () => root.querySelector('#personal-details [name="nombre"]')?.focus());
    root.querySelector('[data-pf-help]')?.addEventListener('click', () => { $('#b-ath')?.focus(); ayudaPop(); });
    root.querySelector('[data-pf-clave]')?.addEventListener('click', () => claveModal());
    root.querySelector('[data-pf-salir]')?.addEventListener('click', () => salir());
    root.querySelector('[data-photo-remove]').addEventListener('click',async () => {
      try { const saved=await agoraApi('profile',{method:'PUT',body:{foto:null}});if(!saved.usuario)throw new Error('Sin confirmación');updateProfileIdentity(saved.usuario);try{localStorage.removeItem(profilePhotoKey());}catch{}repaint(); toast('Foto de perfil eliminada.'); }
      catch { status.textContent = 'No se pudo quitar la foto del navegador. Inténtalo de nuevo.'; }
    });
  }
};

/* ---------- Historial: lo último que se ha visto ---------- */
function navigationHistoryKey() { return 'historial:' + String(AGORA_ME?.user?.id || ME?.id || 'anon') + ':' + String(ws?.current() || 'none'); }
function anotarHistorial() {
  if (!R.mod) return;
  const m = MODS[R.mod];
  const item = {p: path(), t: m.name, i: m.icon, c: m.c || 'var(--brand)', at: Date.now()};
  const prev = store.get(navigationHistoryKey(), []).filter(x => x.p !== item.p);
  store.set(navigationHistoryKey(), [item, ...prev].slice(0, 12));
}
function historialPop() {
  const items = store.get(navigationHistoryKey(), []).filter(x => x.p !== path() && Object.values(MODS).some(m => m.path === x.p));
  const el = openPop($('#b-hist'), items.length
    ? `<p class="mdm-gt">Lo último que has visto</p>${items.slice(0, 8).map(x => `<a class="mdm-i" href="${href(x.p)}"><span class="mdm-ic" style="--c:${x.c}">${icon(x.i)}</span><span class="tx"><b>${esc(x.t)}</b><small>${esc(when(new Date(x.at).toISOString()))}</small></span></a>`).join('')}`
    : '<p class="empty" style="padding:22px 16px"><b>Todavía no hay historial</b>Aquí queda lo último que abras.</p>', 'ctx hist', {align: 'right'});
  if (el) el.setAttribute('role', 'menu');
}

/* ---------- 2.20.0 · Notificaciones dentro de Ágora (campana de arriba) ----------
   Consulta cada 20 s mientras la pestaña está a la vista y al volver a ella; lo nuevo sale también como aviso corto.
   Los mensajes de clientes los prepara el cron después de cada pasada de la Bandeja; lo demás (convenio firmado, factura abierta,
   reporte, accesos sospechosos) sale al momento. */
var NOTIF = {n: 0, items: [], ultimo: 0, listo: false, timer: 0, enCurso: false};
function notifBadge() {
  const b = document.getElementById('b-notif'); if (!b) return;
  const n = b.querySelector('.notif-n'); n.hidden = !NOTIF.n; n.textContent = NOTIF.n > 99 ? '99+' : String(NOTIF.n);
  b.setAttribute('aria-label', `Notificaciones${NOTIF.n ? `, ${NOTIF.n} sin leer` : ''}`);
}
async function notifCargar() {
  if (!ME || NOTIF.enCurso || document.visibilityState === 'hidden') return;
  NOTIF.enCurso = true;
  try {
    const d = await agoraApi('notificaciones' + (NOTIF.listo ? `?desde=${NOTIF.ultimo}` : ''));
    const nuevas = (d.items || []).filter(x => x.id > NOTIF.ultimo);
    if (NOTIF.listo && nuevas.length) { const x = nuevas[0]; toast(nuevas.length > 1 ? `${x.titulo} (y ${nuevas.length - 1} más)` : x.titulo); }
    NOTIF.items = [...nuevas, ...NOTIF.items.filter(x => !nuevas.some(y => y.id === x.id))].slice(0, 30);
    NOTIF.ultimo = Math.max(NOTIF.ultimo, ...(d.items || []).map(x => x.id), 0); NOTIF.n = d.noLeidas || 0; NOTIF.listo = true;
    notifBadge();
  } catch {} finally { NOTIF.enCurso = false; }
}
function notifIniciar() {
  if (NOTIF.timer) return;
  NOTIF.timer = setInterval(notifCargar, 20000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') notifCargar(); });
  notifCargar();
}
function notifIr(x) {
  const m = /^\/bandeja\?c=([A-Za-z0-9_-]{1,80})$/.exec(x.enlace || '');
  if (m) { if (ws) ws.pendingConversation = {id: m[1], explicit: true}; go('/bandeja'); return; }
  /* 2.33.0 · Lead nuevo: abre la ficha del contacto. */
  const c = /^\/contactos\?c=([A-Za-z0-9_-]{1,80})$/.exec(x.enlace || '');
  if (c) { if (ws) ws.pendingContact = c[1]; go(MODS.contactos.path); return; }
  if (x.enlace && x.enlace.startsWith('/')) go(x.enlace);
}
function ayudaPop() {
  const tutorial = R.view === 'perfil' ? 'perfil' : R.mod;
  const el = openPop($('#b-ath'), `<p class="mdm-gt">Atenea y ayuda</p>
    <button type="button" class="acct-op" data-ay="atenea">${icon('athena')}<span>Preguntarle a Atenea</span></button>
    ${window.AgoraTutorial?.hay(tutorial) ? `<button type="button" class="acct-op" data-ay="tutorial">${icon('info')}<span>Ver el tutorial de esta pantalla</span></button>` : ''}
    <button type="button" class="acct-op" data-ay="navegacion">${icon('inicio')}<span>Tutorial de navegación</span></button>
    <button type="button" class="acct-op" data-ay="manual">${icon('receipt')}<span>Ver el manual</span></button>
    <a class="acct-op" href="/assets/manual-erp.pdf" download data-ay="pdf">${icon('download')}<span>Descargar el manual (PDF)</span></a>`, 'ctx ayuda-pop', {align: 'right'});
  if (!el) return;
  el.id = 'athena-options';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Atenea y ayuda');
  el.querySelector('[data-ay="atenea"]').onclick = () => { closePop(); abrirAthena(); };
  el.querySelector('[data-ay="tutorial"]')?.addEventListener('click', () => { closePop(); window.AgoraTutorial.iniciar(tutorial, ME?.id); });
  el.querySelector('[data-ay="navegacion"]').onclick = () => { closePop(); window.AgoraTutorial?.iniciar('navegacion', ME?.id); };
  el.querySelector('[data-ay="manual"]').onclick = () => { closePop(); go(MODS.ayuda.path); };
  el.querySelector('[data-ay="pdf"]').onclick = () => closePop();
}
function notifPop() {
  const hora = iso => { const t = new Date(iso), h = new Date(); return t.toDateString() === h.toDateString() ? t.toLocaleTimeString('es-VE', {hour: 'numeric', minute: '2-digit'}) : t.toLocaleDateString('es-VE', {day: 'numeric', month: 'short'}); };
  const el = openPop($('#b-notif'), `<div class="ntf-h"><p class="mdm-gt">Notificaciones</p>${NOTIF.n ? '<button type="button" class="ntf-todas" data-ntf-todas>Marcar todas como leídas</button>' : ''}</div>
    ${NOTIF.items.length ? `<div class="ntf-l">${NOTIF.items.map(x => `<button type="button" class="ntf-i ${x.leida ? '' : 'nueva'}" data-ntf="${x.id}"><b>${esc(x.titulo)}</b>${x.texto ? `<span>${esc(x.texto)}</span>` : ''}<small>${esc(hora(x.fecha))}</small></button>`).join('')}</div>`
      : '<p class="empty" style="padding:22px 16px"><b>Sin notificaciones</b>Aquí aparecen los mensajes y leads nuevos que te tocan, los convenios firmados y lo que pase en tu espacio.</p>'}${PUSH.soporta() && PUSH.permiso() !== 'granted' && PUSH.permiso() !== 'denied' ? '<button type="button" class="ntf-push" data-ntf-push>' + icon('bell') + '<span>Recibir estos avisos en este equipo</span></button>' : ''}`, 'ctx ntf', {align: 'right'});
  if (!el) return;
  el.querySelector('[data-ntf-push]')?.addEventListener('click', () => { closePop(); pushVentana(); }); // 2.34.0
  el.querySelector('[data-ntf-todas]')?.addEventListener('click', async () => { try { await agoraApi('notificaciones/leidas', {method: 'POST', body: {todas: true}}); NOTIF.items.forEach(x => x.leida = true); NOTIF.n = 0; notifBadge(); closePop(); } catch (x) { toast(x.message); } });
  el.querySelectorAll('[data-ntf]').forEach(b => b.onclick = async () => {
    const x = NOTIF.items.find(y => y.id === +b.dataset.ntf); closePop(); if (!x) return;
    if (!x.leida) { x.leida = true; NOTIF.n = Math.max(0, NOTIF.n - 1); notifBadge(); agoraApi('notificaciones/leidas', {method: 'POST', body: {ids: [x.id]}}).catch(() => {}); }
    notifIr(x);
  });
}

/* ---------- Estado del espacio ---------- */

/* =====================================================================================
   Atenea: el agente, en el panel de la derecha
   -------------------------------------------------------------------------------------
   Lee lo que el sistema ya tiene cargado y responde sobre eso. Cuando el servidor exponga
   el agente de verdad (POST {AGORA_API}athena), basta con cambiar `preguntar`.
   ===================================================================================== */
var athEl = null, athLog = [];
const ATH_SUG = ['¿Cómo vamos este mes?', '¿Quién tiene conversaciones sin leer?', '¿Cuánto llevamos gastado en anuncios?', '¿Qué convenios están por firmar?'];

function abrirAthena(pregunta) {
  if (athEl) { if (!pregunta) return cerrarAthena(); }
  if (!athEl) {
    athEl = document.createElement('div');
    athEl.className = 'ath';
    athEl.setAttribute('role', 'dialog');
    athEl.setAttribute('aria-label', 'Atenea');
    athEl.innerHTML = `<div class="ath-h">${athenaAvatar('ath-av-g')}<div><b>Atenea</b><small>Tu agente: leo tus cifras y te las resumo</small></div><button class="x" type="button" data-ath-close aria-label="Cerrar">${icon('plus')}</button></div>
      <div class="ath-log" id="ath-log"></div>
      <div class="ath-sug" id="ath-sug">${ATH_SUG.map(s => `<button class="btn btn-sm" type="button" data-ath-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <form class="ath-f"><label class="sr-only" for="ath-in">Pregúntale a Atenea</label><input id="ath-in" autocomplete="off" placeholder="Pregúntale sobre tus cifras…"><button class="btn btn-cta" type="submit" aria-label="Enviar">${icon('send')}</button></form>`;
    $('#layer').append(athEl);
    $('#b-ath')?.setAttribute('aria-expanded', 'true');
    athEl.querySelector('[data-ath-close]').onclick = cerrarAthena;
    athEl.querySelector('form').onsubmit = e => { e.preventDefault(); const i = athEl.querySelector('#ath-in'); const t = i.value.trim(); if (!t) return; i.value = ''; decir(t); };
    athEl.querySelectorAll('[data-ath-sug]').forEach(b => b.onclick = () => decir(b.dataset.athSug));
    if (!athLog.length) pintarAthena([{de: 'bot', html: `<p>Hola${ME?.nombre ? ', ' + esc(ME.nombre.split(' ')[0]) : ''}. Leo las cifras que tienes cargadas y te lo resumo.</p><p>Pregúntame por el mes, por la bandeja, por los anuncios o por los convenios.</p>`}]);
    else pintarAthena();
  }
  if (pregunta) decir(pregunta);
  athEl.querySelector('#ath-in')?.focus({preventScroll: true});
}
function cerrarAthena() {
  if (!athEl) return;
  const e = athEl; athEl = null;
  $('#b-ath')?.setAttribute('aria-expanded', 'false');
  if (reduced()) e.remove(); else { e.classList.add('out'); setTimeout(() => e.remove(), 220); }
}
function pintarAthena(nuevos) {
  if (nuevos) athLog = athLog.concat(nuevos);
  const log = athEl?.querySelector('#ath-log'); if (!log) return;
  log.innerHTML = athLog.map(m => m.de === 'me' ? `<div class="msg me">${esc(m.texto)}</div>` : `<div class="msg bot">${athenaAvatar('ath-av-s')}<div class="msg-tx">${m.html}</div></div>`).join('');
  log.scrollTop = log.scrollHeight;
}
function decir(texto) {
  pintarAthena([{de: 'me', texto}]);
  const log = athEl.querySelector('#ath-log');
  log.insertAdjacentHTML('beforeend', '<div class="msg bot typing" id="ath-typing"><i></i><i></i><i></i></div>');
  log.scrollTop = log.scrollHeight;
  setTimeout(() => {
    athEl?.querySelector('#ath-typing')?.remove();
    pintarAthena([{de: 'bot', html: responderAthena(texto)}]);
  }, 420);
}
/** La respuesta sale de lo que ya está cargado: nada se inventa ni sale a internet. */
function responderAthena(texto) {
  const q = norm(texto);
  const ir = (p, r) => `<div class="go"><a class="btn btn-sm btn-tint" href="${href(p)}" data-ath-go>${esc(r)}</a></div>`;
  if (/mes|vamos|resumen|negocio|mrr|ingreso/.test(q)) {
    const d = DATOS.resumen;
    if (!d) return `<p>Todavía no he leído el resumen del mes. Abre <b>Resumen</b> y vuelve a preguntarme.</p>${ir('/inicio', 'Abrir Resumen')}`;
    return `<p>En ${esc(mesNombre(PERIODO).toLowerCase())} el ingreso recurrente va en <b>${esc(usd(d.mrr))}</b>, con ${int(d.clientesActivos)} cliente${d.clientesActivos === 1 ? '' : 's'} activo${d.clientesActivos === 1 ? '' : 's'}.</p>
      <ul><li>Recaudado: ${esc(usd(d.recaudado))}</li><li>Egresos: ${esc(usd(d.egresos))}</li><li>Saldo de caja: ${esc(usd(d.caja))}</li></ul>
      <p>${Number(d.caja) < 0 ? 'La caja está en negativo: los egresos van por encima de lo cobrado.' : 'La caja está en positivo.'}</p>${ir('/inicio', 'Ver el resumen')}`;
  }
  if (/sin leer|no leida|bandeja|conversacion|sla|respuesta/.test(q)) {
    const d = DATOS.dia;
    if (!d) return `<p>Abre el <b>Dashboard</b> y vuelvo a mirar las cifras del día.</p>${ir('/comercial', 'Abrir el Dashboard')}`;
    const peor = (d.sinLeerPorAsesor || []).slice().sort((a, b) => b.n - a.n)[0];
    return `<p>Hoy hay <b>${int(d.sinLeer)}</b> conversaciones sin leer y <b>${int(d.slaIncumplido)}</b> fuera del tiempo de respuesta.</p>
      ${peor ? `<p>Quien más acumula es ${esc(peor.nombre)}, con ${int(peor.n)}.</p>` : ''}
      <p>El tiempo de respuesta promedio va en ${esc(d.slaPromedio)}.</p>${ir('/bandeja', 'Ir a la bandeja')}`;
  }
  if (/anuncio|meta|ads|publicidad|gastado|invers/.test(q)) {
    const a = DATOS.ads;
    if (!a) return `<p>Abre el <b>Dashboard</b> para que lea la inversión en anuncios.</p>${ir('/comercial', 'Abrir el Dashboard')}`;
    if (a.estado !== 'ok') return `<p>La conexión con Meta está vencida, así que no puedo darte el gasto de hoy. Hay que volver a conectarla en Ajustes.</p>${ir('/ajustes', 'Ir a Ajustes')}`;
    return `<p>Hoy llevas <b>${esc(usd(a.dia))}</b> invertidos y <b>${esc(usd(a.mes))}</b> en lo que va de ${esc(mesNombre(PERIODO).toLowerCase())}.</p>
      <ul><li>Impresiones: ${int(a.impresiones)}</li><li>Coste por conversión: ${esc(usd(a.costePorConversion))}</li></ul>${ir('/comercial', 'Ver el detalle')}`;
  }
  if (/convenio|contrato|firmar|firmado/.test(q)) {
    const c = DATA.contratos;
    if (!c) return `<p>Abre <b>Contratos</b> y te digo cómo van.</p>${ir('/contratos', 'Abrir Contratos')}`;
    const porFirmar = c.filter(x => x.estado === 'ENVIADO').length, firmados = c.filter(x => x.estado === 'FIRMADO').length;
    return `<p>Hay <b>${int(porFirmar)}</b> convenios por firmar y ${int(firmados)} ya firmados, de ${int(c.length)} en total.</p>${ir('/contratos', 'Ver los convenios')}`;
  }
  if (/tarea|pendiente|recordatorio/.test(q)) {
    const t = (DATOS.tareas || []).filter(x => x.estado !== 'hecha');
    return `<p>Quedan <b>${int(t.length)}</b> tareas abiertas; ${int(t.filter(x => x.vence && x.vence < new Date().toISOString().slice(0, 10)).length)} están vencidas.</p>${ir('/tareas', 'Ver las tareas')}`;
  }
  return `<p>De eso todavía no tengo dato. Puedo con el resumen del mes, la bandeja y el tiempo de respuesta, la inversión en anuncios, los convenios y las tareas.</p>`;
}

/* =====================================================================================
   Puentes de eventos con los módulos de Ágora
   ===================================================================================== */
const AG_TO_MOD = {dashboard: 'comercial', inbox: 'bandeja', contacts: 'contactos', board: 'oportunidades', settings: 'conexiones', help: 'ayuda'};

window.addEventListener('agora:toast', e => toast(String(e.detail || '')));
window.addEventListener('agora:unread', e => { unread = Number(e.detail) || 0; const b = $('#tb .crumb-here .nav-b'); if (b && R.mod === 'bandeja') b.textContent = int(unread);
  // 2.32.0 · el número de la Bandeja en la barra de abajo del teléfono
  const tab = document.querySelector('#tabbar a.tab-mod[href$="/bandeja"]');
  if (tab) {
    let badge = tab.querySelector('.tab-n');
    if (!badge && unread) {
      badge = document.createElement('b');
      badge.className = 'tab-n';
      tab.append(badge);
    }
    if (badge) {
      badge.hidden = !unread;
      badge.textContent = unread > 99 ? '99+' : String(unread);
      badge.setAttribute('aria-label', `${unread} mensajes sin leer`);
    }
  }
});
window.addEventListener('agora:won-alert', e => { wonPendientes = Number(e.detail?.count) || 0; });
window.addEventListener('agora:goto', e => {
  const d = e.detail || {};
  const mod = AG_TO_MOD[d.view];
  if (!mod || !moduleAllowed(mod)) return;
  if (ws) ws.pendingFilter = d.filter || null;
  closeAll(); go(MODS[mod].path);
});
window.addEventListener('agora:open-conversation', e => {
  const c = e.detail;
  if (!c?.id || !ws) return;
  ws.pendingConversation = c;
  closeAll(); go('/bandeja');
});
window.addEventListener('agora:logout', () => { AGORA_ME = null; AGORA_CONN = []; unread = 0; if (ws) ws.reset(); });
/* Un recordatorio puesto desde un chat se convierte en tarea: la lista se refresca. */
window.addEventListener('agora:reminder', e => {
  const r = e.detail || {};
  DATOS.tareas = null;
  toast(r.quitado ? 'Recordatorio quitado.' : `Recordatorio guardado para ${esc(r.cuando || 'la fecha elegida')}.`);
});

/* ---------- Controles propios del armazón ---------- */
document.addEventListener('change', e => {
  const selector = e.target.closest?.('[data-ventas-anio]');
  if (selector && esPeriodoVentasRegistradas()) ponerPeriodo(selector.value + periodoVisible().slice(4));
});
document.addEventListener('change', e => { if (['profile-sub-account', 'nav-sub-account'].includes(e.target?.id)) { if (!esSuperAdmin() || !e.target.value) { topbar(); return; } abrirCuentaAgencia(e.target.value); } });
document.addEventListener('click', e => {
  const menu = e.target.closest('[data-open-modules], [data-nav-search]');
  if (menu) { moduleMenu(menu); return; }
  const account = e.target.closest('[data-nav-account]');
  if (account) openAccount(account);
});
document.addEventListener('click', e => {
  const t = e.target;
  if (t?.closest?.('[data-agora-login]')) { closeAll(); toast('Usa el acceso unificado de Ágora.'); return; }
  if (t?.closest?.('#b-hist')) { historialPop(); return; }
  if (t?.closest?.('#b-notif')) { notifPop(); return; } // 2.20.0
  if (t?.closest?.('#b-ath')) { ayudaPop(); return; }
  if (t?.closest?.('[data-ath-go]')) { cerrarAthena(); return; }
  const mes = t?.closest?.('[data-mes]');
  if (mes) { ponerPeriodo(mes.dataset.mes); return; }
});

/* =====================================================================================
   Arranque de la sesión de Ágora y de la identidad del espacio
   ===================================================================================== */
/* 2.32.0 · Instalar Ágora desde el navegador (sin tienda): en Android con el aviso del sistema; en iPhone, con los pasos de Safari.
   En el teléfono, una vez por persona, un aviso discreto abajo («Ahora no» lo guarda). También en el menú de la cuenta. */
let INST_EVT = null;
const instalada = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch { return false; } };
const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); INST_EVT = e; setTimeout(() => { if (AVISOS_LISTOS && !modal && instVentana()) return; instAviso(); }, 1500); }); // 2.44.0: la franja del teléfono queda de respaldo
let AVISOS_LISTOS = false; // 2.44.0 · ya pasó la ronda de avisos al entrar (si el navegador ofrece instalar después, se pregunta entonces)
addEventListener('appinstalled', () => { INST_EVT = null; document.getElementById('inst-bar')?.remove(); document.querySelector('.inst-prompt') && closeModal(); try { localStorage.setItem('agora.instalar.no', '1'); } catch {} });
async function instalar() {
  document.getElementById('inst-bar')?.remove();
  if (INST_EVT) { const ev = INST_EVT; INST_EVT = null; ev.prompt(); try { const r = await ev.userChoice; if (r?.outcome === 'accepted') toast('Ágora quedó instalada.'); } catch {} return; }
  const pasos = esIOS()
    ? '<ol class="inst-pasos"><li>Abre Ágora en <b>Safari</b>.</li><li>Toca <b>Compartir</b> (el cuadrado con la flecha hacia arriba).</li><li>Elige <b>«Añadir a pantalla de inicio»</b> y toca <b>Añadir</b>.</li></ol>'
    : '<ol class="inst-pasos"><li>Abre Ágora en <b>Chrome</b> (o Edge).</li><li>Toca el menú <b>⋮</b> (arriba a la derecha).</li><li>Elige <b>«Instalar app»</b> o <b>«Añadir a pantalla de inicio»</b>.</li></ol>';
  openModal(modalHead('Instalar Ágora', 'Sin tienda de aplicaciones: queda en tu pantalla de inicio y se abre como una app.') + `<div class="form">${pasos}<p class="dialog-copy">Se actualiza sola: cada vez que hay una versión nueva, la ves al abrirla.</p><div class="form-ft"><span class="grow"></span><button type="button" class="btn btn-cta" data-close>Entendido</button></div></div>`);
}
function instAviso() {
  try { if (instalada() || !(ME || AGORA_ME) || localStorage.getItem('agora.instalar.no')) return; } catch { return; }
  if (!matchMedia('(max-width: 760px)').matches || document.getElementById('inst-bar') || document.getElementById('vc-bar')) return;
  if (!INST_EVT && !esIOS()) return;
  const b = document.createElement('div'); b.id = 'inst-bar'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Instalar Ágora');
  b.innerHTML = `<span>${icon('download')}Instala Ágora en tu teléfono: se abre como una app, sin tienda.</span><div><button type="button" class="btn btn-sm" data-inst-no>Ahora no</button><button type="button" class="btn btn-sm btn-cta" data-inst-si>Instalar</button></div>`;
  document.body.appendChild(b);
  b.querySelector('[data-inst-si]').onclick = instalar;
  b.querySelector('[data-inst-no]').onclick = () => { b.remove(); try { localStorage.setItem('agora.instalar.no', '1'); } catch {} };
}
/* 2.44.0 · Ventana para instalar (pedido del usuario: «el prompt modal de instalar la app si no la tienen instalada ya»).
   Al entrar, en el ordenador y en el teléfono, si Ágora no está abierta como app y este navegador puede instalarla (ofrece el
   aviso del sistema, o es un iPhone/iPad). Si ya está instalada el navegador no lo ofrece, así que no se pregunta.
   «Ahora no» vale hasta la próxima vez que se entre (sessionStorage); «No volver a preguntar», para siempre en ese equipo. */
function instPuede() {
  try { if (instalada() || !(ME || AGORA_ME) || AGORA_ME?.viendoComo || localStorage.getItem('agora.instalar.no') || sessionStorage.getItem('agora.instalar.preguntado')) return false; } catch { return false; }
  if (navigator.webdriver) { try { if (localStorage.getItem('agora.instalar.auto') !== '1') return false; } catch { return false; } } // pruebas: no tapa las demás
  return !!INST_EVT || esIOS();
}
function instVentana() {
  if (!instPuede() || modal || document.getElementById('vc-bar') || window.AgoraTutorial?.activo()) return false;
  try { sessionStorage.setItem('agora.instalar.preguntado', '1'); } catch {}
  document.getElementById('inst-bar')?.remove();
  const tel = matchMedia('(max-width: 760px)').matches;
  const m = openModal(modalHead('Instala Ágora', tel ? 'Queda en tu pantalla de inicio y se abre como una app, sin tienda.' : 'Queda en tu escritorio y en el menú de inicio, y se abre en su propia ventana.') + `<div class="form" data-pm-no>
    <ul class="inst-ventajas"><li>Se abre con un toque, sin buscar la dirección.</li><li>A pantalla completa, sin la barra del navegador.</li><li>Los avisos llegan aunque la tengas cerrada${esIOS() ? ' (en iPhone, solo instalada)' : ''}.</li><li>Se actualiza sola.</li></ul>
    <div class="form-ft"><button type="button" class="btn" data-close>Ahora no</button><button type="button" class="btn btn-link" data-inst-nunca>No volver a preguntar</button><span class="grow"></span><button type="button" class="btn btn-cta" data-inst-si autofocus>${icon('download')}Instalar</button></div></div>`, {cls: 'modal bio-prompt inst-prompt'});
  m.querySelector('[data-inst-si]').onclick = () => { closeModal(); instalar(); };
  m.querySelector('[data-inst-nunca]').onclick = () => { try { localStorage.setItem('agora.instalar.no', '1'); } catch {} closeModal(); };
  return true;
}
/* 2.32.0 · Acceso biométrico (llave del equipo). Los datos biométricos nunca salen del teléfono: el equipo firma un reto
   del servidor y Ágora comprueba la firma con la llave pública que guardó al activarla. Se activa con la sesión abierta
   (aviso en el teléfono, una vez, o en el menú de la cuenta) y desde ahí ese equipo entra sin clave ni código. */
IC.finger = '<path d="M12 11v3a6 6 0 0 1-1.6 4"/><path d="M8.6 7.7A5 5 0 0 1 17 11v2.6a10 10 0 0 1-.9 4"/><path d="M7 11a5 5 0 0 1 .5-2.2"/><path d="M7 14.2a8 8 0 0 1-.7 3.3"/><path d="M5 8.3a8 8 0 0 1 14.2 1.2"/><path d="M9.8 20.6A9 9 0 0 0 12 15"/>';
const BIO = {
  b64e: b => { let s = ''; new Uint8Array(b).forEach(c => { s += String.fromCharCode(c); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  b64d: t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); },
  get: k => { try { return localStorage.getItem('agora.bio.' + k) || ''; } catch { return ''; } },
  set: (k, v) => { try { v ? localStorage.setItem('agora.bio.' + k, v) : localStorage.removeItem('agora.bio.' + k); } catch {} },
  async hay() { try { return !!(window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch { return false; } },
  nombreEquipo() { const ua = navigator.userAgent; const m = /iPhone|iPad|Android|Windows|Mac/.exec(ua); const n = {iPhone: 'iPhone', iPad: 'iPad', Android: 'Teléfono Android', Windows: 'Ordenador Windows', Mac: 'Mac'}[m?.[0]] || 'Este equipo'; return n + ' · ' + new Date().toLocaleDateString('es'); },
  error(x) { const n = x?.name; if (n === 'NotAllowedError' || n === 'AbortError') return 'Se canceló o el equipo no te reconoció.'; if (n === 'InvalidStateError') return 'Este equipo ya tiene el acceso biométrico activado.'; if (n === 'NotSupportedError' || n === 'SecurityError') return 'Este navegador no permite el acceso biométrico aquí.'; return x?.message || 'No se pudo usar el acceso biométrico.'; },
};
async function bioActivar() {
  document.getElementById('bio-bar')?.remove();
  const o = await api('biometria/opciones', {method: 'POST', body: {}});
  const pk = {...o, challenge: BIO.b64d(o.challenge), user: {...o.user, id: BIO.b64d(o.user.id)}, excludeCredentials: (o.excludeCredentials || []).map(c => ({...c, id: BIO.b64d(c.id)}))};
  let c; try { c = await navigator.credentials.create({publicKey: pk}); } catch (x) { throw new Error(BIO.error(x)); }
  const r = c.response, llave = r.getPublicKey?.(), alg = r.getPublicKeyAlgorithm?.();
  if (!llave || !r.getAuthenticatorData) throw new Error('Este navegador es muy antiguo para el acceso biométrico. Actualízalo y vuelve a intentarlo.');
  const d = await api('biometria', {method: 'POST', body: {id: c.id, clientDataJSON: BIO.b64e(r.clientDataJSON), authenticatorData: BIO.b64e(r.getAuthenticatorData()), publicKey: BIO.b64e(llave), alg, nombre: BIO.nombreEquipo()}});
  BIO.set('activa', c.id); BIO.set('no', '');
  return d;
}
async function bioEntrar(recordar = true) {
  const o = await api('biometria/opciones-entrar', {method: 'POST', body: {}});
  let c; try { c = await navigator.credentials.get({publicKey: {...o, challenge: BIO.b64d(o.challenge)}}); } catch (x) { throw new Error(BIO.error(x)); }
  const r = c.response;
  try { return await api('biometria/entrar', {method: 'POST', body: {id: c.id, clientDataJSON: BIO.b64e(r.clientDataJSON), authenticatorData: BIO.b64e(r.authenticatorData), signature: BIO.b64e(r.signature), recordar}}); }
  catch (x) { if (x.status === 401 && /ya no tiene el acceso biométrico/.test(x.message || '')) BIO.set('activa', ''); throw x; }
}
async function bioVentana() {
  const hay = await BIO.hay();
  const pintar = eqs => {
    const mio = BIO.get('activa').slice(-12), aqui = eqs.some(e => e.credencial === mio);
    if (mio && !aqui) BIO.set('activa', '');
    return modalHead('Acceso biométrico', 'Tus datos biométricos nunca salen del equipo: Ágora solo guarda una llave que el equipo usa después de reconocerte.') + `<div class="form" data-pm-no>
      ${eqs.length ? `<ul class="bio-lista">${eqs.map(e => `<li><span>${icon('finger')}<b>${esc(e.nombre)}</b>${e.credencial === mio ? ' <span class="sc sc-ok">Este equipo</span>' : ''}<small>${e.usado ? 'Usada el ' + esc(new Date(String(e.usado).replace(' ', 'T') + 'Z').toLocaleDateString('es-VE', {day: 'numeric', month: 'short', year: 'numeric'})) : 'Sin usar todavía'}</small></span><button type="button" class="btn btn-sm" data-bio-quitar="${e.id}">Quitar</button></li>`).join('')}</ul>` : '<p class="dialog-copy">Todavía no la activaste en ningún equipo.</p>'}
      ${!hay ? '<p class="dialog-copy">Este equipo o este navegador no tiene acceso biométrico disponible.</p>' : ''}
      <p class="fld-err" role="alert"></p>
      <div class="form-ft"><button type="button" class="btn" data-close>Cerrar</button><span class="grow"></span>${hay && !aqui ? `<button type="button" class="btn btn-cta" data-bio-activar>${icon('finger')}Activar en este equipo</button>` : ''}</div></div>`;
  };
  const enlazar = m => {
    const err = m.querySelector('.fld-err');
    m.querySelector('[data-bio-activar]')?.addEventListener('click', async e => { const b = e.currentTarget; busy(b, true, 'Esperando la verificación…'); err.textContent = ''; try { const d = await bioActivar(); toast('Listo: acceso biométrico activado.'); m.innerHTML = pintar(d.equipos); enlazar(m); } catch (x) { busy(b, false); err.textContent = x.message; } });
    m.querySelectorAll('[data-bio-quitar]').forEach(b => b.addEventListener('click', async () => { busy(b, true, 'Quitando…'); try { const d = await api('biometria', {method: 'DELETE', body: {id: Number(b.dataset.bioQuitar)}}); toast('Equipo quitado.'); m.innerHTML = pintar(d.equipos); enlazar(m); } catch (x) { busy(b, false); err.textContent = x.message; } }));
  };
  let d; try { d = await api('biometria'); } catch (x) { toast(x.message); return; }
  const m = openModal(pintar(d.equipos)).querySelector('[role=dialog]'); enlazar(m);
}
/* Cada vez que se entra (al iniciar sesión o al abrir la app) se pregunta, si en este equipo no está activo en ese momento.
   «Ahora no» vale solo hasta la próxima vez que se entre. Solo en el teléfono y si el equipo tiene acceso biométrico. */
async function bioAviso() {
  try { if (!ME || AGORA_ME?.viendoComo || ME.viendoComo || sessionStorage.getItem('agora.bio.preguntado')) return false; } catch { return false; }
  if (!matchMedia('(max-width: 760px)').matches || document.getElementById('vc-bar') || modal) return false;
  if (!await BIO.hay()) return false;
  let eqs; try { eqs = (await api('biometria')).equipos || []; } catch { return false; }
  const mio = BIO.get('activa').slice(-12);
  if (mio && eqs.some(e => e.credencial === mio)) return false;
  if (mio) BIO.set('activa', '');
  try { sessionStorage.setItem('agora.bio.preguntado', '1'); } catch {}
  if (modal || !ME) return false;
  const m = openModal(modalHead('Activa el acceso biométrico', 'Entra a Ágora en este equipo con un toque, sin clave ni código.') + `<div class="form" data-pm-no>
    <p class="dialog-copy">Tus datos biométricos nunca salen del equipo: Ágora solo guarda una llave que el equipo usa después de reconocerte. Puedes quitarlo cuando quieras desde el menú de tu cuenta.</p>
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button type="button" class="btn" data-close>Ahora no</button><span class="grow"></span><button type="button" class="btn btn-cta" data-bio-si autofocus>${icon('finger')}Activar</button></div></div>`, {cls: 'modal bio-prompt'});
  const err = m.querySelector('.fld-err');
  m.querySelector('[data-bio-si]').onclick = async e => { const bt = e.currentTarget; busy(bt, true, 'Esperando la verificación…'); err.textContent = '';
    try { await bioActivar(); closeModal(); toast('Listo: acceso biométrico activado.'); } catch (x) { busy(bt, false); err.textContent = x.message; } };
  return true;
}
/* Un aviso a la vez: en el teléfono primero el acceso biométrico, luego los avisos push y, si no aplica, instalar (ventana). Espera a que termine un tutorial abierto. */
async function avisosTelefono() {
  for (let i = 0; i < 40 && (window.AgoraTutorial?.activo() || modal); i++) await new Promise(r => setTimeout(r, 1500));
  // 2.34.0 · y los avisos push (teléfono y escritorio). En el ordenador solo se pregunta por los avisos.
  // 2.44.0 · Si no se preguntó nada, la ventana para instalar (ordenador y teléfono); la franja de abajo queda de respaldo en el teléfono.
  try {
    // 2.46.59 · Como el tutorial: con un navegador automatizado no se pregunta solo por la biometría ni los avisos (tapaba las pruebas)
    // salvo agora.avisos.auto. Instalar sigue igual: tiene su propio interruptor (agora.instalar.auto, en instPuede).
    let auto = !navigator.webdriver; if (!auto) { try { auto = localStorage.getItem('agora.avisos.auto') === '1'; } catch { /* modo privado */ } }
    if (!matchMedia('(max-width: 760px)').matches) { if (!auto || !await pushAviso()) instVentana(); return; }
    if (!auto) { if (!instVentana()) instAviso(); return; }
    if (await bioAviso()) return;
    if (await pushAviso()) return;
    if (!instVentana()) instAviso();
  } finally { AVISOS_LISTOS = true; }
}
/* 2.34.0 · Avisos push (pedido del usuario: «tienen que ser push al móvil y al escritorio también»). Web Push estándar, sin tiendas:
   el navegador entrega una suscripción, el servidor la guarda (push) y manda ahí cada notificación de la campana de esa persona
   (Services/Push::entregar, desde el cron). En iPhone solo funciona con Ágora instalada en la pantalla de inicio. */
IC.bellon = '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="M4 2C2.8 3.7 2 5.7 2 8"/><path d="M22 8c0-2.3-.8-4.3-2-6"/>';
const PUSH = {
  soporta: () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
  iosSinInstalar: () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches,
  permiso: () => (window.Notification ? Notification.permission : 'denied'),
  async reg() { const r = await navigator.serviceWorker.getRegistration(); if (r) return r; await navigator.serviceWorker.register('/sw.js'); return navigator.serviceWorker.ready; },
  async sub() { try { return await (await PUSH.reg())?.pushManager.getSubscription() || null; } catch { return null; } },
  clave: t => { const b = atob((t + '='.repeat((4 - t.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); },
  async hash(ep) { try { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ep)); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16); } catch { return ''; } },
};
async function pushActivar(pedir = true) {
  if (!PUSH.soporta()) throw new Error(PUSH.iosSinInstalar() ? 'En iPhone, primero instala Ágora en la pantalla de inicio (Compartir → Agregar a inicio) y ábrela desde ahí.' : 'Este navegador no acepta avisos.');
  let p = PUSH.permiso();
  if (p === 'default' && pedir) p = await Notification.requestPermission();
  if (p !== 'granted') throw new Error(p === 'denied' ? 'Los avisos están bloqueados para Ágora en este navegador. Actívalos en los permisos del sitio (el ícono junto a la dirección) y vuelve a intentarlo.' : 'No diste permiso para los avisos.');
  const {clave} = await api('push/clave'), k = PUSH.clave(clave), reg = await PUSH.reg();
  let sub = await reg.pushManager.getSubscription();
  const kv = sub?.options?.applicationServerKey ? new Uint8Array(sub.options.applicationServerKey) : null;
  if (sub && kv && (kv.length !== k.length || kv.some((x, i) => x !== k[i]))) { await sub.unsubscribe().catch(() => {}); sub = null; }
  if (!sub) sub = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: k});
  const j = sub.toJSON();
  return api('push', {method: 'POST', body: {endpoint: j.endpoint, keys: j.keys, equipo: BIO.nombreEquipo()}});
}
async function pushQuitarEste() {
  const sub = await PUSH.sub(); if (!sub) return;
  try { await api('push', {method: 'DELETE', body: {endpoint: sub.endpoint}}); } catch {}
  await sub.unsubscribe().catch(() => {});
}
async function pushVentana() {
  const sub = await PUSH.sub(); let mio = sub ? await PUSH.hash(sub.endpoint) : '';
  const pintar = eqs => {
    const aqui = !!mio && eqs.some(e => e.hash === mio) && PUSH.permiso() === 'granted';
    const nota = !PUSH.soporta() ? (PUSH.iosSinInstalar() ? 'En iPhone los avisos llegan solo con Ágora instalada: Compartir → Agregar a inicio, y ábrela desde ese ícono.' : 'Este navegador no acepta avisos.')
      : PUSH.permiso() === 'denied' ? 'Los avisos están bloqueados para Ágora en este navegador. Actívalos en los permisos del sitio (el ícono junto a la dirección).' : '';
    return modalHead('Avisos en este equipo', 'Los mensajes y leads nuevos que te tocan, y lo demás de la campana, llegan a este teléfono o computadora aunque Ágora esté cerrada.') + `<div class="form" data-pm-no>
      ${eqs.length ? `<ul class="bio-lista">${eqs.map(e => `<li><span>${icon('bell')}<b>${esc(e.equipo)}</b>${e.hash === mio ? ' <span class="sc sc-ok">Este equipo</span>' : ''}<small>${e.ultimo ? 'Último aviso el ' + esc(new Date(String(e.ultimo).replace(' ', 'T') + 'Z').toLocaleString('es-VE', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'})) : 'Sin avisos todavía'}</small></span><button type="button" class="btn btn-sm" data-push-quitar="${e.id}">Quitar</button></li>`).join('')}</ul>` : '<p class="dialog-copy">Todavía no recibes avisos en ningún equipo.</p>'}
      ${nota ? `<p class="dialog-copy">${esc(nota)}</p>` : ''}
      <p class="fld-err" role="alert"></p>
      <div class="form-ft"><button type="button" class="btn" data-close>Cerrar</button><span class="grow"></span>${eqs.length ? '<button type="button" class="btn" data-push-probar>Probar</button>' : ''}${PUSH.soporta() && PUSH.permiso() !== 'denied' && !aqui ? `<button type="button" class="btn btn-cta" data-push-activar>${icon('bell')}Activar en este equipo</button>` : ''}</div></div>`;
  };
  let d; try { d = await api('push'); } catch (x) { toast(x.message); return; }
  const m = openModal(pintar(d.equipos)).querySelector('[role=dialog]');
  const repintar = eqs => { m.innerHTML = pintar(eqs); enlazar(); };
  const enlazar = () => {
    const err = m.querySelector('.fld-err');
    m.querySelector('[data-push-activar]')?.addEventListener('click', async e => { const b = e.currentTarget; busy(b, true, 'Activando…'); err.textContent = '';
      try { const r = await pushActivar(true); toast('Listo: avisos activados en este equipo.'); const s2 = await PUSH.sub(); mio = s2 ? await PUSH.hash(s2.endpoint) : ''; repintar(r.equipos); } catch (x) { busy(b, false); err.textContent = x.message; } });
    m.querySelector('[data-push-probar]')?.addEventListener('click', async e => { const b = e.currentTarget; busy(b, true, 'Enviando…'); err.textContent = '';
      try { const r = await api('push/probar', {method: 'POST', body: {}}); busy(b, false); toast(r.enviados ? 'Aviso de prueba enviado.' : 'No se pudo enviar.'); if (!r.enviados && r.fallos?.length) err.textContent = r.fallos[0]; } catch (x) { busy(b, false); err.textContent = x.message; } });
    m.querySelectorAll('[data-push-quitar]').forEach(b => b.addEventListener('click', async () => { busy(b, true, 'Quitando…');
      try { const r = await api('push', {method: 'DELETE', body: {id: Number(b.dataset.pushQuitar)}}); const s2 = await PUSH.sub(); if (s2 && !(r.equipos || []).some(x => x.hash === mio)) await s2.unsubscribe().catch(() => {}); toast('Equipo quitado.'); repintar(r.equipos); } catch (x) { busy(b, false); err.textContent = x.message; } }));
  };
  enlazar();
}
/* Al entrar: si el permiso ya está dado, el equipo queda anotado sin preguntar. Si no se ha preguntado, una ventana con «Activar»
   (el permiso del navegador solo se puede pedir con un toque). «Ahora no» vale hasta la próxima vez que se entre. */
async function pushAviso() {
  try { if (!ME || AGORA_ME?.viendoComo || ME.viendoComo || !PUSH.soporta()) return false; } catch { return false; }
  if (PUSH.permiso() === 'granted') { pushActivar(false).catch(() => {}); return false; }
  if (PUSH.permiso() === 'denied' || modal || document.getElementById('vc-bar')) return false;
  try { if (sessionStorage.getItem('agora.push.preguntado')) return false; sessionStorage.setItem('agora.push.preguntado', '1'); } catch { return false; }
  const m = openModal(modalHead('Activa los avisos', 'Entérate al momento de los mensajes y leads nuevos que te tocan, aunque Ágora esté cerrada.') + `<div class="form" data-pm-no>
    <p class="dialog-copy">Llegan a este equipo como avisos del sistema. Solo los tuyos: lo que tienes asignado y lo que pasa en tu espacio. Puedes quitarlos cuando quieras desde el menú de tu cuenta.</p>
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button type="button" class="btn" data-close>Ahora no</button><span class="grow"></span><button type="button" class="btn btn-cta" data-push-si autofocus>${icon('bell')}Activar</button></div></div>`, {cls: 'modal bio-prompt push-prompt'});
  const err = m.querySelector('.fld-err');
  m.querySelector('[data-push-si]').onclick = async e => { const bt = e.currentTarget; busy(bt, true, 'Activando…'); err.textContent = '';
    try { await pushActivar(true); closeModal(); toast('Listo: avisos activados en este equipo.'); } catch (x) { busy(bt, false); err.textContent = x.message; } };
  return true;
}
/* El trabajador de servicio avisa que llegó algo (la campana se actualiza) o que se tocó un aviso con Ágora abierta (ir sin recargar). */
navigator.serviceWorker?.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'agora-aviso') { NOTIF.enCurso = false; notifCargar(); }
  if (d.type === 'agora-ir' && typeof d.path === 'string' && /^\/[A-Za-z0-9/_-]{0,120}$/.test(d.path)) go(d.path);
});
/* «Entrar como»: operar con los permisos de la persona de la subcuenta. */
function entrarComo(u) {
  if (!esSuperAdmin()) return;
  const s = openModal(modalHead('Entrar como ' + esc(u.nombre), esc(ROLES_SISTEMA[u.rol]?.l || u.rol)) + `<div class="form"><p class="dialog-copy">Podrás ver y usar los módulos de <b>${esc(u.nombre)}</b> con sus permisos y datos. Cada acción queda registrada a tu nombre en la auditoría. Puedes volver a tu cuenta en cualquier momento. La sesión termina después de 2 horas.</p><p class="fld-err" role="alert"></p><div class="form-ft"><span class="grow"></span><button type="button" class="btn" data-close>Cancelar</button><button type="button" class="btn btn-cta" data-vc-ir>${icon('eye')}Entrar como ${esc(u.nombre)}</button></div></div>`);
  s.querySelector('[data-vc-ir]').onclick = async e => {
    const b = e.currentTarget; busy(b, true, 'Entrando…');
    try { await agoraApi('agency/entrar-como', {method: 'POST', body: {userId: u.id, tenantId: window.agoraWorkspace?.()}}); location.href = '/centro'; }
    catch (x) { busy(b, false); s.querySelector('.fld-err').textContent = x.message; }
  };
}
function vcFranja() {
  const v = AGORA_ME?.viendoComo; let bar = document.getElementById('vc-bar');
  document.body.classList.toggle('viendo-como', !!v);
  if (!v) { bar?.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'vc-bar'; bar.setAttribute('role', 'status'); document.body.prepend(bar); }
  bar.innerHTML = `<span>${icon('eye')}Estás actuando como <b>${esc(v.nombre)}</b> · ${esc(ROLES_SISTEMA[v.rol]?.l || v.rol)} · ${esc(v.subcuenta)}</span><button type="button" class="btn btn-sm" data-vc-salir>Volver a mi cuenta</button>`;
  bar.querySelector('[data-vc-salir]').onclick = async e => {
    const boton = e.currentTarget;
    busy(boton, true, 'Saliendo…');
    try { await agoraApi('entrar-como/salir', {method: 'POST', body: {}}); location.href = '/usuarios'; }
    catch (error) {
      if (error.status === 409) { location.reload(); return; }
      busy(boton, false); toast(error.message);
    }
  };
}
async function bootAgora() {
  if (!AG_READY) return;
  try { AGORA_ME = await agoraApi('me'); } catch { AGORA_ME = null; }
  try { vcFranja(); } catch {}
  if (AGORA_ME?.claveTemporal && !AGORA_ME.viendoComo) setTimeout(claveCrearModal, 600); // 2.39.0 · entró con una clave temporal
  setTimeout(() => { avisosTelefono().catch(() => {}); }, 4000); // 2.32.0
  if (!AGORA_ME) { AGORA_CONN = []; ws?.reset(); return; }
  ws.setProfile(AGORA_ME);
  try {
    const {items, reason} = await agoraApi('workspace/connections');
    AGORA_CONN = Array.isArray(items) ? items : [];
    AGORA_REASON = reason || null;
    ws.setConnections(AGORA_CONN, AGORA_REASON);
  } catch { AGORA_CONN = []; ws.setConnections([]); }
  // En Agencia no hay subcuenta activa: la alerta de ventas se arranca al entrar a una.
  if (!(esSuperAdmin() && AGENCY_CONTEXT)) { try { AG.startWonAlert(); } catch { /* la alerta nunca estorba */ } }
}
function resetAccountData() {
  NAV_EPOCH++; GEN++;
  if(typeof GOV !== 'undefined') GOV={team:null,studio:null};
  if(typeof UI_TEXTS !== 'undefined') UI_TEXTS={global:{},tenant:{}};
  for (const controller of NAV_REQUESTS) controller.abort();
  NAV_REQUESTS.clear();
  disposeAgora(); closeAll(); cerrarAthena(); athLog = [];
  window.dispatchEvent(new Event('agora:account-changing'));
  DATA.reset();
  DATOS = {resumen:null,dia:null,ads:null,eficacia:null,tareas:null,auditoria:null,usuarios:null};
  PERMISOS_CONFIG = null; ESPACIO = null;
  unread = 0; wonPendientes = 0;
  if (ws) { ws.pendingFilter = null; ws.pendingConversation = null; ws.pendingOppTab = null; }
  if (TB) Object.assign(TB, {estado:'vacio',error:'',api:null,carga:null,cfg:{},notas:{}});
  Object.keys(state).forEach(k => delete state[k]);
  Object.assign(state, JSON.parse(JSON.stringify(INITIAL_VIEW_STATE)));
}
async function cambiarSubcuenta(id) {
  if (SWITCHING) return false;
  if (!esSuperAdmin() || !ws || !AGORA_CONN.some(c => String(c.id) === String(id))) { toast('Esta subcuenta no está autorizada para tu usuario.'); return false; }
  SWITCHING = true;
  resetAccountData();
  topbar(); paint(loading());
  try {
    const result = await agoraApi('workspace/active', {method:'POST', body:{connectionId:id}});
    if ((!result || typeof result !== 'object') || result.ok === false || (result.accountId != null && String(result.accountId) !== String(id))) throw new Error('El servidor no confirmó la subcuenta solicitada.');
    // Elegir otra vez la cuenta actual es válido; select solo notifica cambios reales.
    if (String(ws.current()) !== String(id) && !ws.select(id)) throw new Error('No se pudo seleccionar la subcuenta.');
    await bootEspacio();
    const recentKey = 'agency-recent:' + String(ME?.id || '');
    const previous = store.get(recentKey, []);
    store.set(recentKey, [String(id), ...(Array.isArray(previous) ? previous : []).filter(value => String(value) !== String(id))].slice(0,4));
    AGENCY_CONTEXT = false;
    SWITCHING = false;
    await loadUiTexts();
    go('/centro');
    try { AG.startWonAlert(); } catch { /* la navegación no depende del aviso */ }
    toast('Subcuenta activa: ' + (ws.name() || id));
    return true;
  } catch (err) {
    // Una respuesta perdida puede haber activado la cuenta en el servidor: se exige
    // una nueva selección confirmada, sin mostrar datos bajo una identidad dudosa.
    resetAccountData(); AGENCY_CONTEXT = true; SWITCHING = false;
    go('/agencia', {replace:true});
    toast('No se pudo confirmar el acceso. Selecciona la subcuenta para reintentar. ' + err.message);
    return false;
  } finally { SWITCHING = false; }
}
/** El nombre y el logo del cliente, que el SuperAdmin sube desde Usuarios y roles. */
async function bootEspacio() {
  try { ESPACIO = await agoraApi('workspace/branding'); }
  catch { ESPACIO = null; }
}

/* =====================================================================================
   Módulos propios de Agora Digital App
   -------------------------------------------------------------------------------------
   Resumen (el pulso del negocio), Tareas, Auditoría y Usuarios y roles. Escritos con las
   piezas del sistema de diseño: .hero, .micro, .panel, .bars, .tw, .seg, .lt, svg.chart.

   Cada uno lee su propia ruta del servidor. Las formas de respuesta están documentadas
   en construccion/API.md; mientras el servidor no las tenga, el archivo de pruebas las
   responde con datos inventados.
   ===================================================================================== */

var DATOS = {resumen: null, dia: null, ads: null, eficacia: null, tareas: null, auditoria: null, usuarios: null};

/* ---------- Dinero del negocio: «US$ 285», «−US$ 783» ---------- */
const usd = v => {
  if (v === null || v === undefined || v === '' || !isFinite(Number(v))) return '—';
  const n = Number(v), abs = Math.abs(n);
  const cifra = Math.abs(abs % 1) > 0.004 ? NF.format(abs) : NI.format(Math.round(abs));
  return (n < 0 ? '−' : '') + 'US$ ' + cifra;
};
const firmado = v => (Number(v) > 0 ? '+' : '') + usd(v);

/* ---------- Paleta de los gráficos de reparto ---------- */
/* 2.12.0 · Escala de Ágora (manual de marca): vino, azul profundo, oro y sus tonos. Distingue asesores y fuentes sin un carnaval de colores. */
const PAL = ['var(--ag-1)', 'var(--ag-2)', 'var(--ag-4)', 'var(--ag-5)', 'var(--ag-6)', 'var(--ag-7)', 'var(--ag-8)']; // 2.12.3: dos familias (vino y azul profundo) y sus tonos; sin oro

/**
 * Rueda de reparto con su leyenda al lado. `items`: [{l, n}].
 * Se usa para las conversaciones sin leer por asesor, la fuente de los leads
 * y los leads asignados por usuario.
 */
function donut(items, {centro = '', rotulo = '', vacio = ''} = {}) {
  const lista = (items || []).filter(x => Number(x.n) > 0);
  const suma = lista.reduce((a, b) => a + Number(b.n), 0);
  if (!suma) return vacio ? `<p class="empty empty-sobrio">${esc(vacio)}</p>` : `<p class="empty"><b>Sin datos todavía</b>${esc(rotulo || 'No hay nada que repartir en este periodo.')}</p>`;
  const R = 52, C = 2 * Math.PI * R;
  let corrido = 0;
  const arcos = lista.map((it, i) => {
    const largo = (Number(it.n) / suma) * C;
    const arco = `<circle data-i="${i}" cx="70" cy="70" r="${R}" fill="none" stroke="${PAL[i % PAL.length]}" stroke-width="17" stroke-dasharray="${largo.toFixed(2)} ${(C - largo).toFixed(2)}" stroke-dashoffset="${(-corrido).toFixed(2)}" transform="rotate(-90 70 70)"><title>${esc(it.l)}: ${int(it.n)}</title></circle>`;
    corrido += largo;
    return arco;
  }).join('');
  return `<div class="dn">
    <svg class="dn-svg" viewBox="0 0 140 140" role="img" aria-label="${esc(rotulo || 'Reparto')}: ${esc(lista.map(x => `${x.l}, ${x.n}`).join('; '))}">
      <circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--fill-3)" stroke-width="17"></circle>${arcos}
      <text x="70" y="70" class="dn-c" text-anchor="middle" dominant-baseline="central">${esc(centro || int(suma))}</text>
    </svg>
    <ul class="dn-lg">${lista.map((it, i) => `<li data-i="${i}"><i style="background:${PAL[i % PAL.length]}" aria-hidden="true"></i><span>${esc(it.l)}</span><b>${int(it.n)}</b></li>`).join('')}</ul>
  </div>`;
}

/** Línea con área, para la evolución del ingreso recurrente. `serie`: [{ym, v}]. */
function lineaArea(serie, {formato = usd} = {}) {
  const pts = (serie || []).filter(p => p && isFinite(Number(p.v)));
  if (pts.length < 2) return `<p class="empty"><b>Hace falta más historia</b>Con un solo mes todavía no hay línea que dibujar.</p>`;
  const W = 620, H = 260, L = 64, Rm = 14, T = 18, B = 34;
  const w = W - L - Rm, h = H - T - B;
  const vals = pts.map(p => Number(p.v));
  const tope = Math.max(...vals), piso = Math.min(0, ...vals);
  const esc10 = v => { const p = 10 ** Math.floor(Math.log10(v || 1)); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
  const alto = esc10(tope || 1);
  const x = i => L + (pts.length === 1 ? w / 2 : (i * w) / (pts.length - 1));
  const y = v => T + h - ((v - piso) / ((alto - piso) || 1)) * h;
  let rejilla = '';
  for (let k = 0; k <= 3; k++) {
    const v = piso + ((alto - piso) * k) / 3;
    rejilla += `<line class="gl" x1="${L}" x2="${W - Rm}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke-dasharray="3 5"/><text x="${L - 10}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${esc(formato(v))}</text>`;
  }
  const linea = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(Number(p.v)).toFixed(1)}`).join(' ');
  const area = `${linea} L${x(pts.length - 1).toFixed(1)} ${y(piso).toFixed(1)} L${x(0).toFixed(1)} ${y(piso).toFixed(1)} Z`;
  const puntos = pts.map((p, i) => `<circle class="ln-p" cx="${x(i).toFixed(1)}" cy="${y(Number(p.v)).toFixed(1)}" r="5"><title>${esc(mesNombre(p.ym))}: ${esc(formato(Number(p.v)))}</title></circle>`).join('');
  const rotulos = pts.map((p, i) => `<text x="${x(i).toFixed(1)}" y="${H - 10}" text-anchor="middle">${esc(mesCorto(p.ym))}</text>`).join('');
  return `<svg class="chart ln" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución del ingreso recurrente: ${pts.map(p => `${mesCorto(p.ym)}, ${formato(Number(p.v))}`).join('; ')}">
    ${rejilla}<path class="ln-a" d="${area}"/><path class="ln-l" d="${linea}"/>${puntos}${rotulos}</svg>`;
}

/** Barras horizontales con la primitiva del sistema. `items`: [{l, v, texto}]. */
function barras(items) {
  const lista = items || [];
  if (!lista.length) return `<p class="empty"><b>Sin movimiento</b>No hay nada que mostrar en este periodo.</p>`;
  const tope = Math.max(1, ...lista.map(i => Number(i.v) || 0));
  return `<div class="bars">${lista.map(i => `<div class="bar-row"><span class="lab" title="${esc(i.l)}">${esc(i.l)}</span><span class="track"><span class="fill" style="width:${Math.min(100, (100 * (Number(i.v) || 0)) / tope).toFixed(1)}%"></span></span><span class="val">${esc(i.texto)}</span></div>`).join('')}</div>`;
}

/* =====================================================================================
   Resumen · el pulso del negocio
   ===================================================================================== */
const cargarResumen = async (forzar) => {
  if (!forzar && DATOS.resumen && DATOS.resumen.period === PERIODO) return DATOS.resumen;
  if (!esSuperAdmin()) return null; // Agora New App: el resumen solo lo ven dueña y superadmin (el servidor responde 403 al resto)
  const d = await agoraApi(`workspace/resumen?period=${encodeURIComponent(PERIODO)}`);
  DATOS.resumen = {...d, period: PERIODO};
  return DATOS.resumen;
};

/* La pantalla de inicio la arma ahora el módulo Gestión Comercial (tablero.js);
   de aquí solo se conserva cargarResumen(), que trae la identidad del espacio. */

/* =====================================================================================
   Tareas · lo que cada ejecutivo tiene pendiente
   ===================================================================================== */
const cargarTareas = async forzar => {
  if (!forzar && DATOS.tareas) return DATOS.tareas;
  const d = await agoraApi(`workspace/tareas?period=${encodeURIComponent(PERIODO)}`);
  DATOS.tareas = Array.isArray(d.items) ? d.items : [];
  DATOS.tareasResumen = d.resumen || null;
  return DATOS.tareas;
};
const tareasPendientes = () => (DATOS.tareas || []).filter(t => t.estado !== 'hecha').length || null;
const hoyYMD = () => new Date().toISOString().slice(0, 10);
const ORIGEN = {recordatorio: 'Recordatorio de chat', manual: 'Creada a mano', sistema: 'Del sistema', convenio: 'Convenio'};

V.tareas = {
  need: () => cargarTareas(),
  render() {
    const st = state.tareas;
    const lede = 'Lo que cada ejecutivo tiene por delante. Los recordatorios que pones en un chat caen aquí solos.';
    const acts = `<button class="btn btn-cta" type="button" data-tarea-nueva>${icon('plus')}Nueva tarea</button>`;
    const cabeza = head('Seguimiento', 'Tareas', lede, acts);
    if (this.error) return cabeza + failed(this.error);
    if (!DATOS.tareas) return cabeza + loading();

    const todas = DATOS.tareas, hoy = hoyYMD();
    const abiertas = todas.filter(t => t.estado !== 'hecha');
    const vencidas = abiertas.filter(t => t.vence && t.vence < hoy);
    const deHoy = abiertas.filter(t => t.vence === hoy);
    const hechas = todas.filter(t => t.estado === 'hecha');
    const responsables = [...new Set(todas.map(t => t.responsable).filter(Boolean))];

    const q = norm(st.q);
    let filas = todas.filter(t => {
      if (st.estado === 'abiertas' && t.estado === 'hecha') return false;
      if (st.estado === 'vencidas' && !(t.estado !== 'hecha' && t.vence && t.vence < hoy)) return false;
      if (st.estado === 'hoy' && t.vence !== hoy) return false;
      if (st.estado === 'hechas' && t.estado !== 'hecha') return false;
      if (st.resp && t.responsable !== st.resp) return false;
      return !q || norm(`${t.titulo} ${t.contacto || ''} ${t.responsable || ''}`).includes(q);
    });
    filas = sortRows(filas, st);

    const cols = [
      {k: 'titulo', l: 'Tarea', sort: 1, f: (v, r) => `<span class="who-cell"><b>${esc(v)}</b><small>${esc(ORIGEN[r.origen] || 'Tarea')}${r.detalle ? ' · ' + esc(r.detalle) : ''}</small></span>`},
      {k: 'contacto', l: 'Contacto', f: (v, r) => v ? `<button class="lnk-btn" type="button" data-tarea-chat="${esc(r.conversationId || '')}" data-contacto="${esc(r.contactId || '')}">${esc(v)}</button>` : '<span class="muted">—</span>'},
      {k: 'responsable', l: 'Responsable', sort: 1, f: v => esc(v || 'Sin asignar')},
      {k: 'vence', l: 'Vence', sort: 1, f: (v, r) => {
        if (!v) return '<span class="muted">Sin fecha</span>';
        const tarde = r.estado !== 'hecha' && v < hoy;
        return `<span class="${tarde ? 'down' : ''}" title="${esc(v)}">${esc(fday(v))}${r.hora ? ' · ' + esc(r.hora) : ''}</span>`;
      }},
      {k: 'estado', l: 'Estado', f: v => v === 'hecha' ? '<span class="lt lt-ok"><i aria-hidden="true"></i>Hecha</span>' : '<span class="lt lt-warn"><i aria-hidden="true"></i>Pendiente</span>'},
      {k: 'id', l: '', cls: 'act', f: (v, r) => r.estado === 'hecha'
        ? `<button class="btn btn-sm" type="button" data-tarea-abrir="${esc(v)}">Reabrir</button>`
        : `<button class="btn btn-sm btn-tint" type="button" aria-label="Marcar hecha" data-tarea-hecha="${esc(v)}">${icon('check')}<span>Marcar hecha</span></button>`},
    ];

    return cabeza
      + `<div class="grid g4">
        ${metric('Para hoy', int(deHoy.length), deHoy.length ? 'Escribe o llama hoy mismo' : 'Nada vence hoy', {filter: 'hoy', on: st.estado === 'hoy'})}
        ${metric('Vencidas', int(vencidas.length), vencidas.length ? 'Pasó la fecha y siguen abiertas' : 'Ninguna atrasada', {filter: 'vencidas', on: st.estado === 'vencidas'})}
        ${metric('Abiertas', int(abiertas.length), `${int(todas.length)} en total`, {filter: 'abiertas', on: st.estado === 'abiertas'})}
        ${metric('Hechas', int(hechas.length), 'En este periodo', {filter: 'hechas', on: st.estado === 'hechas'})}
      </div>`
      + `<section class="panel mt"><div class="tools">${searchFld(st.q, 'Tarea, contacto o responsable')}
          <label class="fld">Responsable<select data-f="resp"><option value="">Todos</option>${responsables.map(r => `<option value="${esc(r)}" ${st.resp === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></label>
          ${st.q || st.resp || st.estado ? '<button class="btn clear" type="button" data-clear>Quitar filtros</button>' : ''}</div>
        ${table(cols, filas, {sortKey: st.sk, sortDir: st.sd, empty: '<b>No hay tareas con estos filtros</b>Prueba con otro responsable o quita los filtros.'})}
        <p class="src">Los recordatorios que pones desde un chat aparecen aquí y dejan la conversación de primera en la bandeja hasta que escribes.</p></section>`;
  },
};

function tareaModal(previa) {
  const hoy = hoyYMD();
  const s = openModal(modalHead(previa?.titulo ? 'Editar tarea' : 'Nueva tarea', 'Queda a nombre de quien la tiene que hacer, con su fecha.') + `<form class="form" novalidate>
    <label class="fld">¿Qué hay que hacer?<input name="titulo" value="${esc(previa?.titulo || '')}" autofocus placeholder="Llamar para confirmar la inscripción"></label>
    <label class="fld">Detalle (opcional)<input name="detalle" value="${esc(previa?.detalle || '')}" placeholder="Quedó en responder después de hablar con su esposo"></label>
    <div class="grid g2">
      <label class="fld">Fecha<input name="vence" type="date" value="${esc(previa?.vence || hoy)}" min="${hoy}"></label>
      <label class="fld">Hora<input name="hora" type="time" value="${esc(previa?.hora || '09:00')}"></label>
    </div>
    <label class="fld">Responsable<input name="responsable" value="${esc(previa?.responsable || quienSoy())}"></label>
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Guardar tarea</button></div></form>`);
  const f = s.querySelector('form');
  f.onsubmit = async ev => {
    ev.preventDefault();
    const fd = Object.fromEntries(new FormData(f)), err = f.querySelector('.fld-err');
    if (!fd.titulo.trim()) { err.textContent = 'Escribe qué hay que hacer.'; return; }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try {
      await agoraApi('workspace/tareas', {method: 'POST', body: {...fd, origen: previa?.origen || 'manual', contactId: previa?.contactId || null, conversationId: previa?.conversationId || null}});
      closeModal(); await cargarTareas(true); repaint(); toast('Tarea guardada.');
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
async function cambiarTarea(id, estado) {
  try { await agoraApi(`workspace/tareas/${encodeURIComponent(id)}/estado`, {method: 'POST', body: {estado}}); await cargarTareas(true); repaint(); toast(estado === 'hecha' ? 'Tarea marcada como hecha.' : 'Tarea reabierta.'); }
  catch (x) { toast(x.message); }
}

/* =====================================================================================
   Auditoría · la trazabilidad
   ===================================================================================== */
const MODULOS_AUD = {contacto: 'Contactos', conversacion: 'Conversaciones', oportunidad: 'Oportunidades', convenio: 'Contratos', usuario: 'Usuarios', ajuste: 'Ajustes', sesion: 'Acceso'};
const ACCION_TONO = {creo: 'ok', edito: 'info', elimino: 'bad', envio: 'info', firmo: 'ok', entro: 'gray', salio: 'gray', asigno: 'info', exporto: 'warn', bloqueo: 'bad'};
const cargarAuditoria = async forzar => {
  if (!forzar && DATOS.auditoria) return DATOS.auditoria;
  const st = state.auditoria;
  const d = await agoraApi(`workspace/auditoria?period=${encodeURIComponent(PERIODO)}${st.modulo ? '&modulo=' + encodeURIComponent(st.modulo) : ''}`);
  DATOS.auditoria = Array.isArray(d.items) ? d.items : [];
  DATOS.auditoriaResumen = d.resumen || null;
  return DATOS.auditoria;
};

V.auditoria = {
  need: () => cargarAuditoria(),
  render() {
    const st = state.auditoria;
    const lede = 'Quién tocó cada contacto, qué cambió, cuándo y desde dónde. Nada se borra de aquí.';
    const acts = `<button class="btn" type="button" data-aud-exportar>${icon('download')}Exportar</button><button class="btn" type="button" data-aud-recargar>${icon('refresh')}Actualizar</button>`;
    const cabeza = head('Trazabilidad', 'Auditoría', lede, acts);
    if (this.error) return cabeza + failed(this.error);
    if (!DATOS.auditoria) return cabeza + loading();

    const todos = DATOS.auditoria, hoy = new Date().toDateString();
    const deHoy = todos.filter(e => utc(e.at)?.toDateString() === hoy);
    const contactos = new Set(todos.filter(e => e.contactId).map(e => e.contactId));
    const actores = [...new Set(todos.map(e => e.actor).filter(Boolean))];
    const sensibles = todos.filter(e => ['elimino', 'exporto', 'bloqueo'].includes(e.accion));

    const q = norm(st.q);
    const filas = todos.filter(e => (!st.modulo || e.modulo === st.modulo) && (!st.actor || e.actor === st.actor)
      && (!q || norm(`${e.actor} ${e.objeto || ''} ${e.contacto || ''} ${e.detalle || ''}`).includes(q)));
    const per = erpPagina(50), pagina = filas.slice(st.p * per, st.p * per + per);

    const cols = [
      {k: 'at', l: 'Cuándo', f: v => `<span class="who-cell"><b>${esc(when(v))}</b><small>${esc(fstamp(v))}</small></span>`},
      {k: 'actor', l: 'Quién', f: (v, r) => `<span class="who-cell"><b>${esc(v)}</b><small>${esc(r.rol || '')}</small></span>`},
      {k: 'accion', l: 'Qué hizo', f: (v, r) => `<span class="sc sc-${ACCION_TONO[v] || 'gray'}">${esc(r.accionTexto || accionLegible(v))}</span>`},
      {k: 'modulo', l: 'Módulo', f: v => esc(MODULOS_AUD[v] || v)},
      {k: 'objeto', l: 'Sobre qué', f: (v, r) => r.contacto
        ? `<span class="who-cell"><b>${esc(r.contacto)}</b><small>${esc(v || '')}</small></span>`
        : `<span>${esc(v || '—')}</span>`},
      {k: 'id', l: '', cls: 'act', f: (v, r) => `<button class="btn btn-sm" type="button" data-aud="${esc(v)}">Ver</button>`},
    ];

    return cabeza
      + `<div class="grid g4">
        ${metric('Movimientos hoy', int(deHoy.length), `${int(todos.length)} en ${esc(mesNombre(PERIODO).toLowerCase())}`)}
        ${metric('Contactos tocados', int(contactos.size), 'Fichas con algún cambio')}
        ${metric('Personas activas', int(actores.length), 'Dejaron rastro en el periodo')}
        ${metric('Acciones delicadas', int(sensibles.length), 'Borrados, exportaciones y bloqueos')}
      </div>`
      + `<section class="panel mt"><div class="tools">${searchFld(st.q, 'Persona, contacto o detalle')}
          <label class="fld">Módulo<select data-f="modulo"><option value="">Todos</option>${Object.keys(MODULOS_AUD).map(m => `<option value="${m}" ${st.modulo === m ? 'selected' : ''}>${esc(MODULOS_AUD[m])}</option>`).join('')}</select></label>
          <label class="fld">Persona<select data-f="actor"><option value="">Todas</option>${actores.map(a => `<option value="${esc(a)}" ${st.actor === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></label>
          ${st.q || st.modulo || st.actor ? '<button class="btn clear" type="button" data-clear>Quitar filtros</button>' : ''}</div>
        ${table(cols, pagina, {empty: '<b>No hay movimientos con estos filtros</b>Prueba con otro módulo o con otra persona.'})}${pager(st, filas.length, per)}
        <p class="src">El registro se guarda completo en el servidor; aquí se muestran los del periodo elegido.</p></section>`;
  },
};

function auditoriaDetalle(id) {
  const e = (DATOS.auditoria || []).find(x => String(x.id) === String(id));
  if (!e) return;
  const cambios = e.antes || e.despues
    ? `<h4 class="h4">Qué cambió</h4><div class="tw"><table><thead><tr><th>Campo</th><th>Antes</th><th>Después</th></tr></thead><tbody>${
      Object.keys({...(e.antes || {}), ...(e.despues || {})}).map(k => `<tr><td>${esc(k)}</td><td class="muted">${esc(String((e.antes || {})[k] ?? '—'))}</td><td><b class="strong">${esc(String((e.despues || {})[k] ?? '—'))}</b></td></tr>`).join('')
    }</tbody></table></div>` : '';
  openModal(modalHead(esc(e.accionTexto || e.accion), esc(fstamp(e.at)))
    + kv([
      ['Persona', `${esc(e.actor)}${e.rol ? ' · ' + esc(e.rol) : ''}`],
      ['Módulo', esc(MODULOS_AUD[e.modulo] || e.modulo)],
      ['Sobre qué', esc(e.objeto || '—')],
      ['Contacto', e.contacto ? esc(e.contacto) : '—'],
      ['Desde dónde', `${esc(e.dispositivo || 'Desconocido')}${e.ip ? ' · ' + esc(e.ip) : ''}`],
      ['Origen', esc(e.origen === 'ghl' ? 'Go High Level' : e.origen || 'Sistema')],
    ])
    + cambios
    + `<div class="form-ft">${e.contactId ? `<button class="btn btn-tint" type="button" data-aud-contacto="${esc(e.contactId)}">${icon('user')}Abrir la ficha</button>` : ''}<button class="btn" type="button" data-close>Cerrar</button></div>`);
}

/* =====================================================================================
   El tablero comercial, tal como vino, con el puente del sistema
   ===================================================================================== */
const tbIr = p => go(p);

function montarTablero(D, A) {
/* Dentro del tablero, «render» repinta el módulo, «region» solo la zona de la tabla y
   «go» navega a otro módulo del tablero por su identificador. */
const render = () => TB.repintar();
const region = () => TB.region();
const go = id => tbIr(tbPath(id));

/* ---------- Ayudas de formato y números (tablero comercial, líneas 10-35) ---------- */
/* $, $$, esc, norm e icon vienen del panel. */
const NF = (a, b) => new Intl.NumberFormat('es-VE', {minimumFractionDigits: a, maximumFractionDigits: b});
const f0 = NF(0, 0), f1 = NF(1, 1), f2 = NF(2, 2);
const usd = c => c == null ? '—' : (c < 0 ? '−US$ ' : 'US$ ') + f2.format(Math.abs(c) / 100);
const usdK = c => 'US$ ' + (Math.abs(c) >= 100000 ? f1.format(c / 100000) + ' mil' : f0.format(c / 100));
const int = n => n == null || n === '' ? '—' : f0.format(n);
const pct = (x, d = 1) => x == null || typeof x !== 'number' || !isFinite(x) ? (typeof x === 'string' ? x : '—') : NF(d, d).format(x * 100) + ' %';
const sum = (a, k) => a.reduce((n, r) => n + (k ? (r[k] || 0) : (r || 0)), 0);
const MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const objs = t => t ? t.rows.map(r => Object.fromEntries(t.cols.map((c, i) => [c, r[i]]))) : [];
const cleanName = s => String(s).replace(/^(Br\.|Lic\.|Lcda\.|Lcdo\.|T\.S\.U)\s*/, '').replace(/\s+/g, ' ').trim();
const titleCase = s => String(s).toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
const item = (list, label) => (list.find(x => String(x[0]).toLowerCase().startsWith(label.toLowerCase())) || [])[1];
const dmy = s => s ? s.slice(0, 10).split('-').reverse().join('/') : '—';
const first = s => norm(cleanName(s)).split(' ')[0];
const ME = A.session();
const can = id => A.can(id);
/* ---------- Memoria de datos por mes (tablero comercial, líneas 44-134) ---------- */
const PROPIAS = !can('ver.ventas') && can('ver.ventas.propias');
const pad2 = n => String(n).padStart(2, '0');
const keyOf = (y, m) => `${y}-${pad2(m + 1)}`;
const parseKey = k => ({y: +k.slice(0, 4), m: +k.slice(5, 7) - 1});
const yearOfTitle = t => +(String(t).match(/\b(20\d\d)\b/) || [])[1] || new Date().getFullYear();
const monthOfTitle = t => MES.findIndex(m => norm(t).includes(norm(m)));
const REPS = {};
for (const [k, r] of Object.entries(D.reports || {})) {
  if (!r.gc) continue;
  const key = k !== '_' ? k : keyOf(yearOfTitle(r.gc.title), Math.max(0, monthOfTitle(r.gc.title)));
  REPS[key] = r;
}
const REPKEYS = Object.keys(REPS).sort();
if (!REPKEYS.length) throw new Error('Este archivo no trae ningún reporte de gestión.');
/* Histórico por año: {2025: [{v, p} × 12], 2026: [...]}. Los reportes más recientes completan y corrigen a los anteriores. */
const HISTY = {};
for (const key of REPKEYS) {
  const ry = parseKey(key).y;
  REPS[key].hist.rows.forEach((r, i) => {
    for (const [y, v, p] of [[ry - 1, r[1], r[2]], [ry, r[3], r[4]]]) {
      const row = (HISTY[y] ||= Array.from({length: 12}, () => ({v: null, p: null})))[i];
      if (v != null) row.v = v; if (p != null) row.p = p;
    }
  });
}
const hv = (y, m) => HISTY[y]?.[m] || {v: null, p: null};
const INVY = parseKey(REPKEYS.at(-1)).y;              // la facturación viene del reporte más reciente
const INV = objs(D.inv);
const invMonths = [...new Set(INV.map(r => r.mes))].sort((a, b) => a - b);
const invBy = (k, rows = INV) => Object.entries(rows.reduce((m, r) => { const g = m[r[k] || 'Sin dato'] ||= {n: 0, v: 0}; g.n++; g.v += r.monto || 0; return m; }, {})).map(([l, g]) => ({l, ...g}));
const notes = () => A.notes();
const TODAY = new Date();
const TODAYA = TODAY.getFullYear() * 12 + TODAY.getMonth();
const absOf = (y, m) => y * 12 + m;
const MINA = absOf(Math.min(...Object.keys(HISTY).map(Number), ...REPKEYS.map(k => parseKey(k).y)), 0);
const MAXA = Math.max(TODAYA + 1, ...REPKEYS.map(k => { const p = parseKey(k); return absOf(p.y, p.m); }));
const statusOf = a => { const y = Math.floor(a / 12), m = a % 12; return REPS[keyOf(y, m)] ? 'rep' : a > TODAYA ? 'proj' : a === TODAYA ? 'cur' : hv(y, m).v != null ? 'hist' : 'none'; };

/* Estado del período y cifras derivadas (se recalculan en applyPeriod) */
let DY, P, CUT, REPY, REPKEY, CURM, NEXTM;
let HAS, SALES, CAT, hist, lastIdx, GT, ADV, ytd25, ytd26, cur, metaReal, metaIdeal, pup, ocu, rent, C, ISSUES, HOJAS;
const isProj = m => absOf(DY, m) > TODAYA;
const HASREP = () => REPKEY === keyOf(DY, P);
const repLabel = () => `${MES[CUT].toLowerCase()} de ${REPY}`;
const repAbs = () => absOf(REPY, CUT);
const hojaOf = name => HOJAS.find(x => first(x) === first(name));
const openIssues = () => ISSUES.filter(i => !notes()[i.id]?.resuelta);
/* Serie de los últimos n meses hasta el período elegido, cruzando de año si hace falta */
const seriesBack = n => Array.from({length: n}, (_, i) => { const a = absOf(DY, P) - (n - 1 - i), y = Math.floor(a / 12), m = a % 12; return {mes: y !== DY ? `${MES[m].slice(0, 3)} ${String(y).slice(2)}` : MES[m], v26: hv(y, m).v, v25: hv(y - 1, m).v, p26: hv(y, m).p, p25: hv(y - 1, m).p}; });
function applyPeriod() {
  const key = keyOf(DY, P);
  REPKEY = REPS[key] ? key : (REPKEYS.filter(k => k <= key).at(-1) || REPKEYS[0]);
  ({y: REPY, m: CUT} = parseKey(REPKEY));
  const r = REPS[REPKEY];
  Object.assign(D, r);
  HAS = {facturas: !!D.inv && DY === INVY, costos: !!r.costs, calidad: !!r.issues, ventas: r.sales.rows.length > 0};
  SALES = objs(r.sales);
  CAT = Object.fromEntries(r.catalog.rows.map(x => [x[0], x[1]]));
  hist = MES.map((mes, i) => ({mes, v25: hv(DY - 1, i).v, p25: hv(DY - 1, i).p, v26: hv(DY, i).v, p26: hv(DY, i).p}));
  lastIdx = HASREP() ? P : hist.reduce((n, h, i) => h.v26 != null && i <= P ? i : n, -1);
  const upTo = hist.slice(0, lastIdx + 1);
  ytd25 = sum(upTo, 'v25'); ytd26 = sum(upTo, 'v26');
  cur = hist[Math.max(0, lastIdx)];
  GT = r.gc.total; ADV = r.gc.advisors;
  metaReal = item(r.metas.recaudacion.items, 'Meta Real') * 100; metaIdeal = item(r.metas.recaudacion.items, 'Meta Ideal') * 100;
  pup = Object.fromEntries(r.metas.pupitres.items.map(([k, v]) => [k.replace(/[:%]/g, '').trim(), v]));
  ocu = Object.fromEntries(r.metas.ocupacion.items.map(([k, v]) => [k.replace(/[:%]/g, '').trim(), v]));
  rent = r.rent ? Object.fromEntries(r.rent.rows.map(x => [x[0], x])) : null;
  C = r.costs || null;
  ISSUES = r.issues || [];
  HOJAS = [...new Set(SALES.map(x => x.hoja))];
  CURM = DY === TODAY.getFullYear() ? TODAY.getMonth() : DY < TODAY.getFullYear() ? 11 : -1;
  NEXTM = Math.min(11, CURM + 1);
}
/* Arranca en el mes del reporte más reciente */
({y: DY, m: P} = parseKey(REPKEYS.at(-1)));
applyPeriod();

const PERIOD_VIEWS = ['resumen', 'equipo', 'marketing', 'ventas', 'costos', 'catalogo', 'tendencias', 'facturas', 'configuracion'];
/* Ventana de la barra: mes anterior, elegido y siguiente (sin pasar de los límites con datos) */
const periodWindow = () => { const a = absOf(DY, P), w = [a - 1, a, a + 1].filter(x => x >= MINA && x <= MAXA); return w; };
function setAbs(a, announce) {
  a = Math.max(MINA, Math.min(MAXA, a)); if (a === absOf(DY, P)) return;
  DY = Math.floor(a / 12); P = a % 12;
  applyPeriod();
  if (HAS.facturas) { state.facturas.mes = invMonths.includes(P + 1) ? String(P + 1) : (isProj(P) ? String(P + 1) : ''); state.facturas.p = 0; }
  TB.alMes(keyOf(DY, P));
  render();
  if (announce) { const s = statusOf(a); toast(`${MES[P]} ${DY}${s === 'rep' ? ' · reporte completo' : s === 'proj' ? ' · proyección' : s === 'cur' ? ' · mes en curso' : s === 'hist' ? ' · solo histórico' : ' · sin datos'}`); }
}
const setPeriod = (m, announce) => setAbs(absOf(DY, m), announce);
/* ---------- Componentes (tablero comercial, líneas 169-266) ---------- */
/* =====================================================================================
   Componentes
   ===================================================================================== */
const metric = (l, v, f = '', what = '', cls = '') => `<div class="micro ${cls}"${what ? ` data-what="${esc(what)}" data-wl="${esc(l)}"` : ''}><h3>${l}</h3><p class="t-metric" style="margin:0">${v}</p>${f ? `<span class="f">${f}</span>` : ''}</div>`;
const delta = (a, b) => b ? `<span class="${a >= b ? 'up' : 'down'}">${a >= b ? '▲' : '▼'} ${pct(a / b - 1)}</span>` : '';
const src = s => `<p class="src">Fuente: ${esc(s)}</p>`;
const panel = (title, sub, body, extra = '', cls = '') => `<section class="panel ${cls}"><div class="panel-h"><div><h2 class="t-panel">${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${extra}</div>${body}</section>`;
const sec = t => `<h2 class="t-sec">${t}</h2>`;
const flag = v => `<span class="sc sc-warn">${esc(v)}</span>`;
const head = (eyebrow, title, lede, acts = '') => `<div class="mod-h"><div>${headMismo(eyebrow, title) ? '' : `<p class="t-label">${eyebrow}</p>`}<h1 class="t-module">${title}</h1>${lede ? `<p class="lede">${lede}</p>` : ''}</div>${acts ? `<div class="acts">${acts}</div>` : ''}</div>`;
const reportNote = () => !HASREP() ? `<div class="note-gold note-row top"><span>Estás viendo el reporte de <b>${repLabel()}</b>, el más cercano con datos completos. ${isProj(P) ? `${MES[P]} es una proyección.` : `${MES[P]} todavía no tiene reporte de gestión.`}</span><button class="btn btn-sm" type="button" data-period="${repAbs()}">Ver ${repLabel()}</button></div>` : '';
function seg(key, options, value, label, cls = '') {
  return `<div class="seg ${cls}" role="radiogroup" aria-label="${esc(label)}" data-seg="${key}"><span class="seg-thumb"></span>${options.map(([v, l, n]) => `<button type="button" class="seg-b ${String(v) === String(value) ? 'is-on' : ''}" role="radio" aria-checked="${String(v) === String(value)}" data-v="${esc(v)}">${l}${n != null ? ` <span class="n">${int(n)}</span>` : ''}</button>`).join('')}</div>`;
}
function placeThumbs(root = document, animate = false) {
  $$('.seg', root).forEach(s => {
    const on = s.querySelector('.seg-b.is-on'), th = s.querySelector('.seg-thumb'); if (!th) return;
    if (!on) { th.style.opacity = 0; return; }
    if (!animate) th.style.transition = 'none';
    th.style.opacity = 1; th.style.width = on.offsetWidth + 'px'; th.style.transform = `translateX(${on.offsetLeft}px)`;
    if (!animate) { th.offsetWidth; th.style.transition = ''; }
  });
}
const monthSeg = cls => seg('period', periodWindow().map(a => { const y = Math.floor(a / 12), m = a % 12; return [a, `${MES[m].slice(0, 3)}${y !== DY ? ` ${String(y).slice(2)}` : ''}${a === TODAYA ? '<i class="dot-now" aria-label="mes en curso"></i>' : a > TODAYA ? '<i class="dot-proj" aria-label="proyección"></i>' : ''}`]; }), absOf(DY, P), 'Mes', cls);
function bars(items, {fmt = usd, max, alt} = {}) {
  const m = max ?? Math.max(1, ...items.map(i => Math.max(i.v || 0, i.t || 0)));
  return `<div class="bars">${items.map(i => `<div class="bar-row" data-tip="${esc(i.tip || `<b>${esc(i.l)}</b><br>${fmt(i.v)}`)}"><span class="lab" title="${esc(i.l)}">${esc(i.l)}</span><span class="track"><span class="fill ${alt ? 'alt' : ''}" style="width:${Math.min(100, 100 * (i.v || 0) / m)}%"></span>${i.t != null ? `<span class="target" style="left:${Math.min(100, 100 * i.t / m)}%"></span>` : ''}</span><span class="val">${i.label ?? fmt(i.v)}</span></div>`).join('')}</div>`;
}
const narrow = () => innerWidth < 760;
function niceMax(v) { const p = 10 ** Math.floor(Math.log10(v || 1)), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
const CHARTS = {};
let chartSeq = 0;
// Logo de la identidad configurada para el tenant activo; no usa ninguna imagen fija de ASOCIM.
const logoGrafica = (placement = 'chart') => {
  const logo = ESPACIO?.logo || '';
  // Se aceptan archivos rasterizados seguros o rutas locales; no SVG ni URLs externas.
  if (!/^(data:image\/(?:png|jpeg|webp);base64,|\/[^\s"'<>]+\.(?:png|jpe?g|webp)(?:\?[^\s"'<>]*)?$)/i.test(logo)) return '';
  const name = ESPACIO?.nombre || ESPACIO?.subcuenta || 'la empresa';
  const cls = placement === 'hero' ? 'hx-brand-signature' : 'chart-brand-strip';
  return `<div class="${cls}" aria-label="Identidad de ${esc(name)}"><img src="${esc(logo)}" alt="Logo de ${esc(name)}" decoding="async"></div>`;
};
const chartBox = (fn, opts, settings = {}) => { const id = 'ch' + (++chartSeq); CHARTS[id] = [fn, opts]; return `<div class="chart-wrap chart-brand-wrap" data-chart="${id}" title="Doble clic para verlo en grande">${settings.branding === false ? '' : logoGrafica()}${fn(opts)}</div>`; };
function lineChart({labels, series, fmt = usd, tickFmt = usdK, h = 260, big, mark}) {
  const W = big ? 1000 : narrow() ? 420 : 720, L = 78, R = 50, T = 16, B = 28, w = W - L - R, ih = h - T - B;
  const max = niceMax(Math.max(...series.flatMap(s => s.values.filter(v => v != null))));
  const x = i => L + (labels.length === 1 ? w / 2 : i * w / (labels.length - 1)), y = v => T + ih - v / max * ih;
  let g = mark != null ? `<rect x="${x(mark) - w / labels.length / 2}" y="${T}" width="${w / labels.length}" height="${ih}" fill="var(--brand-soft)" rx="6"/>` : '';
  for (let k = 0; k <= 4; k++) { const v = max * k / 4; g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${tickFmt(v)}</text>`; }
  labels.forEach((l, i) => { if (big || !narrow() || i % 2 === 0) g += `<text x="${x(i)}" y="${h - 8}" text-anchor="middle">${esc(l.slice(0, 3))}</text>`; });
  series.forEach(s => {
    const pts = s.values.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean);
    g += `<polyline fill="none" stroke="${s.color}" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round" ${s.dash ? 'stroke-dasharray="5 5"' : ''} points="${pts.map(p => p.join(',')).join(' ')}"/>`;
    if (!s.dash) pts.forEach(p => g += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${s.color}" stroke="var(--surface)" stroke-width="2"/>`);
    const lp = pts.at(-1); if (lp) g += `<text class="dl" x="${lp[0] + 8}" y="${lp[1] + 4}">${esc(s.name)}</text>`;
  });
  labels.forEach((l, i) => {
    const tip = `<b>${esc(l)}</b>` + series.map(s => `<br>${esc(s.name)}: ${s.values[i] == null ? 'sin dato' : fmt(s.values[i])}`).join('') + (series[1] && series[0].values[i] != null && series[1].values[i] ? `<br>Variación: ${pct(series[0].values[i] / series[1].values[i] - 1)}` : '');
    g += `<rect class="hit" x="${x(i) - w / labels.length / 2}" y="${T}" width="${w / labels.length}" height="${ih}" data-tip="${esc(tip)}"/>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(series.map(s => s.name).join(' y '))} por mes">${g}</svg>`;
}
function colChart({labels, values, fmt = usd, tickFmt = usdK, tips, h = 240, big, mark}) {
  const W = big ? 1000 : narrow() ? 420 : 720, L = 78, R = 12, T = 22, B = 28, w = W - L - R, ih = h - T - B, max = niceMax(Math.max(...values));
  const bw = Math.min(46, w / labels.length * .62), x = i => L + (i + .5) * w / labels.length, y = v => T + ih - v / max * ih;
  let g = '';
  for (let k = 0; k <= 4; k++) { const v = max * k / 4; g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${tickFmt(v)}</text>`; }
  const top = values.indexOf(Math.max(...values));
  values.forEach((v, i) => {
    const bh = Math.max(1, ih - (y(v) - T)), yy = y(v), r = Math.min(5, bh);
    g += `<path fill="${mark != null && i !== mark ? 'color-mix(in srgb, var(--c-now) 45%, var(--surface))' : 'var(--c-now)'}" d="M${x(i) - bw / 2},${T + ih} V${yy + r} Q${x(i) - bw / 2},${yy} ${x(i) - bw / 2 + r},${yy} H${x(i) + bw / 2 - r} Q${x(i) + bw / 2},${yy} ${x(i) + bw / 2},${yy + r} V${T + ih} Z"/>`;
    g += `<text x="${x(i)}" y="${h - 8}" text-anchor="middle">${esc(labels[i].slice(0, 3))}</text>`;
    if (big || i === top || i === values.length - 1 || i === mark) g += `<text class="dl" x="${x(i)}" y="${yy - 6}" text-anchor="middle">${tickFmt(v)}</text>`;
    g += `<rect class="hit" x="${x(i) - w / labels.length / 2}" y="${T}" width="${w / labels.length}" height="${ih}" data-tip="${esc(tips ? tips[i] : `<b>${esc(labels[i])}</b><br>${fmt(v)}`)}"/>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img" aria-label="Columnas por mes">${g}</svg>`;
}
const lineLegendHtml = () => `<div class="legend"><span><i class="ln" style="background:var(--c-now)"></i>${DY}</span><span><i class="dash"></i>${DY - 1}</span></div>`;
function table(cols, rows, {foot, sortKey, sortDir, sortable, rowKey, empty} = {}) {
  const th = cols.map(c => `<th class="${c.n ? 'n' : ''}" ${sortable ? `aria-sort="${sortKey === c.k ? (sortDir > 0 ? 'ascending' : 'descending') : 'none'}"` : ''}>${sortable && !c.nosort ? `<button type="button" data-sort="${c.k}">${esc(c.l)}${sortKey === c.k ? (sortDir > 0 ? ' ↑' : ' ↓') : ''}</button>` : esc(c.l)}</th>`).join('');
  const cell = (c, r) => `<td class="${c.n ? 'n' : c.wrap ? 'wrap' : ''}">${c.f ? c.f(r[c.k], r) : esc(r[c.k] ?? '—')}</td>`;
  const body = rows.length ? rows.map(r => `<tr${rowKey ? ` data-row="${esc(rowKey(r))}"` : ''}>${cols.map(c => cell(c, r)).join('')}</tr>`).join('')
    : `<tr><td colspan="${cols.length}" class="empty">${empty || '<b>No hay registros con estos filtros</b>Prueba con otra búsqueda o quita los filtros.<br><button class="btn btn-sm" type="button" data-clear>Quitar filtros</button>'}</td></tr>`;
  return `<div class="tw"><table><thead><tr>${th}</tr></thead><tbody>${body}</tbody>${foot ? `<tfoot><tr>${cols.map(c => `<td class="${c.n ? 'n' : ''}">${foot[c.k] ?? ''}</td>`).join('')}</tr></tfoot>` : ''}</table></div>`;
}
const sel = (key, label, opts, val, all = 'Todos') => `<label class="fld">${label}<select data-f="${key}"><option value="">${all}</option>${opts.map(o => `<option ${String(o[0]) === String(val) ? 'selected' : ''} value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select></label>`;
const search = (val, ph) => `<label class="fld grow">Buscar<span class="search-in">${icon('search')}<input type="search" data-f="q" value="${esc(val)}" placeholder="${esc(ph)}" autocomplete="off" enterkeyhint="search"></span></label>`;
const clearBtn = st => Object.keys(st).some(k => !['p', 'sk', 'sd', 'tab'].includes(k) && st[k]) ? `<button class="btn clear" type="button" data-clear>Quitar filtros</button>` : '';
function sortRows(rows, st) { if (!st.sk) return rows; const k = st.sk, d = st.sd; return [...rows].sort((a, b) => { const x = a[k] ?? '', y = b[k] ?? ''; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es')) * d; }); }
function pager(st, total, per) { const pages = Math.max(1, Math.ceil(total / per)); st.p = Math.min(st.p, pages - 1); return `<div class="pager"><span>${int(total)} registros · página ${st.p + 1} de ${pages}</span><div><button class="btn btn-sm" data-page="-1" ${st.p ? '' : 'disabled'}>Anterior</button><button class="btn btn-sm" data-page="1" ${st.p >= pages - 1 ? 'disabled' : ''}>Siguiente</button></div></div>`; }
function csv(name, cols, rows, modulo) {
  if (!can('editar.exportar')) return toast('Tu rol no puede descargar datos.');
  const q = v => { let s = String(v ?? ''); if (/^[\s\u0000-\u001f]*[=+@-]/.test(s)) s = "'" + s; return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const text = '﻿' + [cols.map(c => q(c.l)).join(';'), ...rows.map(r => cols.map(c => { const v = r[c.k]; return q(c.money ? (v == null ? '' : f2.format(v / 100)) : v); }).join(';'))].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type: 'text/csv;charset=utf-8'})); a.download = name + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  A.record('Descargó un CSV', modulo, `${name}.csv · ${rows.length} registros`);
  toast(`Descargaste ${int(rows.length)} registros en ${name}.csv`);
}
const csvBtn = () => ''; // 2.9.5: las descargas salen por el botón «Excel» de arriba (lo filtrado), igual en todas las vistas
const money = (k, l) => ({k, l, n: 1, money: 1, f: v => usd(v)});
const when = iso => {
  if (!iso) return 'Nunca';
  const d = new Date(iso), s = (Date.now() - d) / 1000;
  if (s < 60) return 'hace un momento'; if (s < 3600) return `hace ${Math.round(s / 60)} min`; if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return d.toLocaleDateString('es-VE', {day: 'numeric', month: 'short', year: d.getFullYear() !== TODAY.getFullYear() ? 'numeric' : undefined});
};
const stamp = iso => new Date(iso).toLocaleString('es-VE', {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'});

/* ---------- Estado de los filtros (tablero comercial, líneas 270-271) ---------- */
const state = {ventas: {p: 0, sk: 'fecha', sd: 1}, facturas: {p: 0, sk: 'fecha', sd: 1}, calidad: {sev: ''}, usuarios: {tab: 'personas'}, auditoria: {p: 0, quien: '', modulo: '', q: ''}};
const V = {};
/* ---------- Vista de un mes sin reporte (tablero comercial, líneas 273-300) ---------- */
function monthView() {
  const h = hist[P], rows = HAS.facturas ? INV.filter(r => r.mes === P + 1) : [], mm = MES[P].toLowerCase();
  if (isProj(P)) {
    return head(`Proyección · Gestión Comercial`, `Reporte Gestión Comercial - ${MES[P]} ${DY}`, `Se calcula con los compromisos del reporte de ${repLabel()}. Es una proyección: no se guarda como resultado real.`)
    + `<div class="grid g-hero"><section class="hero" data-wl="Cobro esperado de mensualidades" data-what="Suma de las mensualidades que pagarán los inscritos del último reporte (recurrencia mensual). Es lo que debería entrar cada mes si nadie se retira.">
        <p class="t-label">Cobro esperado de mensualidades · ${mm}</p><p class="t-hero" style="margin:10px 0 0">${usd(GT.recurrencia)}</p>
        <p class="f">Recurrencia comprometida por ${int(GT.inscritos)} inscritos de ${repLabel()}</p></section>
      <div class="grid g2">
        ${metric('Pendiente por cobrar', usd(GT.pendiente), `De lo vendido en ${repLabel()}`, 'Lo vendido en el último reporte que aún no se ha cobrado. Parte puede entrar este mes.')}
        ${metric(`${MES[P]} ${DY - 1}`, h.v25 != null ? usd(h.v25) : '—', 'Ventas del mismo mes el año pasado', 'Referencia del histórico ASOCIM para comparar cuando llegue el reporte.')}
        ${metric('Meta real del último reporte', usd(metaReal), `Se logró ${pct(GT.vendido / metaReal)}`, 'Meta de recaudación del reporte de gestión. Sirve de referencia hasta que se cargue la meta del mes.')}
        ${HAS.facturas ? metric('Registros ya cargados', int(rows.length), rows.length ? usd(sum(rows, 'monto')) : 'Aún no hay facturas del mes') : metric('Inscritos comprometidos', int(GT.inscritos), 'Del último reporte')}
      </div></div>
      <div class="note-gold note-row"><span>Cuando cargues el reporte de gestión de ${mm}, esta pantalla pasa a mostrar las cifras reales.</span><button class="btn btn-sm" type="button" data-period="${repAbs()}">Ver ${repLabel()}</button></div>`;
  }
  const enCurso = P === CURM;
  const famTop = invBy('familia', rows).sort((a, b) => b.v - a.v).slice(0, 8);
  return head(`${enCurso ? 'Mes en curso' : 'Mes cerrado'} · Gestión Comercial`, `Reporte Gestión Comercial - ${MES[P]} ${DY}`, `El reporte de gestión de ${mm} todavía no está cargado. Aquí tienes lo que ya hay: el histórico de ventas${HAS.facturas ? ' y los registros de facturación' : ''}.`)
  + `<div class="grid g4">
    ${metric('Ventas del mes (histórico)', h.v26 != null ? usd(h.v26) : flag('sin dato'), h.v26 != null ? (h.v25 != null ? `${delta(h.v26, h.v25)} frente a ${usd(h.v25)} en ${DY - 1}` : `Sin dato de ${DY - 1} para comparar`) : `En ${DY - 1}: ${h.v25 != null ? usd(h.v25) : 'sin dato'}`, 'Monto mensual del archivo de histórico de ventas ASOCIM.')}
    ${metric('Cantidad de ventas (P)', h.p26 != null ? int(h.p26) : '—', h.p26 != null ? (h.p25 != null ? `${delta(h.p26, h.p25)} frente a ${int(h.p25)} en ${DY - 1}` : `Sin dato de ${DY - 1} para comparar`) : '', 'Unidad «P» del histórico, pendiente de confirmar.')}
    ${HAS.facturas ? metric(enCurso ? 'Facturado hasta hoy' : 'Facturado en el mes', usd(sum(rows, 'monto')), `${int(rows.length)} registros`, 'Suma de la columna MONTO del libro de facturas del mes. Un registro no confirma por sí solo un cobro.') : ''}
    ${HAS.facturas ? metric('Promedio por registro', rows.length ? usd(Math.round(sum(rows, 'monto') / rows.length)) : '—', `${int(rows.filter(r => r.factura).length)} con número de factura`) : ''}
  </div>`
  + (HAS.facturas && rows.length ? `<div class="grid g2 mt">${panel('Facturado por programa', `${MES[P]} ${DY}`, bars(famTop.map(g => ({l: g.l, v: g.v, tip: `<b>${esc(g.l)}</b><br>${usd(g.v)} · ${g.n} registros`}))), `<a class="btn btn-sm" href="${tbRuta('facturas')}">Ver registros</a>`)}
      ${panel('Por asesor', 'Monto facturado', bars(invBy('asesor', rows).sort((a, b) => b.v - a.v).slice(0, 8).map(g => ({l: titleCase(g.l), v: g.v})), {alt: 1}))}</div>` : '')
  + `<div class="note-gold note-row"><span>El reporte de gestión completo más cercano es el de <b>${repLabel()}</b>.</span><button class="btn btn-sm" type="button" data-period="${repAbs()}">Ver ${repLabel()}</button></div>`;
}
/* ---------- Configuración del mes (lectura) (tablero comercial, líneas 302-352) ---------- */
/* ---------- Configuración mensual (lectura): el tablero solo consume estos valores; se editan en su módulo ---------- */
const cfgKey = m => `${DY}-${String(m + 1).padStart(2, '0')}`;
const DEF_UMBRAL = {verde: 100, ambar: 70, pendienteMax: 50, ocupacionMin: 70, cacMax: null, margenMin: null};
const advKey = a => cleanName(typeof a === 'string' ? a : a.name);
const toCents = v => v == null || v === '' ? null : Math.round(v * 100);
function cfgOf(m = P) {
  const all = A.config(), raw = all[cfgKey(m)] || {};
  return {
    guardada: !!all[cfgKey(m)],
    asesoras: raw.asesoras || {},
    umbrales: {...DEF_UMBRAL, ...(raw.umbrales || {})},
    fin: raw.finanzas || {},
  };
}
/* Meta y logro de cada asesora: lo escrito en la configuración manda; si falta, se usa el reporte de gestión */
function advisorRows(c) {
  const vr = D.valor.rows.slice(0, -1);
  return ADV.map(a => {
    const v = vr.find(r => first(r[0]) === first(a.name)), o = c.asesoras[advKey(a)] || {};
    const meta = o.metaMonto != null ? toCents(o.metaMonto) : v ? v[1] : null;
    const logrado = v ? v[2] : a.vendido;
    return {name: a.name, metaEst: o.metaEstudiantes ?? null, est: a.inscritos, meta, logrado, brecha: meta == null ? null : logrado - meta,
      cumple: meta ? logrado / meta : null, acumMeta: toCents(o.metaAcumMonto), acumEst: o.metaAcumEstudiantes ?? null};
  });
}
const light = (ratio, u) => ratio == null ? null : ratio * 100 >= u.verde ? 'ok' : ratio * 100 >= u.ambar ? 'warn' : 'bad';
const LIGHT = {ok: 'Meta lograda', warn: 'Cerca de la meta', bad: 'Necesita apoyo'};
const lamp = k => k ? `<span class="lt lt-${k}"><i aria-hidden="true"></i>${LIGHT[k]}</span>` : '<span class="muted">Sin meta</span>';
/* Cifras financieras: los valores manuales de la configuración reemplazan a los del archivo (vacío = usar el del archivo) */
function finanzas(c) {
  const f = c.fin, archivo = k => rent && rent[k] ? Math.round(rent[k][1] * 100) : null;
  const pub = toCents(f.publicidad) ?? archivo('Inversión Meta ADS') ?? 0;
  const gop = toCents(f.gastosOperativos) ?? archivo('Gastos Operativos') ?? 0;
  const gven = toCents(f.gastosVenta) ?? 0, cad = toCents(f.costoAdquisicion) ?? 0;
  const bruto = archivo('Ingresos Brutos') ?? GT.vendido;
  const margen = bruto - pub - gop - gven - cad - GT.com10;
  const invertido = pub + gop + cad;
  return {
    pub, gop, gven, cad, bruto, margen, invertido, manual: Object.values(f).some(v => v != null),
    margenPct: bruto ? margen / bruto : null,
    utilidad: C ? margen - C.fijos.total : null,
    cac: GT.inscritos ? invertido / GT.inscritos : null,
    roi: invertido ? (bruto - invertido) / invertido : null,
    costoMV: toCents(f.costoMercadeoVentas) ?? (C ? C.resumen.items[2][1] + gven + cad : null),
  };
}
const repHead = (title, pairs, acts = '', hi = '') => `<div class="mod-h rep-h"><div><h1 class="t-module">${title}</h1>${hi ? `<p class="lede">${hi}</p>` : ''}<dl class="rep-meta">${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>${acts ? `<div class="acts">${acts}</div>` : ''}</div>`;
const gapFmt = c => c == null ? '<span class="muted">—</span>' : `<span class="${c >= 0 ? 'up' : 'down'}">${c >= 0 ? '+' : '−'}${usd(Math.abs(c))}</span>`;
/* ---------- Gráficos del inicio (tablero comercial, líneas 354-423) ---------- */
/* ---------- Inicio rediseñado (estilo Notion): preguntas claras, cifras en lenguaje de todos los días y gráfico de la métrica principal ---------- */
/* Medidor de la métrica principal: lo vendido frente a la meta real y la meta ideal */
function gaugeChart({value, real, ideal}) {
  const W = 580, H = 270, cx = 235, cy = 214, r = 160, sw = 28, max = Math.max(ideal, real, value) || 1;
  const ang = v => Math.PI * (1 - Math.min(1, Math.max(0, v) / max));
  const pt = (v, rad) => [cx + rad * Math.cos(ang(v)), cy - rad * Math.sin(ang(v))];
  const arc = (v0, v1, rad) => { const [x0, y0] = pt(v0, rad), [x1, y1] = pt(v1, rad); return `M${x0.toFixed(1)},${y0.toFixed(1)} A${rad},${rad} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)}`; };
  const tick = (v, label, sub, dy = 0) => {
    const [a, b] = [pt(v, r - sw / 2 - 8), pt(v, r + sw / 2 + 8)], [tx, ty] = pt(v, r + sw / 2 + 22);
    const anchor = tx < cx - 24 ? 'end' : tx > cx + 24 ? 'start' : 'middle';
    return `<line class="nv-tick" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" data-tip="<b>${label} ${usd(v)}</b><br>${sub}"/><text x="${tx.toFixed(1)}" y="${(ty + dy).toFixed(1)}" text-anchor="${anchor}" class="nv-gl">${label}</text><text x="${tx.toFixed(1)}" y="${(ty + dy + 16).toFixed(1)}" text-anchor="${anchor}" class="nv-gs">${usd(v)}</text>`;
  };
  const done = pct(value / real);
  return `<svg class="nv-gauge" viewBox="0 0 ${W} ${H}" role="img" aria-label="Se vendió ${usd(value)}: ${done} de la meta real de ${usd(real)} y ${pct(value / ideal)} de la meta ideal de ${usd(ideal)}">
    <path class="nv-track" d="${arc(0, max, r)}" stroke-width="${sw}" fill="none"/>
    <path class="nv-fill" d="${arc(0, value, r)}" stroke-width="${sw}" fill="none" stroke-linecap="round" data-tip="<b>Vendido ${usd(value)}</b><br>${done} de la meta real"/>
    ${tick(real, 'Meta real', `Faltan ${usd(Math.max(0, real - value))} para llegar`)}${ideal > real ? tick(ideal, 'Meta ideal', `Faltan ${usd(Math.max(0, ideal - value))} para llegar`, 0) : ''}
    <text x="${cx}" y="${cy - 40}" text-anchor="middle" class="nv-gbig">${done}</text>
    <text x="${cx}" y="${cy - 12}" text-anchor="middle" class="nv-gs">de la meta real</text>
    <text x="${cx - r}" y="${cy + 28}" text-anchor="middle" class="nv-gs">$0</text></svg>`;
}
const nvCard = (l, v, f, what, o = {}) => `<div class="nv-c ${o.tone || ''} ${o.cls || ''}" data-wl="${esc(l)}" data-what="${esc(what || '')}"><h3>${l}</h3><p class="nv-v">${v}</p>${f ? `<p class="nv-f">${f}</p>` : ''}${o.extra || ''}</div>`;
const nvSec = (tag, q, sub) => `<div class="nv-sh"><p class="nv-eyebrow">${tag}</p><h2 class="nv-q">${q}</h2>${sub ? `<p class="nv-sub">${sub}</p>` : ''}</div>`;
const nvMore = (a, b, mes) => `${a >= b ? 'más' : 'menos'} que en ${mes}`;

/* Gráfico principal del inicio: ventas de los últimos meses con la meta del mes de corte (línea + área plana, sin degradado) */
function heroChart({labels, values, prev, meta, big}) {
  const W = big ? 1000 : 680, H = big ? 420 : 264, L = 92, R = 24, T = 20, B = 32, w = W - L - R, ih = H - T - B;
  const all = [...values, ...(prev || []), meta || 0].filter(v => v != null);
  const max = niceMax(Math.max(...all, 1));
  const x = i => L + (labels.length === 1 ? w / 2 : i * w / (labels.length - 1)), y = v => T + ih - v / max * ih;
  let g = '';
  for (let k = 0; k <= 4; k++) { const v = max * k / 4; g += `<line class="hx-gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 14}" y="${y(v) + 4}" text-anchor="end" class="hx-ax">${usdK(v)}</text>`; }
  labels.forEach((l, i) => g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" class="hx-ax">${esc(l.includes(' ') ? l : l.slice(0, 3))}</text>`);
  if (prev) { const pp = prev.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean); g += `<polyline class="hx-prev" fill="none" points="${pp.map(p => p.join(',')).join(' ')}"/>`; }
  const pts = values.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean);
  if (pts.length) {
    g += `<polygon class="hx-area" points="${pts[0][0]},${T + ih} ${pts.map(p => p.join(',')).join(' ')} ${pts.at(-1)[0]},${T + ih}"/>`;
    g += `<polyline class="hx-line" fill="none" points="${pts.map(p => p.join(',')).join(' ')}"/>`;
  }
  if (meta) {
    const lx = pts.at(-1)?.[0] ?? W - R;
    g += `<line class="hx-meta" x1="${L}" x2="${W - R}" y1="${y(meta)}" y2="${y(meta)}"/><text x="${L + 4}" y="${y(meta) - 8}" class="hx-ml">Meta del mes</text>`;
  }
  pts.forEach((p, i) => g += `<circle cx="${p[0]}" cy="${p[1]}" r="${i === pts.length - 1 ? 6 : 5}" class="${i === pts.length - 1 ? 'hx-pt hx-last' : 'hx-pt'}"/>`);
  labels.forEach((l, i) => {
    const tip = `<b>${esc(l.includes(' ') ? l.replace(/ (\d\d)$/, ' 20$1') : `${l} ${DY}`)}</b><br>Vendido: ${values[i] == null ? 'sin dato' : usd(values[i])}` + (prev && prev[i] != null ? `<br>${esc(l)} ${DY - 1}: ${usd(prev[i])}` : '') + (meta && i === labels.length - 1 ? `<br>Meta real: ${usd(meta)}` : '');
    g += `<rect class="hit" x="${x(i) - w / labels.length / 2}" y="${T}" width="${w / labels.length}" height="${ih}" data-tip="${esc(tip)}"/>`;
  });
  return `<svg class="chart hx-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ventas de ${esc(labels[0])} a ${esc(labels.at(-1))} de ${DY}, con la meta del último mes">${g}</svg>`;
}
/* Cascada de lo vendido a la ganancia: ventas, lo que se descuenta y lo que queda (mismo estilo del gráfico principal) */
function flowChart({steps, big}) {
  const W = big ? 1000 : 680, H = big ? 420 : 264, L = 92, R = 16, T = 26, B = 34, w = W - L - R, ih = H - T - B;
  const max = niceMax(Math.max(...steps.map(s => s.v), 1)), y = v => T + ih - v / max * ih;
  const slot = w / steps.length, bw = Math.min(96, slot * .56), cx = i => L + slot * (i + .5);
  let g = '', run = 0;
  for (let k = 0; k <= 4; k++) { const v = max * k / 4; g += `<line class="hx-gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 14}" y="${y(v) + 4}" text-anchor="end" class="hx-ax">${usdK(v)}</text>`; }
  steps.forEach((s, i) => {
    let top, bot;
    if (s.t === 'total') { top = s.v; bot = 0; run = s.v; } else if (s.t === 'minus') { top = run; bot = run - s.v; run = bot; } else { top = Math.max(0, s.v); bot = 0; }
    const yt = y(top), h = Math.max(2, y(bot) - yt), x0 = cx(i) - bw / 2;
    g += `<rect class="hx-fl hx-fl-${s.t} ${s.k ? 'hx-fl-' + s.k : ''}" x="${x0}" y="${yt}" width="${bw}" height="${h}" rx="6"/>`;
    if (i < steps.length - 1) { const nxt = steps[i + 1].t === 'result' ? null : y(s.t === 'minus' ? bot : top); if (nxt != null) g += `<line class="hx-con" x1="${x0 + bw}" x2="${cx(i + 1) - bw / 2}" y1="${nxt}" y2="${nxt}"/>`; }
    g += `<text x="${cx(i)}" y="${yt - 8}" text-anchor="middle" class="hx-vl">${s.t === 'minus' ? '−' : ''}${usd(s.v)}</text>`;
    g += `<text x="${cx(i)}" y="${H - 12}" text-anchor="middle" class="hx-ax">${esc(s.l)}</text>`;
    g += `<rect class="hit" x="${cx(i) - slot / 2}" y="${T}" width="${slot}" height="${ih}" data-tip="${esc(`<b>${esc(s.l)}</b><br>${s.t === 'minus' ? '−' : ''}${usd(s.v)}`)}"/>`;
  });
  return `<svg class="chart hx-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(steps.map(s => `${s.l}: ${usd(s.v)}`).join(', '))}">${g}</svg>`;
}
/* ---------- Inicio · Reporte de Gestión Comercial ----------
   Es la pantalla de inicio del sistema y sigue el orden pedido:
     1. Responsables del espacio y espacios atendidos (la identidad de la empresa).
     2. Cómo va el mes: la gráfica de ventas con sus indicadores.
     3. El balance del histórico: la tendencia del año.
   El resto del reporte (equipo, publicidad, costos, catálogo) vive en sus módulos. */
const IDENTIDAD = '<!--identidad-del-espacio-->';

V.resumen = {render() {
  if (!HASREP()) return IDENTIDAD + monthView();

  const c = cfgOf(CUT), u = c.umbrales;
  const pend = GT.pendiente, logro = GT.vendido / metaReal, falta = metaReal - GT.vendido;
  const ytdP26 = sum(hist.slice(0, lastIdx + 1), 'p26'), ytdP25 = sum(hist.slice(0, lastIdx + 1), 'p25');
  const ocuLogro = ocu['Logro'], mes = cur.mes.toLowerCase();
  const alta = openIssues().filter(i => i.sev === 'Alta').length;
  const acts = (can('ver.configuracion') ? `<a class="btn btn-sm" href="${tbRuta('configuracion')}">${icon('edit')}Configurar el mes</a>` : '')
    + `<button class="btn" type="button" data-print>${icon('download')}Descargar informe</button>`;

  /* ---------- Encabezado del reporte ---------- */
  const cabeza = `<div class="mod-h hx-top">
      <div>
        <h1 class="t-module">Reporte Gestión Comercial - ${MES[CUT]} ${DY}</h1>
        ${PROPIAS ? `<p class="lede">Hola, ${esc(ME.nombre.split(' ')[0])}. Así va el equipo.</p>` : ''}
      </div>
      <div class="acts">${acts}</div>
    </div>`;

  /* ---------- Cómo va el mes ---------- */
  const win = seriesBack(6), dif = cur.v26 - cur.v25;
  const kpi = (l, v, f, what, o = {}) => `<div class="hx-k ${o.tone || ''}" data-wl="${esc(l)}" data-what="${esc(what)}"><h3>${l}</h3><p class="hx-kv">${v}</p><p class="hx-kf">${f}</p>${o.extra || ''}</div>`;
  const pendAlto = pend / GT.vendido * 100 > u.pendienteMax, ocuBaja = typeof ocuLogro === 'number' && ocuLogro * 100 < u.ocupacionMin;
  const elMes = `<section class="hx hx-primary-report">
      <header class="hx-report-top">
        <span class="hx-report-title"><span class="hx-report-mark" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="12" width="4" height="9" rx="1"/><rect x="10" y="7" width="4" height="14" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/></svg></span><span><strong>Ventas de ${mes} de ${DY}</strong><small>Rendimiento comercial y comparación interanual</small></span></span>
        ${logoGrafica('hero')}
      </header>
      <div class="hx-main">
        <div class="hx-txt" data-wl="Ventas del mes" data-what="Suma de la columna «Monto total vendido» de las hojas de cada asesora en el mes de corte, comparada con el mismo mes de ${DY - 1} y con la meta real del reporte de gestión.">
          <p class="hx-big">${usd(cur.v26)}</p>
          <p class="hx-sent"><span class="${dif >= 0 ? 'up' : 'down'}">${dif >= 0 ? '+' : '−'}${usd(Math.abs(dif))}</span> respecto a ${mes} de ${DY - 1}. ${falta > 0 ? `Faltan <b>${usd(falta)}</b> para alcanzar la meta del mes.` : `Superamos la meta del mes por <b>${usd(-falta)}</b>.`}</p>
          <dl class="hx-cmp">
            <div><dt><svg class="hx-sw sw-now" viewBox="0 0 24 8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4"/></svg>${MES[CUT]} ${DY}</dt><dd class="hx-cmp-t">Ventas de cada mes</dd></div>
            <div><dt><svg class="hx-sw sw-prev" viewBox="0 0 24 8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4"/></svg>${MES[CUT]} ${DY - 1}</dt><dd>${usd(cur.v25)}</dd></div>
            <div><dt><svg class="hx-sw sw-meta" viewBox="0 0 24 8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4"/></svg>Meta del mes</dt><dd>${usd(metaReal)}</dd></div>
          </dl>
        </div>
        <div class="hx-c">${chartBox(heroChart, {labels: win.map(h => h.mes), values: win.map(h => h.v26), prev: win.map(h => h.v25), meta: metaReal}, {branding:false})}</div>
      </div>
      <div class="hx-kpis">
        ${kpi('Avance de la meta del mes', pct(logro), falta > 0 ? 'Lo vendido frente a la meta' : 'Meta del mes cumplida', 'Lo vendido en el mes entre la meta real del bloque «Metas de recaudación» del reporte de gestión.', {extra: `<div class="nv-meter"><span style="width:${Math.min(100, logro * 100)}%"></span></div>`})}
        ${kpi('Estudiantes nuevos este mes', int(GT.inscritos), `${delta(cur.p26, cur.p25)} respecto a ${DY - 1} (${int(cur.p25)})`, 'Total de nuevos estudiantes matriculados en el mes de corte. La comparación usa la unidad «P» del histórico.')}
        ${kpi('Estudiantes nuevos en el año', int(ytdP26), `${delta(ytdP26, ytdP25)} respecto a ${DY - 1} (${int(ytdP25)})`, 'Estudiantes matriculados de enero al mes de corte, comparados con el mismo período del año anterior.')}
        ${kpi('Recaudación vendida en el año', usdK(ytd26), `${delta(ytd26, ytd25)} respecto a ${DY - 1} (${usdK(ytd25)})`, 'Suma de las ventas mensuales de enero al mes de corte, comparada con el mismo período del año anterior (no con el año completo).')}
        ${kpi('Pendiente por cobrar del mes', `<span class="${pendAlto ? 'down' : ''}">${usd(pend)}</span>`, `${pct(pend / GT.vendido)} de lo vendido`, `Cartera por cobrar: lo vendido que aún no se ha cobrado. Se marca en rojo cuando pasa de ${u.pendienteMax} % de lo vendido (umbral de la configuración mensual).`)}
        ${kpi('Meta de ocupación del mes', `<span class="${ocuBaja ? 'down' : ''}">${pct(ocuLogro)}</span>`, `${int(ocu['Total Inscrito'])} de ${int(ocu['Meta Real'])} cupos`, `Inscritos entre la meta real de cupos del bloque «Metas de ocupación». Se marca en rojo por debajo de ${u.ocupacionMin} % (umbral de la configuración mensual).`)}
      </div>
    </section>`;

  /* ---------- Balance del histórico ---------- */
  const meses = hist.slice(0, lastIdx + 1).filter(h => h.v26 != null);
  const arriba = meses.filter(h => h.v25 != null && h.v26 > h.v25).length;
  const mejor = meses.reduce((a, h) => h.v26 > a.v26 ? h : a, meses[0]), bajo = meses.reduce((a, h) => h.v26 < a.v26 ? h : a, meses[0]);
  const prom = meses.length ? Math.round(sum(meses, 'v26') / meses.length) : 0;
  const tendencia = `<h2 class="hx-sec">Tendencia del año</h2>
    <section class="hx">
      <div class="hx-main">
        <div class="hx-txt" data-wl="Meses por encima del año anterior" data-what="Meses de ${DY} con ventas mayores que el mismo mes de ${DY - 1}, según el histórico de ventas.">
          <p class="hx-label">Meses con ventas por encima de ${DY - 1}</p>
          <p class="hx-big hx-big-2">${arriba} de ${meses.length}</p>
          <p class="hx-sent">El mejor mes fue <b>${mejor.mes.toLowerCase()}</b> y el más bajo, <b>${bajo.mes.toLowerCase()}</b>.</p>
          <dl class="hx-cmp">
            <div><dt>Mejor mes</dt><dd>${usd(mejor.v26)}</dd></div>
            <div><dt>Mes más bajo</dt><dd>${usd(bajo.v26)}</dd></div>
            <div><dt>Promedio mensual</dt><dd>${usd(prom)}</dd></div>
          </dl>
        </div>
        <div class="hx-c">
          ${chartBox(heroChart, {labels: hist.map(h => h.mes), values: hist.map(h => h.v26), prev: hist.map(h => h.v25)})}
          <div class="hx-legend"><span><svg class="hx-sw sw-now" viewBox="0 0 24 8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4"/></svg>${DY}</span><span><svg class="hx-sw sw-prev" viewBox="0 0 24 8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4"/></svg>${DY - 1}</span><span class="src">Fuente: histórico de ventas</span></div>
        </div>
      </div>
    </section>`;

  const aviso = HAS.calidad && alta
    ? `<div class="nv-alert">Hay <b>${alta} observacion${alta === 1 ? '' : 'es'} de prioridad alta</b> sin resolver en los archivos de origen que pueden cambiar algunas de estas cifras. <a href="${tbRuta('calidad')}">Revisarlas</a></div>`
    : '';

  return cabeza + IDENTIDAD + elMes + tendencia + aviso;
}};

/* ---------- Configuración mensual (tablero comercial, líneas 596-650) ---------- */
/* =====================================================================================
   Configuración mensual: único lugar donde se editan metas, umbrales y costos manuales
   ===================================================================================== */
const fmtIn = v => v == null ? '' : String(v).replace('.', ',');
const parseIn = (s, nombre, {int: ent, max} = {}) => {
  s = String(s ?? '').trim(); if (!s) return null;
  if (!/^\d+([.,]\d{1,2})?$/.test(s)) throw new Error(`«${nombre}»: escribe solo números, con coma para los decimales (por ejemplo 1385,50) y sin puntos de miles.`);
  const n = Number(s.replace(',', '.'));
  if (ent && !Number.isInteger(n)) throw new Error(`«${nombre}» debe ser un número entero.`);
  if (max != null && n > max) throw new Error(`«${nombre}» no puede pasar de ${max}.`);
  return n;
};
V.configuracion = {render() {
  const c = cfgOf(P), u = c.umbrales, canEdit = can('editar.configuracion'), dis = canEdit ? '' : 'disabled';
  const arch = k => rent && rent[k] ? usd(Math.round(rent[k][1] * 100)) : 'sin dato';
  const raw = A.config()[cfgKey(P)] || {}, fin = raw.finanzas || {};
  const AD = advisorRows(c);
  const inp = (name, val, {ph = '', label} = {}) => `<input name="${name}" inputmode="decimal" autocomplete="off" value="${esc(fmtIn(val))}" placeholder="${esc(ph)}" aria-label="${esc(label || name)}" ${dis}>`;
  const row = (i, r) => `<tr><td>${esc(cleanName(r.name))}</td>
      <td class="n">${inp(`a${i}.metaEstudiantes`, c.asesoras[advKey(r.name)]?.metaEstudiantes, {label: 'Meta en estudiantes de ' + cleanName(r.name)})}</td>
      <td class="n">${inp(`a${i}.metaMonto`, c.asesoras[advKey(r.name)]?.metaMonto ?? (r.meta != null ? r.meta / 100 : null), {label: 'Meta en dólares de ' + cleanName(r.name)})}</td>
      <td class="n">${inp(`a${i}.metaAcumEstudiantes`, c.asesoras[advKey(r.name)]?.metaAcumEstudiantes, {label: 'Meta acumulada en estudiantes de ' + cleanName(r.name)})}</td>
      <td class="n">${inp(`a${i}.metaAcumMonto`, c.asesoras[advKey(r.name)]?.metaAcumMonto, {label: 'Meta acumulada en dólares de ' + cleanName(r.name)})}</td></tr>`;
  const fld = (name, label, val, ph, hint) => `<label class="fld">${label}${inp(name, val, {ph, label})}${hint ? `<small class="hint">${hint}</small>` : ''}</label>`;
  return repHead(`Configuración mensual - ${MES[P]} ${DY}`, [['Período', `${MES[P]} ${DY}`], ['Estado', c.guardada ? 'Con valores propios' : 'Usa los valores del archivo'], ['Quién edita', canEdit ? 'Tu rol puede editar' : 'Solo lectura']], '', 'Aquí parametrizas cada mes. Gestión Comercial solo lee estos valores: ninguna cifra maestra se cambia desde el reporte.')
  + (isProj(P) ? `<div class="note-gold note-row top"><span>${MES[P]} es una proyección: puedes dejar listas sus metas y umbrales antes de que llegue el reporte.</span></div>` : '')
  + `<form class="cfg" data-form="config" novalidate>
    <div>
      ${panel('Umbrales de rendimiento', 'Semáforo de las asesoras y alertas de las tarjetas', `<div class="form">
        <div class="grid g3" style="gap:12px">
          ${fld('u.verde', 'Verde desde (%)', u.verde, '100', 'Cumplimiento que se considera «En meta».')}
          ${fld('u.ambar', 'Ámbar desde (%)', u.ambar, '70', 'Por debajo de este valor es «Crítico».')}
          ${fld('u.pendienteMax', 'Pendiente por cobrar máximo (%)', u.pendienteMax, '50', 'Alerta si supera este % de lo vendido.')}
          ${fld('u.ocupacionMin', 'Ocupación mínima (%)', u.ocupacionMin, '70', 'Alerta si el logro queda por debajo.')}
          ${fld('u.cacMax', 'Costo de adquisición máximo ($)', u.cacMax, 'Sin límite', 'Alerta si lo supera. Vacío: sin alerta.')}
          ${fld('u.margenMin', 'Margen mínimo (%)', u.margenMin, 'Sin límite', 'Alerta si baja de este % de los ingresos.')}
        </div></div>`)}
    </div>
    <div class="mt">${panel('Metas por asesora', 'Cuota del mes y acumulada del año. Vacío en la cuota del mes: se usa la meta del reporte de gestión.', `<div class="tw full"><table class="cfg-t"><thead><tr><th>Asesora</th><th class="n">Meta del mes (estudiantes)</th><th class="n">Meta del mes ($)</th><th class="n">Meta acumulada (estudiantes)</th><th class="n">Meta acumulada ($)</th></tr></thead><tbody>${AD.map((r, i) => row(i, r)).join('')}</tbody></table></div>`)}</div>
    <div class="mt">${panel('Costos y gastos manuales', 'Alimentan el margen, el costo de adquisición y el costo de mercadeo y ventas. Vacío: se usa el valor del archivo. Montos en dólares.', `<div class="grid g3" style="gap:14px">
      ${fld('f.publicidad', 'Publicidad y mercadeo ($)', fin.publicidad, arch('Inversión Meta ADS'), 'Archivo: ' + arch('Inversión Meta ADS'))}
      ${fld('f.gastosOperativos', 'Gastos operativos ($)', fin.gastosOperativos, arch('Gastos Operativos'), 'Archivo: ' + arch('Gastos Operativos'))}
      ${fld('f.gastosVenta', 'Gastos de venta ($)', fin.gastosVenta, '0,00', 'Se restan en el margen.')}
      ${fld('f.costoAdquisicion', 'Costos de adquisición directos ($)', fin.costoAdquisicion, '0,00', 'Se suman al costo por cliente.')}
      ${fld('f.costoMercadeoVentas', 'Total de costos de mercadeo y ventas ($)', fin.costoMercadeoVentas, C ? usd(C.resumen.items[2][1]) : 'sin dato', 'Solo si quieres reemplazar el total del archivo.')}
    </div>`)}</div>
    <p class="fld-err" role="alert"></p>
    ${canEdit ? `<div class="form-ft cfg-ft"><button class="btn" type="button" data-cfg-reset>Volver a los valores del archivo</button><button class="btn btn-cta" type="submit">Guardar ${MES[P].toLowerCase()}</button></div>`
      : `<div class="note-gold">Tu rol ve esta configuración, pero no la cambia. Pídele a Dirección o a Administración que la actualice.</div>`}
  </form>`;
}};
/* ---------- Resto de los módulos del tablero (tablero comercial, líneas 652-803) ---------- */
V.equipo = {render() {
  const cols = [{k: 'name', l: 'Asesora', f: v => esc(cleanName(v)) + (PROPIAS && first(v) === first(ME.asesora) ? ' <span class="sc sc-gray">Tú</span>' : '')}, {k: 'inscritos', l: 'Inscritos', n: 1, f: int}, money('vendido', 'Monto vendido'), money('recurrencia', 'Recurrencia'), money('cuota1', '1.ª cuota'), money('entradas', 'Entradas'), money('pendiente', 'Pendiente'), money('com10', 'Comisión 10 %'), money('com7', 'Vendedor 7 %'), money('com3', 'Gerente 3 %')];
  const max = Math.max(...ADV.flatMap(a => a.counts));
  const sedeHead = D.gc.sedes.map(([n, span]) => `<th colspan="${span}" style="text-align:center">${esc(n)}</th>`).join('');
  const heat = `<div class="tw"><table class="heat"><thead><tr><th></th>${sedeHead}<th></th></tr><tr><th>Asesora</th>${D.gc.codes.map(c => `<th class="n" title="${esc(CAT[c] || c)}">${esc(c)}</th>`).join('')}<th class="n">Total</th></tr></thead><tbody>${ADV.map(a => `<tr><td>${esc(cleanName(a.name))}</td>${a.counts.map((n, i) => `<td class="c" style="${n ? `background:color-mix(in oklab,var(--c-now) ${12 + 70 * n / max}%,var(--surface));color:${n / max > .5 ? '#fff' : 'var(--ink)'}` : 'color:var(--muted-2)'}" data-tip="<b>${esc(cleanName(a.name))} · ${esc(D.gc.codes[i])}</b><br>${esc(CAT[D.gc.codes[i]] || '')}<br>${n} inscritos">${n || '·'}</td>`).join('')}<td class="n strong">${a.inscritos}</td></tr>`).join('')}</tbody><tfoot><tr><td>Total</td>${GT.counts.map(n => `<td class="n">${n}</td>`).join('')}<td class="n">${GT.inscritos}</td></tr></tfoot></table></div>`;
  const cierre = D.cierre.rows.slice(0, -1), ct = D.cierre.rows.at(-1);
  const eff = D.ads.eff.rows.slice(0, -1), et = D.ads.eff.rows.at(-1);
  const recon = D.cvSheets.map(s => { const g = ADV.find(a => first(a.name) === first(s.sheet.slice(3))); const t = s.totals; const k10 = 'Comisiones del Departamento 10%'; return {hoja: s.sheet, vendHoja: t['Monto Total Vendido'], vendRes: g?.vendido, comHoja: t[k10], comRes: g?.com10, pend: t['Pendiente por Cobrar'], pendRes: g?.pendiente}; });
  const diff = (a, b) => a === b ? `<span class="muted">${usd(a)}</span>` : `<span class="down">${usd(a)}</span><small>resumen: ${usd(b)}</small>`;
  const sw = (v, r) => typeof v === 'string' ? flag(v) : r;
  return reportNote() + head('Métricas operativas', 'Rendimiento por asesora', 'Ventas, cobranza y comisiones de cada asesora, qué programas vende y qué tan bien convierte sus contactos.' + (HAS.ventas ? ' Doble clic en una fila para ver sus ventas.' : ''))
  + panel('Resultados por asesora', 'Montos del reporte de gestión comercial', table(cols, ADV, {rowKey: a => 'adv:' + a.name, foot: Object.fromEntries(cols.map(c => [c.k, c.k === 'name' ? 'Total' : c.f(GT[c.k], GT)]))}) + src('GESTIÓN COMERCIAL · B11:Y16'))
  + `<div class="grid g2 mt">
    ${panel('Monto vendido', 'Ordenado de mayor a menor', bars([...ADV].sort((a, b) => b.vendido - a.vendido).map(a => ({l: cleanName(a.name), v: a.vendido, tip: `<b>${esc(cleanName(a.name))}</b><br>Vendido ${usd(a.vendido)}<br>Pendiente ${usd(a.pendiente)} (${pct(a.pendiente / a.vendido)})`}))))}
    ${panel('Pendiente por cobrar', 'Qué parte de lo vendido falta cobrar', bars([...ADV].sort((a, b) => b.pendiente - a.pendiente).map(a => ({l: cleanName(a.name), v: a.pendiente, label: `${usd(a.pendiente)} · ${pct(a.pendiente / a.vendido, 0)}`})), {alt: 1}))}
  </div>`
  + sec('Mezcla de programas') + panel('Inscritos por programa y sede', 'Más intenso, más inscritos. Pasa el cursor para ver el nombre del programa.', heat + src('GESTIÓN COMERCIAL · C9:P16'))
  + sec('Conversión de contactos') + `<div class="grid">
    ${panel('Cierre de ventas por asesora', `Total: ${int(ct[2])} inscritos de ${int(ct[1])} contactos · ${pct(ct[3])}`, table([{k: 0, l: 'Asesora', f: v => esc(cleanName(v))}, {k: 1, l: 'Contactos', n: 1, f: int}, {k: 2, l: 'Inscritos', n: 1, f: int}, {k: 3, l: 'Conversión', n: 1, f: v => pct(v)}], cierre) + src('GESTIÓN COMERCIAL · B28:J35'))}
    ${panel('Contactos por canal', esc(D.ads.eff.title.toLowerCase().replace(/^./, c => c.toUpperCase())), table([{k: 0, l: 'Asesora', f: v => esc(cleanName(v))}, {k: 1, l: 'Meta', n: 1, f: int}, {k: 2, l: 'CRM', n: 1, f: int}, {k: 3, l: 'Formulario', n: 1, f: int}, {k: 4, l: 'Presencial', n: 1, f: int}, {k: 5, l: 'Total', n: 1, f: int}, {k: 6, l: 'Cierres', n: 1, f: v => sw(v, int(v))}, {k: 7, l: 'Logro', n: 1, f: v => sw(v, pct(v))}], eff, {foot: {0: 'Total', 1: int(et[1]), 2: int(et[2]), 3: int(et[3]), 4: int(et[4]), 5: int(et[5]), 6: sw(et[6], int(et[6])), 7: sw(et[7], pct(et[7]))}}) + src('GESTION META ADS · B25:I31'))}
  </div>`
  + (recon.length ? sec('Cuadre con las hojas de cada asesora') + panel('Resumen frente a hoja individual', 'En rojo cuando el total de la hoja no coincide con el resumen de gestión', table([{k: 'hoja', l: 'Hoja'}, {k: 'vendHoja', l: 'Vendido (hoja)', n: 1, f: (v, r) => diff(v, r.vendRes)}, {k: 'pend', l: 'Pendiente (hoja)', n: 1, f: (v, r) => diff(v, r.pendRes)}, {k: 'comHoja', l: 'Comisión 10 % (hoja)', n: 1, f: (v, r) => diff(v, r.comRes)}], recon) + src('Hojas CV · fila de TOTAL')) : '');
}};

V.marketing = {render() {
  const Ad = D.ads, rows = Ad.rows.map(r => Object.fromEntries(['campana', 'resp', 'inv', 'diario', 'ini', 'fin', 'dias', 'obj', 'target', 'res', 'ventas', 'cpl', 'cpc'].map((k, i) => [k, r[i]])));
  const fl = v => typeof v === 'string' ? flag(v) : int(v);
  const tot = pup['Total de Pupitres'], segs = [['Ocupados', pup['Pupitres Ocupados'], 'var(--c-deep)'], ['Vendidos este mes', pup['Pupitres Vendidos'], 'var(--c-now)'], ['Disponibles', pup['Pupitres Disponibles'], 'var(--fill)']];
  const ocupacion = panel('Ocupación de cupos', `${pct(pup['De Ocupación'])} de ${int(tot)} pupitres en uso`, `<div class="stack" role="img" aria-label="Ocupación de pupitres">${segs.map(([l, v, c]) => `<span style="width:${100 * v / tot}%;background:${c}" data-tip="<b>${l}</b><br>${int(v)} · ${pct(v / tot)}"></span>`).join('')}</div><div class="legend" style="margin-top:12px">${segs.map(([l, v, c]) => `<span><i style="background:${c};box-shadow:inset 0 0 0 1px var(--hair)"></i>${l}: ${int(v)}</span>`).join('')}</div>
      <dl class="kv" style="margin-top:20px">${D.metas.ocupacion.items.map(([k, v]) => `<dt>${esc(k.replace(':', ''))}</dt><dd>${/Logro/.test(k) ? pct(v) : int(v)}</dd>`).join('')}</dl>` + src('GESTIÓN COMERCIAL · N23:Q35'));
  return reportNote() + head(esc(Ad.title.replace(/^\W+/, '')), 'Embudo y publicidad', `Cuánto se invirtió en campañas, cuántos contactos llegan por canal y cómo se traducen en inscripciones${rent ? ' y rentabilidad' : ''}.`)
  + `<div class="grid g4">
    ${metric('Inversión en campañas', usd(Ad.total.inversion), `${rows.length} campañas · ${int(sum(rows, 'dias'))} días activas`, 'Suma de la inversión de las campañas Meta ADS cargadas en la hoja de gestión de publicidad.')}
    ${metric('Contactos totales', int(Ad.eff.rows.at(-1)[5]), 'Meta ADS + CRM + formulario + presencial', 'Total de contactos (leads) del equipo por todos los canales.')}
    ${metric('Costo por contacto', flag('sin datos'), 'Las campañas no tienen resultados cargados', 'Inversión entre contactos de cada campaña. Sin resultados por campaña no se puede calcular.')}
    ${rent ? metric('Inversión usada en rentabilidad', usd(Math.round(rent['Inversión Meta ADS'][1] * 100)), 'La que usan el retorno y el costo por adquisición', 'Cifra de inversión del bloque de rentabilidad. Cuando no coincide con la suma de campañas, manda la del reporte.') : metric('Inscritos del mes', int(GT.inscritos), `Conversión ${pct(D.cierre.rows.at(-1)[3])}`)}
  </div>`
  + `<div class="mt">${panel('Campañas Meta ADS', 'Inversión, duración y público de cada campaña', table([{k: 'campana', l: 'Campaña', wrap: 1, f: (v, r) => `${esc(v)}<small>${esc(r.obj)} · ${esc(r.target)}</small>`}, {k: 'resp', l: 'Responsable'}, money('inv', 'Inversión'), money('diario', 'Gasto diario'), {k: 'ini', l: 'Período', f: (v, r) => `${dmy(v)} – ${dmy(r.fin)}`}, {k: 'dias', l: 'Días', n: 1, f: int}, {k: 'res', l: 'Resultados', n: 1, f: v => v == null ? '<span class="muted">—</span>' : int(v)}, {k: 'ventas', l: 'Ventas', n: 1, f: v => v == null ? '<span class="muted">—</span>' : int(v)}, {k: 'cpl', l: 'Costo por contacto', n: 1, f: fl}, {k: 'cpc', l: 'Costo por venta', n: 1, f: fl}], rows, {foot: {campana: esc(Ad.total.label), inv: usd(Ad.total.inversion), diario: fl(Ad.total.gastoDiario), res: int(Ad.total.resultados), ventas: int(Ad.total.ventas), cpl: fl(Ad.total.cpl), cpc: fl(Ad.total.cpc)}}) + `<dl class="kv" style="margin-top:16px">${Ad.legend.items.map(([k, v]) => `<dt>${esc(k)}</dt><dd style="font-weight:400">${esc(v)}</dd>`).join('')}</dl>` + src('GESTION META ADS · B9:N22, L24:M27'))}</div>`
  + `<div class="grid g2 mt">
    ${panel('Inversión por campaña', 'Dólares', bars(rows.map((r, i) => ({l: `${i + 1}. ${r.campana.split('|')[0].replace('Campaña ', '').trim()}`, v: r.inv, tip: `<b>${esc(r.campana)}</b><br>${usd(r.inv)} en ${r.dias} días`}))))}
    ${panel('Contactos por canal', 'Suma del equipo', bars(['Meta', 'CRM', 'Formulario', 'Presencial'].map((l, i) => ({l, v: Ad.eff.rows.at(-1)[i + 1], label: int(Ad.eff.rows.at(-1)[i + 1])})), {fmt: int, alt: 1}))}
  </div>`
  + (rent ? sec('Rentabilidad del mes') + `<div class="grid g2">
    ${panel(norm(D.rent.title) === norm('Rentabilidad del mes') ? 'Indicadores' : esc(D.rent.title), 'Valores e indicadores tal como están en el archivo', table([{k: 0, l: 'Indicador'}, {k: 1, l: 'Valor', n: 1, f: (v, r) => /CPA|Ingresos|Inversi|Gastos|Margen/.test(r[0]) ? usd(Math.round(v * 100)) : f2.format(v) + ' veces'}, {k: 2, l: 'Indicador (%)', n: 1, f: v => typeof v === 'number' ? pct(v) : '—'}], D.rent.rows) + `<p class="note-gold">El margen como porcentaje divide entre las comisiones; sobre los ingresos sería <b>${pct(rent['Margen de Utilidad'][1] / rent['Ingresos Brutos'][1])}</b>. El retorno no incluye nómina ni herramientas.</p>` + src('GESTIÓN COMERCIAL · B37:J44'))}
    ${ocupacion}</div>` : `<div class="mt">${ocupacion}</div>`);
}};

V.tendencias = {render() {
  const months = hist.map(h => h.mes);
  const im = invMonths.map(m => ({m, rows: INV.filter(r => r.mes === m)}));
  const va = D.varAnual, mk = im.findIndex(x => x.m === P + 1);
  return head('Tendencias', 'Cómo se mueve el negocio', `Histórico mensual de ventas ${DY - 1}–${DY}${HAS.facturas ? ' y movimiento de la facturación de 2026' : ''}. El mes elegido arriba queda resaltado; doble clic en un gráfico para verlo en grande.`)
  + `<div class="grid g2">
    ${panel('Ventas en dólares', 'Monto mensual', lineLegendHtml() + chartBox(lineChart, {mark: P, labels: months, series: [{name: String(DY), values: hist.map(h => h.v26), color: 'var(--c-now)'}, {name: String(DY - 1), values: hist.map(h => h.v25), color: 'var(--c-prev)', dash: 1}]}))}
    ${panel('Ventas en cantidad (P)', 'Unidad del archivo, pendiente de confirmar', lineLegendHtml() + chartBox(lineChart, {mark: P, labels: months, fmt: int, tickFmt: v => f0.format(v), series: [{name: String(DY), values: hist.map(h => h.p26), color: 'var(--c-now)'}, {name: String(DY - 1), values: hist.map(h => h.p25), color: 'var(--c-prev)', dash: 1}]}))}
  </div>`
  + `<div class="mt">${panel('Histórico de ventas', 'Valores y variaciones del archivo', table([{k: 'mes', l: 'Mes'}, money('v25', `${DY - 1} ($)`), {k: 'p25', l: `${DY - 1} (P)`, n: 1, f: int}, money('v26', `${DY} ($)`), {k: 'p26', l: `${DY} (P)`, n: 1, f: int}, {k: 'dv', l: 'Variación ($)', n: 1, f: v => v == null ? '—' : `<span class="${v >= 0 ? 'up' : 'down'}">${pct(v)}</span>`}, {k: 'dp', l: 'Variación (P)', n: 1, f: v => v == null ? '—' : `<span class="${v >= 0 ? 'up' : 'down'}">${pct(v)}</span>`}], hist, {foot: {mes: esc(D.hist.total[0]), v25: usd(D.hist.total[1]), p25: int(D.hist.total[2]), v26: usd(D.hist.total[3]), p26: int(D.hist.total[4]), dv: pct(D.hist.total[5]), dp: pct(D.hist.total[6])}}) + `<p class="note-gold">El total anual compara el año completo de ${DY - 1} con lo que va de ${DY}. En el mismo período (enero–${cur.mes.toLowerCase()}): ${DY} ${usd(ytd26)} frente a ${DY - 1} ${usd(ytd25)}, <b>${pct(ytd26 / ytd25 - 1)}</b>.</p>` + src('Formatos de Histórico de Ventas'))}</div>`
  + (HAS.facturas ? sec(`Facturación ${INVY}`) + `<div class="grid g2">
    ${panel('Monto facturado por mes', 'Suma de la columna MONTO', chartBox(colChart, {mark: mk >= 0 ? mk : null, labels: im.map(x => MES[x.m - 1]), values: im.map(x => sum(x.rows, 'monto')), tips: im.map(x => `<b>${MES[x.m - 1]}</b><br>${usd(sum(x.rows, 'monto'))}<br>${x.rows.length} registros`)}) + `<p class="src">${MES[invMonths.at(-1) - 1]} está en curso en el archivo.</p>`, `<a class="btn btn-sm" href="${tbRuta('facturas')}">Ver registros</a>`)}
    ${panel('Registros de facturación por mes', 'Cantidad de filas con cliente', chartBox(colChart, {mark: mk >= 0 ? mk : null, labels: im.map(x => MES[x.m - 1]), values: im.map(x => x.rows.length), fmt: int, tickFmt: v => f0.format(v), tips: im.map(x => `<b>${MES[x.m - 1]}</b><br>${x.rows.length} registros<br>Promedio ${usd(Math.round(sum(x.rows, 'monto') / x.rows.length))}`)}))}
  </div>` : '')
  + sec('Variación anual del reporte de gestión') + `<div class="grid g2">${[va.ventas, va.inventario].map((b, j) => panel(esc(b.title.trim()), 'Rótulos tal como están en el archivo', `<dl class="kv">${b.items.map(([k, v], i) => `<dt>${esc(k)}</dt><dd>${i === 2 ? pct(v) : j ? int(v) : usd(Math.round(v * 100))}</dd>`).join('')}</dl><p class="src">Compara ${MES[CUT].toLowerCase()} de ${DY - 1} con ${MES[CUT].toLowerCase()} de ${DY}, tal como lo trae el reporte.</p>` + src('GESTIÓN COMERCIAL · N37:Q45'))).join('')}</div>`;
}};

const dateCell = (v, r) => v ? esc(dmy(v)) : flag(r.fechaOrigen);
const SALE_COLS = [{k: 'fecha', l: 'Fecha', f: dateCell}, {k: 'hoja', l: 'Asesora'}, {k: 'cliente', l: 'Cliente', f: (v, r) => `${esc(v)}<small>C.I. ${esc(r.cedula || '—')}</small>`}, {k: 'producto', l: 'Programa', f: v => `<span title="${esc(CAT[v] || '')}">${esc(v)}</span>`},
  money('montoTotal', 'Monto total'), money('recurrencia', 'Recurrencia'), money('cuota1', '1.ª cuota'), money('inscripcion', 'Inscripción'), money('entradas', 'Entradas'), money('solvencia', 'Solvencia anterior'), {k: 'mesCulminacion', l: 'Culmina servicio anterior'}, money('pendiente', 'Pendiente'), {k: 'factura', l: 'N.º factura'}, money('com10', 'Comisión 10 %'), money('com7', '7 %'), money('com3', '3 %'), {k: 'fila', l: 'Fila', n: 1}];
V.ventas = {count: SALES.length, per: 25, filtered() {
  const s = state.ventas, q = norm(s.q);
  return SALES.filter(r => (!s.hoja || r.hoja === s.hoja) && (!s.producto || r.producto === s.producto) && (!q || norm(`${r.cliente} ${r.producto} ${r.factura} ${r.hoja}`).includes(q)));
}, region() {
  const s = state.ventas, rows = sortRows(this.filtered(), s), per = this.per;
  const foot = {fecha: 'Total filtrado', cliente: int(rows.length) + ' ventas'};
  SALE_COLS.filter(c => c.money).forEach(c => foot[c.k] = rows.some(r => r[c.k] != null) ? usd(sum(rows, c.k)) : '—');
  return `<div class="grid g4 mb">${metric('Ventas', int(rows.length))}${metric('Monto total', usd(sum(rows, 'montoTotal')))}${metric('Pendiente', usd(sum(rows, 'pendiente')))}${metric('Con número de factura', pct(rows.filter(r => r.factura).length / (rows.length || 1), 0))}</div>`
    + table(PROPIAS ? SALE_COLS.filter(c => c.k !== 'hoja') : SALE_COLS, rows.slice(s.p * per, s.p * per + per), {foot, sortable: 1, sortKey: s.sk, sortDir: s.sd, rowKey: r => 'sale:' + r.id}) + pager(s, rows.length, per);
}, render() {
  const s = state.ventas;
  return reportNote() + head(PROPIAS ? `Detalle · hoja de ${esc(ME.asesora)}` : 'Detalle · hojas por asesora', PROPIAS ? `Tus ventas de ${cur.mes.toLowerCase()}` : `Ventas de ${cur.mes.toLowerCase()}`, `${PROPIAS ? `Tus ${SALES.length} ventas registradas` : `Las ${SALES.length} ventas registradas en las hojas de cada asesora`}, con todos sus montos. La cédula se muestra parcial para proteger al cliente. Doble clic o doble toque en una fila para ver el detalle.`, csvBtn('ventas'))
  + `<div class="tools">${PROPIAS ? '' : sel('hoja', 'Asesora', HOJAS.map(v => [v, v]), s.hoja)}${sel('producto', 'Programa', [...new Set(SALES.map(r => r.producto))].sort().map(v => [v, `${v} · ${CAT[v] || ''}`]), s.producto)}${search(s.q || '', 'Cliente, programa o factura')}${clearBtn(s)}</div>
  <div id="region">${this.region()}</div>` + src(`${esc(D.gc.title.split('|')[0].trim())} · hojas CV`);
}};

const INV_COLS = [{k: 'fecha', l: 'Fecha', f: dateCell}, {k: 'mes', l: 'Hoja', f: v => MES[v - 1]}, {k: 'asesor', l: 'Asesor', f: v => esc(titleCase(v))}, {k: 'cliente', l: 'Cliente', f: (v, r) => `${esc(v)}<small>C.I. ${esc(r.cedula || '—')}</small>`},
  {k: 'factura', l: 'N.º factura', f: v => v ? esc(v) : '<span class="muted">—</span>'}, money('monto', 'Monto'), {k: 'programa', l: 'Programa', f: (v, r) => `${esc(v || '—')}${r.familia.toLowerCase() !== String(v).toLowerCase() ? `<small>${esc(r.familia)}</small>` : ''}`}, {k: 'lapso', l: 'Lapso'}, {k: 'horario', l: 'Horario'}, {k: 'telefono', l: 'Teléfono'}, {k: 'correo', l: 'Correo'}, {k: 'fila', l: 'Fila', n: 1}];
INV.forEach((r, i) => r._i = i);
V.facturas = {count: INV.length, per: 25, filtered() {
  const s = state.facturas, q = norm(s.q);
  return INV.filter(r => (!s.mes || r.mes === +s.mes) && (!s.asesor || r.asesor === s.asesor) && (!s.familia || r.familia === s.familia) && (!q || norm(`${r.cliente} ${r.programa} ${r.factura} ${r.lapso}`).includes(q)));
}, region() {
  const s = state.facturas, rows = sortRows(this.filtered(), s), per = this.per, tot = sum(rows, 'monto');
  const fam = invBy('familia', rows).sort((a, b) => b.v - a.v), adv = invBy('asesor', rows).sort((a, b) => b.v - a.v);
  const top = (list, n) => list.length > n ? [...list.slice(0, n - 1), list.slice(n - 1).reduce((o, g) => ({l: `Otros (${list.length - n + 1})`, n: o.n + g.n, v: o.v + g.v}), {n: 0, v: 0})] : list;
  const empty = s.mes && isProj(+s.mes - 1) ? `<b>${MES[+s.mes - 1]} todavía no tiene registros</b>Es el próximo mes. <button class="btn btn-sm" type="button" data-clear>Ver todo el año</button>` : undefined;
  const tj = (ic, t, v, d = '', cls = '') => `<div class="ag-resumen ${cls}"><span class="ag-resumen-ic" aria-hidden="true">${icon(ic)}</span><span class="ag-resumen-t">${t}</span><strong class="ag-resumen-v">${v}</strong><span class="ag-resumen-d">${d}</span></div>`;
  const conF = rows.filter(r => r.factura).length;
  return `<section class="ag-resumen-grid vg-kpis mb" aria-label="Resumen de facturación">${tj('receipt', 'Registros', int(rows.length), s.mes ? MES[+s.mes - 1] : 'Todo el año')}${tj('invoice', 'Monto facturado', usd(tot), 'Suma de la columna monto')}${tj('trend', 'Promedio por registro', usd(rows.length ? Math.round(tot / rows.length) : null), 'Monto entre registros')}${tj('check', 'Con número de factura', int(conF), pct(conF / (rows.length || 1)) + ' del total', rows.length && conF === rows.length ? 'is-ok' : '')}</section>
  ${rows.length ? `<div class="grid g2 mb">${panel('Por familia de programa', 'Las 10 con más monto facturado', bars(top(fam, 10).map(g => ({l: g.l, v: g.v, tip: `<b>${esc(g.l)}</b><br>${usd(g.v)} · ${g.n} registros`}))))}${panel('Por asesor', 'Los 10 con más monto facturado', bars(top(adv, 10).map(g => ({l: titleCase(g.l), v: g.v, tip: `<b>${esc(g.l)}</b><br>${usd(g.v)} · ${g.n} registros`})), {alt: 1}))}</div>` : ''}`
  + (() => { const lado = typeof window.agoraCobrosLado === 'function' ? window.agoraCobrosLado() : '';
    const sec = `<section class="panel pf-sec vg-tabla fa-tabla"><header class="pf-sec-h"><span class="pf-sec-ic" aria-hidden="true">${icon('invoice')}</span><div class="pf-sec-tx"><h2>Registros${s.mes ? ' de ' + MES[+s.mes - 1].toLowerCase() : ' del año'}</h2><p>${int(rows.length)} ${rows.length === 1 ? 'registro' : 'registros'} en la vista · ${usd(tot)}</p></div></header>`
      + table(INV_COLS, rows.slice(s.p * per, s.p * per + per), {foot: {fecha: 'Total filtrado', monto: usd(tot)}, sortable: 1, sortKey: s.sk, sortDir: s.sd, rowKey: r => 'inv:' + r._i, empty}) + pager(s, rows.length, per) + '</section>';
    return lado ? `<div class="vg-cols fa-cols">${sec}${lado}</div>` : sec; })();
}, render() {
  const s = state.facturas;
  return head(`Registro documental · ${MES[invMonths[0] - 1].toLowerCase()} a ${MES[invMonths.at(-1) - 1].toLowerCase()} 2026`, 'Facturación', `Los ${int(INV.length)} registros de los libros mensuales. El mes elegido arriba filtra la tabla. Un registro no confirma por sí solo un cobro ni una factura fiscal. Cédula, teléfono y correo aparecen parciales.`, csvBtn('facturas'))
  + `<div class="tools">${sel('mes', 'Mes', [...invMonths.map(m => [m, MES[m - 1]]), ...(isProj(P) && !invMonths.includes(P + 1) ? [[P + 1, MES[P] + ' (proyección)']] : [])], s.mes, 'Todo el año')}${sel('asesor', 'Asesor', [...new Set(INV.map(r => r.asesor))].sort().map(v => [v, titleCase(v)]), s.asesor)}${sel('familia', 'Programa', [...new Set(INV.map(r => r.familia))].sort().map(v => [v, v]), s.familia)}${search(s.q || '', 'Cliente, programa, lapso o factura')}${clearBtn(s)}</div>
  <div id="region">${this.region()}</div>` + src(`Libros de facturación ${INVY} · ${D.inv.sheets.length} hojas mensuales`);
}};

V.costos = {render() {
  const t3 = (t, extra) => table([{k: 0, l: t.cols[0]}, {k: 1, l: t.cols[1]}, {k: 2, l: t.cols[2], n: 1, f: (v, r) => usd(v) + (r[3] ? `<small>escrito como «${esc(r[3])}»</small>` : '')}], t.rows, extra);
  const fixedReal = C.nomina.total + C.herr.totalReal;
  return reportNote() + head(esc(C.title), 'Costos de mercadeo y ventas', 'Gastos fijos (nómina, herramientas y servicios), gastos variables (publicidad, interfaz de WhatsApp y comisiones) y la inversión prevista. Se muestran los totales del archivo y, cuando no cuadran, la suma real de las líneas.')
  + `<div class="grid g4">
    ${metric(esc(C.resumen.items[2][0]), usd(C.resumen.items[2][1]), 'Total del archivo', 'Total de la estructura de costos tal como lo calcula el archivo.')}
    ${metric(esc(C.fijos.label), usd(C.fijos.total), `Suma real de las líneas: <b class="strong">${usd(fixedReal)}</b>`, 'Nómina más herramientas y servicios. El total de herramientas del archivo deja fuera dos líneas de Digitel.', fixedReal !== C.fijos.total ? 'micro-red' : '')}
    ${metric(esc(C.variables.label), usd(C.variables.total), 'Publicidad, WhatsApp y comisiones', 'Gastos que cambian con el volumen de ventas y campañas.')}
    ${metric(esc(C.proximos.label), usd(C.proximos.total), `Suma real: <b class="strong">${usd(C.proximos.totalReal)}</b>`, 'Gastos previstos. Tres montos están escritos como texto, por eso la fórmula del archivo no los suma.', C.proximos.totalReal !== C.proximos.total ? 'micro-red' : '')}
  </div>`
  + sec(esc(C.fixedTitle)) + `<div class="grid g2">
    ${panel(esc(C.nomina.title.replace('Nomina', 'Nómina')), `${C.nomina.rows.length} cargos`, t3(C.nomina, {foot: {0: esc(C.nomina.totalLabel), 2: usd(C.nomina.total)}}) + src('Estructura de Costo · B7:D17'))}
    ${panel(esc(C.herr.title), `${C.herr.rows.length} servicios · líneas telefónicas parciales`, t3(C.herr, {foot: {0: 'Total del archivo / suma real', 2: `${usd(C.herr.total)}<small>${usd(C.herr.totalReal)}</small>`}}) + `<p class="note-gold"><code>${esc(C.herr.formula)}</code> deja fuera las dos últimas líneas de Digitel (${usd(C.herr.totalReal - C.herr.total)}).</p>` + src('Estructura de Costo · B18:D31'))}
  </div>`
  + sec(esc(C.varTitle)) + `<div class="grid g2">
    ${panel(esc(C.inversion.title), norm(C.inversion.title) === norm('Inversión del mes') ? 'Publicidad e interfaz de WhatsApp' : 'Inversión del mes', t3(C.inversion) + src('Estructura de Costo · F7:H10'))}
    ${panel(esc(C.comisiones.title), 'Cifra distinta al resumen de gestión', t3(C.comisiones) + `<p class="src" style="color:var(--muted)">Resumen de gestión: ${usd(GT.com10)}</p>` + src('Estructura de Costo · F11:H14'))}
  </div>`  /* 2.41.0 · sin «Resumen de costos»: repetía las tres cifras de las tarjetas de arriba (motor de redundancias) */
  + `<div class="mt">${panel(esc(C.proximos.title), 'Inversión prevista', t3(C.proximos, {foot: {0: esc(C.proximos.label) + ' / suma real', 2: `${usd(C.proximos.total)}<small>${usd(C.proximos.totalReal)}</small>`}}) + src('Estructura de Costo · F21:H27'))}</div>`;
}};

V.catalogo = {render() {
  const sold = Object.fromEntries(D.gc.codes.map((c, i) => [c, GT.counts[i]]));
  const fam = Object.fromEntries(invBy('familia').map(g => [g.l, g]));
  const rows = D.catalog.rows.map(r => ({code: r[0], name: r[1], mensual: r[2], dur: r[3], sold: sold[r[0]], inv: fam[r[0]]}));
  return reportNote() + head(esc(D.catalog.title.toLowerCase().replace(/^./, c => c.toUpperCase())), 'Catálogo de programas', `Programas, mensualidad y duración según la leyenda del reporte, con lo inscrito en el mes${HAS.facturas ? ' y lo facturado en el año' : ''}.${HAS.ventas ? ' Doble clic en un programa para ver sus ventas.' : ''}`)
  + panel('Programas', `${rows.length} acrónimos`, table([{k: 'code', l: 'Acrónimo', f: v => `<b class="strong">${esc(v)}</b>`}, {k: 'name', l: 'Programa', wrap: 1}, {k: 'mensual', l: 'Mensualidad', n: 1, f: v => typeof v === 'number' ? usd(v * 100) : esc(v)}, {k: 'dur', l: 'Duración'}, {k: 'sold', l: `Inscritos ${cur.mes.slice(0, 4).toLowerCase()}.`, n: 1, f: v => v == null ? '<span class="muted">no se cuenta</span>' : int(v)}, ...(HAS.facturas ? [{k: 'inv', l: 'Registros facturados 2026', n: 1, f: v => v ? `${int(v.n)}<small>${usd(v.v)}</small>` : '<span class="muted">—</span>'}] : [])], rows, {rowKey: r => 'prog:' + r.code}) + src('GESTIÓN COMERCIAL · S18:Y34' + (HAS.facturas ? ' · FACTURAS 2026' : '')))
  ;
}};

V.calidad = {count: ISSUES.length, region() {
  const s = state.calidad, rank = {Alta: 0, Media: 1, Baja: 2}, N = notes(), edit = can('editar.observaciones');
  const list = ISSUES.filter(i => !s.sev || (s.sev === 'resueltas' ? N[i.id]?.resuelta : i.sev === s.sev && !N[i.id]?.resuelta)).sort((a, b) => rank[a.sev] - rank[b.sev]);
  const cls = {Alta: 'sc-bad', Media: 'sc-warn', Baja: 'sc-gray'};
  return `<section class="panel">${list.map(i => { const n = N[i.id]; return `<article class="issue ${n?.resuelta ? 'is-done' : ''}"><span class="sc ${n?.resuelta ? 'sc-ok' : cls[i.sev]}">${n?.resuelta ? 'Resuelta' : i.sev}</span><div><h3>${esc(i.title)} <span class="muted" style="font-weight:400">· ${esc(i.area)}</span></h3><p>${esc(i.detail)}</p><code>${esc(i.src)}</code>${n?.resuelta ? `<p class="src">Marcada como resuelta por ${esc(n.por)} el ${stamp(n.ts)}</p>` : ''}${edit ? `<div class="issue-act"><button class="btn btn-sm ${n?.resuelta ? '' : 'btn-ok'}" type="button" data-note="${esc(i.id)}" data-done="${n?.resuelta ? 0 : 1}">${icon(n?.resuelta ? 'refresh' : 'check')}${n?.resuelta ? 'Reabrir' : 'Marcar como resuelta'}</button></div>` : ''}</div></article>`; }).join('') || '<p class="empty"><b>Sin observaciones en este filtro</b></p>'}</section>`;
}, render() {
  const s = state.calidad, N = notes();
  const srcs = (D.sources || []).flatMap(f => f.sheets.map(x => ({file: f.file, ...x})));
  const T = {cells: sum(srcs, 'cells'), captured: sum(srcs, 'captured'), filler: sum(srcs, 'filler'), un: sum(srcs.map(x => x.unmapped.length))};
  const n = sev => ISSUES.filter(i => i.sev === sev && !N[i.id]?.resuelta).length, done = ISSUES.filter(i => N[i.id]?.resuelta).length;
  return head('Integridad de la información', 'Calidad de datos', `Todo valor de los Excel quedó cargado aquí. Aquí está la prueba celda por celda y lo que conviene corregir en los archivos de origen antes de cerrar números.${can('editar.observaciones') ? ' Cuando corrijas una, márcala como resuelta (necesitas abrir la edición).' : ''}`)
  + `<div class="grid g4">${metric('Celdas con contenido', int(T.cells), `${(D.sources || []).length} libros · ${srcs.length} hojas`)}${metric('Celdas incorporadas', int(T.captured), pct(T.captured / T.cells) + ' del total')}${metric('Observaciones abiertas', int(ISSUES.length - done), `${n('Alta')} de prioridad alta · ${done} resueltas`, '', n('Alta') ? 'micro-red' : '')}${metric('Valores sin incorporar', int(T.un), T.un ? 'Revisar' : 'Ninguno', '', T.un ? 'micro-red' : '')}</div>`
  + sec('Observaciones') + `<div class="tools">${seg('sev', [['', 'Todas', ISSUES.length - done], ['Alta', 'Alta', n('Alta')], ['Media', 'Media', n('Media')], ['Baja', 'Baja', n('Baja')], ['resueltas', 'Resueltas', done]], s.sev, 'Prioridad')}</div>
  <div id="region">${this.region()}</div>`
  + sec('Conciliación por hoja') + panel('Celdas de origen frente a celdas incorporadas', 'Relleno: celdas de plantilla en filas sin cliente (numeración, nombre de la asesora, guiones) y fórmulas que dan 0 o error sin datos', table([{k: 'file', l: 'Libro', f: v => `<span title="${esc(v)}">${esc(v.length > 34 ? v.slice(0, 32) + '…' : v)}</span>`}, {k: 'sheet', l: 'Hoja'}, {k: 'cells', l: 'Celdas', n: 1, f: int}, {k: 'captured', l: 'Incorporadas', n: 1, f: int}, {k: 'filler', l: 'Relleno', n: 1, f: int}, {k: 'unmapped', l: 'Sin incorporar', n: 1, f: v => v.length ? `<span class="down">${v.length}</span>` : '0'}], srcs, {foot: {sheet: 'Total', cells: int(T.cells), captured: int(T.captured), filler: int(T.filler), unmapped: int(T.un)}}))
  + `<div class="note-gold">Huellas SHA-256 de los archivos: ${(D.sources || []).map(f => `${esc(f.file)} <code>${f.sha256.slice(0, 12)}…</code>`).join(' · ')}. Extracción: ${esc(String(D.meta?.generated || '—').replace('T', ' '))}.</div>`;
}};

/* ---------- Puente con Agora Digital App ---------- */
let vistaActual = 'resumen';
const claveMes = ym => { const y = +String(ym).slice(0, 4), m = +String(ym).slice(5, 7) - 1; return isFinite(y) && m >= 0 && m <= 11 ? absOf(y, m) : null; };

return {
  V, state, CHARTS,
  vista(id) { if (id) vistaActual = id; return vistaActual; },
  mesActual: () => keyOf(DY, P),
  /* 2.1.17: los programas del catálogo del reporte, para pasarlos a Productos y servicios. */
  catalogoFilas: () => ((D.catalog && D.catalog.rows) || []).map(r => ({codigo: String(r[0] || ''), nombre: String(r[1] || ''), mensual: typeof r[2] === 'number' ? r[2] : null, duracion: String(r[3] || '')})),
  hayReporte: ym => !!REPS[String(ym)],
  acomodar() { placeThumbs(document); },
  /* 2.8.13: ventas por mes de un año, según el histórico del reporte (null donde no hay dato). */
  ventasDelAnio: y => MES.map((_, i) => { const v = hv(y, i).v; return typeof v === 'number' ? v / 100 : null; }), // el reporte guarda céntimos
  mesLargo: () => `${MES[P].toLowerCase()} de ${DY}`,
  claveConfig: () => cfgKey(P),
  /* El mes lo manda la barra superior: se acomoda sin repintar (el panel ya repinta). */
  irAlMes(ym) {
    const a = claveMes(ym); if (a == null) return;
    const lim = Math.max(MINA, Math.min(MAXA, a));
    if (lim === absOf(DY, P)) return;
    DY = Math.floor(lim / 12); P = lim % 12;
    applyPeriod();
    if (HAS.facturas) { state.facturas.mes = invMonths.includes(P + 1) ? String(P + 1) : ''; state.facturas.p = 0; }
  },
  irAbsoluto(a) { setAbs(a, true); },
  disponible(id) {
    if (id === 'configuracion') return can('ver.configuracion');
    if (id === 'ventas') return HAS.ventas && (can('ver.ventas') || can('ver.ventas.propias'));
    if (id === 'facturas') return !!HAS.facturas;
    if (id === 'costos') return !!HAS.costos;
    if (id === 'calidad') return !!HAS.calidad;
    return true;
  },
  exportar(clave) {
    if (clave === 'ventas') return csv('gestion-ventas-' + cur.mes.toLowerCase(), SALE_COLS, sortRows(V.ventas.filtered(), state.ventas), 'Ventas');
    if (clave === 'facturas') return csv('gestion-facturacion-' + DY, INV_COLS, sortRows(V.facturas.filtered(), state.facturas).map(r => ({...r, mes: MES[r.mes - 1]})), 'Facturación');
  },
  /* 2.1.17 · datos: filas completas y filtradas para el Excel de las tablas dinámicas (04h). */
  puedeExportar: () => can('editar.exportar'),
  filas(vista) {
    const k = {tc_ventas: 'ventas', tc_facturas: 'facturas'}[vista]; if (!k || !can('editar.exportar')) return null;
    const cols = k === 'ventas' ? (PROPIAS ? SALE_COLS.filter(c => c.k !== 'hoja') : SALE_COLS) : INV_COLS;
    return {columnas: cols.map(c => ({clave: c.k, titulo: c.l})), filas: sortRows(V[k].filtered(), state[k]).map(r => Object.fromEntries(cols.map(c => [c.k, c.money ? (r[c.k] == null ? '' : r[c.k] / 100) : k === 'facturas' && c.k === 'mes' ? MES[r.mes - 1] : (r[c.k] ?? '')])))};
  },
  explicar(el) { openModal(modalHead(esc(el.dataset.wl || 'De dónde sale')) + `<p style="margin:0">${esc(el.dataset.what)}</p>`); },
  graficoGrande(el) {
    const par = CHARTS[el.dataset.chart]; if (!par) return;
    const [fn, opts] = par;
    const t = el.closest('.panel') && el.closest('.panel').querySelector('.t-panel');
    openModal(modalHead(esc(t ? t.textContent : 'Gráfico'), 'Pasa el cursor sobre el gráfico para ver cada valor.')
      + `<div class="chart-big">${logoGrafica()}${(opts.series ? lineLegendHtml() : '') + fn({...opts, big: 1, h: 420})}</div>`, {wide: true});
  },
  detalleFila(clave) {
    const tipo = clave.slice(0, clave.indexOf(':')), id = clave.slice(clave.indexOf(':') + 1);
    if (tipo === 'sale') {
      const r = SALES.find(x => x.id === id); if (!r) return;
      openModal(modalHead(esc(r.cliente), `${esc(r.producto)} · ${esc(CAT[r.producto] || '')}`)
        + `<dl class="kv">${SALE_COLS.filter(c => r[c.k] != null && r[c.k] !== '').map(c => `<dt>${esc(c.l)}</dt><dd>${c.money ? usd(r[c.k]) : c.k === 'fecha' ? esc(dmy(r.fecha)) : esc(r[c.k])}</dd>`).join('')}</dl>`);
    } else if (tipo === 'inv') {
      const r = INV[+id]; if (!r) return;
      openModal(modalHead(esc(r.cliente), `${esc(r.programa || 'Sin programa')} · ${esc(r.familia)}`)
        + `<dl class="kv">${INV_COLS.filter(c => r[c.k] != null && r[c.k] !== '').map(c => `<dt>${esc(c.l)}</dt><dd>${c.money ? usd(r[c.k]) : c.k === 'mes' ? MES[r.mes - 1] : c.k === 'fecha' ? esc(dmy(r.fecha)) : esc(r[c.k])}</dd>`).join('')}</dl>`);
    } else if (tipo === 'adv') {
      const h = hojaOf(id);
      if (!h) return toast('No tienes acceso a las ventas de esa persona.');
      Object.assign(state.ventas, {hoja: PROPIAS ? '' : h, producto: '', q: '', p: 0}); go('ventas');
    } else if (tipo === 'prog') {
      const hay = SALES.some(r => r.producto === id);
      Object.assign(state.ventas, {hoja: '', producto: hay ? id : '', q: hay ? '' : id, p: 0}); go('ventas');
    }
  },
  /* Guardar la configuración del mes: mismas validaciones del tablero comercial. */
  async guardarConfig(f) {
    if (!can('editar.configuracion')) throw new Error('Tu rol no puede cambiar la configuración del mes.');
    const get = (n, nombre, o) => parseIn(f.elements[n] ? f.elements[n].value : '', nombre, o);
    const cfg = {
      umbrales: {verde: get('u.verde', 'Verde desde', {max: 1000}), ambar: get('u.ambar', 'Ámbar desde', {max: 1000}),
        pendienteMax: get('u.pendienteMax', 'Pendiente por cobrar máximo', {max: 100}), ocupacionMin: get('u.ocupacionMin', 'Ocupación mínima', {max: 100}),
        cacMax: get('u.cacMax', 'Costo de adquisición máximo'), margenMin: get('u.margenMin', 'Margen mínimo', {max: 100})},
      finanzas: {publicidad: get('f.publicidad', 'Publicidad y mercadeo'), gastosOperativos: get('f.gastosOperativos', 'Gastos operativos'),
        gastosVenta: get('f.gastosVenta', 'Gastos de venta'), costoAdquisicion: get('f.costoAdquisicion', 'Costos de adquisición directos'),
        costoMercadeoVentas: get('f.costoMercadeoVentas', 'Total de costos de mercadeo y ventas')},
      asesoras: {},
    };
    if (cfg.umbrales.verde != null && cfg.umbrales.ambar != null && cfg.umbrales.ambar > cfg.umbrales.verde) throw new Error('El umbral ámbar no puede ser mayor que el verde.');
    ADV.forEach((a, i) => {
      const n = cleanName(a.name);
      const o = {metaEstudiantes: get(`a${i}.metaEstudiantes`, `Meta en estudiantes de ${n}`, {int: true}), metaMonto: get(`a${i}.metaMonto`, `Meta en dólares de ${n}`),
        metaAcumEstudiantes: get(`a${i}.metaAcumEstudiantes`, `Meta acumulada en estudiantes de ${n}`, {int: true}), metaAcumMonto: get(`a${i}.metaAcumMonto`, `Meta acumulada en dólares de ${n}`)};
      if (Object.values(o).some(v => v != null)) cfg.asesoras[advKey(a.name)] = o;
    });
    await A.setConfig(cfgKey(P), cfg);
  },
};
}


/* Gobierno SaaS: las API son la autoridad; la demo aplica las mismas fronteras. */
var GOV = {team:null,studio:null};
var UI_TEXTS = {global:{},tenant:{}};
const originalUiText = new WeakMap();
const originalUiAttributes = new WeakMap();
async function loadUiTexts() {
  try { const d=await agoraApi('ui/texts'); UI_TEXTS={global:d.global||{},tenant:d.tenant||{}}; }
  catch { UI_TEXTS={global:{},tenant:{}}; }
}
function applyUiTexts(root=document.body) {
  if(!root) return;
  const replacements={...UI_TEXTS.global,...UI_TEXTS.tenant};

  for(const el of root.querySelectorAll('[placeholder],[title],[aria-label]')) {
    if(el.closest('[data-no-text-edit]'))continue;
    const saved=originalUiAttributes.get(el)||{};
    for(const attr of ['placeholder','title','aria-label']) {
      if(!el.hasAttribute(attr))continue;
      const current=el.getAttribute(attr), previous=saved[attr];
      const original=previous && previous.rendered===current?previous.original:current;
      const value=Object.prototype.hasOwnProperty.call(replacements,original)?String(replacements[original]):original;
      saved[attr]={original,rendered:value};
      if(current!==value)el.setAttribute(attr,value);
    }
    originalUiAttributes.set(el,saved);
  }
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  let node;
  while((node=walker.nextNode())) {
    if(node.parentElement?.closest('script,style,textarea,input,code,pre,[data-no-text-edit]'))continue;
    const previous=originalUiText.get(node);
    const original=previous && previous.rendered===node.nodeValue ? previous.original : node.nodeValue;
    const key=original.trim();
    const value=Object.prototype.hasOwnProperty.call(replacements,key)?original.replace(key,()=>String(replacements[key])):original;
    originalUiText.set(node,{original,rendered:value});
    if(node.nodeValue!==value)node.nodeValue=value;
  }
}
function updateProfileIdentity(user) {
  ME={...ME,...user};
  if(AGORA_ME){ Object.assign(AGORA_ME,user); AGORA_ME.user={...AGORA_ME.user,id:user.id,name:user.nombre,email:user.correo}; ws?.setProfile(AGORA_ME); }
}
function profileEditForm() {
  const demo = window.__DEMO__ ? 'En la demo, el correo nuevo sirve para entrar hasta que recargues la página.' : 'Si cambias el correo, el servidor confirma que es tuyo antes de usarlo para entrar.';
  return `<section class="panel pf-sec profile-details" data-no-text-edit><header class="pf-sec-h"><span class="pf-sec-ic" aria-hidden="true">${icon('user')}</span><div><h2>Datos personales</h2><p>Así te ven en la agencia y en los registros.</p></div></header>
    <form id="personal-details" class="pf-form">
      <div class="pf-fields">
        <label class="fld">Nombre y apellido<input name="nombre" required maxlength="120" autocomplete="name" value="${esc(ME?.nombre||'')}"></label>
        <label class="fld"><span>Teléfono <span class="pf-opt">(opcional)</span></span><input name="telefono" type="tel" maxlength="40" autocomplete="tel" placeholder="Ej.: 0414 123 4567" value="${esc(ME?.telefono||'')}"></label>
        <label class="fld pf-wide">Correo electrónico<input name="correo" type="email" required maxlength="254" autocomplete="email" value="${esc(ME?.correo||'')}"></label>
        <div class="pf-confirm pf-wide" data-pf-confirm hidden><label class="fld">Escribe tu clave actual para cambiar el correo<input type="password" name="clave_actual" autocomplete="current-password"></label></div>
      </div>
      <p class="fld-err" role="status"></p>
      <div class="pf-foot"><p class="pf-hint">${demo}</p><button type="submit" class="btn btn-cta" disabled>Guardar cambios</button></div>
    </form></section>`;
}
const originalProfileRender=V.perfil.render, originalProfileMounted=V.perfil.mounted;
V.perfil.render=function(){return originalProfileRender.call(this)};
V.perfil.mounted=function(root){
  originalProfileMounted.call(this,root);
  const form=root.querySelector('#personal-details');
  const correo0=form.correo.value, inicial=new URLSearchParams(new FormData(form)).toString(), guardar=form.querySelector('button[type=submit]'), confirmar=form.querySelector('[data-pf-confirm]');
  form.addEventListener('input',()=>{confirmar.hidden=form.correo.value.trim()===correo0;guardar.disabled=new URLSearchParams(new FormData(form)).toString()===inicial;});
  form.addEventListener('submit',async e=>{
    e.preventDefault();const button=form.querySelector('button[type=submit]'),error=form.querySelector('.fld-err');busy(button,true,'Guardando…');
    try {const d=await agoraApi('profile',{method:'PUT',body:Object.fromEntries(new FormData(form))});if(!d.usuario)throw new Error('El servidor no confirmó tu perfil.');updateProfileIdentity(d.usuario);repaint();toast('Datos personales actualizados.');}
    catch(err){error.textContent=err.message;}finally{busy(button,false);}
  });
};
function agencyRouteDenied(){return `<section class="panel"><p class="empty"><b>Acceso restringido</b>Esta función no está habilitada para tu rol.<br><a class="btn" href="${href(homePath())}">Volver al inicio</a></p></section>`}
V.agencyTeam={
  need:async()=>{if(!esSuperAdmin())return;const d=await agoraApi('agency/team');if(!Array.isArray(d.items))throw new Error('Falta conectar el servicio de usuarios de Agencia.');GOV.team=d.items;},
  render(){
    if(!esSuperAdmin())return agencyRouteDenied();
    const agencyRoles = ['MASTER', 'SUPERADMIN'];
    const rows = GOV.team ? GOV.team.filter(u => agencyRoles.includes(String(u.rol || '').toUpperCase())) : null;
    const table=rows?`<div class="tw"><table><thead><tr><th>Persona de Agencia</th><th>Rol de Agencia</th><th>Subcuentas asignadas</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${rows.map(u=>`<tr><td><b>${esc(u.nombre)}</b><br><small>${esc(u.correo)}</small></td><td><span class="sc ${u.rol==='MASTER'?'sc-brand':'sc-info'}">${esc(u.rol==='MASTER'?'Master · Dueño':'Superadmin de Agencia')}</span></td><td>${u.rol==='MASTER'?'Todas las subcuentas':(u.tenants||[]).map(id=>esc(AGORA_CONN.find(c=>Number(c.id)===Number(id))?.name||String(id))).join('<br>')||'<span class="src">Sin subcuentas</span>'}</td><td><span class="sc ${u.activo?'sc-success':'sc-danger'}">${u.activo?'Activo':'Inactivo'}</span></td><td>${u.rol==='MASTER'||(!esMaster()&&u.rol==='SUPERADMIN')?'<span class="src">Perfil protegido</span>':`<button type="button" class="btn btn-sm" data-team-edit="${esc(u.id)}">Editar acceso</button>${esMaster()&&u.activo?` <button type="button" class="btn btn-sm btn-danger" data-team-revoke="${esc(u.id)}">${icon('lock')}Revocar</button>`:''}`}</td></tr>`).join('')}</tbody></table></div>`:loading();
    return launcherFrame('agencia',head(AG_GOB_NOMBRE,'Gestión de usuarios','Aquí manejas al equipo que administra la agencia (Master y Superadmin). Las personas de cada empresa se manejan dentro de su subcuenta.')+`<section class="panel pf-sec">${secH('team','Equipo de la agencia',rows?`${rows.length} ${rows.length===1?'persona':'personas'} con rol Master o Superadmin. Edita su rol o las subcuentas a las que entran.`:'Cargando el equipo…')}${table}</section>`);
  },
  mounted(root){root.querySelector('[data-team-new]')?.addEventListener('click',()=>agencyTeamForm());root.querySelectorAll('[data-team-edit]').forEach(b=>b.onclick=()=>agencyTeamForm(GOV.team.find(u=>String(u.id)===b.dataset.teamEdit)));root.querySelectorAll('[data-team-revoke]').forEach(b=>b.onclick=()=>{const u=GOV.team?.find(x=>String(x.id)===b.dataset.teamRevoke);if(u)agenciaRevocarEquipo(u);});}
};
function agencyTeamForm(user=null){
  const roles=['SUPERADMIN'];
  const formHost=openModal(modalHead(user?'Editar usuario de Agencia':'Agregar usuario de Agencia')+`<form id="agency-team-form" data-no-text-edit><div class="grid g2"><label class="fld">Nombre<input name="nombre" required maxlength="120" value="${esc(user?.nombre||'')}"></label><label class="fld">Correo institucional<input name="correo" required type="email" value="${esc(user?.correo||'')}"></label><label class="fld">Rol de Agencia<select name="rol">${roles.map(r=>`<option value="${r}" ${r===user?.rol?'selected':''}>${r==='SUPERADMIN'?'Superadmin de Agencia':r}</option>`).join('')}</select></label>${!user?`<label class="fld">${window.__DEMO__?'Contraseña de prueba':'Contraseña temporal'}<input name="clave" type="password" required minlength="12" autocomplete="new-password"></label>`:''}</div><fieldset class="tenant-choices"><legend>Subcuentas asignadas</legend>${AGORA_CONN.map(c=>`<label><input type="checkbox" name="tenant" value="${esc(c.id)}" ${(user?.tenants||[]).map(String).includes(String(c.id))?'checked':''}>${esc(c.name)}</label>`).join('')}</fieldset><p class="src">Los Superadmins pertenecen al equipo central de la Agencia y supervisan las subcuentas seleccionadas. Los administradores y usuarios de clientes se gestionan en sus respectivas subcuentas.</p><label class="fld"><span><input type="checkbox" name="activo" ${user?.activo===false?'':'checked'}> Usuario activo</span></label><p class="fld-err" role="status"></p><div class="form-ft"><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-cta">Guardar usuario de agencia</button></div></form>`);
  const form=formHost.querySelector('form');form.onsubmit=async e=>{
    e.preventDefault();const f=new FormData(form),ids=f.getAll('tenant').map(Number),role=f.get('rol'),error=form.querySelector('.fld-err'),button=form.querySelector('[type=submit]');
    if(!ids.length){error.textContent='Selecciona al menos una subcuenta asignada.';return;}
    busy(button,true,'Guardando…');
    try{await agoraApi('agency/team',{method:user?'PUT':'POST',body:{id:user?.id,nombre:f.get('nombre'),correo:f.get('correo'),rol:role,tenants:ids,activo:f.has('activo'),...(!user?{clave:f.get('clave')}:{})}});GOV.team=null;closeModal();render();toast('Usuario de agencia guardado.');}
    catch(err){error.textContent=err.message;}finally{busy(button,false);}
  };
}
V.agencyTexts={
  render(){
    if(!esMaster())return agencyRouteDenied();
    return launcherFrame('agencia',`<div data-no-text-edit>${head('Master · Dueño','Editor de textos','Cambia el texto visible de la interfaz, sin modificar registros de clientes ni código.')}<section class="panel"><form id="text-editor"><label class="fld">Aplicar a<select name="scope"><option value="global">Todo el ecosistema</option>${AGORA_CONN.map(c=>`<option value="${esc(c.id)}">Solo ${esc(c.name)}</option>`).join('')}</select></label><label class="fld">Texto original exacto<textarea name="original" required maxlength="500" rows="2" placeholder="Por ejemplo: Todas las subcuentas"></textarea></label><label class="fld">Texto nuevo<textarea name="replacement" maxlength="2000" rows="3"></textarea></label><p class="src">Se modifica texto visible, nunca HTML ni scripts. La coincidencia debe ser exacta; puedes restablecer el texto original. Los cambios de una subcuenta prevalecen sobre los globales.</p><p class="fld-err" role="status"></p><div class="form-ft"><button class="btn" name="restore" type="submit" value="1">Restablecer original</button><button class="btn btn-cta" type="submit">Guardar texto</button></div></form></section></div>`);
  },mounted(root){const form=root.querySelector('#text-editor');if(!form)return;form.onsubmit=async e=>{e.preventDefault();const button=e.submitter;busy(button,true);try{await agoraApi('ui/texts',{method:button?.name==='restore'?'DELETE':'PUT',body:Object.fromEntries(new FormData(form))});await loadUiTexts();toast('Texto actualizado.');}catch(err){form.querySelector('.fld-err').textContent=err.message;}finally{busy(button,false)}};}
};
var AGENCY_AUDIT_LOGS = window.__DEMO__ ? [
  {id:'log_1',fecha:'2026-11-07 10:45:12',admin:'Dueño de Ágora',correo:'demo.agencia@agora.test',rolAdmin:'MASTER',accion:'subcuenta.aprobada',tipo:'Aprobación',entidad:'Nova Logistics SpA',codigo:'NOV-OPS',detalle:'Aprobación formal de alta y habilitación operativa.',anterior:'Pendiente',nuevo:'Activa',ip:'190.24.112.45'},
  {id:'log_2',fecha:'2026-11-07 09:20:05',admin:'Dueño de Ágora',correo:'demo.agencia@agora.test',rolAdmin:'MASTER',accion:'rol.cambiado',tipo:'Cambio de Rol',entidad:'Supervisor de Agencia',codigo:'super.agora@agora.test',detalle:'Promoción de privilegios directivos a nivel de Agencia.',anterior:'ADMIN',nuevo:'SUPERADMIN',ip:'190.24.112.45'},
  {id:'log_3',fecha:'2026-11-06 18:32:40',admin:'Supervisor de Agencia',correo:'super.agora@agora.test',rolAdmin:'SUPERADMIN',accion:'subcuenta.estado',tipo:'Estado',entidad:'Innova Market',codigo:'INN-RET',detalle:'Pausa preventiva de subcuenta por ajuste de facturación.',anterior:'Activa',nuevo:'Inactiva',ip:'186.91.43.12'},
  {id:'log_4',fecha:'2026-11-06 15:10:18',admin:'Dueño de Ágora',correo:'demo.agencia@agora.test',rolAdmin:'MASTER',accion:'subcuenta.creada',tipo:'Alta',entidad:'Salud Vital SpA',codigo:'SAL-VIT',detalle:'Creación de subcuenta con plan Enterprise (8 licencias).',anterior:'—',nuevo:'Pendiente',ip:'190.24.112.45'},
  {id:'log_5',fecha:'2026-11-05 16:44:00',admin:'Dueño de Ágora',correo:'demo.agencia@agora.test',rolAdmin:'MASTER',accion:'plan.asignado',tipo:'Plan',entidad:'StreamingNet',codigo:'STR-VEN',detalle:'Actualización de módulos activos y pase a Plan Comercial.',anterior:'Básico',nuevo:'Comercial',ip:'190.24.112.45'},
  {id:'log_6',fecha:'2026-11-05 11:15:33',admin:'Supervisor de Agencia',correo:'super.agora@agora.test',rolAdmin:'SUPERADMIN',accion:'usuario.creado',tipo:'Usuario',entidad:'Rosa Natalia Ortega',codigo:'rortega@asocim.org',detalle:'Alta de usuario administrativo asignado a subcuenta ASOCIM.',anterior:'—',nuevo:'EJECUTIVO',ip:'186.91.43.12'},
  {id:'log_7',fecha:'2026-11-04 14:02:11',admin:'Dueño de Ágora',correo:'demo.agencia@agora.test',rolAdmin:'MASTER',accion:'subcuenta.aprobada',tipo:'Aprobación',entidad:'ASOCIM · Admisiones',codigo:'ASO-ADM',detalle:'Aprobación de renovación anual y auditoría completada.',anterior:'Pendiente',nuevo:'Activa',ip:'190.24.112.45'}
] : [];

/* Agora New App · Consumos de la agencia: la misma pantalla de Ágora Mobile (assets/motor/consumption.js).
   Token de agencia y Company ID se escriben ahí y se guardan cifrados en el servidor. Solo dueños. */
V.agencyConsumos = {
  render() {
    if (!esSuperAdmin()) return agencyRouteDenied();
    return launcherFrame('agencia', head(AG_GOB_NOMBRE, 'Consumos', 'Lo que gasta cada subcuenta en la cuenta este mes y su plan. El token de agencia se escribe aquí y no vuelve a mostrarse.') + '<section class="panel cons-erp"><div id="cons-root" data-view="consumption"></div></section>');
  },
  mounted(root) {
    const box = root.querySelector('#cons-root'); if (!box) return;
    import('/assets/motor/consumption.js?v=2.46.59').then(m => m.renderConsumption(box)).catch(() => { box.innerHTML = '<p class="empty">No se pudo abrir Consumos. Recarga la página.</p>'; });
  },
};
/* 2.18.0 · Consolidado de la agencia: las mismas cifras en todas las subcuentas (lo arma assets/widgets.js). */
V.agencyConsolidado = {
  render() {
    if (!esSuperAdmin()) return agencyRouteDenied();
    return launcherFrame('agencia', head(AG_GOB_NOMBRE, 'Consolidado', 'Las mismas cifras en todas tus subcuentas, mes a mes. Cada subcuenta en su moneda; los totales no mezclan monedas.') + '<section class="panel" id="wg-consol"><p class="wg-motivo">Cargando…</p></section>');
  },
  mounted(root) { try { window.AgoraWidgets?.consolidado(root.querySelector('#wg-consol')); } catch (e) { console.warn('consolidado', e); } },
};
/* 2.18.15 · Accesos con código (pedido del usuario, solo dueños): quién pidió o usó un código de 6 dígitos, de qué subcuenta,
   desde qué IP y navegador. Nunca se ve el código (ni se guarda). Se conserva 6 meses. */
const ACC = {dias: 7, evento: '', q: '', datos: null};
const ACC_EV = {
  enviado: ['Código enviado', 'sc-gray'], reenviado: ['Pidió otro código', 'sc-gray'], correcto: ['Código correcto', 'sc-ok'],
  incorrecto: ['Código equivocado', 'sc-warn'], vencido: ['Código vencido o ya usado', 'sc-warn'], invalido: ['Código sin pedido válido', 'sc-bad'], no_enviado: ['No se pudo enviar', 'sc-bad'],
  sin_cuenta: ['Pidió cambiar la clave de un correo sin cuenta', 'sc-bad'], dueno_bloqueado: ['Pidió cambiar la clave de un dueño', 'sc-bad'],
};
function accNavegador(ua) {
  ua = String(ua || ''); if (!ua) return '—';
  const nav = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Otro navegador';
  const so = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X|Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
  return so ? `${nav} en ${so}` : nav;
}
async function accCargar() {
  const q = new URLSearchParams({dias: String(ACC.dias)}); if (ACC.evento) q.set('evento', ACC.evento); if (ACC.q) q.set('q', ACC.q);
  ACC.datos = await agoraApi('agency/accesos?' + q.toString());
}
V.agencyAccesos = {
  need: async () => { if (!window.__DEMO__) await accCargar(); },
  render() {
    if (!esSuperAdmin()) return agencyRouteDenied();
    const d = ACC.datos || {items: [], ips: []}, items = d.items || [];
    const fecha = iso => { const t = new Date(iso); return isNaN(t) ? '—' : t.toLocaleString('es-VE', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}); };
    const filtros = `<div class="acc-fil">
      <label class="fld acc-f"><span>Periodo</span><select data-acc-dias>${[[1, 'Últimas 24 horas'], [7, 'Últimos 7 días'], [30, 'Últimos 30 días'], [90, 'Últimos 90 días'], [180, 'Últimos 6 meses']].map(([v, t]) => `<option value="${v}" ${ACC.dias === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="fld acc-f"><span>Qué pasó</span><select data-acc-ev><option value="">Todo</option>${Object.entries(ACC_EV).map(([k, [t]]) => `<option value="${k}" ${ACC.evento === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label class="fld acc-f acc-q"><span>Buscar</span><input type="search" data-acc-q value="${esc(ACC.q)}" placeholder="Persona, correo, subcuenta o IP" maxlength="80"></label>
    </div>`;
    const ips = (d.ips || []).length ? `<section class="panel acc-ips">${secH('shield', 'IP con más movimientos', 'Si una IP pide códigos de varias cuentas o se equivoca muchas veces, conviene revisarla.')}
      <ul class="acc-ip-l">${d.ips.map(x => `<li><button type="button" class="acc-ip" data-acc-ip="${esc(x.ip)}"><b>${esc(x.ip)}</b><span>${int(x.n)} ${x.n === 1 ? 'movimiento' : 'movimientos'} · ${int(x.cuentas)} ${x.cuentas === 1 ? 'cuenta' : 'cuentas'}${x.malos ? ` · <em class="${x.malos >= 3 ? 'acc-alerta' : ''}">${int(x.malos)} ${x.malos === 1 ? 'código equivocado' : 'códigos equivocados'}</em>` : ''}</span></button></li>`).join('')}</ul></section>` : '';
    const filas = items.map(r => { const [t, c] = ACC_EV[r.evento] || [r.evento, 'sc-gray'];
      return `<tr><td data-l="Fecha">${esc(fecha(r.fecha))}</td><td data-l="Persona"><b>${esc(r.nombre || r.correo || 'Sin identificar')}</b>${r.nombre && r.correo ? `<small class="acc-sub">${esc(r.correo)}</small>` : ''}</td>
        <td data-l="Subcuenta">${esc(r.subcuenta || '—')}</td><td data-l="Qué pasó"><span class="sc ${c}">${esc(t)}</span>${r.uso === 'reset' && !['sin_cuenta', 'dueno_bloqueado'].includes(r.evento) ? '<small class="acc-sub">Cambio de clave</small>' : ''}</td>
        <td data-l="IP"><button type="button" class="acc-ipb" data-acc-ip="${esc(r.ip)}" title="Ver todo lo de esta IP">${esc(r.ip || '—')}</button></td><td data-l="Navegador">${esc(accNavegador(r.navegador))}</td></tr>`; }).join('');
    const tabla = items.length ? `<div class="tw acc-tw"><table><thead><tr><th>Fecha</th><th>Persona</th><th>Subcuenta</th><th>Qué pasó</th><th>IP</th><th>Navegador</th></tr></thead><tbody>${filas}</tbody></table></div>${d.mas ? '<p class="acc-mas">Se muestran los 300 más recientes. Acota el periodo o busca para ver otros.</p>' : ''}`
      : `<p class="empty empty-sobrio">No hay pedidos de código en este periodo${ACC.evento || ACC.q ? ' con este filtro' : ''}.</p>`;
    return launcherFrame('agencia', head(AG_GOB_NOMBRE, 'Accesos con código', '') + filtros + ips + `<section class="panel acc-lista">${secH('team', 'Pedidos y usos de código', 'Nunca se muestra el código. Se guardan 6 meses.')}${tabla}</section>`);
  },
  mounted(root) {
    let t = 0;
    const ir = async () => { const enQ = document.activeElement?.matches?.('[data-acc-q]'); try { await accCargar(); } catch (x) { toast(x.message); } repaint();
      if (enQ) { const n = document.querySelector('[data-acc-q]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } } };
    root.querySelector('[data-acc-dias]')?.addEventListener('change', e => { ACC.dias = +e.target.value; ir(); });
    root.querySelector('[data-acc-ev]')?.addEventListener('change', e => { ACC.evento = e.target.value; ir(); });
    const q = root.querySelector('[data-acc-q]');
    q?.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { ACC.q = q.value.trim(); ir(); }, 450); });
    root.querySelectorAll('[data-acc-ip]').forEach(b => b.onclick = () => { ACC.q = b.dataset.accIp; ir(); });
  },
};
/* 2.19.0 · Reportar un problema (cualquier persona con sesión). Manda su texto, la pantalla, la versión y los últimos
   errores que vio este navegador (código y referencia, de AgoraDiag). Nada de claves, tokens ni datos de clientes. */
function reportarProblema() {
  const D = window.AgoraDiag, extra = D ? D.paraReporte() : {errores: [], lentas: [], pantalla: location.pathname, dispositivo: ''};
  const hora = iso => { const t = new Date(iso); return isNaN(t) ? '' : t.toLocaleTimeString('es-VE', {hour: 'numeric', minute: '2-digit'}); };
  const lista = extra.errores.length ? `<p class="rp-l">Se adjuntan los últimos errores de esta pantalla:</p><ul class="rp-err">${extra.errores.slice(-6).reverse().map(e => `<li><b>${esc(e.codigo)}</b><span>${esc(e.mensaje || '')}</span><small>${esc(hora(e.hora))}${e.referencia ? ` · ref. ${esc(e.referencia)}` : ''}</small></li>`).join('')}</ul>`
    : '<p class="rp-l">No se vio ningún error en esta pantalla. Cuéntanos qué pasó.</p>';
  const s = openModal(modalHead('Reportar un problema', 'Lo recibe quien administra Ágora. Van la pantalla, la versión y los errores que viste; nunca tus claves ni datos de clientes.') + `<div class="rp">
    <label class="fld">¿Qué pasó?<textarea name="descripcion" rows="4" maxlength="1000" placeholder="Por ejemplo: al guardar la venta salió un error y no se guardó."></textarea></label>
    ${lista}<p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="button" data-rp-ok>${icon('send')}Enviar reporte</button></div></div>`);
  s.querySelector('[data-rp-ok]').onclick = async e => {
    const b = e.currentTarget, err = s.querySelector('.fld-err'); busy(b, true, 'Enviando…');
    try {
      const r = await agoraApi('reportes', {method: 'POST', body: {descripcion: s.querySelector('[name=descripcion]').value, pantalla: extra.pantalla, version: APP_VERSION_ACTUAL(), dispositivo: extra.dispositivo, errores: extra.errores, lentas: extra.lentas}});
      closeModal(); toast(`Reporte enviado (${r.referencia}). Gracias.`);
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
/* 2.23.0 · «Enviar reporte» en el propio mensaje de error (pedido del usuario). Si un mensaje que aparece en pantalla corresponde a una
   falla registrada por diagnostico.js en los últimos 30 s (con su código), se le pone al lado un botón que manda el reporte de una vez,
   con lo mismo que «Reportar un problema» (pantalla, versión, últimos errores con código y referencia, consultas lentas), sin pedir texto.
   No sale en la entrada (sin sesión), en un 401, en avisos que escribe la pantalla sin falla detrás (validaciones) ni dentro de la propia
   ventana de reporte. Mira las cajas de error conocidas y cualquier texto corto que acabe de cambiar (también en las pantallas de la Bandeja). */
const RP_FRASES = [/No se pudo mostrar esta información/, /No se pudo completar/, /Sin conexión/];
const RP_ENVIADOS = new Map();
const rpNorm = t => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
function rpError(txt) {
  const D = window.AgoraDiag; if (!D || !txt) return null;
  const t = rpNorm(txt), ahora = Date.now();
  const rec = D.errores.filter(e => ahora - Date.parse(e.hora) < 30000 && e.status !== 401 && !/^\/?entrar/.test(e.ruta || ''));
  for (let i = rec.length - 1; i >= 0; i--) { const m = rpNorm(rec[i].mensaje); if (m.length >= 6 && m !== 'respuesta sin detalle' && (t.includes(m) || (t.length >= 12 && m.includes(t)))) return rec[i]; }
  if (rec.length && RP_FRASES.some(r => r.test(txt))) return rec[rec.length - 1];
  return null;
}
function rpTexto(el) { let t = ''; el.childNodes.forEach(n => { if (!(n.nodeType === 1 && n.matches('[data-rp-auto], .rp-ok'))) t += n.textContent; }); return t.trim(); }
function rpPoner(el) {
  if (!ME || !el.isConnected || el.querySelector('[data-rp-auto], .rp-ok') || el.closest('.rp, #lg, [data-rp-no]')) return;
  const txt = rpTexto(el); if (!txt || txt.length > 400) return;
  const e = rpError(txt); if (!e) return;
  const clave = e.referencia || e.codigo + '|' + e.hora, ya = RP_ENVIADOS.get(clave);
  /* 2.41.0 · un solo botón por error en cada zona (el motor de redundancias encontró dos: el aviso y su contenedor) */
  const zona = el.id === 'toast' ? el : (el.closest('#layer .modal, main, #layer') || document);
  if ([...zona.querySelectorAll('[data-rp-clave], .rp-ok')].some(x => x.dataset.rpClave === clave || x.contains(el) || el.contains(x) || x.parentElement?.contains(el) || el.contains(x.parentElement))) return;
  el.insertAdjacentHTML('beforeend', ya ? ` <span class="rp-ok">Reporte enviado · ${esc(ya)}</span>` : ` <button type="button" class="rp-auto" data-rp-auto data-rp-clave="${esc(clave)}">${icon('send')}Enviar reporte</button>`);
  if (el.id === 'toast') { clearTimeout(toastT); el.classList.add('on'); toastT = setTimeout(() => el.classList.remove('on'), 8000); }
}
async function rpEnviar(b) {
  const el = b.parentElement, D = window.AgoraDiag, extra = D ? D.paraReporte() : {errores: [], lentas: [], pantalla: location.pathname, dispositivo: ''};
  b.disabled = true; b.lastChild.textContent = 'Enviando…';
  try {
    const r = await agoraApi('reportes', {method: 'POST', body: {descripcion: `Enviado desde el mensaje de error: «${rpTexto(el).slice(0, 400)}»`, pantalla: extra.pantalla, version: APP_VERSION_ACTUAL(), dispositivo: extra.dispositivo, errores: extra.errores, lentas: extra.lentas}});
    RP_ENVIADOS.set(b.dataset.rpClave, r.referencia);
    document.querySelectorAll(`[data-rp-auto][data-rp-clave="${CSS.escape(b.dataset.rpClave)}"]`).forEach(x => x.outerHTML = `<span class="rp-ok">Reporte enviado · ${esc(r.referencia)}</span>`);
  } catch (x) { b.disabled = false; b.lastChild.textContent = 'No se pudo enviar. Reintentar'; }
}
function rpVigilar() {
  if (rpVigilar.ya) return; rpVigilar.ya = true;
  document.addEventListener('click', e => { const b = e.target.closest('[data-rp-auto]'); if (b) { e.preventDefault(); e.stopPropagation(); rpEnviar(b); } }, true);
  let pend = new Set(), cola = 0; const recientes = new Map(); // textos que cambiaron hace menos de 3 s: se miran otra vez si el error llega después
  const revisar = () => {
    cola = 0; if (!ME || !window.AgoraDiag?.errores.length) { pend.clear(); return; }
    document.querySelectorAll('.fld-err, [role=alert], .panel .empty, [id$=feedback], #toast').forEach(rpPoner);
    const ahora = Date.now(); pend.forEach(el => recientes.set(el, ahora));
    recientes.forEach((t, el) => { if (ahora - t > 3000 || !el.isConnected) { recientes.delete(el); return; } if (el.nodeType === 1 && el.children.length <= 3 && !el.matches('main, body, #app, #layer, nav, ul, ol, table, tbody, tr, select, option, button, a, input, textarea')) rpPoner(el); });
    pend.clear();
  };
  // El error se registra a veces un instante después de que la pantalla escribió el mensaje: al registrarse, se vuelve a mirar.
  addEventListener('agora:error', () => { if (!cola) cola = requestAnimationFrame(revisar); });
  new MutationObserver(ms => {
    for (const m of ms) { const t = m.type === 'characterData' ? m.target.parentElement : m.target; if (t && !t.closest('[data-rp-auto], .rp-ok')) pend.add(t); }
    if (!cola) cola = requestAnimationFrame(revisar);
  }).observe(document.body, {childList: true, subtree: true, characterData: true});
}
function APP_VERSION_ACTUAL() { const m = document.querySelector('script[src*="agora-app.js"]')?.getAttribute('src')?.match(/v=([\d.]+)/); return m ? m[1] : ''; }

/* 2.19.0 · Agencia → Errores y reportes (solo dueños): los reportes del equipo con sus errores y, si coinciden por referencia,
   el error del servidor que los causó; los errores del servidor; y el diccionario (cada código con su razón y qué hacer). */
const ERR = {pest: 'reportes', dias: 7, q: '', estado: '', datos: null, dic: null};
async function errCargar() {
  const q = new URLSearchParams({dias: String(ERR.dias)}); if (ERR.q) q.set('q', ERR.q); if (ERR.estado) q.set('estado', ERR.estado);
  ERR.datos = await agoraApi('agency/errores?' + q.toString());
  if (ERR.pest === 'diccionario' && !ERR.dic) ERR.dic = await agoraApi('agency/errores/diccionario');
}
const ERR_EST = {nuevo: ['Nuevo', 'sc-warn'], revisado: ['Revisado', 'sc-gray'], resuelto: ['Resuelto', 'sc-ok']};
V.agencyErrores = {
  need: async () => { if (!window.__DEMO__) await errCargar(); },
  render() {
    if (!esSuperAdmin()) return agencyRouteDenied();
    const d = ERR.datos || {resumen: {}, reportes: [], errores: []}, r = d.resumen || {};
    const fecha = iso => { const t = new Date(iso); return isNaN(t) ? '—' : t.toLocaleString('es-VE', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}); };
    const quien = x => `${esc(x.nombre || x.correo || 'Sin identificar')}${x.subcuenta ? ` · ${esc(x.subcuenta)}` : ''}`;
    const cod = e => `<span class="er-cod" title="${esc(e.explicacion?.titulo || '')}">${esc(e.codigo)}</span>`;
    const expl = x => x ? `<p class="er-razon"><b>${esc(x.titulo)}.</b> ${esc(x.razon)}${x.hacer ? ` <span>Qué hacer: ${esc(x.hacer)}</span>` : ''}</p>` : '';
    const tec = l => l?.tecnico ? `<details class="er-tec"><summary>Detalle técnico</summary><code>${esc(l.tecnico)}</code></details>` : '';
    const resumen = `<div class="agency-kpis er-res">
      <div><small>Reportes nuevos</small><strong>${int(r.reportesNuevos || 0)}</strong><span class="src">Sin revisar</span></div>
      <div><small>Errores</small><strong>${int(r.errores || 0)}</strong><span class="src">En el periodo</span></div>
      <div><small>Errores del servidor</small><strong style="color:${r.graves ? 'var(--bad, #b42318)' : 'inherit'}">${int(r.graves || 0)}</strong><span class="src">Los que hay que revisar primero</span></div>
      <div><small>El más frecuente</small><strong class="er-top">${esc(r.frecuentes?.[0]?.codigo || '—')}</strong><span class="src">${esc(r.frecuentes?.[0] ? `${r.frecuentes[0].titulo} · ${int(r.frecuentes[0].n)} veces` : 'Sin errores')}</span></div></div>`;
    const tabs = `<div class="er-tabs" role="tablist">${[['reportes', 'Reportes del equipo'], ['servidor', 'Errores'], ['diccionario', 'Diccionario']].map(([k, t]) => `<button type="button" role="tab" class="er-tab ${ERR.pest === k ? 'on' : ''}" aria-selected="${ERR.pest === k}" data-er-pest="${k}">${t}</button>`).join('')}</div>`;
    const filtros = ERR.pest === 'diccionario' ? '' : `<div class="acc-fil">
      <label class="fld acc-f"><span>Periodo</span><select data-er-dias>${[[1, 'Últimas 24 horas'], [7, 'Últimos 7 días'], [30, 'Últimos 30 días'], [90, 'Últimos 90 días'], [180, 'Últimos 6 meses']].map(([v, t]) => `<option value="${v}" ${ERR.dias === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      ${ERR.pest === 'reportes' ? `<label class="fld acc-f"><span>Estado</span><select data-er-estado><option value="">Todos</option>${Object.entries(ERR_EST).map(([k, [t]]) => `<option value="${k}" ${ERR.estado === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}
      <label class="fld acc-f acc-q"><span>Buscar</span><input type="search" data-er-q value="${esc(ERR.q)}" placeholder="Código, referencia, persona, subcuenta o pantalla" maxlength="80"></label></div>`;
    let cuerpo = '';
    if (ERR.pest === 'reportes') {
      cuerpo = (d.reportes || []).length ? (d.reportes || []).map(x => `<article class="panel er-rep">
        <header class="er-rep-h"><div><b>${esc(x.referencia)}</b> · ${esc(fecha(x.fecha))}<p>${quien(x)}${x.pantalla ? ` · en <code>${esc(x.pantalla)}</code>` : ''}</p></div>
          <label class="er-est"><select data-er-rep="${x.id}" aria-label="Estado del reporte">${Object.entries(ERR_EST).map(([k, [t]]) => `<option value="${k}" ${x.estado === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></header>
        ${x.descripcion ? `<p class="er-desc">${esc(x.descripcion)}</p>` : '<p class="er-desc er-vacio">Sin descripción.</p>'}
        ${x.errores.length ? `<ul class="er-lista">${x.errores.map(e => `<li>${cod(e)}<div><span>${esc(e.mensaje || '')}</span>${expl(e.explicacion)}
          ${e.referencia ? `<small>Referencia ${esc(e.referencia)} · ${e.servidor ? '<b class="er-ok">coincide con un error guardado en el servidor</b>' : 'sin error guardado en el servidor'}</small>` : ''}
          ${e.servidor ? `<div class="er-match"><small>${esc(e.servidor.metodo)} <code>${esc(e.servidor.ruta)}</code> · ${esc(fecha(e.servidor.fecha))} · IP ${esc(e.servidor.ip || '—')}</small>${tec(e.servidor)}</div>` : ''}</div></li>`).join('')}</ul>` : ''}
        ${x.lentas?.length ? `<p class="er-lentas">Consultas lentas: ${x.lentas.map(l => `<code>${esc(l.ruta)}</code> ${int(l.ms)} ms`).join(' · ')}</p>` : ''}
        <p class="er-pie">Versión ${esc(x.version || '—')} · ${esc(x.dispositivo || '—')} · IP ${esc(x.ip || '—')}</p></article>`).join('') + (d.masReportes ? '<p class="acc-mas">Se muestran los 100 más recientes.</p>' : '')
        : `<p class="empty empty-sobrio">No hay reportes en este periodo${ERR.q || ERR.estado ? ' con este filtro' : ''}.</p>`;
    } else if (ERR.pest === 'servidor') {
      const errs = d.errores || [];
      cuerpo = errs.length ? `<section class="panel"><div class="tw acc-tw"><table><thead><tr><th>Fecha</th><th>Código</th><th>Qué pasó</th><th>Dónde</th><th>Persona</th><th>Referencia</th></tr></thead><tbody>${errs.map(e => `<tr>
        <td data-l="Fecha">${esc(fecha(e.fecha))}</td><td data-l="Código">${cod(e)}<small class="acc-sub">${esc(e.explicacion?.titulo || '')}</small></td>
        <td data-l="Qué pasó">${esc(e.mensaje)}${tec(e)}</td><td data-l="Dónde"><code>${esc(e.metodo)} ${esc(e.ruta)}</code></td>
        <td data-l="Persona">${quien(e)}</td><td data-l="Referencia"><button type="button" class="acc-ipb" data-er-ref="${esc(e.referencia)}">${esc(e.referencia)}</button></td></tr>`).join('')}</tbody></table></div>${d.masErrores ? '<p class="acc-mas">Se muestran los 200 más recientes.</p>' : ''}</section>`
        : `<p class="empty empty-sobrio">No hay errores en este periodo${ERR.q ? ' con este filtro' : ''}.</p>`;
    } else {
      const dic = ERR.dic || {areas: [], tipos: [], especificos: []};
      const tabla = (t, filas) => `<section class="panel">${secH('info', t)}<div class="tw acc-tw"><table><thead><tr><th>Código</th><th>Qué es</th><th>Razón</th><th>Qué hacer</th></tr></thead><tbody>${filas.map(f => `<tr><td data-l="Código"><span class="er-cod">${esc(f.codigo)}</span></td><td data-l="Qué es">${esc(f.titulo)}</td><td data-l="Razón">${esc(f.razon)}</td><td data-l="Qué hacer">${esc(f.hacer)}</td></tr>`).join('')}</tbody></table></div></section>`;
      cuerpo = `<section class="panel">${secH('info', 'Cómo se lee un código', 'AG-ÁREA-NNN: el área es la parte de Ágora donde pasó; NNN, el tipo de fallo; una letra al final indica un error concreto.')}
        <ul class="er-areas">${dic.areas.map(a => `<li><b>${esc(a.area)}</b><span>${esc(a.nombre)}</span></li>`).join('')}</ul></section>
        ${tabla('Errores concretos', dic.especificos)}${tabla('Tipos de fallo', dic.tipos)}`;
    }
    return launcherFrame('agencia', head(AG_GOB_NOMBRE, 'Errores y reportes', '') + resumen + tabs + filtros + cuerpo);
  },
  mounted(root) {
    let t = 0;
    const ir = async () => { const enQ = document.activeElement?.matches?.('[data-er-q]'); try { await errCargar(); } catch (x) { toast(x.message); } repaint();
      if (enQ) { const n = document.querySelector('[data-er-q]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } } };
    root.querySelectorAll('[data-er-pest]').forEach(b => b.onclick = () => { ERR.pest = b.dataset.erPest; ir(); });
    root.querySelector('[data-er-dias]')?.addEventListener('change', e => { ERR.dias = +e.target.value; ir(); });
    root.querySelector('[data-er-estado]')?.addEventListener('change', e => { ERR.estado = e.target.value; ir(); });
    const q = root.querySelector('[data-er-q]');
    q?.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { ERR.q = q.value.trim(); ir(); }, 450); });
    root.querySelectorAll('[data-er-ref]').forEach(b => b.onclick = () => { ERR.q = b.dataset.erRef; ERR.pest = 'reportes'; ir(); });
    root.querySelectorAll('[data-er-rep]').forEach(sel => sel.onchange = async () => {
      try { await agoraApi('agency/errores/reporte', {method: 'PUT', body: {id: +sel.dataset.erRep, estado: sel.value}}); toast('Reporte actualizado.'); await errCargar(); repaint(); } catch (x) { toast(x.message); }
    });
  },
};
V.agencyActivity = {
  need:async()=>{if(!window.__DEMO__){const d=await agoraApi('agency/activity');AGENCY_AUDIT_LOGS=d.items||[];}},
  render() {
    if(!esSuperAdmin()) return agencyRouteDenied();
    const logs = AGENCY_AUDIT_LOGS;
    const approvals = logs.filter(l => l.accion === 'subcuenta.aprobada').length;
    const roleChanges = logs.filter(l => l.accion === 'rol.cambiado').length;
    const total = logs.length;

    const kpis = `
      <div class="agency-kpis" style="margin-top:0;margin-bottom:20px">
        <div><small>Eventos de Auditoría</small><strong>${total}</strong><span class="src">Acciones administrativas</span></div>
        <div><small>Aprobaciones de Subcuenta</small><strong style="color:var(--brand)">${approvals}</strong><span class="src">Altas y validaciones</span></div>
        <div><small>Modificaciones de Rol</small><strong style="color:#d97706">${roleChanges}</strong><span class="src">Permisos directivos</span></div>
      </div>
    `;

    const filterBar = `
      <div class="agency-filter-bar" style="margin-bottom:14px">
        <div class="agency-search-wrap">
          <span class="search-in">${icon('search')}<input type="search" id="activity-search" placeholder="Buscar por administrador, subcuenta o acción…" autocomplete="off" aria-label="Buscar en log"></span>
        </div>
        <div class="agency-status-filters" role="group" aria-label="Filtro rápido por tipo de acción">
          <button type="button" class="agency-status-btn is-active" data-act-filter="all">Todos <span class="agency-filter-count">${total}</span></button>
          <button type="button" class="agency-status-btn" data-act-filter="aprobada">Aprobaciones <span class="agency-filter-count">${approvals}</span></button>
          <button type="button" class="agency-status-btn" data-act-filter="rol">Cambios de Rol <span class="agency-filter-count">${roleChanges}</span></button>
          <button type="button" class="agency-status-btn" data-act-filter="subcuenta">Subcuentas</button>
        </div>
      </div>
    `;

    const tableRows = logs.map(l => `
      <tr class="activity-row" data-type="${esc(l.accion)}" data-text="${esc((l.admin + ' ' + l.correo + ' ' + l.entidad + ' ' + l.codigo + ' ' + l.detalle + ' ' + l.tipo).toLowerCase())}">
        <td style="font-family:ui-monospace,monospace;font-size:11px;white-space:nowrap;color:var(--muted)">${esc(l.fecha)}</td>
        <td><b>${esc(l.admin)}</b><br><small style="color:var(--muted)">${esc(l.correo)}</small> <span class="sc ${l.rolAdmin==='MASTER'?'sc-brand':'sc-info'}" style="font-size:9.5px;padding:1px 5px">${esc(l.rolAdmin)}</span></td>
        <td><span class="sc ${l.tipo==='Aprobación'?'sc-success':(l.tipo==='Cambio de Rol'?'sc-warning':'sc-info')}">${esc(l.tipo)}</span></td>
        <td><b>${esc(l.entidad)}</b><br><small style="font-family:monospace;color:var(--muted)">${esc(l.codigo)}</small></td>
        <td>${esc(l.detalle)}<br><small style="color:var(--muted)">Estado: <s>${esc(l.anterior)}</s> → <b>${esc(l.nuevo)}</b></small></td>
        <td style="font-family:ui-monospace,monospace;font-size:11px;color:var(--muted)">${esc(l.ip)}</td>
      </tr>
    `).join('');

    const emptyNotice = `<p class="agency-filter-empty" id="activity-empty" hidden>No hay registros de auditoría que coincidan con la búsqueda.<br><button type="button" class="btn btn-sm" id="activity-reset" style="margin-top:8px">Restablecer filtros</button></p>`;

    const table = `<div class="tw"><table><thead><tr><th>Fecha y Hora</th><th>Administrador</th><th>Acción</th><th>Subcuenta / Destino</th><th>Detalle del Cambio</th><th>IP Origen</th></tr></thead><tbody id="activity-tbody">${tableRows}</tbody></table></div>${emptyNotice}`;

    const acts = `<button type="button" class="btn" id="activity-export">${icon('invoice')}Exportar CSV</button><button type="button" class="btn btn-cta" id="activity-refresh">${icon('receipt')}Actualizar</button>`;

    return launcherFrame('agencia', head(AG_GOB_NOMBRE, 'Registro de actividad', 'Todo lo que hacen los administradores de la agencia queda anotado aquí y no se puede borrar: aprobaciones de subcuentas, cambios de rol y licencias.', acts) + `<section class="panel pf-sec">${secH('shield','Movimientos','Filtra por tipo o busca por persona, subcuenta o detalle. Toca un movimiento para ver qué cambió.')}${kpis}${filterBar}${table}</section>`);
  },
  mounted(root) {
    const searchInput = root.querySelector('#activity-search');
    const filterBtns = root.querySelectorAll('[data-act-filter]');
    const rows = root.querySelectorAll('.activity-row');
    const emptyNotice = root.querySelector('#activity-empty');
    const resetBtn = root.querySelector('#activity-reset');
    const exportBtn = root.querySelector('#activity-export');
    const refreshBtn = root.querySelector('#activity-refresh');

    let currentFilter = 'all';
    let currentQuery = '';

    const applyFilters = () => {
      let visible = 0;
      rows.forEach(r => {
        const type = r.dataset.type || '';
        const text = r.dataset.text || '';

        let matchType = true;
        if (currentFilter === 'aprobada') matchType = type.includes('aprobada');
        else if (currentFilter === 'rol') matchType = type.includes('rol');
        else if (currentFilter === 'subcuenta') matchType = type.includes('subcuenta');

        const matchQuery = !currentQuery || text.includes(currentQuery);

        if (matchType && matchQuery) {
          r.style.display = '';
          visible++;
        } else {
          r.style.display = 'none';
        }
      });

      if (emptyNotice) emptyNotice.hidden = visible > 0;
    };

    if (searchInput) {
      searchInput.addEventListener('input', e => {
        currentQuery = (e.target.value || '').trim().toLowerCase();
        applyFilters();
      });
    }

    filterBtns.forEach(b => {
      b.addEventListener('click', () => {
        filterBtns.forEach(x => x.classList.remove('is-active'));
        b.classList.add('is-active');
        currentFilter = b.dataset.actFilter || 'all';
        applyFilters();
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        currentQuery = '';
        filterBtns.forEach(b => b.classList.toggle('is-active', b.dataset.actFilter === 'all'));
        currentFilter = 'all';
        applyFilters();
      });
    }

    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const csvRows = [
          ['Fecha', 'Administrador', 'Correo', 'Rol Admin', 'Accion', 'Tipo', 'Entidad', 'Codigo', 'Detalle', 'Estado Anterior', 'Estado Nuevo', 'IP'],
          ...AGENCY_AUDIT_LOGS.map(l => [
            l.fecha, l.admin, l.correo, l.rolAdmin, l.accion, l.tipo, l.entidad, l.codigo, l.detalle, l.anterior, l.nuevo, l.ip
          ])
        ];
        bajarCsv('log-actividad-agencia-' + (new Date().toISOString().slice(0,10)) + '.csv', csvRows);
        toast('Registro de actividad exportado en CSV.');
      });
    }

    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        toast('Registro de actividad actualizado.');
        render();
      });
    }
  }
};

V.agencyStudio={
  need:async()=>{if(!esSuperAdmin())return;const d=await agoraApi('agency/studio');if(!Array.isArray(d.items)||typeof d.configured!=='boolean')throw new Error('Falta conectar el servicio de Estudio IA.');GOV.studio=d;},
  render(){
    if(!esSuperAdmin())return agencyRouteDenied();
    const data=GOV.studio;
    return launcherFrame('agencia',head('Desarrollo por subcuenta','Estudio IA','Prepara una solicitud para una única subcuenta y revisa su alcance antes de conectar el servicio.')+`<section class="panel"><p class="integration-notice">${data?.configured?'Servicio configurado: revisa su estado en el servidor.':'Sin conexión a IA: se guardan borradores; no se genera, ejecuta ni publica código.'}</p><form id="studio-request"><label class="fld">Subcuenta destino<select name="tenantId" required><option value="">Seleccionar…</option>${AGORA_CONN.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label><label class="fld">Cambio solicitado<textarea name="prompt" rows="5" minlength="10" maxlength="8000" required placeholder="Describe el módulo, el cambio y cómo comprobarlo en esta subcuenta."></textarea></label><p class="src">Flujo previsto: borrador → propuesta de cambios → pruebas aisladas → revisión → publicación por subcuenta → reversión disponible. El núcleo compartido queda fuera del alcance de una solicitud local.</p><p class="fld-err" role="status"></p><button type="submit" class="btn btn-cta">Guardar solicitud</button><button class="btn" type="button" disabled title="Requiere el worker y un entorno de pruebas configurados">Ejecutar pruebas</button><button class="btn" type="button" disabled title="Requiere revisión, versión y destino de publicación">Publicar</button></form></section><section class="panel"><h2>Solicitudes</h2>${!data?loading():data.items?.length?data.items.map(j=>`<article class="studio-job"><b>${esc(AGORA_CONN.find(c=>Number(c.id)===Number(j.tenantId))?.name||j.tenantId)}</b><span class="sc sc-info">${esc(j.status)}</span><p>${esc(j.prompt)}</p><small>${esc(j.createdAt)}</small></article>`).join(''):'<p class="src">No hay solicitudes registradas.</p>'}</section>`);
  },mounted(root){const form=root.querySelector('#studio-request');if(!form)return;form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('[type=submit]');busy(button,true);try{await agoraApi('agency/studio',{method:'POST',body:Object.fromEntries(new FormData(form))});GOV.studio=null;render();toast('Borrador registrado. No se ejecutó código.');}catch(err){form.querySelector('.fld-err').textContent=err.message;}finally{busy(button,false)}};}
};

function syncAgencyRail(){
 const layout=document.querySelector('.launch-layout:has(.launch-rail)');
 if(!layout || innerWidth<=760)return;
 const rect=layout.getBoundingClientRect(), width=parseFloat(getComputedStyle(layout).gridTemplateColumns);
 layout.style.setProperty('--agency-rail-left',rect.left+'px');
 layout.style.setProperty('--agency-rail-width',width+'px');
 layout.style.setProperty('--agency-rail-top',Math.max(12,(document.querySelector('#tb')?.getBoundingClientRect().bottom||64)+12)+'px');
}
window.addEventListener('resize',syncAgencyRail);

// Los módulos cargados de forma asíncrona reciben también las etiquetas del Master.
let uiTextFrame=0;
const uiTextObserver=new MutationObserver(()=>{
 if(uiTextFrame)return;
 uiTextFrame=requestAnimationFrame(()=>{uiTextFrame=0;applyUiTexts();});
});
uiTextObserver.observe(document.body,{subtree:true,childList:true,characterData:true});
/* Estudio: archivos editables y datos en un espacio local por persona/subcuenta. */
const STUDIO = {tenant:'',tab:'codigo',selected:'',identity:'',work:null};
const STUDIO_EXT=/\.(html?|css|js|ts|jsx|tsx|php|sql|json|csv|txt|md|svg)$/i;
function studioPath(value){
 const name=String(value||'').trim();
 if(!name || name.length>180 || name.startsWith('/') || name.includes('\\') || name.split('/').some(p=>!p||p==='.'||p==='..'||p.startsWith('.')) || !STUDIO_EXT.test(name))throw new Error('Usa una ruta relativa, sin carpetas ocultas, y una extensión de código, JSON, CSV o texto.');
 return name;
}
function studioAllowed(id){return esSuperAdmin()&&AGORA_CONN.some(c=>String(c.id)===String(id));}
function studioKey(){if(!studioAllowed(STUDIO.tenant))throw new Error('Selecciona una subcuenta asignada.');return 'agora:studio:v1:'+String(ME.id)+':'+STUDIO.tenant;}
function studioLoad(){
 const key=studioKey();
 if(STUDIO.identity===key&&STUDIO.work)return STUDIO.work;
 let work={files:[],data:null};
 try{const saved=localStorage.getItem(key);if(saved)work=studioValidateBundle(JSON.parse(saved));}catch{toast('No se pudo recuperar el espacio local. Puedes importar una copia exportada.');}
 STUDIO.identity=key;STUDIO.work=work;STUDIO.selected='';return work;
}
function studioValidateBundle(raw){
 if(!raw||!Array.isArray(raw.files)||raw.files.length>40)throw new Error('Paquete inválido: máximo 40 archivos.');
 const seen=new Set();let total=0;
 const files=raw.files.map(f=>{const path=studioPath(f.path);if(seen.has(path)||typeof f.content!=='string'||f.content.length>500000)throw new Error('Archivo duplicado o demasiado grande.');seen.add(path);total+=f.content.length;return {path,content:f.content};});
 if(total>2000000)throw new Error('El espacio supera 2 MB de texto.');
 const data=raw.data==null?null:studioData(raw.data);
 return {files,data};
}
function studioSave(work){const valid=studioValidateBundle(work);const key=studioKey();localStorage.setItem(key,JSON.stringify(valid));STUDIO.work=valid;STUDIO.identity=key;}
function studioCSV(text){
 const rows=[];let row=[],cell='',quoted=false,after=false;
 text=text.replace(/^\uFEFF/,'');
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;after=true;}}else cell+=c;continue;}
  if(after && c!==','&&c!=='\r'&&c!=='\n')throw new Error('CSV inválido después de una comilla.');
  if(c==='"'){if(cell)throw new Error('CSV: comilla inesperada.');quoted=true;}
  else if(c===','){row.push(cell);cell='';after=false;}
  else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';after=false;}
  else cell+=c;
 }
 if(quoted)throw new Error('CSV: faltan comillas de cierre.');
 if(cell||row.length||after){row.push(cell);rows.push(row);}
 if(rows.length<2)throw new Error('CSV: incluye encabezados y al menos una fila.');
 const headers=rows.shift();if(headers.some(h=>!h.trim())||new Set(headers).size!==headers.length)throw new Error('CSV: encabezados vacíos o duplicados.');
 return rows.map(r=>{if(r.length!==headers.length)throw new Error('CSV: las filas tienen distinta cantidad de columnas.');return Object.fromEntries(headers.map((h,i)=>[h,r[i]]));});
}
function studioData(rows){
 if(!Array.isArray(rows)||rows.length>5000||rows.some(r=>!r||Array.isArray(r)||typeof r!=='object'))throw new Error('Usa un arreglo JSON de objetos, con máximo 5000 filas.');
 const keys=new Set();for(const r of rows)for(const [k,v] of Object.entries(r)){keys.add(k);if(v!==null&&typeof v==='object')throw new Error('Los datos deben ser tabulares, sin objetos anidados.');}
 if(keys.size>60||JSON.stringify(rows).length>2000000)throw new Error('Máximo 60 columnas y 2 MB de datos.');
 return rows;
}
function studioDownload(name,body,type='application/json'){
 const blob=new Blob([body],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function studioToCSV(rows){
 const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))];
 const cell=v=>'"'+String(v??'').replace(/^[\s\u0000-\u001f]*[=+@-]/,"'$&").replace(/"/g,'""')+'"';
 return [keys.map(cell).join(','),...rows.map(r=>keys.map(k=>cell(r[k])).join(','))].join('\r\n');
}
function studioTextPanel(){return !esMaster()?'<p class="empty">La edición de textos está reservada al Master.</p>':`<form id="text-editor"><h2>Textos de la interfaz</h2><label class="fld">Alcance<select name="scope"><option value="${esc(STUDIO.tenant)}">Esta subcuenta</option><option value="global">Todo el ecosistema</option></select></label><div class="grid g2"><label class="fld">Texto original exacto<textarea name="original" required maxlength="500" rows="3"></textarea></label><label class="fld">Texto nuevo<textarea name="replacement" maxlength="2000" rows="3"></textarea></label></div><p class="src">La edición de textos es una herramienta del Estudio. No modifica datos de clientes ni ejecuta código.</p><p class="fld-err" role="status"></p><div class="form-ft"><button class="btn" name="restore" type="submit">Restablecer</button><button class="btn btn-cta" type="submit">Guardar texto</button></div></form>`;}
const studioTextMounted=V.agencyTexts.mounted;
const studioAiRender=V.agencyStudio.render,studioAiMounted=V.agencyStudio.mounted,studioAiNeed=V.agencyStudio.need;
V.agencyStudio.need=async()=>{if(STUDIO.tab==='ia')await studioAiNeed();};
function studioPanel(){
 const work=studioLoad();
 if(STUDIO.tab==='textos')return studioTextPanel();
 if(STUDIO.tab==='datos'){
 const rows=work.data||[],keys=[...new Set(rows.flatMap(r=>Object.keys(r)))];
 return `<h2>Importar y exportar datos</h2><p class="src">JSON tabular o CSV separado por comas. Revisa la vista previa antes de guardar. Estos datos permanecen en el Estudio; no se insertan en la base operativa.</p><label class="btn">${icon('upload')}Importar datos<input type="file" id="studio-data-import" accept=".json,.csv" hidden></label><button class="btn" data-studio-export="json" ${rows.length?'':'disabled'}>Exportar JSON</button><button class="btn" data-studio-export="csv" ${rows.length?'':'disabled'}>Exportar CSV</button><label class="fld">Datos editables (JSON)<textarea id="studio-data-editor" rows="12" spellcheck="false">${esc(JSON.stringify(rows,null,2))}</textarea></label><button class="btn" id="studio-data-preview">Validar y previsualizar</button><button class="btn btn-cta" id="studio-data-save">Guardar datos en Estudio</button><div id="studio-data-preview-area">${studioTable(rows,keys)}</div>`;
 }
 const selected=work.files.find(f=>f.path===STUDIO.selected);
 return `<div class="studio-files"><div><h2>Archivos</h2><label class="btn">${icon('upload')}Adjuntar archivos<input type="file" id="studio-files" multiple accept=".html,.css,.js,.ts,.jsx,.tsx,.php,.sql,.json,.csv,.txt,.md,.svg" hidden></label><p class="src">Hasta 40 archivos de texto. Los archivos adjuntos pueden abrirse, editarse y descargarse.</p><div class="studio-file-list">${work.files.map(f=>`<button class="btn ${selected?.path===f.path?'btn-cta':''}" data-studio-file="${esc(f.path)}">${esc(f.path)}</button>`).join('')||'<p>Aún no hay archivos.</p>'}</div></div><form id="studio-code-form"><h2>${selected?'Editar archivo':'Crear archivo'}</h2><label class="fld">Ruta relativa<input name="path" required value="${esc(selected?.path||'')}" placeholder="modulos/inicio.js"></label><label class="fld">Código o contenido<textarea name="content" rows="20" spellcheck="false" class="studio-code">${esc(selected?.content||'')}</textarea></label><div class="form-ft"><button class="btn" type="button" id="studio-new-file">Nuevo</button><button class="btn" type="button" id="studio-file-download">Descargar contenido</button><button class="btn btn-cta" type="submit">Guardar archivo</button></div><p class="src">Se edita una copia local. Guardar no ejecuta el archivo ni modifica el servidor.</p></form></div>`;
}
function studioTable(rows,keys=[...new Set(rows.flatMap(r=>Object.keys(r)))]){return `<p>${rows.length} filas · ${keys.length} columnas · Vista previa de las primeras 20 filas.</p><div class="tw"><table><thead><tr>${keys.map(k=>`<th>${esc(k)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0,20).map(r=>`<tr>${keys.map(k=>`<td>${esc(String(r[k]??''))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
V.agencyStudio.render=function(){
 if(!esSuperAdmin())return agencyRouteDenied();
 if(!studioAllowed(STUDIO.tenant))STUDIO.tenant='';
 const tabs=[['codigo','Código y archivos'],['textos','Textos'],['datos','Datos'],['ia','Asistente IA']];
 if(STUDIO.tab==='ia')return studioAiRender.call(this).replace('<section class="panel">',`<section class="panel"><button class="btn" id="studio-back">← Volver al Estudio</button>`);
 return launcherFrame('agencia',head('Herramientas de Agencia','Estudio','Código, textos y datos en un espacio de trabajo por subcuenta.')+`<section class="panel pf-sec" data-no-text-edit>${secH('spark','Espacio de trabajo','Elige la subcuenta, edita sus archivos, textos y datos, y exporta una copia cuando termines.')}<div class="studio-toolbar"><label class="fld">Subcuenta destino<select id="studio-tenant"><option value="">Seleccionar…</option>${AGORA_CONN.map(c=>`<option value="${esc(c.id)}" ${String(c.id)===STUDIO.tenant?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label><button class="btn" id="studio-export" ${STUDIO.tenant?'':'disabled'}>Exportar espacio</button><label class="btn ${STUDIO.tenant?'':'is-off'}" ${STUDIO.tenant?'':'aria-disabled="true" title="Elige primero la subcuenta" data-studio-pide'}>Importar espacio<input id="studio-bundle" type="file" accept=".json" ${STUDIO.tenant?'':'disabled'} hidden></label></div><p class="integration-notice">Archivos y datos guardados en este navegador, separados por usuario y subcuenta. Exporta una copia para trasladarlos. Publicación al servidor y conexión IA pendientes de integración.</p><nav class="studio-tabs" aria-label="Herramientas del Estudio">${tabs.map(([id,label])=>`<button class="btn ${STUDIO.tab===id?'btn-cta':''}" data-studio-tab="${id}" aria-pressed="${STUDIO.tab===id}">${label}</button>`).join('')}</nav><p id="studio-message" role="status" aria-live="polite"></p>${STUDIO.tenant?studioPanel():'<p class="empty">Selecciona la subcuenta en la que quieres trabajar.</p>'}</section>`);
};
V.agencyStudio.mounted=function(root){
 const report=err=>{const el=root.querySelector('#studio-message');if(el)el.textContent=err.message||String(err);else toast(err.message||String(err));};
 let dirty=false;root.querySelectorAll('textarea,#studio-code-form input').forEach(el=>el.addEventListener('input',()=>dirty=true));
 const leave=()=>!dirty||window.confirm('Hay cambios sin guardar. ¿Quieres descartarlos?');
 root.querySelectorAll('[data-studio-tab]').forEach(b=>b.onclick=()=>{if(leave()){STUDIO.tab=b.dataset.studioTab;render();}});
 const tenant=root.querySelector('#studio-tenant');if(tenant)tenant.onchange=()=>{if(!leave()){tenant.value=STUDIO.tenant;return;}STUDIO.tenant=tenant.value;STUDIO.identity='';repaint();};
 if(STUDIO.tab==='ia'){studioAiMounted(root);root.querySelector('#studio-back').onclick=()=>{STUDIO.tab='codigo';repaint();};return;}
 if(!STUDIO.tenant)return;
 const context=studioKey(),work=studioLoad();
 const stillCurrent=()=>{if(studioKey()!==context||!root.isConnected)throw new Error('El contexto cambió. Vuelve a importar en la subcuenta correcta.');};
 const read=async file=>{if(!file||file.size>2000000)throw new Error('Selecciona un archivo de hasta 2 MB.');const text=await file.text();stillCurrent();return text;};
 root.querySelector('#studio-export').onclick=()=>{try{studioDownload('estudio-'+STUDIO.tenant+'.json',JSON.stringify({format:'agora-studio-v1',tenantId:STUDIO.tenant,...studioLoad()},null,2));}catch(e){report(e);}};
 root.querySelector('#studio-bundle').onchange=async e=>{try{if(!leave())return;const raw=JSON.parse(await read(e.target.files[0]));if(raw.format!=='agora-studio-v1'||String(raw.tenantId)!==STUDIO.tenant)throw new Error('El paquete no corresponde a esta subcuenta.');const next=studioValidateBundle(raw);if(!window.confirm('Importar reemplazará los archivos y datos de este espacio local. ¿Continuar?'))return;studioSave(next);repaint();toast('Espacio importado.');}catch(err){report(err);}finally{e.target.value='';}};
 if(STUDIO.tab==='textos'){studioTextMounted(root);return;}
 if(STUDIO.tab==='datos'){
  const editor=root.querySelector('#studio-data-editor');
  root.querySelector('#studio-data-import').onchange=async e=>{try{const file=e.target.files[0],text=await read(file);const rows=studioData(/\.csv$/i.test(file.name)?studioCSV(text):JSON.parse(text));editor.value=JSON.stringify(rows,null,2);dirty=true;root.querySelector('#studio-data-preview-area').innerHTML=studioTable(rows);report('Importación validada. Pulsa Guardar datos para conservarla.');}catch(err){report(err);}finally{e.target.value='';}};
  root.querySelector('#studio-data-preview').onclick=()=>{try{root.querySelector('#studio-data-preview-area').innerHTML=studioTable(studioData(JSON.parse(editor.value)));report('Datos válidos.');}catch(e){report(e);}};
  root.querySelector('#studio-data-save').onclick=()=>{try{studioSave({...work,data:studioData(JSON.parse(editor.value))});dirty=false;repaint();toast('Datos guardados en Estudio.');}catch(e){report(e);}};
  root.querySelectorAll('[data-studio-export]').forEach(b=>b.onclick=()=>{try{const rows=studioData(JSON.parse(editor.value)),csv=b.dataset.studioExport==='csv';studioDownload('datos-'+STUDIO.tenant+(csv?'.csv':'.json'),csv?studioToCSV(rows):JSON.stringify(rows,null,2),csv?'text/csv;charset=utf-8':'application/json');}catch(e){report(e);}});return;
 }
 root.querySelectorAll('[data-studio-file]').forEach(b=>b.onclick=()=>{if(leave()){STUDIO.selected=b.dataset.studioFile;repaint();}});
 root.querySelector('#studio-new-file').onclick=()=>{if(leave()){STUDIO.selected='';repaint();}};
 const form=root.querySelector('#studio-code-form');
 form.onsubmit=e=>{e.preventDefault();try{const f=Object.fromEntries(new FormData(form));f.path=studioPath(f.path);const files=work.files.slice(),index=files.findIndex(x=>x.path===f.path);if(index>=0&&f.path!==STUDIO.selected)throw new Error('Esa ruta ya existe. Ábrela para editarla.');if(index>=0)files[index]=f;else files.push(f);studioSave({...work,files});STUDIO.selected=f.path;dirty=false;repaint();toast('Archivo guardado en Estudio.');}catch(err){report(err);}};
 root.querySelector('#studio-file-download').onclick=()=>{try{const f=Object.fromEntries(new FormData(form));studioDownload(studioPath(f.path).split('/').pop(),f.content,'text/plain;charset=utf-8');}catch(e){report(e);}};
 root.querySelector('#studio-files').onchange=async e=>{try{if(!leave())return;const incoming=[];for(const file of e.target.files)incoming.push({path:studioPath(file.name),content:await read(file)});const paths=new Set(work.files.map(f=>f.path));if(incoming.some(f=>paths.has(f.path)))throw new Error('Ya existe un archivo con ese nombre. No se reemplazó ninguno.');studioSave({...work,files:[...work.files,...incoming]});STUDIO.selected=incoming[0]?.path||'';repaint();toast('Archivos adjuntados.');}catch(err){report(err);}finally{e.target.value='';}};
};
// Compatibilidad de enlaces antiguos: textos abre ahora una herramienta del Estudio.
V.agencyTexts={need:V.agencyStudio.need,render(){STUDIO.tab='textos';return V.agencyStudio.render();},mounted:V.agencyStudio.mounted};

/* 2.1.19: «Importar espacio» sin subcuenta elegida avisa qué falta (antes no hacía nada). */
if(typeof document!=='undefined')document.addEventListener('click',e=>{if(e.target.closest?.('[data-studio-pide]')){e.preventDefault();toast('Elige primero la subcuenta del espacio de trabajo.');document.getElementById('studio-tenant')?.focus();}});

/* ---------- Estado de la subcuenta (desactivar / reactivar) ---------- */
function agenciaCambiarEstado(a, estado) {
  const reactivar = estado === 'activa';
  dialogoConfirmarAccionCritica({
    titulo: reactivar ? 'Reactivar subcuenta' : 'Desactivar subcuenta',
    subtitulo: 'Cambia el acceso de todo el equipo de esta empresa',
    itemTipo: 'Subcuenta', itemNombre: `${a.nombre || a.name} (${a.codigo || a.id})`,
    consecuencias: reactivar
      ? ['El equipo de la subcuenta vuelve a entrar con normalidad.', 'El cambio queda en el registro de actividad de la agencia.']
      : ['Nadie de la subcuenta puede abrir sus módulos mientras esté inactiva.', 'Los datos se conservan; puedes reactivarla cuando quieras.', 'El cambio queda en el registro de actividad de la agencia.'],
    textoConfirmar: reactivar ? 'Reactivar' : 'Desactivar subcuenta', peligro: !reactivar,
    onConfirm: async () => {
      await agoraApi('agency/accounts', {method: 'PUT', body: {id: a.id, nombre: a.nombre, subcuenta: a.subcuenta || a.name, codigo: a.codigo, rubro: a.rubro || '', moneda: a.moneda || 'USD', notas: a.notas || '', estado}});
      await Promise.all([cargarAgencia(), cargarActividadAgencia()]);
      repaint(); toast(reactivar ? 'Subcuenta reactivada.' : 'Subcuenta desactivada.');
    },
  });
}

/* 2.17.0 · Eliminar una subcuenta (solo el dueño Master), con operación aritmética. */
function agenciaBorrarSubcuenta(a) {
  if (!esMaster()) return;
  const nombre = a.nombre || a.name || 'la subcuenta';
  confirmarOperacion({
    titulo: 'Eliminar subcuenta', boton: 'Eliminar para siempre',
    aviso: `Vas a borrar <b>${esc(nombre)}</b>${a.codigo ? ` (${esc(a.codigo)})` : ''} y todo lo que tiene. <b>No se puede deshacer.</b>`,
    consecuencias: ['Se borran sus usuarios y se cierran sus sesiones.', 'Se borran ventas, cobros, facturas, contratos, reportes, tableros y widgets.', 'Se quita la conexión con la cuenta (lo que vive en la cuenta no se toca).', 'Queda anotado en el registro de actividad de la agencia.'],
    pedir: () => agoraApi('agency/accounts/borrar/desafio', {method: 'POST', body: {id: a.id}}),
    hacer: async (token, respuesta) => {
      await agoraApi('agency/accounts', {method: 'DELETE', body: {id: a.id, token, respuesta}});
      await Promise.all([cargarAgencia(), cargarActividadAgencia()]);
      toast(`Se eliminó la subcuenta «${nombre}».`); go('/agencia');
    },
  });
}
/* 2.17.0 · Eliminar un usuario de subcuenta (desde Agencia o desde Usuarios y roles), con operación aritmética. */
function usuarioBorrar(u, {cuentaId, alTerminar} = {}) {
  const desdeAgencia = !!cuentaId;
  confirmarOperacion({
    titulo: 'Eliminar usuario', boton: 'Eliminar usuario',
    aviso: `Vas a borrar a <b>${esc(u.nombre)}</b> (${esc(u.correo || '')}). <b>No se puede deshacer.</b> Si solo quieres que deje de entrar, usa «Suspender».`,
    consecuencias: ['Si tiene usuario en la cuenta conectada, se elimina allí primero.', 'Se cierran sus sesiones en Ágora. Sus ventas y contratos se conservan.'],
    campos: `<label class="fld">¿Reasignar los leads de los últimos 14 días?<select name="reasignar" required><option value="">Elige una opción</option><option value="si">Sí, repartir por turnos entre los ejecutivos</option><option value="no">No, eliminar sin reasignar</option></select></label><p class="bx-help" data-avance role="status" aria-live="polite"></p>`,
    pedir: () => desdeAgencia ? agoraApi('agency/users/borrar/desafio', {method: 'POST', body: {accountId: cuentaId, userId: u.id}}) : agoraApi('workspace/usuarios/borrar/desafio', {method: 'POST', body: {id: u.id}}),
    hacer: async (token, respuesta, s) => {
      const reasignar = s.querySelector('[name="reasignar"]').value === 'si';
      const avance = s.querySelector('[data-avance]');
      const path = desdeAgencia ? 'agency/users/borrar' : 'workspace/usuarios';
      const ids = desdeAgencia ? {accountId: cuentaId, userId: u.id} : {id: u.id};
      avance.textContent = reasignar ? 'Buscando leads para repartir…' : 'Verificando el usuario en la cuenta…';
      let total = 0;
      while (modal === s) {
        try {
          const r = await agoraApi(path, {method: desdeAgencia ? 'POST' : 'DELETE', body: {...ids, token, respuesta, reasignar}});
          total = r.reasignados;
          if (!r.pendiente) {
            toast(`Se eliminó a ${u.nombre}.${reasignar ? ` Leads reasignados: ${total}.` : ''}`);
            await alTerminar?.();
            return;
          }
          avance.textContent = `Leads reasignados: ${total}. El reparto sigue en curso…`;
        } catch (x) {
          if (x.status !== 429 || !x.retryAfter || x.retryAfter > 30) throw x;
          avance.textContent = `Leads reasignados: ${total}. La cuenta pidió esperar ${x.retryAfter} s…`;
          await new Promise(resolve => setTimeout(resolve, x.retryAfter * 1000));
        }
      }
    },
  });
}
/* =====================================================================================
   2.1.17 · 04j-venta-ganada · La venta ganada alimenta todo el ecosistema
   -------------------------------------------------------------------------------------
   1. Detección: Oportunidades, la ficha y la Bandeja (agora-modulos.js, que NO se toca)
      marcan "ganada" con POST workspace/opportunity/(new|edit|status) y {status:'won'}.
      Una capa sobre window.fetch ve esa respuesta y, justo después de que se confirma,
      abre el formulario "Venta ganada". (El #won-banner del HTML es otra cosa: el aviso del
      bundle para ganadas SIN monto; no se toca.)
   2. Formulario en 4 pasos (Cliente · Producto y cobro · Detalles · Resumen) con validación
      en vivo. Guarda con POST workspace/ventas: el servidor crea la venta, actualiza la
      oportunidad y el contacto, crea las tareas, descuenta la existencia y audita, todo en
      una transacción.
      Si la persona cierra sin guardar, la oportunidad SIGUE ganada (ya lo confirmó) y queda
      como "venta por completar" (POST workspace/ventas/pendiente): tarea de recordatorio,
      chip en Oportunidades → Ganadas, aviso flotante y lista en Ventas registradas.
   3. Ventas → pestaña "Ventas registradas" (el reporte mensual importado sigue igual en su pestaña).
   4. Ficha del contacto, Ganadas, Tareas, tablero del Inicio y Facturación leen las ventas.
   Evento para otros equipos (KPI): window 'agora:venta-ganada' con detail = registro venta.
   API pública: window.agoraVentaGanada(oportunidadId) abre el formulario a mano.
   ===================================================================================== */
/** 2.38.6 · Contador de pasos (pedido del usuario): «Paso 2 de 5 · Faltan 3: …». */
const VG_NOMBRES = ['elegir la oportunidad', 'cliente', 'producto y cobro', 'detalles', 'resumen'];
function vgCuenta(actual, total) {
  const resto = VG_NOMBRES.slice(VG_NOMBRES.length - (total - actual)), faltan = total - actual;
  const lista = resto.length > 1 ? resto.slice(0, -1).join(', ') + ' y ' + resto.at(-1) : resto[0] || '';
  return `<div class="vg-cuenta-b" aria-hidden="true">${Array.from({length: total}, (_, i) => `<span class="${i < actual ? 'on' : ''}"></span>`).join('')}</div>
    <p><b>Paso ${actual} de ${total}</b> · ${faltan ? `${faltan === 1 ? 'Falta 1' : `Faltan ${faltan}`}: ${esc(lista)}.` : 'Último paso.'}</p>`;
}
const VG = {datos: null, mes: '', carga: null, t: 0, filtro: {estado: '', q: ''}, abiertas: new Set(), borrador: {}, avisoOculto: false, obs: null, raf: 0, contacto: {}};
const VG_ESTADO = {al_dia: ['Al día', 'sc-ok'], vencida: ['Cobro vencido', 'sc-warn'], pagada: ['Pagada', 'sc-info']};
const VG_COBRO = {recurrente: ['Recurrente', 'sc-ok', 'Se cobra cada cierto tiempo.'], unico: ['Pago único', 'sc-info', 'Un solo pago, o repartido en cuotas.'], venta: ['Venta única', 'sc-warn', 'Se vende y se cobra en el momento.']};
const VG_FREC = [['semanal', 'Semanal'], ['quincenal', 'Quincenal'], ['mensual', 'Mensual'], ['trimestral', 'Trimestral'], ['semestral', 'Semestral'], ['anual', 'Anual']];
const VG_FREC_CADA = {semanal: 'semana', quincenal: 'quincena', mensual: 'mes', trimestral: 'trimestre', semestral: 'semestre', anual: 'año'};
const VG_SIMBOLO = {USD: 'US$', EUR: '€', VES: 'Bs.'};
const vgMonto = (v, m = 'USD') => `${VG_SIMBOLO[m] || m} ${NF.format(Number(v) || 0)}`;
const vgPorMoneda = o => { const p = Object.entries(o || {}).filter(([, v]) => v > 0); return p.length ? p.map(([m, v]) => vgMonto(v, m)).join(' + ') : vgMonto(0, ESPACIO?.moneda || 'USD'); };
const vgFecha = ymd => { if (!ymd) return '—'; const [y, m, d] = String(ymd).slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
const vgHoy = () => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`; };
const vgPuede = () => !['USUARIO', 'CONSULTA', 'VISOR'].includes((AGORA_ME && AGORA_ME.rol) || (ME && ME.rol) || 'CONSULTA');
function vgInvalidar() {
  VG.datos = null; VG.carga = null; VG.t = 0; VG.contacto = {};
  if (typeof DATOS !== 'undefined' && DATOS) DATOS.tareas = null;
  if (typeof CATALOGO !== 'undefined') CATALOGO = null;
  if (typeof TABLERO_DATOS !== 'undefined') TABLERO_DATOS = null;
}
window.addEventListener?.('agora:account-changing', () => { vgInvalidar(); VG.abiertas.clear(); VG.borrador = {}; VG.avisoOculto = false; document.getElementById?.('vg-aviso')?.remove(); });
if (typeof ORIGEN === 'object' && ORIGEN) ORIGEN.venta = 'Venta ganada';

/** Lista del mes (PERIODO) + resumen + cobros próximos + pendientes. Caché de 30 s. */
function vgCargar(force) {
  const mes = periodoVisible();
  if (!force && VG.datos && VG.mes === mes && Date.now() - VG.t < 30000) return Promise.resolve(VG.datos);
  if (VG.carga && VG.mes === mes) return VG.carga;
  if (VG.mes !== mes) VG.datos = null;
  VG.mes = mes;
  const carga = agoraApi('workspace/ventas?mes=' + encodeURIComponent(mes)).then(d => {
    if (VG.carga === carga) { VG.datos = d; VG.t = Date.now(); }
    return d;
  }).finally(() => { if (VG.carga === carga) VG.carga = null; });
  VG.carga = carga;
  return carga;
}

/* ---------- 1. Detección del "ganado" (capa sobre fetch, sin tocar el bundle) ---------- */
function vgInterceptar() {
  if (typeof window === 'undefined' || typeof window.fetch !== 'function' || window.fetch.__vg) return;
  const previo = window.fetch;
  const envuelto = function (input, init) {
    input = dashAsesorUrl(input, init); // 2.37.0 · filtro por ejecutivo del Dashboard
    const p = previo.call(this, input, init);
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const metodo = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      if (metodo === 'POST' && /workspace\/opportunity\/(new|edit|status)(\?|$)/.test(url) && init && typeof init.body === 'string') {
        let body = null; try { body = JSON.parse(init.body); } catch { body = null; }
        if (body && body.status === 'won') p.then(res => { if (res && res.ok) vgGanada(url, res.clone()); }).catch(() => {});
      }
    } catch { /* la capa nunca rompe una petición */ }
    return p;
  };
  envuelto.__vg = true;
  window.fetch = envuelto;
}
async function vgGanada(url, res) {
  let d = {}; try { d = await res.json(); } catch { d = {}; }
  const op = d.opportunity || null;
  // 2.12.13: al crear una oportunidad la cuenta responde {state, id}; antes se perdía el id y no se abría el formulario de venta.
  const id = op?.id || (typeof d.id === 'string' ? d.id : '') || new URL(url, location.href).searchParams.get('opportunityId');
  if (!id || op?.ventaId || VG.abiertas.has(id) || !vgPuede()) return;
  VG.abiertas.add(id);
  window.dispatchEvent?.(new CustomEvent('agora:oportunidad-ganada', {detail: {id, oportunidad: op}}));
  vgInvalidar();
  // El diálogo del bundle se cierra solo al confirmar; damos un respiro para no taparlo.
  setTimeout(() => vgAbrir(id, {nueva: true}), 380);
}
window.agoraVentaGanada = (oportunidadId, opts = {}) => vgAbrir(oportunidadId, {nueva: true, ...opts});
/* 2.12.13 · «¿Venta ganada?» igual desde la Bandeja y desde la ficha del contacto (pedido del usuario): solo se elige la
   oportunidad; al marcarla ganada se abre el formulario de venta de Ventas (cliente, producto y cobro, detalles, resumen), que
   guarda el monto en la oportunidad, la venta, las tareas y los cobros. Así no se escribe el valor dos veces. */
window.agoraGanar = async function ({connection, conversationId, contactId, nombre = '', alTerminar} = {}) {
  const q = s => encodeURIComponent(s || '');
  const s = openModal(modalHead('¿Venta ganada?', 'Elige la oportunidad que se ganó. Enseguida se abre el formulario de venta, el mismo de Ventas.') + `<div class="vg-cuenta">${vgCuenta(1, 5)}</div><div class="vgw"><p class="dialog-copy">Cargando las oportunidades de este contacto…</p></div>`, {cls: 'modal vgw-modal'}); // 2.38.6: más alta y con contador
  const caja = s.querySelector('.vgw');
  let found, pipes;
  try {
    [found, pipes] = await Promise.all([
      agoraApi(`workspace/opportunities?connectionId=${q(connection)}&${conversationId ? 'conversationId=' + q(conversationId) : 'contactId=' + q(contactId)}&paraGanar=1`),
      agoraApi(`workspace/pipelines?connectionId=${q(connection)}`)]);
  } catch (e) { caja.innerHTML = `<p class="fld-err" role="alert">${esc(e.message)}</p><div class="form-ft"><button class="btn" type="button" data-close>Cerrar</button></div>`; return; }
  const lista = x => Array.isArray(x) ? x : (x?.items || []);
  const abiertas = lista(found.items).filter(o => !['won', 'lost', 'abandoned'].includes(o.status));
  const embudos = lista(pipes.pipelines);
  const elegida = found.active && abiertas.some(o => o.id === found.active.id) ? found.active.id : abiertas[0]?.id || 'new';
  caja.innerHTML = `<form class="bx-form vgw-form" novalidate>
    <label class="fld"><span>Oportunidad</span><select name="op">${abiertas.map(o => `<option value="${esc(o.id)}" ${o.id === elegida ? 'selected' : ''}>${esc(o.name || 'Oportunidad sin nombre')}${o.stageName ? ' · ' + esc(o.stageName) : ''}</option>`).join('')}<option value="new" ${elegida === 'new' ? 'selected' : ''}>+ Nueva venta</option></select></label>
    <div class="vgw-nueva" ${elegida === 'new' ? '' : 'hidden'}><label class="fld"><span>Nombre</span><input name="nombre" maxlength="190" value="${esc('Venta · ' + nombre)}"></label>
      ${embudos.length > 1 ? `<label class="fld"><span>Embudo</span><select name="embudo">${embudos.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label>` : ''}</div>
    <p class="fld-err" role="alert"></p>
    <div data-vgw-recuperar hidden><button type="button" class="btn btn-sm btn-tint">Usar oportunidad existente</button></div>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Continuar con la venta</button></div></form>`;
  const form = caja.querySelector('form'), err = form.querySelector('.fld-err');
  const recuperar = form.querySelector('[data-vgw-recuperar]'), usar = recuperar.querySelector('button');
  const limpiarError = () => { err.textContent = ''; recuperar.hidden = true; };
  form.op.onchange = () => { form.querySelector('.vgw-nueva').hidden = form.op.value !== 'new'; limpiarError(); };
  form.embudo?.addEventListener('change', limpiarError);
  usar.onclick = () => { form.op.value = usar.dataset.op; form.op.onchange(); form.op.focus(); };
  form.onsubmit = async e => {
    e.preventDefault();
    const op = form.op.value, previo = abiertas.find(o => o.id === op), valor = previo && Number(previo.monetaryValue) > 0 ? Number(previo.monetaryValue) : 0;
    if (op === 'new' && !embudos.length) { err.textContent = 'Esta cuenta no tiene embudos donde guardar la venta.'; return; }
    const cuerpo = op === 'new' ? {name: form.nombre.value.trim() || 'Venta · ' + nombre, pipelineId: form.embudo?.value || embudos[0].id, status: 'won', monetaryValue: valor}
      : {status: 'won', monetaryValue: valor};
    const ruta = op === 'new' ? `workspace/opportunity/new?connectionId=${q(connection)}&contactId=${q(contactId)}` : `workspace/opportunity/edit?connectionId=${q(connection)}&opportunityId=${q(op)}`;
    const boton = form.querySelector('[type=submit]'); busy(boton, true, 'Guardando…'); limpiarError();
    try {
      const r = await agoraApi(ruta, {method: 'POST', body: {...cuerpo, requestId: (crypto.randomUUID?.() || String(Date.now())).replace(/-/g, '')}});
      VG.desdeGanar = Date.now(); // 2.38.6: el formulario de venta sigue la cuenta (paso 2 de 5)
      closeModal();
      window.dispatchEvent(new Event('agora:opportunity-edited'));
      if (!vgPuede() || r?.opportunity?.ventaId) toast('Oportunidad marcada como ganada.');
      try { alTerminar?.(); } catch { /* la pantalla se refresca sola */ }
    } catch (x) {
      busy(boton, false); err.textContent = x.message;
      if (op === 'new' && form.op.value === 'new' && x.code === 'opportunity_duplicate' && (form.embudo?.value || embudos[0].id) === cuerpo.pipelineId) {
        const candidatas = abiertas.filter(o => o.status === 'open' && o.pipelineId === cuerpo.pipelineId);
        if (candidatas.length === 1) { usar.dataset.op = candidatas[0].id; recuperar.hidden = false; }
      }
    }
  };
};
/* 2.21.0 · «Lead perdido» (Bandeja, junto a «¿Venta ganada?»). Ventana de confirmación: se elige la oportunidad del contacto
   (o se crea una si no hay abiertas), se puede escribir el motivo (queda como observación del contacto) y la oportunidad queda
   como perdida en la cuenta. Se puede recuperar después desde Oportunidades. */
window.agoraPerder = async function ({connection, conversationId, contactId, nombre = '', alTerminar} = {}) {
  const q = x => encodeURIComponent(x || '');
  const s = openModal(modalHead('¿Dar el lead por perdido?', esc(nombre || 'Este contacto')) + `<div class="vgw"><p class="dialog-copy">Cargando las oportunidades de este contacto…</p></div>`);
  const caja = s.querySelector('.vgw');
  let found, pipes;
  try {
    [found, pipes] = await Promise.all([agoraApi(`workspace/opportunities?connectionId=${q(connection)}&conversationId=${q(conversationId)}`), agoraApi(`workspace/pipelines?connectionId=${q(connection)}`)]);
  } catch (e) { caja.innerHTML = `<p class="fld-err" role="alert">${esc(e.message)}</p><div class="form-ft"><button class="btn" type="button" data-close>Cerrar</button></div>`; return; }
  const lista = x => Array.isArray(x) ? x : (x?.items || []);
  const abiertas = lista(found.items).filter(o => !['won', 'lost', 'abandoned'].includes(o.status)), embudos = lista(pipes.pipelines);
  const elegida = found.active && abiertas.some(o => o.id === found.active.id) ? found.active.id : abiertas[0]?.id || 'new';
  caja.innerHTML = `<form class="bx-form vgw-form lost-form" novalidate>
    <p class="dialog-copy">La oportunidad queda como <b>perdida</b> en la cuenta y sale de los leads en curso. Puedes recuperarla después desde Oportunidades.</p>
    <label class="fld"><span>Oportunidad</span><select name="op">${abiertas.map(o => `<option value="${esc(o.id)}" ${o.id === elegida ? 'selected' : ''}>${esc(o.name || 'Oportunidad sin nombre')}${o.stageName ? ' · ' + esc(o.stageName) : ''}</option>`).join('')}<option value="new" ${elegida === 'new' ? 'selected' : ''}>${abiertas.length ? 'Otra: registrar una nueva como perdida' : 'No tiene oportunidades abiertas: registrar una como perdida'}</option></select></label>
    ${embudos.length > 1 ? `<label class="fld lost-embudo" ${elegida === 'new' ? '' : 'hidden'}><span>Embudo</span><select name="embudo">${embudos.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label>` : ''}
    <label class="fld"><span>Motivo (opcional)</span><textarea name="motivo" rows="3" maxlength="500" placeholder="Por ejemplo: eligió otra opción, no tiene presupuesto, no respondió."></textarea></label>
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-danger" type="submit">Dar por perdido</button></div></form>`;
  const form = caja.querySelector('form'), err = form.querySelector('.fld-err');
  form.op.onchange = () => { const e = form.querySelector('.lost-embudo'); if (e) e.hidden = form.op.value !== 'new'; };
  form.onsubmit = async e => {
    e.preventDefault();
    const op = form.op.value;
    if (op === 'new' && !embudos.length) { err.textContent = 'Esta cuenta no tiene embudos donde registrar el lead.'; return; }
    const rid = () => (crypto.randomUUID?.() || String(Date.now()) + Math.random()).replace(/[^A-Za-z0-9]/g, '').slice(0, 40);
    const ruta = op === 'new' ? `workspace/opportunity/new?connectionId=${q(connection)}&contactId=${q(contactId)}` : `workspace/opportunity/edit?connectionId=${q(connection)}&opportunityId=${q(op)}`;
    const cuerpo = op === 'new' ? {name: 'Lead · ' + (nombre || 'contacto'), pipelineId: form.embudo?.value || embudos[0].id, status: 'lost'} : {status: 'lost'};
    const boton = form.querySelector('[type=submit]'); busy(boton, true, 'Guardando…'); err.textContent = '';
    try {
      await agoraApi(ruta, {method: 'POST', body: {...cuerpo, requestId: rid()}});
      const motivo = form.motivo.value.trim();
      if (motivo && conversationId) { try { await agoraApi(`workspace/activity/note?connectionId=${q(connection)}&conversationId=${q(conversationId)}`, {method: 'POST', body: {body: 'Lead perdido: ' + motivo, requestId: rid()}}); } catch { /* el lead ya quedó perdido; la nota es un extra */ } }
      closeModal(); window.dispatchEvent(new Event('agora:opportunity-edited')); toast('Lead marcado como perdido.');
      try { alTerminar?.(); } catch { /* la pantalla se refresca sola */ }
    } catch (x) { busy(boton, false); err.textContent = x.message; }
  };
};

/* ---------- 2. Formulario "Venta ganada" ---------- */
const vgPlan = (cobro, monto, frecuencia, cuotas, inicio, dia) => {
  const n = cobro === 'venta' ? 1 : Math.max(1, cuotas || 12);
  let montos = Array(n).fill(Math.round(monto * 100) / 100);
  if (cobro === 'unico' && n > 1) { const base = Math.floor(monto / n * 100) / 100; montos = Array(n).fill(base); montos[n - 1] = Math.round((monto - base * (n - 1)) * 100) / 100; }
  const meses = {mensual: 1, trimestral: 3, semestral: 6, anual: 12}[frecuencia], dias = {semanal: 7, quincenal: 15}[frecuencia];
  if (!inicio || !/^\d{4}-\d{2}-\d{2}$/.test(inicio)) return [];
  const [y, m, d] = inicio.split('-').map(Number), out = [];
  for (let i = 0; i < n; i++) {
    let f = inicio;
    if (i && dias) { const t = new Date(Date.UTC(y, m - 1, d + dias * i)); f = t.toISOString().slice(0, 10); }
    else if (i) { const t = m - 1 + (meses || 1) * i, yy = y + Math.floor(t / 12), mm = t % 12 + 1, fin = new Date(Date.UTC(yy, mm, 0)).getUTCDate(); f = `${yy}-${String(mm).padStart(2, '0')}-${String(Math.min(dia || d, fin)).padStart(2, '0')}`; }
    out.push({n: i + 1, fecha: f, monto: montos[i], estado: 'pendiente'});
  }
  return out;
};
async function vgCampos() {
  try {
    const lista = typeof camposDe === 'function' ? await camposDe('ventas') : [];
    return (Array.isArray(lista) ? lista : []).filter(c => c && c.personalizado === true && c.oculto !== true && c.activo !== false)
      .sort((a, b) => (Number(a.orden) || 0) - (Number(b.orden) || 0))
      .map(c => ({clave: String(c.clave ?? c.key ?? c.id ?? ''), nombre: String(c.nombre ?? c.name ?? c.etiqueta ?? c.clave ?? c.id ?? 'Campo'), tipo: String(c.tipo ?? c.type ?? 'texto'), opciones: Array.isArray(c.opciones) ? c.opciones : (Array.isArray(c.options) ? c.options : []), requerido: !!(c.requerido ?? c.obligatorio ?? c.required)}))
      .filter(c => /^[A-Za-z0-9_.-]{1,60}$/.test(c.clave));
  } catch { return []; }
}
function vgCampoHtml(c, valor) {
  const n = `cf__${esc(c.clave)}`, req = c.requerido ? ' <span class="req" aria-hidden="true">*</span>' : '', v = valor ?? '';
  const t = c.tipo.toLowerCase();
  if (['si_no', 'sino', 'booleano', 'boolean', 'casilla'].includes(t)) return `<label class="bx-check"><input type="checkbox" name="${n}" ${v === 'Sí' || v === true ? 'checked' : ''}> ${esc(c.nombre)}</label>`;
  if (['lista', 'opciones', 'select', 'seleccion'].includes(t) && c.opciones.length) return `<label class="fld"><span class="fld-l">${esc(c.nombre)}${req}</span><select name="${n}" ${c.requerido ? 'required' : ''}><option value="">Elige…</option>${c.opciones.map(o => { const val = typeof o === 'object' ? (o.valor ?? o.value ?? o.nombre) : o; return `<option ${String(val) === String(v) ? 'selected' : ''}>${esc(val)}</option>`; }).join('')}</select><small class="vg-err" data-err="${n}"></small></label>`;
  if (['texto_largo', 'parrafo', 'textarea', 'nota'].includes(t)) return `<label class="fld bx-wide-f"><span class="fld-l">${esc(c.nombre)}${req}</span><textarea name="${n}" rows="2" maxlength="1000" ${c.requerido ? 'required' : ''}>${esc(v)}</textarea><small class="vg-err" data-err="${n}"></small></label>`;
  const tipo = ['fecha', 'date'].includes(t) ? 'date' : ['correo', 'email'].includes(t) ? 'email' : 'text';
  const modo = ['numero', 'número', 'monto', 'number', 'moneda'].includes(t) ? ' inputmode="decimal"' : ['telefono', 'teléfono', 'phone'].includes(t) ? ' inputmode="tel"' : '';
  return `<label class="fld"><span class="fld-l">${esc(c.nombre)}${req}</span><input type="${tipo}" name="${n}"${modo} maxlength="1000" value="${esc(v)}" ${c.requerido ? 'required' : ''}><small class="vg-err" data-err="${n}"></small></label>`;
}
const VG_PASOS = [['user', 'Cliente'], ['wallet', 'Producto y cobro'], ['edit', 'Detalles'], ['check', 'Resumen']];

async function vgAbrir(oportunidadId, {nueva = false, ventaId = null, desdeGanar = false} = {}) {
  if (!oportunidadId && !ventaId) return;
  const titulo = ventaId ? 'Editar venta' : 'Venta ganada';
  const s = openModal(modalHead(titulo, ventaId ? 'Revisa los datos de la venta y su plan de cobros.' : 'Completa los datos del cliente y del cobro para registrar la venta.') +
    `<div class="vg-cargando" aria-busy="true"><div class="vg-pasos">${VG_PASOS.map(() => '<span class="sk w60"></span>').join('')}</div><div class="bx-grid"><div class="bx"><span class="sk w40"></span><span class="sk w80"></span><span class="sk w60"></span></div><div class="bx"><span class="sk w40"></span><span class="sk w80"></span><span class="sk w60"></span></div></div></div>`, {wide: true, cls: 'modal vg-modal'});
  let guardada = false, ctx, campos;
  // Cerrar sin guardar (X, Esc o "Completar después"): la oportunidad queda "venta por completar".
  const layer = s.parentNode;
  const vigia = new MutationObserver(() => {
    if (s.isConnected) return; vigia.disconnect();
    if (!guardada && nueva && ctx && !ctx.venta && !ctx.enCuenta) vgPendiente(ctx.oportunidad, s); // 2.9.0: con la cuenta, las ganadas sin venta salen solas en «por completar»
  });
  if (layer) vigia.observe(layer, {childList: true});
  // Un clic fuera no borra lo escrito.
  s.addEventListener('click', e => { if (e.target === s) { e.stopPropagation(); s.querySelector('.modal')?.classList.add('vg-sacude'); setTimeout(() => s.querySelector('.modal')?.classList.remove('vg-sacude'), 400); } });
  try {
    [ctx, campos] = await Promise.all([agoraApi('workspace/ventas/contexto?' + (ventaId ? 'ventaId=' + encodeURIComponent(ventaId) : 'oportunidadId=' + encodeURIComponent(oportunidadId))), vgCampos()]);
  } catch (x) {
    if (!s.isConnected) return;
    s.querySelector('.vg-cargando').outerHTML = `<p class="empty"><b>No se pudo abrir el formulario</b>${esc(x.message)}</p><div class="bx-foot"><p class="bx-help">${nueva ? 'La oportunidad quedó ganada. Puedes completar la venta luego desde Ventas.' : ''}</p><div class="acts"><button class="btn" type="button" data-close>Cerrar</button></div></div>`;
    return;
  }
  if (!s.isConnected) return;
  if (ctx.venta && !ventaId) { nueva = false; ventaId = ctx.venta.id; s.querySelector('.modal-h h2').textContent = 'Editar venta'; }
  vgFormulario(s, ctx, campos, {ventaId, nueva, desdeGanar, alGuardar: () => { guardada = true; }});
}

function vgFormulario(s, ctx, campos, {ventaId, nueva, desdeGanar = false, alGuardar}) {
  const op = ctx.oportunidad || {}, ct = ctx.contacto || {}, v = ctx.venta, perfil = ctx.perfil || ESPACIO?.perfil || {};
  const productos = (ctx.catalogo?.productos || []).filter(p => p.activo !== false || p.id === v?.productoId);
  const libre = !!(v && !v.productoId); // 2.8.14: venta cargada por Excel con el producto escrito (sin catálogo)
  const sinVend = !!(v && !v.vendedorId); // 2.8.14: venta cargada por Excel con el vendedor escrito (sin usuario)
  const rubros = ctx.catalogo?.rubros || [];
  const borr = (!v && VG.borrador[op.id]) || null;
  const prodPorNombre = productos.find(p => norm(op.name || '').includes(norm(p.nombre)));
  const p0 = v ? productos.find(p => p.id === v.productoId) : (prodPorNombre || productos[0]);
  const c = v?.cliente || {nombre: ct.name || [ct.firstName, ct.lastName].filter(Boolean).join(' ') || op.contactName || '', documento: ct.documento || '', correo: ct.email || '', telefono: ct.phone || '', direccion: [ct.address1, ct.city].filter(Boolean).join(', '), empresa: ct.companyName || ''};
  const valorOp = Number(op.monetaryValue) > 1 ? Number(op.monetaryValue) : 0;
  const ini = v ? {...v, fechaInicio: v.fechaInicio || v.fecha, frecuencia: v.frecuencia || 'mensual', cantidad: v.cantidad || 1} : {cobro: p0?.cobro || 'recurrente', monto: p0 && !(valorOp && !prodPorNombre) ? p0.precio : (valorOp || p0?.precio || ''), moneda: p0?.moneda || ESPACIO?.moneda || 'USD', frecuencia: p0?.frecuencia || perfil.frecuencia || 'mensual', cuotas: p0?.cobro === 'recurrente' ? p0?.duracion : 1, cantidad: 1, fechaInicio: vgHoy(), diaCobro: perfil.diaCobro || '', vendedorId: op.ownerId || ctx.yo, notas: '', fecha: vgHoy()};
  const puedeRenombrar = !v && ctx.puedeRenombrarContacto === true;
  const conObservacionesConvenio = plContrato() === 'asocim' && moduleAllowed('convenios') && puedeMod('convenios', 'crear');
  const cf = Object.fromEntries((Array.isArray(v?.customFields) ? v.customFields : []).map(x => [x.clave ?? x.id, x.valor ?? x.value]));   // 2.1.17: también acepta {id,value} de Migración
  const grupos = [...rubros.map(r => [r.nombre, productos.filter(p => p.rubroId === r.id)]), ['Sin rubro', productos.filter(p => !rubros.some(r => r.id === p.rubroId))]].filter(([, l]) => l.length);
  const opcionesProd = grupos.map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(p => `<option value="${esc(p.id)}" ${p.id === p0?.id ? 'selected' : ''}>${esc(p.nombre)}${p.codigo ? ' · ' + esc(p.codigo) : ''}</option>`).join('')}</optgroup>`).join('');
  const vendedores = ctx.vendedores || [];
  const cobroOp = (id) => `<label class="pfl-op"><input type="radio" name="cobro" value="${id}" ${ini.cobro === id ? 'checked' : ''}><span><b>${VG_COBRO[id][0]}</b><small>${VG_COBRO[id][2]}</small></span></label>`;
  const fld = (name, label, value, {req, type = 'text', ph = '', max = 190, modo = '', ayuda = ''} = {}) => `<label class="fld"><span class="fld-l">${label}${req ? ' <span class="req" aria-hidden="true">*</span>' : ''}</span><input name="${name}" type="${type}" maxlength="${max}" ${modo ? `inputmode="${modo}"` : ''} value="${esc(value ?? '')}" placeholder="${esc(ph)}" ${req ? 'required' : ''} autocomplete="off">${ayuda ? `<small class="vg-ayuda">${ayuda}</small>` : ''}<small class="vg-err" data-err="${name}"></small></label>`;

  const html = `<form class="bx-form vg-form" novalidate>
    <div class="vg-cuenta" data-vg-cuenta></div>
    <ol class="vg-pasos" role="list">${VG_PASOS.map(([ic, t], i) => `<li><button type="button" class="vg-paso ${i === 0 ? 'is-on' : ''}" data-ir="${i}" aria-current="${i === 0 ? 'step' : 'false'}"><span class="vg-paso-n">${icon(ic)}</span><span class="vg-paso-t">${t}</span></button></li>`).join('')}</ol>
    ${op.name ? `<p class="vg-op">${icon('trend')}<span>Oportunidad <b>${esc(op.name)}</b>${op.status === 'won' ? ' · <span class="sc sc-ok">Ganada</span>' : ''}${v ? ` · <span class="sc sc-info">Venta registrada el ${esc(vgFecha(v.fecha))}</span>` : ''}</span></p>` : ''}
    <section class="vg-paso-c" data-paso="0">
      <div class="bx-grid">
        <fieldset class="bx"><legend>${icon('user')}Cliente</legend>
          ${fld('nombre', 'Nombre y apellido', c.nombre, {req: true, ph: 'Nombre del cliente'})}
          ${puedeRenombrar ? '<label class="fld"><span><input type="checkbox" name="actualizarNombreContacto" checked> Actualizar el nombre en la ficha del contacto</span><small class="vg-ayuda">Desmarca esta opción si los datos de la venta son de un titular o representante distinto.</small></label>' : ''}
          <div class="bx-row">${fld('documento', 'Cédula o RIF', c.documento, {ph: 'V-12345678', max: 40})}${fld('telefono', 'Teléfono', c.telefono, {ph: '+58 414 0000000', max: 40, modo: 'tel'})}</div>
          ${fld('correo', 'Correo', c.correo, {type: 'email', ph: 'nombre@correo.com', max: 254, modo: 'email'})}
        </fieldset>
        <fieldset class="bx"><legend>${icon('home')}Dirección y empresa</legend>
          ${fld('direccion', 'Dirección', c.direccion, {max: 254, ph: 'Calle, ciudad'})}
          ${fld('empresa', 'Empresa', c.empresa, {ph: 'Opcional'})}
          <p class="bx-help">${ct.id ? `Datos iniciales de la ficha de <b>${esc(ct.name || 'el contacto')}</b>.` : 'Se guardan en la ficha del contacto.'}</p>
        </fieldset>
      </div>
    </section>
    <section class="vg-paso-c" data-paso="1" hidden>
      <div class="bx-grid">
        <fieldset class="bx"><legend>${icon('wallet')}Producto o servicio</legend>
          ${libre ? `<label class="fld"><span class="fld-l">Producto <span class="req" aria-hidden="true">*</span></span><input name="producto" maxlength="190" value="${esc(v.producto || '')}"><small class="fld-h">Esta venta llegó por Excel con el producto escrito. Puedes dejarlo así o enlazarlo a uno del catálogo.</small><small class="vg-err" data-err="productoId"></small></label>
          ${productos.length ? `<label class="fld"><span class="fld-l">Enlazar al catálogo (opcional)</span><select name="productoId"><option value="" selected>No enlazar · dejar «${esc(v.producto || 'el producto escrito')}»</option>${opcionesProd.replace(/ selected/g, '')}</select></label>` : ''}
          <div class="vg-prod" data-prod-info></div>` : productos.length ? `<label class="fld"><span class="fld-l">Producto <span class="req" aria-hidden="true">*</span></span><select name="productoId" required>${opcionesProd}</select><small class="vg-err" data-err="productoId"></small></label>
          <div class="vg-prod" data-prod-info></div>` : `<p class="empty"><b>Tu catálogo está vacío</b>Crea el producto en Productos y servicios y vuelve a abrir esta venta.${typeof esAdmin === 'function' && esAdmin() ? `<br><a class="btn btn-sm" href="${href('/productos')}">${icon('plus')}Ir a Productos</a>` : ''}</p>`}
          <div class="pfl-ops pfl-1 vg-cobros" role="radiogroup" aria-label="Sistema de cobro">${cobroOp('recurrente')}${cobroOp('unico')}${cobroOp('venta')}</div>
        </fieldset>
        <fieldset class="bx"><legend>${icon('coins')}Monto y cobro</legend>
          <div class="bx-row">${fld('monto', 'Monto', ini.monto !== '' && ini.monto != null ? NF.format(Number(ini.monto)) : '', {req: true, ph: '0,00', modo: 'decimal', max: 16, ayuda: '<span data-monto-ayuda></span>'})}
            <label class="fld">Moneda<select name="moneda">${['USD', 'VES', 'EUR'].map(m => `<option ${m === ini.moneda ? 'selected' : ''}>${m}</option>`).join('')}</select></label></div>
          ${valorOp && !ctx.sinOportunidad ? `<p class="vg-mini">Valor de la oportunidad: <b>${esc(vgMonto(valorOp, ini.moneda))}</b> <button type="button" class="lnk-btn" data-usar-valor>Usar este valor</button></p>` : ''}
          <div class="bx-row" data-si="periodo"><label class="fld">Frecuencia<select name="frecuencia">${VG_FREC.map(([id, t]) => `<option value="${id}" ${(ini.frecuencia || 'mensual') === id ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
            ${fld('cuotas', '<span data-cuotas-l>Número de cobros</span>', ini.cuotas ?? '', {modo: 'numeric', max: 3, ph: 'Vacío = sin fin'})}</div>
          <div class="bx-row" data-si="venta">${fld('cantidad', 'Cantidad', ini.cantidad || 1, {modo: 'numeric', max: 6})}<span class="vg-stock" data-stock></span></div>
          <div class="bx-row">${fld('fechaInicio', 'Fecha de inicio', ini.fechaInicio, {req: true, type: 'date', max: 10})}${fld('diaCobro', 'Día de cobro', ini.diaCobro ?? '', {modo: 'numeric', max: 2, ph: '1 a 28', ayuda: perfil.diaCobro ? `El de la subcuenta es el ${esc(perfil.diaCobro)}.` : ''})}</div>
          <p class="prod-eq vg-eq" data-eq role="status"></p>
        </fieldset>
      </div>
    </section>
    <section class="vg-paso-c" data-paso="2" hidden>
      <div class="bx-grid">
        <fieldset class="bx"><legend>${icon('team')}Vendedor y notas</legend>
          <div class="bx-row"><label class="fld">Vendedor<select name="vendedorId" ${ctx.puedeCambiarVendedor ? '' : 'disabled'}>${sinVend ? `<option value="" selected>${esc(v.vendedor || 'Sin vendedor')} · como vino del Excel</option>` : ''}${vendedores.map(u => `<option value="${esc(u.id)}" ${String(u.id) === String(ini.vendedorId) ? 'selected' : ''}>${esc(u.name)}</option>`).join('') || '<option value="">Tú</option>'}</select>${ctx.puedeCambiarVendedor ? '' : '<small class="vg-ayuda">Es quien tiene la oportunidad.</small>'}</label>
            ${fld('fecha', 'Fecha de la venta', ini.fecha || vgHoy(), {type: 'date', max: 10, req: true})}</div>
          <label class="fld">Notas<textarea name="notas" rows="3" maxlength="2000" placeholder="Acuerdos, condiciones especiales, cómo pagará…">${esc(ini.notas || '')}</textarea></label>
          ${conObservacionesConvenio ? `<label class="fld">Observación para el convenio<textarea name="observacionesConvenio" rows="3" maxlength="500" placeholder="Opcional. Aparece en el PDF del convenio.">${esc(ini.observacionesConvenio || '')}</textarea></label>` : ''}
        </fieldset>
        <fieldset class="bx"><legend>${icon('split')}Campos de la venta</legend>
          ${campos.length ? `<div class="vg-campos">${campos.map(x => vgCampoHtml(x, cf[x.clave])).join('')}</div>` : `<p class="bx-help">Esta subcuenta no tiene campos propios para ventas.${typeof esAdmin === 'function' && esAdmin() ? ' Puedes crearlos en Ajustes → Campos.' : ''}</p>`}
        </fieldset>
      </div>
    </section>
    <section class="vg-paso-c" data-paso="3" hidden><div data-resumen></div></section>
    <p class="fld-err" role="alert"></p>
    <div class="bx-foot"><p class="bx-help" data-pie>${nueva ? 'Si lo dejas para después, la oportunidad sigue ganada y te queda una tarea para completarla.' : 'Los cobros ya pagados se conservan.'}</p>
      <div class="acts"><button class="btn" type="button" data-close>${nueva ? 'Completar después' : 'Cancelar'}</button><button class="btn" type="button" data-atras hidden>Atrás</button><button class="btn btn-cta" type="button" data-siguiente>Siguiente</button><button class="btn btn-cta" type="submit" data-guardar hidden>${ventaId ? 'Guardar cambios' : 'Registrar venta'}</button></div></div>
  </form>`;
  s.querySelector('.vg-cargando').outerHTML = html;
  const f = s.querySelector('form'), err = s.querySelector('.fld-err');
  if (borr) for (const [k, val] of Object.entries(borr)) { const el = f.elements.namedItem(k); if (!el) continue; if (el instanceof RadioNodeList) { [...el].forEach(r => { r.checked = r.value === val; }); } else if (el.type === 'checkbox') el.checked = !!val; else el.value = val; }
  let paso = 0;
  const extra = nueva && (desdeGanar || (VG.desdeGanar && Date.now() - VG.desdeGanar < 20000)) ? 1 : 0; VG.desdeGanar = 0;
  const cuenta = n => { const c = f.querySelector('[data-vg-cuenta]'); if (c) c.innerHTML = vgCuenta(n + 1 + extra, 4 + extra); };
  const val = n => String(f.elements.namedItem(n)?.value ?? '').trim();
  const cobro = () => f.querySelector('[name=cobro]:checked')?.value || 'recurrente';
  const prod = () => productos.find(p => p.id === val('productoId'));
  const leerMonto = t => { const r = agenciaLeerMonto(t); return r === null ? null : Number(r); };
  const cuotasN = () => { const q = val('cuotas'); return q === '' ? null : Number(q); };
  const ponErr = (name, msg) => { const e = f.querySelector(`[data-err="${name}"]`); if (e) e.textContent = msg || ''; f.elements.namedItem(name)?.setAttribute?.('aria-invalid', msg ? 'true' : 'false'); return !msg; };
  // Validación por campo (se muestra en vivo después del primer toque).
  const REGLAS = {
    nombre: () => val('nombre').length < 3 ? 'Escribe el nombre del cliente.' : '',
    documento: () => val('documento') && !/^[A-Za-z0-9 ./-]{3,40}$/.test(val('documento')) ? 'Usa letras, números, punto o guion. Ej.: V-12345678.' : '',
    correo: () => val('correo') && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('correo')) ? 'Revisa el correo.' : '',
    telefono: () => val('telefono') && !/^[0-9+() .-]{7,40}$/.test(val('telefono')) ? 'Revisa el teléfono: solo números, espacios, +, guion y paréntesis.' : '',
    productoId: () => libre ? (!prod() && val('producto').length < 2 ? 'Escribe el producto o elige uno del catálogo.' : '') : !prod() ? 'Elige un producto del catálogo.' : '',
    monto: () => { const m = leerMonto(val('monto')); return !val('monto') || m === null || !(m > 0) ? 'Escribe un monto mayor que cero. Usa coma para los decimales.' : ''; },
    cuotas: () => { const c = cobro(), q = val('cuotas'); if (c === 'venta') return ''; if (c === 'unico' && q === '') return ''; return q !== '' && !(/^\d{1,3}$/.test(q) && +q >= 1 && +q <= (c === 'unico' ? 120 : 600)) ? `Debe ser un número entero entre 1 y ${c === 'unico' ? 120 : 600}.` : ''; },
    cantidad: () => { if (cobro() !== 'venta') return ''; const q = val('cantidad'); if (!/^\d{1,6}$/.test(q) || +q < 1) return 'La cantidad debe ser 1 o más.'; const p = prod(); return p && p.cobro === 'venta' && p.stock != null && +q > Number(p.stock) + (v && v.productoId === p.id ? Number(v.cantidad || 0) : 0) ? `Solo quedan ${p.stock} en existencia.` : ''; },
    fechaInicio: () => !/^\d{4}-\d{2}-\d{2}$/.test(val('fechaInicio')) ? 'Elige la fecha de inicio.' : val('fechaInicio') < VENTAS_DESDE ? 'Las ventas se registran desde el 1 de enero de 2026.' : '',
    diaCobro: () => val('diaCobro') && !(/^\d{1,2}$/.test(val('diaCobro')) && +val('diaCobro') >= 1 && +val('diaCobro') <= 28) ? 'El día de cobro va del 1 al 28.' : '',
    fecha: () => !/^\d{4}-\d{2}-\d{2}$/.test(val('fecha')) ? 'Elige la fecha de la venta.' : val('fecha') > vgHoy() ? 'La fecha de la venta no puede ser futura.' : '',
  };
  for (const x of campos) if (x.requerido) REGLAS['cf__' + x.clave] = () => { const el = f.elements.namedItem('cf__' + x.clave); return el && el.type !== 'checkbox' && !String(el.value).trim() ? `Completa ${x.nombre}.` : ''; };
  const PASO_CAMPOS = [['nombre', 'documento', 'correo', 'telefono'], ['productoId', 'monto', 'cuotas', 'cantidad', 'fechaInicio', 'diaCobro'], ['fecha', ...campos.filter(x => x.requerido).map(x => 'cf__' + x.clave)], []];
  const tocados = new Set();
  const validar = (lista, mostrar = true) => { let ok = true; for (const n of lista) { const m = REGLAS[n]?.() || ''; if (m) ok = false; if (mostrar || tocados.has(n)) ponErr(n, m); } return ok; };
  const plan = () => { const m = leerMonto(val('monto')) || 0, c = cobro(); return vgPlan(c, m, c === 'venta' ? '' : val('frecuencia'), c === 'recurrente' ? (cuotasN() ?? 12) : c === 'unico' ? (cuotasN() || 1) : 1, val('fechaInicio'), val('diaCobro') ? +val('diaCobro') : null); };
  const sync = () => {
    const c = cobro(), p = prod(), mon = val('moneda'), q = cuotasN();
    f.querySelectorAll('[data-si]').forEach(x => { x.hidden = x.dataset.si === 'venta' ? c !== 'venta' : c === 'venta'; });
    const ql = f.querySelector('[data-cuotas-l]'); if (ql) ql.textContent = c === 'unico' ? 'Cuotas' : 'Número de cobros';
    const qi = f.elements.namedItem('cuotas'); if (qi) qi.placeholder = c === 'unico' ? '1 = de contado' : 'Vacío = sin fin';
    const fr = f.elements.namedItem('frecuencia'); if (fr) fr.closest('label').hidden = c === 'unico' && (q || 1) < 2;
    const info = f.querySelector('[data-prod-info]');
    if (info) info.innerHTML = p ? `<span class="sc ${VG_COBRO[p.cobro]?.[1] || 'sc-gray'}">${esc(VG_COBRO[p.cobro]?.[0] || p.cobro)}</span><span>${esc(vgMonto(p.precio, p.moneda))}${p.cobro === 'recurrente' ? ' / ' + esc(VG_FREC_CADA[p.frecuencia] || 'mes') : ''}${p.cobro === 'recurrente' && p.duracion ? ` · ${esc(p.duracion)} cobros` : ''}</span>${p.cobro === 'venta' && p.stock != null ? `<span class="${p.stock < 1 ? 'vg-bad' : ''}">Existencia: ${esc(p.stock)}</span>` : ''}${p.descripcion ? `<small>${esc(p.descripcion)}</small>` : ''}` : '';
    const st = f.querySelector('[data-stock]'); if (st) st.textContent = p && p.cobro === 'venta' && p.stock != null ? `Quedan ${p.stock}` : 'Sin control de existencia';
    const ma = f.querySelector('[data-monto-ayuda]'); if (ma) ma.textContent = c === 'recurrente' ? `Lo que paga cada ${VG_FREC_CADA[val('frecuencia')] || 'mes'}.` : c === 'unico' ? 'El total; si hay cuotas, se reparte.' : 'El total de la venta.';
    const pl = plan(), eq = f.querySelector('[data-eq]'), m = leerMonto(val('monto'));
    if (eq) eq.textContent = !(m > 0) ? 'Escribe el monto para ver el plan de cobros.' : !pl.length ? 'Elige la fecha de inicio.'
      : c === 'recurrente' ? (q ? `${q} cobros de ${vgMonto(m, mon)} · total ${vgMonto(m * q, mon)} · el último el ${vgFecha(pl[pl.length - 1].fecha)}.` : `Cobro ${(VG_FREC.find(x => x[0] === val('frecuencia'))?.[1] || '').toLowerCase()} de ${vgMonto(m, mon)} sin fecha de fin · primero el ${vgFecha(pl[0].fecha)}.`)
      : c === 'unico' ? (pl.length > 1 ? `${pl.length} cuotas de ${vgMonto(pl[0].monto, mon)} · total ${vgMonto(m, mon)}.` : `Un solo pago de ${vgMonto(m, mon)} el ${vgFecha(pl[0].fecha)}.`)
      : `Se cobra ${vgMonto(m, mon)} el ${vgFecha(pl[0].fecha)}.`;
  };
  const resumen = () => {
    const c = cobro(), p = prod(), pl = plan(), mon = val('moneda'), m = leerMonto(val('monto')) || 0, q = cuotasN();
    const vend = vendedores.find(u => String(u.id) === val('vendedorId'))?.name || (sinVend ? v.vendedor || 'Sin vendedor' : 'Tú');
    const tareasN = 1 + Math.max(1, pl.filter(x => x.fecha <= new Date(Date.now() + 31 * 864e5).toISOString().slice(0, 10)).length);
    const cambios = [['nombre', 'name', 'nombre'], ['correo', 'email', 'correo'], ['telefono', 'phone', 'teléfono'], ['documento', 'documento', 'documento'], ['direccion', 'address1', 'dirección'], ['empresa', 'companyName', 'empresa']].filter(([k, ck]) => val(k) && val(k) !== String(ct[ck] || '')).map(x => x[2]);
    const actualizaFicha = f.elements.actualizarNombreContacto?.checked;
    const cambiosFicha = ctx.enCuenta ? [
      ...(actualizaFicha && cambios.includes('nombre') ? ['nombre'] : []),
      ...(actualizaFicha !== false && !ventaId ? [['correo', 'email'], ['teléfono', 'phone']].filter(([k, ck]) => cambios.includes(k) && !ct[ck]).map(([k]) => k) : []),
    ] : cambios;
    const stock = p && c === 'venta' && p.stock != null ? `${p.stock} → ${Math.max(0, p.stock - (+val('cantidad') || 1) + (v && v.productoId === p.id && v.cobro === 'venta' ? Number(v.cantidad || 0) : 0))}` : '';
    const item = (ic, t, d) => `<li><span class="vg-r-ic" aria-hidden="true">${icon(ic)}</span><div><b>${t}</b><small>${d}</small></div></li>`;
    return `<div class="vg-resumen">
      <div class="vg-r-total"><span>${esc(p?.nombre || (libre ? val('producto') : '') || 'Producto')}</span><strong>${esc(vgMonto(m, mon))}${c === 'recurrente' ? `<small> / ${esc(VG_FREC_CADA[val('frecuencia')] || 'mes')}</small>` : ''}</strong><span class="sc ${VG_COBRO[c][1]}">${VG_COBRO[c][0]}</span><small>${esc(val('nombre'))} · vende ${esc(vend)}</small></div>
      <div><p class="vg-r-l">Al ${ventaId ? 'guardar' : 'registrar'} se ${ventaId ? 'actualiza' : 'crea'}:</p><ul class="vg-r-lista">
        ${item('receipt', ventaId ? 'La venta' : 'Una venta en Ventas registradas', `${pl.length}${c === 'recurrente' && !q ? '+' : ''} ${pl.length === 1 ? 'cobro' : 'cobros'} · ${c === 'recurrente' && !q ? 'sin fecha de fin' : 'total ' + esc(vgMonto(pl.reduce((t, x) => t + x.monto, 0), mon))}`)}
        ${item('trend', 'La oportunidad', `Queda ganada con valor ${esc(vgMonto(m, mon))} y la marca "Venta registrada".`)}
        ${(!ctx.enCuenta || cambiosFicha.length) ? item('user', 'Ficha del contacto', cambiosFicha.length ? `Se actualiza ${esc(cambiosFicha.join(', '))}.` : 'Lleva la etiqueta "cliente" y los campos de la venta.') : ''}
        ${ventaId ? '' : item('check', 'Tareas de seguimiento', `${tareasN}: dar la bienvenida y ${tareasN - 1 === 1 ? 'el primer cobro' : `los ${tareasN - 1} cobros del próximo mes`}, para ${esc(vend)}.`)}
        ${stock ? item('wallet', 'Existencia del producto', esc(stock)) : ''}
      </ul></div>
      <div class="vg-r-plan"><p class="vg-r-l">Plan de cobros</p><div class="tw"><table><thead><tr><th>N.º</th><th>Fecha</th><th class="n">Monto</th></tr></thead><tbody>${pl.slice(0, 6).map(x => `<tr><td>${x.n}</td><td>${esc(vgFecha(x.fecha))}</td><td class="n">${esc(vgMonto(x.monto, mon))}</td></tr>`).join('')}</tbody></table></div>${pl.length > 6 ? `<small class="vg-ayuda">Y ${pl.length - 6} cobros más.</small>` : ''}</div>
    </div>`;
  };
  const ir = n => {
    if (n > paso && !validar(PASO_CAMPOS[paso])) { err.textContent = 'Revisa los campos marcados antes de seguir.'; return; }
    if (n === 3) for (let i = 0; i < 3; i++) if (!validar(PASO_CAMPOS[i])) { paso = i; err.textContent = 'Falta revisar algo en este paso.'; return ir(i); }
    err.textContent = ''; paso = n;
    f.querySelectorAll('[data-paso]').forEach(x => { x.hidden = +x.dataset.paso !== n; }); cuenta(n);
    f.querySelectorAll('[data-ir]').forEach(b => { const i = +b.dataset.ir; b.classList.toggle('is-on', i === n); b.classList.toggle('is-done', i < n); b.setAttribute('aria-current', i === n ? 'step' : 'false'); });
    f.querySelector('[data-atras]').hidden = n === 0; f.querySelector('[data-siguiente]').hidden = n === 3; f.querySelector('[data-guardar]').hidden = n !== 3;
    if (n === 3) f.querySelector('[data-resumen]').innerHTML = resumen();
    (f.querySelector(`[data-paso="${n}"] input:not([type=radio]):not([disabled]), [data-paso="${n}"] select`) || f.querySelector('[data-guardar]:not([hidden])'))?.focus({preventScroll: true});
    f.querySelector(`[data-paso="${n}"]`)?.scrollIntoView?.({block: 'nearest'});
  };
  f.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => ir(+b.dataset.ir));
  f.querySelector('[data-siguiente]').onclick = () => ir(paso + 1);
  f.querySelector('[data-atras]').onclick = () => ir(paso - 1);
  f.querySelector('[data-usar-valor]')?.addEventListener('click', () => { f.elements.namedItem('monto').value = NF.format(valorOp); sync(); validar(['monto']); });
  f.elements.namedItem('productoId')?.addEventListener('change', () => {
    const p = prod(); if (!p) return;
    f.elements.namedItem('monto').value = NF.format(Number(p.precio) * (p.cobro === 'venta' ? (+val('cantidad') || 1) : 1));
    f.elements.namedItem('moneda').value = p.moneda || 'USD';
    f.querySelectorAll('[name=cobro]').forEach(r => { r.checked = r.value === p.cobro; });
    if (p.frecuencia) f.elements.namedItem('frecuencia').value = p.frecuencia;
    f.elements.namedItem('cuotas').value = p.cobro === 'recurrente' ? (p.duracion || '') : 1;
  });
  f.addEventListener('input', e => { if (e.target.name) tocados.add(e.target.name); sync(); validar([...tocados], false); });
  f.addEventListener('change', e => { if (e.target.name) tocados.add(e.target.name); sync(); validar([...tocados], false); });
  cuenta(0); // 2.38.6
  f.addEventListener('focusout', e => { const n = e.target.name; if (n && REGLAS[n]) { tocados.add(n); validar([n]); } });
  // Enter no envía a mitad del formulario: avanza.
  f.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && paso < 3) { e.preventDefault(); ir(paso + 1); } });
  // Borrador en memoria por si la persona cierra y vuelve.
  const guardarBorrador = () => { if (v) return; const o = {}; for (const el of f.elements) if (el.name) o[el.name] = el.type === 'checkbox' ? el.checked : el.type === 'radio' ? (el.checked ? el.value : o[el.name]) : el.value; VG.borrador[op.id] = o; };
  f.addEventListener('input', guardarBorrador); f.addEventListener('change', guardarBorrador);
  sync();
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = '';
    if (paso !== 3) { ir(paso + 1); return; }
    for (let i = 0; i < 3; i++) if (!validar(PASO_CAMPOS[i])) { ir(i); err.textContent = 'Falta revisar algo en este paso.'; return; }
    const c = cobro();
    const body = {
      oportunidadId: op.id, contactoId: ct.id || op.contactId || '',
      cliente: {nombre: val('nombre'), documento: val('documento'), correo: val('correo'), telefono: val('telefono'), direccion: val('direccion'), empresa: val('empresa')},
      productoId: val('productoId'), ...(libre ? {producto: val('producto')} : {}), cobro: c, monto: leerMonto(val('monto')), moneda: val('moneda'),
      frecuencia: c === 'venta' ? null : val('frecuencia'), cuotas: c === 'venta' ? 1 : (c === 'unico' ? (cuotasN() || 1) : cuotasN()),
      cantidad: c === 'venta' ? +val('cantidad') || 1 : 1, fechaInicio: val('fechaInicio'), diaCobro: val('diaCobro') ? +val('diaCobro') : null,
      vendedorId: val('vendedorId') ? +val('vendedorId') || val('vendedorId') : null, ...(sinVend && !val('vendedorId') ? {vendedor: v.vendedor || ''} : {}), fecha: val('fecha'), notas: val('notas'),
      customFields: campos.map(x => { const el = f.elements.namedItem('cf__' + x.clave); return {clave: x.clave, nombre: x.nombre, valor: el ? (el.type === 'checkbox' ? (el.checked ? 'Sí' : 'No') : String(el.value).trim()) : ''}; }),
    };
    if (puedeRenombrar) {
      const actualizar = f.elements.actualizarNombreContacto.checked;
      if (!actualizar || body.cliente.nombre !== String(ct.name || c.nombre || '').trim()) body.actualizarNombreContacto = actualizar;
    }
    if (conObservacionesConvenio) body.observacionesConvenio = val('observacionesConvenio');
    if (ventaId) { body.id = ventaId; body.version = v?.version; }
    const b = f.querySelector('[data-guardar]'); busy(b, true, ventaId ? 'Guardando…' : 'Registrando…');
    try {
      const r = await agoraApi('workspace/ventas', {method: ventaId ? 'PUT' : 'POST', body});
      alGuardar(); delete VG.borrador[op.id]; vgInvalidar();
      closeModal();
      toast(r.aviso || (ventaId ? 'Venta actualizada.' : `Venta registrada: ${vgMonto(r.venta.monto, r.venta.moneda)}.${r.contactoActualizado ? ' Nombre actualizado en la ficha.' : ''}`));
      // Para los indicadores (KPI) y cualquier módulo que quiera refrescarse.
      window.dispatchEvent?.(new CustomEvent('agora:venta-ganada', {detail: r.venta}));
      if (r.contactoActualizado) {
        window.dispatchEvent(new CustomEvent('agora:venta-contacto-actualizado', {detail: {contact: r.contactoActualizado, connectionId: String(ESPACIO?.id || '')}}));
      }
      if (!ventaId) convenioDesdeVenta(body, r.venta); // 2.36.0
      window.dispatchEvent?.(new Event('agora:opportunity-edited'));
      vgRefrescar();
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
/** La persona cerró el formulario sin guardar: la oportunidad queda ganada y "venta por completar". */
async function vgPendiente(op) {
  if (!op?.id) return;
  try {
    await agoraApi('workspace/ventas/pendiente', {method: 'POST', body: {oportunidadId: op.id}});
    vgInvalidar(); VG.avisoOculto = false;
    toast('La venta quedó por completar. Te dejamos una tarea para terminarla.');
    vgRefrescar();
  } catch { /* si falla, la oportunidad igual quedó ganada; el aviso se recalcula luego */ }
}
function vgRefrescar() {
  if (typeof R === 'undefined' || !R) return;
  if (['tc_ventas', 'tareas', 'tc_facturas', 'centro'].includes(R.view)) { if (R.view === 'tareas') { cargarTareas(true).then(() => repaint()).catch(() => {}); } else vgCargar(true).then(() => repaint()).catch(() => repaint()); }
  else vgVigilar(true);
}

/* ---------- Ver un documento: resumen, imprimir y acciones según su estado y el rol ---------- */
async function fcVer(uid) {
  let d; try { d = await agoraApi('workspace/facturas/doc?uid=' + encodeURIComponent(uid)); } catch (x) { toast(x.message || 'No se pudo abrir el documento.'); return; }
  const pu = FC.res?.puede || {}, m = d.moneda, t = d.totales || {};
  const lineas = (d.lineas || []).map(l => `<tr><td class="wrap">${esc(l.descripcion)}</td><td class="n">${esc(NF.format(l.cantidad).replace(/,00$/, ''))}</td><td class="n">${esc(fcMon(l.precio, m))}</td><td>${esc(FC_IMP.find(x => x[0] === l.impuesto)?.[1] || l.impuesto)}</td><td class="n">${esc(fcMon(l.total, m))}</td></tr>`).join('');
  const totRow = (k, v) => v ? `<div><span>${k}</span><b>${esc(fcMon(v, m))}</b></div>` : '';
  const acts = [];
  if (d.estado === 'BORRADOR') {
    if (pu.emitir) acts.push(`<button class="btn btn-cta" type="button" data-a="emitir">${icon('check')}Emitir</button>`, `<button class="btn" type="button" data-a="editar">${icon('edit')}Editar</button>`, `<button class="btn" type="button" data-a="borrar">Borrar borrador</button>`);
  } else {
    acts.push(`<button class="btn" type="button" data-a="imprimir">${icon('download')}Imprimir o guardar PDF</button>`);
    if (d.estado !== 'BORRADOR' && pu.emitir) acts.push(`<button class="btn" type="button" data-a="correo">${icon('mail')}Enviar por correo</button>`); // 2.20.0
    if (d.estado === 'EMITIDA' && d.tipo === 'FAC') acts.push(`<button class="btn" type="button" data-a="copia">${icon('download')}Copia</button>`);
    if (d.control_pendiente && pu.emitir) acts.push(`<button class="btn btn-tint" type="button" data-a="control">${icon('edit')}Registrar número de control</button>`);
    if (d.estado === 'EMITIDA' && d.tipo === 'FAC' && pu.anular) acts.push(`<button class="btn" type="button" data-a="NC">Nota de crédito</button>`, `<button class="btn" type="button" data-a="ND">Nota de débito</button>`);
    if (d.estado === 'EMITIDA' && pu.anular) acts.push(`<button class="btn fc-peligro" type="button" data-a="anular">Anular</button>`);
  }
  const s = openModal(modalHead(`${esc(FC_TIPO[d.tipo]?.[0] || 'Documento')} ${d.numero_texto ? 'N.° ' + esc(d.numero_texto) : '(borrador)'}`, `${esc(d.cliente?.nombre || '')}${d.cliente?.rif ? ' · ' + esc(d.cliente.rif) : ''}`) + `<div class="fc-ver">
    <div class="fc-ver-est">${fcEstado(d)}${d.control ? `<span>Control <b>${esc(d.control)}</b></span>` : ''}${d.fecha ? `<span>Emitida el <b>${esc(fcFecha(d.fecha))}</b></span>` : ''}${d.tasa_bcv ? `<span>Tasa BCV <b>${esc(NF.format(d.tasa_bcv))}</b></span>` : ''}${d.vence ? `<span>Vence <b>${esc(fcFecha(d.vence))}${d.vence_hora ? ' · ' + esc(d.vence_hora) : ''}</b></span>` : ''}${d.referencia ? `<span>Precios en ${d.referencia.moneda === 'EUR' ? '€' : 'US$'} · ${esc(d.referencia.nombre || '')} <b>${esc(NF.format(d.referencia.tasa))}</b></span>` : ''}${d.afecta ? `<span>Afecta la factura <b>${esc(d.afecta.numero)}</b></span>` : ''}</div>
    ${d.estado === 'ANULADA' ? `<p class="fc-aviso is-warn">${icon('warn')}<span>Anulada${d.motivo_anulacion ? ': ' + esc(d.motivo_anulacion) : ''}.</span></p>` : ''}
    <div class="tw"><table data-xt-vivo><thead><tr><th>Descripción</th><th class="n">Cant.</th><th class="n">Precio</th><th>Impuesto</th><th class="n">Total</th></tr></thead><tbody>${lineas}</tbody></table></div>
    <div class="fc-tot">${totRow('Subtotal', t.subtotal)}${totRow('IVA general', t.iva_general)}${totRow('IVA reducido', t.iva_reducido)}${totRow('IVA lujo', t.iva_lujo)}${totRow('IGTF', t.igtf)}<div class="is-total"><span>Total</span><b>${esc(fcMon(t.total_con_igtf ?? t.total, m))}</b></div>${t.total_bs != null && m !== 'VES' ? `<div><span>Equivalente en Bs</span><b>${esc(fcMon(t.total_bs, 'VES'))}</b></div>` : ''}</div>
    ${(d.notas_emitidas || []).length ? `<p class="fc-ayuda">Notas sobre esta factura: ${d.notas_emitidas.map(n => `${esc(FC_TIPO[n.tipo]?.[0])} ${esc(n.numero || '')} (${esc(fcMon(n.total, m))})`).join(' · ')}</p>` : ''}
    <div class="form-ft fc-acts">${acts.join('')}</div></div>`, {wide: true});
  const recargar = async (msg, abrir = d.uid) => { await fcCargar(true); closeModal(true); repaint(); if (msg) toast(msg); if (abrir) fcVer(abrir); };
  s.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
    const a = b.dataset.a;
    try {
      if (a === 'editar') { closeModal(true); fcEditar(d); return; }
      if (a === 'imprimir' || a === 'copia') { fcImprimir(d.uid, a === 'copia'); return; }
      if (a === 'emitir') { busy(b, true, 'Emitiendo…'); const e = await agoraApi('workspace/facturas/emitir', {method: 'POST', body: {uid: d.uid}}); await recargar(`${FC_TIPO[e.tipo]?.[0]} N.° ${e.numero_texto} emitida.`); return; }
      if (a === 'borrar') { if (!confirm('¿Borrar este borrador? No gasta número.')) return; await agoraApi('workspace/facturas/doc?uid=' + encodeURIComponent(d.uid), {method: 'DELETE'}); await recargar('Borrador borrado.', null); return; }
      if (a === 'control') { closeModal(true); fcControl(d); return; }
      if (a === 'correo') { closeModal(true); fcCorreo(d); return; }
      if (a === 'anular' || a === 'NC' || a === 'ND') { closeModal(true); fcCorregir(d, a); return; }
    } catch (x) { busy(b, false); toast(x.message || 'No se pudo completar.'); }
  });
}
/* 2.20.0 · Enviar la factura por correo: el cliente recibe un enlace personal (60 días) para verla, imprimirla o guardarla en PDF.
   Sale desde la propia subcuenta (si no está conectada, por el Correo de Ágora). Abajo, a quién se envió y si ya la abrió. */
async function fcCorreo(d) {
  const nom = `${FC_TIPO[d.tipo]?.[0] || 'Factura'} N.° ${d.numero_texto || ''}`;
  const s = openModal(modalHead('Enviar por correo', esc(nom)) + `<form class="fc-correo">
    <label class="fld">Correo del cliente<input name="correo" type="email" maxlength="190" required value="${esc(d.cliente?.correo || '')}" placeholder="cliente@correo.com"></label>
    <p class="src">Le llega un enlace personal para ver la factura, imprimirla o guardarla en PDF. Vence en 60 días.</p>
    <p class="fld-err" role="alert"></p><div class="fc-envios"></div>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${icon('send')}Enviar</button></div></form>`);
  const f = s.querySelector('form'), err = s.querySelector('.fld-err'), box = s.querySelector('.fc-envios');
  const fecha = iso => new Date(iso).toLocaleString('es-VE', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});
  const envios = async () => { try { const r = await agoraApi('workspace/facturas/envios?uid=' + encodeURIComponent(d.uid)); box.innerHTML = r.items.length ? `<p class="pz-l">Envíos anteriores</p><ul class="fc-env-l">${r.items.map(x => `<li><b>${esc(x.correo)}</b><span>${esc(fecha(x.fecha))}</span><span class="sc ${x.visto ? 'sc-ok' : 'sc-gray'}">${x.visto ? `Abierta ${esc(fecha(x.visto))}` : 'Sin abrir'}</span></li>`).join('')}</ul>` : ''; } catch {} };
  envios();
  f.onsubmit = async e => {
    e.preventDefault(); const b = f.querySelector('[type=submit]'); busy(b, true, 'Enviando…'); err.textContent = '';
    try {
      const r = await agoraApi('workspace/facturas/enviar', {method: 'POST', body: {uid: d.uid, correo: f.correo.value.trim()}});
      busy(b, false);
      if (r.enviado) { closeModal(); toast(`${nom} enviada a ${r.correo}.`); return; }
      err.textContent = r.message;
      box.insertAdjacentHTML('afterbegin', `<div class="secret link"><small>Enlace para el cliente</small><code>${esc(r.enlace)}</code><div class="row"><button class="btn btn-sm btn-tint" type="button" data-copy="${esc(r.enlace)}">${icon('split')}Copiar enlace</button></div></div>`);
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
async function fcImprimir(uid, copia) {
  let h; try { h = (await agoraApi(`workspace/facturas/ver?uid=${encodeURIComponent(uid)}${copia ? '&copia=1' : ''}`)).html; } catch (x) { toast(x.message || 'No se pudo preparar la impresión.'); return; }
  const s = openModal(modalHead(copia ? 'Copia' : 'Imprimir', 'Usa «Imprimir» y elige «Guardar como PDF» para tener el archivo.') + `<div class="fc-print"><iframe title="Documento" sandbox="allow-same-origin allow-modals"></iframe></div><div class="form-ft"><button type="button" class="btn" data-close>Cerrar</button><button type="button" class="btn btn-cta" data-print>${icon('download')}Imprimir</button></div>`, {wide: true});
  const fr = s.querySelector('iframe'); fr.srcdoc = h;
  s.querySelector('[data-print]').onclick = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch { toast('Tu navegador no dejó imprimir desde aquí.'); } };
}
function fcControl(d) {
  const s = openModal(modalHead('Número de control', `Factura N.° ${esc(d.numero_texto)}. Escribe el número que asignó la imprenta digital. Una vez registrado no se cambia.`) + `<form class="form" novalidate>
    <label class="fld">Número de control<input name="control" placeholder="00-00000123" maxlength="12" autocomplete="off"></label>
    <label class="fld">Fecha y hora de asignación (opcional)<input name="asignado" type="datetime-local"></label>
    <p class="fld-err" role="alert"></p><div class="form-ft"><button type="button" class="btn" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Registrar</button></div></form>`);
  const f = s.querySelector('form');
  f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('[type=submit]'); busy(b, true, 'Registrando…');
    try { await agoraApi('workspace/facturas/control', {method: 'POST', body: {uid: d.uid, control: f.control.value, asignado: f.asignado.value ? f.asignado.value.replace('T', ' ') + ':00' : ''}}); await fcCargar(true); closeModal(); repaint(); toast('Número de control registrado.'); }
    catch (x) { busy(b, false); f.querySelector('.fld-err').textContent = x.message; } };
}
/** Anular, o corregir con nota de crédito o débito: siempre con motivo escrito (queda en la auditoría). */
function fcCorregir(d, a) {
  const titulo = a === 'anular' ? 'Anular el documento' : a === 'NC' ? 'Nota de crédito' : 'Nota de débito';
  const ayuda = a === 'anular' ? 'El documento conserva su número y queda marcado como anulado. Esto no se deshace.' : a === 'NC' ? 'Descuenta de la factura (devoluciones, descuentos, errores a favor del cliente).' : 'Suma a la factura (intereses, recargos, diferencias).';
  const s = openModal(modalHead(titulo, `${esc(FC_TIPO[d.tipo]?.[0])} N.° ${esc(d.numero_texto)} · ${esc(ayuda)}`) + `<form class="form ag-cobros-form" novalidate>
    ${a !== 'anular' ? `<div class="fc-fila3"><label class="fld fc-cli-n">Concepto<input name="desc" maxlength="500" value="${a === 'NC' ? 'Ajuste a la factura ' : 'Recargo sobre la factura '}${esc(d.numero_texto)}"></label><label class="fld">Monto (${esc(d.moneda)})<input name="monto" inputmode="decimal" placeholder="0,00"></label><label class="fld">Impuesto<select name="imp">${FC_IMP.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label></div>` : ''}
    <label class="fld">Motivo<textarea name="motivo" rows="2" maxlength="400" placeholder="Explica por qué. Queda en la auditoría."></textarea></label>
    <p class="fld-err" role="alert"></p><div class="form-ft"><button type="button" class="btn" data-close>Cancelar</button><button class="btn ${a === 'anular' ? 'fc-peligro' : 'btn-cta'}" type="submit">${a === 'anular' ? 'Anular' : 'Emitir la nota'}</button></div></form>`);
  const f = s.querySelector('form'), err = s.querySelector('.fld-err');
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = '';
    if (f.motivo.value.trim().length < 5) { err.textContent = 'Escribe el motivo (al menos 5 caracteres).'; f.motivo.focus(); return; }
    const b = f.querySelector('[type=submit]');
    try {
      let r;
      if (a === 'anular') { busy(b, true, 'Anulando…'); r = await agoraApi('workspace/facturas/anular', {method: 'POST', body: {uid: d.uid, motivo: f.motivo.value.trim()}}); }
      else {
        const monto = agenciaLeerMonto(f.monto.value); if (!monto || !(Number(monto) > 0)) { err.textContent = 'Escribe el monto de la nota.'; f.monto.focus(); return; }
        busy(b, true, 'Emitiendo…'); r = await agoraApi('workspace/facturas/nota', {method: 'POST', body: {uid: d.uid, tipo: a, motivo: f.motivo.value.trim(), lineas: [{descripcion: f.desc.value.trim() || titulo, cantidad: 1, precio: monto, impuesto: f.imp.value}]}});
      }
      await fcCargar(true); closeModal(); repaint();
      toast(a === 'anular' ? 'Documento anulado.' : `${titulo} N.° ${r.numero_texto} emitida.`); fcVer(r.uid);
    } catch (x) { busy(b, false); err.textContent = x.message || 'No se pudo completar.'; }
  };
}

/* =====================================================================================
   Menú de cada columna (el botón ⋮ del encabezado)
   ===================================================================================== */
async function teMenuColumna(ed, th, boton, {ordenar} = {}) {
  try { await teAsegurar(ed); } catch (x) { toast(x.message); return; }
  if (ed.tipo === 'campos' && !th.dataset.teCol) { const n = teNorm(teTituloTh(th)); const c = ed.cols.find(c => teNorm(c.base || '') === n || teNorm(c.titulo) === n); if (c) th.dataset.teCol = c.id; }
  const c = ed.colDeTh(th), i = c ? ed.cols.indexOf(c) : -1, admin = ed.puedeEditar();
  const nombre = teTituloTh(th);
  const op = (k, ic, t, sub = '') => `<button type="button" class="mg-op" data-te-op="${k}">${icon(ic)}<span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`;
  const p = openPop(boton, `<p class="xt-pop-h">${esc(nombre)}</p>
    ${ordenar ? op('asc', 'trend', 'Ordenar de menor a mayor') + op('desc', 'trend', 'Ordenar de mayor a menor') : ''}
    ${admin && c ? `<form class="te-ren" novalidate><label class="fld"><span class="fld-l">Cambiar nombre</span><span class="te-ren-r"><input name="t" maxlength="60" value="${esc(c.titulo)}"><button class="btn btn-sm btn-cta" type="submit">Listo</button></span></label><p class="fld-err" role="alert"></p></form>` : ''}
    ${admin && c && !c.bloqueado ? op('ocultar', 'eye', 'Ocultar columna', 'Vuelve con «Columnas»') : ''}
    ${admin && c && i > 0 ? op('izq', 'chev', 'Mover a la izquierda') : ''}
    ${admin && c && i < ed.cols.length - 1 ? op('der', 'chev', 'Mover a la derecha') : ''}
    ${admin ? op('agregar', 'plus', 'Agregar columna aquí', 'Una columna propia a la derecha') : ''}
    ${admin && c?.propia ? op('quitar', 'trash', 'Quitar columna', 'Sus datos guardados no se borran') : ''}
    ${admin ? op('todas', 'sidebar', 'Todas las columnas…', 'Nombre, orden y columnas visibles') : op('todas', 'sidebar', 'Columnas visibles…')}`, 'xt-pop te-pop', {align: 'left'});
  if (!p) return;
  const guardar = async (cols, msg) => { closePop(); try { await teGuardarCols(ed, cols); toast(msg); teRefrescar(); } catch (x) { toast(x.message); } };
  const f = p.querySelector('.te-ren');
  if (f) f.onsubmit = e => {
    e.preventDefault(); const t = f.t.value.trim().replace(/\s+/g, ' '), er = f.querySelector('.fld-err');
    if (!t) { er.textContent = 'Escribe un nombre.'; return; }
    if (!teNombreLibre(ed.cols, t, c)) { er.textContent = 'Ya hay una columna con ese nombre.'; return; }
    guardar(ed.cols.map(x => x === c ? {...x, titulo: t} : x), `La columna ahora se llama «${t}».`);
  };
  p.addEventListener('click', e => {
    const k = e.target.closest('[data-te-op]')?.dataset.teOp; if (!k) return;
    if (k === 'asc' || k === 'desc') { closePop(); ordenar?.(k === 'asc' ? 1 : -1); return; }
    if (k === 'ocultar') { if (ed.cols.filter(x => x.visible).length <= 1) { toast('Deja al menos una columna visible.'); return; } guardar(ed.cols.map(x => x === c ? {...x, visible: false} : x), `Ocultaste «${c.titulo}». Vuelve a mostrarla desde «Columnas».`); return; }
    if (k === 'izq' || k === 'der') { const cols = [...ed.cols], j = i + (k === 'izq' ? -1 : 1); [cols[i], cols[j]] = [cols[j], cols[i]]; guardar(cols, 'Columna movida.'); return; }
    if (k === 'quitar') { closePop(); confirmModal('Quitar columna', `La columna «${esc(c.titulo)}» deja de mostrarse en la tabla, el Excel y el formulario. Sus datos guardados no se borran.`, 'Quitar', async () => { await teGuardarCols(ed, ed.cols.filter(x => x !== c)); toast('Columna quitada.'); teRefrescar(); }, true); return; }
    if (k === 'agregar') { closePop(); teEditorColumnas(ed, {agregarEn: i >= 0 ? i : ed.cols.length - 1}); return; }
    if (k === 'todas') { closePop(); if (admin) teEditorColumnas(ed, {foco: i >= 0 ? i : null}); else boton.closest('.xt-wrap, .panel, section, #app')?.querySelector('.xt-cols')?.click(); }
  });
  f?.t.focus(); f?.t.select();
}

/* =====================================================================================
   «Agregar manual»: formulario armado con las columnas de la tabla
   ===================================================================================== */
function teInput(c, v) {
  const n = `name="${esc(c.id)}"`, req = c.requerido ? 'required' : '', val = v == null ? '' : v;
  switch (c.tipo) {
    case 'numero': return `<input ${n} ${req} inputmode="decimal" value="${esc(val)}" placeholder="0,00">`;
    case 'fecha': return `<input ${n} ${req} type="date" value="${esc(/^\d{4}-\d{2}-\d{2}$/.test(val) ? val : '')}">`;
    case 'correo': return `<input ${n} ${req} type="email" autocomplete="off" value="${esc(val)}" placeholder="nombre@empresa.com">`;
    case 'telefono': return `<input ${n} ${req} type="tel" value="${esc(val)}" placeholder="+58 414 1234567">`;
    case 'lista': return `<select ${n} ${req}><option value="">Elige…</option>${(c.opciones || []).map(o => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    case 'si_no': return `<select ${n} ${req}><option value="">—</option><option value="Sí" ${val === true || val === 'Sí' ? 'selected' : ''}>Sí</option><option value="No" ${val === false || val === 'No' ? 'selected' : ''}>No</option></select>`;
    default: return String(val).length > 80 ? `<textarea ${n} ${req} rows="3" maxlength="2000">${esc(val)}</textarea>` : `<input ${n} ${req} maxlength="2000" value="${esc(val)}">`;
  }
}
/**
 * Abre el formulario. ed: el editor de la tabla (o uno armado para el encabezado de un módulo de registros).
 * fila: una fila manual para editarla (solo tablas del reporte).
 */
async function teAgregarManual(ed, fila = null) {
  let cols = ed.cols;
  if (ed.tipo === 'campos') { try { const cs = await camposDe(ed.reg); cols = cs.map(c => ({id: c.clave, titulo: c.titulo, tipo: c.tipo, opciones: c.opciones, visible: c.visible, requerido: c.requerido, propia: c.personalizado, ayuda: c.ayuda})); } catch (x) { toast(x.message); return; } }
  const ventaPropia = ed.tipo === 'campos' && ed.reg === 'ventas' && ESPACIO?.permisos?.soloAsignado === true;
  cols = cols.filter(c => c.visible && c.id !== 'id' && (!ventaPropia || c.id !== 'vendedor'));
  if (!cols.length) { toast('Esta tabla no tiene columnas visibles. Muestra alguna desde «Columnas».'); return; }
  const mod = MODS[ed.modulo]?.name || ed.modulo, per = tePeriodo(ed.modulo);
  const mes = per ? new Date(per + '-15').toLocaleDateString('es-VE', {month: 'long', year: 'numeric'}) : '';
  const sub = fila ? 'Cambia los datos de la fila que agregaste a mano.' : ed.tipo === 'campos' ? `Crea un registro nuevo en ${esc(mod)} con las columnas que definiste.` : `La fila se agrega a la tabla${mes ? ' de ' + esc(mes) : ''} con las columnas que definiste.`;
  const campo = c => `<label class="fld ${c.tipo === 'texto' && cols.length > 6 ? '' : ''}"><span class="fld-l">${esc(c.titulo)}${c.requerido ? ' <span class="req" aria-hidden="true">*</span>' : ''}</span>${teInput(c, fila?.datos?.[c.id])}<span class="fld-err" data-err="${esc(c.id)}"></span>${c.ayuda ? `<small class="fld-help">${esc(c.ayuda)}</small>` : ''}</label>`;
  const s = openModal(modalHead(fila ? 'Editar fila' : 'Agregar manual · ' + esc(ed.nombre || mod), sub) + `<form class="bx-form te-form" novalidate>
      <div class="te-form-g">${cols.map(campo).join('')}</div>
      <p class="fld-err te-err" role="alert"></p>
      <div class="bx-foot"><p class="bx-help">${ed.tipo === 'campos' ? 'También puedes cargar muchos a la vez con «Excel → Cargar desde Excel».' : 'Las columnas se cambian con «Columnas» en la tabla.'}</p><div class="acts">${fila && (ed.modulo !== 'contactos' || esSuperAdmin()) /* 2.34.8: los contactos solo los quitan los dueños */ ? '<button class="btn btn-danger" type="button" data-te-quitar>Quitar fila</button>' : ''}<button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${fila ? 'Guardar' : 'Agregar'}</button></div></div>
    </form>`, {wide: cols.length > 4});
  const f = s.querySelector('form'), err = s.querySelector('.te-err');
  f.querySelector('input, select, textarea')?.focus();
  const leer = () => {
    const datos = {}; let mal = 0;
    for (const c of cols) {
      const el = f.elements[c.id], fe = f.querySelector(`[data-err="${CSS.escape(c.id)}"]`); if (!el) continue;
      let v = el.value; if (c.tipo === 'si_no') v = v === 'Sí' ? true : v === 'No' ? false : '';
      const [val, e] = teCelda(c, v);
      fe.textContent = e || ''; el.setAttribute('aria-invalid', e ? 'true' : 'false'); if (e) mal++;
      if (val != null && val !== '') datos[c.id] = val;
    }
    return {datos, mal};
  };
  f.addEventListener('change', e => { if (e.target.name) { const c = cols.find(x => x.id === e.target.name); const fe = f.querySelector(`[data-err="${CSS.escape(e.target.name)}"]`); if (c && fe) { let v = e.target.value; if (c.tipo === 'si_no') v = v === 'Sí' ? true : v === 'No' ? false : ''; fe.textContent = teCelda(c, v)[1] || ''; } } });
  s.querySelector('[data-te-quitar]')?.addEventListener('click', async e => {
    const b = e.currentTarget; busy(b, true, 'Quitando…');
    try { await agoraApi(`workspace/tablas/filas?clave=${encodeURIComponent(ed.clave)}&id=${encodeURIComponent(fila.id)}`, {method: 'DELETE'}); const est = TE.cache[teLlave(ed.modulo)]; if (est?.filas[ed.clave]) est.filas[ed.clave] = est.filas[ed.clave].filter(x => x.id !== fila.id); closeModal(); toast('Fila quitada.'); teRefrescar(); }
    catch (x) { busy(b, false); err.textContent = x.message; }
  });
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = '';
    const {datos, mal} = leer();
    if (mal) { err.textContent = 'Revisa los campos marcados.'; f.querySelector('[aria-invalid="true"]')?.focus(); return; }
    if (!Object.keys(datos).length) { err.textContent = 'Llena al menos un dato.'; return; }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try {
      if (ed.tipo === 'campos') {
        const r = await agoraApi('workspace/migracion/importar', {method: 'POST', body: {modulo: ed.reg, modo: 'crear', manual: true, desde: 1, filas: [datos]}});
        if (r.errores?.length) { busy(b, false); err.textContent = r.errores.map(x => (x.campo ? x.campo + ': ' : '') + x.mensaje).join(' · '); return; }
        closeModal(); toast(`Listo: se agregó a ${mod}.`);
        try { window.dispatchEvent(new CustomEvent('agora:registro-agregado', {detail: {modulo: ed.reg}})); } catch { /* sin eventos */ }
        if (typeof DATOS !== 'undefined' && ed.reg === 'tareas') DATOS.tareas = null;
        if (ed.reg === 'ventas') vgInvalidar();
        render();
      } else {
        const est = TE.cache[teLlave(ed.modulo)];
        if (fila) {
          const r = await agoraApi('workspace/tablas/filas', {method: 'PUT', body: {clave: ed.clave, id: fila.id, datos}});
          if (est?.filas[ed.clave]) est.filas[ed.clave] = est.filas[ed.clave].map(x => x.id === fila.id ? r.fila : x);
          closeModal(); toast('Fila guardada.');
        } else {
          const r = await agoraApi('workspace/tablas/filas', {method: 'POST', body: {clave: ed.clave, modulo: ed.modulo, periodo: tePeriodo(ed.modulo), datos}});
          if (est) (est.filas[ed.clave] ||= []).push(r.fila);
          closeModal(); toast('Fila agregada a la tabla.');
        }
        if (!est) await teCargar(ed.modulo, true);
        teRefrescar();
      }
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}

/** Escribir el valor de una columna propia en una fila del reporte. */
function teEditarCelda(ed, td) {
  const c = ed.cols.find(x => x.id === td.dataset.teCelda), firma = td.closest('tr')?.dataset.teFirma; if (!c || !firma) return;
  if (!tePuedeEscribir()) { toast('Tu rol es de consulta.'); return; }
  const actual = TE.cache[teLlave(ed.modulo)]?.valores?.[ed.clave]?.[firma]?.[c.id];
  const s = openModal(modalHead(esc(c.titulo), 'Escribe el dato de esta fila. Se guarda junto a la fila del reporte.') + `<form class="bx-form" novalidate><label class="fld"><span class="fld-l">${esc(c.titulo)}</span>${teInput(c, actual)}</label><p class="fld-err" role="alert"></p><div class="bx-foot"><span></span><div class="acts"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Guardar</button></div></div></form>`);
  const f = s.querySelector('form'); f.elements[c.id]?.focus();
  f.onsubmit = async e => {
    e.preventDefault(); let v = f.elements[c.id].value; if (c.tipo === 'si_no') v = v === 'Sí' ? true : v === 'No' ? false : '';
    const [val, er] = teCelda({...c, requerido: false}, v); if (er) { f.querySelector('.fld-err').textContent = er; return; }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try {
      await agoraApi('workspace/tablas/valor', {method: 'PUT', body: {clave: ed.clave, firma, columna: c.id, valor: val}});
      const est = TE.cache[teLlave(ed.modulo)]; if (est) { const vs = (est.valores[ed.clave] ||= {}); (vs[firma] ||= {}); if (val == null || val === '') delete vs[firma][c.id]; else vs[firma][c.id] = val; }
      closeModal(); td.textContent = teFmt(c, val); toast('Dato guardado.');
    } catch (x) { busy(b, false); f.querySelector('.fld-err').textContent = x.message; }
  };
}

/* =====================================================================================
   Arranque: ¿qué sesiones hay abiertas?
   ===================================================================================== */
async function bootContratos() {
  try { ME = (await api('yo')).usuario || null; } catch { ME = null; }
  if (!ME) DATA.reset();
}
/* 2.15.0 · Widgets: lo que widgets.js usa de la app (vive aparte para no agrandar este archivo). */
window.AgoraHost = {
  confirmar: (t, x, l, fn, d) => confirmModal(t, x, l, fn, d), vistaTarjetas: () => TARJ_VISTA_MOD[R?.mod] || '', tarjGuardadas: v => TARJ[v]?.mia?.tarjetas ?? TARJ[v]?.equipo?.tarjetas ?? null, aplicarTarjetas: () => { try { tgAplicar(); } catch {} }, rutaDe: id => (MODS[id] && moduleAllowed(id) ? href(MODS[id].path) : ''), nombreDe: id => (MODS[id] && moduleAllowed?.(id) !== false ? MODS[id].name : ''),
  api: (p, o) => agoraApi(p, o), openModal: (h, o) => openModal(h, o), closeModal: () => closeModal(), modalHead: (t, s) => modalHead(t, s), esc, icon, toast: m => toast(m), busy: (b, on, l) => busy(b, on, l),
  modulo: () => R?.mod || '', nombreModulo: () => MODS[R?.mod]?.name || '', conPeriodo: () => !!MODS[R?.mod]?.periodo,
  periodo: () => (MODS[R?.mod]?.periodo && /^\d{4}-\d{2}$/.test(PERIODO || '')) ? PERIODO : mesActualYM(), mesActual: () => mesActualYM(),
  /* 2.45.0 · Lo que necesita el menú Inicio (menu-inicio.js, adoptado del colega): dónde estás, qué puedes abrir y lo reciente.
     Usa los nombres propios de Personalizar (MODS ya los trae) y solo los módulos encendidos en la subcuenta. */
  menuDatos: () => {
    const agencia = esSuperAdmin() && AGENCY_CONTEXT;
    const agView = ['agencia','agencyControl','agencyAccount','agencyTeam','agencyTexts','agencyStudio','agencyActivity','agencyConsumos','agencyConsolidado','agencyAccesos','agencyErrores'].includes(R?.view);
    const persona = {nombre: ME?.nombre || AGORA_ME?.user?.name || 'Mi cuenta', rol: esSuperAdmin() ? (esMaster() ? 'Master · Dueño' : 'Superadmin de Agencia') : (ROLES_SISTEMA?.[ME?.rol]?.l || ROLES[ME?.rol]?.l || 'Tu cuenta'), avatar: personalAvatar(), perfil: '/perfil'};
    const actual = path();
    // Comunicación interna: la pestaña existe y dice «Próximamente» (pedido del usuario, 2.45.0).
    const interno = {id: 'interno', name: 'Comunicación interna', icon: 'msj', c: 'var(--mod-azul)', items: [], proximamente: true};
    if (agencia || agView) {
      const it = (id, name, p, ico, desc) => ({id, name, path: p, icon: ico, desc, allowed: true, on: actual === p});
      const subs = (AGENCY_ACCOUNTS || []).map(a => ({id: 'sub:' + a.id, name: a.nombre || a.name || 'Subcuenta', desc: [a.rubro, a.estado || a.status].filter(Boolean).join(' · '), icon: 'users', abrirSub: String(a.id), allowed: true}));
      const rec = (store.get('agency-recent:' + String(ME?.id || ''), []) || []).map(id => subs.find(x => x.abrirSub === String(id))).filter(Boolean);
      return {contexto: 'agencia', persona, inicio: '/agencia', recientes: rec,
        categorias: [
          {id: 'agencia', name: 'Agencia', icon: 'users', c: 'var(--brand)', items: [it('agencia', 'Subcuentas', '/agencia', 'users', 'Todas las empresas de la agencia')]},
          {id: 'mando', name: AG_GOB_NOMBRE, icon: 'pie', c: 'var(--mod-vino)', items: [
            it('control', 'Resumen', '/agencia/control', 'pie', 'Cómo va la agencia'), it('usuarios', 'Gestión de usuarios', '/agencia/usuarios', 'team', 'Quién administra la agencia'),
            it('actividad', 'Registro de actividad', '/agencia/actividad', 'shield', 'Todo lo que se ha hecho'), it('accesos', 'Accesos con código', '/agencia/accesos', 'lock', 'Códigos pedidos y usados'),
            it('errores', 'Errores y reportes', '/agencia/errores', 'warn', 'Problemas reportados'), it('consumos', 'Consumos', '/agencia/consumos', 'wallet', 'Gasto y plan por subcuenta'),
            it('consolidado', 'Consolidado', '/agencia/consolidado', 'stocks', 'Cifras de todas las subcuentas')]},
          interno,
          {id: 'subcuentas', name: 'Entrar a una subcuenta', icon: 'users', c: 'var(--mod-azul)', items: subs, cargando: AGENCY_ACCOUNTS === null},
        ]};
    }
    const homeId = MODS.centro && moduleAllowed('centro') ? 'centro' : null;
    const md = id => { const m = MODS[id], allowed = moduleAllowed(id); let n = null; try { n = allowed ? (+(m.n?.() || 0) || null) : null; } catch {} return {id, name: m.name, path: m.path, icon: m.icon, c: m.c, desc: m.desc || '', allowed, n, on: id === R?.mod && !R?.grupo}; };
    const visto = new Set();
    const vistos = (store.get(navigationHistoryKey(), []) || []).map(x => { const e = Object.entries(MODS).find(([id, m]) => id !== 'centro' && m.path === x.p && ALL().includes(id) && moduleAllowed(id)); if (!e || visto.has(e[0])) return null; visto.add(e[0]); return {...md(e[0]), at: x.at}; }).filter(Boolean);
    return {contexto: 'subcuenta', persona, inicio: homeId ? MODS.centro.path : homePath(), espacio: ws?.name?.() || '', volverAgencia: esSuperAdmin(),
      recientes: vistos,
      categorias: [...(homeId ? [{id: 'general', name: 'General', icon: 'home', c: 'var(--brand)', items: [{...md('centro'), name: 'Inicio de la subcuenta'}]}] : []),
        ...gruposMenu().map(([g, ids]) => ({id: g, name: GRUPOS[g].name, icon: GRUPOS[g].icon, c: GRUPOS[g].c, desc: GRUPOS[g].desc, path: '/modulos/' + GRUPOS[g].slug, items: ids.map(md)})), interno]};
  },
  ir: p => go(p), abrirSubcuenta: id => abrirCuentaAgencia(id), volverAgencia: () => volverAgencia(), salir: () => salir(), ruta: () => path(), store,
  zona: () => { try { return dashZona('&'); } catch { return ''; } }, moneda: () => ESPACIO?.moneda || 'USD', puedeEditar: () => ['MASTER', 'SUPERADMIN', 'ADMIN', 'SUPERVISOR'].includes(AGORA_ME?.rol || ME?.rol || ''),
};
// 2.12.10 · Cada módulo toma el color de su categoría (Ventas vino, Facturación oro, Clientes azul, Gestión azul medio, Contratos rosa,
// Administración vino oscuro). Va antes del arranque: el dueño con una subcuenta abierta sale del arranque por otro camino.
Object.values(MODS).forEach(m => { if (m && GRUPOS[m.g] && m.g !== 'general') m.c = GRUPOS[m.g].c; });
