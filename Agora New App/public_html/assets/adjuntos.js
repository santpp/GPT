/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
/* 2.50.11 · Enviar fotos, videos y archivos desde el chat: revisar, preparar, subir por trozos, enviar y mostrar el avance.
   Lo carga agora-modulos.js la primera vez que hace falta. Al navegador nunca le llega la clave de la cuenta: todo va a nuestro servidor. */
const MB = 1048576, TROZO_MAX = 1500000, POR_ENVIO = 10;
const TIPOS = { jpg: ["foto", "Foto"], jpeg: ["foto", "Foto"], png: ["foto", "Foto"], webp: ["foto", "Foto"], gif: ["foto", "Foto"], heic: ["foto", "Foto"], heif: ["foto", "Foto"],
  mp4: ["video", "Video"], mov: ["video", "Video"], m4v: ["video", "Video"], mp3: ["audio", "Audio"], wav: ["audio", "Audio"],
  pdf: ["archivo", "PDF"], doc: ["archivo", "Word"], docx: ["archivo", "Word"], txt: ["archivo", "Texto"], zip: ["archivo", "ZIP"], rar: ["archivo", "RAR"] };
const POR_MIME = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "video/mp4": "mp4", "video/quicktime": "mov", "application/pdf": "pdf" };
export const ACEPTA_FOTOS = "image/jpeg,image/png,image/webp,video/mp4,video/quicktime,.mov";
export const ACEPTA_ARCHIVOS = Object.keys(TIPOS).map((e) => "." + e).join(",");
const CANAL = { WhatsApp: "WhatsApp", IG: "Instagram", FB: "Messenger", Email: "correo" };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const peso = (b) => b >= MB ? `${(b / MB).toLocaleString("es", { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
const hex = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
const sinExt = (n) => n.replace(/\.[A-Za-z0-9]{1,5}$/, "");
/** «PDF, 1,2 MB» y el nombre sin extensión. Un nombre que solo es un código de la cuenta se dice por su tipo. */
export function rotulo(nombre, bytes) {
  const ext = (nombre.match(/\.([A-Za-z0-9]{1,5})$/)?.[1] || "").toLowerCase(), tipo = TIPOS[ext]?.[1] || (ext ? ext.toUpperCase() : "Archivo");
  const base = sinExt(nombre), codigo = !base || /^[a-f0-9-]{16,}$/i.test(base) || /^[A-Za-z0-9_-]{20,}$/.test(base) && /\d/.test(base);
  return { nombre: codigo ? (tipo === "Archivo" ? "Archivo" : `Archivo ${tipo}`) : base, detalle: bytes ? `${tipo}, ${peso(bytes)}` : tipo };
}

function nuevoItem(file, canal) {
  let nombre = file.name || "";
  const mimeExt = POR_MIME[file.type];
  if (!/\.[A-Za-z0-9]{1,5}$/.test(nombre)) nombre = (nombre || (file.type.startsWith("image/") ? "Foto" : "Archivo")) + (mimeExt ? "." + mimeExt : "");
  const ext = (nombre.match(/\.([A-Za-z0-9]{1,5})$/)?.[1] || "").toLowerCase(), [clase, etiqueta] = TIPOS[ext] || ["", ext ? ext.toUpperCase() : "Archivo"];
  const wa = canal === "WhatsApp", tope = clase === "foto" ? 60 : clase === "video" ? 100 : clase === "audio" ? (wa ? 16 : 5) : wa ? 100 : 5;
  const error = !clase ? (["xls", "xlsx", "csv", "ppt", "pptx"].includes(ext) ? "Guárdalo como PDF para enviarlo." : "Este tipo de archivo no se puede enviar.")
    : !file.size ? "El archivo está vacío." : file.size > tope * MB ? (clase === "foto" ? "La foto pesa demasiado." : `Por ${CANAL[canal] || canal} se envían hasta ${tope} MB.`) : "";
  return { id: hex(), file, nombre, clase, etiqueta, peso: file.size, error, vista: ["foto", "video"].includes(clase) && !error ? URL.createObjectURL(file) : "", estado: "espera", pct: 0, req: crypto.randomUUID() };
}
const soltar = (i) => { if (i.vista && !i.guardada) URL.revokeObjectURL(i.vista); };

/* ---------- revisar antes de enviar ---------- */
export function revisar({ archivos, para, canal, icono, iconos, texto = "", asunto = "", alEnviar, alCerrar }) {
  document.querySelector("dialog.adj")?.remove();
  let items = [], foco = 0, aviso = "", enviado = false;
  const sumar = (lista) => {
    const nuevos = [...lista].map((f) => nuevoItem(f, canal)), caben = POR_ENVIO - items.length;
    aviso = nuevos.length > caben ? `Se envían hasta ${POR_ENVIO} a la vez.` : "";
    nuevos.slice(Math.max(0, caben)).forEach(soltar);
    items.push(...nuevos.slice(0, Math.max(0, caben)));
  };
  sumar(archivos);
  if (!items.length) return;
  const antes = document.activeElement, d = document.createElement("dialog");
  d.className = "adj";
  d.setAttribute("aria-labelledby", "adj-t");
  d.innerHTML = `<form method="dialog" class="adj-in"><header><button type="button" class="adj-b" data-adj-cerrar aria-label="Cerrar sin enviar" title="Cerrar">${iconos.cerrar}</button><div><h2 id="adj-t" role="status"></h2><p>Para ${esc(para)}</p></div><button type="button" class="adj-b" data-adj-quitar aria-label="Quitar esta foto" title="Quitar">${iconos.papelera}</button></header>
    <div class="adj-cu"></div><p class="adj-av" role="status" hidden></p>${canal === "Email" ? `<label class="adj-tx"><span class="sr-only">Asunto</span><input id="adj-asunto" maxlength="200" placeholder="Asunto del correo" value="${esc(asunto)}"></label>` : ""}
    <footer><label class="adj-tx">${icono}<span class="sr-only">Mensaje</span><input id="adj-texto" maxlength="1000" placeholder="Añade un mensaje" autocomplete="off" enterkeyhint="send" value="${esc(texto)}"></label><button type="submit" class="adj-env">${iconos.avion}<span><em>Enviar </em><b></b></span></button></footer>
    <input type="file" class="adj-mas" multiple hidden></form>`;
  const $ = (s) => d.querySelector(s), cu = $(".adj-cu"), mas = $(".adj-mas");
  const pinta = () => {
    const visual = items.every((i) => i.vista && ["foto", "video"].includes(i.clase)), van = items.filter((i) => !i.error).length;
    foco = Math.max(0, Math.min(foco, items.length - 1));
    d.classList.toggle("adj-lista", !visual);
    $("#adj-t").textContent = visual ? (items.length > 1 ? `${foco + 1} de ${items.length}` : items[0].etiqueta) : items.length === 1 ? "1 archivo" : `${items.length} archivos`;
    $("[data-adj-quitar]").hidden = !visual;
    if (visual) {
      const i = items[foco];
      cu.innerHTML = `<div class="adj-foto">${i.clase === "video" ? `<video src="${i.vista}" controls playsinline preload="metadata"></video>` : `<img src="${i.vista}" alt="${esc(i.nombre)}">`}</div><div class="adj-tira">${items.map((x, k) => `<button type="button" data-k="${k}" class="${k === foco ? "on" : ""}" aria-label="Ver ${k + 1} de ${items.length}"${k === foco ? ' aria-current="true"' : ""}>${x.clase === "video" ? `<video src="${x.vista}" muted playsinline preload="metadata"></video>` : `<img src="${x.vista}" alt="">`}</button>`).join("")}${items.length < POR_ENVIO ? `<button type="button" class="adj-otro" data-adj-otro aria-label="Añadir más" title="Añadir más">${iconos.plus}</button>` : ""}</div>`;
      const img = cu.querySelector(".adj-foto img");
      if (img) img.onerror = () => img.replaceWith(Object.assign(document.createElement("p"), { textContent: "Esta foto no se puede ver aquí, pero sí se puede enviar." }));
    } else cu.innerHTML = `<ul>${items.map((x, k) => `<li class="${x.error ? "mal" : ""}"><div><b>${esc(sinExt(x.nombre))}</b><small>${esc(x.etiqueta)}, ${peso(x.peso)}</small>${x.error ? `<em>${esc(x.error)}</em>` : ""}</div><button type="button" class="adj-x" data-k-quita="${k}" aria-label="Quitar ${esc(x.nombre)}" title="Quitar">${iconos.cerrar}</button></li>`).join("")}</ul>${items.length < POR_ENVIO ? `<button type="button" class="adj-otro" data-adj-otro>${iconos.plus}Añadir otro archivo</button>` : ""}`;
    const b = $(".adj-env");
    b.disabled = !van;
    b.querySelector("b").textContent = van;
    b.setAttribute("aria-label", `Enviar ${van}`);
    $(".adj-av").textContent = aviso;
    $(".adj-av").hidden = !aviso;
    mas.accept = visual ? ACEPTA_FOTOS : ACEPTA_ARCHIVOS;
  };
  const quitar = (k) => { soltar(items[k]); items.splice(k, 1); aviso = ""; if (!items.length) d.close(); else pinta(); };
  d.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.k) { foco = Number(b.dataset.k); pinta(); cu.querySelector(`[data-k="${foco}"]`)?.focus({ preventScroll: true }); }
    else if (b.dataset.kQuita) quitar(Number(b.dataset.kQuita));
    else if (b.hasAttribute("data-adj-quitar")) quitar(foco);
    else if (b.hasAttribute("data-adj-otro")) mas.click();
    else if (b.hasAttribute("data-adj-cerrar")) d.close();
  });
  mas.onchange = () => { const antesN = items.length; sumar(mas.files); mas.value = ""; if (items.length > antesN) foco = antesN; pinta(); };
  d.addEventListener("dragover", (e) => e.preventDefault());
  d.addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer.files.length) { sumar(e.dataTransfer.files); pinta(); } });
  d.addEventListener("paste", (e) => { if (e.clipboardData?.files.length) { e.preventDefault(); sumar(e.clipboardData.files); pinta(); } });
  d.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const van = items.filter((i) => !i.error), as = $("#adj-asunto");
    if (!van.length) return;
    if (as && !as.value.trim()) { aviso = "Escribe el asunto del correo."; pinta(); as.focus(); return; }
    enviado = true;
    items.filter((i) => i.error).forEach(soltar);
    const t = $("#adj-texto").value.trim();
    d.close();
    alEnviar({ items: van, texto: t, asunto: as?.value.trim() || "" });
  };
  d.addEventListener("close", () => {
    if (!enviado) { items.forEach(soltar); alCerrar?.($("#adj-texto").value); }
    d.remove();
    antes?.focus?.({ preventScroll: true });
  }, { once: true });
  document.body.append(d);
  pinta();
  d.showModal();
  if (matchMedia("(hover:hover)").matches) { const t = $("#adj-texto"); t.focus(); t.setSelectionRange(t.value.length, t.value.length); } else $(".adj-env").focus();
}

/* ---------- preparar y subir ---------- */
/** Las fotos salen en JPG de hasta 2048 px: pesan poco, entran en todos los canales y no llevan la ubicación donde se tomaron. */
async function prepararFoto(i) {
  if (/\.png$/i.test(i.nombre) && i.peso <= 1.5 * MB) return i.file;
  let mapa;
  try { mapa = await createImageBitmap(i.file, { imageOrientation: "from-image" }); } catch {
    if (/\.(jpe?g|png)$/i.test(i.nombre) && i.peso <= 5 * MB) return i.file;
    throw Error("No se pudo leer la foto. Guárdala como JPG.");
  }
  const k = Math.min(1, 2048 / Math.max(mapa.width, mapa.height)), l = document.createElement("canvas");
  l.width = Math.max(1, Math.round(mapa.width * k));
  l.height = Math.max(1, Math.round(mapa.height * k));
  const x = l.getContext("2d");
  x.fillStyle = "#fff";
  x.fillRect(0, 0, l.width, l.height);
  x.drawImage(mapa, 0, 0, l.width, l.height);
  mapa.close();
  const b = await new Promise((r) => l.toBlob(r, "image/jpeg", .86));
  if (!b) throw Error("No se pudo preparar la foto.");
  i.nombre = sinExt(i.nombre) + ".jpg";
  return b;
}
const espera = (ms, señal) => new Promise((ok, mal) => {
  const t = setTimeout(ok, ms);
  señal.addEventListener("abort", () => { clearTimeout(t); mal(new DOMException("", "AbortError")); }, { once: true });
});
async function pedir(ctx, q, metodo, cuerpo, señal, tope) {
  const c = new AbortController(), corta = () => c.abort(), t = setTimeout(corta, tope);
  if (señal?.aborted) corta();
  señal?.addEventListener("abort", corta, { once: true });
  try { return await ctx.pedir(`workspace/adjunto?connectionId=${encodeURIComponent(ctx.conexion)}&conversationId=${encodeURIComponent(ctx.conversacion)}&${new URLSearchParams(q)}`, metodo, cuerpo, c.signal); }
  finally { clearTimeout(t); señal?.removeEventListener("abort", corta); }
}
/** Un tropiezo de la red se repite solo; una respuesta clara del servidor, no. */
async function insistir(señal, hacer) {
  for (let n = 0; ; n++) {
    try { return await hacer(); } catch (e) {
      const red = e instanceof TypeError || e.name === "AbortError" || [429, 502, 503, 504].includes(e.status) && !["upload_failed"].includes(e.code) || e.code === "send_busy";
      if (señal.aborted || !red || n >= 4) throw e;
      await espera(Math.max(1200 * 2 ** n, (e.retryAfter || 0) * 1000), señal);
    }
  }
}
async function subir(lote, i, ctx, señal) {
  i.listoParaSubir ??= i.clase === "foto" ? await prepararFoto(i) : i.file;
  const f = i.listoParaSubir;
  let desde = i.subido || 0, tam = 400000;
  const avance = () => { i.pct = Math.round(desde / f.size * 88); ctx.alAvanzar(lote); };
  while (true) {
    while (desde < f.size) {
      const t0 = performance.now(), parte = f.slice(desde, desde + tam), r = await insistir(señal, () => {
        const fd = new FormData();
        fd.append("trozo", parte, "trozo");
        return pedir(ctx, { id: i.id, desde, total: f.size, nombre: i.nombre, canal: lote.canal }, "POST", fd, señal, 90000);
      });
      i.subido = desde = r.recibido;
      avance();
      if (performance.now() - t0 < 1500) tam = Math.min(TROZO_MAX, tam * 2);
    }
    if (i.clase === "video") { i.pct = 90; ctx.alAvanzar(lote); }
    const r = await insistir(señal, () => pedir(ctx, { id: i.id, preparar: 1 }, "POST", null, señal, 330000));
    if (r.listo) { i.url = r.url; i.nombreFinal = r.name; i.pesoFinal = r.size; i.pct = 95; ctx.alAvanzar(lote); return; }
    desde = i.subido = r.recibido;
  }
}
async function mandar(lote, items, ctx) {
  const texto = lote.textoEnviado ? "" : lote.texto, uno = items[0];
  const r = await ctx.pedir(`workspace/send?connectionId=${encodeURIComponent(ctx.conexion)}&conversationId=${encodeURIComponent(ctx.conversacion)}`, "POST", { channel: lote.canal, message: texto, subject: lote.asunto, attachments: items.map((i) => i.id), requestId: uno.req });
  lote.textoEnviado = true;
  items.forEach((i) => { i.estado = "listo"; i.pct = 100; i.mensaje = r.messageId; i.guardada = true; });
  ctx.alSalir(lote, items, r, texto);
}
/** Sube y envía lo que falte. Por mensajería, cada archivo es un mensaje (así los entrega el canal); por correo van juntos. */
export async function correr(lote, ctx) {
  if (lote.corre) return;
  const control = lote.corre = new AbortController(), señal = control.signal, junto = lote.canal === "Email";
  const falla = (i, e) => {
    if (señal.aborted) return;
    i.estado = "falla";
    i.fijo = ["send_unconfirmed", "file_mismatch", "file_type", "file_too_large"].includes(e.code); // repetirlo daría lo mismo
    i.error = !navigator.onLine || e instanceof TypeError || e.name === "AbortError" || e.code === "upload_failed" ? "" : e.message || "";
    if (e.code === "send_rejected") i.req = crypto.randomUUID();
    if (e.code === "invalid_attachments") { i.subido = 0; i.url = ""; i.id = hex(); }
  };
  for (const i of lote.items) if (i.estado === "falla" && !i.fijo) { i.estado = "espera"; i.error = ""; }
  ctx.alCambiar(lote);
  for (const i of lote.items) {
    if (i.estado !== "espera" || i.fuera) continue;
    i.estado = "sube";
    ctx.alCambiar(lote);
    try {
      if (!i.url) await subir(lote, i, ctx, señal);
      if (señal.aborted || i.fuera) break;
      if (!junto) await mandar(lote, [i], ctx);
    } catch (e) { falla(i, e); }
    if (señal.aborted) break;
    ctx.alCambiar(lote);
  }
  if (junto && !señal.aborted) {
    const van = lote.items.filter((i) => i.estado === "sube");
    if (van.length && van.length === lote.items.length) try { await mandar(lote, van, ctx); } catch (e) { van.forEach((i) => falla(i, e)); }
    else van.forEach((i) => { i.estado = "falla"; });
  }
  if (lote.corre !== control) return; // se canceló, o ya corre otra vez con lo que quedaba
  lote.corre = null;
  ctx.alCambiar(lote);
}
/** Quita del envío lo que todavía no salió. Lo que ya salió queda en el chat. */
export function descartar(lote, i, ctx) {
  const quita = i ? [i] : lote.items.filter((x) => x.estado !== "listo"), corria = lote.corre;
  if (corria && (!i || i.estado === "sube")) { corria.abort(); lote.corre = null; }
  for (const x of quita) {
    if (x.subido) pedir(ctx, { id: x.id }, "DELETE", null, null, 15000).catch(() => {});
    soltar(x);
    x.fuera = true;
  }
  lote.items = lote.items.filter((x) => !quita.includes(x));
  if (corria && i && lote.items.length) { lote.items.forEach((x) => { if (x.estado === "sube") x.estado = "espera"; }); correr(lote, ctx); } else ctx.alCambiar(lote);
}
export const crearLote = (clave, canal, datos) => ({ id: "lote-" + hex().slice(0, 12), clave, canal, hora: new Date().toISOString(), visual: datos.items.every((i) => i.vista), textoEnviado: false, corre: null, ...datos });

/* ---------- cómo se ve mientras sale ---------- */
const cuenta = (items) => {
  const f = items.filter((i) => i.clase === "foto").length, v = items.length - f, t = [];
  if (f) t.push(f === 1 ? "1 foto" : `${f} fotos`);
  if (v) t.push(v === 1 ? "1 video" : `${v} videos`);
  return t.join(" y ");
};
const total = (l) => Math.round(l.items.reduce((s, i) => s + i.pct, 0) / l.items.length);
const X = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const pieza = (i, extra = "") => i.clase === "video" ? `<video src="${i.vista}" muted playsinline preload="metadata"${extra}></video>` : `<img src="${i.vista}" alt=""${extra}>`;
export function loteMarkup(l) {
  const malas = l.items.filter((i) => i.estado === "falla"), corre = !!l.corre, texto = l.texto ? `<span class="msg-txt">${esc(l.texto)}</span>` : "";
  if (l.visual) {
    const n = l.items.length, pie = corre
      ? `<div class="adj-pie"><b>Enviando ${cuenta(l.items)}</b><span data-adj-pct>${total(l)} %</span></div>`
      : `<div class="adj-falla"><p><b>${malas.length < n ? cuenta(malas) + (malas.length === 1 ? " no salió" : " no salieron") : malas.length > 1 ? "No salieron" : "No salió"}. ${malas[0]?.fijo ? "" : "Sigue aquí."}</b>${malas[0]?.error ? `<small>${esc(malas[0].error)}</small>` : ""}</p>${malas.every((i) => i.fijo) ? "" : '<button type="button" data-lote-reintenta>Reintentar</button>'}<button type="button" class="q" data-lote-cancela>Descartar</button></div>`;
    return `<div class="foto-album${corre ? " sale" : ""}"><div class="foto-marco">${pieza(l.items[0])}${corre ? `<button type="button" class="adj-anillo" style="--p:${total(l)}" data-lote-cancela aria-label="Cancelar el envío" title="Cancelar">${X}</button>` : ""}</div>${n > 1 ? `<div class="foto-tira">${l.items.slice(0, 5).map((i, k) => `<span class="foto-mini${k ? "" : " activa"}">${pieza(i)}${k === 4 && n > 5 ? `<b>+${n - 5}</b>` : ""}</span>`).join("")}</div>` : ""}</div>${texto}${pie}`;
  }
  return `${texto}<div class="arch">${l.items.length > 1 ? `<small class="arch-n">${l.items.length} archivos</small>` : ""}${l.items.map((i) => {
    const r = rotulo(i.nombreFinal || i.nombre, i.pesoFinal || i.peso);
    if (i.estado === "listo") return `<div class="arch-f"><div><b>${esc(r.nombre)}</b><small>${esc(r.detalle)}</small></div><a href="${esc(i.url)}" target="_blank" rel="noopener noreferrer">Abrir</a></div>`;
    if (i.estado === "falla") return `<div class="arch-f"><div><b>${esc(r.nombre)}</b><small>No salió.${i.fijo ? "" : " Sigue aquí."} ${esc(i.error)}</small></div>${i.fijo ? "" : '<button type="button" class="si" data-lote-reintenta>Reintentar</button>'}<button type="button" class="q" data-lote-quita="${i.id}" aria-label="Descartar ${esc(r.nombre)}" title="Descartar">${X}</button></div>`;
    return `<div class="arch-f"><div><b>${esc(r.nombre)}</b><small data-adj-fila="${i.id}">${i.estado === "espera" ? "En espera" : `Enviando, ${i.pct} %`}</small><i class="arch-b" data-adj-barra="${i.id}" style="--p:${i.pct}"></i></div><button type="button" class="q" data-lote-quita="${i.id}" aria-label="Cancelar ${esc(r.nombre)}" title="Cancelar">${X}</button></div>`;
  }).join("")}</div>`;
}
/** Mueve solo el avance, sin volver a dibujar las fotos. */
export function avanzar(el, l) {
  const p = total(l), a = el.querySelector(".adj-anillo"), t = el.querySelector("[data-adj-pct]");
  if (a) a.style.setProperty("--p", p);
  if (t) t.textContent = `${p} %`;
  for (const i of l.items) {
    const f = el.querySelector(`[data-adj-fila="${i.id}"]`), b = el.querySelector(`[data-adj-barra="${i.id}"]`);
    if (f && i.estado === "sube") f.textContent = `Enviando, ${i.pct} %`;
    if (b) b.style.setProperty("--p", i.pct);
  }
}
