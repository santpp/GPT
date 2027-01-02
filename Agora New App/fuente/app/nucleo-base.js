/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · núcleo · base: utilidades, formatos, datos en memoria, rutas, lista de módulos y componentes comunes. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */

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
IC.megafono = '<path d="M3.5 10v4h3l7 4.5v-13l-7 4.5z"/><path d="M17 9a4 4 0 0 1 0 6"/><path d="M19.5 6.5a7.5 7.5 0 0 1 0 11"/>'; // 2.48.0 · Buzón (del colega)
IC.aprob = '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3h6v1"/><path d="M8.5 13l2.5 2.5 4.5-5"/>';
IC.buzon = '<path d="M3.5 13.5l2.6-7.2A2 2 0 0 1 8 5h8a2 2 0 0 1 1.9 1.3l2.6 7.2V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M3.5 13.5h5l1.5 2.5h4l1.5-2.5h5"/>';
IC.agenda = '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h3v3H8z"/>'; // 2.48.0 · Agenda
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
/** Lector único de números escritos a mano (2.50.28): «1.234,56», «1,234.56», «1.500», «1,500», «3.5», «25,5».
    null si está vacío, NaN si no es un número. Con los dos signos, el último separa los decimales. Con uno solo y tres cifras
    detrás separa miles, salvo `tasa` (tasas y cantidades con tres decimales). `pct`: un solo signo siempre es decimal. */
function numeroVE(v, {tasa = false, pct = false} = {}) {
  if (typeof v === 'number') return v;
  let s = String(v ?? '').replace(/US\$|USDT?|Bs\.?S?|VES|EUR|[$€%\s\u00a0]/gi, ''); if (s === '') return null;
  if (!/^-?\d[\d.,]*$|^-?[.,]\d+$/.test(s)) return NaN;
  const p = (s.match(/\./g) || []).length, c = (s.match(/,/g) || []).length;
  if (p && c) {
    const dec = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.', mil = dec === ',' ? '.' : ',';
    if ((dec === ',' ? c : p) > 1 || !new RegExp(`^-?\\d{1,3}(\\${mil}\\d{3})+\\${dec}\\d*$`).test(s)) return NaN;
    s = s.split(mil).join('').replace(dec, '.');
  } else if (p + c > 1) { if (!/^-?\d{1,3}([.,]\d{3})+$/.test(s)) return NaN; s = s.replace(/[.,]/g, ''); }
  else if (p + c === 1) s = !tasa && !pct && /^-?[1-9]\d{0,2}[.,]\d{3}$/.test(s) ? s.replace(/[.,]/, '') : s.replace(',', '.');
  const n = Number(s); return Number.isFinite(n) ? n : NaN;
}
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
const loadEventos = async (force, sigue = '') => { if (force || sigue || !DATA.eventos) { const d = await api('registro' + (sigue ? '?cursor=' + sigue : '')); DATA.eventos = (sigue ? DATA.eventos : []).concat(d.eventos || []); DATA.eventosResumen = {...d.resumen, sigue: d.nextCursor || ''}; } return DATA.eventos; };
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
  window.AgoraMenuInicio?.cerrar();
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
  // 2.46.63 · Comunicación interna: el chat del equipo. Nace apagada; la agencia la enciende por subcuenta.
  interno: {name: 'Comunicación interna', slug: 'comunicacion', icon: 'msj', c: 'var(--mod-azul)', desc: 'Mensajes del equipo, comunicados de la administración y agenda de reuniones.'},
  administracion: {name: 'Administración', slug: 'administracion', icon: 'gear', c: 'var(--cat-admin)', desc: 'Auditoría, configuración, usuarios, ajustes y ayuda.'},
};
/* 2.46.63 · Mensajes del equipo sin leer (lo actualiza comunicacion.js); el menú lo muestra como contador. */
let CHAT_SIN_LEER = 0;
let APR_PENDIENTES = 0; // 2.50.14 · solicitudes por aprobar (aprobaciones.js)
let BUZON_SIN_LEER = 0; // 2.48.0 · comunicados sin leer (interno.js)
/* 2.50.20 · Un solo criterio para leer un monto escrito: «1.500» y «1.500,50» son mil quinientos; «1.5» es uno y medio. */
function montoTexto2(v) { const n = numeroVE(v); return n === null ? '' : String(n); } // 2.50.28: lector único
const MODS = {
  centro: {g: 'general', fijo: true, view: 'centro', name: 'Inicio', icon: 'home', path: '/centro', c: 'var(--brand)', desc: 'Todos los módulos de tu subcuenta.', ok: () => !!ME || agoraReady()},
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
  comunicacion: {g: 'interno', view: 'comunicacion', name: 'Mensajes del equipo', icon: 'msj', path: '/comunicacion', c: 'var(--mod-azul)',
    desc: 'Canales y mensajes directos entre las personas de la subcuenta.', ok: () => !!ME || agoraReady(), n: () => CHAT_SIN_LEER || null},
  // 2.48.0 · Buzón de comunicados y Agenda interna (interno.js). Nacen apagados; la agencia los enciende por subcuenta.
  buzon: {g: 'interno', view: 'buzon', name: 'Buzón de comunicados', icon: 'megafono', path: '/buzon', c: 'var(--mod-azul)',
    desc: 'Avisos de la administración para todo el equipo o algunos roles.', ok: () => !!ME || agoraReady(), n: () => BUZON_SIN_LEER || null},
  agenda: {g: 'interno', view: 'agenda', name: 'Agenda del equipo', icon: 'agenda', path: '/agenda', c: 'var(--mod-azul)',
    desc: 'Reuniones internas con invitados, respuesta y aviso antes de empezar.', ok: () => !!ME || agoraReady()},
  aprobaciones: {g: 'interno', view: 'aprobaciones', name: 'Aprobaciones', icon: 'aprob', path: '/aprobaciones', c: 'var(--mod-azul)',
    desc: 'Descuentos especiales, permisos y tareas que necesitan el visto bueno de supervisión o administración.', ok: () => !!ME || agoraReady(), n: () => APR_PENDIENTES || null},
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
  if (p === '/agencia/funciones') return {view: 'agencyFunctions'};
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
  m = p.match(/^\/comunicacion\/(\d{1,15})$/); // 2.46.63 · el aviso de un mensaje del equipo abre su canal
  if (m) return {view: 'comunicacion', mod: 'comunicacion', canal: Number(m[1])};
  m = p.match(/^\/buzon\/(\d{1,15})$/); // 2.48.0 · el aviso de un comunicado lo abre
  if (m) return {view: 'buzon', mod: 'buzon', comunicado: Number(m[1])};
  m = p.match(/^\/aprobaciones\/(\d{1,15})$/); // 2.50.14 · el aviso de una solicitud la abre
  if (m) return {view: 'aprobaciones', mod: 'aprobaciones', solicitud: Number(m[1])};
  m = p.match(/^\/agenda\/(\d{1,15})$/); // 2.48.0 · el aviso de una reunión la abre
  if (m) return {view: 'agenda', mod: 'agenda', reunion: Number(m[1])};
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
  root.classList.toggle('is-suspendida', !!AGORA_ME.suspendida);
  if (AGORA_ME.suspendida) { pantallaSuspendida(); return; }
  if (R.view === 'entrar') { go(homePath(), {replace: true}); return; }
  const query = HASH ? location.hash.split('?')[1] : location.search;
  if (R.view === 'agencia' && esSuperAdmin() && new URLSearchParams(query || '').get('funciones') === '1') {
    go('/agencia/funciones', {replace: true}); return;
  }
  if (esSuperAdmin() && AGENCY_CONTEXT && !['agencia','perfil','agencyControl','agencyFunctions','agencyAccount','agencyTeam','agencyTexts','agencyStudio','agencyActivity','agencyConsumos','agencyConsolidado','agencyAccesos','agencyErrores'].includes(R.view)) { toast('Selecciona una subcuenta para abrir sus módulos.'); go('/agencia', {replace:true}); return; }
  if (R.view === 'agencia' && !esSuperAdmin()) { go(homePath(), {replace:true}); return; }
  if (['agencia', 'agencyFunctions'].includes(R.view) && esSuperAdmin() && !AGENCY_CONTEXT) { resetAccountData(); AGENCY_CONTEXT = true; }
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
  if (['agencyControl','agencyFunctions','agencyAccount','agencyTeam','agencyTexts','agencyStudio','agencyActivity','agencyConsumos','agencyConsolidado','agencyAccesos','agencyErrores'].includes(R.view) && !esSuperAdmin()) { topbar();paint(agencyRouteDenied());return; }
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
  document.title = `${R.view === 'nuevo' ? 'Nuevo convenio' : MODS[R.mod]?.name || ({perfil: 'Tú', agencyFunctions: 'Funciones de Agencia'}[R.view] || 'Inicio')} · Ágora Digital App`;
  if (focus) $('#app').focus({preventScroll: true});
  if (focus) scrollTo({top: 0});
}
/* 2.50.7 · Subcuenta suspendida: la única pantalla que ve su gente. Ni menú, ni avisos, ni búsqueda. */
function pantallaSuspendida() {
  const s = AGORA_ME.suspendida, pendiente = s.estado === 'pendiente', root = document.documentElement;
  root.classList.remove('is-auth'); $('#lg')?.remove(); closeAll?.(); disposeAgora();
  document.title = `${pendiente ? 'Espacio por activar' : 'Espacio suspendido'} · Ágora Digital App`;
  const app = $('#app');
  app.innerHTML = `<section class="susp" aria-labelledby="susp-t">
    <span class="susp-ic" aria-hidden="true">${icon('lock')}</span>
    <h1 id="susp-t">${pendiente ? 'Tu espacio todavía no está activo' : 'Tu espacio está suspendido'}</h1>
    <p>${pendiente ? `<b>${esc(s.subcuenta)}</b> aún no se puede usar. Escribe a tu agencia para activarlo.` : `<b>${esc(s.subcuenta)}</b> no se puede usar por ahora. Tu información está guardada. Escribe a tu agencia para reactivarlo.`}</p>
    <div class="susp-acc"><button type="button" class="btn btn-cta" data-susp-ver>${icon('sync')}Comprobar de nuevo</button>${AGORA_ME.viendoComo ? '' : '<button type="button" class="btn" data-susp-salir>Cerrar sesión</button>'}</div>
  </section>`;
  app.querySelector('[data-susp-ver]').onclick = () => location.reload();
  app.querySelector('[data-susp-salir]')?.addEventListener('click', () => salir());
  app.focus({preventScroll: true});
}
function paint(html, enter) {
  try { if (window.AgoraDiag) { window.AgoraDiag.puede = esSuperAdmin(); window.AgoraDiag.sesion = !!ME; window.AgoraDiag.pintar(); } } catch {} // 2.19.0: el panel de ?debug=1 solo para dueños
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
  const mobileBack = mobileParent && !['nuevo', 'detalle', 'agencyAccount', 'agencyFunctions'].includes(R.view) && !html.includes('data-placeholder')
    ? `<nav class="erp-mobile-back" aria-label="Volver"><a href="${href(mobileParent[0])}" aria-label="Volver a ${esc(mobileParent[1])}">${icon('chevL')}Volver</a>${html.includes(`>${esc(mobileParent[1])}<`) ? '' : `<span>${esc(mobileParent[1])}</span>`}</nav>` /* 2.50.20: no repite el nombre que ya trae el encabezado */ : '';
  app.innerHTML = `${mobileBack}${per}<div class="${enter ? 'view-enter' : ''}">${html}</div>`;
  placeThumbs(document);
  // Agora New App: sobre «cargando», «error» o «sin acceso» no se ejecuta el código del módulo (antes, Ajustes se quedaba cargando).
  if (!app.querySelector('[data-placeholder]')) V[R.view]?.mounted?.(app);
  if (R?.view !== 'comunicacion') document.documentElement.classList.remove('chi-pantalla', 'chi-teclado'); // 2.47.0: el chat a pantalla completa es solo de su módulo
  try { if (R?.mod && typeof nuevoVisto === 'function') nuevoVisto(R.mod); } catch {} // 2.47.0: al abrir un módulo nuevo, su insignia «Nuevo» se va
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

