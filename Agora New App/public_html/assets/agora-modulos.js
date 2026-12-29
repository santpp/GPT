/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
(() => {
  // agora/workspace.js
  var KEY = "agora-connection";
  var listeners = /* @__PURE__ */ new Set();
  var connections = [];
  var current = "";
  var profile = null;
  var reason = null;
  var remembered = () => {
    try {
      return localStorage.getItem(KEY) || "";
    } catch {
      return "";
    }
  };
  var remember = (id) => {
    try {
      id ? localStorage.setItem(KEY, id) : localStorage.removeItem(KEY);
    } catch {
    }
  };
  var workspace = {
    get me() {
      return profile;
    },
    /** Filtro de la bandeja que otra pantalla pide al abrirla (por ejemplo, «sin respuesta» desde el tablero). */
    pendingFilter: null,
    /** Contacto cuya ficha debe abrirse al entrar en Contactos (por ejemplo, desde una oportunidad). */
    pendingContact: null,
    get connections() {
      return connections;
    },
    /** The account every screen must read. Empty while none is available. */
    current() {
      return current;
    },
    setProfile(value) {
      profile = value;
    },
    setConnections(items, why = null) {
      connections = Array.isArray(items) ? items : [];
      reason = why;
      const previous = current;
      const wanted = current || remembered();
      current = connections.some((c) => String(c.id) === String(wanted)) ? String(wanted) : connections[0] ? String(connections[0].id) : "";
      remember(current);
      if (current !== previous) notify();
      return current;
    },
    select(id) {
      if (profile?.user?.role !== "administrator") return false;
      const value = String(id ?? "");
      if (!connections.some((c) => String(c.id) === value) || value === current) return false;
      current = value;
      remember(value);
      notify();
      return true;
    },
    /** Lo que se dice cuando no hay subcuenta que mostrar: distinto para quien administra Ágora y para quien usa una subcuenta. */
    noAccountText(what) {
      if (profile?.user?.role === "administrator") return `Añade una cuenta desde Conexiones para ver ${what}.`;
      if (reason === "no_permission") return "Tu usuario no tiene activadas las conversaciones en su subcuenta. Pídele al administrador de la subcuenta que las active.";
      if (reason === "no_membership") return "Tu correo todavía no está asociado a ninguna subcuenta en Ágora. Pide al administrador que sincronice el equipo.";
      return "Tu usuario todavía no tiene acceso a ninguna subcuenta.";
    },
    /** Moneda de la subcuenta en uso: euros o dólares (dólares si no se sabe). */
    currency() {
      const found = connections.find((c) => String(c.id) === current);
      return found?.currency === "EUR" ? "EUR" : "USD";
    },
    name() {
      const found = connections.find((c) => String(c.id) === current);
      return found ? found.name : "";
    },
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    reset() {
      connections = [];
      current = "";
      profile = null;
      reason = null;
      remember("");
    }
  };
  function notify() {
    for (const listener of [...listeners]) listener(current);
  }
  function friendly(error) {
    if (!navigator.onLine) return "Sin conexión. Se reintentará al volver la red.";
    if (error instanceof TypeError || error instanceof RangeError || error instanceof ReferenceError || error instanceof SyntaxError)
      return "No se pudo mostrar esta información. Vuelve a entrar en un momento.";
    return error?.message || "No se pudo completar. Vuelve a intentarlo.";
  }

  // agora/skeleton.js
  var rows = (n) => Array.from({ length: n }, (_, i) => `<div class="sk-row" style="--i:${i}"><span class="sk sk-avatar"></span><div><span class="sk sk-line w60"></span><span class="sk sk-line w90"></span></div></div>`).join("");
  var bubbles = () => ["in w55", "out w40", "in w70", "out w50"].map((b, i) => `<span class="sk sk-bubble ${b}" style="--i:${i}"></span>`).join("");
  var tiles = (n) => Array.from({ length: n }, (_, i) => `<div class="sk-tile" style="--i:${i}"><span class="sk sk-line w40"></span><span class="sk sk-number"></span></div>`).join("");
  var cards = (n) => Array.from({ length: n }, (_, i) => `<div class="sk-card" style="--i:${i}"><span class="sk sk-line w60"></span><span class="sk sk-line w30"></span></div>`).join("");
  var lines = (n) => Array.from({ length: n }, (_, i) => `<span class="sk sk-line ${["w90", "w70", "w80", "w50"][i % 4]}" style="--i:${i}"></span>`).join("");
  var KINDS = { list: rows, chat: bubbles, tiles, cards, lines };
  var skeleton = (kind, count = 5) => `<div class="sk-wrap sk-${kind}" role="status" aria-busy="true" aria-label="Cargando">${(KINDS[kind] || lines)(count)}</div>`;

  // agora/format.js
  var grouped = (options = {}) => new Intl.NumberFormat("es-ES", { useGrouping: "always", ...options });
  var number = (value) => grouped().format(Number(value) || 0);
  var currencyCode = () => workspace.currency();
  function money(value, { decimals = 2 } = {}) {
    if (value === null || value === void 0 || value === "" || !Number.isFinite(Number(value))) return null;
    return symbol() + " " + grouped({ minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(Number(value));
  }
  var symbol = () => workspace.currency() === "EUR" ? "€" : "US$";
  /** Si lo escrito parece un teléfono, lo deja sin espacios, guiones ni paréntesis; si no, no lo toca. */
  var searchText = (raw) => { const value = String(raw ?? "").trim(); return /^[+\d\s().-]+$/.test(value) && (value.match(/\d/g) || []).length >= 5 ? value.replace(/[\s().-]/g, "") : value; };

  // agora/won-alert.js
  var esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var state = null;
  var timer = null;
  var popupPending = false;
  var dialog = null;
  var relaxed = false;
  var gateFn = null;
  var wonAlertState = () => state;
  async function api(path, method = "GET", body = null) {
    const r = await fetch((window.AGORA_API || "/api/") + path, { method, cache: "no-store", headers: { "Content-Type": "application/json", ...workspace.me?.csrf && method !== "GET" ? { "X-CSRF-Token": workspace.me.csrf } : {} }, ...body ? { body: JSON.stringify(body) } : {} });
    let data = {};
    try {
      data = await r.json();
    } catch {
    }
    if (!r.ok) throw Object.assign(new Error(data.error || "No se pudo completar."), { status: r.status, code: data.code });
    return data;
  }
  let alertEpoch = 0;
  function startWonAlert(gate = null) {
    gateFn = gate;
    popupPending = true;
    relaxed = false;
    schedule(4e3);
  }
  function schedule(ms) {
    clearTimeout(timer);
    timer = setTimeout(check, ms);
  }
  window.addEventListener("agora:opportunity-edited", () => schedule(1500));
  ["agora:logout", "agora:account-changing"].forEach(event => window.addEventListener(event, () => {
    alertEpoch++;
    clearTimeout(timer);
    state = null;
    paintChrome();
    if (dialog?.open) dialog.close();
  }));
  async function check() {
    const epoch = alertEpoch;
    const connection = workspace.current();
    const app = document.querySelector("#app");
    if (!connection || !app || app.hidden) return;
    try {
      const alert2 = await api(`workspace/won-alert?connectionId=${encodeURIComponent(connection)}`);
      if (epoch !== alertEpoch || connection !== workspace.current()) return;
      state = { ...alert2, connection, total: state && state.connection === connection && state.total ? state.total : alert2.count };
      paintChrome();
      if (alert2.count > 0 && dialog?.open) openDialog();
      else if (alert2.count > 0 && popupPending && !window.agoraVentaGanada) { // Agora New App 2.12.13: en el ERP manda el formulario de venta (aviso «venta por completar»)
        popupPending = false;
        const urgent = !!alert2.escalate;
        Promise.resolve(gateFn ? gateFn(urgent ? "tutorial" : "all") : null).then(() => {
          if (state && state.count > 0 && state.connection === workspace.current()) openDialog();
        });
      } else if (alert2.count === 0) {
        popupPending = false;
        if (dialog?.open) finish();
      }
    } catch {
    }
  }
  function paintChrome() {
    const count = state?.count || 0;
    document.querySelectorAll('button[data-view="board"]').forEach((b) => {
      b.classList.toggle("has-alert", count > 0);
      if (count > 0) b.dataset.count = String(count);
      else delete b.dataset.count;
    });
    const bar = document.querySelector("#won-banner");
    if (bar) {
      if (count > 0 && !window.agoraVentaGanada) { // Agora New App 2.12.13: sin la franja del monto suelto; el ERP completa la venta entera
        bar.hidden = false;
        bar.classList.toggle("urgent", !!state.escalate);
        bar.innerHTML = `<p><b>${count === 1 ? "Tienes 1 venta ganada sin monto" : `Tienes ${count} ventas ganadas sin monto`}.</b> Cada venta necesita su monto para contar en el tablero y en las comisiones.</p><button type="button" class="primary" id="won-banner-go">Completar ahora</button>`;
        bar.querySelector("#won-banner-go").onclick = () => openDialog();
      } else {
        bar.hidden = true;
        bar.innerHTML = "";
      }
    }
    window.dispatchEvent(new CustomEvent("agora:won-alert", { detail: { count } }));
  }
  function mustFinish() {
    return !!state?.escalate && !relaxed && state?.canEdit !== false;
  }
  var daysText = (d) => d === null || d === void 0 ? "" : d < 1 ? "hoy" : d === 1 ? "hace 1 día" : `hace ${d} días`;
  function openDialog() {
    if (!state || state.count < 1) return;
    if (dialog && !dialog.open) delete dialog.dataset.focused;
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.id = "won-dialog";
      dialog.className = "won-dialog";
      document.body.append(dialog);
      dialog.addEventListener("cancel", (e) => {
        if (mustFinish()) e.preventDefault();
      });
      dialog.addEventListener("close", () => {
        if (mustFinish() && state?.count > 0) setTimeout(() => {
          if (!dialog.open) dialog.showModal();
        }, 0);
      });
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog && !mustFinish()) dialog.close();
      });
    }
    render();
    if (!dialog.open) dialog.showModal();
  }
  var symbol2 = () => workspace.currency() === "EUR" ? "€" : "$";
  function render() {
    const urgent = mustFinish();
    const total = state.total ?? state.count;
    const done = Math.max(0, total - state.count);
    const rows2 = (state.items || []).map((item) => {
      const late = state.days > 0 && (item.days || 0) >= state.days;
      return `<form class="won-item${late ? " late" : ""}" data-won-form="${esc(item.id)}">
      <div class="won-item-info"><strong>${esc(item.name || "Venta ganada")}</strong>
        <small>${esc([item.contactName, item.assignedName].filter(Boolean).join(" · "))}</small>
        <span class="won-age${late ? " late" : ""}">${esc(daysText(item.days) || "")}</span></div>
      ${state.canEdit === false ? '<small class="muted won-nopermit">Pide a un administrador que complete el monto.</small>' : `<div class="won-field"><label class="sr-only" for="won-v-${esc(item.id)}">Monto</label><span class="won-currency" aria-hidden="true">${symbol2()}</span><input id="won-v-${esc(item.id)}" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="0,00" autocomplete="off"><button class="primary won-save">Guardar</button></div>`}
      <p class="won-item-status" role="status"></p></form>`;
    }).join("");
    const more = state.count > (state.items || []).length ? `<p class="won-more">Y ${state.count - state.items.length} más. Complétalas en Oportunidades → Ganadas.</p>` : "";
    dialog.innerHTML = `<div class="won-sheet${urgent ? " urgent" : ""}">
    <header class="won-head">
      <h2>${state.count === 1 ? "Una venta ganada sin monto" : `${state.count} ventas ganadas sin monto`}</h2>
      <p>${urgent ? `Llevas <b>${state.oldestDays} días</b> con ventas sin monto. Complétalas para seguir: sin el monto, la venta no cuenta en el tablero ni en tu comisión.` : "Escribe el monto de cada venta. Sin él, la venta no cuenta en el tablero ni en tu comisión."}</p>
      ${total > 1 ? `<div class="won-progress" role="img" aria-label="${done} de ${total} completadas"><i style="width:${Math.round(done / total * 100)}%"></i></div><small>${done} de ${total} completadas</small>` : ""}
    </header>
    <div class="won-items">${rows2}</div>${more}
    <footer class="won-actions"><button type="button" class="link-button" id="won-go">Ver todas en Ganadas</button>
      <span class="won-actions-end">${urgent ? "" : '<button type="button" class="secondary" id="won-later">Más tarde</button>'}<button type="button" class="primary" id="won-save-all" hidden></button></span></footer></div>`;
    dialog.querySelector("#won-go").onclick = () => {
      if (!mustFinish()) dialog.close();
      workspace.pendingOppTab = "won";
      window.dispatchEvent(new CustomEvent("agora:goto", { detail: { view: "board" } }));
    };
    const later = dialog.querySelector("#won-later");
    if (later) later.onclick = () => dialog.close();
    dialog.querySelectorAll("[data-won-form]").forEach((form) => {
      form.onsubmit = (e) => {
        e.preventDefault();
        save(form);
      };
      form.querySelector("input")?.addEventListener("input", syncAll);
    });
    const all = dialog.querySelector("#won-save-all");
    if (all) all.onclick = saveAll;
    syncAll();
    const first = dialog.querySelector(".won-item input");
    if (first && !dialog.dataset.focused) {
      dialog.dataset.focused = "1";
      setTimeout(() => first.focus(), 50);
    }
  }
  function filled() {
    return [...dialog.querySelectorAll("[data-won-form]")].filter((f) => Number(f.querySelector("input")?.value) > 0);
  }
  function syncAll() {
    const all = dialog?.querySelector("#won-save-all");
    if (!all) return;
    const n = filled().length;
    all.hidden = n < 2;
    all.textContent = `Guardar ${n} ventas`;
  }
  async function saveAll() {
    const all = dialog.querySelector("#won-save-all");
    all.disabled = true;
    for (const form of filled()) await save(form, true);
    if (dialog?.open && state.count > 0) render();
  }
  async function save(form, quiet = false) {
    const id = form.dataset.wonForm, input = form.querySelector("input"), button = form.querySelector(".won-save"), status = form.querySelector(".won-item-status");
    const value = Number(input.value);
    if (!(value > 0)) {
      status.textContent = "Escribe un monto mayor que cero.";
      input.focus();
      return;
    }
    button.disabled = true;
    status.textContent = "Guardando…";
    try {
      const connection = encodeURIComponent(state.connection);
      await api(`workspace/opportunity/edit?connectionId=${connection}&opportunityId=${encodeURIComponent(id)}`, "POST", { monetaryValue: value, requestId: crypto.randomUUID().replace(/-/g, "") });
      state.total ??= state.count;
      state.items = state.items.filter((i) => i.id !== id);
      state.count = Math.max(0, state.count - 1);
      state.oldestDays = Math.max(0, ...state.items.map((i) => i.days || 0));
      state.escalate = state.days > 0 && state.oldestDays >= state.days && state.count > 0;
      paintChrome();
      window.dispatchEvent(new Event("agora:opportunity-edited"));
      form.classList.add("saved");
      if (state.count === 0) finish();
      else if (!quiet) setTimeout(() => {
        if (dialog?.open) render();
      }, 350);
    } catch (error) {
      button.disabled = false;
      status.textContent = friendly(error);
      if (error.status === 403) {
        relaxed = true;
        state.canEdit = false;
        render();
      }
    }
  }
  function finish() {
    if (!dialog) return;
    dialog.innerHTML = `<div class="won-sheet"><header class="won-head won-done"><h2>Ventas completas</h2><p>Todas tus ventas ganadas tienen su monto.</p></header></div>`;
    setTimeout(() => {
      if (dialog?.open) dialog.close();
    }, 1400);
  }

  // agora/arp-extra.js
  var esc2 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var UI = () => window.AgoraUI || {};
  var nf = new Intl.NumberFormat("es-VE", { maximumFractionDigits: 0 });
  var num = (v) => v === null || v === void 0 || !isFinite(Number(v)) ? "—" : nf.format(Number(v));
  var dinero = (v) => UI().usd ? UI().usd(v) : v === null || v === void 0 ? "—" : "US$ " + nf.format(Number(v));
  var rueda = (items, opc) => UI().donut ? UI().donut(items, opc) : "";
  var barras = (items) => UI().barras ? UI().barras(items) : "";
  function contra(hoy, ayer, { alReves = false } = {}) {
    if (ayer === null || ayer === void 0 || !isFinite(Number(ayer)) || Number(ayer) === 0) return "";
    const d = (Number(hoy) - Number(ayer)) / Number(ayer) * 100;
    if (!isFinite(d)) return "";
    const sube = d > 0, bueno = alReves ? !sube : sube;
    return `<span class="delta ${bueno ? "up" : "down"}">${sube ? "↑" : "↓"} ${nf.format(Math.abs(Math.round(d)))} %</span><span class="delta-t">frente a ayer</span>`;
  }
  var sec = (t, s = "", a = "") => s || a ? `<div class="t-sec-row"><div><h2 class="t-sec">${t}</h2>${s ? `<p>${s}</p>` : ""}</div>${a}</div>` : `<h2 class="t-sec">${t}</h2>`;
  var panelx = (t, s, body, extra = "") => `<section class="panel"><div class="panel-h"><div><h2 class="t-panel">${t}</h2>${s ? `<p>${s}</p>` : ""}</div>${extra}</div>${body}</section>`;
  var tile = (l, v, f = "", cls = "") => `<div class="micro ${cls}"><h3>${esc2(l)}</h3><p class="t-metric">${v}</p>${f ? `<span class="f">${f}</span>` : ""}</div>`;
  var cargando = (n) => `<div class="grid g2">${'<div class="micro"><span class="sk w60"></span><span class="sk big"></span></div>'.repeat(n)}</div>`;
  // Agora New App 2.10.0: «Inversión en anuncios» se mudó a Costos (pedido del usuario); el Tablero ya no tiene su lugar.
  // Agora New App 2.18.11: las tres ruedas del Dashboard se pueden ver como dona, barras o cifras (cada persona elige, se recuerda en este equipo)
  // y, para administración, cada asesor o fuente se abre para ver quiénes son.
  var VISTAS_REP = [["dona", "Dona"], ["barras", "Barras"], ["cifras", "Cifras"]];
  var repVista = (k) => { try { const v = localStorage.getItem("agora.rep." + k); return VISTAS_REP.some((x) => x[0] === v) ? v : "dona"; } catch (e) { return "dona"; } };
  var REP_DATOS = {};
  function repCuerpo(k) {
    const r = REP_DATOS[k]; if (!r) return "";
    const lista = r.items.filter((x) => Number(x.n) > 0).sort((a, b) => b.n - a.n);
    const ver = UI().verDetalle ? UI().verDetalle() : false;
    const v = repVista(k);
    if (!lista.length) return rueda([], r.opc);
    const suma = lista.reduce((a, b) => a + Number(b.n), 0);
    const pct = (n) => nf.format(Math.round(100 * n / suma)) + " %";
    let html;
    if (v === "barras") html = barras(lista.map((x) => ({ l: x.l, v: x.n, texto: num(x.n) })));
    else if (v === "cifras") html = `<div class="rep-cif">${lista.map((x) => `<div class="rep-c"><span>${esc2(x.l)}</span><b>${num(x.n)}</b><small>${pct(x.n)}</small></div>`).join("")}<div class="rep-c rep-tot"><span>Total</span><b>${num(suma)}</b><small>100 %</small></div></div>`;
    else html = rueda(lista, r.opc);
    // Lo clicable: filas de la leyenda, barras o cifras, en el mismo orden que la lista.
    if (ver) html = `<div class="rep-clic" data-rep-k="${k}">${html}</div>`;
    return html;
  }
  function reparto(k, titulo, sub, items, opc) {
    REP_DATOS[k] = { titulo, items, opc };
    const v = repVista(k);
    const sel = `<div class="rep-sel" role="group" aria-label="Ver como">${VISTAS_REP.map(([c, t]) => `<button type="button" class="rep-b${c === v ? " on" : ""}" data-rep-v="${c}" data-rep-k="${k}" aria-pressed="${c === v}">${t}</button>`).join("")}</div>`;
    const ayuda = UI().verDetalle && UI().verDetalle() && items.some((x) => x.det && x.det.length) ? " Toca un nombre para ver quiénes." : "";
    return panelx(titulo, sub + ayuda, `${sel}<div class="rep-body" data-rep="${k}">${repCuerpo(k)}</div>`).replace('<section class="panel">', `<section class="panel rep" data-rep-panel="${k}">`);
  }
  function repDetalle(k, i) {
    const r = REP_DATOS[k]; if (!r) return;
    const lista = r.items.filter((x) => Number(x.n) > 0).sort((a, b) => b.n - a.n);
    const it = lista[i]; if (!it) return;
    const det = it.det || [];
    const hora = (iso) => { if (!iso) return ""; const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleTimeString("es-VE", { hour: "numeric", minute: "2-digit" }); };
    let cuerpo;
    if (!det.length) cuerpo = `<p class="empty empty-sobrio">No hay detalle para mostrar todavía.</p>`;
    else if (k === "sinleer") cuerpo = `<ul class="dn-items">${det.map((c) => `<li><button type="button" data-dn-conv="${esc2(c.id)}"><span class="dn-n">${esc2(c.nombre || "Sin nombre")}</span><span class="dn-m">${esc2(c.ultimo || "")}</span><span class="dn-h">${hora(c.hora)}${c.sinLeer > 1 ? ` · ${num(c.sinLeer)} sin leer` : ""}</span></button></li>`).join("")}</ul>`;
    else cuerpo = `<ul class="dn-items">${det.map((c) => `<li><button type="button" data-dn-cont="${esc2(c.id || "")}"${c.id ? "" : " disabled"}><span class="dn-n">${esc2(c.nombre || "Sin nombre")}</span><span class="dn-m">${esc2(k === "fuente" ? c.asesor || "" : c.fuente || "")}</span><span class="dn-h">${hora(c.hora)}</span></button></li>`).join("")}</ul>`;
    const mas = it.n > det.length && det.length ? `<p class="dn-mas">Se muestran ${num(det.length)} de ${num(it.n)}.</p>` : "";
    UI().modal && UI().modal(`${r.titulo}: ${it.l}`, `${num(it.n)} ${k === "sinleer" ? (it.n === 1 ? "conversación sin leer" : "conversaciones sin leer") : it.n === 1 ? "lead de hoy" : "leads de hoy"}`, cuerpo + mas);
  }
  if (!window.__agoraRep) {
    window.__agoraRep = true;
    document.addEventListener("click", (e) => {
      const t = e.target;
      const b = t.closest?.("[data-rep-v]");
      if (b) {
        const k = b.dataset.repK;
        try { localStorage.setItem("agora.rep." + k, b.dataset.repV); } catch (x) {}
        const panel = b.closest("[data-rep-panel]");
        panel?.querySelectorAll("[data-rep-v]").forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
        const body = panel?.querySelector("[data-rep]"); if (body) body.innerHTML = repCuerpo(k);
        return;
      }
      const cv = t.closest?.("[data-dn-conv]"); if (cv) { UI().irConversacion && UI().irConversacion(cv.dataset.dnConv); return; }
      const ct = t.closest?.("[data-dn-cont]"); if (ct) { UI().irContacto && UI().irContacto(ct.dataset.dnCont); return; }
      const zona = t.closest?.(".rep-clic"); if (!zona) return;
      const k = zona.dataset.repK;
      const fila = t.closest(".dn-lg li, .bar-row, .rep-c:not(.rep-tot), circle[data-i]");
      if (!fila) return;
      const filas = [...zona.querySelectorAll(".dn-lg li, .bar-row, .rep-c:not(.rep-tot)")];
      const i = fila.dataset.i !== undefined ? Number(fila.dataset.i) : filas.indexOf(fila);
      if (i >= 0) repDetalle(k, i);
    });
  }
  var slotsDia = () => '<div id="arp-dia"></div>';
  var slotEficacia = () => '<div id="arp-efi"></div>';
  function pintarDia(nodo, d) {
    if (!d) {
      nodo.innerHTML = "";
      return;
    }
    const semaforo = d.slaIncumplido === 0 ? "ok" : d.slaIncumplido <= (d.slaTolerancia ?? 3) ? "warn" : "bad";
    const meta = d.slaMetaTexto || "5 min";
    const total = Math.max(1, d.conversacionesDia || d.slaIncumplido || 1);
    const enMeta = Math.round(100 * (1 - (d.slaIncumplido || 0) / total));
    nodo.innerHTML = `${sec("Operación del día", "Lo que está esperando respuesta ahora mismo y de dónde viene.")}
    <div class="grid g-hero">
      <section class="hero">
        <div>
          <p class="t-label">Tiempo de respuesta promedio (SLA)</p>
          <p class="t-hero" style="margin-top:10px">${esc2(d.slaPromedio || "—")}</p>
          <p class="f">${contra(d.slaPromedioSeg, d.slaPromedioSegAyer, { alReves: true }) || "Primer día con medición."} · La meta es responder en menos de ${esc2(meta)}.</p>
        </div>
        <div class="goal">
          <div class="pair"><span>Dentro de la meta</span><b class="${semaforo === "bad" ? "down" : semaforo === "ok" ? "up" : ""}">${enMeta} %</b></div>
          <div class="track" role="img" aria-label="Dentro de la meta: ${enMeta} %"><span class="fill ${semaforo}" style="width:${Math.max(3, enMeta)}%"></span></div>
          <p class="f">${d.slaIncumplido ? `${num(d.slaIncumplido)} de ${num(d.conversacionesDia)} pasaron de ${esc2(meta)} sin respuesta.` : "Hoy todas se respondieron dentro de la meta."}</p>
          <div class="lts"><span class="lt lt-ok"><i aria-hidden="true"></i>En meta ${num((d.conversacionesDia || 0) - (d.slaIncumplido || 0))}</span><span class="lt lt-bad"><i aria-hidden="true"></i>Fuera de meta ${num(d.slaIncumplido)}</span></div>
        </div>
      </section>
      <div class="grid g2">
        ${tile("Sin leer ahora", num(d.sinLeer), contra(d.sinLeer, d.sinLeerAyer, { alReves: true }) || "Conversaciones que nadie ha abierto")}
        ${tile("Leads del día", num(d.leads), contra(d.leads, d.leadsAyer))}
        ${tile("Primera respuesta más lenta", esc2(d.peorRespuesta || "—"), d.peorAsesor ? `De ${esc2(d.peorAsesor)}` : "Sin registro")}
        ${tile("Conversaciones atendidas", num(d.atendidas), `${num(d.conversacionesDia)} abiertas hoy`)}
      </div>
    </div>
    <div class="grid g3 mt">
      ${reparto("sinleer", "Sin leer por asesor", "Quién tiene conversaciones esperando.", (d.sinLeerPorAsesor || []).map((x) => ({ l: x.nombre, n: x.n, det: x.detalle })), { rotulo: "Conversaciones sin leer por asesor", vacio: "Nadie tiene conversaciones sin leer ahora." })}
      ${reparto("fuente", "Fuente de los leads", "Por dónde entraron hoy.", (d.leadsPorFuente || []).map((x) => ({ l: x.fuente, n: x.n, det: x.detalle })), { rotulo: "Fuente de los leads", vacio: d.leads === null || d.leads === void 0 ? "Todavía no hay datos de leads para hoy." : "Hoy todavía no entró ningún lead." })}
      ${reparto("ejecutivo", "Leads por ejecutivo", "A quién le tocaron.", (d.leadsPorUsuario || []).map((x) => ({ l: x.nombre, n: x.n, det: x.detalle })), { rotulo: "Leads asignados por ejecutivo", vacio: d.leads === null || d.leads === void 0 ? "Todavía no hay datos de leads para hoy." : "Hoy no se asignó ningún lead." })}
    </div>`;
  }
  // Agora New App 2.10.0: Costos dibuja «Inversión en anuncios» con este mismo código.
  window.AgoraPintarAds = (nodo, a, periodoTexto) => pintarAds(nodo, a, periodoTexto);
  function pintarAds(nodo, a, periodoTexto) {
    if (!a) {
      nodo.innerHTML = "";
      return;
    }
    if (a.estado && a.estado !== "ok") {
      const porque = {
        expired: ["La conexión con Meta venció", "Hay que volver a autorizarla para seguir trayendo el gasto, las impresiones y las campañas."],
        not_connected: ["No hay cuenta publicitaria conectada", "Conecta la cuenta de Meta para ver aquí lo invertido cada día."],
        permission: ["Falta permiso para leer los anuncios", "La clave de la cuenta no alcanza a los anuncios. Pídelo a quien administra la cuenta publicitaria."]
      }[a.estado] || ["No se pudo leer la cuenta publicitaria", "Vuelve a intentarlo en un momento."];
      nodo.innerHTML = `${sec("Inversión en anuncios", "Lo que se está invirtiendo en Meta y qué devuelve.")}
      ${panelx(esc2(porque[0]), "", `<p class="empty"><b>${esc2(porque[0])}</b>${esc2(porque[1])}<br><a class="btn btn-sm btn-cta" href="/ajustes">Ir a Ajustes</a></p>`)}`;
      return;
    }
    const consumido = a.presupuestoMes ? Math.min(100, Math.round(Number(a.mes) / Number(a.presupuestoMes) * 100)) : null;
    const campanas = (a.campanas || []).slice(0, 6);
    nodo.innerHTML = `${sec("Inversión en anuncios", `Lo invertido en Meta y lo que devuelve. Actualizado ${esc2(a.actualizado || "hoy")}.`)}
    <div class="grid g-hero">
      <section class="hero">
        <div>
          <p class="t-label">Invertido en ${esc2(periodoTexto)}</p>
          <p class="t-hero" style="margin-top:10px">${esc2(dinero(a.mes))}</p>
          <p class="f">Hoy van ${esc2(dinero(a.dia))}${a.diaAyer !== void 0 ? ` · ayer ${esc2(dinero(a.diaAyer))}` : ""}.</p>
        </div>
        <div class="goal">
          ${a.presupuestoMes ? `<div class="pair"><span>Presupuesto del mes</span><b>${esc2(dinero(a.presupuestoMes))}</b></div>
          <div class="track" role="img" aria-label="Presupuesto consumido: ${consumido} %"><span class="fill ${consumido > 95 ? "bad" : consumido > 80 ? "warn" : ""}" style="width:${consumido}%"></span></div>
          <p class="f">Llevas ${consumido} % del presupuesto. Quedan ${esc2(dinero(Number(a.presupuestoMes) - Number(a.mes)))}.</p>` : '<p class="f">No hay presupuesto fijado para el mes. Se puede indicar en «Editar costos o números».</p>'}
        </div>
      </section>
      <div class="grid g2">
        ${tile("Impresiones", num(a.impresiones), a.clics !== void 0 ? `${num(a.clics)} clics` : "")}
        ${tile("Coste por conversión", esc2(dinero(a.costePorConversion)), `${num(a.conversiones)} conversiones`)}
        ${tile("Coste por lead", esc2(dinero(a.costePorLead)), "Inversión entre leads del día")}
        ${tile("Retorno por cada 100", esc2(dinero(a.retornoPorCien)), a.retornoPorCien == null ? "Se calcula con lo vendido del mes: «Ventas por cada 100 invertido», en Rentabilidad del Dashboard" : "Vendido entre invertido, por cien")}
      </div>
    </div>
    <div class="mt">${panelx(
      "Campañas por gasto",
      "Las que más consumen en el periodo.",
      barras(campanas.map((c) => ({ l: c.nombre, v: Number(c.gasto) || 0, texto: dinero(c.gasto) + (c.conversiones ? ` · ${num(c.conversiones)} conv.` : "") })))
    )}</div>`;
  }
  function pintarEficacia(nodo, e, { onFiltro } = {}) {
    if (!e) {
      nodo.innerHTML = "";
      return;
    }
    const sel = (id, rotulo, opciones, valor) => `<label class="fld">${rotulo}<select data-efi="${id}">${opciones.map((o) => `<option value="${esc2(o.id)}" ${String(o.id) === String(valor) ? "selected" : ""}>${esc2(o.nombre)}</option>`).join("")}</select></label>`;
    const metaDias = Number(e.metaDias) || 0;
    const dias = Number(e.duracionPromedioDias);
    const tono = !metaDias ? "" : dias <= metaDias ? "ok" : dias <= metaDias * 1.3 ? "warn" : "bad";
    nodo.innerHTML = `${sec(
      "Eficacia de ventas",
      "Cuánto tarda un cierre, cuánto deja y a qué ritmo entra.",
      `<div class="acts">${sel("pipeline", "Embudo", [{ id: "", nombre: "Todos los embudos" }, ...e.pipelines || []], e.pipelineId)}${sel("user", "Ejecutivo", [{ id: "", nombre: "Todo el equipo" }, ...e.usuarios || []], e.userId)}</div>`
    )}
    <div class="grid g-hero">
      <section class="hero">
        <div>
          <p class="t-label">Tiempo de cierre promedio</p>
          <p class="t-hero" style="margin-top:10px">${esc2(e.duracionTexto || "—")}</p>
          <p class="f">${metaDias ? `La meta es cerrar en ${num(metaDias)} días.` : "Sin meta de cierre fijada."} ${e.cerradas ? `Sobre ${num(e.cerradas)} ventas cerradas.` : ""}</p>
        </div>
        <div class="goal">
          ${metaDias ? `<div class="pair"><span>Frente a la meta</span><b class="${tono === "bad" ? "down" : tono === "ok" ? "up" : ""}">${dias <= metaDias ? "−" : "+"}${num(Math.abs(dias - metaDias))} días</b></div>
          <div class="track" role="img" aria-label="Tiempo de cierre frente a la meta"><span class="fill ${tono}" style="width:${Math.max(4, Math.min(100, Math.round(metaDias / Math.max(dias, 1) * 100)))}%"></span></div>` : ""}
          <p class="f">La velocidad dice cuánto valor entra al mes con el ritmo de hoy.</p>
        </div>
      </section>
      <div class="grid g2">
        ${tile("Valor cerrado", esc2(dinero(e.valorTotal)), `${num(e.cerradas)} ventas en el periodo`)}
        ${tile("Velocidad de venta", `${esc2(dinero(e.velocidad))}<small class="por">/mes</small>`, "Al ritmo actual de cierre")}
        ${tile("Ticket promedio", esc2(dinero(e.ticket)), "Valor entre ventas cerradas")}
        ${tile("Tasa de cierre", e.tasaCierre === null || e.tasaCierre === void 0 ? "—" : `${num(e.tasaCierre)} %`, "De las oportunidades trabajadas")}
      </div>
    </div>
    ${(e.porUsuario || []).length ? `<div class="mt">${panelx(
      "Por ejecutivo",
      "Quién cierra más rápido y cuánto deja.",
      `<div class="tw stack"><table><thead><tr><th scope="col">Ejecutivo</th><th scope="col" class="n">Cerradas</th><th scope="col" class="n">Valor</th><th scope="col" class="n">Días al cierre</th><th scope="col">Frente a la meta</th></tr></thead>
      <tbody>${e.porUsuario.map((u) => {
        const t = !metaDias ? "" : u.dias <= metaDias ? "ok" : u.dias <= metaDias * 1.3 ? "warn" : "bad";
        return `<tr><th scope="row">${esc2(u.nombre)}</th><td class="n" data-label="Cerradas">${num(u.cerradas)}</td><td class="n" data-label="Valor">${esc2(dinero(u.valor))}</td><td class="n" data-label="Días">${num(u.dias)}</td>
          <td data-label="Frente a la meta"><span class="cell-bar"><span class="track">${metaDias ? `<span class="fill ${t}" style="width:${Math.max(4, Math.min(100, Math.round(metaDias / Math.max(u.dias, 1) * 100)))}%"></span>` : ""}</span><b>${metaDias ? u.dias <= metaDias ? "En meta" : "+" + num(u.dias - metaDias) + " d" : "—"}</b></span></td></tr>`;
      }).join("")}</tbody></table></div>`
    )}</div>` : ""}`;
    nodo.querySelectorAll("[data-efi]").forEach((s) => {
      s.onchange = () => onFiltro?.({ pipelineId: nodo.querySelector('[data-efi="pipeline"]')?.value || "", userId: nodo.querySelector('[data-efi="user"]')?.value || "" });
    });
  }
  async function pintarExtras(container, { connection, period, request: request6, active }) {
    const dia = container.querySelector("#arp-dia");
    const ads = container.querySelector("#arp-ads");
    const efi = container.querySelector("#arp-efi");
    if (dia) dia.innerHTML = cargando(2);
    if (ads) ads.innerHTML = cargando(2);
    const hoy = new Date(Date.now() - (/* @__PURE__ */ new Date()).getTimezoneOffset() * 6e4).toISOString().slice(0, 10); // Agora New App: el día local, no el de Londres
    const q = `connectionId=${encodeURIComponent(connection)}&period=${encodeURIComponent(period)}&date=${hoy}`;
    const periodoTexto = (window.AgoraUI?.mesNombre ? window.AgoraUI.mesNombre(period) : period).toLowerCase();
    const traer = async (ruta) => {
      try {
        return await request6(ruta);
      } catch {
        return null;
      }
    };
    const [d, a] = await Promise.all([traer(`workspace/dia?${q}`), traer(`workspace/ads?${q}`)]);
    // Agora New App 2.9.6: «Campañas por gasto» usa las mismas campañas de Meta que Embudo y publicidad (antes salía vacío con inversión).
    if (a && a.estado === "ok" && !(a.campanas || []).length) {
      const cm = await traer(`workspace/campanas?mes=${encodeURIComponent(period)}`);
      if (cm && Array.isArray(cm.campanas)) a.campanas = cm.campanas.filter((c) => Number(c.inversion) > 0).map((c) => ({ nombre: c.nombre, gasto: c.inversion, conversiones: c.resultados }));
    }
    if (!active()) return;
    if (dia) pintarDia(dia, d);
    if (ads) pintarAds(ads, a, periodoTexto);
    if (window.AgoraUI) {
      window.AgoraUI.guardarDia?.(d);
      window.AgoraUI.guardarAds?.(a);
    }
    if (!efi) return;
    let filtro = { pipelineId: "", userId: "" };
    const cargarEfi = async () => {
      efi.innerHTML = cargando(2);
      const e = await traer(`workspace/eficacia?${q}&pipelineId=${encodeURIComponent(filtro.pipelineId)}&userId=${encodeURIComponent(filtro.userId)}`);
      if (!active()) return;
      pintarEficacia(efi, e, { onFiltro: (f) => {
        filtro = f;
        cargarEfi();
      } });
      window.AgoraUI?.guardarEficacia?.(e);
    };
    await cargarEfi();
  }

  // agora/dashboard.js
  var money2 = (value) => money(value);
  var esc3 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var asList = (value) => Array.isArray(value) ? value : [];
  var MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var pad2 = (n) => String(n).padStart(2, "0");
  var ymd = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  var addDays = (d, n) => {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
  };
  var PRESETS = [["today", "Hoy"], ["yesterday", "Ayer"], ["week", "7 días"], ["d30", "30 días"], ["month", "Este mes"], ["prev", "Mes anterior"], ["monthpick", "Otro mes"], ["custom", "Rango"]];
  function periodOf(sel, now = /* @__PURE__ */ new Date()) {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const cur = ymd(today).slice(0, 7);
    const monthly = (y, m) => {
      const last = new Date(y, m + 1, 0);
      return { from: ymd(new Date(y, m, 1)), to: ymd(last < today ? last : today), month: `${y}-${pad2(m + 1)}` };
    };
    switch (sel?.kind) {
      case "yesterday": {
        const d = addDays(today, -1);
        return { from: ymd(d), to: ymd(d), month: cur, label: "ayer" };
      }
      case "week":
        return { from: ymd(addDays(today, -6)), to: ymd(today), month: cur, label: "últimos 7 días" };
      case "d30":
        return { from: ymd(addDays(today, -29)), to: ymd(today), month: cur, label: "últimos 30 días" };
      case "month":
        return { ...monthly(today.getFullYear(), today.getMonth()), label: "este mes" };
      case "prev": {
        const p = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        return { ...monthly(p.getFullYear(), p.getMonth()), label: "mes anterior" };
      }
      case "monthpick": {
        const m = /^(\d{4})-(\d{2})$/.exec(sel.month || "");
        if (m) {
          const r = monthly(Number(m[1]), Number(m[2]) - 1);
          return { ...r, label: monthNameShort(r.month) };
        }
        return { ...monthly(today.getFullYear(), today.getMonth()), label: "este mes" };
      }
      case "custom": {
        const ok = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || "");
        if (ok(sel.from) && ok(sel.to) && sel.from <= sel.to) return { from: sel.from, to: sel.to, month: sel.to.slice(0, 7) > cur ? cur : sel.to.slice(0, 7), label: `${dayLabel(sel.from)} – ${dayLabel(sel.to)}` };
        return { from: ymd(today), to: ymd(today), month: cur, label: "hoy" };
      }
      default:
        return { from: ymd(today), to: ymd(today), month: cur, label: "hoy" };
    }
  }
  var dayLabel = (v) => {
    const [y, m, d] = v.split("-").map(Number);
    return `${d} ${MONTHS[m - 1].slice(0, 3)}${y !== (/* @__PURE__ */ new Date()).getFullYear() ? " " + y : ""}`;
  };
  var cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  var monthOptions = (selected, count = 24) => {
    const now = /* @__PURE__ */ new Date(), seen = [];
    for (let i = 0; i < count; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      seen.push(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}`);
    }
    if (selected && /^\d{4}-\d{2}$/.test(selected) && !seen.includes(selected)) seen.push(selected);
    return seen.map((v) => {
      const [y, m] = v.split("-");
      return `<option value="${v}"${v === selected ? " selected" : ""}>${cap(MONTHS[Number(m) - 1])} ${y}</option>`;
    }).join("");
  };
  var monthNameShort = (p) => {
    const [y, m] = String(p).split("-");
    return MONTHS[Number(m) - 1] ? `${MONTHS[Number(m) - 1]} ${y}` : p;
  };
  var monthName = (period) => {
    const [y, m] = String(period || "").split("-");
    return MONTHS[Number(m) - 1] ? `${MONTHS[Number(m) - 1]} de ${y}` : period;
  };
  async function request(path, method = "GET", csrf2 = "", body = null) {
    const r = await fetch((window.AGORA_API || "/api/") + path, { method, cache: "no-store", ...body !== null ? { body: JSON.stringify(body) } : {}, headers: { "Content-Type": "application/json", ...csrf2 ? { "X-CSRF-Token": csrf2 } : {} } });
    let data;
    try {
      data = await r.json();
    } catch {
      throw Object.assign(Error(`El servidor devolvió una respuesta no válida (HTTP ${r.status}).`), { status: r.status });
    }
    if (!r.ok) throw Object.assign(Error((data.error || "Error de conexión") + (data.retryAfter ? ` Espera ${data.retryAfter} segundos.` : "")), { status: r.status, code: data.code, retryAfter: Number(data.retryAfter) || 0 }); // Agora New App 2.42.0: retryAfter
    return data;
  }
  var compact = new Intl.NumberFormat("es-ES", { notation: "compact", maximumFractionDigits: 1 });
  var tip = (html) => ` data-tip="${esc3(html)}"`;
  var niceMax = (v) => {
    const p = 10 ** Math.floor(Math.log10(v || 1)), n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  };
  function metric(label, value, note, cls = "", hiddenByDefault = false) {
    return `<div class="micro ${cls}"${hiddenByDefault ? ' data-tg-default="off" style="display:none!important"' : ""}><h3>${esc3(label)}</h3><p class="t-metric">${value === null || value === void 0 ? "—" : esc3(value)}</p>${note ? `<span class="f">${typeof note === "object" ? note.html : esc3(note)}</span>` : ""}</div>`;
  }
  var metricGrid = (items) => `<div class="grid g2">${items.map((html, i) => items.length % 2 === 1 && i === items.length - 1 ? html.replace('class="micro ', 'class="micro span2 ') : html).join("")}</div>`;
  var panel = (title, sub, body, extra = "") => `<section class="panel"><div class="panel-h"><div><h2 class="t-panel">${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>${extra}</div>${body}</section>`;
  var sec2 = (title, sub = "", acts = "") => sub || acts ? `<div class="t-sec-row"><div><h2 class="t-sec">${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>${acts}</div>` : `<h2 class="t-sec">${title}</h2>`;
  var empty = (title, text = "") => `<p class="empty"><b>${esc3(title)}</b>${esc3(text)}</p>`;
  function bars(items, { max } = {}) {
    const top = max ?? Math.max(1, ...items.map((i) => Math.max(i.v || 0, i.t || 0)));
    return `<div class="bars">${items.map((i) => `<div class="bar-row"${tip(i.tip || `<b>${esc3(i.l)}</b><br>${esc3(i.label)}`)}><span class="lab" title="${esc3(i.l)}">${esc3(i.l)}</span><span class="track"><span class="fill ${esc3(i.kind || "")}" style="width:${Math.min(100, 100 * (i.v || 0) / top)}%"></span>${i.t != null ? `<span class="target" style="left:${Math.min(100, 100 * i.t / top)}%"></span>` : ""}</span><span class="val">${esc3(i.label)}${i.small ? `<small>${esc3(i.small)}</small>` : ""}</span></div>`).join("")}</div>`;
  }
  function waterfall(p) {
    const sales = Number(p.sales) || 0;
    if (sales <= 0) return empty("Todavía no hay nada cerrado este mes.");
    const ads = p.ads === null || p.ads === void 0 ? null : Number(p.ads);
    const commissions = Number(p.commissions) || 0;
    const profit = p.profit === null || p.profit === void 0 ? null : Number(p.profit);
    const afterAds = ads === null ? sales : sales - ads;
    const afterCom = afterAds - commissions;
    const narrow = innerWidth < 760;
    const share = (v) => `${number(Math.round(Math.abs(v) / sales * 100))} % de las ventas`;
    const steps = [
      { l: "Ventas", a: 0, b: sales, color: "var(--c-deep)", text: money2(sales), tip: `<b>Ventas</b><br>${esc3(money2(sales))}` },
      { l: narrow ? "Publicidad" : "Publicidad y gastos", a: sales, b: afterAds, missing: ads === null, color: "var(--muted-2)", text: ads === null ? "" : "−" + money2(ads), tip: ads === null ? "<b>Publicidad y gastos</b><br>Falta el dato" : `<b>Publicidad y gastos</b><br>−${esc3(money2(ads))}<br>${share(ads)}` },
      { l: "Comisiones", a: afterAds, b: afterCom, color: "var(--muted-2)", text: "−" + money2(commissions), tip: `<b>Comisiones</b><br>−${esc3(money2(commissions))}<br>${share(commissions)}` },
      { l: "Ganancia", a: 0, b: profit ?? 0, missing: profit === null, color: (profit ?? 0) < 0 ? "var(--bad-solid)" : "var(--brand)", text: profit === null ? "" : (profit < 0 ? "−" : "") + money2(Math.abs(profit)), tip: profit === null ? "<b>Ganancia</b><br>Falta el dato" : `<b>Ganancia</b><br>${profit < 0 ? "−" : ""}${esc3(money2(Math.abs(profit)))}${profit > 0 ? "<br>" + share(profit) : ""}` }
    ];
    const ends = steps.flatMap((s) => s.missing ? [0] : [s.a, s.b]);
    const hi = niceMax(Math.max(sales, ...ends)), lowest = Math.min(0, ...ends), lo = lowest < 0 ? -niceMax(-lowest) : 0;
    const W = narrow ? 400 : 600, H = 260, L = narrow ? 44 : 54, R = 12, T = 30, B = 34, w = W - L - R, ih = H - T - B;
    const y = (v) => T + ih - (v - lo) / (hi - lo) * ih, x = (i) => L + (i + 0.5) * w / steps.length, bw = Math.min(66, w / steps.length * 0.56);
    let g = "";
    for (let k = 0; k <= 4; k++) {
      const v = lo + (hi - lo) * k / 4;
      g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${esc3(compact.format(v))}</text>`;
    }
    if (lo < 0) g += `<line class="zero" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>`;
    steps.forEach((s, i) => {
      const cx = x(i);
      if (s.missing) {
        g += `<rect class="miss" x="${cx - bw / 2}" y="${y(0) - 34}" width="${bw}" height="34" rx="6"/><text class="dl" x="${cx}" y="${y(0) - 42}" text-anchor="middle">Falta el dato</text>`;
      } else {
        const top = y(Math.max(s.a, s.b)), height = Math.max(3, Math.abs(y(s.a) - y(s.b)));
        g += `<rect x="${cx - bw / 2}" y="${top}" width="${bw}" height="${height}" rx="6" fill="${s.color}"/><text class="dl" x="${cx}" y="${top - 7}" text-anchor="middle">${esc3(s.text)}</text>`;
        if (i < steps.length - 1) g += `<line class="link" x1="${cx + bw / 2}" x2="${x(i + 1) - bw / 2}" y1="${y(s.b)}" y2="${y(s.b)}"/>`;
      }
      g += `<text x="${cx}" y="${H - 10}" text-anchor="middle">${esc3(s.l)}</text>`;
      g += `<rect class="hit" x="${cx - w / steps.length / 2}" y="${T}" width="${w / steps.length}" height="${ih}"${tip(s.tip)}/>`;
    });
    const summary = `Ventas ${money2(sales)}${ads === null ? "" : ", publicidad y gastos " + money2(ads)}, comisiones ${money2(commissions)}${profit === null ? "" : ", ganancia " + money2(profit)}`;
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="De las ventas del mes a la ganancia. ${esc3(summary)}">${g}</svg>`;
  }
  function commissionText(rule, word = "cierres") {
    if (!rule) return "10 %";
    const one = String(word).replace(/s$/, "");
    return rule.kind === "per_closing" ? `${money2(rule.amount)} por ${one}` : `${number(rule.amount)} %`;
  }
  function origin(month, word) {
    const one = String(word).replace(/s$/, "");
    const rule = month.commission || { kind: "percent", amount: 10 };
    const commission = rule.kind === "per_closing" ? `el monto fijo por ${one} (${money2(rule.amount)}) por el número de ${word}` : `el ${number(rule.amount)} % de las ventas`;
    const row = (name2, text) => `<li><b>${esc3(name2)}</b>${esc3(text)}</li>`;
    return `<details class="origin"><summary>¿De dónde salen estas cifras?</summary><ul>
    ${row("Ventas y " + word + ": ", "lo ganado en el mes en tu cuenta, más lo que se marca como «¿Venta ganada?» desde Ágora. Cada venta cuenta en el mes en que se cierra.")}
    ${row("Leads: ", "los que la cuenta le asignó a cada quien dentro del mes. Un lead cuenta en el mes en que se asignó, no en el que entró.")}
    ${row("Conversión: ", "los " + word + " de cada quien entre sus leads asignados del mes, por cien. El total del equipo usa la suma de los dos, no el promedio de los porcentajes.")}
    ${row("Publicidad: ", "lo gastado en la cuenta publicitaria de Meta conectada durante el mes, más lo que escribas en «Editar costos o números» como otros gastos.")}
    ${row("Comisiones: ", "calculadas con " + commission + ". La regla la fija el administrador en Conexiones y vale desde el mes en que se cambia.")}
    ${row("Ganancia: ", "ventas menos publicidad y comisiones.")}
    ${row("Ganancia real del mes: ", "la ganancia menos los costos fijos que escribes en «Editar costos o números».")}
    ${row("Costo por " + one + ": ", "publicidad entre el número de " + word + ".")}
    ${row("Ventas por cada 100 invertido: ", "ventas entre publicidad, por cien.")}
    ${row("Vendedores: ", "el equipo de tu cuenta. Quienes administran no aparecen aquí, pero lo que cierran sí cuenta en el total.")}
    ${row("Metas y costos fijos: ", "los escribes tú en «Editar costos o números»; se guardan por subcuenta y por mes.")}
  </ul></details>`;
  }
  var STATES = { lograda: ["Meta lograda", "ok"], cerca: ["Cerca de la meta", "warn"], apoyo: ["Necesita apoyo", "bad"], "sin-meta": ["Sin meta fijada", "none"] };
  var lamp = (state2) => {
    const [label, kind] = STATES[state2] || STATES["sin-meta"];
    return `<span class="lt lt-${kind}"><i aria-hidden="true"></i>${esc3(label)}</span>`;
  };
  function teamTable(data) {
    const rows2 = asList(data.team);
    if (!rows2.length) return empty("Todavía no hay equipo importado en esta cuenta.");
    const word = data.settings?.closingWord || "cierres";
    const heading = word[0].toUpperCase() + word.slice(1);
    const cell = (value) => value === null || value === void 0 ? "—" : esc3(money2(value));
    const diff = (value) => value === null || value === void 0 ? "—" : `<span class="${Number(value) < 0 ? "down" : "up"}">${Number(value) >= 0 ? "+" : "−"}${esc3(money2(Math.abs(value)))}</span>`;
    const kindOf = (progress) => progress === null || progress === void 0 ? "" : progress >= data.settings.green ? "ok" : progress >= data.settings.amber ? "warn" : "bad";
    const leadsDe = (row) => row.leads === null || row.leads === void 0 ? null : Number(row.leads);
    const tasa = (cierres, leads) => leads ? Math.round((Number(cierres) || 0) / leads * 1e3) / 10 : null;
    const tasaCell = (v) => v === null ? '<span class="muted">—</span>' : `${number(v)} %`;
    const leadsEquipo = rows2.reduce((suma, row) => leadsDe(row) === null ? suma : suma + leadsDe(row), 0);
    const body = rows2.map((row) => {
      const width = Math.max(0, Math.min(100, Number(row.progress) || 0));
      return `<tr><th scope="row">${esc3(row.name)}</th><td class="n" data-label="Leads">${leadsDe(row) === null ? '<span class="muted">—</span>' : number(leadsDe(row))}</td><td class="n" data-label="${esc3(heading)}">${number(row.closings)}</td><td class="n" data-label="Conversión">${tasaCell(tasa(row.closings, leadsDe(row)))}</td><td class="n" data-label="Meta">${cell(row.goal)}</td><td class="n" data-label="Vendido">${cell(row.sold)}</td>
      <td class="n" data-label="Diferencia">${diff(row.difference)}</td>
      <td data-label="Avance"><span class="cell-bar"><span class="track">${row.progress === null || row.progress === void 0 ? "" : `<span class="fill ${kindOf(row.progress)}" style="width:${width}%"></span>`}</span><b>${row.progress === null ? "—" : number(Math.round(row.progress)) + " %"}</b></span></td>
      <td data-label="Estado">${lamp(row.state)}</td></tr>`;
    }).join("");
    const goal = data.goal || {}, sales = data.sales || {};
    const total = goal.target !== null && goal.target !== void 0 && sales.total !== null && sales.total !== void 0 ? `<tfoot><tr><td>Total del equipo</td><td class="n" data-label="Leads">${leadsEquipo ? number(leadsEquipo) : "—"}</td><td class="n" data-label="${esc3(heading)}">${number(sales.closings ?? 0)}</td><td class="n" data-label="Conversión"><b>${tasaCell(tasa(sales.closings, leadsEquipo))}</b></td><td class="n" data-label="Meta">${cell(goal.target)}</td><td class="n" data-label="Vendido">${cell(sales.total)}</td><td class="n" data-label="Diferencia">${diff(Number(sales.total) - Number(goal.target))}</td><td data-label="Avance">${goal.progress === null || goal.progress === void 0 ? "—" : `<b>${number(Math.round(goal.progress))} %</b>`}</td><td></td></tr></tfoot>` : "";
    return `<div class="tw stack"><table><thead><tr>
    <th scope="col">Asesora</th><th scope="col" class="n" title="Leads que se le asignaron en el mes">Leads</th><th scope="col" class="n">${esc3(heading)}</th><th scope="col" class="n" title="Cierres entre leads asignados">Conversión</th><th scope="col" class="n">Meta</th><th scope="col" class="n">Vendido</th><th scope="col" class="n">Diferencia</th><th scope="col">Avance</th><th scope="col">Estado</th>
  </tr></thead><tbody>${body}</tbody>${total}</table></div>`;
  }
  async function renderDashboard(container) {
    const instance = /* @__PURE__ */ Symbol();
    container.agoraViewInstance = instance;
    const active = () => container.agoraViewInstance === instance && container.dataset.view === "dashboard";
    const connection = workspace.current();
    if (!connection) {
      container.innerHTML = `<div class="tv3"><p class="empty">${esc3(workspace.noAccountText("el tablero"))}</p></div>`;
      return;
    }
    let sel = { kind: "today" };
    try {
      const saved = JSON.parse(localStorage.getItem("agora-board-period") || "null");
      if (saved && PRESETS.some((p) => p[0] === saved.kind)) sel = saved;
    } catch {
    }
    container.innerHTML = `<div class="tv3 enter">
    <header class="mod-h"><div><p class="t-label">Dashboard</p><h1 class="t-module">Así va tu cuenta.</h1><p id="dashboard-feedback" class="lede" role="status" hidden></p></div><div class="acts dash-filtros"><div id="asesor-bar" hidden></div><div id="period-bar" class="acts"></div></div></header>
    <div id="dashboard-body">${skeleton("tiles", 4)}</div></div>`;
    const $ = (s) => container.querySelector(s);
    let csrf2 = "", month = null, period = periodOf(sel).month, range = periodOf(sel);
    const today = ymd(/* @__PURE__ */ new Date());
    const CHEVRON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    // Agora New App 2.18.2 · pedido del usuario: el filtro del Dashboard dice «Ayer», «Hoy» y «Otro periodo» (abre el selector de fechas)
    const QUICK = [["yesterday", "Ayer"], ["today", "Hoy"]];
    const nowLabel = () => {
      const r = periodOf(sel);
      if (sel.kind === "today") return `Hoy · ${dayLabel(r.from)}`;
      if (sel.kind === "yesterday") return `Ayer · ${dayLabel(r.from)}`;
      if (sel.kind === "week") return "Últimos 7 días";
      if (sel.kind === "d30") return "Últimos 30 días";
      if (sel.kind === "month" || sel.kind === "prev" || sel.kind === "monthpick") return r.month ? monthName(r.month) : r.label;
      return r.label;
    };
    const tipEl = document.createElement("div");
    tipEl.className = "tv3-tip";
    tipEl.setAttribute("role", "tooltip");
    document.body.appendChild(tipEl);
    let tipTarget = null, tipTimer = 0;
    const hideTip = () => {
      tipTarget = null;
      tipEl.classList.remove("on");
    };
    const moveTip = (e) => {
      const node = e.target.closest?.("[data-tip]");
      if (!node || !container.contains(node)) {
        hideTip();
        return;
      }
      if (node !== tipTarget) {
        tipTarget = node;
        tipEl.innerHTML = node.dataset.tip;
      }
      tipEl.classList.add("on");
      const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
      let left = e.clientX + 14, top = e.clientY + 16;
      if (left + w > innerWidth - 8) left = e.clientX - w - 14;
      if (top + h > innerHeight - 8) top = e.clientY - h - 14;
      tipEl.style.left = Math.max(8, left) + "px";
      tipEl.style.top = Math.max(8, top) + "px";
    };
    const touchTip = (e) => {
      if (e.pointerType === "mouse") return;
      moveTip(e);
      clearTimeout(tipTimer);
      tipTimer = setTimeout(hideTip, 2600);
    };
    container.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") moveTip(e);
    });
    container.addEventListener("pointerleave", hideTip);
    container.addEventListener("pointerdown", touchTip);
    window.addEventListener("scroll", hideTip, true);
    function placeThumbs(animate = false) {
      container.querySelectorAll(".seg").forEach((seg) => {
        const on = seg.querySelector(".seg-b.is-on"), thumb = seg.querySelector(".seg-thumb");
        if (!thumb) return;
        if (!on || !on.offsetWidth) {
          thumb.style.opacity = 0;
          return;
        }
        if (!animate) thumb.style.transition = "none";
        thumb.style.opacity = 1;
        thumb.style.width = on.offsetWidth + "px";
        thumb.style.transform = `translateX(${on.offsetLeft}px)`;
        if (!animate) {
          void thumb.offsetWidth;
          thumb.style.transition = "";
        }
      });
    }
    const onResize = () => placeThumbs(false);
    window.addEventListener("resize", onResize);
    const unlinkedNote = () => {
      const isOwner = workspace.me?.user?.role === "administrator" && workspace.me?.user?.identity_type === "native";
      return isOwner ? { html: '<button type="button" class="lnk" data-self>Elegir quién soy</button>' } : "Usa en Ágora el mismo correo que en la cuenta";
    };
    let restricted = false;
    let menuOpen = false;
    const closeMenu = () => {
      if (!menuOpen) return;
      menuOpen = false;
      const m = $("#period-menu"), b = $("#period-btn");
      if (m) {
        m.hidden = true;
        b?.setAttribute("aria-expanded", "false");
      }
    };
    function paintBar(animate = false) {
      const bar = $("#period-bar");
      const before = bar.querySelector(".seg-thumb");
      const from = before && before.style.opacity === "1" ? { width: before.style.width, transform: before.style.transform } : null;
      const other = !["today", "yesterday"].includes(sel.kind);
      bar.innerHTML = `<div class="period">
      <!-- Agora New App 2.12.0: el mismo selector del Inicio (barra, punto verde, flecha y casita) -->
      <nav class="per per-tb" role="radiogroup" aria-label="Periodo">${QUICK.map(([k, l]) => `<button type="button" role="radio" aria-checked="${sel.kind === k}" class="seg-b per-b${sel.kind === k ? " is-on" : ""}" data-period="${k}">${l}${sel.kind === k && ["today", "week", "d30", "month"].includes(k) ? '<i class="pt pt-curso" aria-hidden="true"></i>' : ""}</button>`).join("")}<button type="button" id="period-btn" class="per-b${other ? " is-on" : ""}" aria-haspopup="true" aria-expanded="${menuOpen}">${other ? esc3(sel.kind === "monthpick" ? cap(monthNameShort(periodOf(sel).month)) : periodOf(sel).label) : "Otro periodo"}${CHEVRON}</button><button type="button" class="per-b per-ic" data-period="today" hidden title="Volver a hoy" aria-label="Volver a hoy"></button></nav>
      <div id="period-menu" class="pop" role="dialog" aria-label="Otro periodo"${menuOpen ? "" : " hidden"}>
        <div class="rng"><label class="fld">Desde<input type="date" id="period-from" value="${esc3(sel.kind === "custom" ? sel.from : "")}" max="${today}"></label><label class="fld">Hasta<input type="date" id="period-to" value="${esc3(sel.kind === "custom" ? sel.to : "")}" max="${today}"></label></div>
        <button type="button" id="period-apply" class="btn btn-cta" disabled>Aplicar fechas</button>
        <label class="fld">O un mes completo<select id="period-month"><option value="">Elegir mes…</option>${monthOptions(sel.kind === "monthpick" ? sel.month : "")}</select></label>
      </div></div>`;
      $("#period-btn").onclick = (e) => {
        e.stopPropagation();
        menuOpen = !menuOpen;
        $("#period-menu").hidden = !menuOpen;
        $("#period-btn").setAttribute("aria-expanded", String(menuOpen));
      };
      bar.querySelectorAll("[data-period]").forEach((b) => {
        b.onclick = () => {
          menuOpen = false;
          choose({ kind: b.dataset.period });
        };
        b.onkeydown = (e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          const all = [...bar.querySelectorAll("[data-period]")], next = all[(all.indexOf(b) + (e.key === "ArrowRight" ? 1 : -1) + all.length) % all.length];
          e.preventDefault();
          next.focus();
          next.click();
        };
      });
      const m = $("#period-month"), f = $("#period-from"), t = $("#period-to"), apply = $("#period-apply");
      m.onchange = () => {
        if (/^\d{4}-\d{2}$/.test(m.value)) {
          menuOpen = false;
          choose({ kind: "monthpick", month: m.value });
        }
      };
      const ready = () => {
        apply.disabled = !(f.value && t.value && f.value <= t.value);
      };
      const clearPresets = () => bar.querySelectorAll(".seg-b").forEach((b) => {
        b.classList.remove("is-on");
        b.setAttribute("aria-checked", "false");
        placeThumbs(true);
      });
      m.oninput = () => {
        f.value = "";
        t.value = "";
        ready();
        clearPresets();
      };
      f.oninput = t.oninput = () => {
        m.value = "";
        ready();
        clearPresets();
      };
      f.onchange = t.onchange = ready;
      ready();
      apply.onclick = () => {
        if (!apply.disabled) {
          menuOpen = false;
          choose({ kind: "custom", from: f.value, to: t.value });
        }
      };
      const thumb = bar.querySelector(".seg-thumb");
      if (from && animate && thumb) {
        thumb.style.transition = "none";
        thumb.style.opacity = 1;
        thumb.style.width = from.width;
        thumb.style.transform = from.transform;
        void thumb.offsetWidth;
        thumb.style.transition = "";
      }
      requestAnimationFrame(() => placeThumbs(animate && !!from));
    }
    const outside = (e) => {
      if (menuOpen && !e.target.closest(".period")) closeMenu();
    };
    const escape = (e) => {
      if (e.key === "Escape" && menuOpen) {
        closeMenu();
        $("#period-btn")?.focus();
      }
    };
    document.addEventListener("click", outside);
    document.addEventListener("keydown", escape);
    function choose(next) {
      const before = sel.kind;
      sel = next;
      try {
        localStorage.setItem("agora-board-period", JSON.stringify(sel));
      } catch {
      }
      range = periodOf(sel);
      period = range.month;
      paintBar(QUICK.some((q) => q[0] === before) && QUICK.some((q) => q[0] === next.kind));
      if (sel.kind === "monthpick" && !sel.month || sel.kind === "custom" && !(sel.from && sel.to)) return;
      $("#dashboard-body").innerHTML = skeleton("tiles", 4);
      load();
    }
    window.addEventListener("agora:won-alert", onWon);
    container.agoraLiveDispose = () => {
      container.agoraViewInstance = null;
      document.removeEventListener("click", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", hideTip, true);
      window.removeEventListener("agora:won-alert", onWon);
      clearTimeout(tipTimer);
      tipEl.remove();
    };
    paintBar();
    window.AgoraUI?.asesorBarra?.($("#asesor-bar"), () => { if (active()) { $("#dashboard-body").innerHTML = skeleton("tiles", 4); load(); } }); // Agora New App 2.37.0
    try {
      csrf2 = (await request("me")).csrf || "";
    } catch {
    }
    async function load() {
      if (!$("#dashboard-body").children.length || $("#dashboard-body .sk-wrap")) $("#dashboard-body").innerHTML = skeleton("tiles", 4);
      try {
        const zone = (() => {
          try {
            return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
          } catch {
            return "";
          }
        })();
        const now = await request(`workspace/dashboard?connectionId=${encodeURIComponent(connection)}${zone ? "&tz=" + encodeURIComponent(zone) : ""}&from=${range.from}&to=${range.to}&includeUnassigned=1`);
        if (!active()) return;
        paint(now, null);
        try {
          month = await request(`workspace/board-month?connectionId=${encodeURIComponent(connection)}&period=${period}`);
        } catch (error) {
          month = { error: friendly(error) };
        }
        if (!active()) return;
        paint(now, month);
        pintarExtras(container, { connection, period, request, active });
      } catch (error) {
        if (!active()) return;
        const feedback = $("#dashboard-feedback");
        feedback.hidden = false;
        feedback.textContent = friendly(error);
        $("#dashboard-body").innerHTML = "";
        if (error.status === 401) window.dispatchEvent(new Event("agora:logout"));
      }
    }
    function paint(data, month2) {
      const read = data.readAt ? new Date(data.readAt).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }) : "";
      const feedback = $("#dashboard-feedback");
      feedback.hidden = false;
      const deAsesor = window.AgoraUI?.asesorNombre?.() || ""; // Agora New App 2.37.0: filtro general por ejecutivo
      feedback.textContent = `${deAsesor ? `Cifras de ${deAsesor}` : data.restricted ? "Tu día" : "Cifras de la cuenta"} · ${nowLabel()}${read ? ` · actualizado a las ${read}` : ""}`;
      const unread = data.conversations?.unread ?? 0;
      const unlinked = unlinkedNote();
      restricted = data.restricted === true;
      const leads = data.leads || null;
      const noData = "La cuenta no devolvió este dato";
      const leadsValue = leads ? leads.today === null || leads.today === void 0 ? null : number(leads.today) : null;
      const heroLabel = leads ? sel.kind === "today" ? "Leads de hoy" : sel.kind === "yesterday" ? "Leads de ayer" : "Leads nuevos" : "Conversaciones";
      const heroValue = leads ? leadsValue : number(data.conversations?.total ?? 0);
      const heroNote = leads ? leadsValue === null ? noData : nowLabel() : "En esta cuenta";
      const mineValue = leads ? leads.mine === null || leads.mine === void 0 ? null : number(leads.mine) : number(unread);
      const heroPair = leads ? `<div class="pair" ><span>Leads asignados a mí</span><b>${mineValue === null ? "—" : esc3(mineValue)}</b></div>${leads.linked && mineValue !== null ? "" : `<p class="f">${leads.linked ? esc3(noData) : typeof unlinked === "object" ? unlinked.html : esc3(unlinked)}</p>`}` : `<div class="pair"><span>Sin leer</span><b>${esc3(mineValue)}</b></div>`;
      // Agora New App 2.18.6 · pedido del usuario: «Leads asignados a mí» es su propia tarjeta, igual de visible que «Leads de hoy»
      const tiles2 = [
        ...leads ? [metric(sel.kind === "today" ? "Leads asignados a mí" : "Leads asignados a mí en el periodo", mineValue, leads.linked && mineValue !== null ? "" : leads.linked ? noData : typeof unlinked === "object" ? unlinked : unlinked)] : [],
        ...leads ? [metric("Conversaciones", number(data.conversations?.total ?? 0))] : [],
        ...leads ? [metric("Sin leer", number(unread))] : [],
        ...data.conversations?.waiting !== void 0 ? [metric("Esperando respuesta", number(data.conversations.waiting), { html: '<button type="button" class="lnk" data-go-waiting>Ver la lista</button>' })] : [],
        ...data.contacts !== null && data.contacts !== void 0 ? [metric("Contactos", number(data.contacts))] : [],
        ...data.opportunities ? [metric("Oportunidades abiertas", number(data.opportunities.count), `${money2(data.opportunities.value)} en juego`)] : [],
        ...leads && !restricted ? [metric("Leads entrantes sin asignar", leads.unassigned == null ? null : number(leads.unassigned), leads.unassigned == null ? noData : nowLabel(), "", true)] : []
      ];
      const stages = data.opportunities ? asList(data.opportunities.stages) : [];
      let funnel;
      if (!stages.length) funnel = empty("Todavía no hay oportunidades abiertas en esta cuenta.");
      else {
        const byValue = stages.some((s) => Number(s.value) > 0);
        funnel = bars(stages.map((stage) => ({
          l: stage.name,
          v: byValue ? Number(stage.value) || 0 : Number(stage.count) || 0,
          label: byValue ? money2(stage.value) ?? "—" : `${number(stage.count)}`,
          small: `${number(stage.count)} oportunidad${stage.count === 1 ? "" : "es"}`,
          tip: `<b>${esc3(stage.name)}</b><br>${number(stage.count)} oportunidad${stage.count === 1 ? "" : "es"}<br>${esc3(money2(stage.value) ?? "—")}`
        })), {});
      }
      const heading = sel.kind === "today" ? "Tu día" : cap(nowLabel());
      $("#dashboard-body").innerHTML = `${sec2(esc3(heading), "Conversaciones, leads y oportunidades abiertas de la cuenta.")}
      <div class="grid g-hero">
        <section class="hero"><div><p class="t-label">${esc3(heroLabel)}</p><p class="t-hero" style="margin-top:10px">${heroValue === null ? "—" : esc3(heroValue)}</p><p class="f">${esc3(heroNote)}</p></div>${leads ? "" : `<div class="goal">${heroPair}</div>`}</section>
        ${metricGrid(tiles2)}
      </div>
      <section id="won-team" hidden></section>
      ${slotsDia()}
      ${/* Agora New App 2.10.0: «Embudo por etapa» se mudó a Oportunidades → Embudos (pedido del usuario). */ ""}
      <div id="board-month">${monthBlock(month2)}</div>
      ${slotEficacia()}`;
      paintWonTeam();
      bindMonth();
      container.querySelectorAll("[data-self]").forEach((b) => b.onclick = selfDialog);
      container.querySelectorAll("[data-go-waiting]").forEach((b) => b.onclick = () => window.dispatchEvent(new CustomEvent("agora:goto", { detail: { view: "inbox", filter: "waiting" } })));
    }
    function monthBlock(month2) {
      if (!month2) return sec2("Rentabilidad del mes") + skeleton("lines", 3);
      if (month2.error) return sec2("Rentabilidad del mes") + panel("No se pudo leer el mes", "", empty(month2.error));
      if (!month2.profitability || !month2.settings || !month2.goal) return sec2("Rentabilidad del mes") + panel("El resumen del mes no llegó completo", "", empty("Vuelve a entrar en un momento."));
      const p = month2.profitability, word = month2.settings?.closingWord || "cierres", one = word.replace(/s$/, "");
      const missing = asList(month2.missing);
      const NAMES = { ads: "lo invertido en publicidad", fixedCosts: "los costos fijos", teamGoal: "la meta del equipo" };
      const WHY = {
        permission: "La clave de la cuenta no tiene permiso para leer los anuncios. Pídele a quien administra Ágora que lo añada.",
        not_connected: "La cuenta no tiene una cuenta publicitaria de Meta conectada.",
        no_spend: "La cuenta publicitaria no informa gasto para este mes.",
        unreadable: "La cuenta publicitaria respondió con un formato que no se pudo leer."
      };
      const adsLine = p.adsFromAccount !== null && p.adsFromAccount !== void 0 ? `<p class="src">Publicidad: ${esc3(money2(p.adsFromAccount))} según la cuenta publicitaria de Meta conectada${p.adsOther ? ` + ${esc3(money2(p.adsOther))} de otros gastos indicados aparte` : ""}.</p>` : p.adsReason && p.adsReason !== "restricted" ? `<div class="note-gold warn">${esc3(WHY[p.adsReason] || "La cuenta no ha informado lo invertido en publicidad.")}${p.adsOther ? ` Se usan ${esc3(money2(p.adsOther))} indicados aparte.` : ""}</div>` : "";
      const warn = missing.length ? `<div class="note-gold">Faltan por indicar ${esc3(missing.map((k) => NAMES[k] || k).join(", "))}. ${month2.canEdit ? "Pulsa «Editar costos o números» para completarlos." : "Pídeselo a quien administra Ágora."}</div>` : "";
      // Agora New App 2.12.0: el mes de Rentabilidad con la misma barra del Inicio (flecha, meses, punto verde y casita).
      const perMes = (() => { const now = new Date(), cur = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`, sel = month2.period || cur;
        const mv = (ym, k) => { const [y, m] = ym.split("-").map(Number), d = new Date(y, m - 1 + k, 1); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`; };
        const meses = [mv(sel, -1), sel, mv(sel, 1)].filter((ym) => ym <= cur);
        const b = (ym) => `<button type="button" class="per-b${ym === sel ? " is-on" : ""}" data-board-mes="${ym}" aria-current="${ym === sel}">${esc3(cap(monthNameShort(ym)).slice(0, 3))}${ym === cur ? '<i class="pt pt-curso" aria-hidden="true"></i>' : ""}</button>`;
        return `<nav class="per per-mes" aria-label="Mes"><button type="button" class="per-b per-ic" data-board-mes="${mv(sel, -1)}" title="Mes anterior" aria-label="Mes anterior"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>${meses.map(b).join("")}<button type="button" class="per-b per-ic" data-board-mes="${cur}" title="Volver al mes en curso" aria-label="Mes en curso"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg></button></nav>`; })();
      const actions = `<div class="acts">${perMes}<select id="board-period" hidden aria-hidden="true" tabindex="-1">${monthOptions(month2.period)}</select>${month2.canEdit ? '<button type="button" data-board-settings class="btn btn-cta"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>Editar costos o números</button>' : ""}</div>`;
      const sales = month2.sales || {};
      const tiles2 = [
        ...!restricted ? [metric("Ganadas en la cuenta este mes", number(sales.closings ?? 0), `${money2(sales.total ?? 0)} en total, según la cuenta`)] : [],
        // Agora New App 2.9.6: sin enlace con la cuenta no hay «mis ventas» (antes salía «0 · null ganados»).
        metric("Mis ventas del mes", month2.mine && month2.mine.closings != null ? number(month2.mine.closings) : "—", month2.mine && month2.mine.closings != null ? `${money2(month2.mine.sold ?? 0)} ganados` : "Tu usuario no está enlazado con la cuenta. Se enlaza en Usuarios y roles."),
        metric("Ganancia real del mes", money2(p.net), p.net === null ? "Falta indicar los costos fijos" : `Después de ${money2(p.fixedCosts)} en costos fijos`),
        metric(`Costo por ${one}`, money2(p.costPerClosing), p.costPerClosing === null ? "Falta lo invertido en publicidad" : `${money2(p.ads)} entre ${number(sales.closings)} ${word}`),
        metric("Ventas por cada 100 invertido", money2(p.returnPerHundred)),
        metric("Costos de mercadeo y ventas", money2(p.marketingCost), p.marketingCost === null ? "Faltan datos" : `Fijos ${money2(p.fixedCosts ?? 0)} · variables ${money2(p.ads ?? 0)}`),
        metric(`Comisiones del equipo (${commissionText(month2.commission, word)})`, money2(p.commissions), month2.commission?.kind === "per_closing" ? `${number(sales.closings)} ${word}` : `Sobre ${money2(p.sales)} vendidos`)
      ];
      const goal = month2.goal;
      const progress = Math.max(0, Math.min(100, Number(goal.progress) || 0));
      const counts = asList(month2.team).reduce((acc, row) => {
        acc[row.state] = (acc[row.state] || 0) + 1;
        return acc;
      }, {});
      const goalKind = goal.progress === null || goal.progress === void 0 ? "" : goal.progress >= month2.settings.green ? "ok" : goal.progress >= month2.settings.amber ? "warn" : "bad";
      // Agora New App 2.9.6: el avance se mide con lo ganado en la cuenta; se dice para que no choque con la cifra del reporte mensual.
      const goalText = goal.target === null ? "Indica la meta del mes para ver el avance." : goal.missing > 0 ? `Faltan ${money2(goal.missing)} para la meta de ${money2(goal.target)}, según lo ganado en la cuenta.` : `Meta de ${money2(goal.target)} superada, según lo ganado en la cuenta.`;
      const lead = p.profit === null ? "Indica lo invertido para ver la ganancia." : p.marginPerUnit !== null ? `De cada 1,00 vendido quedan ${money2(p.marginPerUnit)}.` : "";
      return `${sec2(`Rentabilidad de ${esc3(monthName(month2.period))}`, "Lo vendido, lo que se va en publicidad y comisiones, y lo que queda.", actions)}
      ${adsLine}${warn}
      <div class="grid g-hero mt">
        <section class="hero"><div><p class="t-label">Ganancia después de publicidad y comisiones</p><p class="t-hero" style="margin-top:10px">${p.profit === null ? "—" : esc3(money2(p.profit))}</p>${lead ? `<p class="f">${esc3(lead)}</p>` : ""}</div><div class="goal">${waterfall(p)}</div></section>
        ${metricGrid(tiles2)}
      </div>
      ${origin(month2, word)}
      ${sec2("Desempeño del equipo de ventas", `Verde desde ${number(month2.settings.green)} %, ámbar desde ${number(month2.settings.amber)} %, rojo por debajo.`)}
      ${panel(
        "Avance frente a la meta",
        "",
        `<div class="goal flat"><div class="pair"><span>Avance del equipo frente a su meta</span><b>${goal.progress === null ? "—" : number(Math.round(goal.progress)) + " %"}</b></div>
          <div class="track" role="img" aria-label="Avance del equipo: ${goal.progress === null ? "sin dato" : number(Math.round(goal.progress)) + " %"}"><span class="fill ${goalKind}" style="width:${progress}%"></span></div>
          <p class="f">${esc3(goalText)}</p>
          <div class="lts"><span class="lt lt-ok"><i aria-hidden="true"></i>${number(counts.lograda || 0)} con la meta lograda</span><span class="lt lt-warn"><i aria-hidden="true"></i>${number(counts.cerca || 0)} cerca de la meta</span><span class="lt lt-bad"><i aria-hidden="true"></i>${number(counts.apoyo || 0)} necesitan apoyo</span></div></div>
         ${teamTable(month2)}
         <p class="src">${month2.sales.partial ? "Se resumen los primeros cierres del mes. " : ""}${month2.sales.closings !== null && month2.sales.closings !== void 0 ? `${number(month2.sales.closings)} ${esc3(Number(month2.sales.closings) === 1 ? String(word).replace(/ones$/i, "ón").replace(/ces$/i, "z").replace(/s$/i, "") : word)} en el mes.`/* Agora New App 2.12.14 · M4: singular con 1 */ : ""}</p>`
      )}`;
    }
    function paintWonTeam() {
      const slot = container.querySelector("#won-team");
      if (!slot) return;
      const team2 = wonAlertState()?.team;
      if (!team2 || !team2.missing) {
        slot.hidden = true;
        slot.innerHTML = "";
        return;
      }
      slot.hidden = false;
      const sellers = asList(team2.bySeller);
      slot.innerHTML = `${sec2("Ventas ganadas sin monto", "Completa el monto para que cuenten en la rentabilidad del mes.")}
      ${panel(
        `${number(team2.missing)} ${team2.missing === 1 ? "venta sin monto este mes" : "ventas sin monto este mes"}`,
        "Por quién las cerró.",
        bars(sellers.map((b) => ({ l: b.name, v: Number(b.missing) || 0, label: number(b.missing), kind: "warn", tip: `<b>${esc3(b.name)}</b><br>${number(b.missing)} sin monto` }))),
        '<button type="button" class="btn btn-sm btn-tint" data-go-won>Ver y completar en Ganadas</button>'
      )}`;
      slot.querySelector("[data-go-won]").onclick = () => {
        workspace.pendingOppTab = "won";
        window.dispatchEvent(new CustomEvent("agora:goto", { detail: { view: "board" } }));
      };
    }
    function onWon() {
      if (!container.isConnected || container.dataset.view !== "dashboard") {
        window.removeEventListener("agora:won-alert", onWon);
        return;
      }
      paintWonTeam();
    }
    async function selfDialog() {
      const dialog2 = document.querySelector("#action-dialog"), content = document.querySelector("#dialog-content");
      const wrap = (inner) => `<div class="tv3 tv3-dialog"><h2>¿Quién eres en esta subcuenta?</h2>${inner}</div>`;
      content.innerHTML = wrap('<p class="lede">Leyendo los usuarios…</p>');
      if (!dialog2.open) dialog2.showModal();
      try {
        const data = await request(`workspace/self?connectionId=${encodeURIComponent(connection)}`);
        const rows2 = Array.isArray(data.options) ? data.options : [];
        content.innerHTML = wrap(`<p class="lede">Con esto, «Leads asignados a mí» y «Mis ventas del mes» cuentan lo que tiene asignado ese usuario. Se guarda sólo para ti en esta subcuenta.</p>
       <form id="self-form" class="form"><label class="fld">Soy<select name="who"><option value="">Ninguno (no mostrar mis cifras)</option>${rows2.map((r) => `<option value="${esc3(r.id)}"${r.id === (data.linked || data.detected) ? " selected" : ""}>${esc3(r.name)}${r.email ? ` · ${esc3(r.email)}` : ""}</option>`).join("")}</select></label>
       <div class="form-ft"><button class="btn btn-cta">Guardar</button><button type="button" class="btn" data-close-dialog>Cerrar</button><p id="self-result" role="status" class="form-msg"></p></div></form>`);
        content.querySelector("[data-close-dialog]").onclick = () => dialog2.close();
        content.querySelector("#self-form").onsubmit = async (e) => {
          e.preventDefault();
          const result = content.querySelector("#self-result");
          result.textContent = "Guardando…";
          try {
            await request(`workspace/self?connectionId=${encodeURIComponent(connection)}`, "PUT", csrf2, { externalUserId: e.target.elements.who.value || null });
            dialog2.close();
            $("#dashboard-body").innerHTML = skeleton("tiles", 4);
            load();
          } catch (error) {
            result.textContent = friendly(error);
          }
        };
      } catch (error) {
        content.innerHTML = wrap(`<p class="lede">${esc3(friendly(error))}</p>`);
      }
    }
    function bindMonth() {
      const pick = $("#board-period");
      if (pick) pick.onchange = () => {
        if (/^\d{4}-\d{2}$/.test(pick.value)) choose({ kind: "monthpick", month: pick.value });
      };
      document.querySelectorAll("[data-board-mes]").forEach((b) => b.onclick = () => { if (/^\d{4}-\d{2}$/.test(b.dataset.boardMes)) choose({ kind: "monthpick", month: b.dataset.boardMes }); });
      const settings = $("[data-board-settings]");
      if (settings) settings.onclick = () => openSettings();
    }
    function openSettings() {
      const dialog2 = document.querySelector("#action-dialog");
      const s = month.settings || {};
      const rows2 = asList(month.team).filter((row) => row.id).map((row) => `<label class="fld">${esc3(row.name)}<input type="number" min="0" step="0.01" data-goal="${esc3(row.id)}" value="${row.goal ?? ""}" placeholder="Meta del mes"></label>`).join("");
      document.querySelector("#dialog-content").innerHTML = `<div class="tv3 tv3-dialog"><p class="t-label">${esc3(monthName(month.period))}</p>
      <h2>Costos y números del mes</h2>
      <p class="lede">Lo que la cuenta no sabe: lo que invertiste, lo que cuesta mantener la operación y las metas. Se guarda sólo para este mes y esta subcuenta.</p>
      <form id="board-form" class="form">
        <p class="form-msg">Lo invertido en Meta lo informa la cuenta publicitaria conectada. Aquí sólo lo que no pasa por ella.</p>
        <label class="fld">Otros gastos de publicidad (fuera de Meta)<input type="number" min="0" step="0.01" name="otherAds" value="${s.otherAds ?? ""}" ${Array.isArray(s.costItems) && s.costItems.length ? 'readonly title="Sale de Costos del mes. Se cambia en Costos."' : ""}></label>
        <label class="fld">Costos fijos del mes<input type="number" min="0" step="0.01" name="fixedCosts" value="${s.fixedCosts ?? ""}" ${Array.isArray(s.costItems) && s.costItems.length ? 'readonly title="Sale de Costos del mes. Se cambia en Costos."' : ""}></label>
        <label class="fld">Meta de ventas del equipo<input type="number" min="0" step="0.01" name="teamGoal" value="${s.teamGoal ?? ""}"></label>
        <label class="fld">¿Cómo llamas a cada cierre?<input name="closingWord" maxlength="24" value="${esc3(s.closingWord || "cierres")}" placeholder="estudiantes, clientes, pólizas…"></label>
        <p class="form-sec">Umbrales del semáforo</p>
        <div class="grid g2 g-keep"><label class="fld">Verde desde (%)<input type="number" min="0" max="100" step="1" name="green" value="${s.green ?? 100}"></label>
        <label class="fld">Ámbar desde (%)<input type="number" min="0" max="100" step="1" name="amber" value="${s.amber ?? 70}"></label></div>
        ${rows2 ? `<p class="form-sec">Metas por asesora</p><div class="grid g2 g-keep">${rows2}</div>` : ""}
        <div class="form-ft"><button class="btn btn-cta">Guardar cifras</button><p id="board-form-status" class="form-msg" role="status"></p></div>
      </form></div>`;
      dialog2.showModal();
      const form = document.querySelector("#board-form");
      form.onsubmit = async (event) => {
        event.preventDefault();
        const status = form.querySelector("#board-form-status"), button = form.querySelector("button.btn-cta");
        button.disabled = true;
        status.textContent = "Guardando…";
        const payload = Object.fromEntries(["otherAds", "fixedCosts", "teamGoal", "closingWord", "green", "amber"].map((k) => [k, form.elements[k].value]));
        payload.goals = Object.fromEntries([...form.querySelectorAll("[data-goal]")].map((input) => [input.dataset.goal, input.value]));
        try {
          await request(`workspace/board-month?connectionId=${encodeURIComponent(connection)}&period=${period}`, "POST", csrf2, payload);
          month = await request(`workspace/board-month?connectionId=${encodeURIComponent(connection)}&period=${period}`);
          if (!active()) return;
          dialog2.close();
          $("#board-month").innerHTML = monthBlock(month);
          bindMonth();
        } catch (error) {
          status.textContent = friendly(error);
          button.disabled = false;
        }
      };
    }
    await load();
  }

  // agora/contact-editor.js
  var esc4 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var asList2 = (value) => Array.isArray(value) ? value : [];
  var EDITABLE = [["firstName", "Nombre", "text"], ["lastName", "Apellido", "text"], ["email", "Correo", "email"], ["phone", "Teléfono", "tel"], ["companyName", "Empresa", "text"], ["website", "Sitio web", "url"], ["address1", "Dirección", "text"], ["city", "Ciudad", "text"], ["state", "Provincia o estado", "text"], ["postalCode", "Código postal", "text"], ["country", "País", "text"], ["source", "Fuente", "text"], ["timezone", "Zona horaria", "text"], ["dateOfBirth", "Fecha de nacimiento", "date"]];
  /* Agora New App 2.50.20 · Lo que el control muestra al abrir. Se compara contra esto: un valor que el control no sabe pintar
     (una fecha con hora, una opción retirada, un responsable inactivo) no cuenta como cambio y ya no se borra al guardar. */
  var alAbrir = (n) => {
    if (n.type === "checkbox") return n.defaultChecked;
    if (n.tagName === "SELECT") return ([...n.options].find((o) => o.defaultSelected) ?? n.options[0])?.value ?? "";
    const c = n.cloneNode(false);
    c.value = n.defaultValue;
    return c.value;
  };
  var READ_ONLY_TYPES = ["FILE_UPLOAD", "SIGNATURE"];
  function customControl(field, current2) {
    const id = esc4(field.id), name2 = esc4(field.name || "Campo personalizado"), hint = field.placeholder ? ` placeholder="${esc4(field.placeholder)}"` : "";
    const value = current2?.value ?? "";
    const chosen = asList2(current2?.values).length ? asList2(current2.values) : value ? String(value).split(", ").filter(Boolean) : [];
    if (READ_ONLY_TYPES.includes(field.dataType)) return `<label>${name2}<input value="${esc4(value)}" disabled></label>`;
    if (field.dataType === "CHECKBOX") return `<label class="live-check"><input type="checkbox" data-field="${id}" data-type="CHECKBOX"${current2?.checked || value === "Sí" ? " checked" : ""}>${name2}</label>`;
    if (field.dataType === "MULTIPLE_OPTIONS" && field.options?.length)
      return `<div class="live-field-group" data-field="${id}" data-type="MULTIPLE_OPTIONS"><span class="live-field-name">${name2}</span>${[...field.options, ...chosen.filter((x) => !field.options.includes(x))].map((option) => `<label class="live-check"><input type="checkbox" data-option="${esc4(option)}"${chosen.includes(option) ? " checked" : ""}>${esc4(option)}</label>`).join("")}</div>`;
    if ((field.dataType === "SINGLE_OPTIONS" || field.dataType === "RADIO") && field.options?.length)
      return `<label>${name2}<select data-field="${id}" data-type="SINGLE_OPTIONS"><option value="">Sin elegir</option>${(value && !field.options.includes(value) ? [...field.options, value] : field.options).map((option) => `<option${option === value ? " selected" : ""}>${esc4(option)}</option>`).join("")}</select></label>`;
    if (field.dataType === "LARGE_TEXT" || field.dataType === "TEXTBOX_LIST")
      return `<label>${name2}<textarea data-field="${id}" data-type="${esc4(field.dataType)}" rows="3" maxlength="5000"${hint}>${esc4(value)}</textarea></label>`;
    const type = field.dataType === "NUMERICAL" || field.dataType === "MONETORY" ? "number" : field.dataType === "DATE" ? "date" : field.dataType === "EMAIL" ? "email" : field.dataType === "PHONE" ? "tel" : "text";
    return `<label>${name2}<input type="${type}" data-field="${id}" data-type="${esc4(field.dataType)}" value="${esc4(type === "date" ? String(value).replace(/^(\d{4}-\d{2}-\d{2})T.*$/, "$1") : value)}" maxlength="5000"${hint}></label>`;
  }
  function groupByFolder(items, directory = []) {
    const dir = asList2(directory), folderOf = new Map(dir.map((f) => [f.id, f.folder || null]));
    const order = [];
    for (const f of dir) {
      const k = f.folder || null;
      if (!order.includes(k)) order.push(k);
    }
    const groups = /* @__PURE__ */ new Map();
    for (const item of asList2(items)) {
      const k = folderOf.get(item.id) ?? null;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(item);
    }
    const keys = [...groups.keys()].sort((a, b) => (a === null) - (b === null) || (order.indexOf(a) < 0 ? 999 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 999 : order.indexOf(b)));
    const named = keys.some((k) => k !== null);
    return keys.map((k) => ({ title: k ?? (named ? "Otros campos" : "Campos personalizados"), items: groups.get(k) }));
  }
  var GROUPS = [
    ["Contacto", ["firstName", "lastName", "email", "phone"]],
    ["Empresa", ["companyName", "website"]],
    ["Dirección", ["address1", "city", "state", "postalCode", "country"]],
    ["Seguimiento", ["source", "timezone", "dateOfBirth"]]
  ];
  var WIDE = ["email", "address1", "website"];
  function contactForm(profile2, directory = [], assignees = []) {
    const byKey = Object.fromEntries(EDITABLE.map((row) => [row[0], row]));
    const control = (key) => {
      const [k, label, type] = byKey[key];
      return `<label class="${WIDE.includes(k) ? "wide" : ""}">${esc4(label)}<input type="${type}" name="${k}" value="${esc4(profile2[k] ?? "")}" maxlength="250"></label>`;
    };
    const used = new Set(GROUPS.flatMap(([, keys]) => keys));
    const rest = EDITABLE.map((row) => row[0]).filter((key) => !used.has(key));
    const groups = GROUPS.map(([title, keys], i) => {
      const inner = keys.filter((key) => byKey[key]).map(control).join("") + (i === GROUPS.length - 1 ? rest.map(control).join("") + (asList2(assignees).length ? `<label class="wide">Responsable<select name="assignedTo"><option value="">Sin asignar</option>${(profile2.assignedTo && !assignees.some((u) => u.id === profile2.assignedTo) ? [...assignees, { id: profile2.assignedTo, name: "Responsable actual (inactivo)" }] : assignees).map((user) => `<option value="${esc4(user.id)}"${user.id === profile2.assignedTo ? " selected" : ""}>${esc4(user.name)}</option>`).join("")}</select></label>` : "") + `<label class="contact-switch wide"><input type="checkbox" name="dnd"${profile2.dnd ? " checked" : ""}><span class="switch-track" aria-hidden="true"></span><span>No contactar<small>No se le enviarán mensajes desde ningún canal.</small></span></label>` : "");
      return `<fieldset class="contact-group"><legend>${esc4(title)}</legend><div class="contact-grid">${inner}</div></fieldset>`;
    }).join("");
    const values = new Map(asList2(profile2.customFields).map((field) => [field.id, field]));
    const defined = asList2(directory);
    const extra = asList2(profile2.customFields).filter((field) => !defined.some((d) => d.id === field.id)).map((field) => ({ id: field.id, name: "Campo personalizado", dataType: "TEXT", options: [] }));
    const customGroups = groupByFolder([...defined, ...extra], defined);
    const filledId = new Set(asList2(profile2.customFields).filter((f) => f.value !== "" && f.value != null || asList2(f.values).length || f.checked).map((f) => f.id));
    const customHtml = customGroups.length ? customGroups.map((g, i) => {
      const done = g.items.filter((f) => filledId.has(f.id)).length;
      return `<details class="contact-group fold" data-fold${i === 0 ? " open" : ""}><summary><span>${esc4(g.title)}</span><small>${done} de ${g.items.length}</small></summary><div class="contact-grid">${g.items.map((field) => customControl(field, values.get(field.id))).join("")}</div></details>`;
    }).join("") : '<fieldset class="contact-group"><legend>Campos personalizados</legend><span class="muted">Esta cuenta no define campos personalizados.</span></fieldset>';
    const finder = defined.length > 8 ? '<label class="field-finder"><span class="sr-only">Buscar un campo</span><input type="search" id="live-field-find" placeholder="Buscar un campo…" autocomplete="off"></label>' : "";
    const tags = asList2(profile2.tags).map((tag) => `<span class="tag">${esc4(tag)}<button type="button" data-drop-tag="${esc4(tag)}" aria-label="Quitar etiqueta ${esc4(tag)}">×</button></span>`).join("") || '<span class="muted">Sin etiquetas</span>';
    return `<form id="live-contact-form" class="live-contact-form contact-editor" novalidate><header class="live-profile-header"><div><span class="section-label">Editar ficha</span><h2>${esc4(profile2.name)}</h2></div><button type="button" id="live-edit-cancel" aria-label="Cancelar edición">×</button></header>
  ${groups}
  ${finder}${customHtml}
  <fieldset class="contact-group"><legend>Etiquetas</legend><div class="live-profile-tags" id="live-tag-list">${tags}</div>
   <div class="tag-add"><label class="sr-only" for="live-new-tag">Añadir etiqueta</label><input id="live-new-tag" maxlength="100" placeholder="Nueva etiqueta"><button type="button" id="live-add-tag">Añadir</button></div></fieldset>
  <div class="contact-save"><p id="live-contact-status" role="status"></p><button type="button" class="link-button" data-cancel-edit>Cancelar</button><button class="primary" id="live-save-contact">Guardar ficha</button></div></form>`;
  }
  function saveFeedback(node, message, state = "pending") {
    if (!node) return;
    node.classList.add("ficha-feedback");
    node.dataset.state = state;
    node.textContent = message;
  }
  function fichaToast(message) {
    window.dispatchEvent(new CustomEvent("agora:toast", {detail: message}));
  }
  async function closeFicha(layout, panel, openClass) {
    if (panel.classList.contains("ficha-closing")) return false;
    panel.classList.add("ficha-closing");
    await Promise.allSettled(panel.getAnimations().map(animation => animation.finished));
    if (!panel.isConnected || !panel.classList.contains("ficha-closing")) return false;
    layout.classList.remove(openClass);
    panel.classList.remove("ficha-closing");
    return true;
  }
  function animateFichaContent(panel, focusSelector) {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      panel.animate([{opacity: .68, translate: "0 6px"}, {opacity: 1, translate: "0 0"}],
        {duration: 180, easing: "ease-out"});
    }
    panel.querySelector(focusSelector)?.focus();
  }
  function bindContactSave(form, contact, tags, write, read, done, friendlyError, directory, assignees) {
    const button = form.querySelector("#live-save-contact");
    const status = form.querySelector("#live-contact-status");
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (button.disabled) return;
      const fields = readContactForm(form, contact);
      const addTags = [...tags.added], removeTags = [...tags.dropped];
      if (!Object.keys(fields).length && !addTags.length && !removeTags.length) {
        saveFeedback(status, "No hay cambios que guardar.", "info");
        return;
      }
      const controls = [...form.querySelectorAll("input:enabled, select:enabled, textarea:enabled, button:enabled")];
      controls.forEach(control => control.disabled = true);
      button.textContent = "Guardando…";
      saveFeedback(status, "Guardando en la cuenta…");
      let result;
      try {
        result = await write({fields, addTags, removeTags, requestId: crypto.randomUUID().replace(/-/g, "")});
      } catch (error) {
        controls.forEach(control => control.disabled = false);
        button.textContent = "Reintentar guardado";
        saveFeedback(status, friendlyError(error), "error");
        return;
      }
      if (!form.isConnected) return;
      saveFeedback(status, "Ficha guardada. Actualizando los datos visibles…", "success");
      button.textContent = "Guardado";
      const success = "Ficha actualizada en la cuenta.";
      fichaToast(success);
      const {customFields = [], ...standard} = fields;
      const saved = {...contact, ...standard, ...result.confirmedName};
      if ("firstName" in standard || "lastName" in standard) saved.name = [saved.firstName, saved.lastName].filter(Boolean).join(" ") || "Contacto";
      if ("address1" in standard) saved.address = standard.address1;
      if ("assignedTo" in standard) saved.assignedName = asList2(assignees).find(user => user.id === saved.assignedTo)?.name || "";
      saved.tags = asList2(contact.tags).filter(tag => !removeTags.includes(tag)).concat(addTags);
      const custom = new Map(asList2(contact.customFields).map(field => [field.id, field]));
      for (const {id, value} of customFields) {
        const name = asList2(directory).find(field => field.id === id)?.name;
        custom.set(id, {...custom.get(id), id, name, label: name, checked: value === true,
          values: Array.isArray(value) ? value : [], value: Array.isArray(value) ? value.join(", ") : typeof value === "boolean" ? (value ? "Sí" : "") : value});
      }
      saved.customFields = [...custom.values()];
      let fresh;
      if (!result.confirmedName) {
        const comparable = (key, value) => {
          const text = String(value ?? "").trim();
          if (key === "phone") return text.replace(/\D/g, "");
          if (key === "email") return text.toLowerCase();
          return text;
        };
        for (const delay of [0, 650]) {
          if (delay) await new Promise(resolve => setTimeout(resolve, delay));
          if (!form.isConnected) return;
          const candidate = await read().catch(() => null);
          if (!candidate?.contact) continue;
          const current = candidate.contact;
          const same = Object.entries(standard).every(([key, value]) => comparable(key, current[key]) === comparable(key, value));
          const currentTags = asList2(current.tags).map(tag => tag.toLowerCase());
          const sameTags = addTags.every(tag => currentTags.includes(tag.toLowerCase())) && removeTags.every(tag => !currentTags.includes(tag.toLowerCase()));
          const sameCustom = customFields.every(({id}) => {
            const field = asList2(current.customFields).find(item => item.id === id);
            return comparable("", field?.value) === comparable("", custom.get(id).value);
          });
          if (same && sameTags && sameCustom) {
            fresh = candidate;
            break;
          }
        }
      }
      if (form.isConnected) done(fresh || {contact: saved}, success);
    };
  }
  function readContactForm(form, contact) {
    const fields = {};
    for (const [key] of EDITABLE) {
      const input = form.querySelector(`[name="${key}"]`);
      if (input && input.value.trim() !== alAbrir(input).trim()) fields[key] = input.value.trim();
    }
    const dnd = form.querySelector('[name="dnd"]');
    if (dnd && dnd.checked !== (contact.dnd === true)) fields.dnd = dnd.checked;
    const assigned = form.querySelector('[name="assignedTo"]');
    if (assigned && assigned.value !== alAbrir(assigned)) fields.assignedTo = assigned.value;
    const customFields = [];
    for (const node of form.querySelectorAll("[data-field]")) {
      if (node.disabled) continue;
      const id = node.dataset.field;
      let value;
      if (node.dataset.type === "MULTIPLE_OPTIONS") value = [...node.querySelectorAll("[data-option]")].filter((box) => box.checked).map((box) => box.dataset.option);
      else if (node.type === "checkbox") value = node.checked;
      else value = node.value;
      const before = Array.isArray(value) ? [...node.querySelectorAll("[data-option]")].filter((box) => box.defaultChecked).map((box) => box.dataset.option).join("\0") : alAbrir(node);
      const now = Array.isArray(value) ? value.join("\0") : value;
      if (now !== before) customFields.push({ id, value });
    }
    if (customFields.length) fields.customFields = customFields;
    return fields;
  }
  function bindTagEditor(root, contact, loadTags = null) {
    const state2 = { added: [], dropped: [] };
    const list = root.querySelector("#live-tag-list");
    const input = root.querySelector("#live-new-tag");
    const box = root.querySelector(".tag-add");
    let known = null, failed = false;
    const suggest = document.createElement("div");
    suggest.className = "tag-suggest";
    suggest.hidden = true;
    box.after(suggest);
    const current2 = () => [...list.querySelectorAll("[data-drop-tag]")].map((b) => b.dataset.dropTag);
    const paintSuggest = () => {
      if (known === null && !failed) {
        suggest.hidden = false;
        suggest.innerHTML = '<span class="muted">Buscando etiquetas…</span>';
        return;
      }
      if (failed) {
        suggest.hidden = false;
        suggest.innerHTML = '<span class="muted">No se pudieron cargar las etiquetas existentes; puedes escribir una.</span>';
        return;
      }
      const typed = input.value.trim().toLowerCase(), have = current2().map((t) => t.toLowerCase());
      const options = known.filter((t) => !have.includes(t.toLowerCase()) && (!typed || t.toLowerCase().includes(typed))).slice(0, 40);
      suggest.hidden = false;
      suggest.innerHTML = options.length ? options.map((t) => `<button type="button" class="tag tag-option" data-pick-tag="${esc4(t)}">${esc4(t)}</button>`).join("") : `<span class="muted">${known.length ? "Ninguna etiqueta coincide. «Añadir» crea una nueva." : "Esta cuenta todavía no tiene etiquetas."}</span>`;
      suggest.querySelectorAll("[data-pick-tag]").forEach((b) => b.onclick = () => {
        addValue(b.dataset.pickTag);
        input.focus();
      });
    };
    const ensure = () => {
      if (known !== null || !loadTags) {
        if (!loadTags) {
          failed = true;
        }
        return Promise.resolve();
      }
      return loadTags().then((items) => {
        known = items;
      }).catch(() => {
        failed = true;
      });
    };
    const open = () => {
      paintSuggest();
      ensure().then(paintSuggest);
    };
    const rebind = () => root.querySelectorAll("[data-drop-tag]").forEach((button) => button.onclick = () => {
      const tag = button.dataset.dropTag;
      state2.added = state2.added.filter((t) => t !== tag);
      if (asList2(contact.tags).includes(tag) && !state2.dropped.includes(tag)) state2.dropped.push(tag);
      button.parentElement.remove();
      if (!suggest.hidden) paintSuggest();
    });
    const addValue = (value) => {
      value = value.trim();
      if (!value) return;
      if (current2().some((t) => t.toLowerCase() === value.toLowerCase())) {
        input.value = "";
        return;
      }
      if (!state2.added.includes(value)) state2.added.push(value);
      state2.dropped = state2.dropped.filter((t) => t !== value);
      input.value = "";
      list.querySelector(".muted")?.remove();
      list.insertAdjacentHTML("beforeend", `<span class="tag">${esc4(value)}<button type="button" data-drop-tag="${esc4(value)}" aria-label="Quitar etiqueta ${esc4(value)}">×</button></span>`);
      rebind();
      paintSuggest();
    };
    root.querySelector("#live-add-tag").onclick = () => {
      if (input.value.trim()) addValue(input.value);
      else {
        open();
        input.focus();
      }
    };
    input.onfocus = open;
    input.oninput = () => {
      if (known !== null || failed) paintSuggest();
      else open();
    };
    input.onkeydown = (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        addValue(input.value);
      }
    };
    rebind();
    return state2;
  }
  var FIELD_BOX = "label,.live-field-group";
  function bindEditorExtras(root, contact, tagState, onCancel) {
    const form = root.querySelector("#live-contact-form");
    if (!form) return { dirty: () => false };
    const save2 = form.querySelector("#live-save-contact");
    const changedCount = () => {
      const f = readContactForm(form, contact);
      return Object.keys(f).filter((k) => k !== "customFields").length + (f.customFields ? f.customFields.length : 0) + (tagState ? tagState.added.length + tagState.dropped.length : 0);
    };
    const refresh = () => {
      form.querySelectorAll(".changed").forEach((n2) => n2.classList.remove("changed"));
      const f = readContactForm(form, contact);
      for (const key of Object.keys(f)) {
        if (key === "customFields") continue;
        form.querySelector(`[name="${key}"]`)?.closest("label")?.classList.add("changed");
      }
      for (const item of asList2(f.customFields)) form.querySelector(`[data-field="${CSS.escape(item.id)}"]`)?.closest(FIELD_BOX)?.classList.add("changed");
      const n = changedCount();
      if (save2) save2.textContent = n ? `Guardar ficha (${n})` : "Guardar ficha";
    };
    form.addEventListener("input", refresh);
    form.addEventListener("change", refresh);
    const tagList = form.querySelector("#live-tag-list");
    if (tagList) new MutationObserver(refresh).observe(tagList, { childList: true });
    const find = form.querySelector("#live-field-find");
    if (find) find.oninput = () => {
      const q = find.value.trim().toLowerCase();
      form.querySelectorAll("details[data-fold]").forEach((group) => {
        let any = false;
        group.querySelectorAll(".contact-grid > *").forEach((node) => {
          const hit = !q || node.textContent.toLowerCase().includes(q);
          node.hidden = !hit;
          if (hit) any = true;
        });
        group.hidden = !any;
        if (q && any) group.open = true;
      });
    };
    const status = form.querySelector("#live-contact-status");
    let armed = null;
    const guard = (button) => {
      if (!button) return;
      const original = button.textContent;
      button.onclick = () => {
        if (changedCount() === 0 || armed === button) {
          onCancel();
          return;
        }
        armed = button;
        button.textContent = "Descartar los cambios";
        if (status) status.textContent = `Tienes ${changedCount()} cambio${changedCount() === 1 ? "" : "s"} sin guardar. Pulsa otra vez para descartarlos.`;
        setTimeout(() => {
          if (armed === button) {
            armed = null;
            button.textContent = original;
            if (status && status.textContent.startsWith("Tienes")) status.textContent = "";
          }
        }, 4e3);
      };
    };
    guard(form.querySelector("[data-cancel-edit]"));
    guard(form.querySelector("#live-edit-cancel"));
    refresh();
    return { dirty: () => changedCount() > 0 };
  }

  // agora/opportunity-editor.js
  var esc5 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var asList3 = (value) => Array.isArray(value) ? value : [];
  var STATUSES = [["open", "Abierta"], ["won", "Ganada"], ["lost", "Perdida"], ["abandoned", "Abandonada"]];
  function opportunityForm({ pipelines = [], assignees = [], opportunity = null, title = "" } = {}) {
    const list = asList3(pipelines);
    const current2 = opportunity || {};
    const chosen = list.find((p) => p.id === current2.pipelineId) || list[0] || { stages: [] };
    const stages = asList3(chosen.stages);
    return `<form class="opportunity-form" data-opportunity="${esc5(current2.id ?? "")}">
   <div class="section-label">${esc5(title || (current2.id ? "Editar oportunidad" : "Nueva oportunidad"))}</div>
   <label>Nombre<input name="name" maxlength="190" value="${esc5(current2.name ?? "")}" required></label>
   <label>Embudo<select name="pipelineId">${list.map((p) => `<option value="${esc5(p.id)}"${p.id === chosen.id ? " selected" : ""}>${esc5(p.name)}</option>`).join("")}</select></label>
   <label>Etapa<select name="pipelineStageId">${stages.map((stage) => `<option value="${esc5(stage.id)}"${stage.id === current2.pipelineStageId ? " selected" : ""}>${esc5(stage.name)}</option>`).join("")}</select></label>
   <label>Valor<input name="monetaryValue" type="number" min="0" max="999999999" step="0.01" value="${esc5(typeof current2.monetaryValue === "number" ? current2.monetaryValue : "")}"></label>
   ${asList3(assignees).length ? `<label>Responsable<select name="assignedTo"><option value="">Sin asignar</option>${(current2.assignedTo && !assignees.some((u) => u.id === current2.assignedTo) ? [...assignees, { id: current2.assignedTo, name: "Responsable actual (inactivo)" }] : assignees).map((user) => `<option value="${esc5(user.id)}"${user.id === current2.assignedTo ? " selected" : ""}>${esc5(user.name)}</option>`).join("")}</select></label>` : ""}
   <label>Estado<select name="status">${STATUSES.map(([value, label]) => `<option value="${value}"${value === (current2.status ?? "open") ? " selected" : ""}>${label}</option>`).join("")}</select></label>
   <div class="opportunity-form-actions"><button class="primary" data-save>${current2.id ? "Guardar cambios" : "Crear oportunidad"}</button><button type="button" data-cancel>Cancelar</button></div>
   <p data-status role="status"></p>
  </form>`;
  }
  function bindPipelineChoice(form, pipelines) {
    const list = asList3(pipelines);
    const select = form.querySelector('[name="pipelineId"]'), stages = form.querySelector('[name="pipelineStageId"]');
    if (!select || !stages) return;
    select.onchange = () => {
      const chosen = list.find((p) => p.id === select.value);
      stages.innerHTML = asList3(chosen?.stages).map((stage) => `<option value="${esc5(stage.id)}">${esc5(stage.name)}</option>`).join("");
    };
  }
  function readOpportunityForm(form, opportunity = null) {
    const read = (name2) => form.querySelector(`[name="${name2}"]`)?.value ?? "";
    const value = read("monetaryValue");
    const all = {
      name: read("name").trim(),
      pipelineId: read("pipelineId"),
      pipelineStageId: read("pipelineStageId"),
      monetaryValue: value === "" ? 0 : Number(value),
      assignedTo: read("assignedTo"),
      status: read("status")
    };
    if (!form.querySelector('[name="assignedTo"]')) delete all.assignedTo; // 2.50.20 · quien no reasigna no lo ve ni lo envía
    if (!opportunity) return all;
    const was = {
      name: opportunity.name ?? "",
      pipelineId: opportunity.pipelineId ?? "",
      pipelineStageId: opportunity.pipelineStageId ?? "",
      monetaryValue: typeof opportunity.monetaryValue === "number" ? opportunity.monetaryValue : 0,
      assignedTo: opportunity.assignedTo ?? "",
      status: opportunity.status ?? "open"
    };
    const changed = {};
    for (const [key, now] of Object.entries(all)) if (now !== was[key]) changed[key] = now;
    if (changed.pipelineId !== void 0 && changed.pipelineStageId === void 0) changed.pipelineStageId = all.pipelineStageId;
    return changed;
  }

  // Agora New App 2.42.0: cambiar la etapa del embudo desde la ficha del contacto (Bandeja y Contactos), sin abrir el formulario.
  // Solo oportunidades abiertas con al menos dos etapas conocidas; guarda al elegir y pinta de nuevo con lo que devuelve la cuenta.
  function etapaRapida(item) {
    const stages = asList3(item?.stages);
    if (!item?.id || (item.status && item.status !== "open") || stages.length < 2) return "";
    const actual = stages.some((st) => st.id === item.pipelineStageId) ? "" : '<option value="" selected disabled>Elige una etapa</option>';
    return `<div class="op-etapa"><span>Etapa</span><select data-op-etapa="${esc5(item.id)}" aria-label="Etapa de ${esc5(item.name || "la oportunidad")}">${actual}${stages.map((st) => `<option value="${esc5(st.id)}"${st.id === item.pipelineStageId ? " selected" : ""}>${esc5(st.name)}</option>`).join("")}</select></div><span class="op-etapa-st" data-op-etapa-st="${esc5(item.id)}" role="status" aria-live="polite"></span>`;
  }
  // La fila «Etapa» de la tarjeta: el selector si se puede cambiar; si no, el nombre (así la etapa no sale dos veces).
  function filaEtapa(item, puede, esc) {
    const sel = puede ? etapaRapida(item) : "";
    return sel || (item.stageName ? `<div><span>Etapa</span><strong>${esc(item.stageName)}</strong></div>` : "");
  }
  function bindEtapaRapida(root, { items = [], guardar, alGuardar }) {
    root.querySelectorAll("[data-op-etapa]").forEach((sel) => {
      const id = sel.dataset.opEtapa, item = asList3(items).find((x) => x.id === id);
      sel.onchange = async () => {
        const st = root.querySelector(`[data-op-etapa-st="${CSS.escape(id)}"]`), antes = item?.pipelineStageId || "";
        if (!sel.value || sel.value === antes) return;
        sel.disabled = true;
        saveFeedback(st, "Cambiando la etapa…");
        try {
          const body = { pipelineStageId: sel.value, requestId: crypto.randomUUID().replace(/-/g, "") };
          try {
            await guardar(id, body);
          } catch (error) {
            // La cuenta pide espaciar las escrituras: si la espera es corta, se espera el turno y se intenta una vez más.
            const espera = Number(error.retryAfter) || 0;
            if (error.status !== 429 || espera < 1 || espera > 20) throw error;
            saveFeedback(st, "Cambiando la etapa…"); // 2.50.5 · sin mencionar la cuota
            await new Promise((r) => setTimeout(r, espera * 1e3 + 300));
            if (!sel.isConnected) return;
            await guardar(id, body);
          }
          if (item) { item.pipelineStageId = sel.value; item.stageName = sel.selectedOptions[0]?.textContent || item.stageName; }
          window.dispatchEvent(new Event("agora:opportunity-edited"));
          saveFeedback(st, "Etapa cambiada.", "success");
          fichaToast("Etapa cambiada.");
          alGuardar?.(id);
        } catch (error) {
          sel.value = antes;
          saveFeedback(st, friendly(error), "error");
        } finally {
          sel.disabled = false;
        }
      };
    });
  }

  // agora/message-view.js
  var esc6 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var KINDS2 = [
    ["image", /\.(png|jpe?g|gif|webp|avif|bmp|svg|heic)(\?|$)/i],
    ["audio", /\.(mp3|m4a|aac|ogg|oga|opus|wav|amr)(\?|$)/i],
    ["video", /\.(mp4|mov|webm|3gp|m4v)(\?|$)/i],
    ["pdf", /\.pdf(\?|$)/i]
  ];
  /* 2.50.11 · `ARCHIVOS`: nombre y peso de lo enviado desde Ágora, por dirección. `VISTAS`: la copia local de una foto recién enviada, para que no parpadee. */
  var ARCHIVOS = /* @__PURE__ */ new Map(), VISTAS = /* @__PURE__ */ new Map(), adjuntosJs = null;
  var cargarAdjuntos = async () => adjuntosJs ||= await import("./adjuntos.js?v=2.50.25");
  var chatVivo = null, ENVIOS = /* @__PURE__ */ new Map(); // envíos sin terminar, por conversación: siguen aunque se abra otro chat
  window.addEventListener("beforeunload", (e) => { if ([...ENVIOS.values()].some((l) => l.some((x) => x.corre))) e.preventDefault(); });
  ["agora:logout", "agora:account-changing"].forEach((ev) => window.addEventListener(ev, () => { for (const l of ENVIOS.values()) l.forEach((x) => x.corre?.abort()); ENVIOS.clear(); }));
  var PESO_TIPO = { pdf: "PDF", doc: "Word", docx: "Word", xls: "Excel", xlsx: "Excel", txt: "Texto", zip: "ZIP", rar: "RAR" };
  function archivoRotulo(file) {
    const ext = (file.name.match(/\.([A-Za-z0-9]{1,5})$/)?.[1] || "").toLowerCase(), tipo = PESO_TIPO[ext] || (ext ? ext.toUpperCase() : "Archivo"), base = ext ? file.name.slice(0, -ext.length - 1) : file.name;
    const codigo = !base || /^[a-f0-9-]{16,}$/i.test(base) || /^[A-Za-z0-9_-]{20,}$/.test(base) && /\d/.test(base), kb = file.size / 1024;
    return { nombre: codigo ? tipo === "Archivo" ? "Archivo" : `Archivo ${tipo}` : base, detalle: tipo + (file.size ? `, ${kb >= 1024 ? (kb / 1024).toLocaleString("es", { maximumFractionDigits: 1 }) + " MB" : Math.max(1, Math.round(kb)) + " KB"}` : "") };
  }
  function archivosMarkup(files) {
    return `<div class="arch">${files.length > 1 ? `<small class="arch-n">${files.length} archivos</small>` : ""}${files.map((f) => { const r = archivoRotulo(f); return `<div class="arch-f"><div><b>${esc6(r.nombre)}</b><small>${esc6(r.detalle)}</small></div><a href="${esc6(f.url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir ${esc6(r.nombre)}">Abrir</a></div>`; }).join("")}</div>`;
  }
  function attachmentsOf(message) {
    const raw = Array.isArray(message?.attachments) ? message.attachments : [];
    const files = [];
    for (const item of raw.slice(0, 40)) {
      const url = typeof item === "string" ? item : item && typeof item.url === "string" ? item.url : null;
      if (!url) continue;
      let parsed;
      try {
        parsed = new URL(url);
      } catch {
        continue;
      }
      if (parsed.protocol !== "https:") continue;
      let name2;
      try {
        name2 = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() || "archivo");
      } catch {
        name2 = "archivo";
      }
      const kind = item?.type === "audio" ? "audio" : (KINDS2.find(([, test]) => test.test(parsed.pathname)) || ["file"])[0];
      if (item?.type === "audio" && typeof item.name === "string") name2 = item.name;
      const mio = ARCHIVOS.get(url);
      if (mio) name2 = mio.name;
      files.push({ url: parsed.href, name: name2.slice(0, 120), kind, size: mio?.size || 0 });
    }
    return files;
  }
  var ICONS = {
    pdf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 3v4h4M9 13h6M9 16.5h6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    file: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 12.5 13.6 7a2.6 2.6 0 0 1 3.7 3.7l-7 7a4.2 4.2 0 0 1-6-6l6.6-6.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function attachmentMarkup(file) {
    if (file.kind === "image") return `<button type="button" class="att-image loading" data-view="${esc6(file.url)}" data-name="${esc6(file.name)}" aria-label="Ver la imagen ${esc6(file.name)} a pantalla completa"><img src="${esc6(VISTAS.get(file.url) || file.url)}" alt="${esc6(file.name)}" loading="lazy" decoding="async"></button>`;
    if (file.kind === "audio") return vozMarkup(file);
    if (file.kind === "video") return `<div class="att-media"><video controls preload="metadata" playsinline src="${esc6(VISTAS.get(file.url) || file.url)}"></video><a href="${esc6(file.url)}" target="_blank" rel="noopener noreferrer">${esc6(file.name)}</a></div>`;
    return archivosMarkup([file]);
  }
  /* 2.50.9 · Nota de voz con tarjeta propia. Un solo reproductor para toda la pantalla: así el audio no se corta cuando llegan mensajes y
     la lista se vuelve a pintar. La línea es un dibujo fijo por audio (no mide el sonido). */
  var VOZ = { audio: null, url: "", vel: 0, dur: /* @__PURE__ */ new Map(), cuadro: 0 };
  var VOZ_VEL = [["Normal", 1], ["Rápido", 1.5], ["Muy rápido", 2]];
  var ICONO_PLAY = '<svg class="voz-i1" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>', ICONO_PAUSA = '<svg class="voz-i2" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6.5 4.500h3.500v15H6.500zM14 4.500h3.500v15H14z" fill="currentColor"/></svg>';
  var vozTiempo = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  function vozLinea(texto) {
    let h = 7;
    for (const ch of texto) h = h * 31 + ch.charCodeAt(0) >>> 0;
    const azar = () => (h = h * 1664525 + 1013904223 >>> 0) / 4294967296;
    const fase = azar() * 9, altos = Array.from({ length: 40 }, (_, j) => (.25 + azar() * .75) * (.35 + .65 * Math.abs(Math.sin(j * .7 + fase)))), puntos = [];
    for (let x = 0; x <= 150; x += .5) {
      const u = x / 150, k = u * 30, i = Math.floor(k), a = altos[i] * (1 - k % 1) + altos[i + 1] * (k % 1), borde = Math.min(1, u * 9, (1 - u) * 9);
      puntos.push(`${x} ${(12 - Math.sin(x * 1.32) * a * borde * 10.5).toFixed(1)}`);
    }
    return "M" + puntos.join("L");
  }
  function vozMarkup(file) {
    const url = esc6(file.url), linea = `<path d="${vozLinea(file.url)}" fill="none" stroke="currentColor" stroke-width="1.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`, dur = VOZ.dur.get(file.url);
    const onda = (k) => `<svg class="${k}" viewBox="0 0 150 24" preserveAspectRatio="none" aria-hidden="true">${linea}</svg>`;
    return `<div class="voz" data-voz="${url}"><button type="button" class="voz-pl" aria-label="Escuchar la nota de voz">${ICONO_PLAY}${ICONO_PAUSA}</button><div class="voz-on" data-voz-ir>${onda("voz-c0")}${onda("voz-c1")}</div><div class="voz-pie"><span class="voz-t">${dur ? vozTiempo(Math.max(1, Math.round(dur))) : "Nota de voz"}</span><button type="button" class="voz-vel" aria-label="Velocidad de la nota de voz" hidden></button></div>${dur ? "" : `<audio preload="metadata" src="${url}" hidden></audio>`}</div>`;
  }
  function pintarVoz() {
    const a = VOZ.audio, total = a && Number.isFinite(a.duration) ? a.duration : VOZ.dur.get(VOZ.url) || 0;
    document.querySelectorAll(".voz[data-voz]").forEach((el) => {
      const mia = !!a && el.dataset.voz === VOZ.url, suena = mia && !a.paused, avance = mia && total ? Math.min(1, a.currentTime / total) : 0;
      el.classList.toggle("suena", suena);
      el.querySelector(".voz-pl").setAttribute("aria-label", suena ? "Pausar la nota de voz" : "Escuchar la nota de voz");
      el.querySelector(".voz-c1").style.clipPath = `inset(0 ${(100 - avance * 100).toFixed(1)}% 0 0)`;
      const dur = VOZ.dur.get(el.dataset.voz);
      el.querySelector(".voz-t").textContent = mia && a.currentTime > 0 ? vozTiempo(a.currentTime) : dur ? vozTiempo(Math.max(1, Math.round(dur))) : "Nota de voz";
      const vel = el.querySelector(".voz-vel");
      vel.hidden = !suena;
      vel.textContent = VOZ_VEL[VOZ.vel][0];
    });
    cancelAnimationFrame(VOZ.cuadro);
    if (a && !a.paused) VOZ.cuadro = requestAnimationFrame(pintarVoz);
  }
  function vozCallar() {
    if (!VOZ.audio) return;
    VOZ.audio.pause();
    VOZ.url = "";
    pintarVoz();
  }
  document.addEventListener("loadedmetadata", (e) => {
    const el = e.target.closest?.(".voz[data-voz]");
    if (!el) return;
    const guardar = () => {
      if (!Number.isFinite(e.target.duration)) return;
      VOZ.dur.set(el.dataset.voz, e.target.duration);
      e.target.remove();
      pintarVoz();
    };
    // Algunas grabaciones no traen su duración: al saltar al final, el navegador la calcula.
    if (!Number.isFinite(e.target.duration)) {
      e.target.addEventListener("durationchange", guardar);
      e.target.currentTime = 1e7;
    } else guardar();
  }, true);
  document.addEventListener("click", (e) => {
    const el = e.target.closest?.(".voz[data-voz]");
    if (!el) return;
    if (e.target.closest(".voz-vel")) {
      VOZ.vel = (VOZ.vel + 1) % VOZ_VEL.length;
      if (VOZ.audio) VOZ.audio.playbackRate = VOZ_VEL[VOZ.vel][1];
      pintarVoz();
      return;
    }
    const url = el.dataset.voz, ir = e.target.closest("[data-voz-ir]");
    if (ir && VOZ.url === url && VOZ.audio && Number.isFinite(VOZ.audio.duration)) {
      const r = ir.getBoundingClientRect();
      VOZ.audio.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * VOZ.audio.duration;
      pintarVoz();
      return;
    }
    if (!e.target.closest(".voz-pl")) return;
    if (!VOZ.audio) {
      VOZ.audio = new Audio();
      VOZ.audio.addEventListener("ended", () => { VOZ.audio.currentTime = 0; pintarVoz(); });
      VOZ.audio.addEventListener("pause", pintarVoz);
      VOZ.audio.addEventListener("play", pintarVoz);
      VOZ.audio.addEventListener("loadedmetadata", () => { if (Number.isFinite(VOZ.audio.duration)) VOZ.dur.set(VOZ.url, VOZ.audio.duration); });
    }
    if (VOZ.url === url && !VOZ.audio.paused) { VOZ.audio.pause(); return; }
    if (VOZ.url !== url) {
      VOZ.url = url;
      VOZ.audio.src = url;
    }
    VOZ.audio.playbackRate = VOZ_VEL[VOZ.vel][1];
    VOZ.audio.play().catch((error) => {
      if (error?.name === "AbortError") return;
      VOZ.url = "";
      document.querySelectorAll(`.voz[data-voz="${CSS.escape(url)}"]`).forEach((x) => { x.outerHTML = `<a class="att-file broken" href="${esc6(url)}" target="_blank" rel="noopener noreferrer">${ICONS.file}<span>No se pudo reproducir el audio</span><b>Abrir original</b></a>`; });
    });
  });
  /* 2.50.9 · Varias fotos juntas: una grande y la tira de miniaturas. */
  function albumMarkup(files) {
    return `<div class="foto-album" data-fotos="${esc6(JSON.stringify(files.map((f) => [f.url, f.name])))}"></div>`;
  }
  function pintarAlbum(el, activa = 0) {
    const fotos = JSON.parse(el.dataset.fotos), n = fotos.length, caben = Math.min(5, n), desde = Math.max(0, Math.min(activa - 2, n - caben));
    const tira = Array.from({ length: caben }, (_, k) => {
      const i = desde + k, faltan = n - i, mas = k === caben - 1 && faltan > 1;
      return `<button type="button" class="foto-mini${i === activa ? " activa" : ""}" data-foto="${i}" aria-label="Ver la foto ${i + 1} de ${n}"${i === activa ? ' aria-current="true"' : ""}><img src="${esc6(VISTAS.get(fotos[i][0]) || fotos[i][0])}" alt="" loading="lazy" decoding="async">${mas ? `<b>+${faltan}</b>` : ""}</button>`;
    }).join("");
    el.innerHTML = `<div class="foto-marco">${attachmentMarkup({ kind: "image", url: fotos[activa][0], name: fotos[activa][1] })}<span class="foto-n">${activa + 1} de ${n}</span></div><div class="foto-tira">${tira}</div><span class="foto-total">${n} fotos</span>`;
    bindImagenes(el);
    el.querySelectorAll("[data-foto]").forEach((b) => b.onclick = () => { const i = Number(b.dataset.foto); pintarAlbum(el, i); el.querySelector(`[data-foto="${i}"]`)?.focus({ preventScroll: true }); });
  }
  function bindAttachments(root) {
    root.querySelectorAll(".foto-album[data-fotos]").forEach((el) => pintarAlbum(el));
    bindImagenes(root);
    if (VOZ.url) pintarVoz();
  }
  function bindImagenes(root) {
    root.querySelectorAll(".att-image").forEach((button) => {
      const img = button.querySelector("img");
      const done = () => button.classList.remove("loading");
      if (img.complete && img.naturalWidth) done();
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", () => {
        button.outerHTML = `<a class="att-file broken" href="${esc6(button.dataset.view)}" target="_blank" rel="noopener noreferrer">${ICONS.file}<span>No se pudo cargar la imagen</span><b>Abrir original</b></a>`;
      }, { once: true });
      button.onclick = () => openViewer(button.dataset.view, button.dataset.name);
    });
  }
  function openViewer(url, name2) {
    document.querySelector(".viewer")?.remove();
    const viewer = document.createElement("div");
    viewer.className = "viewer";
    viewer.setAttribute("role", "dialog");
    viewer.setAttribute("aria-modal", "true");
    viewer.setAttribute("aria-label", `Imagen ${name2 || ""}`);
    viewer.innerHTML = `<div class="viewer-bar"><span>${esc6(name2 || "Imagen")}</span><a href="${esc6(url)}" target="_blank" rel="noopener noreferrer">Abrir original</a><button type="button" class="viewer-close" aria-label="Cerrar la imagen">×</button></div><img src="${esc6(VISTAS.get(url) || url)}" alt="${esc6(name2 || "Imagen")}">`;
    const close = () => {
      viewer.remove();
      document.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
    const onKey = (event) => {
      if (event.key === "Escape") close();
    };
    const opener = document.activeElement;
    viewer.addEventListener("click", (event) => {
      if (event.target === viewer || event.target.tagName === "IMG") close();
    });
    viewer.querySelector(".viewer-close").onclick = close;
    document.addEventListener("keydown", onKey);
    document.body.appendChild(viewer);
    viewer.querySelector(".viewer-close").focus();
  }
  var STATES2 = {
    sending: ["Enviando…", "wait"],
    pending: ["En cola del canal", "wait"],
    queued: ["En cola del canal", "wait"],
    scheduled: ["Programado", "wait"],
    sent: ["Enviado", "ok"],
    delivered: ["Entregado", "ok"],
    read: ["Leído", "ok"],
    opened: ["Abierto", "ok"],
    clicked: ["Abierto", "ok"],
    connected: ["Conectada", "ok"],
    received: ["Recibido", "ok"],
    failed: ["No enviado", "bad"],
    undelivered: ["No entregado", "bad"],
    opt_out: ["Se dio de baja", "bad"]
  };
  var CAUSES = {
    TYPE_WHATSAPP: ["Han pasado más de 24 horas desde el último mensaje del contacto: WhatsApp sólo deja escribir con una plantilla aprobada.", "El número no tiene WhatsApp o no está bien escrito.", "El contacto bloqueó el número de la empresa.", "La cuenta de WhatsApp Business tiene un aviso de calidad o de pago pendiente."],
    TYPE_SMS: ["El número no es válido o no admite SMS.", "El contacto respondió STOP y se dio de baja.", "Falta saldo o el registro del número que envía."],
    TYPE_EMAIL: ["La dirección no existe o el correo rebotó.", "El servidor del destinatario lo rechazó."],
    TYPE_INSTAGRAM: ["Han pasado más de 24 horas desde el último mensaje del contacto.", "La cuenta de Instagram se desconectó o el contacto la bloqueó."],
    TYPE_FACEBOOK: ["Han pasado más de 24 horas desde el último mensaje del contacto.", "La página se desconectó o el contacto la bloqueó."]
  };
  var OPT_OUT = "El contacto pidió no recibir mensajes por este canal. No se le puede escribir por aquí hasta que vuelva a escribir él o se reactive.";
  function reasonOf(message) {
    const candidates = [message?.error, message?.errorMessage, message?.meta?.error, message?.meta?.errorMessage, message?.meta?.reason, message?.meta?.error?.message, message?.error?.message];
    for (const value of candidates) if (typeof value === "string" && value.trim()) return value.trim().slice(0, 200);
    return null;
  }
  function statusInfo(message) {
    const [label, tone] = STATES2[message?.status] || ["", ""];
    if (tone !== "bad") return { label, tone, reason: null, causes: [] };
    const reason = reasonOf(message);
    if (message.messageType === "TYPE_WHATSAPP" && attachmentsOf(message).some(file => file.kind === "audio")
        && (/file you're trying to send is too large|request couldn't be processed|media upload error/i.test(reason ?? "") || String(message.errorCode ?? message.meta?.error?.code ?? "") === "131053")) {
      return { label, tone, reason: "WhatsApp no pudo procesar el archivo de audio o rechazó su tamaño.", causes: [] };
    }
    return { label, tone, reason, causes: message.status === "opt_out" ? [OPT_OUT] : CAUSES[message.messageType] || ["Revisa el número o la dirección del contacto y el estado del canal."] };
  }
  // Agora New App 2.19.1 · Quién envió cada mensaje saliente: iniciales de la persona (desde Ágora o desde la cuenta)
  // o el ícono de automatización (flujos, campañas, envíos masivos, integraciones). Pedido del usuario.
  var QUIEN = { autores: /* @__PURE__ */ new Map(), equipo: {} };
  var ICONO_AUTO = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><path d="M6.5 10v3a3.5 3.5 0 0 0 3.5 3.5h4"/><path d="M17.5 3l-2.2 3.6h3.4L16.5 10.2"/></svg>';
  var ICONO_PERSONA = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/></svg>';
  function iniciales(nombre) {
    const p = String(nombre || "").trim().split(/\s+/).filter(Boolean);
    return ((p[0]?.[0] || "") + (p.length > 1 ? p[p.length - 1][0] : p[0]?.[1] || "")).toUpperCase() || "?";
  }
  function quienMarkup(m) {
    if (m?.direction !== "outbound") return "";
    const yo = m.autorLocal ? (window.AgoraUI?.yo?.() || "") : "";
    const nombre = yo || QUIEN.autores.get(m.id) || (m.userId && QUIEN.equipo[m.userId]) || "";
    if (nombre) return `<span class="msg-who" title="Enviado por ${esc6(nombre)}" aria-label="Enviado por ${esc6(nombre)}">${esc6(iniciales(nombre))}</span>`;
    const auto = { workflow: "Enviado por una automatización", campaign: "Enviado por una campaña", bulk_actions: "Enviado en un envío masivo", api: "Enviado por una automatización o integración" }[m.source];
    if (auto) return `<span class="msg-who msg-auto" title="${auto}" aria-label="${auto}">${ICONO_AUTO}</span>`;
    return `<span class="msg-who msg-persona" title="Enviado por un usuario de la cuenta" aria-label="Enviado por un usuario de la cuenta">${ICONO_PERSONA}</span>`;
  }
  // Agora New App 2.40.0 · Recorrido de la conversación (pedido del usuario): arriba del chat, en orden, en qué publicación
  // comentó, su comentario exacto, qué automatización se activó (y la palabra clave), el DM automático y su respuesta.
  // Se arma con los mensajes que trae la cuenta (tipo y origen de cada uno); los nombres de los flujos los da nuestro servidor.
  var HILO = { nombres: /* @__PURE__ */ new Map(), pidiendo: /* @__PURE__ */ new Map() };
  var HILO_COMENTARIO = { TYPE_INSTAGRAM_COMMENT: "Instagram", TYPE_FACEBOOK_COMMENT: "Facebook", TYPE_TIKTOK_COMMENT: "TikTok" };
  var HILO_CANAL = { TYPE_INSTAGRAM: "Instagram", TYPE_FACEBOOK: "Messenger", TYPE_FB_MESSENGER: "Messenger", TYPE_WHATSAPP: "WhatsApp", TYPE_SMS: "SMS", TYPE_EMAIL: "correo", TYPE_LIVE_CHAT: "el chat web", TYPE_WEBCHAT: "el chat web", TYPE_TIKTOK: "TikTok", TYPE_GMB: "Google" };
  var HILO_AUTO = { workflow: "Automatización", api: "Automatización", campaign: "Campaña", bulk_actions: "Envío masivo" };
  function hiloNombres(connection, alLlegar) {
    if (HILO.nombres.has(connection)) return HILO.nombres.get(connection);
    if (!HILO.pidiendo.has(connection)) HILO.pidiendo.set(connection, request2(`workspace/automatizaciones?connectionId=${encodeURIComponent(connection)}`).then((r) => {
      HILO.nombres.set(connection, r && typeof r.nombres === "object" && r.nombres ? r.nombres : {});
    }).catch(() => HILO.nombres.set(connection, {})).finally(() => HILO.pidiendo.delete(connection)));
    // 2.40.1 · cada quien que pregunta mientras se pide (chat y ventana) recibe el aviso.
    if (alLlegar) HILO.pidiendo.get(connection).then(() => alLlegar(), () => {});
    return null;
  }
  function hiloBuscar(obj, claves, prueba, hondo = 0) {
    if (!obj || typeof obj !== "object" || hondo > 3) return "";
    for (const k of claves) {
      const v = obj[k];
      if (typeof v === "string" && v.trim() && (!prueba || prueba(v))) return v.trim();
    }
    for (const v of Object.values(obj)) {
      if (v && typeof v === "object") {
        const r = hiloBuscar(v, claves, prueba, hondo + 1);
        if (r) return r;
      }
    }
    return "";
  }
  var hiloUrl = (v) => /^https?:\/\/[^\s"'<>]+$/i.test(v);
  function hiloFlujo(m) {
    if (!m) return "";
    const id = hiloBuscar({ a: m.workflowId, m: m.meta }, ["a", "workflowId", "workflow_id", "flowId"], (v) => /^[A-Za-z0-9_-]{1,80}$/.test(v));
    return id || (typeof m.meta?.workflow?.id === "string" ? m.meta.workflow.id : "");
  }
  function hiloPost(m, red) {
    const meta = m?.meta && typeof m.meta === "object" ? m.meta : {};
    const url = hiloBuscar(meta, ["permalink", "permalinkUrl", "permalink_url", "postUrl", "post_url", "postLink", "link", "url"], hiloUrl);
    const img = hiloBuscar(meta, ["thumbnailUrl", "thumbnail_url", "thumbnail", "mediaUrl", "media_url", "fullPicture", "full_picture", "picture", "imageUrl", "image"], hiloUrl);
    const texto = hiloBuscar(meta, ["caption", "postText", "post_text", "message", "text", "title"]);
    const id = hiloBuscar(meta, ["postId", "post_id", "mediaId", "media_id", "parentId", "objectId"]) || (typeof meta.post?.id === "string" ? meta.post.id : "");
    const enlace = url || (red === "Facebook" && /^\d+_\d+$/.test(id) ? `https://www.facebook.com/${id}` : "");
    return { url: enlace, img, texto: texto.slice(0, 220), id };
  }
  function hiloPalabra(comentario, flujo) {
    const fold = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const nombre = " " + fold(flujo).replace(/[^a-z0-9ñ]+/g, " ") + " ";
    if (!flujo) return "";
    for (const w of String(comentario || "").split(/[^\p{L}\p{N}]+/u)) {
      if (w.length >= 2 && nombre.includes(" " + fold(w) + " ")) return w.toUpperCase();
    }
    return "";
  }
  var HILO_ICON = {
    persona: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/></svg>',
    post: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/></svg>',
    abrir: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>'
  };
  function hiloQuien(m, nombres) {
    if (!m) return null;
    if (m.direction !== "outbound") return { tipo: "contacto", txt: "Contacto" };
    const persona = (m.autorLocal ? window.AgoraUI?.yo?.() : "") || QUIEN.autores.get(m.id) || (m.userId && QUIEN.equipo[m.userId]) || "";
    if (persona) return { tipo: "persona", txt: persona };
    if (HILO_AUTO[m.source]) {
      const f = hiloFlujo(m), n = f && nombres ? nombres[f] : "";
      return { tipo: "auto", txt: HILO_AUTO[m.source], flujo: n || "" };
    }
    return { tipo: "persona", txt: m.userId ? "Usuario de la cuenta" : "Equipo" };
  }
  function hiloChip(q) {
    if (!q) return "";
    const ic = q.tipo === "auto" ? ICONO_AUTO : HILO_ICON.persona;
    return `<span class="hl-chip hl-${q.tipo}">${ic}<span>${esc6(q.txt)}</span></span>`;
  }
  function hiloMarkup(lista, { nombres = null, incompleto = false } = {}) {
    const msgs = lista.filter((m) => m && !/^TYPE_ACTIVITY|^TYPE_INTERNAL/.test(m.messageType || ""));
    if (!msgs.length) return "";
    const hora = (m) => {
      const d = new Date(m.dateAdded);
      return isNaN(d) ? "" : d.toLocaleString("es-VE", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    };
    const auto = (m) => m.direction === "outbound" && !!HILO_AUTO[m.source] && !(QUIEN.autores.get(m.id) || m.autorLocal);
    const primero = msgs[0], red = HILO_COMENTARIO[primero.messageType];
    let origen, pasos = [];
    const paso = (clave, titulo, m, extra = {}) => pasos.push({ clave, titulo, m, ...extra });
    if (red) {
      origen = { tipo: "comentario", txt: `Inició por un comentario en ${red}` };
      origen.post = hiloPost(primero, red);
      origen.red = red;
      paso("comentario", "Comentario", primero, { texto: primero.body });
      const i = msgs.indexOf(primero), auto1 = msgs.slice(i + 1).find((m) => m.direction === "outbound" && !HILO_COMENTARIO[m.messageType]);
      const esAuto = auto1 && auto(auto1);
      const q = esAuto ? hiloQuien(auto1, nombres) : null;
      paso("auto", "Automatización", esAuto ? auto1 : null, { flujo: q?.flujo || "", palabra: hiloPalabra(primero.body, q?.flujo), cargando: esAuto && hiloFlujo(auto1) && !nombres, vacio: auto1 ? "No se activó ninguna: le respondió una persona." : "Todavía no se activó ninguna." });
      paso("dm", esAuto ? "DM automático" : "Primer DM", auto1, { texto: auto1?.body, vacio: "Todavía no se le escribió por DM." });
      const resp = auto1 ? msgs.slice(msgs.indexOf(auto1) + 1).find((m) => m.direction !== "outbound" && !HILO_COMENTARIO[m.messageType]) : null;
      paso("resp", "Su respuesta por DM", resp, { texto: resp?.body, vacio: "Todavía no responde." });
    } else if (auto(primero)) {
      const q = hiloQuien(primero, nombres);
      origen = { tipo: "auto", txt: `Inició por ${q.txt === "Automatización" ? "una automatización" : q.txt === "Campaña" ? "una campaña" : "un envío masivo"}` };
      paso("auto", q.txt, primero, { flujo: q.flujo, cargando: hiloFlujo(primero) && !nombres });
      paso("dm", "Mensaje automático", primero, { texto: primero.body });
      const resp = msgs.slice(1).find((m) => m.direction !== "outbound");
      paso("resp", "Su respuesta", resp, { texto: resp?.body, vacio: "Todavía no responde." });
    } else if (primero.direction !== "outbound") {
      const canal = HILO_CANAL[primero.messageType];
      origen = { tipo: "dm", txt: canal ? `Inició por DM directo en ${canal}` : "Inició por un mensaje del contacto" };
      paso("dm", "Su primer mensaje", primero, { texto: primero.body });
      const resp = msgs.slice(1).find((m) => m.direction === "outbound");
      paso("resp", "Primera respuesta", resp, { texto: resp?.body, vacio: "Todavía no se le respondió." });
    } else {
      origen = { tipo: "equipo", txt: "Inició el equipo con un mensaje" };
      paso("dm", "Primer mensaje", primero, { texto: primero.body });
      const resp = msgs.slice(1).find((m) => m.direction !== "outbound");
      paso("resp", "Su respuesta", resp, { texto: resp?.body, vacio: "Todavía no responde." });
    }
    const filas = pasos.map((p) => {
      const m = p.m, q = hiloQuien(m, nombres);
      let cuerpo;
      if (!m) cuerpo = `<span class="hl-vacio">${esc6(p.vacio || "")}</span>`;
      else if (p.clave === "auto") {
        const nom = p.flujo ? `«${esc6(p.flujo)}»` : p.cargando ? "Buscando su nombre…" : "Automatización de la cuenta";
        cuerpo = `<span class="hl-txt"><b>${nom}</b></span>${p.palabra ? `<span class="hl-clave">Palabra clave: <b>${esc6(p.palabra)}</b></span>` : ""}`;
      } else cuerpo = `<span class="hl-txt">${p.texto ? `«${esc6(String(p.texto).slice(0, 400))}»` : "Mensaje sin texto"}</span>`;
      const ir = m ? ` data-hl-ir="${esc6(m.id)}" role="button" tabindex="0" title="Ver este mensaje en el chat"` : "";
      return `<li class="hl-paso hl-p-${p.clave}${m ? "" : " hl-falta"}"${ir}><span class="hl-punto" aria-hidden="true"></span><div class="hl-cab"><span class="hl-tit">${esc6(p.titulo)}</span>${m && p.clave !== "auto" ? hiloChip(q) : ""}${m ? `<time>${esc6(hora(m))}</time>` : ""}</div>${cuerpo}</li>`;
    }).join("");
    let postHtml = "";
    if (origen.post) {
      const po = origen.post;
      const prev = `${po.img ? `<img class="hl-img" src="${esc6(po.img)}" alt="" loading="lazy" decoding="async" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'hl-img hl-img-vacia'}))">` : `<span class="hl-img hl-img-vacia">${HILO_ICON.post}</span>`}<span class="hl-post-t"><span class="hl-tit">Publicación</span>${po.texto ? `«${esc6(po.texto)}»` : `Publicación de ${esc6(origen.red)}`}</span>`;
      postHtml = po.url ? `<a class="hl-post" href="${esc6(po.url)}" target="_blank" rel="noopener noreferrer">${prev}<span class="hl-ver">${HILO_ICON.abrir}Ver publicación</span></a>` : `<div class="hl-post">${prev}<span class="hl-ver hl-sin">La cuenta no envió el enlace a la publicación</span></div>`;
    }
    // Agora New App 2.40.1 · se muestra en una ventana (pedido del usuario: «que abra en ventana y no sea desplegable»).
    return `<div class="hl-barra"><span class="hl-origen hl-o-${origen.tipo}">${origen.tipo === "auto" ? ICONO_AUTO : origen.tipo === "comentario" ? HILO_ICON.post : HILO_ICON.persona}<b>${esc6(origen.txt)}</b></span>${incompleto ? '<span class="hl-nota">Según los mensajes cargados</span>' : ""}</div>${postHtml}<ol class="hl-pasos">${filas}</ol>`;
  }
  var MARCA_RELOJ = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  var MARCA_UNA = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>';
  var MARCA_DOS = '<svg viewBox="0 0 34 24" width="17" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 13l5 5L19 6"/><path d="M15 17l1 1L28 6"/></svg>';
  var MARCAS = { sending: MARCA_RELOJ, pending: MARCA_RELOJ, queued: MARCA_RELOJ, scheduled: MARCA_RELOJ, sent: MARCA_UNA, delivered: MARCA_DOS, read: MARCA_DOS, opened: MARCA_DOS, clicked: MARCA_DOS };
  function statusMarkup(message, time, completa = time) {
    const info = statusInfo(message);
    if (message?.direction === "inbound" && info.tone !== "bad") info.label = "";
    // 2.50.9 · dentro de la burbuja: la hora y la marca (reloj, una, dos, dos en oro). El texto queda para el lector de pantalla y al pasar el ratón.
    const marca = info.tone === "bad" ? esc6(info.label) : `${MARCAS[message?.status] || ""}<span class="sr-only">${esc6(info.label)}</span>`;
    const line = `<time title="${esc6(completa)}">${esc6(time)}${info.label ? ` <span class="msg-state ${esc6(info.tone)}${["read", "opened", "clicked"].includes(message?.status) ? " visto" : ""}" title="${esc6(info.label)}">${marca}</span>` : ""}</time>`;
    if (info.tone !== "bad") return line;
    const retry = message.direction === "outbound" && typeof message.body === "string" && message.body.trim() && message.status !== "opt_out" ? `<button type="button" class="msg-retry" data-retry="${esc6(message.id)}">Volver a escribirlo</button>` : "";
    return `${line}<details class="msg-why"><summary>Por qué</summary>
    ${info.reason ? `<p><b>Motivo indicado por el canal:</b> ${esc6(info.reason)}</p>` : ""}
    ${info.causes.length ? `<p>${info.reason ? "Otras causas habituales:" : "La cuenta no indica el motivo. Causas habituales:"}</p><ul>${info.causes.map((c) => `<li>${esc6(c)}</li>`).join("")}</ul>` : ""}${retry}</details>`;
  }
  var svg = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="ui-icon">${path}</svg>`;
  var trazo = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="ui-icon" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  var UI_ICONS = {
    warning: svg('<path d="M10.3 4.7a2 2 0 0 1 3.4 0l7.5 13A2 2 0 0 1 19.5 21h-15a2 2 0 0 1-1.7-3.3zM12 9v4m0 4h.01" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'),
    send: svg('<path fill="currentColor" d="M3.3 4.3a1 1 0 0 1 1.3-.9l16 7.1a1.6 1.6 0 0 1 0 3l-16 7.1a1 1 0 0 1-1.4-1.1L5 13.4l8.4-1a.4.4 0 0 0 0-.8l-8.4-1-1.8-6.1z"/><path d="M2.8 12h4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'),
    plus: svg('<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
    tag: svg('<path d="M3 4h8l10 10-7 7L3 10V4Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="7.5" cy="8" r="1.2" fill="currentColor"/>'),
    mic: svg('<rect x="9" y="3" width="6" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3m-3 0h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
    back: svg('<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
    phone: trazo('<path d="M3 9.600C3 3.200 21 3.200 21 9.600V11h-4.600V8.900H7.600V11H3zM7.300 12.200 4.600 17v3h14.800v-3l-2.700-4.800"/><circle cx="12" cy="15.300" r="2.200"/>'), /* 2.50.9 · teléfono de mesa */
    ganada: trazo('<circle cx="12" cy="12" r="9"/><path d="M8 12.300l2.800 2.800L16 9.600"/>'),
    perdida: trazo('<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>'),
    alarma: trazo('<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4.300l2.700 1.500M3.500 6.500L6.500 4M20.500 6.500L17.500 4"/>'),
    nota: trazo('<path d="M19.500 12.500V18a2.500 2.500 0 0 1-2.500 2.500H6A2.500 2.500 0 0 1 3.500 18V7A2.500 2.500 0 0 1 6 4.500h5.500"/><path d="M9 15l.8-3.300L18.200 3.300l2.500 2.500-8.400 8.400z"/>'),
    etiqueta: trazo('<path d="M12.500 3.500H20.500V11.500L11.500 20.500a1.500 1.500 0 0 1-2.100 0L3.500 14.600a1.500 1.500 0 0 1 0-2.100z"/><circle cx="16.300" cy="7.700" r="1.100"/>'),
    foto: trazo('<rect x="3.500" y="4.500" width="17" height="15" rx="2.500"/><path d="M4 16.500l4.500-4.500 4 4 2.500-2.500 5 5"/><circle cx="15.500" cy="9.200" r="1.300"/>'),
    archivo: trazo('<path d="M6 3.500h8l4.500 4.500v12.500H6z"/><path d="M13.500 3.500V8.500h5M9 12.500h6M9 16h6"/>'),
    camara: trazo('<path d="M4 7.500h3.500L9 5h6l1.500 2.500H20A1.500 1.500 0 0 1 21.500 9v9A1.500 1.500 0 0 1 20 19.500H4A1.500 1.500 0 0 1 2.500 18V9A1.500 1.500 0 0 1 4 7.500z"/><circle cx="12" cy="13" r="3.500"/>'),
    filtro: trazo('<path d="M4 6h16M7 12h10M10 18h4"/>'),
    plantilla: trazo('<path d="M4 4h16v12.500h-7L8.500 20.500v-4H4z"/><path d="M12.600 6.800l-2.800 4h4.200l-2.700 3.600"/>'),
    papelera: trazo('<path d="M4 7h16M9.500 7V4.500h5V7M6 7l1 13h10l1-13M10 11v5.500M14 11v5.500"/>'),
    listo: trazo('<path d="M4 12.500l5 5L20 6.500"/>'),
    cerrar: trazo('<path d="M6 6l12 12M18 6L6 18"/>'),
    avion: trazo('<path d="M4 12l16-8-6 16-3-7z"/>'),
    video: svg('<rect x="3" y="6" width="12" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m15 10 5-3v10l-5-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'),
    contact: svg('<circle cx="12" cy="8.5" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>')
  };
  const EXECUTIVE_VOICE_LABEL = "Mensaje de Voz del Ejecutivo";

  const ATENEA_EXTERNAL_NOTICE = "Atenea detecta que existen mensajes en esta conversación enviados por el equipo fuera de la app. Ágora no se hace responsable de la comunicación fuera de la misma ni sobre aquello que no se relacione en la bitácora.";
  const callPhone = contact => String(contact?.phone ?? "").replace(/[\s().-]/g, "");
  function contactCall(contact, unavailable = false) {
    if (!contact) return {notice: unavailable ? "No se pudo consultar la ficha del contacto." : "La ficha del contacto se está cargando."};
    const phone = callPhone(contact);
    if (!phone) return {notice: "El contacto no tiene número de teléfono agregado en la ficha."};
    if (!/^\+?\d{6,15}$/.test(phone)) return {notice: "El número de teléfono de la ficha no es válido."};
    if (contact.dnd) return {notice: "El contacto está marcado como «No contactar» en su ficha."};
    const caps = workspace.me?.user?.capabilities || {};
    if (caps.viewConversations === false || caps.sendMessages === false) return {notice: "Tu usuario no tiene permiso para llamar desde esta pantalla."};
    return {href: `tel:${phone}`};
  }
  function contactCallLink(contact, id = "", unavailable = false) {
    const {href, notice} = contactCall(contact, unavailable);
    return `<a class="ag-call" ${id ? `id="${id}"` : ""} href="${href || "#llamar"}" ${notice ? `data-call-notice="${esc6(notice)}" aria-haspopup="dialog"` : ""} aria-label="Llamar al contacto" title="Llamar al contacto">${UI_ICONS.phone}</a>`;
  }
  function contactVideoButton() {
    return `<button type="button" class="ag-video-call" data-contact-video aria-label="Videollamada" title="Videollamada" aria-haspopup="dialog">${UI_ICONS.video}</button>`;
  }
  function showContactNotice(title, message) {
    const dialog = document.querySelector("#action-dialog");
    if (dialog.open) return false;
    const content = document.querySelector("#dialog-content");
    content.innerHTML = `<h2 id="contact-notice-title">${esc6(title)}</h2><p id="contact-notice-text" class="dialog-copy">${esc6(message)}</p><div class="dialog-actions"><button type="button" class="primary" data-contact-notice-close>Entendido</button></div>`;
    dialog.setAttribute("aria-labelledby", "contact-notice-title");
    dialog.setAttribute("aria-describedby", "contact-notice-text");
    dialog.addEventListener("close", () => {
      dialog.removeAttribute("aria-labelledby");
      dialog.removeAttribute("aria-describedby");
    }, {once: true});
    content.querySelector("[data-contact-notice-close]").onclick = () => dialog.close();
    dialog.showModal();
    return true;
  }
  /* 2.50.12 · Videollamada con Google Meet: el servidor entrega el enlace (sala nueva o el fijo de la empresa). Nada se envía solo: el mensaje queda escrito en el chat. */
  async function videollamada(boton) {
    if (!showContactNotice("Videollamada", "Preparando la sala…")) return;
    const dialog = document.querySelector("#action-dialog"), texto = dialog.querySelector("#contact-notice-text"), acts = dialog.querySelector(".dialog-actions"), enChat = !!boton.closest(".live-chat-header");
    texto.setAttribute("role", "status");
    let r;
    try {
      const h = {"Content-Type": "application/json"}, res = await fetch("/api/workspace/meet/sala", {method: "POST", headers: h, credentials: "same-origin", body: "{}"}); r = await res.json().catch(() => ({}));
      if (!res.ok || r.error) throw Error(r.error || "No se pudo preparar la videollamada.");
    } catch (error) { if (texto.isConnected) texto.textContent = error instanceof TypeError ? "Sin conexión. Vuelve a intentarlo." : error.message; return; }
    if (!texto.isConnected || !dialog.open) return;
    const caja = enChat ? document.querySelector("#live-reply") : null, puede = !!caja && !caja.disabled && caja.offsetParent !== null;
    texto.textContent = r.nueva ? "La sala está lista. Envíale el enlace a tu cliente y entra." : "Esta es la sala de la empresa. Envíale el enlace a tu cliente y entra.";
    texto.insertAdjacentHTML("afterend", `<p class="meet-enlace"><code>${esc6(r.enlace.replace("https://", ""))}</code></p>`);
    acts.innerHTML = `<button type="button" class="secondary" data-meet-copiar>Copiar enlace</button>${puede ? '<button type="button" class="secondary" data-meet-chat>Escribir en el chat</button>' : ""}<a class="primary" href="${esc6(r.enlace)}" target="_blank" rel="noopener noreferrer">Entrar a la sala</a>`;
    acts.querySelector("[data-meet-copiar]").onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(r.enlace); b.textContent = "Copiado"; } catch { b.textContent = "Cópialo de arriba"; } };
    acts.querySelector("[data-meet-chat]")?.addEventListener("click", () => {
      dialog.close(); if (!caja.isConnected) return;
      caja.value = (caja.value.trim() ? caja.value.trimEnd() + "\n" : "") + "Te espero en esta videollamada: " + r.enlace;
      caja.dispatchEvent(new Event("input", {bubbles: true})); caja.focus();
    });
  }
  document.addEventListener("click", e => {
    const button = e.target.closest?.("[data-call-notice], [data-contact-video]");
    if (!button) return;
    e.preventDefault();
    if (button.hasAttribute("data-contact-video")) videollamada(button);
    else showContactNotice("Llamar al contacto", button.dataset.callNotice);
  });

  // agora/live-inbox.js
  /* 2.50.9 · menús del chat (Contactar, «+» y filtros): un botón con aria-controls y su panel [data-cv-menu]. */
  function cerrarMenuCv(menu, foco = false) {
    const boton = document.querySelector(`[aria-controls="${menu.id}"]`);
    menu.hidden = true;
    boton?.setAttribute("aria-expanded", "false");
    if (foco) boton?.focus({ preventScroll: true });
  }
  function abrirMenuCv(boton, event) {
    event.stopPropagation();
    const menu = document.getElementById(boton.getAttribute("aria-controls"));
    const abrir = menu.hidden;
    document.querySelectorAll("[data-cv-menu]:not([hidden])").forEach((m) => cerrarMenuCv(m));
    if (!abrir) return;
    menu.hidden = false;
    boton.setAttribute("aria-expanded", "true");
  }
  document.addEventListener("click", (e) => {
    document.querySelectorAll(".live-chat-more[open]").forEach(details => {
      if (!details.contains(e.target)) details.open = false;
    });
    document.querySelectorAll("[data-cv-menu]:not([hidden])").forEach((m) => { if (!m.contains(e.target) || e.target.closest("[data-cv-cierra]")) cerrarMenuCv(m); });
    if (e.target.closest?.(".channel-menu")) return;
    document.querySelectorAll(".channel-list:not([hidden])").forEach((m) => {
      m.hidden = true;
      m.parentElement.querySelector(".channel-current")?.setAttribute("aria-expanded", "false");
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") document.querySelectorAll("[data-cv-menu]:not([hidden])").forEach((m) => cerrarMenuCv(m, true));
    const enMenu = ["ArrowDown", "ArrowUp"].includes(e.key) && document.querySelector('[data-cv-menu][role="menu"]:not([hidden])');
    if (enMenu) {
      const ops = [...enMenu.querySelectorAll('[role="menuitem"]:not([hidden])')], i = ops.indexOf(document.activeElement);
      e.preventDefault();
      ops[e.key === "ArrowDown" ? (i + 1) % ops.length : (Math.max(i, 0) - 1 + ops.length) % ops.length]?.focus();
    }
    if (e.key === "Escape") document.querySelectorAll(".channel-list:not([hidden])").forEach((m) => {
      m.hidden = true;
      m.parentElement.querySelector(".channel-current")?.setAttribute("aria-expanded", "false");
    });
  });
  var calm = () => {
    try {
      return matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return false;
    }
  };
  var ASUNTO = '<label class="live-subject-field"><span class="sr-only">Asunto</span><input id="live-subject" maxlength="200" required placeholder="Asunto del correo"></label>';
  var COLA_BURBUJA = '<svg class="cola-b" width="13" height="16" viewBox="0 0 13 16" aria-hidden="true"><path d="M0 0v13c2 2.200 6.500 3 13 2.600C8.500 13.500 6.500 10 6.500 4V0z" fill="currentColor"/></svg>';
  var horaCorta = (value) => { const d = new Date(value); return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("es", { hour: "numeric", minute: "2-digit", hour12: true }).format(d); };
  /* 2.50.9 · Fotos sueltas y seguidas (misma persona, menos de 10 minutos) se ven como una sola tarjeta. */
  function agruparFotos(lista) {
    const salida = [];
    for (const m of lista) {
      // 2.50.11 · también los archivos seguidos van en una tarjeta. El primero puede llevar texto; los siguientes no.
      const files = attachmentsOf(m), bien = files.length > 0 && !["failed", "undelivered", "opt_out"].includes(m.status);
      const tipo = !bien ? "" : files.every((f) => f.kind === "image") ? "foto" : files.every((f) => ["pdf", "file"].includes(f.kind)) ? "archivo" : "";
      const ant = salida[salida.length - 1], solo = !m.body && tipo;
      if (solo && ant?.tipo === tipo && ant.m.direction === m.direction && (ant.m.autorLocal && m.autorLocal || ant.m.userId === m.userId && ant.m.source === m.source && ant.m.messageType === m.messageType) && Date.parse(m.dateAdded) - Date.parse(ant.m.dateAdded) < 6e5) {
        ant.files.push(...files);
        ant.ids.push(m.id);
        // Cada uno avanza a su ritmo (la cuenta confirma uno antes que otro): la tarjeta no se parte y dice el estado del más atrasado.
        const paso = (x) => ["sending", "pending", "queued", "accepted", "sent", "delivered", "read"].indexOf(x.status), atras = paso(ant.m) < paso(m) ? ant.m : m;
        ant.m = { ...m, status: atras.status, body: ant.m.body || m.body };
      } else salida.push({ m, files, tipo, ids: [m.id] });
    }
    return salida;
  }
  var scrollEnd = (el, smooth) => el.scrollTo({ top: el.scrollHeight, behavior: smooth && !calm() ? "smooth" : "auto" });
  var drafts = /* @__PURE__ */ new Map();
  ["agora:logout", "agora:account-changing"].forEach(event => window.addEventListener(event, () => {
    drafts.clear();
    for (const key of Object.keys(sessionStorage)) if (key.startsWith("agora-send:")) sessionStorage.removeItem(key);
  }));
  var sendChannels = { TYPE_WHATSAPP: "WhatsApp", TYPE_INSTAGRAM: "IG", TYPE_FACEBOOK: "FB", TYPE_EMAIL: "Email", TYPE_INSTAGRAM_COMMENT: "IG", TYPE_FACEBOOK_COMMENT: "FB" };
  var esc7 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var channel = (value) => ({ TYPE_WHATSAPP: "WhatsApp", TYPE_INSTAGRAM: "Instagram", TYPE_SMS: "SMS", TYPE_EMAIL: "Email", TYPE_FACEBOOK: "Messenger", TYPE_CALL: "Llamada", TYPE_LIVE_CHAT: "Chat web", TYPE_INTERNAL_COMMENTS: "Nota interna", TYPE_INSTAGRAM_COMMENT: "Comentario en Instagram", TYPE_FACEBOOK_COMMENT: "Comentario en Facebook" })[value] || "Conversación";
  var contactName = (c) => [c.contactName, c.fullName, c.name, [c.firstName, c.lastName].filter(Boolean).join(" ")]
    .map(value => typeof value === "string" ? value.trim() : "")
    .find(value => value && !/^contacto(?: sin nombre)?$/i.test(value)) || "";
  var name = (c) => contactName(c) || "Contacto sin nombre";
  var initials = (c) => name(c).split(/\s+/).slice(0, 2).map((s) => [...s][0]).join("").toUpperCase();
  function contactPhoto(contact) {
    for (const candidate of [contact?.profilePhoto, contact?.profilePicture, contact?.contactPhoto]) {
      if (typeof candidate !== "string" || candidate.length > 2048) continue;
      try {
        const url = new URL(candidate);
        const photoHosts = /(?:^|\.)(fbcdn\.net|cdninstagram\.com|whatsapp\.net)$/i; // Agora New App 2.46.57: el navegador nunca carga nada de la cuenta directamente
        if (url.protocol === "https:" && !url.username && !url.password && !url.port && photoHosts.test(url.hostname)) return url.href;
      } catch {}
    }
    return "";
  }
  const contactAvatarPhotos = new Map();
  ["agora:logout", "agora:account-changing"].forEach(event =>
    window.addEventListener(event, () => contactAvatarPhotos.clear()));
  function contactAvatar(contact, classes = "", lazy = false) {
    const id = contact.contactId ?? contact.id;
    const key = id ? JSON.stringify([workspace.current(), id]) : null;
    const photo = contactPhoto(contact);
    if (key && photo) contactAvatarPhotos.set(key, photo);
    const url = photo || contactAvatarPhotos.get(key) || "";
    return `<span class="avatar contact-avatar ${classes}" aria-hidden="true" data-avatar-url="${esc7(url)}"${lazy ? " data-avatar-lazy" : ""}><span>${esc7(initials(contact))}</span></span>`;
  }
  function loadContactAvatars(root) {
    root.querySelectorAll(".contact-avatar[data-avatar-url]").forEach(avatar => {
      const url = avatar.dataset.avatarUrl;
      delete avatar.dataset.avatarUrl;
      if (!url) return;
      const image = new Image();
      image.alt = "";
      image.referrerPolicy = "no-referrer";
      if (avatar.hasAttribute("data-avatar-lazy")) image.loading = "lazy";
      image.onload = () => avatar.classList.add("has-photo");
      image.onerror = () => image.remove();
      image.src = url;
      avatar.append(image);
    });
  }
  var when = (value) => {
    if (!value) return "";
    const d = new Date(typeof value === "string" && /^\d{4}-\d\d-\d\d \d\d:/.test(value) ? value.replace(" ", "T") + "Z" : value);
    if (Number.isNaN(d.getTime())) return "";
    const today = /* @__PURE__ */ new Date();
    today.setHours(0, 0, 0, 0);
    const day = new Date(d);
    day.setHours(0, 0, 0, 0);
    const ago = Math.round((today - day) / 864e5);
    if (ago <= 0) return new Intl.DateTimeFormat("es", { timeStyle: "short" }).format(d);
    if (ago === 1) return "Ayer";
    if (ago < 7) return new Intl.DateTimeFormat("es", { weekday: "short" }).format(d);
    return new Intl.DateTimeFormat("es", { day: "numeric", month: "short" }).format(d);
  };
  var date = (value) => {
    if (!value) return "";
    const d = new Date(typeof value === "string" && /^\d{4}-\d\d-\d\d \d\d:/.test(value) ? value.replace(" ", "T") + "Z" : value);
    return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("es", { dateStyle: "short", timeStyle: "short" }).format(d);
  };
  async function buscarEnVivo(pedir, vigente, enEspera = () => {}) {
    while (vigente()) {
      try { return await pedir(); }
      catch (error) {
        const segundos = Math.ceil(Number(error.retryAfter));
        if (error.status !== 429 || !Number.isFinite(segundos) || segundos < 1) throw error;
        if (!vigente()) break;
        enEspera(segundos);
        await new Promise(resolve => setTimeout(resolve, segundos * 1000));
      }
    }
    throw new Error("La búsqueda cambió.");
  }

  async function request2(path, method = "GET", csrf2 = "", body = null, signal) {
    const multipart = body instanceof FormData;
    const r = await fetch((window.AGORA_API || "/api/") + path, { method, signal, cache: "no-store", ...body !== null ? { body: multipart ? body : JSON.stringify(body) } : {}, headers: { ...multipart ? {} : { "Content-Type": "application/json" }, ...csrf2 ? { "X-CSRF-Token": csrf2 } : {} } });
    let data;
    try {
      data = await r.json();
    } catch {
      const error = Error(`El servidor devolvió una respuesta no válida (HTTP ${r.status}). Reintenta; si persiste, comparte este código.`);
      error.status = r.status;
      throw error;
    }
    if (!r.ok) {
      const error = Error((data.error || "Error de conexión") + (data.retryAfter ? ` Espera ${data.retryAfter} segundos.` : ""));
      error.code = data.code;
      error.status = r.status;
      error.retryAfter = Number(data.retryAfter || r.headers.get("Retry-After")) || 0;
      throw error;
    }
    return data;
  }
  function publishUnread(count) {
    if (Number.isInteger(count) && count >= 0) window.dispatchEvent(new CustomEvent("agora:unread", { detail: count }));
  }
  async function renderLiveInbox(container) {
    container.agoraLiveDispose?.();
    const instance = /* @__PURE__ */ Symbol();
    container.agoraLiveInstance = instance;
    const active = () => container.agoraLiveInstance === instance && container.dataset.view === "inbox";
    container.innerHTML = skeleton("list", 7);
    const phone = matchMedia("(max-width: 600px)");
    const desktop = matchMedia("(min-width: 1001px)");
    const viewport = window.visualViewport;
    let vigiaFinal = null, tandas = 0, moreFailed = false;
    let arrangeChat = null, pendingProfileShortcut = "";
    let reminderTimer, windowHintTimer, avisoTimer, contactoChat = null, etapaChat = "";
    let chatExterno = false, historialReciente = "";
    // Agora New App · El aviso de Atenea se consulta en la ficha del chat, sin interrumpir la conversación.
    const avisoExternoFicha = (abierto = false) => `<details class="live-external-notice" ${chatExterno ? "" : "hidden"} ${abierto ? "open" : ""}>
      <summary>${UI_ICONS.warning}<span>Mensajes enviados fuera de Ágora</span></summary>
      <p>${esc7(ATENEA_EXTERNAL_NOTICE)}</p>
    </details>`;
    const shownReminders = new Set();
    let clearVoice = () => {}, syncVoice = () => {};
    try {
      let say = function(text = "") {
        autoStatus.textContent = text;
        autoStatus.hidden = text === "";
      }, schedule2 = function(seconds = interval) {
        clearTimeout(timer3);
        if (!canRefresh()) return;
        timer3 = setTimeout(tick, Math.max(1, seconds) * 1e3);
      }, scheduleChat = function(seconds = effectiveChatDelay()) {
        clearTimeout(pollTimer);
        if (!canRefresh() || !selected || !layout.classList.contains("chat-open")) return;
        pollTimer = setTimeout(pollChat, Math.max(2, seconds, pause - Date.now() / 1e3) * 1e3 + Math.random()*1000);
      }, schedulePulse = function(seconds = PULSE) {
        clearTimeout(pulseTimer);
        if (!canRefresh()) return;
        pulseTimer = setTimeout(pulseTick, Math.max(2, seconds) * 1e3 + Math.random()*1000);
      }, wake = function() {
        if (selected) pintarRecordatorio(selected);
        updateWindowHint();
        clearTimeout(timer3);
        clearTimeout(chatTimer);
        clearTimeout(pollTimer);
        clearTimeout(pulseTimer);
        if (canRefresh()) {
          say();
          schedule2(Math.max(1, pause - Date.now() / 1e3));
          scheduleChat(2);
          schedulePulse(1);
        } else say(navigator.onLine ? "En pausa mientras la pantalla está oculta" : "Sin conexión · se reanudará solo");
      }, list = function() {
        const stamp = (c) => {
          const n = Number(c.lastMessageDate);
          return Number.isFinite(n) && n > 0 ? n : Date.parse(c.lastMessageDate) || 0;
        };
        const conRec = (c) => Date.parse(recordatorioDe(c.id)?.at) <= Date.now() ? 0 : 1;
        /* Agora New App 2.50.1 · vista del colega: «Con recordatorio» y orden (más recientes, más antiguas o no leídas primero). */
        const orden = container.querySelector("#live-orden")?.value || "recientes";
        let base2 = filter === "waiting" ? conversations.filter((c) => c.lastMessageDirection !== "outbound").sort((a, b) => stamp(a) - stamp(b)) : filter === "rec" ? conversations.filter((c) => recordatorios.has(c.id)) : conversations;
        if (orden === "antiguas") base2 = [...base2].sort((a, b) => stamp(a) - stamp(b));
        else if (orden === "noleidas") base2 = [...base2].sort((a, b) => (b.unreadCount > 0) - (a.unreadCount > 0) || stamp(b) - stamp(a));
        else if (filter !== "waiting") base2 = [...base2].sort((a, b) => stamp(b) - stamp(a));
        const visible = searchTerm ? conversations : [...base2].sort((a, b) => conRec(a) - conRec(b));
        const waited = (c) => {
          const m = Math.max(0, Math.round((Date.now() - stamp(c)) / 6e4));
          return m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 1440)} d`;
        };
        pintarCuentas();
        /* 2.50.1 · Panel vacío: cuántas están sin responder y botón para abrir la más antigua (solo al tocar). */
        const vacioEl = !selected && container.querySelector("#live-messages [data-vacio]");
        if (vacioEl) {
          const sinR = conversations.filter((c) => c.lastMessageDirection !== "outbound").sort((a, b) => stamp(a) - stamp(b));
          vacioEl.innerHTML = "Selecciona una conversación para consultar su historial." + (sinR.length ? `<br><strong>${sinR.length} sin responder</strong><br><button type="button" class="btn btn-sm live-abrir-antigua" id="live-abrir-antigua">Abrir la más antigua</button>` : "");
          const bt = vacioEl.querySelector("#live-abrir-antigua");
          if (bt) bt.onclick = () => open(sinR[0]);
        }
        const listEl = $("#live-list");
        if (visible.length && !listEl.dataset.painted) setTimeout(() => {
          listEl.dataset.painted = "1";
        }, 1200);
        const shown = visible; /* 2.50.1 · el teléfono muestra la lista completa, como el escritorio */
        $("#live-list").innerHTML = shown.map((c) => {
          const rec = recordatorioDe(c.id), nuevas = Number(c.unreadCount) || 0, espera = c.lastMessageDirection !== "outbound" && stamp(c);
          const pie = [rec ? `<span class="rec-chip" title="Recordatorio de seguimiento">${UI_ICONS.alarma}${esc7(cuandoTexto(rec.at))}</span>` : "", filter === "waiting" && espera ? `<span class="waiting${Date.now() - stamp(c) > 36e5 ? " late" : ""}">Espera ${waited(c)}</span>` : "", team ? `<small class="live-assignee${c.assignedTo ? "" : " none"}">${c.assignedTo ? esc7(team[c.assignedTo] || "Otra persona del equipo") : "Sin asignar"}</small>` : ""].join("");
          return `<button type="button" class="conversation-item live-conversation ${selected?.id === c.id ? "selected" : ""}${rec ? " con-rec" : ""}" data-live-id="${esc7(c.id)}" data-unread="${nuevas > 0}" aria-label="Abrir conversación de ${esc7(name(c))}" aria-pressed="${selected?.id === c.id}"><span class="cv-foto">${contactAvatar(c, "", true)}${canalInsignia(c.lastMessageType)}</span><span class="conversation-info"><header><strong>${esc7(name(c))}</strong><time title="${esc7(date(c.lastMessageDate))}">${esc7(when(c.lastMessageDate))}</time></header><span class="cv-linea2"><p>${c.lastMessageDirection === "outbound" ? MARCA_UNA : ""}<span>${esc7(c.lastMessageBody || "Sin vista previa")}</span></p>${nuevas ? `<b class="unread">${nuevas}<span class="sr-only"> pendientes</span></b>` : ""}</span>${pie ? `<footer>${pie}</footer>` : ""}</span></button>`;
        }).join("") || (listLoading ? skeleton("list", 7) : listFailed ? "" : '<p class="empty">No hay conversaciones con este filtro.</p>');
        loadContactAvatars(listEl);
        /* 2.50.9 · la lista sigue sola al llegar al final. Si tres tandas seguidas no traen nada que mostrar, se detiene y ofrece el botón. */
        vigiaFinal?.disconnect();
        if (moreFailed) $("#live-list").insertAdjacentHTML("beforeend", `<div class="cv-mas-lista" role="status"><span>No se pudieron cargar más conversaciones.</span><button type="button" id="live-more" class="btn btn-sm">Reintentar</button></div>`);
        else if (hasMore) {
          const sola = tandas < 3 && "IntersectionObserver" in window;
          $("#live-list").insertAdjacentHTML("beforeend", sola || loadingMore ? '<div class="cv-mas-lista" id="live-final" role="status">Cargando más</div>' : '<div class="cv-mas-lista"><button type="button" id="live-more" class="btn btn-sm">Cargar más conversaciones</button></div>');
          if (sola && !loadingMore && !listLoading) {
            vigiaFinal = new IntersectionObserver((entradas) => {
              if (!entradas.some((x) => x.isIntersecting) || !$("#live-list").offsetParent) return;
              tandas++;
              page_more();
            }, { rootMargin: "240px 0px" });
            vigiaFinal.observe($("#live-final"));
          }
        }
        container.querySelectorAll("[data-live-id]").forEach((b) => b.onclick = async () => {
          const c = conversations.find((item) => item.id === b.dataset.liveId);
          if (!c || b.disabled) return;
          if (!searchTerm) { open(c); return; }
          const version = generation;
          const vigente = () => active() && version === generation && b.isConnected;
          b.disabled = true;
          feedback.textContent = "Abriendo conversación…";
          try {
            const path = `workspace/conversation?connectionId=${encodeURIComponent(select.value)}&conversationId=${encodeURIComponent(c.id)}&contactId=${encodeURIComponent(c.contactId || "")}`;
            const data = await buscarEnVivo(() => request2(path), vigente, esperarBusqueda);
            if (vigente()) { feedback.textContent = ""; open(data.conversation); }
          } catch (error) {
            if (vigente()) feedback.textContent = friendly(error);
          } finally {
            b.disabled = false;
          }
        });
        const more = $("#live-more");
        if (more) more.onclick = () => { tandas = 0; moreFailed = false; page_more(); };
      }, renderMessages = function() {
        const log = $("#live-log");
        queueMicrotask(() => {
          updateWindowHint();
          syncVoice();
          syncVoiceConfirmation();
        });
        const bubbles = $("#live-bubbles");
        const lotes = selected ? ENVIOS.get(select.value + ":" + selected.id) || [] : [], enLote = new Set(lotes.flatMap((l) => l.items.map((i) => i.mensaje).filter(Boolean)));
        const ordered = [...messages.values()].filter((m) => !enLote.has(m.id)).sort((a, b) => (Date.parse(a.dateAdded) || 0) - (Date.parse(b.dateAdded) || 0));
        const dayLabel = new Intl.DateTimeFormat("es", { dateStyle: "long" });
        const hoy = dayLabel.format(Date.now()), ayer = dayLabel.format(Date.now() - 864e5);
        let previousDay = "", anterior = null;
        const nombres = HILO.nombres.get(select.value);
        const autor = (m) => m.direction === "outbound" ? hiloQuien(m, nombres) : null;
        const juntos = agruparFotos(ordered);
        bubbles.innerHTML = juntos.map((g, indice) => {
          const m = g.m, siguiente = juntos[indice + 1]?.m;
          const time = Date.parse(m.dateAdded);
          const day = Number.isFinite(time) ? dayLabel.format(time) : "";
          const nuevoDia = day && day !== previousDay;
          const divider = nuevoDia ? `<div class="live-chat-day">${day === hoy ? "Hoy" : day === ayer ? "Ayer" : esc7(day)}</div>` : "";
          if (day) previousDay = day;
          const files = g.files, fotos = files.filter((f) => f.kind === "image"), docs = files.filter((f) => ["pdf", "file"].includes(f.kind)), otros = (fotos.length > 1 ? files.filter((f) => f.kind !== "image") : files).filter((f) => !docs.includes(f));
          const body = m.body ? esc7(m.body) : files.length ? "" : "Mensaje sin texto";
          const failed = ["failed", "undelivered", "opt_out"].includes(m.status);
          const dm = { TYPE_INSTAGRAM_COMMENT: "IG", TYPE_FACEBOOK_COMMENT: "FB" }[m.messageType];
          const tag = commentTypes[m.messageType] ? `<span class="comment-tag">Comentario en una publicación de ${commentTypes[m.messageType]}</span>` : "";
          const dmButton = dm && m.direction !== "outbound" ? `<button type="button" class="reply-dm" data-dm="${dm}">Responder como DM</button>` : "";
          const outbound = m.direction === "outbound", por = autor(m), previo = anterior && !nuevoDia ? autor(anterior) : null;
          // 2.50.9 · quién lo envió va arriba, dentro de la burbuja, y no se repite si sigue la misma persona.
          const porTxt = por && !(previo && previo.txt === por.txt && previo.flujo === por.flujo) ? `<span class="msg-por msg-por-${por.tipo}">${esc7(por.txt)}${por.flujo ? ` · ${esc7(por.flujo)}` : ""}</span>` : "";
          const ultima = !siguiente || siguiente.direction !== m.direction || (Number.isFinite(Date.parse(siguiente.dateAdded)) && dayLabel.format(Date.parse(siguiente.dateAdded)) !== day);
          const tipo = !body && !tag && files.length === 1 && files[0].kind === "audio" ? " es-voz" : !tag && fotos.length > 1 && fotos.length === files.length ? " es-album" : !tag && files.length === 1 && files[0].kind === "image" ? " es-foto" : "";
          anterior = m;
          const adjuntos = files.length ? `<div class="live-attachments">${fotos.length > 1 ? albumMarkup(fotos) : ""}${otros.map(attachmentMarkup).join("")}${docs.length ? archivosMarkup(docs) : ""}</div>` : "", texto = body ? `<span class="msg-txt">${body}</span>` : "", visual = /es-(foto|album)/.test(tipo);
          return `${divider}<div class="live-message-row${outbound ? " is-outbound" : ""}${ultima ? " cola" : ""}${m.reciente ? " entra" : ""}">
            <div class="bubble${outbound ? " out" : ""}${failed ? " failed" : ""}${tipo}" data-mid="${esc7(m.id)}"${g.ids.length > 1 ? ` data-mids="${esc7(g.ids.join(" "))}"` : ""}>${porTxt}${tag}${visual ? "" : texto}${dmButton}${adjuntos}${visual ? texto : ""}${quienMarkup(m)}${statusMarkup(m, horaCorta(m.dateAdded), date(m.dateAdded))}${ultima ? COLA_BURBUJA : ""}</div></div>`;
        }).join("") + lotes.map((l) => `<div class="live-message-row is-outbound cola"><div class="bubble out adj-lote${l.visual ? " es-foto" : ""}" data-lote="${l.id}">${adjuntosJs.loteMarkup(l)}${COLA_BURBUJA}</div></div>`).join("") || '<p class="empty">No hay mensajes disponibles.</p>';
        for (const m of ordered) if (m.reciente) delete m.reciente; // la animación de entrada se ve una sola vez
        bindAttachments(log);
        log.querySelectorAll("[data-dm]").forEach((button) => button.onclick = () => {
          const row = $("#live-channel-row"), target = row?.querySelector(`[data-channel="${button.dataset.dm}"]`);
          const already = chatChannel === button.dataset.dm;
          if (!already && (!target || target.disabled)) {
            avisoEnvio("Este contacto todavía no se puede responder por mensaje directo.");
            return;
          }
          if (!already) target.click();
          const field = $("#live-reply");
          if (field) {
            field.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
            field.focus();
          }
          avisoEnvio("Respondes por mensaje directo, no en el comentario.");
        });
        if (messages.size && !log.dataset.painted) setTimeout(() => {
          log.dataset.painted = "1";
        }, 1200);
        // Agora New App 2.40.1 · el recorrido se abre en una ventana desde la ficha («Recorrido»); aquí solo se guarda lo cargado.
        hiloUltimo = { conn: select.value, convId: selected?.id, ordered, incompleto: !!cursor };
        if (ordered.length) { const convId = selected?.id; hiloNombres(select.value, () => { if (active() && selected?.id === convId) renderMessages(); }); }
        const firstComment = ordered.length && commentTypes[ordered[0].messageType] ? ordered[0] : null;
        const anyComment = firstComment ? null : ordered.find((m) => commentTypes[m.messageType]);
        if (anyComment && bubbles.innerHTML.indexOf('class="empty"') < 0) {
          const net = commentTypes[anyComment.messageType];
          bubbles.insertAdjacentHTML("afterbegin", `<p class="origin-note">Este contacto también comentó en una publicación de ${net}. Tu respuesta se envía como mensaje directo.</p>`);
        }
        log.querySelectorAll("[data-retry]").forEach((button) => button.onclick = () => {
          const original = messages.get(button.dataset.retry);
          const field = $("#live-reply");
          if (!original || !field) return;
          field.value = original.body;
          field.dispatchEvent(new Event("input", { bubbles: true }));
          field.focus();
          avisoEnvio("Revisa el texto, elige el canal y pulsa Enviar.");
        });
      }, effectiveChatDelay = function() {
        return Math.max(CHAT_FALLBACK, pause - Date.now() / 1e3);
      }, puedeResponder = function(c) {
        return !!c.contactId && me?.user?.capabilities?.sendMessages !== false;
      }, contextoEnvio = function(c, connection) {
        // 2.50.11 · el envío sigue aunque se abra otro chat u otro módulo: pinta el chat que esté a la vista (`chatVivo`), si es el suyo.
        const clave = connection + ":" + c.id, csrf = me.csrf, vivo = () => chatVivo?.clave === clave && chatVivo.activo() ? chatVivo : null;
        return {
          conexion: connection, conversacion: c.id,
          pedir: (path, method, body, signal) => request2(path, method, csrf, body, signal),
          alAvanzar: (l) => vivo()?.avanzar(l),
          alCambiar: (l) => {
            if (!l.corre && l.items.every((i) => i.estado === "listo")) {
              const queda = (ENVIOS.get(clave) || []).filter((x) => x !== l);
              queda.length ? ENVIOS.set(clave, queda) : ENVIOS.delete(clave);
            }
            vivo()?.pintar();
          },
          alSalir: (l, items, r, texto) => {
            for (const i of items) {
              ARCHIVOS.set(i.url, { name: i.nombreFinal || i.nombre, size: i.pesoFinal || i.peso });
              if (i.vista) VISTAS.set(i.url, i.vista);
            }
            vivo()?.salio({ id: r.messageId, body: texto, attachments: items.map((i) => i.url), direction: "outbound", dateAdded: new Date().toISOString(), status: r.deliveryStatus, autorLocal: true },
              l.texto || (l.items.length > 1 ? `${l.items.length} ${l.visual ? "fotos" : "archivos"}` : l.items[0].etiqueta));
          }
        };
      }, puedeAdjuntar = function() {
        return chatChannel !== "WhatsApp" || whatsappWindowOpen();
      }, adjuntar = async function(c, archivos) {
        archivos = [...archivos];
        if (!archivos.length || !puedeResponder(c)) return;
        if (!puedeAdjuntar()) return avisoEnvio("Pasaron 24 horas: primero envía una plantilla y espera su respuesta.", 6000);
        const connection = select.value, version = chatGeneration, clave = connection + ":" + c.id, draft = drafts.get(clave), canal = chatChannel;
        if (draft?.sending) return avisoEnvio("Espera a que salga el mensaje anterior.", 4000);
        try { await cargarAdjuntos(); } catch { return avisoEnvio("No se pudo abrir. Revisa tu conexión y vuelve a intentarlo.", 6000); }
        if (!active() || version !== chatGeneration) return;
        const escrito = (valor) => { if (!draft) return; draft.message = valor; const t = $("#live-reply"); if (t && version === chatGeneration) { t.value = valor; t.dispatchEvent(new Event("input", { bubbles: true })); } };
        adjuntosJs.revisar({
          archivos, para: name(c), canal, icono: `<i class="ch-${esc7(canal)}" aria-hidden="true">${channelMarks[canal] || ""}</i>`, iconos: UI_ICONS, texto: draft?.message || "", asunto: draft?.subject || "",
          alCerrar: escrito,
          alEnviar: (datos) => {
            escrito("");
            const lote = adjuntosJs.crearLote(clave, canal, datos);
            ENVIOS.set(clave, [...ENVIOS.get(clave) || [], lote]);
            adjuntosJs.correr(lote, contextoEnvio(c, connection));
            if (version === chatGeneration) scrollEnd($("#live-log"), true);
          }
        });
      }, enlazarAdjuntos = function(c) {
        const zona = $("#live-messages"), caja = $(".adj-soltar"), version = chatGeneration;
        chatVivo = {
          clave: select.value + ":" + c.id,
          activo: () => active() && version === chatGeneration,
          pintar: () => { const log = $("#live-log"), abajo = log && log.scrollHeight - log.scrollTop - log.clientHeight < 120; renderMessages(); if (abajo) scrollEnd(log); },
          avanzar: (l) => { const el = $(`[data-lote="${l.id}"]`); if (el) adjuntosJs.avanzar(el, l); },
          salio: (m, resumen) => { messages.set(m.id, m); c.lastMessageBody = resumen; list(); scheduleChat(2); }
        };
        for (const [boton, entrada] of [["#live-fotos", "#live-in-fotos"], ["#live-archivo", "#live-in-archivo"], ["#live-camara", "#live-in-camara"]]) {
          const b = $(boton), e = $(entrada);
          if (!b) continue;
          b.onclick = () => puedeAdjuntar() ? e.click() : adjuntar(c, [1]);
          e.onchange = () => { const f = [...e.files]; e.value = ""; adjuntar(c, f); };
        }
        const conArchivos = (e) => [...e.dataTransfer?.types || []].includes("Files") && version === chatGeneration && puedeResponder(c);
        zona.ondragenter = zona.ondragover = (e) => { if (conArchivos(e)) { e.preventDefault(); caja.hidden = false; } };
        zona.ondragleave = (e) => { if (!zona.contains(e.relatedTarget)) caja.hidden = true; };
        zona.ondrop = (e) => { if (!conArchivos(e)) return; e.preventDefault(); caja.hidden = true; adjuntar(c, e.dataTransfer.files); };
        zona.onpaste = (e) => { if (e.clipboardData?.files.length && version === chatGeneration) { e.preventDefault(); adjuntar(c, e.clipboardData.files); } };
        $("#live-bubbles").onclick = (e) => {
          const b = e.target.closest("[data-lote-reintenta],[data-lote-cancela],[data-lote-quita]"), id = b?.closest("[data-lote]")?.dataset.lote;
          if (!id) return;
          const connection = select.value, clave = connection + ":" + c.id, lote = (ENVIOS.get(clave) || []).find((l) => l.id === id), ctx = contextoEnvio(c, connection);
          if (!lote) return;
          if (b.hasAttribute("data-lote-reintenta")) adjuntosJs.correr(lote, ctx);
          else adjuntosJs.descartar(lote, b.dataset.loteQuita ? lote.items.find((i) => i.id === b.dataset.loteQuita) : null, ctx);
        };
      }, composer = function(c, channels = null) {
        const offered = replyChannels(channels ?? threadChannel(c));
        const usable = usableChannels(offered);
        if (!usable.length || !puedeResponder(c)) return '<p class="live-readonly">Este canal todavía no admite respuestas desde aquí.</p>';
        const chosen = usable.find((o) => o.type === chatChannel) || usable[0];
        chatChannel = chosen.type;
        return `<form id="live-composer" class="live-composer"><p id="live-send-status" role="status"></p><p id="live-voice-confirmation" role="status" hidden></p><p id="live-window-hint" class="live-window-hint" role="status" hidden></p><div id="live-template-slot"></div><div id="live-subject-slot">${chosen.needsSubject ? ASUNTO : ""}</div>
          <div class="cv-linea"><div class="cv-campo"><div class="live-channels" id="live-channel-row" role="group" aria-label="Canal de envío" hidden></div><label class="sr-only" for="live-reply">Respuesta</label><textarea data-no-valida id="live-reply" enterkeyhint="send" maxlength="4000" rows="1" required placeholder="Mensaje"></textarea><button type="button" id="live-template-toggle" aria-label="Usar plantilla" title="Usar plantilla" hidden>${UI_ICONS.plantilla}</button></div><button type="button" id="live-camara" class="cv-redondo" aria-label="Tomar una foto" title="Tomar una foto">${UI_ICONS.camara}</button><button type="button" id="live-mic" class="cv-redondo cv-vino" aria-label="Grabar nota de voz" title="Grabar nota de voz" hidden>${UI_ICONS.mic}</button><button id="live-send" class="cv-redondo cv-vino" type="submit" aria-label="Enviar mensaje" title="Enviar">${UI_ICONS.avion}</button></div>
          <div id="live-voice-panel" class="cv-grabar" hidden><button type="button" id="live-voice-discard" aria-label="Descartar la grabación" title="Descartar">${UI_ICONS.papelera}</button><button type="button" id="live-voice-play" aria-label="Escuchar la grabación" title="Escuchar" hidden>${ICONO_PLAY}${ICONO_PAUSA}</button><div class="cv-grabar-c"><div><i aria-hidden="true"></i><span id="live-voice-state" role="status"></span><time id="live-voice-time">0:00</time></div><canvas id="live-voice-wave" aria-hidden="true"></canvas></div><button type="button" id="live-voice-pause" aria-label="Pausar la grabación" title="Pausar">${ICONO_PAUSA}${UI_ICONS.mic}</button><button type="button" id="live-voice-send" class="cv-vino" aria-label="Enviar la nota de voz" title="Enviar">${UI_ICONS.avion}</button><audio id="live-voice-preview" hidden></audio></div></form>`;
      }, avisoEnvio = function(texto, ms = 0) {
        /* 2.50.9 · la línea de avisos sobre el cuadro. «Mensaje aceptado» ya lo dice la marca de la burbuja: queda solo para el lector de pantalla. */
        const notice = $("#live-send-status");
        if (!notice) return;
        clearTimeout(avisoTimer);
        notice.textContent = texto;
        notice.classList.toggle("sr-only", /^(Mensaje aceptado|Enviando…)/.test(texto));
        if (ms) avisoTimer = setTimeout(() => { if (notice.isConnected && notice.textContent === texto) notice.textContent = ""; }, ms);
      }, applyChannels = function(c, offered, draft) {
        offered = replyChannels(offered);
        const row = $("#live-channel-row");
        if (!row) return;
        const usable = usableChannels(offered);
        const chosen = usable.find((o) => o.type === chatChannel) || usable[0];
        if (!chosen) return;
        chatChannel = chosen.type;
        row.hidden = false;
        row.innerHTML = pickerMarkup(offered);
        const campo = $("#live-reply");
        if (campo) campo.placeholder = phone.matches ? "Mensaje" : `Escribe por ${chosen.label}`;
        syncTemplates(c);
        const slot = $("#live-subject-slot");
        if (slot) {
          const present = !!$("#live-subject");
          if (chosen.needsSubject && !present) slot.innerHTML = ASUNTO;
          if (!chosen.needsSubject && present) slot.innerHTML = "";
          const topic = $("#live-subject");
          if (topic) {
            topic.value = draft.subject;
            topic.disabled = draft.sending;
            topic.oninput = () => draft.subject = topic.value;
          }
        }
        const current2 = row.querySelector(".channel-current"), menu = row.querySelector(".channel-list");
        if (current2 && menu) current2.onclick = (e) => {
          e.stopPropagation();
          const open2 = menu.hidden;
          menu.hidden = !open2;
          current2.setAttribute("aria-expanded", String(open2));
        };
        row.querySelectorAll("[data-channel]:not([disabled])").forEach((button) => button.onclick = () => {
          if (draft.sending || button.dataset.channel === chatChannel) return;
          clearVoice();
          chatChannel = button.dataset.channel;
          draft.notice = "";
          applyChannels(c, offered, draft);
          avisoEnvio(`Ahora respondes por ${button.querySelector(".live-channel-label").textContent}.`, 3500);
        });
      }, cuandoTexto = function(iso) {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return "";
        const hoy = /* @__PURE__ */ new Date();
        hoy.setHours(0, 0, 0, 0);
        const dia = new Date(d);
        dia.setHours(0, 0, 0, 0);
        const faltan = Math.round((dia - hoy) / 864e5);
        const hora = new Intl.DateTimeFormat("es-VE", { hour: "2-digit", minute: "2-digit" }).format(d);
        if (faltan === 0) return `hoy ${hora}`;
        if (faltan === 1) return `mañana ${hora}`;
        if (faltan === -1) return `ayer ${hora}`;
        if (faltan < 0) return `vencido · ${new Intl.DateTimeFormat("es-VE", { day: "numeric", month: "short" }).format(d)}`;
        return `${new Intl.DateTimeFormat("es-VE", { day: "numeric", month: "short" }).format(d)} ${hora}`;
      }, hiloDialog = function() {
        // Agora New App 2.40.1 · «Recorrido de la conversación» en ventana (se abre desde la ficha del contacto).
        const dialog2 = document.querySelector("#action-dialog"), content = document.querySelector("#dialog-content");
        const h = hiloUltimo;
        const pintar = () => {
          if (!h || h.convId !== selected?.id || !dialog2.open && content.dataset.hilo) return;
          const nombres = hiloNombres(h.conn, () => { if (dialog2.open && content.dataset.hilo === h.convId) pintar(); });
          const cuerpo = h.ordered.length ? hiloMarkup(h.ordered, { nombres, incompleto: h.incompleto }) : "";
          content.dataset.hilo = h.convId;
          content.innerHTML = `<h2 tabindex="-1" style="outline:none">Recorrido de la conversación</h2><div class="hilo">${cuerpo || '<p class="dialog-copy">Todavía no hay mensajes para armar el recorrido.</p>'}</div>`;
          const ir = (el) => {
            const b = document.querySelector(`#live-log :is([data-mid="${CSS.escape(el.dataset.hlIr)}"], [data-mids~="${CSS.escape(el.dataset.hlIr)}"])`);
            dialog2.close();
            if (!b) return;
            layout.classList.remove("contact-open");
            b.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
            b.classList.remove("hl-marca");
            void b.offsetWidth;
            b.classList.add("hl-marca");
          };
          content.querySelectorAll("[data-hl-ir]").forEach((el) => {
            el.onclick = () => ir(el);
            el.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ir(el); } };
          });
        };
        delete content.dataset.hilo;
        pintar();
        dialog2.addEventListener("close", () => { delete content.dataset.hilo; }, { once: true });
        if (!dialog2.open) dialog2.showModal();
        content.querySelector("h2")?.focus(); // 2.40.1 · que no aparezca marcado «Ver publicación» al abrir
      }, recordatorioDialog = function(c) {
        const dialog2 = document.querySelector("#action-dialog"), content = document.querySelector("#dialog-content");
        const connection = select.value;
        const route = `workspace/reminders?connectionId=${encodeURIComponent(connection)}&conversationId=${encodeURIComponent(c.id)}`;
        const previo = recordatorioDe(c.id);
        const base2 = previo ? new Date(previo.at) : new Date(Date.now() + 864e5);
        const ymd2 = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const hm = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
        /* 2.50.10 · hoja nueva: los atajos dicen el día y la hora exactos. Estilos en formularios.css. */
        const pila = esc7(name(c).split(" ")[0]);
        const corto = (d) => { const dia = d.toDateString() === (/* @__PURE__ */ new Date()).toDateString() ? "Hoy" : d.toLocaleDateString("es", { weekday: "short" }).replace(".", "").replace(/^./, (x) => x.toUpperCase()) + " " + d.getDate(); return `${dia}, ${d.toLocaleTimeString("es-VE", { hour: "numeric", minute: "2-digit", hour12: true })}`; };
        const atajo = (etiqueta, dias, hora) => {
          const [h, m] = hora.split(":").map(Number), d = /* @__PURE__ */ new Date();
          d.setDate(d.getDate() + dias);
          d.setHours(h, m, 0, 0);
          return `<button type="button" class="vf-atajo" data-rec-atajo="${ymd2(d)}|${hora}" aria-pressed="false" ${d <= Date.now() ? "disabled" : ""}><b>${etiqueta}</b><small>${esc7(corto(d))}</small></button>`;
        };
        content.innerHTML = `<div class="vf"><div class="vf-cab"><div><h2>Recordatorio</h2><p>${previo ? esc7(corto(base2)) : `¿Cuándo le vuelves a escribir a ${pila}?`}</p></div></div>
    <form id="rec-form"><div class="vf-cu">
     <p class="vf-nota">Te avisamos en el chat y la conversación sube en la bandeja hasta que le escribas.</p>
     <div class="vf-atajos">${atajo("Esta tarde", 0, "16:00")}${atajo("Mañana", 1, "09:00")}${atajo("En 3 días", 3, "09:00")}${atajo("La semana que viene", 7, "09:00")}</div>
     <div class="vf-dos">
      <label class="fld"><span class="fld-l">Día</span><input type="date" name="dia" required value="${esc7(ymd2(base2))}" min="${esc7(ymd2(/* @__PURE__ */ new Date()))}"></label>
      <label class="fld"><span class="fld-l">Hora</span><input type="time" name="hora" required value="${esc7(previo ? hm(base2) : "09:00")}"></label>
     </div>
     <label class="fld"><span class="fld-l">Nota para ti <em>Opcional</em></span><input name="nota" maxlength="140" value="${esc7(previo?.nota || "")}" placeholder="Quedó en confirmar…" autocomplete="off"></label></div>
     <p id="rec-result" role="status"></p>
     <div class="vf-ft">${previo ? '<button type="button" class="vf-b vf-izq" id="rec-quitar">Quitar</button>' : ""}<button class="vf-b vf-p primary">${previo ? "Guardar el recordatorio" : "Poner el recordatorio"}</button></div>
    </form></div>`;
        if (!dialog2.open) dialog2.showModal();
        const form = content.querySelector("#rec-form");
        const atajos = [...content.querySelectorAll("[data-rec-atajo]")];
        const marcarAtajo = () => { const ahora = `${form.elements.dia.value}|${form.elements.hora.value}`; atajos.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.recAtajo === ahora))); };
        atajos.forEach((b) => b.onclick = () => {
          [form.elements.dia.value, form.elements.hora.value] = b.dataset.recAtajo.split("|");
          marcarAtajo();
        });
        form.addEventListener("input", marcarAtajo);
        marcarAtajo();
        const quitar = content.querySelector("#rec-quitar");
        const boton = form.querySelector("button.primary"), salida = form.querySelector("#rec-result");
        const saving = (busy) => {
          boton.disabled = busy;
          if (quitar) quitar.disabled = busy;
        };
        const finish = (recordatorio) => {
          if (!active() || connection !== select.value) return;
          if (recordatorio) recordatorios.set(c.id, recordatorio);
          else recordatorios.delete(c.id);
          if (form.isConnected && dialog2.open) dialog2.close();
          list();
          if (selected?.id === c.id) pintarRecordatorio(c);
          window.dispatchEvent(new CustomEvent("agora:reminder", { detail: { quitado: !recordatorio, cuando: recordatorio ? cuandoTexto(recordatorio.at) : "" } }));
        };
        if (quitar) quitar.onclick = async () => {
          saving(true);
          salida.textContent = "Quitando recordatorio…";
          try {
            await request2(route, "DELETE", me?.csrf || "");
            finish(null);
          } catch (error) {
            saving(false);
            salida.textContent = friendly(error);
          }
        };
        form.onsubmit = async (event) => {
          event.preventDefault();
          const at = new Date(`${form.elements.dia.value}T${form.elements.hora.value}`);
          if (!Number.isFinite(at.getTime()) || at.getTime() <= Date.now()) {
            salida.textContent = "Elige un momento que todavía no haya pasado.";
            return;
          }
          saving(true);
          salida.textContent = "Guardando…";
          try {
            const nota = form.elements.nota.value.trim();
            const guardado = await request2(route, "POST", me?.csrf || "", { at: at.toISOString().replace(/\.\d{3}Z$/, "Z"), nota });
            finish({ at: guardado.at, nota: guardado.nota ?? nota });
          } catch (error) {
            saving(false);
            salida.textContent = friendly(error);
          }
        };
      }, pintarRecordatorio = function(c) {
        if (selected?.id !== c.id || !layout.classList.contains("chat-open")) return;
        clearTimeout(reminderTimer);
        const reminder = recordatorioDe(c.id);
        $("#live-recordar")?.classList.toggle("on", Boolean(reminder));
        const textoRec = $("#live-recordar span");
        if (textoRec) textoRec.textContent = reminder ? `Recordatorio: ${cuandoTexto(reminder.at)}` : "Recordatorio";
        const due = Date.parse(reminder?.at);
        if (!Number.isFinite(due)) return;
        const key = JSON.stringify([c.id, due]);
        if (shownReminders.has(key) || document.hidden) return;
        const delay = due - Date.now();
        if (delay > 0) {
          reminderTimer = setTimeout(() => pintarRecordatorio(c), Math.min(delay, 2147483647));
          return;
        }
        const dialog = document.querySelector("#action-dialog");
        if (document.querySelector("dialog[open], #layer .scrim, #ag-tour") || layout.classList.contains("contact-open")) {
          reminderTimer = setTimeout(() => pintarRecordatorio(c), 1000);
          return;
        }
        const content = document.querySelector("#dialog-content");
        content.innerHTML = `<div class="vf"><div class="vf-cab"><div><h2>Tienes un seguimiento pendiente</h2><p>${esc7(name(c))} · ${esc7(cuandoTexto(reminder.at))}</p></div></div>
          ${reminder.nota ? `<div class="vf-cu"><p class="vf-frase">${esc7(reminder.nota)}</p></div>` : ""}
          <div class="vf-ft">
            <button type="button" class="vf-b" data-rec-reschedule>Reprogramar</button>
            <button type="button" class="vf-b vf-p" data-rec-reply>Volver al chat</button>
          </div></div>`;
        content.querySelector("[data-rec-reschedule]").onclick = () => recordatorioDialog(c);
        content.querySelector("[data-rec-reply]").onclick = () => {
          dialog.close();
          ($("#live-reply") || $("#live-back"))?.focus();
        };
        dialog.showModal();
        shownReminders.add(key);
      }, assignDialog = function(c, assignees, current2) {
        const dialog2 = document.querySelector("#action-dialog"), content = document.querySelector("#dialog-content");
        const connection = select.value, version = chatGeneration;
        content.innerHTML = `<h2>Asignar la conversación</h2>
    <p class="dialog-copy">La persona que elijas pasa a ser <b>responsable del contacto</b> y de sus <b>oportunidades abiertas</b>, y lo que cierre contará en sus ventas.</p>
    <form id="assign-form" class="dialog-form">
     <label>Responsable<select name="assignedTo"><option value="">Sin asignar</option>${asList6(assignees).map((user) => `<option value="${esc7(user.id)}"${user.id === current2 ? " selected" : ""}>${esc7(user.name)}</option>`).join("")}</select></label>
     <div class="dialog-actions"><button class="primary">Asignar</button></div>
     <p id="assign-result" class="dialog-copy" role="status"></p>
    </form>`;
        if (!dialog2.open) dialog2.showModal();
        const form = content.querySelector("#assign-form"), result = content.querySelector("#assign-result");
        form.onsubmit = async (e) => {
          e.preventDefault();
          const target = form.elements.assignedTo.value;
          if (target === (current2 || "")) {
            result.textContent = "Esa persona ya es la responsable.";
            return;
          }
          const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(connection + c.id + target));
          const storageKey = "agora-assign:" + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
          const requestId = sessionStorage.getItem(storageKey) || crypto.randomUUID().replace(/-/g, "");
          sessionStorage.setItem(storageKey, requestId);
          const button = form.querySelector("button.primary");
          button.disabled = true;
          saveFeedback(result, "Asignando…");
          try {
            const done = await request2(`workspace/assign?connectionId=${encodeURIComponent(connection)}&conversationId=${encodeURIComponent(c.id)}`, "POST", me.csrf, { assignedTo: target, requestId });
            sessionStorage.removeItem(storageKey);
            c.assignedTo = done.assignedTo || void 0;
            pintarSub(c);
            dialog2.close();
            const moved = done.opportunities?.updated || 0;
            const asignada = done.assignedName ? `Asignada a ${done.assignedName}.` : "La conversación quedó sin asignar.";
            const oportunidades = moved ? ` Oportunidades actualizadas: ${moved}.` : "";
            const aviso = done.opportunities?.failed ? " Quedaron oportunidades abiertas sin actualizar. Revisa su responsable en la ficha." : "";
            window.dispatchEvent(new CustomEvent("agora:toast", { detail: asignada + oportunidades + aviso }));
            if (active() && version === chatGeneration) {
              list();
              loadContact(c, chatGeneration);
            }
          } catch (error) {
            if (["assign_forbidden", "unknown_assignee", "invalid_contact"].includes(error.code)) sessionStorage.removeItem(storageKey);
            saveFeedback(result, friendly(error), "error");
            button.disabled = false;
          }
        };
      }, lastInbound = function(channelId) {
        const now = Date.now();
        let latest = 0;
        for (const message of messages.values()) {
          if (message.direction !== "inbound") continue;
          const type = message.messageType ?? message.type;
          if (!META_CHAT_TYPES[channelId]?.includes(type)) continue;
          const timestamp = Date.parse(message.dateAdded);
          if (timestamp <= now && timestamp > latest) latest = timestamp;
        }
        return latest;
      }, updateWindowHint = function() {
        clearTimeout(windowHintTimer);
        const hint = $("#live-window-hint");
        if (!hint) return;
        const label = META_CHAT_LABELS[chatChannel];
        const latest = lastInbound(chatChannel);
        const remaining = latest + 864e5 - Date.now();
        hint.hidden = !label || !latest || remaining > 0;
        if (hint.hidden) {
          if (label && latest && remaining > 0) windowHintTimer = setTimeout(updateWindowHint, remaining);
          return;
        }
        const followUp = chatChannel === "WhatsApp"
          ? "Para retomar el contacto, elige «Usar plantilla» y envía una plantilla aprobada. Podrás volver a escribir mensajes libres cuando la persona te responda por WhatsApp."
            : `Para reabrir la ventana, la persona tiene que escribirte de nuevo por ${label}. Si tienes otro canal disponible, puedes elegirlo en el selector.`;
        const details = `Meta permite responder con mensajes libres durante 24 horas a partir del último mensaje que la persona te envió por ${label}. El plazo venció y el canal ya no admite una respuesta libre desde Ágora. ${followUp}`;
        const corto = chatChannel === "WhatsApp" ? "Pasaron 24 horas: solo con plantilla" : `Pasaron 24 horas: espera a que te escriba por ${label}`;
        if (hint.dataset.canal === chatChannel) return;
        hint.dataset.canal = chatChannel;
        hint.innerHTML = `<span title="${esc7(details)}">${esc7(corto)}</span>${chatChannel === "WhatsApp" ? '<button type="button" data-usar-plantilla>Usar plantilla</button>' : ""}`;
      }, whatsappWindowOpen = function() {
        return lastInbound("WhatsApp") > Date.now() - 864e5;
      }, chosenTemplate = function() {
        return (templates.items || []).find((t) => t.id === templates.chosen) || null;
      }, templateIncomplete = function(t) {
        return ["header", "body"].some((part) => (t.variables[part] || []).some((v) => v.fixed === null && !String((templates.values[part] || {})[v.token] || "").trim()));
      }, templatePreview = function(t) {
        const fill = (text, part) => esc7(text).replace(/\{\{\s*([A-Za-z0-9_.]{1,60})\s*\}\}/g, (all, token) => {
          const v = (t.variables[part] || []).find((x) => x.token === token);
          if (/^\d+$/.test(token) && v && v.fixed === null) {
            const typed = (templates.values[part] || {})[token];
            return typed ? `<mark>${esc7(typed)}</mark>` : `<mark class="empty">${esc7(v.label)}</mark>`;
          }
          const field = v && v.fixed ? v.fixed.replace(/^\{\{\s*|\s*\}\}$/g, "") : token;
          return `<mark class="field">${esc7(FIELD_NAMES[field] || field)}</mark>`;
        });
        if (t.preview === false) return `<p class="muted">Esta plantilla no tiene vista previa. Se enviará «${esc7(t.name.replace(/_/g, " "))}» tal como está aprobada en la cuenta.</p>`;
        return `${t.header ? `<strong>${fill(t.header, "header")}</strong>` : ""}<p>${fill(t.body, "body").replace(/\n/g, "<br>")}</p>${t.footer ? `<small>${esc7(t.footer)}</small>` : ""}${t.buttons.length ? `<div class="tpl-buttons">${t.buttons.map((b) => `<span>${esc7(b)}</span>`).join("")}</div>` : ""}`;
      }, templateMarkup = function() {
        if (!templates.open) return "";
        const close = '<button type="button" class="link-button" id="tpl-close">Volver a escribir</button>';
        if (templates.items === null) return `<div class="tpl-panel"><p class="muted">Cargando plantillas…</p>${close}</div>`;
        if (templates.error) return `<div class="tpl-panel"><p class="muted">${esc7(templates.error)}</p>${close}</div>`;
        if (!templates.configured || !templates.items.length) return `<div class="tpl-panel"><p class="muted">Esta subcuenta todavía no tiene plantillas de WhatsApp. Las eligen los dueños de la agencia en los datos de la subcuenta.</p>${close}</div>`;
        const t = chosenTemplate();
        const free = t ? ["header", "body"].flatMap((part) => (t.variables[part] || []).filter((v) => v.fixed === null).map((v) => ({ part, ...v }))) : [];
        return `<div class="tpl-panel"><label class="tpl-pick">Plantilla aprobada<select id="tpl-select"><option value="">Elige una plantilla</option>${templates.items.map((x) => `<option value="${esc7(x.id)}"${x.id === templates.chosen ? " selected" : ""}>${esc7(x.name.replace(/_/g, " "))}${x.category ? " · " + esc7(CATEGORY[x.category] || x.category) : ""}</option>`).join("")}</select></label>
    ${t ? `<div class="tpl-preview">${templatePreview(t)}</div>${t.unsupported ? '<p class="muted">Esta plantilla lleva una imagen o un enlace que cambia. Por ahora envíala desde la cuenta.</p>' : ""}
    ${free.map((v) => `<label class="tpl-var">${esc7(v.label)}<input data-tpl-part="${v.part}" data-tpl-token="${esc7(v.token)}" maxlength="200" value="${esc7((templates.values[v.part] || {})[v.token] || "")}"></label>`).join("")}
    <p class="muted tpl-note">${t.flow ? "La cuenta envía la plantilla y completa sus datos, como el nombre, con la ficha del contacto." : "Los datos marcados en gris, como el nombre, los completa la cuenta con la ficha del contacto."}</p>` : ""}
    <div class="tpl-actions">${close}<button type="button" class="primary" id="tpl-send"${!t || t.unsupported || templates.sending || templateIncomplete(t) ? " disabled" : ""}>${templates.sending ? "Enviando…" : "Enviar plantilla"}</button></div>
    ${templates.notice ? `<p class="muted" role="status">${esc7(templates.notice)}</p>` : ""}</div>`;
      }, syncTemplates = function(c) {
        if (templates.generation !== chatGeneration) {
          templates = { open: false, items: null, configured: true, error: "", chosen: "", values: {}, sending: false, notice: "", generation: chatGeneration };
        }
        const form = $("#live-composer");
        if (!form) return;
        const whatsapp = chatChannel === "WhatsApp";
        if (!whatsapp) templates.open = false;
        const toggle = $("#live-template-toggle");
        if (toggle) toggle.hidden = !whatsapp || templates.open;
        delete $("#live-window-hint")?.dataset.canal;
        updateWindowHint();
        form.classList.toggle("template-mode", templates.open);
        const slot = $("#live-template-slot");
        if (!slot) return;
        slot.innerHTML = templateMarkup();
        const back = $("#tpl-close");
        if (back) back.onclick = () => {
          templates.open = false;
          templates.notice = "";
          syncTemplates(c);
        };
        const pick = $("#tpl-select");
        if (pick) pick.onchange = () => {
          templates.chosen = pick.value;
          templates.values = {};
          templates.notice = "";
          syncTemplates(c);
        };
        slot.querySelectorAll("[data-tpl-token]").forEach((input) => input.oninput = () => {
          (templates.values[input.dataset.tplPart] ??= {})[input.dataset.tplToken] = input.value;
          const t = chosenTemplate(), box = slot.querySelector(".tpl-preview");
          if (t && box) box.innerHTML = templatePreview(t);
          const go = $("#tpl-send");
          if (go && t) go.disabled = !!t.unsupported || templates.sending || templateIncomplete(t);
        });
        const send = $("#tpl-send");
        if (send) send.onclick = () => sendTemplate(c);
        syncVoice();
      }, bindComposer = function(c) {
        const form = $("#live-composer");
        if (!form) return;
        const connection = select.value, version = chatGeneration, key = connection + ":" + c.id;
        const draft = drafts.get(key) || { message: "", subject: "", sending: false, notice: "" };
        drafts.set(key, draft);
        applyChannels(c, chatChannels ?? threadChannel(c), draft);
        const text = $("#live-reply"), subject = $("#live-subject");
        const crecer = () => {
          const field = $("#live-reply");
          if (!field) return;
          form.classList.toggle("con-texto", !!field.value.trim());
          field.style.height = "auto";
          field.style.height = Math.min(field.scrollHeight, 132) + "px";
        };
        const show2 = () => {
          const field = $("#live-reply"), topic = $("#live-subject"), send = $("#live-send"), notice = $("#live-send-status");
          if (!field) return;
          field.value = draft.sending ? "" : draft.message;
          field.readOnly = draft.sending;
          if (topic) {
            topic.value = draft.subject;
            topic.disabled = draft.sending;
          }
          if (send) {
            send.disabled = draft.sending;
            send.setAttribute("aria-label", draft.sending ? "Enviando mensaje" : "Enviar mensaje");
            send.setAttribute("aria-busy", String(draft.sending));
          }
          if (notice && notice.textContent !== draft.notice) avisoEnvio(draft.notice);
          crecer();
          syncVoice();
        };
        show2();
        text.oninput = () => { draft.message = text.value; crecer(); };
        const plantillaYa = (event) => { if (event.target.closest("[data-usar-plantilla]")) $("#live-template-toggle")?.click(); };
        form.addEventListener("click", plantillaYa);
        text.onkeydown = (event) => {
          if (event.key !== "Enter" || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey
            || event.isComposing || event.keyCode === 229) return;
          event.preventDefault();
          const send = $("#live-send");
          if (!event.repeat && send && !send.disabled && draft.message.trim()) form.requestSubmit(send);
        };
        if (subject) subject.oninput = () => draft.subject = subject.value;
        form.onsubmit = async (e) => {
          e.preventDefault();
          if (draft.sending || form.classList.contains("voice-mode") || !draft.message.trim()) return;
          draft.sending = true;
          draft.notice = "Enviando…";
          show2();
          /* 2.50.9 · el mensaje aparece enseguida con el reloj; al confirmarlo la cuenta pasa a enviado. Si falla, el texto vuelve al cuadro. */
          const provisional = "local-" + crypto.randomUUID();
          messages.set(provisional, { id: provisional, body: draft.message.trim(), direction: "outbound", dateAdded: new Date().toISOString(), status: "sending", autorLocal: true, reciente: true });
          renderMessages();
          scrollEnd($("#live-log"), true);
          let storageKey;
          const control = new AbortController();
          const espera = setTimeout(() => control.abort(), 22000);
          const body = { channel: chatChannel || sendChannels[c.lastMessageType], message: draft.message.trim(), subject: draft.subject.trim() };
          try {
            const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(body)));
            storageKey = "agora-send:" + key + ":" + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
            const requestId = sessionStorage.getItem(storageKey) || crypto.randomUUID();
            sessionStorage.setItem(storageKey, requestId);
            const result = await request2(`workspace/send?connectionId=${encodeURIComponent(connection)}&conversationId=${encodeURIComponent(c.id)}`, "POST", me.csrf, { ...body, requestId }, control.signal);
            sessionStorage.removeItem(storageKey);
            draft.message = "";
            draft.notice = ["failed", "undelivered"].includes(result.deliveryStatus) ? "El canal registró el mensaje como fallido. Revisa su configuración." : "Mensaje aceptado por el canal.";
            if (active() && version === chatGeneration) {
              messages.delete(provisional);
              messages.set(result.messageId, { id: result.messageId, body: body.message, direction: "outbound", dateAdded: (/* @__PURE__ */ new Date()).toISOString(), status: result.deliveryStatus, autorLocal: true });
              renderMessages();
              scrollEnd($("#live-log"), true);
              c.lastMessageBody = body.message;
              list();
            }
          } catch (error) {
            draft.notice = control.signal.aborted
              ? "No se pudo confirmar el envío. Revisa el historial antes de intentar de nuevo."
              : friendly(error);
            if (error.retryAfter) pause = Math.max(pause, Date.now() / 1e3 + error.retryAfter);
            if (storageKey && ["send_rejected", "invalid_message", "invalid_subject", "unsupported_channel", "invalid_contact", "connection_unverified"].includes(error.code)) sessionStorage.removeItem(storageKey);
          } finally {
            clearTimeout(espera);
            draft.sending = false;
            if (active() && version === chatGeneration) {
              if (messages.delete(provisional)) renderMessages();
              show2();
              scheduleChat(2);
            }
          }
        };
        const toggle = $("#live-template-toggle");
        if (toggle) toggle.onclick = () => {
          clearVoice();
          templates.open = true;
          templates.notice = "";
          if (templates.items === null || templates.error) loadTemplates(c);
          else syncTemplates(c);
        };
        bindVoice(form, c, connection, version, draft, show2);
        syncTemplates(c);
      }, opportunityCard = function(item, canEdit = false) {
        const rows2 = [["Embudo", item.pipelineName], ["Etapa", "·"], ["Estado", item.statusLabel], ["Valor", amount2(item.monetaryValue)], ["Responsable", item.assignedName], ["Fuente", item.source]].filter(([, value]) => value);
        return `<div class="live-opportunity"><h3>${esc7(item.name || "Oportunidad sin nombre")}</h3>${rows2.map(([label, value]) => label === "Etapa" ? filaEtapa(item, canEdit, esc7) : `<div><span>${esc7(label)}</span><strong>${esc7(value)}</strong></div>`).join("")}${canEdit ? `<button class="live-opportunity-edit" data-edit-opportunity="${esc7(item.id)}">Editar oportunidad</button>` : ""}</div>`;
      }, opportunitySection = function(opportunities, editor = {}) {
        if (!opportunities) return '<span class="muted">Cargando oportunidades…</span>';
        if (opportunities.error) return `<span class="muted">${esc7(opportunities.error)}</span>${editor.notice ? `<p class="ficha-feedback" data-state="success" role="status">${esc7(editor.notice)}</p>` : ""}`;
        const items2 = asList6(opportunities.items);
        const canEdit = opportunities.canEdit === true;
        if (editor.open) return (editor.pipelines ? opportunityForm({ pipelines: editor.pipelines.pipelines, assignees: editor.pipelines.assignees, opportunity: editor.open === "new" ? null : items2.find((item) => item.id === editor.open) || null }) : '<span class="muted">Cargando embudos…</span>') + (editor.notice ? `<span class="muted">${esc7(editor.notice)}</span>` : "");
        const add = canEdit ? '<button class="live-opportunity-new" data-new-opportunity>+ Nueva oportunidad</button>' : "";
        const notice = editor.notice ? `<span class="muted">${esc7(editor.notice)}</span>` : "";
        if (!items2.length || !opportunities.active) return `<span class="muted">${opportunities.restricted ? "Sin oportunidades asignadas a ti." : "Este contacto no tiene oportunidades."}</span>${add}${notice}`;
        const others = items2.filter((item) => item.id !== opportunities.active.id);
        return opportunityCard(opportunities.active, canEdit) + (others.length ? `<details class="live-opportunity-all"><summary>Ver todas las oportunidades (${items2.length})</summary>${others.map((item) => opportunityCard(item, canEdit)).join("")}</details>` : "") + (opportunities.partial ? '<span class="muted">Se muestran las oportunidades más recientes de este contacto.</span>' : "") + add + notice;
      }, activitySection = function(activity, notice = "") {
        const status = `<p id="live-activity-status" class="ficha-feedback" data-state="success" role="status">${esc7(notice)}</p>`;
        if (!activity) return '<span class="muted">Cargando actividad…</span>';
        if (activity.error) return `<span class="muted">${esc7(activity.error)}</span>${status}`;
        activity = { ...activity, tasks: asList6(activity.tasks), notes: asList6(activity.notes), appointments: asList6(activity.appointments) };
        const tasks = activity.tasks.length ? activity.tasks.map((task) => `<div class="live-task${task.completed ? " done" : ""}"><button data-task="${esc7(task.id)}" data-completed="${task.completed ? 1 : 0}"${activity.canEdit ? "" : " disabled"} aria-label="${task.completed ? "Reabrir tarea" : "Completar tarea"}">${task.completed ? "☑" : "☐"}</button><div><strong>${esc7(task.title)}</strong>${task.body ? `<p>${esc7(task.body)}</p>` : ""}<small>${esc7([dayOnly(task.dueDate), task.assignedName].filter(Boolean).join(" · ") || "Sin fecha")}</small></div></div>`).join("") : '<span class="muted">Sin tareas para este contacto.</span>';
        const notes = activity.notes.length ? activity.notes.map((note) => `<div class="live-note"><p>${esc7(note.body)}</p><small>${esc7([date(note.dateAdded), note.authorName].filter(Boolean).join(" · "))}</small></div>`).join("") : '<span class="muted">Sin observaciones para este contacto.</span>';
        const appointments = !activity.appointmentsVisible ? '<span class="muted">Tu usuario no tiene el módulo de citas activo.</span>' : activity.appointments.length ? activity.appointments.map((item) => `<div class="live-appointment"><strong>${esc7(item.title)}</strong><small>${esc7([date(item.startTime), item.statusLabel, item.assignedName, item.address].filter(Boolean).join(" · "))}</small></div>`).join("") : '<span class="muted">Sin citas para este contacto.</span>';
        const nuevaTarea = activity.canEdit ? `<details class="fi-nueva"><summary>Crear tarea</summary><form id="live-task-form"><label class="sr-only" for="live-task-title">Título de la tarea</label><input id="live-task-title" maxlength="190" placeholder="Título de la tarea" required><label class="sr-only" for="live-task-due">Vencimiento</label><input id="live-task-due" type="date" required><label class="sr-only" for="live-task-body">Detalle</label><textarea id="live-task-body" maxlength="2000" rows="2" placeholder="Detalle (opcional)"></textarea><button class="primary">Crear tarea</button></form></details>` : "";
        const nuevaNota = activity.canEdit ? `<details class="fi-nueva"><summary>Agregar observación</summary><form id="live-note-form"><label class="sr-only" for="live-note-body">Nota</label><textarea id="live-note-body" maxlength="5000" rows="3" placeholder="Escribe una observación…" required></textarea><button class="primary">Guardar observación</button></form></details>` : "";
        return { tareas: `<div class="live-tasks">${tasks}</div>${nuevaTarea}`, notas: `<div class="live-notes" tabindex="-1">${notes}</div>${nuevaNota}`, citas: `<div class="live-appointments">${appointments}</div>`, estado: status, nTareas: activity.tasks.filter((t) => !t.completed).length, nCitas: activity.appointments.length };
      }, contactProfile = function(profile2, labels = {}, opportunities = null, activity = null, editor = {}, avisoAbierto = false) {
        /* 2.50.9 · Ficha en bloques: persona, acciones, oportunidad, datos, etiquetas, observaciones y, plegado, lo demás. */
        const fila = (label, value) => `<div><span>${esc7(label)}</span><strong>${value}</strong></div>`;
        const mas = [["Empresa", profile2.companyName], ["Sitio web", profile2.website], ["Fuente", profile2.source], ["Última actividad", date(profile2.lastActivity)], ["Alta", date(profile2.dateAdded)], ["Nacimiento", profile2.dateOfBirth], ["Zona horaria", profile2.timezone], ["Dirección", profile2.address]].filter(([, value]) => value).map(([label, value]) => ({ grupo: "Contacto", label, value }));
        const llenos = asList6(profile2.customFields).filter((field) => field.value !== "" && field.value != null);
        for (const g of groupByFolder(llenos, editor.directory ? editor.directory() : [])) for (const field of g.items) mas.push({ grupo: g.title, label: labels[field.id] || field.label, value: field.value });
        const porHoja = 8, hojas = Math.max(1, Math.ceil(mas.length / porHoja)), hoja = Math.min(editor.hoja || 0, hojas - 1);
        let grupo = "";
        const datos = mas.slice(hoja * porHoja, (hoja + 1) * porHoja).map((x) => { const t = x.grupo !== grupo ? `<div class="folder-title">${esc7(x.grupo)}</div>` : ""; grupo = x.grupo; return t + fila(x.label, esc7(x.value)); }).join("");
        const act = activitySection(activity, editor.activityNotice);
        const plegado = (clave, titulo, cuerpo, cuenta = "") => `<details class="fi-b fi-pliegue" data-pliegue="${clave}"${editor.abiertos?.has(clave) ? " open" : ""}><summary>${titulo}${cuenta !== "" ? `<b>${cuenta}</b>` : ""}</summary>${cuerpo}</details>`;
        return `<header class="live-profile-header fi-cab"><button type="button" id="live-profile-close" aria-label="Cerrar ficha">${UI_ICONS.back}${UI_ICONS.cerrar}</button><div class="live-profile-controls">${profile2.canEdit ? '<button type="button" id="live-edit-contact">Editar</button>' : ""}</div></header>
          <div class="lp-quien fi-quien">${contactAvatar(profile2)}<h2>${esc7(profile2.name)}</h2><p>${profile2.dnd ? '<b class="fi-dnd">No contactar</b>' : esc7(profile2.companyName || profile2.phone || profile2.email || "Sin datos de contacto")}</p></div>
          <div class="fi-acc">${contactCallLink(profile2).replace("</a>", "<span>Llamar</span></a>")}<button type="button" data-fi="recordar">${UI_ICONS.alarma}<span>Recordar</span></button><button type="button" data-fi="nota">${UI_ICONS.nota}<span>Nota</span></button></div>
          ${avisoExternoFicha(avisoAbierto)}<p id="live-profile-status" role="status"></p>
          <section class="fi-b"><div class="section-label">Oportunidad</div><div class="live-profile-opportunities">${opportunitySection(opportunities, editor)}</div></section>
          <section class="fi-b live-profile-details">${fila("Teléfono", esc7(profile2.phone || "Sin teléfono"))}${fila("Correo", profile2.email ? `<a class="lp-mail" href="mailto:${encodeURIComponent(profile2.email)}">${esc7(profile2.email)}</a>` : "Sin correo")}<div class="fi-resp"><span>Responsable</span><strong>${esc7(profile2.assignedName || "Sin asignar")}</strong></div></section>
          <section class="fi-b"><div class="section-label">Etiquetas</div><div class="live-profile-tags" tabindex="-1">${profile2.tags?.length ? profile2.tags.map((tag) => `<span class="tag">${esc7(tag)}</span>`).join("") : '<span class="muted">Sin etiquetas</span>'}</div></section>
          <div class="live-profile-activity">${typeof act === "string" ? `<section class="fi-b">${act}</section>` : `<section class="fi-b"><div class="section-label">Observaciones</div>${act.notas}${act.estado}</section>${plegado("tareas", "Tareas", act.tareas, act.nTareas)}${plegado("citas", "Citas", act.citas, act.nCitas)}`}</div>
          <button type="button" id="live-hilo-abrir" class="fi-b fi-fila" title="Cómo llegó esta conversación: publicación, comentario, automatización y respuestas">Recorrido</button>
          ${plegado("mas", "Más datos", `<div class="live-profile-fields">${datos || '<span class="muted">Sin más datos</span>'}</div>${hojas > 1 ? `<div class="fi-hojas"><button type="button" data-hoja="${hoja - 1}"${hoja ? "" : " disabled"}>Anterior</button><span>${hoja + 1} de ${hojas}</span><button type="button" data-hoja="${hoja + 1}"${hoja + 1 < hojas ? "" : " disabled"}>Siguiente</button></div>` : ""}`, mas.length)}`;
      }, pintarSub = function(c) {
        /* 2.50.9 · debajo del nombre: administración ve al responsable y la etapa; quien ve solo lo suyo, la etapa. */
        const sub = $("#live-chat-sub");
        if (!sub) return;
        const responsable = team ? (c.assignedTo ? team[c.assignedTo] || contactoChat?.assignedName || "Otra persona del equipo" : "Sin asignar") : "";
        sub.innerHTML = [responsable && `<span class="cv-resp">${esc7(responsable)}</span>`, etapaChat && `<span class="cv-etapa">${esc7(etapaChat)}</span>`].filter(Boolean).join("") || `<span>${esc7(channel(c.lastMessageType))}</span>`;
      }, open = function(c) {
        clearVoice();
        vozCallar();
        clearTimeout(reminderTimer);
        clearTimeout(windowHintTimer);
        chatExterno = false;
        historialReciente = "";
        selected = c;
        chatNeedsRefresh = false;
        chatGeneration++;
        messages = /* @__PURE__ */ new Map();
        cursor = null;
        chatChannel = sendChannels[c.lastMessageType] || null;
        chatChannels = null;
        list();
        layout.classList.add("chat-open");
        layout.classList.remove("contact-open");
        // Agora New App 2.34.4 · En el teléfono la conversación es una pantalla: «atrás» (gesto o botón del teléfono) vuelve a la lista.
        if (matchMedia("(max-width: 1000px)").matches && !location.hash.startsWith("#/") && !history.state?.agChat) history.pushState({ ...(history.state || {}), agChat: 1 }, "", location.href);
        pendingProfileShortcut = "";
        $("#live-messages").innerHTML = `
          <header class="live-chat-header live-chat-enter">
            <button type="button" id="live-back" class="cv-v" aria-label="Volver a conversaciones">${UI_ICONS.back}</button>
            <button type="button" id="live-contact-toggle" class="live-chat-identity cv-v" data-chat-sender aria-expanded="false" aria-controls="live-contact-panel" aria-label="Abrir ficha de ${esc7(name(c))}"><span class="cv-foto">${contactAvatar(c, "live-chat-avatar")}${canalInsignia(c.lastMessageType)}</span><span class="cv-quien"><h2>${esc7(name(c))}</h2><small id="live-chat-sub"></small></span></button>
            <span class="cv-hueco"></span>
            <button type="button" id="live-contactar" class="cv-v" aria-label="Contactar a ${esc7(name(c))}" title="Contactar" aria-haspopup="true" aria-expanded="false" aria-controls="live-contactar-panel">${UI_ICONS.phone}</button>
            <div id="live-contactar-panel" class="cv-contactar" data-cv-menu hidden><small>Contactar a ${esc7(name(c).split(" ")[0])}</small>
              <a class="ag-call" id="live-call" href="#llamar" data-call-notice="La ficha del contacto se está cargando." aria-haspopup="dialog" aria-label="Llamar al contacto" title="Llamar al contacto" data-cv-cierra>${UI_ICONS.phone}<span><b>Llamada</b><em id="live-call-number"></em></span></a>
              <button type="button" class="ag-video-call" data-contact-video aria-label="Videollamada" title="Videollamada" aria-haspopup="dialog" data-cv-cierra>${UI_ICONS.video}<span><b>Videollamada</b><em>Google Meet</em></span></button></div>
            <button type="button" id="live-tags" class="cv-solo-pc" aria-label="Etiquetas" title="Etiquetas">${UI_ICONS.etiqueta}</button>
          </header>
          <div class="live-history-actions"><button id="live-older" hidden>Cargar mensajes anteriores</button><p id="live-chat-status" role="status"></p><button id="live-retry" hidden>Reintentar</button></div>
          <div id="live-log" class="messages live-message-log live-chat-enter" aria-label="Historial de mensajes"><div id="live-bubbles"></div></div>
          <div class="live-chat-footer live-chat-enter">
            <div id="live-mas-menu" class="cv-mas-menu" role="menu" aria-label="Más acciones" data-cv-menu hidden>
              ${puedeResponder(c) ? `<button type="button" role="menuitem" id="live-fotos" data-cv-cierra>${UI_ICONS.foto}Fotos y videos</button><button type="button" role="menuitem" id="live-archivo" class="cv-corte" data-cv-cierra>${UI_ICONS.archivo}Archivo</button>` : ""}
              ${canWin() ? `<button type="button" role="menuitem" id="live-won" data-cv-cierra>${UI_ICONS.ganada}Venta ganada</button><button type="button" role="menuitem" id="live-lost" data-cv-cierra>${UI_ICONS.perdida}Venta perdida</button>` : ""}
              <button type="button" role="menuitem" id="live-recordar" data-cv-cierra>${UI_ICONS.alarma}<span>Recordatorio</span></button>
              <button type="button" role="menuitem" id="live-nota" data-cv-cierra>${UI_ICONS.nota}Nota interna</button>
              <button type="button" role="menuitem" id="live-etiquetas" data-cv-cierra>${UI_ICONS.etiqueta}Etiquetas</button>
            </div>
            <button type="button" id="live-mas" class="cv-redondo cv-v" aria-label="Más acciones" title="Más acciones" aria-haspopup="menu" aria-expanded="false" aria-controls="live-mas-menu">${UI_ICONS.plus}</button>
            ${composer(c)}
            <input type="file" id="live-in-fotos" multiple hidden accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,.mov"><input type="file" id="live-in-camara" hidden accept="image/*" capture="environment"><input type="file" id="live-in-archivo" multiple hidden accept=".pdf,.doc,.docx,.txt,.zip,.rar,.mp3,.wav,.jpg,.jpeg,.png,.webp,.mp4,.mov">
          </div>
          <div class="adj-soltar" hidden><i>${UI_ICONS.foto}</i><b>Suelta aquí para enviarle a ${esc7(name(c).split(" ")[0])}</b><p>Fotos, videos, PDF, Word, audio o ZIP. Los revisas antes de enviar.</p></div>`;
        contactoChat = null;
        etapaChat = "";
        pintarSub(c);
        for (const id of ["#live-contactar", "#live-mas"]) $(id).onclick = (event) => abrirMenuCv(event.currentTarget, event);
        const historyActions = $(".live-history-actions");
        const log = $("#live-log");
        const header = $(".live-chat-header");
        arrangeChat = () => {
          if (phone.matches && historyActions.parentElement !== log) log.prepend(historyActions);
          else if (!phone.matches && historyActions.parentElement === log) log.before(historyActions);
          resizeChat();
        };
        arrangeChat();
        loadContactAvatars(header);
        /* 2.50.9 · la barra de escribir flota sobre los mensajes en el teléfono: su alto se reserva abajo para que el último nunca quede tapado. */
        {
          let stick = true, lastHeight = log.clientHeight, lastTop = 0;
          // Si el cuadro cambia de alto (un aviso, el teclado), el navegador mueve el desplazamiento solo: eso no es la persona subiendo.
          log.addEventListener("scroll", () => {
            if (log.clientHeight !== lastHeight) return;
            // Solo deja de seguir el final si la persona sube; una foto que carga a mitad del desplazamiento no cuenta.
            if (log.scrollTop < lastTop - 2 || !stick) stick = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
            lastTop = log.scrollTop;
          }, { passive: true });
          if ("ResizeObserver" in window) {
            const vigia = new ResizeObserver(() => {
              $("#live-messages").style.setProperty("--cv-pie", ($(".live-chat-footer")?.offsetHeight || 0) + "px");
              if (stick && messages.size) log.scrollTop = log.scrollHeight;
              lastHeight = log.clientHeight;
            });
            vigia.observe(log);
            vigia.observe($(".live-chat-footer"));
            vigia.observe($("#live-bubbles")); // una foto que termina de cargar empuja el final
          }
        }
        const cerrarChat = () => {
          clearVoice();
          clearTimeout(pollTimer);
          clearTimeout(reminderTimer);
          clearTimeout(windowHintTimer);
          const id = selected?.id;
          selected = null;
          chatGeneration++;
          arrangeChat = null;
          pendingProfileShortcut = "";
          vozCallar();
          layout.classList.remove("chat-open", "contact-open");
          $("#live-contact-panel").replaceChildren();
          $("#live-messages").innerHTML = '<p class="empty" data-vacio="1">Selecciona una conversación para consultar su historial.</p>';
          resizeChat();
          say();
          list();
          if (matchMedia("(max-width: 1000px)").matches && id) {
            $(`[data-live-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
          } else $("#live-search").focus();
        };
        window.agoraChatAtras = () => { if (!document.body.contains(layout) || !layout.classList.contains("chat-open")) return false; cerrarChat(); return true; };
        $("#live-back").onclick = () => { if (history.state?.agChat) history.back(); else cerrarChat(); };
        const openProfile = (shortcut = "") => {
          const panel = $("#live-contact-panel");
          if (panel.classList.contains("ficha-closing")) return;
          if (layout.classList.contains("contact-open") && !shortcut) {
            cerrarFichaChat();
            return;
          }
          layout.classList.add("contact-open");
          $("#live-contact-toggle").setAttribute("aria-expanded", "true");
          panel.querySelector("#live-profile-close, #live-edit-cancel")?.focus({preventScroll: true});
          pendingProfileShortcut = shortcut;
          focusProfileShortcut();
        };
        $("#live-contact-toggle").onclick = () => openProfile();
        /* 2.50.9 · Etiquetas y Nota interna abren la ficha en su sitio, desde «+» o la cabecera. */
        enlazarAdjuntos(c);
        $("#live-nota").onclick = () => openProfile("notes");
        for (const id of ["#live-etiquetas", "#live-tags"]) $(id).onclick = () => openProfile("tags");
        const recordar = $("#live-recordar");
        if (recordar) recordar.onclick = () => recordatorioDialog(c);
        // Agora New App 2.21.0: «Lead perdido» junto a «¿Venta ganada?» (asignar pasó a la ficha del contacto).
        const lost = $("#live-lost");
        if (lost) lost.onclick = () => window.agoraPerder && window.agoraPerder({ connection: select.value, conversationId: c.id, contactId: c.contactId, nombre: name(c) });
        const won = $("#live-won");
        if (won) won.onclick = () => winDialog(c);
        if (Number(c.unreadCount) > 0 && me?.csrf) {
          const connection = select.value;
          request2(`workspace/read?connectionId=${encodeURIComponent(connection)}&conversationId=${encodeURIComponent(c.id)}`, "POST", me.csrf).then(result => {
            if (!active() || connection !== select.value) return;
            c.unreadCount = 0;
            const row = conversations.find(item => item.id === c.id);
            if (row) row.unreadCount = 0;
            list();
            publishUnread(result.unreadBadge);
          }).catch(() => {
          });
        }
        $("#live-older").onclick = () => page(true);
        bindComposer(c);
        window.AgoraTutorial?.alAbrirConversacion(me?.user?.id);
        const profileVersion = chatGeneration;
        page().finally(() => {
          if (active() && profileVersion === chatGeneration) pintarRecordatorio(c);
        });
        loadContact(c, profileVersion);
        say();
        scheduleChat();
        schedulePulse(2);
      }, paintChannelFilters = function() {
        const row = $("#live-channel-filters");
        if (!row) return;
        const entries = Object.entries(channelNames).filter(([type]) => type !== 'TYPE_SMS');
        if (!entries.length) {
          row.innerHTML = "";
          return;
        }
        row.innerHTML = `<select id="live-channel-select" aria-label="Filtrar por canal" class="${channelFilter ? "filtered" : ""}"><option value="">Todos los canales</option>${entries.map(([type, label]) => `<option value="${esc7(type)}"${channelFilter === type ? " selected" : ""}>${esc7(label)}</option>`).join("")}</select>`;
        $("#live-channel-select").onchange = (e) => {
          const value = e.target.value;
          if (value === channelFilter) return;
          channelFilter = value;
          paintChannelFilters();
          load();
        };
      };
      const me = await request2("me");
      const { items } = await request2("workspace/connections");
      if (!active()) return;
      container.innerHTML = `<p id="live-auto-status" class="live-auto-status" role="status" hidden></p><div class="live-inbox-layout cv"><section class="live-sidebar" aria-label="Lista de conversaciones"><h2 class="cv-tit">Conversaciones</h2><label class="search"><span aria-hidden="true">${window.AgoraHost?.icon ? window.AgoraHost.icon("search") : ""}</span><input id="live-search" type="search" placeholder="Buscar nombre, teléfono o mensaje" aria-label="Buscar conversaciones en la cuenta"></label><div class="tabs"><button type="button" data-live-filter="waiting" aria-pressed="false" title="Conversaciones donde lo último lo escribió el cliente">Sin respuesta<b data-cuenta="waiting"></b></button><button type="button" data-live-filter="unread" aria-pressed="false">No leídas<b data-cuenta="unread"></b></button><button type="button" data-live-filter="all" aria-pressed="false">Todas</button><button type="button" id="live-filtrar" class="cv-filtrar" aria-label="Más filtros" title="Más filtros" aria-haspopup="true" aria-expanded="false" aria-controls="live-filtros">${UI_ICONS.filtro}</button></div><div id="live-filtros" class="cv-filtros" data-cv-menu hidden><label>Canal<span class="live-channel-filters" id="live-channel-filters"></span></label><label class="live-advisor-filter" hidden>Asesor<select id="live-advisor" aria-label="Filtrar por asesor"><option value="">Todos los asesores</option></select></label><label>Orden<select id="live-orden" aria-label="Orden de la lista"><option value="recientes">Más recientes</option><option value="antiguas">Más antiguas</option><option value="noleidas">No leídas primero</option></select></label><button type="button" data-live-filter="rec" aria-pressed="false" title="Conversaciones con un recordatorio de seguimiento">Solo con recordatorio</button><button type="button" data-live-filter="mine" aria-pressed="false" id="live-filter-mine" hidden>Solo las mías</button></div><p id="live-feedback" class="live-feedback" role="status"></p><div id="live-list"></div></section><section id="live-messages" aria-label="Conversación"><p class="empty" data-vacio="1">Selecciona una conversación para consultar su historial.</p></section><aside id="live-contact-panel" class="live-contact-panel" aria-label="Ficha del contacto"></aside></div>`;
      const $ = (s) => container.querySelector(s), limit = { value: "50", disabled: false }, avisoLista = $("#live-feedback"), layout = $(".live-inbox-layout");
      /* 2.50.9 · «50 de 3021 conversaciones» solo lo lee el lector de pantalla; los avisos de verdad sí se ven. */
      const feedback = { get textContent() { return avisoLista.textContent; }, set textContent(texto) {
        avisoLista.textContent = texto;
        avisoLista.classList.toggle("sr-only", !texto || (/^\d+ de \d+ conversaciones/.test(texto) && !/última lista/.test(texto)));
      } };
      $("#live-filtrar").onclick = (event) => abrirMenuCv(event.currentTarget, event);
      const cuentas = {};
      const pintarCuentas = () => {
        for (const clave of ["waiting", "unread"]) $(`[data-cuenta="${clave}"]`).textContent = cuentas[clave] > 0 ? cuentas[clave] : "";
        const activos = (filter === "rec" || filter === "mine") + !!channelFilter + !!advisor + ($("#live-orden").value !== "recientes");
        $("#live-filtrar").classList.toggle("active", activos > 0);
        $("#live-filtrar").setAttribute("aria-label", activos ? `Más filtros: ${activos} en uso` : "Más filtros");
      };
      const pintarFiltro = () => container.querySelectorAll("[data-live-filter]").forEach((n) => {
        const on = n.dataset.liveFilter === filter;
        n.classList.toggle("active", on);
        n.setAttribute("aria-pressed", String(on));
      });
      const resizeChat = () => {
        if (viewport && phone.matches && layout.classList.contains("chat-open") && Math.abs(viewport.scale - 1) < .02) {
          layout.style.setProperty("--chat-height", `${viewport.height}px`);
          layout.style.setProperty("--chat-offset", `${viewport.offsetTop}px`);
        } else {
          layout.style.removeProperty("--chat-height");
          layout.style.removeProperty("--chat-offset");
        }
      };
      const changePhone = () => {
        arrangeChat?.();
        list();
      };
      const mineButton = $("#live-filter-mine"), advisorFilter = $("#live-advisor");
      if (mineButton && me?.user?.identity_type === "external") mineButton.hidden = false;
      const select = { get value() {
        return workspace.current();
      }, set disabled(v) {
      } };
      if (!items.length) {
        feedback.textContent = workspace.noAccountText("las conversaciones");
        return;
      }
      const PULSE = 10, CHAT_FALLBACK = 3;
      let disposed = false, timer3 = null, chatTimer = null, pollTimer = null, interval = 120, pause = 0, syncBusy = false, messageBusy = 0, chatNeedsRefresh = false;
      const canRefresh = () => active() && !disposed && !document.hidden && navigator.onLine;
      const autoStatus = $("#live-auto-status");
      async function pulseTick() {
        if (!canRefresh()) return;
        if (syncBusy || messageBusy) {
          schedulePulse(3);
          return;
        }
        const connection = select.value;
        try {
          const beat = await request2(`workspace/pulse?connectionId=${encodeURIComponent(connection)}`);
          if (!active() || connection !== select.value) return;
          if (beat.retryAfter) pause = Math.max(pause, Date.now() / 1e3 + Number(beat.retryAfter));
          publishUnread(beat.unread);
          say(beat.reason === "paused" ? "Actualizando…" : beat.reason === "failed" ? "Reintentando la conexión con la cuenta" : "");
          if (beat.token && beat.token !== pulseToken) {
            const first = pulseToken === null;
            pulseToken = beat.token;
            if (!first) {
              if (!searchTerm) await load(true);
              if (active() && selected && !messageBusy) await page(false, true);
            }
          }
        } catch (e) {
          if (e.status === 401) {
            container.agoraLiveDispose();
            return;
          }
        } finally {
          schedulePulse();
        }
      }
      async function pollChat() {
        if (!canRefresh() || !selected) return;
        if (syncBusy || messageBusy) {
          scheduleChat(3);
          return;
        }
        await page(false, true);
      }
      container.agoraLiveDispose = () => {
        window.removeEventListener("agora:venta-contacto-actualizado", onSaleContactUpdated);
        clearVoice();
        disposed = true;
        vigiaFinal?.disconnect();
        vozCallar();
        clearTimeout(timer3);
        clearTimeout(chatTimer);
        clearTimeout(pollTimer);
        clearTimeout(pulseTimer);
        clearTimeout(reminderTimer);
        clearTimeout(windowHintTimer);
        desktop.removeEventListener("change", changePhone);
        phone.removeEventListener("change", changePhone);
        viewport?.removeEventListener("resize", resizeChat);
        viewport?.removeEventListener("scroll", resizeChat);
        document.removeEventListener("visibilitychange", wake);
        window.removeEventListener("online", wake);
        window.removeEventListener("offline", wake);
      };
      phone.addEventListener("change", changePhone);
      desktop.addEventListener("change", changePhone);
      viewport?.addEventListener("resize", resizeChat);
      viewport?.addEventListener("scroll", resizeChat);
      document.addEventListener("visibilitychange", wake);
      window.addEventListener("online", wake);
      window.addEventListener("offline", wake);
      async function tick() {
        if (!canRefresh()) return;
        if (searchTerm) { schedule2(interval); return; }
        if (syncBusy || messageBusy || [...drafts.values()].some((d) => d.sending)) {
          schedule2(5);
          return;
        }
        if (pause > Date.now() / 1e3) {
          schedule2(pause - Date.now() / 1e3);
          return;
        }
        await sync(true);
      }
      let advisorChoices = "";
      let hiloUltimo = null, team = null, advisor = "", generation = 0, chatGeneration = 0, conversations = [], selected = null, filter = workspace.filtroBandeja || "waiting", nextCursor = null, hasMore = false, loadingMore = false, pulseToken = null, pulseTimer = null, messages = /* @__PURE__ */ new Map(), cursor = null, chatChannel = null, chatChannels = null, channelFilter = "", searchTerm = "", searchTimer = null, channelNames = {}, templates = { open: false, items: null, configured: true, error: "", chosen: "", values: {}, sending: false, notice: "", generation: -1 };
      if (["waiting", "unread", "mine"].includes(workspace.pendingFilter)) {
        filter = workspace.pendingFilter;
        workspace.pendingFilter = null;
      }
      /* Agora New App 2.50.1 · vista del colega (2.51.0): la Bandeja abre en «Sin respuesta» o en el filtro elegido en la sesión. */
      {
        pintarFiltro();
      }
      const inboxQuery = () => {
        const parts = [`connectionId=${encodeURIComponent(select.value)}`, `limit=${encodeURIComponent(limit.value || "25")}`];
        if (filter === "unread") parts.push("status=unread");
        if (filter === "mine") parts.push("mine=1");
        if (advisor) parts.push("advisor=" + encodeURIComponent(advisor));
        if (filter === "waiting") parts.push("direction=inbound");
        if (channelFilter) parts.push("channel=" + encodeURIComponent(channelFilter));
        if (searchTerm) parts.push("query=" + encodeURIComponent(searchTerm));
        return parts.join("&");
      };
      const loadTags = () => request2(`workspace/tags?connectionId=${encodeURIComponent(select.value)}`).then((r) => asList6(r.items));
      let listLoading = false, listFailed = false;
      const esperarBusqueda = () => { feedback.textContent = "Buscando…"; }; // 2.50.5 · sin mencionar la cuota
      for (const [destino, evento] of [[$("#live-list"), "scroll"], [$("#live-list"), "wheel"], [$("#live-list"), "touchmove"]]) destino.addEventListener(evento, () => { if (tandas < 3) tandas = 0; }, { passive: true });
      async function page_more() {
        if (loadingMore || !nextCursor) return;
        loadingMore = true;
        list();
        const connection = select.value, version = generation, cursor2 = nextCursor;
        try {
          const path = `workspace/inbox?${inboxQuery()}&startAfter=${encodeURIComponent(cursor2)}`;
          const vigente = () => version === generation && active() && connection === select.value;
          const data = searchTerm ? await buscarEnVivo(() => request2(path), vigente, esperarBusqueda) : await request2(path);
          if (version !== generation || !active() || connection !== select.value) return;
          const known = new Set(conversations.map((c) => c.id));
          const added = asList6(data.items).filter((c) => !known.has(c.id));
          conversations = conversations.concat(added);
          nextCursor = data.nextCursor || null;
          hasMore = data.hasMore === true && !!nextCursor && nextCursor !== cursor2 && (searchTerm || added.length > 0);
          feedback.textContent = `${conversations.length} de ${data.total} conversaciones`;
        } catch (e) {
          if (e.status === 401) container.agoraLiveDispose();
          if (active() && version === generation) {
            moreFailed = true;
          }
        } finally {
          loadingMore = false;
          if (active()) list();
        }
      }
      async function page(older = false, refresh = false, fresh = false) {
        messageBusy++;
        const current2 = chatGeneration, connection = select.value, conversation = selected.id, previous = older ? cursor : null;
        const more = $("#live-older"), retry = $("#live-retry");
        more.disabled = true;
        if (!refresh) {
          retry.hidden = true;
          $("#live-chat-status").textContent = older ? "Cargando mensajes anteriores…" : "";
          if (!older && !messages.size) $("#live-bubbles").innerHTML = skeleton("chat");
        }
        try {
          const r = await request2(`workspace/messages?connectionId=${encodeURIComponent(connection)}&conversationId=${encodeURIComponent(conversation)}${previous ? "&lastMessageId=" + encodeURIComponent(previous) : ""}${fresh ? "&refresh=1" : ""}${refresh && !older ? "&vivo=1" : ""}`);
          if (!active() || current2 !== chatGeneration) return;
          if (r.plantillas && flowWatch && flowWatch.generation === chatGeneration) flowStatus(r.plantillas);
          if (Array.isArray(r.channels)) syncChatChannels(selected, r.channels);
          if (r.avisoChatExterno && !chatExterno) {
            chatExterno = true;
            $("#live-contact-panel .live-external-notice")?.removeAttribute("hidden");
          }
          const log = $("#live-log"), height = log.scrollHeight, top = log.scrollTop, hadMessages = messages.size > 0;
          if ("reminder" in r) {
            const previousReminder = recordatorioDe(conversation);
            if (r.reminder) recordatorios.set(conversation, r.reminder);
            else recordatorios.delete(conversation);
            if (previousReminder?.at !== r.reminder?.at || previousReminder?.nota !== r.reminder?.nota) {
              pintarRecordatorio(selected);
              list();
            }
          }
          const historial = JSON.stringify([r.items, r.autores, r.equipo, r.archivos]);
          const cambio = older || !hadMessages || historial !== historialReciente;
          if (!older) historialReciente = historial;
          for (const m of r.items) {
            const anterior = messages.get(m.id);
            if (anterior?.autorLocal) m.autorLocal = true;
            if (["sent", "delivered", "read"].includes(anterior?.status) &&
                (!m.status || ["pending", "queued"].includes(m.status))) m.status = anterior.status;
            messages.set(m.id, m);
          }
          if (r.autores && typeof r.autores === "object") for (const [k, v] of Object.entries(r.autores)) QUIEN.autores.set(k, v);
          if (r.archivos && typeof r.archivos === "object") for (const [k, v] of Object.entries(r.archivos)) ARCHIVOS.set(k, v);
          if (r.equipo && typeof r.equipo === "object") Object.assign(QUIEN.equipo, r.equipo);
          if (!refresh || !hadMessages) cursor = r.hasMore && r.lastMessageId && r.lastMessageId !== previous ? r.lastMessageId : null;
          chatNeedsRefresh = false;
          if (cambio) renderMessages();
          more.hidden = !cursor;
          $("#live-chat-status").textContent = r.hasMore && !cursor ? "No se recibió una referencia válida para continuar el historial." : "";
          if (refresh) say();
          if (!cambio) return;
          if (older) log.scrollTop = top + log.scrollHeight - height;
          else if (refresh && height - top - log.clientHeight > 60) log.scrollTop = top;
          else scrollEnd(log, refresh && hadMessages);
        } catch (e) {
          if (e.retryAfter) pause = Math.max(pause, Date.now() / 1e3 + e.retryAfter);
          if (e.status === 401) container.agoraLiveDispose();
          if (active() && current2 === chatGeneration) {
            if (!refresh || !messages.size) {
              $("#live-log .sk-wrap")?.remove();
              $("#live-chat-status").textContent = friendly(e);
              retry.hidden = false;
              retry.onclick = () => page(older);
            } else say("Reintentando la actualización del chat");
          }
        } finally {
          messageBusy--;
          if (active() && current2 === chatGeneration) {
            more.disabled = false;
            if (refresh) scheduleChat(effectiveChatDelay());
          }
        }
      }
      const META_CHAT_TYPES = {
        WhatsApp: ["TYPE_WHATSAPP", "WhatsApp"],
        IG: ["TYPE_INSTAGRAM", "IG"],
        FB: ["TYPE_FACEBOOK", "TYPE_FB_MESSENGER", "FB"],
      };
      const META_CHAT_LABELS = {WhatsApp: "WhatsApp", IG: "Instagram", FB: "Messenger"};
      const channelMarks = {
        WhatsApp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.6 7.9c.3-.1.7 0 .9.4l.7 1.4c.1.3.1.6-.1.8l-.5.6c-.1.2-.2.4 0 .7.5.9 1.3 1.7 2.2 2.2.3.2.5.1.7 0l.6-.5c.2-.2.5-.2.8-.1l1.4.7c.4.2.5.6.4.9-.3.8-1.1 1.3-2 1.2-3-.3-5.6-2.9-5.9-5.9-.1-.9.4-1.7 1.2-2Z" fill="currentColor"/></svg>',
        IG: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.2" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="17.2" cy="6.8" r="1.25" fill="currentColor"/></svg>',
        FB: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6c-5.3 0-9.4 3.9-9.4 9 0 2.9 1.3 5.4 3.5 7.1v3.6l3.2-1.8c.9.2 1.8.4 2.7.4 5.3 0 9.4-3.9 9.4-9s-4.1-9.3-9.4-9.3Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m6.9 14.3 3.5-3.7 1.9 1.9 3-1.9-3.5 3.7-1.9-1.9-3 1.9Z" fill="currentColor"/></svg>',
        SMS: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.8h16a1.2 1.2 0 0 1 1.2 1.2v9.6a1.2 1.2 0 0 1-1.2 1.2H9.2L4.6 20.4V16.8H4A1.2 1.2 0 0 1 2.8 15.6V6A1.2 1.2 0 0 1 4 4.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="8.4" cy="10.8" r="1.1" fill="currentColor"/><circle cx="12" cy="10.8" r="1.1" fill="currentColor"/><circle cx="15.6" cy="10.8" r="1.1" fill="currentColor"/></svg>',
        Email: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.8" y="5" width="18.4" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m3.4 6.6 8.6 6 8.6-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>'
      };
      // El canal por el que llegó la persona, claro de un vistazo: marca y nombre en el color de la red.
      const CHANNEL_KEY = { TYPE_WHATSAPP: "WhatsApp", TYPE_INSTAGRAM: "IG", TYPE_INSTAGRAM_COMMENT: "IG", TYPE_FACEBOOK: "FB", TYPE_FACEBOOK_COMMENT: "FB", TYPE_SMS: "SMS", TYPE_EMAIL: "Email" };
      const channelChip = (type) => { const key = CHANNEL_KEY[type] || ""; return `<span class="channel-chip${key ? " ch-" + key : ""}">${key ? `<span class="live-channel-mark" aria-hidden="true">${channelMarks[key] || ""}</span>` : ""}${esc7(channel(type))}</span>`; };
      const canalInsignia = (type) => { const key = CHANNEL_KEY[type]; return key ? `<i class="cv-canal ch-${key}" title="${esc7(channel(type))}">${channelMarks[key]}<span class="sr-only">${esc7(channel(type))}</span></i>` : ""; };
      const CHANNEL_REASONS = { needs_phone: "No tiene teléfono en su ficha", needs_email: "No tiene correo en su ficha", needs_thread: "No ha escrito por aquí" };
      const commentTypes = { TYPE_INSTAGRAM_COMMENT: "Instagram", TYPE_FACEBOOK_COMMENT: "Facebook" };
      const threadChannel = (c) => sendChannels[c.lastMessageType] ? [{ type: sendChannels[c.lastMessageType], label: commentTypes[c.lastMessageType] ? "Mensaje directo en " + commentTypes[c.lastMessageType] : channel(c.lastMessageType), needsSubject: sendChannels[c.lastMessageType] === "Email" }] : [];
      const replyChannels = offered => asList6(offered).filter(o => o.type !== "SMS");
      const usableChannels = offered => offered.filter(o => o.available !== false);
      const CHEVRON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
      const pickerMarkup = (offered) => {
        const list2 = asList6(offered);
        const chosen = list2.find((o) => o.type === chatChannel && o.available !== false) || list2.find((o) => o.available !== false) || list2[0];
        const items2 = list2.map((o) => {
          const off = o.available === false;
          const direccion = { WhatsApp: contactoChat?.phone, SMS: contactoChat?.phone, Email: contactoChat?.email }[o.type] || "Mensaje directo";
          return `<button type="button" role="menuitemradio" aria-checked="${o.type === chatChannel && !off}" data-channel="${esc7(o.type)}" class="channel-${esc7(o.type)}${o.type === chatChannel && !off ? " selected" : ""}${off ? " unavailable" : ""}"${off ? ' disabled aria-disabled="true"' : ""}><span class="live-channel-mark ch-${esc7(o.type)}" aria-hidden="true">${channelMarks[o.type] || ""}</span><span class="cv-canal-tx"><span class="live-channel-label">${esc7(o.label)}</span><small>${esc7(off ? CHANNEL_REASONS[o.reason] || "No disponible" : direccion)}</small></span><span class="cv-canal-ok" aria-hidden="true">${UI_ICONS.listo}</span></button>`;
        }).join("");
        return `<div class="channel-menu"><button type="button" class="channel-current" data-ch="${esc7(chosen?.type ?? "")}" aria-haspopup="menu" aria-expanded="false" aria-label="Canal de envío: ${esc7(chosen?.label ?? "")}. Cambiar" title="${esc7(chosen?.label ?? "")}"><span class="live-channel-mark ch-${esc7(chosen?.type ?? "")}" aria-hidden="true">${channelMarks[chosen?.type] || ""}</span><span class="channel-chevron">${CHEVRON}</span></button><div class="channel-list" role="menu" aria-label="Responder por" hidden><b class="cv-canal-t">Responder por</b>${items2}</div></div>`;
      };
      const recordatorios = /* @__PURE__ */ new Map();
      const recordatorioDe = (id) => recordatorios.get(id) || null;
      const canWin = () => {
        const caps = me?.user?.capabilities || {};
        return caps.viewOpportunities !== false && caps.editOpportunities !== false;
      };
      const money3 = (value) => money(value) ?? String(value);
      async function winDialog(c) {
        // Agora New App 2.12.13: el mismo paso que la ficha del contacto; al ganar se abre el formulario de venta de Ventas.
        if (window.agoraGanar) return window.agoraGanar({ connection: select.value, conversationId: c.id, contactId: c.contactId, nombre: name(c), alTerminar: () => { if (recordatorios.has(c.id)) { recordatorios.delete(c.id); pintarRecordatorio(c); list(); } if (active()) loadContact(c, chatGeneration); } });
        const dialog2 = document.querySelector("#action-dialog"), content = document.querySelector("#dialog-content");
        const connection = select.value, version = chatGeneration;
        content.innerHTML = '<h2>¿Venta ganada?</h2><p class="dialog-copy">Cargando las oportunidades de este contacto…</p>';
        if (!dialog2.open) dialog2.showModal();
        let found, pipes;
        try {
          [found, pipes] = await Promise.all([
            request2(`workspace/opportunities?connectionId=${encodeURIComponent(connection)}&conversationId=${encodeURIComponent(c.id)}&paraGanar=1`),
            request2(`workspace/pipelines?connectionId=${encodeURIComponent(connection)}`)
          ]);
        } catch (error) {
          content.innerHTML = `<h2>¿Venta ganada?</h2><p class="dialog-copy">${esc7(friendly(error))}</p>`;
          return;
        }
        if (!dialog2.open || version !== chatGeneration) return;
        const open2 = asList6(found.items).filter((o) => o.status !== "won" && o.status !== "lost" && o.status !== "abandoned");
        const pipelines = asList6(pipes.pipelines);
        const chosen = found.active && open2.some((o) => o.id === found.active.id) ? found.active.id : open2[0]?.id || "new";
        const valueOf = (id) => {
          const o = open2.find((x) => x.id === id);
          return o && typeof o.monetaryValue === "number" && o.monetaryValue > 0 ? o.monetaryValue : "";
        };
        content.innerHTML = `<h2>¿Venta ganada?</h2>
    <p class="dialog-copy">La oportunidad se marca como <b>ganada</b> y se asigna a quien lleva el lead.</p>
    <form id="win-form" class="dialog-form">
     <label>Venta<select name="opportunity">${open2.map((o) => `<option value="${esc7(o.id)}"${o.id === chosen ? " selected" : ""}>${esc7(o.name || "Oportunidad sin nombre")}${o.stageName ? " · " + esc7(o.stageName) : ""}</option>`).join("")}<option value="new"${chosen === "new" ? " selected" : ""}>+ Nueva venta</option></select></label>
     <div id="win-new" ${chosen === "new" ? "" : "hidden"}>
      <label>Nombre<input name="name" maxlength="190" value="${esc7("Venta · " + name(c))}"></label>
      ${pipelines.length > 1 ? `<label>Embudo<select name="pipeline">${pipelines.map((p) => `<option value="${esc7(p.id)}">${esc7(p.name)}</option>`).join("")}</select></label>` : ""}
     </div>
     <label>Valor de la venta<input name="value" type="number" inputmode="decimal" min="0" step="0.01" required value="${esc7(String(valueOf(chosen)))}" placeholder="Ej.: 1200"></label>
     <div class="dialog-actions"><button class="primary">Marcar como ganada</button></div>
     <p id="win-result" class="dialog-copy" role="status"></p>
    </form>`;
        const form = content.querySelector("#win-form"), result = content.querySelector("#win-result");
        form.elements.opportunity.onchange = () => {
          const v = form.elements.opportunity.value;
          content.querySelector("#win-new").hidden = v !== "new";
          form.elements.value.value = String(valueOf(v));
        };
        form.elements.value.focus();
        form.onsubmit = async (e) => {
          e.preventDefault();
          const target = form.elements.opportunity.value, value = Number(form.elements.value.value);
          if (!Number.isFinite(value) || value < 0) {
            result.textContent = "Escribe el valor de la venta.";
            return;
          }
          if (target === "new" && !pipelines.length) {
            result.textContent = "Esta cuenta no tiene embudos donde guardar la venta.";
            return;
          }
          const payload = target === "new" ? { name: form.elements.name.value.trim() || "Venta · " + name(c), pipelineId: form.elements.pipeline?.value || pipelines[0].id, status: "won", monetaryValue: value } : { status: "won", monetaryValue: value };
          const where = target === "new" ? `workspace/opportunity/new?connectionId=${encodeURIComponent(connection)}&contactId=${encodeURIComponent(c.contactId)}` : `workspace/opportunity/edit?connectionId=${encodeURIComponent(connection)}&opportunityId=${encodeURIComponent(target)}`;
          const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(where + JSON.stringify(payload)));
          const storageKey = "agora-win:" + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
          const requestId = sessionStorage.getItem(storageKey) || crypto.randomUUID().replace(/-/g, "");
          sessionStorage.setItem(storageKey, requestId);
          const button = form.querySelector("button.primary");
          button.disabled = true;
          result.textContent = "Guardando…";
          try {
            await request2(where, "POST", me.csrf, { ...payload, requestId });
            sessionStorage.removeItem(storageKey);
            window.dispatchEvent(new Event("agora:opportunity-edited"));
            dialog2.close();
            if (recordatorios.has(c.id)) {
              recordatorios.delete(c.id);
              pintarRecordatorio(c);
              list();
            }
            window.dispatchEvent(new CustomEvent("agora:toast", { detail: `Venta ganada: ${money3(value)}. Ya cuenta en el tablero del mes.` }));
            if (active() && version === chatGeneration) loadContact(c, chatGeneration);
          } catch (error) {
            if (error.code === "nothing_to_change") {
              sessionStorage.removeItem(storageKey);
              result.textContent = "Esa venta ya estaba ganada con ese valor.";
            } else {
              if (["action_rejected", "invalid_opportunity_value", "invalid_opportunity_name", "unknown_pipeline", "action_forbidden"].includes(error.code)) sessionStorage.removeItem(storageKey);
              result.textContent = friendly(error);
            }
            button.disabled = false;
          }
        };
      }
      const FIELD_NAMES = { "contact.name": "nombre del contacto", "contact.first_name": "nombre", "contact.last_name": "apellidos", "contact.full_name": "nombre completo", "contact.phone": "teléfono", "contact.email": "correo", "contact.company_name": "empresa", "user.name": "tu nombre", "user.first_name": "tu nombre", "location.name": "nombre de la empresa" };
      const CATEGORY = { MARKETING: "Promoción", UTILITY: "Servicio", AUTHENTICATION: "Verificación" };
      function bindVoice(form, c, connection, version, draft, redraw) {
        const mic = form.querySelector("#live-mic"), panel = form.querySelector("#live-voice-panel");
        const discard = form.querySelector("#live-voice-discard"), play = form.querySelector("#live-voice-play"), pausa = form.querySelector("#live-voice-pause");
        const send = form.querySelector("#live-voice-send"), player = form.querySelector("#live-voice-preview");
        const status = form.querySelector("#live-voice-state");
        const clock = form.querySelector("#live-voice-time"), wave = form.querySelector("#live-voice-wave");
        const mime = ["audio/ogg;codecs=opus", "audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus"]
          .find(type => window.MediaRecorder?.isTypeSupported(type)) || (window.MediaRecorder ? "" : null);
        const present = () => active() && version === chatGeneration && form.isConnected;
        const allowed = () => present() && workspace.me?.user?.capabilities?.sendMessages !== false && chatChannel === "WhatsApp" && whatsappWindowOpen();
        /* 2.50.9 · Grabar, pausar, escuchar lo que va, seguir y enviar en cualquier momento. Modos: permission, recording, paused, processing y ready
           (terminada: llegó al minuto o falló el envío y se puede reintentar sin volver a grabar). */
        const TOPE = 60;
        let recording = null, stream = null, reloj = null, take = null, url = "", epoch = 0, mode = "", enviarAlParar = false;
        let trozos = [], grabado = 0, desde = 0, niveles = [], ultimoAviso = "";
        let meter = null, meterSource = null, analyzer = null, frame = 0;
        const segundos = () => grabado + (mode === "recording" ? (performance.now() - desde) / 1000 : 0);
        const dibujar = () => {
          const escala = Math.min(3, window.devicePixelRatio || 1), ancho = wave.clientWidth, alto = wave.clientHeight;
          if (!ancho) return;
          if (wave.width !== Math.round(ancho * escala)) { wave.width = Math.round(ancho * escala); wave.height = Math.round(alto * escala); }
          const lienzo = wave.getContext("2d"), caben = Math.floor(ancho / 5), oyendo = !player.paused || player.currentTime > 0;
          const vista = mode === "recording" ? niveles.slice(-caben) : Array.from({ length: Math.min(caben, niveles.length) }, (_, i, a = Math.min(caben, niveles.length)) => niveles[Math.floor(i * niveles.length / a)]);
          const avance = mode === "recording" ? 1 : oyendo ? Math.min(1, player.currentTime / Math.max(.1, grabado)) : 0;
          lienzo.setTransform(escala, 0, 0, escala, 0, 0);
          lienzo.clearRect(0, 0, ancho, alto);
          lienzo.lineWidth = 1.4;
          lienzo.lineJoin = "round";
          lienzo.strokeStyle = "#fff";
          const largo = vista.length * 5;
          for (const [a, b, alfa] of [[0, avance * largo, 1], [avance * largo, largo, .45]]) {
            if (b <= a) continue;
            lienzo.globalAlpha = alfa;
            lienzo.beginPath();
            for (let x = a; x <= b; x += .5) {
              const k = x / 5, i = Math.min(vista.length - 1, Math.floor(k)), n = vista[i] * (1 - k % 1) + (vista[i + 1] ?? vista[i]) * (k % 1);
              lienzo.lineTo(x, alto / 2 - Math.sin(x * 1.32) * (.8 + n * (alto / 2 - 2)));
            }
            lienzo.stroke();
          }
        };
        const showWave = (input) => {
          if (!meter) return;
          analyzer = meter.createAnalyser();
          analyzer.fftSize = 512;
          meterSource = meter.createMediaStreamSource(input);
          meterSource.connect(analyzer);
          const output = meter.createGain();
          output.gain.value = 0;
          analyzer.connect(output).connect(meter.destination);
          const samples = new Float32Array(analyzer.fftSize);
          let last = 0;
          const draw = (now) => {
            if (!["recording", "paused"].includes(mode)) return;
            if (mode === "recording" && now - last >= 55) {
              analyzer.getFloatTimeDomainData(samples);
              const rms = Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
              niveles.push(Number.isFinite(rms) ? Math.min(1, rms * 6) : 0);
              dibujar();
              last = now;
            }
            frame = requestAnimationFrame(draw);
          };
          frame = requestAnimationFrame(draw);
        };
        const reproductorListo = () => {
          if (url) URL.revokeObjectURL(url);
          url = URL.createObjectURL(new Blob(trozos, { type: recording?.mimeType || mime || "audio/webm" }));
          player.src = url;
        };
        const marcarTiempo = () => {
          clock.textContent = vozTiempo(mode !== "recording" && (!player.paused || player.currentTime > 0) ? player.currentTime : segundos());
          if (mode === "recording" && segundos() >= TOPE) terminar(false);
        };
        const paint = () => {
          if (!present()) return;
          const canRecord = mime !== null && navigator.mediaDevices?.getUserMedia;
          const oyendo = !player.paused;
          mic.hidden = !canRecord || !allowed() || templates.open || !!mode;
          mic.disabled = draft.sending;
          const camara = $("#live-camara");
          if (camara) camara.hidden = !puedeAdjuntar() || templates.open || !!mode;
          panel.hidden = !mode;
          panel.dataset.modo = mode;
          form.classList.toggle("voice-mode", !!mode);
          play.hidden = !["paused", "ready"].includes(mode);
          play.classList.toggle("suena", oyendo);
          play.setAttribute("aria-label", oyendo ? "Detener la escucha" : "Escuchar la grabación");
          pausa.hidden = !["recording", "paused"].includes(mode);
          pausa.classList.toggle("seguir", mode === "paused");
          pausa.setAttribute("aria-label", mode === "paused" ? "Seguir grabando" : "Pausar la grabación");
          pausa.title = mode === "paused" ? "Seguir grabando" : "Pausar";
          pausa.disabled = play.disabled = draft.sending;
          discard.disabled = draft.sending;
          send.disabled = draft.sending || !["recording", "paused", "ready"].includes(mode) || !allowed();
          send.setAttribute("aria-busy", String(draft.sending));
          if (mode === "paused" || mode === "ready") status.textContent = draft.sending ? ultimoAviso : oyendo ? "Escuchando" : ultimoAviso || (mode === "paused" ? "En pausa" : "Lista para enviar");
        };
        player.ontimeupdate = () => { if (["paused", "ready"].includes(mode)) { marcarTiempo(); dibujar(); } };
        player.onplay = player.onpause = () => paint();
        player.onended = () => { player.currentTime = 0; marcarTiempo(); dibujar(); paint(); };
        const release = () => {
          clearInterval(reloj);
          cancelAnimationFrame(frame);
          meterSource?.disconnect();
          meterSource = analyzer = null;
          meter?.close().catch(() => {});
          meter = null;
          stream?.getTracks().forEach(track => track.stop());
          stream = null;
        };
        clearVoice = () => {
          epoch++;
          if (recording && recording.state !== "inactive") recording.stop();
          release();
          recording = null;
          if (url) {
            player.pause();
            player.removeAttribute("src");
            player.load();
            URL.revokeObjectURL(url);
          }
          url = "";
          take = null;
          mode = "";
          enviarAlParar = false;
          trozos = [];
          niveles = [];
          grabado = 0;
          ultimoAviso = "";
          status.textContent = "";
          paint();
        };
        syncVoice = paint;
        mic.onclick = async () => {
          if (!allowed() || mode || draft.sending) return;
          const token = ++epoch;
          mode = "permission";
          vozCallar();
          draft.notice = "";
          draft.voiceMessageId = null;
          syncVoiceConfirmation();
          status.textContent = "Solicitando acceso al micrófono…";
          redraw();
          try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
              try {
                meter = new AudioContext();
                meter.resume().catch(() => {});
              } catch {}
            }
            const input = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
            if (token !== epoch || !allowed()) {
              input.getTracks().forEach(track => track.stop());
              if (token === epoch) clearVoice();
              return;
            }
            stream = input;
            const recorder = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 32000 });
            recording = recorder;
            trozos = [];
            recorder.ondataavailable = event => { if (token === epoch && event.data.size) trozos.push(event.data); };
            recorder.onerror = () => {
              if (token !== epoch) return;
              clearVoice();
              draft.notice = "La grabación se interrumpió. Vuelve a grabarla.";
              redraw();
            };
            recorder.onstop = () => {
              if (token !== epoch) return;
              release();
              const blob = new Blob(trozos, { type: recorder.mimeType });
              if (!blob.size || blob.size > 1500000) {
                clearVoice();
                draft.notice = "La grabación está vacía o es demasiado grande. Vuelve a grabarla.";
                redraw();
                return;
              }
              take = { blob, id: crypto.randomUUID() };
              reproductorListo();
              recording = null;
              mode = "ready";
              marcarTiempo();
              paint();
              dibujar();
              if (enviarAlParar) enviar();
            };
            recorder.start(250);
            mode = "recording";
            desde = performance.now();
            clock.textContent = "0:00";
            status.textContent = "Grabando";
            if (meter) {
              try { showWave(input); } catch {
                meter.close().catch(() => {});
                meter = null;
              }
            }
            reloj = setInterval(marcarTiempo, 200);
            paint();
            pausa.focus({ preventScroll: true });
          } catch (error) {
            if (token !== epoch) return;
            clearVoice();
            draft.notice = error.name === "NotAllowedError" ? "Activa el permiso del micrófono para grabar." : "No se pudo iniciar el micrófono. Comprueba que esté disponible.";
            redraw();
          }
        };
        const terminar = (mandar) => {
          if (!recording || recording.state === "inactive") return;
          grabado = Math.min(TOPE, segundos());
          player.pause();
          enviarAlParar = mandar;
          mode = "processing";
          status.textContent = mandar ? "Preparando el audio…" : "Preparando grabación…";
          clearInterval(reloj);
          recording.stop();
          paint();
        };
        pausa.onclick = () => {
          if (!recording) return;
          if (mode === "recording") {
            grabado = segundos();
            mode = "paused";
            recording.pause();
            // Lo grabado hasta aquí, para poder escucharlo sin terminar la nota.
            const token = epoch;
            recording.addEventListener("dataavailable", () => { if (token === epoch && mode === "paused") reproductorListo(); }, { once: true });
            recording.requestData();
          } else if (mode === "paused") {
            player.pause();
            player.currentTime = 0;
            ultimoAviso = "";
            mode = "recording";
            desde = performance.now();
            status.textContent = "Grabando";
            recording.resume();
          }
          marcarTiempo();
          paint();
          dibujar();
        };
        play.onclick = () => {
          if (!player.paused) { player.pause(); return; }
          ultimoAviso = "";
          player.play().catch((error) => {
            if (error?.name === "AbortError") return;
            ultimoAviso = mode === "paused" ? "En pausa · aquí no se puede escuchar a medias" : "No se pudo escuchar; sí se puede enviar";
            paint();
          });
        };
        discard.onclick = () => { clearVoice(); mic.focus({ preventScroll: true }); };
        send.onclick = () => {
          if (draft.sending || !allowed()) return;
          if (["recording", "paused"].includes(mode)) terminar(true);
          else enviar();
        };
        const enviar = async () => {
          enviarAlParar = false;
          if (!take || !allowed() || draft.sending) return;
          player.pause();
          const recorded = take;
          draft.sending = true;
          ultimoAviso = "Preparando el audio…";
          redraw();
          try {
            if (!recorded.upload) {
              try {
                const { prepareVoice } = await import("./voice-opus.js?v=2.46.63");
                recorded.upload = await prepareVoice(recorded.blob);
              } catch {
                recorded.upload = recorded.blob;
              }
            }
            if (!present() || take !== recorded || !allowed()) return;
            const attachment = new FormData();
            attachment.append("requestId", recorded.id);
            attachment.append("audio", recorded.upload, "grabacion");
            ultimoAviso = "Enviando…";
            paint();
            const result = await request2(`workspace/send?connectionId=${encodeURIComponent(connection)}&conversationId=${encodeURIComponent(c.id)}`, "POST", me.csrf, attachment);
            if (!present()) return;
            clearVoice();
            const name = EXECUTIVE_VOICE_LABEL;
            messages.set(result.messageId, { id: result.messageId, body: result.audio ? "" : name, attachments: result.audio ? [result.audio] : [], direction: "outbound", messageType: "TYPE_WHATSAPP", dateAdded: new Date().toISOString(), status: result.deliveryStatus, autorLocal: true, reciente: true });
            draft.notice = "";
            draft.voiceMessageId = result.messageId;
            c.lastMessageBody = name;
            renderMessages();
            scrollEnd($("#live-log"), true);
            list();
            [4000, 12000, 30000].forEach(delay => setTimeout(() => {
              const status = messages.get(result.messageId)?.status;
              if (present() && layout.classList.contains("chat-open") && !messageBusy && ["pending", "queued", "sent"].includes(status)) page(false, true, true);
            }, delay));
          } catch (error) {
            ultimoAviso = "Sin enviar";
            draft.notice = error.code === "audio_format_unavailable" ? "No se pudo preparar el formato del audio. La grabación sigue disponible para escuchar o reintentar."
              : error instanceof TypeError ? "No se pudo confirmar el envío. Revisa la conversación antes de reintentar." : friendly(error);
          } finally {
            draft.sending = false;
            if (present()) redraw();
          }
        };
        paint();
      }
      function syncVoiceConfirmation() {
        const feedback = $("#live-voice-confirmation");
        if (!feedback || !selected) return;
        const id = drafts.get(select.value + ":" + selected.id)?.voiceMessageId;
        const status = messages.get(id)?.status;
        const label = {
          pending: "Audio enviado a la cuenta. Esperando confirmación de WhatsApp.",
          queued: "Audio enviado a la cuenta. Esperando confirmación de WhatsApp.",
          sent: "Audio enviado por WhatsApp.",
          delivered: "Audio entregado.",
          read: "Audio leído.",
          failed: "WhatsApp rechazó el audio. Consulta «Por qué» en el mensaje.",
          undelivered: "El audio no se entregó. Consulta «Por qué» en el mensaje."
        }[status] || "";
        if (feedback.textContent !== label) feedback.textContent = label;
        feedback.hidden = !label;
        feedback.classList.toggle("sr-only", !["failed", "undelivered"].includes(status)); // 2.50.9 · lo bueno ya lo dice la marca de la burbuja
        feedback.dataset.state = ["failed", "undelivered"].includes(status) ? "error" : ["sent", "delivered", "read"].includes(status) ? "success" : "pending";
      }
      async function loadTemplates(c, refresh = false) {
        const version = chatGeneration;
        templates.items = null;
        templates.error = "";
        syncTemplates(c);
        try {
          const data = await request2(`workspace/templates?connectionId=${encodeURIComponent(select.value)}${refresh ? "&refresh=1" : ""}`);
          if (version !== chatGeneration || !active()) return;
          templates.items = Array.isArray(data.items) ? data.items : [];
          templates.configured = data.configured !== false;
        } catch (error) {
          if (version !== chatGeneration || !active()) return;
          templates.items = [];
          templates.error = friendly(error);
        }
        syncTemplates(c);
      }
      async function sendTemplate(c) {
        const t = chosenTemplate();
        if (!t || templates.sending) return;
        const connection = select.value, version = chatGeneration, key = connection + ":" + c.id;
        const body = { channel: "WhatsApp", template: { id: t.id, values: templates.values } };
        templates.sending = true;
        templates.notice = "";
        syncTemplates(c);
        let storageKey;
        try {
          const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(body)));
          storageKey = "agora-send:" + key + ":" + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
          const requestId = sessionStorage.getItem(storageKey) || crypto.randomUUID();
          sessionStorage.setItem(storageKey, requestId);
          const result = await request2(`workspace/send?connectionId=${encodeURIComponent(connection)}&conversationId=${encodeURIComponent(c.id)}`, "POST", me.csrf, { ...body, requestId });
          sessionStorage.removeItem(storageKey);
          if (version !== chatGeneration || !active()) return;
          if (result.flow) {
            // 2.27.0 · Plantilla por flujo: la cuenta la envía; se revisa la conversación a los pocos segundos.
            templates.open = false;
            templates.chosen = "";
            templates.values = {};
            const aviso = `Plantilla «${result.label || t.name}» pedida a la cuenta. Aparecerá en la conversación en unos segundos.`;
            const drafted = drafts.get(key);
            if (drafted) drafted.notice = aviso;
            avisoEnvio(aviso);
            flowWatch = { generation: version, tries: 0 };
            [8e3, 2e4, 45e3].forEach((ms) => setTimeout(() => { if (active() && version === chatGeneration && selected) { flowWatch.tries++; page(false, true, true); } }, ms));
            return;
          }
          const shown2 = $(".tpl-preview")?.innerText || t.body;
          messages.set(result.messageId, { id: result.messageId, body: shown2, direction: "outbound", dateAdded: (/* @__PURE__ */ new Date()).toISOString(), status: result.deliveryStatus, autorLocal: true });
          renderMessages();
          scrollEnd($("#live-log"), true);
          templates.open = false;
          templates.chosen = "";
          templates.values = {};
          const drafted = drafts.get(key);
          if (drafted) {
            drafted.notice = "Plantilla aceptada por el canal.";
          }
          avisoEnvio("Plantilla aceptada por el canal.", 5000);
        } catch (error) {
          templates.notice = friendly(error);
          if (storageKey && ["send_rejected", "template_values", "template_unknown", "template_unsupported", "needs_phone", "number_missing", "repeat", "busy", "send_failed"].includes(error.code)) sessionStorage.removeItem(storageKey);
        } finally {
          templates.sending = false;
          if (version === chatGeneration && active()) syncTemplates(c);
        }
      }
      // 2.27.0 · Seguimiento de las plantillas pedidas por flujo.
      let flowWatch = null;
      function flowStatus(p) {
        if (!$("#live-send-status")) return;
        if ((p.vistas || []).length) { avisoEnvio(`Plantilla enviada: ${p.vistas.map((v) => "«" + v.label + "»").join(", ")}.`); flowWatch = null; }
        else if ((p.pendientes || []).length && flowWatch.tries >= 3) { avisoEnvio(`La plantilla «${p.pendientes[0].label}» se pidió a la cuenta, pero todavía no aparece en la conversación. Si no llega en unos minutos, avisa a la agencia para que revise el flujo.`); flowWatch = null; }
      }
      const amount2 = (value) => typeof value === "number" && isFinite(value) ? money(value) : null;
      const dayOnly = (value) => {
        if (!value) return "";
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("es", { dateStyle: "medium" }).format(d);
      };
      const asList6 = (value) => Array.isArray(value) ? value : [];
      async function cerrarFichaChat() {
        if (await closeFicha(layout, $("#live-contact-panel"), "contact-open")) {
          const toggle = $("#live-contact-toggle");
          pendingProfileShortcut = "";
          toggle?.setAttribute("aria-expanded", "false");
          toggle?.focus({preventScroll: true});
        }
      }
      function syncChatCall(contact, unavailable = false) {
        const link = $("#live-call");
        if (!link) return;
        const {href, notice} = contactCall(contact, unavailable);
        const numero = $("#live-call-number");
        if (numero) numero.textContent = contact ? contact.phone || "Sin número en la ficha" : unavailable ? "No se pudo consultar" : "Consultando…";
        link.setAttribute("href", href || "#llamar");
        if (notice) {
          link.dataset.callNotice = notice;
          link.setAttribute("aria-haspopup", "dialog");
        } else {
          delete link.dataset.callNotice;
          link.removeAttribute("aria-haspopup");
        }
      }
      function syncChatChannels(conversation, offered) {
        chatChannels = replyChannels(offered);
        const form = $("#live-composer"), readonly = $(".live-readonly");
        const canReply = usableChannels(chatChannels).length && conversation.contactId && me?.user?.capabilities?.sendMessages !== false;
        if (form && canReply) {
          const draft = drafts.get(select.value + ":" + conversation.id);
          if (draft) applyChannels(conversation, chatChannels, draft);
        } else if (form || (readonly && canReply)) {
          if (form) {
            clearVoice();
            $("#live-template-toggle").hidden = true;
            const channelRow = $("#live-channel-row");
            channelRow.replaceChildren();
            channelRow.hidden = true;
          }
          (form || readonly).outerHTML = composer(conversation, chatChannels);
          bindComposer(conversation);
        }
      }
      function focusProfileShortcut() {
        if (!pendingProfileShortcut || !layout.classList.contains("contact-open")) return;
        const panel = $("#live-contact-panel");
        const notes = pendingProfileShortcut === "notes";
        if (!notes && panel.querySelector("#live-edit-contact")) {
          panel.querySelector("#live-edit-contact").click();
          return;
        }
        const target = notes ? panel.querySelector("#live-note-body") || panel.querySelector(".live-notes")
          : panel.querySelector("#live-new-tag") || panel.querySelector(".live-profile-tags");
        if (!target) return;
        pendingProfileShortcut = "";
        const details = target.closest("details");
        if (details) details.open = true;
        target.focus();
      }
      function syncChatContact(conversation, contact) {
        syncChatCall(contact);
        contactoChat = contact || null;
        pintarSub(conversation);
        if (!contact || contact.id !== conversation.contactId) return;
        const freshName = [contact.firstName, contact.lastName].filter(Boolean).join(" ") || contactName(contact);
        const photo = contactPhoto(contact);
        const renamed = freshName && freshName !== name(conversation);
        const newPhoto = photo && photo !== contactPhoto(conversation);
        if (!renamed && !newPhoto) return;
        for (const item of [conversation, ...conversations]) {
          if (item.contactId !== conversation.contactId) continue;
          if (renamed) item.contactName = freshName;
          if (newPhoto) item.profilePhoto = photo;
        }
        const headline = $(".live-chat-identity");
        if (headline) {
          if (renamed) { $("#live-contactar")?.setAttribute("aria-label", `Contactar a ${freshName}`); headline.querySelector("h2").textContent = freshName; headline.setAttribute("aria-label", `Abrir ficha de ${freshName}`); }
          headline.querySelector(".live-chat-avatar").outerHTML = contactAvatar(conversation, "live-chat-avatar");
          loadContactAvatars(headline);
        }
        list();
      }
      function onSaleContactUpdated(event) {
        const {contact, connectionId} = event.detail;
        if (!active() || connectionId !== select.value) return;
        if (selected?.contactId === contact.id) syncChatContact(selected, contact);
        else if (conversations.some(item => item.contactId === contact.id)) {
          for (const item of conversations) {
            if (item.contactId === contact.id) item.contactName = contact.name;
          }
          list();
        }
      }
      window.addEventListener("agora:venta-contacto-actualizado", onSaleContactUpdated);
      async function loadContact(c, version) {
        const panel2 = $("#live-contact-panel");
        const profilePlaceholder = (unavailable = false) => `<header class="live-profile-header fi-cab"><button type="button" id="live-profile-close" aria-label="Cerrar ficha">${UI_ICONS.back}${UI_ICONS.cerrar}</button><div class="live-profile-controls"></div></header><div class="lp-quien fi-quien">${contactAvatar(c)}<h2>${esc7(name(c))}</h2></div><div class="fi-acc">${contactCallLink(null, "", unavailable).replace("</a>", "<span>Llamar</span></a>")}</div>`;
        panel2.innerHTML = profilePlaceholder() + avisoExternoFicha() + skeleton("lines", 6);
        panel2.querySelector("#live-profile-close").onclick = () => cerrarFichaChat();
        try {
          let bindEdit = function() {
            const form = panel2.querySelector("#live-contact-form");
            if (!form) return;
            tags = bindTagEditor(panel2, data.contact, loadTags);
            bindEditorExtras(panel2, data.contact, tags, () => {
              editing = false;
              show2();
              animateFichaContent(panel2, "#live-edit-contact");
            });
            const query = `connectionId=${encodeURIComponent(select.value)}&conversationId=${encodeURIComponent(c.id)}`;
            bindContactSave(form, data.contact, tags,
              payload => request2(`workspace/activity/contact?${query}`, "POST", me.csrf, payload),
              () => request2(`workspace/contact?${query}&refresh=1`),
              (fresh, notice) => {
                if (!active() || version !== chatGeneration) return false;
                data.contact = fresh.contact;
                data.contact.canEdit = (fresh.canEdit ?? data.canEdit) === true;
                syncChatContact(c, data.contact);
                contactNotice = notice;
                editing = false;
                show2();
                animateFichaContent(panel2, "#live-edit-contact");
              }, friendly, data.fields, data.assignees);
          };
          const data = await request2(`workspace/contact?connectionId=${encodeURIComponent(select.value)}&conversationId=${encodeURIComponent(c.id)}`);
          if (!active() || version !== chatGeneration) return;
          syncChatContact(c, data.contact);
          // Agora New App 2.21.0: «Asignar» vive ahora solo en la ficha del contacto (ver bind()).
          const puedeAsignar = data.canAssign === true && asList6(data.assignees).length > 0;
          if (Array.isArray(data.channels)) syncChatChannels(c, data.channels);
          let bindActivity = () => {
          }, bindOpportunities = () => {
          };
          const bind = () => {
            $("#live-profile-close").onclick = () => cerrarFichaChat();
            panel2.querySelector("#live-hilo-abrir").onclick = () => hiloDialog();
            const resp = panel2.querySelector(".fi-resp");
            if (resp && puedeAsignar) {
              resp.insertAdjacentHTML("beforeend", '<button id="live-assign" type="button" title="Cambiar el responsable">Cambiar</button>');
              resp.querySelector("#live-assign").onclick = () => assignDialog(c, data.assignees, data.contact?.assignedTo || c.assignedTo || "");
            }
            panel2.querySelector('[data-fi="recordar"]').onclick = () => recordatorioDialog(c);
            panel2.querySelector('[data-fi="nota"]').onclick = () => { pendingProfileShortcut = "notes"; focusProfileShortcut(); };
            panel2.querySelectorAll("[data-pliegue]").forEach((d) => d.ontoggle = () => editor.abiertos[d.open ? "add" : "delete"](d.dataset.pliegue));
            panel2.querySelectorAll("[data-hoja]").forEach((b) => b.onclick = () => { editor.hoja = Number(b.dataset.hoja); const y = panel2.scrollTop; show2(); panel2.scrollTop = y; });
            const edit2 = $("#live-edit-contact");
            if (edit2) edit2.onclick = () => {
              contactNotice = "";
              editing = true;
              const target = pendingProfileShortcut === "tags" ? "#live-new-tag" : "#live-edit-cancel";
              pendingProfileShortcut = "";
              show2();
              animateFichaContent(panel2, target);
            };
            bindActivity();
            bindOpportunities();
          };
          let contactNotice = "", labels = Object.fromEntries(asList6(data.fields).map((field) => [field.id, field.name])), opportunities = null, activity = null, editing = false;
          const editor = { hoja: 0, abiertos: new Set(), open: null, pipelines: null, notice: "", directory: () => asList6(data.fields) };
          data.contact.canEdit = data.canEdit === true;
          const show2 = () => {
            if (editing) {
              if (panel2.querySelector("#live-contact-form")) return;
              panel2.innerHTML = contactForm(data.contact, data.fields, data.assignees);
              bindEdit();
              return;
            }
            const avisoAbierto = panel2.querySelector(".live-external-notice")?.open;
            if (opportunities && !opportunities.error) { etapaChat = opportunities.active?.stageName || ""; pintarSub(c); }
            panel2.innerHTML = contactProfile(data.contact, labels, opportunities, activity, editor, avisoAbierto);
            loadContactAvatars(panel2);
            saveFeedback(panel2.querySelector("#live-profile-status"), contactNotice, "success");
            bind();
            focusProfileShortcut();
          };
          let tags = { added: [], dropped: [] };
          show2();
          const query = `connectionId=${encodeURIComponent(select.value)}&conversationId=${encodeURIComponent(c.id)}`;
          const reload = async () => {
            try {
              const result = await request2(`workspace/activity?${query}&refresh=1`);
              if (!active() || version !== chatGeneration) return;
              activity = result;
            } catch (error) {
              if (!active() || version !== chatGeneration) return;
              activity = { error: friendly(error) };
            }
            show2();
          };
          let activitySaving = false;
          const act = async (anchor, path, payload, pending, done) => {
            if (activitySaving) return;
            activitySaving = true;
            const status = $("#live-activity-status");
            if (status) anchor.after(status);
            saveFeedback(status, pending);
            const controls = [...panel2.querySelectorAll(".live-profile-activity :is(button,input,textarea):enabled")];
            controls.forEach(control => control.disabled = true);
            let storageKey;
            try {
              const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(path + JSON.stringify(payload)));
              storageKey = "agora-action:" + c.id + ":" + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
              const requestId = sessionStorage.getItem(storageKey) || crypto.randomUUID().replace(/-/g, "");
              sessionStorage.setItem(storageKey, requestId);
              await request2(`workspace/activity/${path}?${query}`, "POST", me.csrf, { ...payload, requestId });
              sessionStorage.removeItem(storageKey);
              if (!active() || version !== chatGeneration) return;
              editor.activityNotice = done;
              saveFeedback(status, done, "success");
              fichaToast(done);
              await reload();
            } catch (error) {
              if (storageKey && ["action_rejected", "invalid_note", "invalid_task", "invalid_due_date", "invalid_task_id", "invalid_task_state", "action_forbidden"].includes(error.code)) sessionStorage.removeItem(storageKey);
              saveFeedback(status, friendly(error), "error");
            } finally {
              activitySaving = false;
              controls.forEach(control => control.disabled = false);
            }
          };
          bindActivity = () => {
            panel2.querySelectorAll("[data-task]").forEach((button) => button.onclick = () =>
              act(button.closest(".live-task"), "task-state", { taskId: button.dataset.task, completed: button.dataset.completed !== "1" }, "Actualizando tarea…", "Tarea actualizada."));
            const taskForm = $("#live-task-form");
            if (taskForm) taskForm.onsubmit = (event) => {
              event.preventDefault();
              const title = $("#live-task-title").value.trim(), due = $("#live-task-due").value, body = $("#live-task-body").value.trim();
              if (!title || !due) {
                saveFeedback($("#live-activity-status"), "Escribe un título y una fecha para la tarea.", "error");
                return;
              }
              act(taskForm, "task", { title, dueDate: due, ...body ? { body } : {} }, "Creando tarea…", "Tarea creada.");
            };
            const noteForm = $("#live-note-form");
            if (noteForm) noteForm.onsubmit = (event) => {
              event.preventDefault();
              const body = $("#live-note-body").value.trim();
              if (!body) {
                saveFeedback($("#live-activity-status"), "Escribe una observación.", "error");
                return;
              }
              act(noteForm, "note", { body }, "Guardando observación…", "Observación guardada.");
            };
          };
          const openEditor = async (which) => {
            editor.open = which;
            editor.notice = "";
            show2();
            if (!editor.pipelines) {
              try {
                editor.pipelines = await request2(`workspace/pipelines?connectionId=${encodeURIComponent(select.value)}`);
              } catch (error) {
                editor.open = null;
                editor.notice = friendly(error);
              }
              if (!active() || version !== chatGeneration) return;
              show2();
            }
          };
          const saveOpportunity = async (form) => {
            const status = form.querySelector("[data-status]"), save2 = form.querySelector("[data-save]");
            if (save2.disabled) return;
            const target = editor.open === "new" ? null : asList6(opportunities?.items).find((item) => item.id === editor.open) || null;
            const payload = readOpportunityForm(form, target);
            if (!payload.name && !target) {
              status.textContent = "Escribe un nombre para la oportunidad.";
              return;
            }
            if (Object.keys(payload).length === 0) {
              status.textContent = "No has cambiado nada en la oportunidad.";
              return;
            }
            save2.disabled = true;
            saveFeedback(status, "Guardando la oportunidad…");
            const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(editor.open + JSON.stringify(payload)));
            const storageKey = "agora-opportunity:" + c.id + ":" + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
            const requestId = sessionStorage.getItem(storageKey) || crypto.randomUUID().replace(/-/g, "");
            sessionStorage.setItem(storageKey, requestId);
            const where = editor.open === "new" ? `workspace/opportunity/new?connectionId=${encodeURIComponent(select.value)}&contactId=${encodeURIComponent(data.contact.id)}` : `workspace/opportunity/edit?connectionId=${encodeURIComponent(select.value)}&opportunityId=${encodeURIComponent(editor.open)}`;
            try {
              await request2(where, "POST", me.csrf, { ...payload, requestId });
              sessionStorage.removeItem(storageKey);
              if (!active() || version !== chatGeneration) return;
              editor.notice = "Oportunidad guardada.";
              saveFeedback(status, editor.notice, "success");
              fichaToast(editor.notice);
              window.dispatchEvent(new Event("agora:opportunity-edited"));
              try {
                opportunities = await request2(`workspace/opportunities?connectionId=${encodeURIComponent(select.value)}&conversationId=${encodeURIComponent(c.id)}&refresh=1`);
              } catch (error) {
                opportunities = { error: friendly(error) };
              }
              if (!active() || version !== chatGeneration) return;
              editor.open = null;
              show2();
            } catch (error) {
              if (["action_rejected", "invalid_opportunity_name", "invalid_opportunity_value", "unknown_pipeline", "unknown_stage", "unknown_assignee", "assignee_forbidden", "invalid_status", "nothing_to_change", "action_forbidden"].includes(error.code)) sessionStorage.removeItem(storageKey);
              const failed = panel2.querySelector("[data-status]");
              saveFeedback(failed, friendly(error), "error");
              const button = panel2.querySelector("[data-save]");
              if (button) button.disabled = false;
            }
          };
          bindOpportunities = () => {
            const add = panel2.querySelector("[data-new-opportunity]");
            if (add) add.onclick = () => openEditor("new");
            panel2.querySelectorAll("[data-edit-opportunity]").forEach((button) => button.onclick = () => openEditor(button.dataset.editOpportunity));
            bindEtapaRapida(panel2, { items: asList6(opportunities?.items), guardar: (id, body) => request2(`workspace/opportunity/edit?connectionId=${encodeURIComponent(select.value)}&opportunityId=${encodeURIComponent(id)}`, "POST", me.csrf, body), alGuardar: (id) => { const it = asList6(opportunities?.items).find((x) => x.id === id), act = opportunities?.active; if (it && act && act.id === id) Object.assign(act, { pipelineStageId: it.pipelineStageId, stageName: it.stageName }); editor.notice = "Etapa cambiada."; if (active() && version === chatGeneration) show2(); } });
            const form = panel2.querySelector(".opportunity-form");
            if (form) {
              if (editor.pipelines) bindPipelineChoice(form, editor.pipelines.pipelines);
              form.querySelector("[data-cancel]").onclick = () => {
                editor.open = null;
                editor.notice = "";
                show2();
              };
              form.onsubmit = (event) => {
                event.preventDefault();
                saveOpportunity(form);
              };
            }
          };
          bindActivity();
          (async () => {
            if (!asList6(data.fields).length) {
              try {
                const fields = await request2(`workspace/contact-fields?connectionId=${encodeURIComponent(select.value)}`);
                if (!active() || version !== chatGeneration) return;
                data.fields = fields.items;
                labels = Object.fromEntries(fields.items.map((field) => [field.id, field.name]));
                show2();
              } catch {
              }
            }
            if (!active() || version !== chatGeneration) return;
            try {
              opportunities = await request2(`workspace/opportunities?connectionId=${encodeURIComponent(select.value)}&conversationId=${encodeURIComponent(c.id)}`);
            } catch (error) {
              opportunities = { error: friendly(error) };
            }
            if (!active() || version !== chatGeneration) return;
            show2();
            try {
              activity = await request2(`workspace/activity?${query}`);
            } catch (error) {
              activity = { error: friendly(error) };
            }
            if (!active() || version !== chatGeneration) return;
            show2();
          })();
        } catch (error) {
          if (active() && version === chatGeneration) {
            syncChatCall(null, true);
            panel2.innerHTML = profilePlaceholder(true) + avisoExternoFicha() + `<p class="empty">${esc7(friendly(error))}</p>`;
            panel2.querySelector("#live-profile-close").onclick = () => cerrarFichaChat();
          }
        }
      }
      async function load(preserve = false) {
        if (preserve && listLoading) return false;
        const loadingVersion = generation + 1;
        if (!preserve) {
          clearVoice();
          listLoading = true;
          listFailed = false;
          const l = $("#live-list");
          if (l) delete l.dataset.painted;
        }
        try {
          return await loadInner(preserve);
        } finally {
          if (listLoading && active() && loadingVersion === generation) {
            listLoading = false;
            list();
          }
        }
      }
      async function loadInner(preserve = false) {
        const version = ++generation, connection = select.value;
        if (!preserve) {
          clearTimeout(pollTimer);
          chatNeedsRefresh = false;
          chatGeneration++;
          selected = null;
          tandas = 0;
          moreFailed = false;
          arrangeChat = null;
          conversations = [];
          hasMore = false;
          nextCursor = null;
          list();
          layout.classList.remove("chat-open", "contact-open");
          resizeChat();
          $("#live-messages").innerHTML = '<p class="empty" data-vacio="1">Selecciona una conversación para consultar su historial.</p>';
          feedback.textContent = "";
        }
        try {
          const path = `workspace/inbox?${inboxQuery()}`, termino = searchTerm;
          const vigente = () => version === generation && active() && connection === select.value && searchText($("#live-search").value) === termino;
          const data = termino ? await buscarEnVivo(() => request2(path), vigente, esperarBusqueda) : await request2(path);
          if (termino && !vigente()) return false;
          if (version !== generation || !active() || connection !== select.value) return false;
          const updated = selected ? data.items.find((c) => c.id === selected.id) : null;
          const changed = !!selected && (!messages.size || !!updated && [updated.lastMessageDate, updated.lastMessageBody, updated.unreadCount].join("|") !== [selected.lastMessageDate, selected.lastMessageBody, selected.unreadCount].join("|"));
          if (data.restricted === true && mineButton) {
            mineButton.hidden = true;
            if (filter === "mine") {
              filter = "all";
              container.querySelectorAll("[data-live-filter]").forEach((n) => {
                const on = n.dataset.liveFilter === "all";
                n.classList.toggle("active", on);
                n.setAttribute("aria-pressed", String(on));
              });
            }
          }
          if (updated) for (const field of ["lastMessageDate", "lastMessageBody", "unreadCount"]) selected[field] = updated[field];
          interval = Math.max(60, Number(data.syncIntervalSeconds) || 120);
          pause = Math.max(pause, Number(data.state?.request_not_before) || 0);
          conversations = data.items;
          if (selected && contactName(selected)) {
            for (const item of conversations) {
              if (item.contactId === selected.contactId && !contactName(item)) item.contactName = contactName(selected);
            }
          }
          limit.value = String([25, 50, 100].includes(Number(data.limit)) ? data.limit : 25); // 2.50.6 · con otra cifra el selector quedaba en blanco
          team = data.team && typeof data.team === "object" ? data.team : null;
          const showAdvisors = data.canFilterAdvisor === true && team;
          advisorFilter.parentElement.hidden = !showAdvisors;
          if (showAdvisors) {
            const people = Object.entries(team).sort((a, b) => a[1].localeCompare(b[1], "es"));
            const signature = JSON.stringify(people);
            if (signature !== advisorChoices) {
              advisorChoices = signature;
              advisorFilter.replaceChildren(new Option("Todos los asesores", ""), ...people.map(([id, name]) => new Option(name, id)));
              advisorFilter.value = advisor;
            }
          }
          if (data.reminders && typeof data.reminders === "object") {
            recordatorios.clear();
            for (const [id, r] of Object.entries(data.reminders)) recordatorios.set(id, r);
            if (selected) pintarRecordatorio(selected);
          }
          nextCursor = data.nextCursor || null;
          hasMore = data.hasMore === true && !!nextCursor;
          if (data.channels && Object.keys(data.channels).length) {
            channelNames = data.channels;
            paintChannelFilters();
          }
          list();
          const wanted = workspace.pendingConversation;
          let unavailable = null;
          if (wanted && !selected) {
            workspace.pendingConversation = null;
            let target = conversations.find((c) => c.id === wanted.id) || (wanted.contactId ? wanted : null);
            if (!target) {
              try {
                target = (await request2(`workspace/conversation?connectionId=${encodeURIComponent(connection)}&conversationId=${encodeURIComponent(wanted.id)}`)).conversation;
              } catch (error) {
                if (error.status === 404 && !wanted.tried) {
                  for (const other of workspace.connections.map((c) => String(c.id)).filter((id) => id !== String(connection))) {
                    try {
                      await request2(`workspace/conversation?connectionId=${encodeURIComponent(other)}&conversationId=${encodeURIComponent(wanted.id)}`);
                      workspace.pendingConversation = { id: wanted.id, explicit: true, tried: true };
                      workspace.select(other);
                      return false;
                    } catch {
                    }
                  }
                }
                unavailable = error.status === 404 ? "Esa conversación ya no está disponible en esta cuenta." : friendly(error);
              }
            }
            try {
              sessionStorage.removeItem("agora-open");
            } catch {
            }
            if (target && version === generation && active()) {
              if (!conversations.some((c) => c.id === target.id)) {
                conversations = [target, ...conversations];
                list();
              }
              open(conversations.find((c) => c.id === target.id) || target);
            }
          }
          publishUnread(data.unreadBadge);
          if (Number.isInteger(data.unreadConversations)) cuentas.unread = data.unreadConversations;
          if (filter === "waiting" && !searchTerm && !channelFilter && !advisor) cuentas.waiting = data.hasMore || !data.restricted ? Math.max(data.total, data.items.length) : data.items.length;
          pintarCuentas();
          const scope = [filter === "unread" ? "no leídas" : filter === "mine" ? "mías" : filter === "waiting" ? "sin respuesta" : null, channelNames[channelFilter], searchTerm ? `«${searchTerm}»` : null].filter(Boolean).join(" · ");
          feedback.textContent = data.items.length ? `${data.items.length} de ${data.total} conversaciones${scope ? " · " + scope : ""}${data.partial ? " · las más recientes" : ""}` : scope ? `Ninguna conversación con este filtro (${scope}).` : "Esta cuenta todavía no tiene conversaciones.";
          if (data.stale) feedback.textContent += data.reason === "paused" ? ` · Mostrando la última lista, de ${date(data.syncedAt)}.` : ` · Mostrando la última lista, de ${date(data.syncedAt)}; no se pudo leer la cuenta ahora.`;
          if (unavailable) feedback.textContent = unavailable;
          return changed;
        } catch (e) {
          if (e.status === 401) container.agoraLiveDispose();
          if (version === generation && active() && searchText($("#live-search").value) === searchTerm) {
            listFailed = true;
            feedback.textContent = friendly(e);
          }
          return false;
        }
      }
      advisorFilter.onchange = () => {
        advisor = advisorFilter.value;
        load();
      };
      $("#live-search").oninput = (event) => {
        clearTimeout(searchTimer);
        const value = searchText(event.target.value);
        searchTimer = setTimeout(() => {
          searchTerm = value;
          load();
        }, 450);
      };
      container.querySelectorAll("[data-live-filter]").forEach((b) => b.onclick = () => {
        if (filter === b.dataset.liveFilter) {
          if (!b.closest("#live-filtros")) return;
          container.querySelector('[data-live-filter="all"]').click(); // quitar «Solo con recordatorio» o «Solo las mías» vuelve a todas
          cerrarMenuCv($("#live-filtros"));
          return;
        }
        filter = b.dataset.liveFilter;
        if (b.closest("#live-filtros")) cerrarMenuCv($("#live-filtros"));
        workspace.filtroBandeja = filter; /* 2.50.1 · se recuerda en la sesión */
        pintarFiltro();
        load();
      });
      { const ordenSel = container.querySelector("#live-orden"); if (ordenSel) ordenSel.onchange = () => list(); }
      async function sync(automatic = false) {
        if (window.AGORA_NATIVE_BACKEND && !window.__DEMO__) { await load(true); if (!automatic) feedback.textContent="Datos locales actualizados. La sincronización externa no está habilitada."; schedule2(120); return; }
        if (syncBusy) return;
        syncBusy = true;
        clearTimeout(timer3);
        clearTimeout(chatTimer);
        const connection = select.value, requested = limit.value;
        limit.disabled = true;
        if (!automatic) feedback.textContent = "Actualizando conversaciones…";
        let changed = false;
        try {
          await request2(`workspace/sync?connectionId=${encodeURIComponent(connection)}&limit=${requested}`, "POST", me.csrf);
          if (active() && connection === select.value) changed = await load(true);
          say();
        } catch (e) {
          if (e.status === 401) {
            container.agoraLiveDispose();
            say("Inicia sesión para reanudar");
          } else {
            pause = Math.max(pause, Date.now() / 1e3 + (e.retryAfter || interval));
            if (active() && connection === select.value) changed = await load(true);
            if (active()) say(e.retryAfter ? "Actualizando…" : friendly(e));
          }
          if (!automatic && active()) feedback.textContent = friendly(e);
        } finally {
          syncBusy = false;
          limit.disabled = false;
          chatNeedsRefresh = chatNeedsRefresh || changed;
          if (canRefresh() && chatNeedsRefresh && selected && !messageBusy && pause <= Date.now() / 1e3 + 1) {
            const version = chatGeneration;
            chatTimer = setTimeout(() => {
              if (canRefresh() && version === chatGeneration && !messageBusy) page(false, true);
            }, 1200);
          }
          schedule2(Math.max(interval, pause - Date.now() / 1e3));
        }
      }
      limit.onchange = () => searchTerm ? load() : sync();
      await load();
      if (!conversations.length) sync(true);
      schedule2(interval);
      schedulePulse(2);
    } catch (e) {
      if (!active()) return;
      container.innerHTML = `<h2>Conversaciones</h2><p class="settings-notice">${esc7(friendly(e))} Inicia sesión con tu cuenta de equipo.</p><button id="live-login" class="primary">Iniciar sesión</button>`;
      container.querySelector("#live-login").onclick = () => document.querySelector("#connect").click();
    }
  }

  // agora/contacts.js
  var esc8 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var asList4 = (value) => Array.isArray(value) ? value : [];
  async function request3(path, method = "GET", body = null) {
    const csrf2 = method !== "GET" ? workspace.me?.csrf || "" : "";
    const r = await fetch((window.AGORA_API || "/api/") + path, { method, cache: "no-store", ...body !== null ? { body: JSON.stringify(body) } : {}, headers: { "Content-Type": "application/json", ...csrf2 ? { "X-CSRF-Token": csrf2 } : {} } });
    let data;
    try {
      data = await r.json();
    } catch {
      throw Object.assign(Error(`El servidor devolvió una respuesta no válida (HTTP ${r.status}).`), { status: r.status });
    }
    if (!r.ok) throw Object.assign(Error((data.error || "Error de conexión") + (data.retryAfter ? ` Espera ${data.retryAfter} segundos.` : "")), { status: r.status, code: data.code, retryAfter: Number(data.retryAfter || r.headers.get("Retry-After")) || 0 });
    return data;
  }
  var DETAILS = [["email", "Correo"], ["phone", "Teléfono"], ["companyName", "Empresa"], ["website", "Sitio web"], ["address", "Dirección"], ["country", "País"], ["timezone", "Zona horaria"], ["source", "Fuente"], ["dateOfBirth", "Fecha de nacimiento"], ["assignedName", "Responsable"]];
  async function renderContacts(container){
    /* Ágora Mobile 1.10.14 · nombres de este paquete */
    const esc=esc8,asList=asList4,request=request3;
    const instance=Symbol();container.agoraViewInstance=instance;
    const active=()=>container.agoraViewInstance===instance&&container.dataset.view==='contacts';
    const connection=workspace.current();
    if(!connection){container.innerHTML=`<p class="empty">${esc(workspace.noAccountText('contactos'))}</p>`;return}
    container.innerHTML=`<div class="records-layout" id="records-layout">
     <div class="records-list">
      <div class="live-toolbar"><label class="search"><span aria-hidden="true">⌕</span><input id="contact-search" type="search" placeholder="Buscar por nombre, correo o teléfono" aria-label="Buscar contactos"></label></div>
      <div class="agency-chips contact-since" role="group" aria-label="Entraron">${[['','Todos'],['hoy','Entraron hoy'],['7d','7 días'],['30d','30 días']].map(([k,t])=>`<button type="button" class="agency-chip-btn${(workspace.contactSince||'')===k?' is-active':''}" aria-pressed="${(workspace.contactSince||'')===k}" data-since="${k}">${t}</button>`).join('')}</div>
      <div class="contact-follow-filters" role="group" aria-label="Seguimiento">
        <button type="button" class="agency-chip-btn is-active" data-contact-filter="" aria-pressed="true">Todos los contactos</button>
        <button type="button" class="agency-chip-btn" data-contact-filter="mine" aria-pressed="false" hidden>Mis contactos</button>
        <button type="button" class="agency-chip-btn" data-contact-filter="unassigned" aria-pressed="false" hidden>Sin asignar</button>
        <button type="button" class="agency-chip-btn" data-contact-filter="reminder" aria-pressed="false">Con seguimiento</button>
      </div>
      <label class="contact-switch contact-extra-toggle"><span>Ver más datos</span><input id="contact-extra" type="checkbox" role="switch"><span class="switch-track" aria-hidden="true"></span></label>
      <p id="contact-feedback" class="live-feedback" role="status"></p>
      <div id="contact-results" role="list">${skeleton('list',7)}</div>
     </div>
     <section class="records-record" id="contact-record" aria-live="polite"><p class="empty">Elige una persona de la lista para ver y editar su ficha.</p></section>
    </div>`;
    const $=s=>container.querySelector(s);
    const layout=$('#records-layout');
    let timer=null,generation=0,selected=null,listScroll=0,followFilter="";
    const backButton = `<button type="button" class="btn contact-record-back" id="record-back">${window.AgoraHost?.icon("chevL") || ""}Volver</button>`;
    const reminderDate = new Intl.DateTimeFormat("es-VE", {day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});
    const reminderText = at => at && Number.isFinite(Date.parse(at)) ? reminderDate.format(new Date(at)) : "";

    function rows(items){
      return items.map(c=>`<button class="record-row${c.id===selected?' selected':''}" data-contact="${esc(c.id)}" role="listitem">
        ${contactAvatar(c, "olive", true)}
        <span class="record-row-text"><strong>${esc(c.name)}</strong><small>${esc(c.email||c.phone||'Sin datos de contacto')}</small>
          <span class="contact-row-extra">${c.email && c.phone ? `<small>Teléfono · ${esc(c.phone)}</small>` : ""}${c.companyName ? `<small>Empresa · ${esc(c.companyName)}</small>` : ""}<small>Responsable · ${esc(c.assignedName || (c.assignedTo ? "Equipo" : "Sin asignar"))}</small></span>
          ${asList(c.tags).length?`<span class="record-row-tags">${c.tags.slice(0,3).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</span>`:''}</span>
        <span class="contact-follow-cell"><span class="sr-only">Etapa </span>${c.stageName ? `<span class="contact-stage">${esc(c.stageName)}</span>` : "—"}</span>
        <span class="contact-follow-cell"><span class="sr-only">Próximo recordatorio </span>${esc(reminderText(c.reminderAt) || "—")}</span>
        <span class="contact-follow-cell"><span class="sr-only">Responsable </span>${esc(c.assignedName || (c.assignedTo ? "Equipo" : "Sin asignar"))}</span>
        <span class="contact-row-next" aria-hidden="true">${window.AgoraHost?.icon("chevR") || ""}</span>
      </button>`).join('');
    }

    const loadTags=()=>request(`workspace/tags?connectionId=${encodeURIComponent(connection)}`).then(r=>asList(r.items));
    let shown=[],page=1,phonePage=0,lastPaint=null;
    const phone=matchMedia("(max-width: 1000px)");
    const pageSize=8;
    const changePhone=()=>{
      if(!active())return;
      followFilter="";
      load(searchText($('#contact-search').value));
    };
    $('#contact-extra').onchange=e=>layout.classList.toggle('show-contact-extra',e.target.checked);
    const filters=[...container.querySelectorAll('[data-contact-filter]')];
    filters.forEach(button=>button.onclick=()=>{
      followFilter=button.dataset.contactFilter;
      if(lastPaint)paint(...lastPaint);
    });
    /* Agora New App 2.8.17: filtro «Entraron» (fecha de alta en la cuenta). Se recuerda mientras dure la sesión. */
    const SINCE_TXT={hoy:'hoy',['7d']:'en los últimos 7 días',['30d']:'en los últimos 30 días'};
    const describe=(data,search)=>{
      const since=workspace.contactSince||'';
      if(since){const n=data.total||0;if(!n)return search?`Nadie que coincida entró ${SINCE_TXT[since]}.`:`Nadie entró ${SINCE_TXT[since]}${data.restricted?' asignado a ti':''}.`;return `${n} contacto${n===1?'':'s'} entr${n===1?'ó':'aron'} ${SINCE_TXT[since]}${data.restricted?' (asignados a ti)':''}${shown.length<n?` · se muestran ${shown.length}, los más nuevos primero`:''}`;}
      if(!data.total)return search?'Ningún contacto coincide con esa búsqueda.':(data.restricted?'Todavía no tienes contactos asignados.':'Esta cuenta todavía no tiene contactos.');
      const n=data.total,word=`${n} contacto${n===1?'':'s'}`;
      if(data.restricted&&data.exact)return `${word} asignado${n===1?'':'s'} a ti${search?' que coinciden':''}${shown.length<n?` · se muestran ${shown.length}, los más recientes primero`:''}`;
      if(data.restricted)return `${word} tuyo${n===1?'':'s'} entre los más recientes de la cuenta`;
      return `${word}${data.partial?' · se muestran los más recientes':''}`;
    };
    function paint(data,search){
      const filterVisible = key => !key || key === "reminder" ||
        (key === "mine" ? !data.restricted && data.canFilterMine === true : data.canViewUnassigned === true);
      if(!filterVisible(followFilter))followFilter="";
      filters.forEach(button=>{
        const key=button.dataset.contactFilter;
        const current=key===followFilter;
        button.hidden=!filterVisible(key);
        button.classList.toggle('is-active',current);
        button.setAttribute('aria-pressed',String(current));
        if(!key)button.textContent=data.restricted?"Mis contactos":"Todos los contactos";
      });
      const visible=phone.matches || !followFilter?shown:shown.filter(c=>
        followFilter==="mine"?c.mine:followFilter==="unassigned"?!c.assignedTo:Boolean(c.reminderAt));
      const limits=data.seguimiento==="parcial"?" · Etapas de las oportunidades más recientes":data.seguimiento==="sin-etapas"?" · Etapas temporalmente no disponibles":"";
      $('#contact-feedback').textContent=(followFilter&&!phone.matches?`${visible.length} de ${shown.length} contactos cargados`:describe(data,search)) + (!phone.matches?limits:"");
      lastPaint=[data,search];
      const start=phonePage*pageSize, end=Math.min(start+pageSize,visible.length);
      const localNext=end<visible.length;
      const pages=phone.matches&&(shown.length>pageSize||data.hasMore)
        ? `<nav class="erp-mobile-pages" aria-label="Páginas de contactos"><button type="button" class="btn" id="contact-prev" ${phonePage?'':'disabled'}>Anterior</button><span>${shown.length?`${start+1}–${end}`:''}</span><button type="button" class="btn" id="contact-more" ${localNext||data.hasMore?'':'disabled'}>Siguiente</button></nav>`
        : !phone.matches&&data.hasMore?'<button type="button" class="live-more" id="contact-more">Ver más</button>':'';
      const head=visible.length?`<div class="contact-follow-heading" role="presentation"><span>Contacto</span><span>Etapa</span><span>Próximo recordatorio</span><span>Responsable</span></div>`:"";
      const empty=!visible.length&&followFilter?`<p class="empty">Ningún contacto cargado coincide con este filtro.</p>`:"";
      $('#contact-results').innerHTML=head+rows(phone.matches?visible.slice(start,end):visible)+empty+pages;
      loadContactAvatars($('#contact-results'));
      bindRows();
      const prev=$('#contact-prev'), more=$('#contact-more');
      if(prev)prev.onclick=()=>{phonePage--;paint(data,search);$('#contact-results').scrollIntoView({block:'start'})};
      if(more)more.onclick=()=>{
        if(phone.matches&&localNext){phonePage++;paint(data,search);$('#contact-results').scrollIntoView({block:'start'});return}
        more.disabled=true;more.textContent='Cargando…';load(search,page+1,phone.matches)
      };
    }
    async function load(search='',next=1,advance=false){
      const version=++generation;
      if(next===1){phonePage=0;lastPaint=null;$('#contact-feedback').textContent='';if(search||!$('#contact-results').children.length||$('#contact-results .sk-wrap'))$('#contact-results').innerHTML=skeleton('list',7);}
      try{
        const since=workspace.contactSince||'';let tz='UTC';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'}catch{}
        const path=`workspace/contacts?connectionId=${encodeURIComponent(connection)}${search?'&query='+encodeURIComponent(search):''}${next>1?'&page='+next:''}${since?'&since='+since+'&tz='+encodeURIComponent(tz):''}${phone.matches?'':'&seguimiento=1'}`;
        const vigente=()=>active()&&version===generation&&searchText($('#contact-search').value)===search;
        const data=search?await buscarEnVivo(()=>request(path),vigente,()=>{$('#contact-feedback').textContent='Buscando…'}):await request(path);
        if(search&&!vigente())return;
        if(!active()||version!==generation)return;
        const items=asList(data.items);
        if(next===1)shown=items;else{const seen=new Set(shown.map(c=>c.id));shown=shown.concat(items.filter(c=>!seen.has(c.id)));if(advance&&shown.length>(phonePage+1)*pageSize)phonePage++}
        page=next;
        paint(data,search);
        if(advance)$('#contact-results').scrollIntoView({block:'start'});
      }catch(error){
        if(!active()||version!==generation||searchText($('#contact-search').value)!==search)return;
        $('#contact-feedback').textContent=friendly(error);
        if(next===1)$('#contact-results').innerHTML='';
        else{const more=$('#contact-more');if(more){more.disabled=false;more.textContent=phone.matches?'Siguiente':'Ver más'}}
        if(error.status===401)window.dispatchEvent(new Event('agora:logout'));
      }
    }

    function bindRows(){
      container.querySelectorAll('[data-contact]').forEach(button=>button.onclick=()=>open(button.dataset.contact));
    }

    let record=null,editing=false,contactNotice='',tags={added:[],dropped:[]},ops=null,opsAviso='',notas=null,notasAviso='',notaBorrador='';
    const canWrite=()=>{const c=workspace.me?.user?.capabilities||{};return c.viewConversations!==false&&c.sendMessages!==false};

    async function closeRecord(){
      const panel=$('#contact-record');
      if(await closeFicha(layout,panel,'record-open')){
        panel.classList.remove('opening');
        window.scrollTo({top:listScroll,behavior:"instant"});
        container.querySelector(`[data-contact="${CSS.escape(selected)}"]`)?.focus({preventScroll:true});
      }
    }
    function bindRecordBack(){
      $('#record-back').onclick=closeRecord;
    }
    async function open(contactId){
      if(!layout.classList.contains('record-open'))listScroll=scrollY;
      selected=contactId;editing=false;record=null;contactNotice='';
      layout.classList.add('record-open');
      container.querySelectorAll('[data-contact]').forEach(b=>b.classList.toggle('selected',b.dataset.contact===contactId));
      const panel=$('#contact-record');panel.classList.remove('opening','ficha-closing');void panel.offsetWidth;panel.classList.add('opening');
      panel.innerHTML=backButton+'<p class="empty">Abriendo la ficha…</p>';
      bindRecordBack();
      window.scrollTo({top:0,behavior:"instant"});
      try{
        const data=await request(`workspace/record?connectionId=${encodeURIComponent(connection)}&contactId=${encodeURIComponent(contactId)}`);
        if(!active()||selected!==contactId)return;
        record=data;ops=null;opsAviso='';notas=null;notasAviso='';notaBorrador='';show();cargarOps(contactId).then(()=>cargarNotas(contactId));
      }catch(error){
        if(!active()||selected!==contactId)return;
        panel.innerHTML=backButton+`<p class="empty">${esc(friendly(error))}</p>`;
        bindRecordBack();
        if(error.status===401)window.dispatchEvent(new Event('agora:logout'));
      }
    }

    // Agora New App 2.42.0: oportunidades del contacto en su ficha, con la etapa a un toque (pedido del usuario).
    async function cargarOps(contactId,fresco=false){
      let resultado;
      try{resultado=await request(`workspace/opportunities?connectionId=${encodeURIComponent(connection)}&contactId=${encodeURIComponent(contactId)}${fresco?'&refresh=1':''}`)}
      catch(error){resultado=error.status===403?{oculto:true}:{error:friendly(error)}}
      if(!active()||selected!==contactId||!record)return;
      ops=resultado;
      if(!editing)pintarOps();
    }
    function opsHtml(){
      if(!ops)return '<span class="muted">Cargando oportunidades…</span>';
      if(ops.error)return `<span class="muted">${esc(ops.error)}</span>`;
      const items=asList(ops.items);
      if(!items.length)return `<span class="muted">${ops.restricted?'Sin oportunidades asignadas a ti.':'Este contacto no tiene oportunidades.'}</span>`;
      const ord=[...items].sort((a,b)=>(a.status==='open'?0:1)-(b.status==='open'?0:1));
      return ord.map(o=>{const filas=[['Embudo',o.pipelineName],['Etapa','·'],['Estado',o.statusLabel],['Valor',typeof o.monetaryValue==='number'&&o.monetaryValue?money(o.monetaryValue):null],['Responsable',o.assignedName]].filter(([,v])=>v);
        return `<div class="live-opportunity"><h3>${esc(o.name||'Oportunidad sin nombre')}</h3>${filas.map(([l,v])=>l==='Etapa'?filaEtapa(o,ops.canEdit===true,esc):`<div><span>${esc(l)}</span><strong>${esc(v)}</strong></div>`).join('')}</div>`}).join('')
        +(ops.partial?'<span class="muted">Se muestran las oportunidades más recientes de este contacto.</span>':'')
        +(opsAviso?`<p class="live-feedback">${esc(opsAviso)}</p>`:'');
    }
    function pintarOps(){
      const caja=$('#record-ops');if(!caja)return;
      if(ops?.oculto){caja.closest('.record-ops-sec')?.remove();return}
      const row=shown.find(item=>item.id===selected);
      if(row&&lastPaint&&ops&&!ops.error){
        const stage=ops.active?.status==='open'?(ops.active.stageName||'Oportunidad abierta'):null;
        if(row.stageName!==stage){row.stageName=stage;paint(...lastPaint)}
      }
      caja.innerHTML=opsHtml();
      bindEtapaRapida(caja,{items:asList(ops?.items),
        guardar:(id,body)=>request(`workspace/opportunity/edit?connectionId=${encodeURIComponent(connection)}&opportunityId=${encodeURIComponent(id)}`,'POST',body),
        alGuardar:()=>{opsAviso='Etapa cambiada.';pintarOps()}});
    }

    // Agora New App 2.43.0: observaciones (notas) del contacto en su ficha, para leerlas y agregar una nueva (pedido del usuario).
    async function cargarNotas(contactId,fresco=false){
      try{notas=await request(`workspace/activity?connectionId=${encodeURIComponent(connection)}&contactId=${encodeURIComponent(contactId)}${fresco?'&refresh=1':''}`)}
      catch(error){notas=error.status===403?{oculto:true}:{error:friendly(error)}}
      if(!active()||selected!==contactId||!record||editing)return;
      pintarNotas();
    }
    function notasHtml(){
      if(!notas)return '<span class="muted">Cargando observaciones…</span>';
      if(notas.error)return `<span class="muted">${esc(notas.error)}</span>${notasAviso?`<p class="ficha-feedback" data-state="success" role="status">${esc(notasAviso)}</p>`:''}`;
      const lista=asList(notas.notes);
      const fecha=v=>{const d=new Date(v);return isNaN(d)?'':d.toLocaleString('es',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})};
      const form=notas.canEdit===true?`<form class="rec-nota" id="record-nota-form"><label class="sr-only" for="record-nota">Nueva observación</label><textarea id="record-nota" maxlength="5000" rows="3" placeholder="Escribe una observación sobre este contacto…">${esc(notaBorrador)}</textarea><div class="rec-nota-pie"><span class="muted" id="record-nota-cuenta"></span><button class="primary" id="record-nota-guardar" type="submit">Guardar observación</button></div><p class="ficha-feedback" data-state="success" id="record-nota-status" role="status">${esc(notasAviso)}</p></form>`:'';
      const items=lista.length?lista.map(n=>`<div class="live-note"><p>${esc(n.body)}</p><small>${esc([fecha(n.dateAdded),n.authorName].filter(Boolean).join(' · '))}</small></div>`).join(''):'<span class="muted">Sin observaciones para este contacto.</span>';
      return form+`<div class="live-notes">${items}</div>`;
    }
    function pintarNotas(){
      const caja=$('#record-notas');if(!caja)return;
      if(notas?.oculto){caja.closest('.record-notas-sec')?.remove();return}
      caja.innerHTML=notasHtml();
      const form=caja.querySelector('#record-nota-form');if(!form)return;
      const area=form.querySelector('#record-nota'),cuenta=form.querySelector('#record-nota-cuenta'),boton=form.querySelector('#record-nota-guardar');
      const contar=()=>{notaBorrador=area.value;const n=area.value.trim().length;cuenta.textContent=n>4500?`${n} de 5.000`:'';boton.disabled=!n};contar();
      area.oninput=contar;
      form.onsubmit=async e=>{
        e.preventDefault();const texto=area.value.trim();if(!texto||boton.disabled)return;const id=selected;
        const st=form.querySelector('#record-nota-status');boton.disabled=true;area.disabled=true;saveFeedback(st,'Guardando observación…');
        const body={body:texto,requestId:crypto.randomUUID().replace(/-/g,'')};
        const enviar=()=>request(`workspace/activity/note?connectionId=${encodeURIComponent(connection)}&contactId=${encodeURIComponent(id)}`,'POST',body);
        try{
          try{await enviar()}catch(error){const espera=Number(error.retryAfter)||0;if(error.status!==429||espera<1||espera>20)throw error;st.textContent="Enviando…";await new Promise(r=>setTimeout(r,espera*1e3+300));await enviar()}
          if(!active()||selected!==id)return;
          notaBorrador='';notasAviso='Observación guardada.';saveFeedback(st,notasAviso,'success');fichaToast(notasAviso);await cargarNotas(id,true);
        }catch(error){
          if(!active()||selected!==id)return;
          saveFeedback(st,friendly(error),'error');boton.disabled=false;area.disabled=false;
          if(error.status===401)window.dispatchEvent(new Event('agora:logout'));
        }
      };
    }

    function show(){
      const panel=$('#contact-record');
      const contact=record.contact;
      if(editing){
        if(panel.querySelector('#live-contact-form'))return;
        panel.innerHTML=contactForm(contact,asList(record.fields),asList(record.assignees));
        tags=bindTagEditor(panel,contact,loadTags);
        bindEditorExtras(panel,contact,tags,()=>{editing=false;show();animateFichaContent(panel,'#record-edit')});
        const id=selected, query=`connectionId=${encodeURIComponent(connection)}&contactId=${encodeURIComponent(id)}`;
        bindContactSave(panel.querySelector('#live-contact-form'), contact, tags,
          payload=>request(`workspace/record?${query}`,'POST',payload),
          ()=>request(`workspace/record?${query}&refresh=1`),
          (fresh,notice)=>{
            if(!active()||selected!==id)return;
            record={...record,...fresh};contactNotice=notice;editing=false;show();
            animateFichaContent(panel,'#record-edit');
            load(searchText($('#contact-search').value));
          },friendly,record.fields,record.assignees);
        return;
      }
      const details=DETAILS.map(([key,label])=>contact[key]?`<div><span>${esc(label)}</span><strong>${esc(contact[key])}</strong></div>`:'').join('')
        ||'<div><span>Sin datos</span><strong>Esta ficha está vacía.</strong></div>';
      const filled=asList(contact.customFields).filter(field=>field.value!==''&&field.value!==null&&field.value!==undefined);
      const custom=filled.length?groupByFolder(filled,asList(record.fields)).map(g=>`<div class="folder-title">${esc(g.title)}</div>`+g.items
        .map(field=>`<div><span>${esc(field.name||asList(record.fields).find(d=>d.id===field.id)?.name||'Campo personalizado')}</span><strong>${esc(Array.isArray(field.values)&&field.values.length?field.values.join(', '):field.value)}</strong></div>`).join('')).join('')
        :'<span class="muted">Sin campos con valor</span>'; // Agora New App 2.24.0: sin repetir el título
      panel.innerHTML=`<header class="record-header">
        ${backButton}
        ${contactAvatar(contact, "olive")}
        <div><h2>${esc(contact.name)}</h2><p>${esc(contact.email||contact.phone||'Sin datos de contacto')}</p></div>
        <div class="record-actions">${contactCallLink(contact)}${contactVideoButton()}${canWrite()?'<button class="primary" id="record-message">Enviar mensaje</button>':''}${canWrite()&&window.agoraGanar?'<button class="secondary" id="record-win">¿Venta ganada?</button>':''}${record.canEdit?'<button class="secondary" id="record-edit">Editar ficha</button>':''}</div>
       </header>
       <p id="record-save-status" role="status"></p>
       ${contact.dnd?'<p class="record-flag">Marcado como no contactar.</p>':''}
       <div class="record-columns">
        <div><div class="section-label">Datos</div><div class="live-profile-details">${details}</div></div>
        <div><div class="section-label">Campos personalizados</div><div class="live-profile-fields">${custom}</div>
         <div class="section-label">Etiquetas</div><div class="live-profile-tags">${asList(contact.tags).length?contact.tags.map(t=>`<span class="tag">${esc(t)}</span>`).join(''):'<span class="muted">Sin etiquetas</span>'}</div></div>
       </div>
       <div class="record-ops-sec"><div class="section-label">Oportunidades</div><div class="live-profile-opportunities" id="record-ops">${opsHtml()}</div></div>
       <div class="record-notas-sec"><div class="section-label">Observaciones</div><div id="record-notas">${notasHtml()}</div></div>
       <p id="record-status" class="live-feedback" role="status"></p>`;
      loadContactAvatars(panel);
      saveFeedback(panel.querySelector('#record-save-status'),contactNotice,'success');
      pintarOps();pintarNotas();
      bindRecordBack();
      const edit=panel.querySelector('#record-edit');
      if(edit)edit.onclick=()=>{contactNotice='';editing=true;show();animateFichaContent(panel,'#live-edit-cancel')};
      // Agora New App 2.12.13: «¿Venta ganada?» también en la ficha del contacto (mismo paso que la Bandeja).
      const win=panel.querySelector('#record-win');
      if(win)win.onclick=()=>window.agoraGanar({connection,contactId:selected,nombre:contact.name});
      const write=panel.querySelector('#record-message');
      if(write)write.onclick=async()=>{
        write.disabled=true;const status=panel.querySelector('#record-status');status.textContent='Abriendo la conversación…';
        try{
          const {conversation}=await request(`workspace/contact-conversation?connectionId=${encodeURIComponent(connection)}`,'POST',{contactId:selected});
          if(!active())return;
          // La bandeja la abre al cargar, aunque no esté entre las últimas.
          window.dispatchEvent(new CustomEvent('agora:open-conversation',{detail:conversation}));
        }catch(error){status.textContent=friendly(error);write.disabled=false}
      };
    }

    // The term is only sent once typing settles, so a search costs one read.
    $('#contact-search').oninput=e=>{clearTimeout(timer);const value=searchText(e.target.value);timer=setTimeout(()=>load(value),450)};
    container.querySelectorAll('[data-since]').forEach(b=>b.onclick=()=>{workspace.contactSince=b.dataset.since||null;container.querySelectorAll('[data-since]').forEach(n=>{const on=n===b;n.classList.toggle('is-active',on);n.setAttribute('aria-pressed',String(on))});load(searchText($('#contact-search').value))});
    phone.addEventListener('change',changePhone);
    container.agoraLiveDispose=()=>{clearTimeout(timer);phone.removeEventListener('change',changePhone);container.agoraViewInstance=null};
    await load();
    // Agora New App 2.46.59 · al entrar por /contactos/<id> en una pestaña nueva la pantalla se monta dos veces: si esta se descarta enseguida, devuelve la ficha pendiente a la siguiente.
    if(workspace.pendingContact&&active()){const id=workspace.pendingContact,desde=Date.now(),soltar=container.agoraLiveDispose;workspace.pendingContact=null;container.agoraLiveDispose=()=>{soltar();if(Date.now()-desde<4000&&!workspace.pendingContact)workspace.pendingContact=id};open(id)}
  }

  // agora/won.js
  var esc9 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var MONTHS2 = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var pad = (n) => String(n).padStart(2, "0");
  var monthOptions2 = (selected, count = 24) => {
    const now = /* @__PURE__ */ new Date(), seen = [];
    for (let i = 0; i < count; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      seen.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
    }
    if (selected && !seen.includes(selected)) seen.push(selected);
    return seen.map((v) => {
      const [y, m] = v.split("-");
      const t = MONTHS2[Number(m) - 1];
      return `<option value="${v}"${v === selected ? " selected" : ""}>${t[0].toUpperCase() + t.slice(1)} ${y}</option>`;
    }).join("");
  };
  var dateLabel = (v) => {
    const d = v ? new Date(v) : null;
    return d && !Number.isNaN(d.getTime()) ? new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short" }).format(d) : "";
  };
  async function request4(path, method = "GET", body = null) {
    const r = await fetch((window.AGORA_API || "/api/") + path, { method, cache: "no-store", headers: { "Content-Type": "application/json", ...workspace.me?.csrf && method !== "GET" ? { "X-CSRF-Token": workspace.me.csrf } : {} }, ...body ? { body: JSON.stringify(body) } : {} });
    let data;
    try {
      data = await r.json();
    } catch {
      throw Object.assign(Error(`El servidor devolvió una respuesta no válida (HTTP ${r.status}).`), { status: r.status });
    }
    if (!r.ok) throw Object.assign(Error((data.error || "Error de conexión") + (data.retryAfter ? ` Espera ${data.retryAfter} segundos.` : "")), { status: r.status, code: data.code });
    return data;
  }
  async function renderWon(pane, active = () => true) {
    const connection = workspace.current(), now = new Date(), pageSize = 8;
    let period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    let seller = "", data = null, generation = 0, page = 0;
    pane.innerHTML = `<section class="won-dashboard" aria-label="Ventas ganadas">
      <div class="won-toolbar"><label>Mes<select id="won-month">${monthOptions2(period)}</select></label><label id="won-seller-box" hidden>Vendedor<select id="won-seller"><option value="">Todos</option></select></label></div>
      <div id="won-summary"></div>
      <section class="won-results" aria-labelledby="won-list-title">
        <h2 id="won-list-title" tabindex="-1">Detalle de ventas</h2>
        <div id="won-list"></div>
        <nav class="won-pages" aria-label="Páginas de ventas" hidden></nav>
      </section>
    </section>`;
    const dashboard = pane.querySelector(".won-dashboard");
    const current = () => active() && dashboard.isConnected;
    const $ = (s) => dashboard.querySelector(s);
    async function load({filterChanged = false} = {}) {
      const mine = ++generation;
      if (filterChanged) {
        $("#won-summary").replaceChildren();
        $(".won-pages").hidden = true;
        $("#won-list").innerHTML = skeleton("list", 3);
      }
      try {
        const d = await request4(`workspace/won?connectionId=${encodeURIComponent(connection)}&period=${period}${seller ? "&seller=" + encodeURIComponent(seller) : ""}`);
        if (!current() || mine !== generation) return;
        data = d;
        paint();
      } catch (error) {
        if (!current() || mine !== generation) return;
        $("#won-summary").replaceChildren();
        $(".won-pages").hidden = true;
        $("#won-list").innerHTML = `<p class="won-state" role="status">${esc9(friendly(error))}</p><button type="button" class="btn" data-won-retry>Volver a cargar</button>`;
        $("[data-won-retry]").onclick = () => load({filterChanged: true});
      }
    }
    function paint() {
      const t = data.totals;
      const note = data.items.length < t.count ? `Se muestran ${number(data.items.length)} de ${number(t.count)} ventas.` :
        data.partial ? "Pueden faltar algunas de las ventas más antiguas de este período." : "";
      $("#won-summary").innerHTML = `<dl class="won-stats">
        <div class="won-stat won-stat-total"><dt>Monto vendido</dt><dd>${esc9(money(t.sum) || "—")}</dd></div>
        <div class="won-stat"><dt>Ventas ganadas</dt><dd>${number(t.count)}</dd></div>
        <div class="won-stat${t.missing ? " won-stat-pending" : ""}"><dt>Sin monto</dt><dd>${number(t.missing)}</dd></div>
      </dl>${note ? `<p class="won-note">${note}</p>` : ""}`;
      const box = $("#won-seller-box");
      box.hidden = !data.canSeeAll || !data.bySeller.length;
      if (!box.hidden) {
        $("#won-seller").innerHTML = '<option value="">Todos</option>' + data.bySeller.map((b) => `<option value="${esc9(b.id ?? "none")}"${seller === (b.id ?? "none") ? " selected" : ""}>${esc9(b.name)} · ${b.count}${b.missing ? ` (${b.missing} sin monto)` : ""}</option>`).join("");
      }
      paintPage();
    }
    function paintPage() {
      const pages = Math.ceil(data.items.length / pageSize);
      page = Math.min(page, Math.max(0, pages - 1));
      const rows = data.items.slice(page * pageSize, (page + 1) * pageSize).map(item => {
        const title = item.name || "Venta ganada";
        const contact = item.contactName;
        const clean = value => String(value).trim().toLocaleLowerCase("es");
        const showContact = contact && clean(contact) !== clean(title) && clean(contact) !== clean(title.replace(/^Venta\s*[·:–-]\s*/i, ""));
        const assignee = item.assignedName || (item.assignedTo ? "" : "Sin responsable");
        const date = dateLabel(item.wonAt);
        return `<article class="won-sale${item.missing ? " won-sale-pending" : ""}" data-won-id="${esc9(item.id)}">
          <div class="won-sale-info">
            <h3>${esc9(title)}</h3>
            ${showContact ? `<p class="won-sale-contact">${esc9(contact)}</p>` : ""}
            <div class="won-sale-meta">${assignee ? `<span>${esc9(assignee)}</span>` : ""}${date ? `<span>${esc9(date)}</span>` : ""}</div>
          </div>
          ${item.missing ? '<span class="won-sale-badge">Sin monto</span>' : `<strong class="won-sale-amount">${esc9(money(item.value) || "—")}</strong>`}
          ${item.missing && data.canEdit ? `<form class="won-sale-form" data-won-form="${esc9(item.id)}">
            <label for="wv-${esc9(item.id)}">Monto <span>(${symbol()})</span></label>
            <div><input id="wv-${esc9(item.id)}" type="number" inputmode="decimal" min="0.01" step="0.01" required placeholder="0,00" autocomplete="off"><button type="submit" class="btn btn-cta">Guardar</button></div>
            <p class="won-inline-status" role="status"></p>
          </form>` : ""}
        </article>`;
      }).join("");
      $("#won-list").innerHTML = rows || '<p class="won-state">No hay ventas ganadas para estos filtros.</p>';
      const nav = $(".won-pages");
      nav.hidden = pages <= 1;
      nav.innerHTML = pages > 1 ? `<button class="btn" type="button" data-won-page="-1"${page === 0 ? " disabled" : ""}>Anterior</button><span aria-live="polite">${page + 1} de ${pages}</span><button class="btn" type="button" data-won-page="1"${page + 1 === pages ? " disabled" : ""}>Siguiente</button>` : "";
      nav.querySelectorAll("[data-won-page]").forEach(button => button.onclick = () => {
        page += Number(button.dataset.wonPage);
        paintPage();
        $("#won-list-title").focus();
        $("#won-list-title").scrollIntoView({block: "nearest"});
      });
      dashboard.querySelectorAll("[data-won-form]").forEach(form => form.onsubmit = event => save(event, form));
    }
    async function save(event, form) {
      event.preventDefault();
      const id = form.dataset.wonForm, input = form.querySelector("input"), button = form.querySelector("button");
      const status = form.querySelector(".won-inline-status"), value = input.valueAsNumber;
      const savedPeriod = period, savedSeller = seller;
      if (button.disabled || !input.reportValidity() || !(value > 0)) return;
      button.disabled = true;
      input.disabled = true;
      status.dataset.state = "pending";
      status.textContent = "Guardando monto…";
      try {
        await request4(`workspace/opportunity/edit?connectionId=${encodeURIComponent(connection)}&opportunityId=${encodeURIComponent(id)}`, "POST", {monetaryValue: value, requestId: crypto.randomUUID().replace(/-/g, "")});
      } catch (error) {
        button.disabled = false;
        input.disabled = false;
        status.dataset.state = "error";
        status.textContent = friendly(error);
        return;
      }
      window.dispatchEvent(new Event("agora:opportunity-edited"));
      if (!current()) return;
      window.dispatchEvent(new CustomEvent("agora:toast", {detail: "Monto guardado."}));
      if (period === savedPeriod && seller === savedSeller) await load();
    }
    $("#won-month").onchange = e => {
      period = e.target.value;
      page = 0;
      load({filterChanged: true});
    };
    $("#won-seller").onchange = e => {
      seller = e.target.value;
      page = 0;
      load({filterChanged: true});
    };
    await load({filterChanged: true});
  }

  // agora/board.js
  var esc10 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var amount = (value) => typeof value === "number" && isFinite(value) ? money(value) : null;
  var asList5 = (value) => Array.isArray(value) ? value : [];
  async function request5(path, method = "GET", csrf2 = "", body = null) {
    const r = await fetch((window.AGORA_API || "/api/") + path, { method, cache: "no-store", ...body !== null ? { body: JSON.stringify(body) } : {}, headers: { "Content-Type": "application/json", ...csrf2 ? { "X-CSRF-Token": csrf2 } : {} } });
    let data;
    try {
      data = await r.json();
    } catch {
      throw Object.assign(Error(`El servidor devolvió una respuesta no válida (HTTP ${r.status}).`), { status: r.status });
    }
    if (!r.ok) throw Object.assign(Error((data.error || "Error de conexión") + (data.retryAfter ? ` Espera ${data.retryAfter} segundos.` : "")), { status: r.status, code: data.code });
    return data;
  }
  async function renderFunnels(container){
    /* Ágora Mobile 1.10.14 · nombres de este paquete */
    const esc=esc10,asList=asList5,request=request5;
    const norm=t=>String(t??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
    const instance=Symbol();container.agoraViewInstance=instance;
    const active=()=>container.agoraViewInstance===instance&&container.dataset.view==='board';
    const connection=workspace.current();
    if(!connection){container.innerHTML=`<p class="empty">${esc(workspace.noAccountText('oportunidades'))}</p>`;return}
    container.innerHTML=skeleton('cards',6);
    let generation=0,pipeline='',csrf='',board=null,directory=null,editing=null,notice='';

    try{csrf=(await request('me')).csrf||''}catch{}

    // Filtros y búsqueda de esta pantalla (sólo en el navegador, sobre las oportunidades ya cargadas).
    const ui={q:'',who:'',stage:'',collapsed:new Set(),pages:new Map(),move:null,preset:null};
    // 2.50.15 · Pipeline de 8 etapas: solo si el tablero lo trae (módulo encendido).
    const et8=()=>board?.etapas8&&window.AgoraEtapas||null;const resumen8=document.createElement('section');resumen8.className='et8-resumen';
    const digits=t=>String(t??'').replace(/\D/g,'');
    /** Nombre, correo o teléfono: sin importar mayúsculas, acentos ni cómo esté escrito el número. */
    const matches=(item,q)=>{
      const text=norm(q);if(!text)return true;
      if(norm([item.name,item.contactName,item.contactEmail,item.assignedName].join(' ')).includes(text))return true;
      const d=digits(q);return d.length>=5&&digits(item.contactPhone).includes(d.replace(/^0+/,''));
    };
    const visibleItems=stage=>asList(stage.items).filter(item=>matches(item,ui.q)&&(!ui.who||(ui.who==='none'?!item.assignedName:item.assignedName===ui.who)));
    const ICONS={chat:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>',person:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4"/></svg>',move:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',chevron:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'};
    function card(item,canEdit,stages){
      const sub=[item.contactName&&norm(item.contactName)!==norm(item.name)?item.contactName:null,item.assignedName].filter(Boolean);
      const stageMenu=ui.move===item.id?`<div class="board-move" role="menu" aria-label="Mover a">${stages.filter(st=>st.id&&st.id!==item.pipelineStageId).map(st=>`<button type="button" role="menuitem" data-move-to="${esc(st.id)}" data-opp="${esc(item.id)}">${esc(st.name)}</button>`).join('')||'<span class="muted">No hay otra etapa.</span>'}</div>`:'';
      return `<article class="board-card2"${canEdit?` data-edit-opportunity="${esc(item.id)}" tabindex="0" role="button" aria-label="Editar ${esc(item.name)}"`:''}${canEdit&&et8()?` draggable="true" data-et8-mueve="${esc(item.id)}"`:''}>
        <div class="board-card2-top"><h3>${esc(item.name)}</h3>${amount(item.monetaryValue)?`<strong>${esc(amount(item.monetaryValue))}</strong>`:''}</div>
        ${sub.length?`<p class="board-card2-sub">${sub.map(esc).join(' · ')}</p>`:''}${et8()?.tarjeta(item)??''}
        <div class="board-card2-acts">
         ${item.contactId?`<button type="button" class="board-ic" data-open-chat="${esc(item.contactId)}" aria-label="Abrir la conversación">${ICONS.chat}<span>Conversación</span></button><button type="button" class="board-ic" data-open-contact="${esc(item.contactId)}" aria-label="Abrir la ficha del contacto">${ICONS.person}<span>Ficha</span></button>`:''}
         ${canEdit&&item.pipelineStageId?`<button type="button" class="board-ic" data-move="${esc(item.id)}" aria-haspopup="menu" aria-expanded="${ui.move===item.id}" aria-label="Mover a otra etapa">${ICONS.move}<span>Mover a…</span></button>`:''}
        </div>${stageMenu}</article>`;
    }

    function show(){
      const data=board;
      const note=data.total
        ? `${data.total} oportunidad${data.total===1?'':'es'} abierta${data.total===1?'':'s'}${data.restricted?' asignadas a ti':''}${data.partial?' · las más recientes':''}`
        : (data.restricted?'No tienes oportunidades abiertas asignadas en este embudo.':'Este embudo no tiene oportunidades abiertas.');
      const canEdit=data.canEdit===true;
      const cards=asList(data.stages).flatMap(stage=>asList(stage.items));
      const panel=editing
        ? `<section class="board-editor">${directory
            ? opportunityForm({pipelines:directory.pipelines,assignees:directory.assignees,opportunity:cards.find(item=>item.id===editing)||null})
            : '<span class="muted">Cargando embudos…</span>'}</section>`
        : '';
      const allItems=cards;
      const who=[...new Set(allItems.map(i=>i.assignedName).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
      const hasUnassigned=allItems.some(i=>!i.assignedName);
      const filtered=ui.q||ui.who;
      const counted=data.stages.map(stage=>({stage,items:visibleItems(stage)}));
      // «Etapa»: todas, o sólo la elegida.
      if(ui.stage&&!counted.some(x=>String(x.stage.id??'none')===ui.stage))ui.stage='';
      const shown=ui.stage?counted.filter(x=>String(x.stage.id??'none')===ui.stage):counted;
      const shownTotal=counted.reduce((n,x)=>n+x.items.length,0);
      const whoOptions=who.length+(hasUnassigned&&who.length?1:0)>1;
      const phone=matchMedia("(max-width: 600px)").matches;
      const lane=(items,key)=>{
        const size=8, total=Math.max(1,Math.ceil(items.length/size)), page=Math.min(ui.pages.get(key)||0,total-1);
        ui.pages.set(key,page);
        const start=page*size, end=Math.min(start+size,items.length);
        const subset=phone?items.slice(start,end):items;
        const pager=phone&&total>1?`<nav class="erp-mobile-pages" aria-label="Páginas de esta etapa"><button type="button" class="btn" data-lane-step="-1" data-lane="${esc(key)}" ${page?'':'disabled'}>Anterior</button><span>${start+1}–${end} de ${items.length}</span><button type="button" class="btn" data-lane-step="1" data-lane="${esc(key)}" ${page+1<total?'':'disabled'}>Siguiente</button></nav>`:'';
        return subset.map(item=>card(item,canEdit,data.stages)).join('')+pager;
      };
      container.innerHTML=`<div class="live-toolbar board-selects"><label>Embudo<select id="board-pipeline">${data.pipelines.map(p=>`<option value="${esc(p.id)}"${p.id===data.pipelineId?' selected':''}>${esc(p.name)}</option>`).join('')}</select></label>
        ${whoOptions?`<label>Responsable<select id="board-who"><option value="">Todos</option>${who.map(n=>`<option value="${esc(n)}"${ui.who===n?' selected':''}>${esc(n)}</option>`).join('')}${hasUnassigned?`<option value="none"${ui.who==='none'?' selected':''}>Sin responsable</option>`:''}</select></label>`:''}
        <label>Etapa<select id="board-stage"><option value="">Todas las etapas · ${shownTotal}</option>${counted.map(({stage,items})=>{const k=String(stage.id??'none');return `<option value="${esc(k)}"${ui.stage===k?' selected':''}>${esc(stage.name)} · ${items.length}</option>`}).join('')}</select></label></div>
       <div class="board-tools"><label class="search board-search"><span aria-hidden="true">⌕</span><input id="board-search" type="search" inputmode="search" autocomplete="off" placeholder="Buscar por nombre, teléfono o correo" value="${esc(ui.q)}" aria-label="Buscar oportunidades"></label>
        ${filtered||ui.stage?'<button type="button" class="board-clear" id="board-clear">Quitar filtros</button>':''}</div>
       <p class="live-feedback" role="status">${esc(filtered?`${shownTotal} de ${allItems.length} oportunidades`:note)}${notice?' · '+esc(notice):''}</p>${et8()?.acciones(data.etapas8)??''}${panel}
       <div class="kanban">${shown.map(({stage,items})=>{const key=String(stage.id??'none'),closed=ui.collapsed.has(key)&&!ui.stage;return `<section class="board-column${closed?' collapsed':''}" id="stage-${esc(key)}"${canEdit&&stage.id&&et8()?` data-et8-etapa="${esc(stage.id)}"`:''}><button type="button" class="board-stage-h" data-toggle="${esc(key)}" aria-expanded="${!closed}"><span class="board-stage-name">${esc(stage.name)}</span><span class="board-stage-meta">${items.length}${filtered?'':` · ${esc(amount(stage.value)??'0')}`}</span>${ICONS.chevron}</button><div class="board-stage-body">${lane(items,key)||`<p class="board-empty">${filtered?'Nada coincide':'Sin oportunidades'}</p>`}</div></section>`}).join('')}</div>`;
      const rerender=()=>{const at=container.querySelector('#board-search')===document.activeElement;show();if(at){const i=container.querySelector('#board-search');i.focus();i.setSelectionRange(i.value.length,i.value.length)}};
      let searchTimer=null;
      container.querySelector('#board-search').oninput=e=>{clearTimeout(searchTimer);const v=e.target.value;searchTimer=setTimeout(()=>{ui.q=v;ui.pages.clear();rerender()},180)};
      const whoSelect=container.querySelector('#board-who');if(whoSelect)whoSelect.onchange=e=>{ui.who=e.target.value;ui.pages.clear();show()};
      container.querySelector('#board-stage').onchange=e=>{ui.stage=e.target.value;show()};
      const clear=container.querySelector('#board-clear');if(clear)clear.onclick=()=>{ui.q='';ui.who='';ui.stage='';ui.pages.clear();show()};
      container.querySelectorAll('[data-lane-step]').forEach(b=>b.onclick=()=>{
        const key=b.dataset.lane;ui.pages.set(key,(ui.pages.get(key)||0)+Number(b.dataset.laneStep));ui.move=null;show();
        container.querySelector(`#stage-${CSS.escape(key)}`)?.scrollIntoView({block:'start'});
      });
      container.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>{const k=b.dataset.toggle;ui.collapsed.has(k)?ui.collapsed.delete(k):ui.collapsed.add(k);show()});
      container.querySelectorAll('[data-edit-opportunity]').forEach(el=>{
        const open=()=>edit(el.dataset.editOpportunity);
        el.onclick=e=>{if(e.target.closest('button,a,.board-move'))return;open()};
        el.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target===el){e.preventDefault();open()}};
      });
      container.querySelectorAll('[data-move]').forEach(b=>b.onclick=e=>{e.stopPropagation();ui.move=ui.move===b.dataset.move?null:b.dataset.move;show()});
      container.querySelectorAll('[data-move-to]').forEach(b=>b.onclick=e=>{e.stopPropagation();move(b.dataset.opp,b.dataset.moveTo)});
      container.querySelectorAll('[data-open-chat]').forEach(b=>b.onclick=e=>{e.stopPropagation();openChat(b.dataset.openChat,b)});
      container.querySelectorAll('[data-open-contact]').forEach(b=>b.onclick=e=>{e.stopPropagation();workspace.pendingContact=b.dataset.openContact;window.dispatchEvent(new CustomEvent('agora:goto',{detail:{view:'contacts'}}))});
      container.querySelector('#board-pipeline').onchange=e=>load(e.target.value);
      if(et8()){
        if(data.etapas8.ubicadas)container.append(resumen8);
        et8().conectar(container,data.pipelineId,id=>load(id));
        if(canEdit)et8().arrastrar(container,(id,etapa)=>{if(cards.find(i=>i.id===id)?.pipelineStageId!==etapa)move(id,etapa)});
      }
      const form=container.querySelector('.opportunity-form');
      if(form){
        if(directory)bindPipelineChoice(form,directory.pipelines);
        if(directory)et8()?.extender(form,cards.find(i=>i.id===editing)||null,ui.preset?.id===editing?ui.preset:null);
        form.querySelector('[data-cancel]').onclick=()=>{editing=null;ui.preset=null;notice='';show()};
        form.onsubmit=event=>{event.preventDefault();save(form)};
        form.scrollIntoView({block:'nearest'});
      }
    }

    // Moving a card, changing its value, its status or who answers for it all go
    // through the same form, because the account writes them together.
    async function edit(id){
      editing=id;notice='';show();
      if(!directory){
        try{directory=await request(`workspace/pipelines?connectionId=${encodeURIComponent(connection)}`)}
        catch(error){editing=null;notice=friendly(error)}
        if(!active())return;
        show();
      }
    }

    /** Mover de etapa en un toque: sólo cambia la etapa, con la misma protección contra repetir la acción. */
    async function move(id,stageId){
      ui.move=null;const target=asList(board.stages).flatMap(st=>asList(st.items)).find(i=>i.id===id);
      const stageName=asList(board.stages).find(st=>st.id===stageId)?.name??'esa etapa';
      const pide=et8()?.falta(target,asList(board.stages).find(st=>st.id===stageId));
      if(pide){ui.preset={id,etapa:stageId,msg:pide};edit(id);return}
      notice='Moviendo…';show();
      const payload={pipelineStageId:stageId};
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id+JSON.stringify(payload)));
      const storageKey='agora-opportunity:'+id+':'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
      const requestId=sessionStorage.getItem(storageKey)||crypto.randomUUID().replace(/-/g,'');sessionStorage.setItem(storageKey,requestId);
      try{
        await request(`workspace/opportunity/edit?connectionId=${encodeURIComponent(connection)}&opportunityId=${encodeURIComponent(id)}`,'POST',csrf,{...payload,requestId});
        sessionStorage.removeItem(storageKey);window.dispatchEvent(new Event('agora:opportunity-edited'));
        if(!active())return;notice=`${target?.name??'La oportunidad'} pasó a «${stageName}».`;await load(pipeline);
      }catch(error){
        if(error.code)sessionStorage.removeItem(storageKey);
        if(!active())return;notice=friendly(error);show();
        if(error.status===401)window.dispatchEvent(new Event('agora:logout'));
      }
    }
    async function openChat(contactId,button){
      button.disabled=true;
      try{
        const {conversation}=await request(`workspace/contact-conversation?connectionId=${encodeURIComponent(connection)}`,'POST',csrf,{contactId});
        window.dispatchEvent(new CustomEvent('agora:open-conversation',{detail:conversation}));
      }catch(error){button.disabled=false;if(active()){notice=friendly(error);show()}}
    }

    async function save(form){
      const cards=asList(board.stages).flatMap(stage=>asList(stage.items));
      const target=cards.find(item=>item.id===editing)||null;
      const payload=readOpportunityForm(form,target),extra=et8()?.leer(form,target)??{},hayExtra=Object.keys(extra).length>0;
      const status=form.querySelector('[data-status]'),button=form.querySelector('[data-save]');
      if(Object.keys(payload).length===0&&!hayExtra){status.textContent='No has cambiado nada en la oportunidad.';return}
      button.disabled=true;status.textContent='Guardando la oportunidad…';
      // One key per content, so a retry cannot apply the same change twice.
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(editing+JSON.stringify(payload)));
      const storageKey='agora-opportunity:'+editing+':'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
      const requestId=sessionStorage.getItem(storageKey)||crypto.randomUUID().replace(/-/g,'');
      sessionStorage.setItem(storageKey,requestId);
      try{
        if(hayExtra){await et8().guardar(editing,extra);if(target)Object.assign(target,extra)}
        if(Object.keys(payload).length)await request(`workspace/opportunity/edit?connectionId=${encodeURIComponent(connection)}&opportunityId=${encodeURIComponent(editing)}`,'POST',csrf,{...payload,requestId});
        sessionStorage.removeItem(storageKey);
        window.dispatchEvent(new Event('agora:opportunity-edited'));
        if(!active())return;
        editing=null;ui.preset=null;notice='Oportunidad guardada.';
        await load(pipeline);
      }catch(error){
        if(['action_rejected','invalid_opportunity_name','invalid_opportunity_value','unknown_pipeline','unknown_stage','unknown_assignee','assignee_forbidden','invalid_status','nothing_to_change','action_forbidden'].includes(error.code))sessionStorage.removeItem(storageKey);
        if(!active())return;
        const failed=container.querySelector('[data-status]');
        if(failed)failed.textContent=friendly(error);
        const retry=container.querySelector('[data-save]');if(retry)retry.disabled=false;
        if(error.status===401)window.dispatchEvent(new Event('agora:logout'));
      }
    }

    async function load(selected=''){
      const version=++generation;
      try{
        const data=await request(`workspace/board?connectionId=${encodeURIComponent(connection)}${selected?'&pipelineId='+encodeURIComponent(selected):''}`);
        if(!active()||version!==generation)return;
        if(data.unavailable==='pipelines'){
          container.innerHTML='<p class="empty">No se pudieron consultar los embudos de esta cuenta.<br>Revisa el permiso de oportunidades y vuelve a entrar.</p>';
          return;
        }
        pipeline=data.pipelineId||'';
        board=data;
        show();
        if(et8()&&data.etapas8.ubicadas){resumen8.dataset.clave=data.pipelineId+'|'+version;et8().resumen(resumen8,data.pipelineId,version,amount)}
      }catch(error){
        if(!active()||version!==generation)return;
        container.innerHTML=`<p class="empty">${esc(friendly(error))}</p>`;
        if(error.status===401)window.dispatchEvent(new Event('agora:logout'));
      }
    }

    container.agoraLiveDispose=()=>{container.agoraViewInstance=null};
    await load(pipeline);
  }

  /** Oportunidades tiene dos pestañas: los embudos (lo de siempre) y las ventas ganadas. */
  async function renderBoard(container) {
    const instance = /* @__PURE__ */ Symbol();
    container.agoraViewInstance = instance;
    const connection = workspace.current();
    if (!connection) {
      container.innerHTML = `<p class="empty">${esc10(workspace.noAccountText("oportunidades"))}</p>`;
      return;
    }
    const directTab = new URLSearchParams(location.search || location.hash.split("?")[1]).get("tab");
    let tab = workspace.pendingOppTab || directTab || sessionStorage.getItem("agora-opp-tab") || "funnels";
    workspace.pendingOppTab = null;
    if (!["funnels", "won"].includes(tab)) tab = "funnels";
    const badge = () => {
      const n = wonAlertState()?.count || 0;
      return n > 0 ? `<span class="tab-badge" aria-label="${n} sin monto">${n}</span>` : "";
    };
    container.innerHTML = `<div class="opp-tabs" role="tablist" aria-label="Oportunidades"><button type="button" role="tab" data-opp-tab="funnels">Embudos</button><button type="button" role="tab" data-opp-tab="won">Ganadas<span id="won-badge">${badge()}</span></button></div><div id="opp-pane"></div>`;
    const pane = container.querySelector("#opp-pane");
    const active = () => container.agoraViewInstance === instance && container.dataset.view === "board" && container.querySelector("#opp-pane") === pane;
    const open = (name2) => {
      tab = name2;
      try {
        sessionStorage.setItem("agora-opp-tab", name2);
      } catch {
      }
      container.querySelectorAll("[data-opp-tab]").forEach((b) => {
        const on = b.dataset.oppTab === name2;
        b.classList.toggle("on", on);
        b.setAttribute("aria-selected", String(on));
      });
      pane.dataset.view = "board";
      if (name2 === "won") renderWon(pane, active);
      else renderFunnels(pane);
    };
    container.querySelectorAll("[data-opp-tab]").forEach((b) => b.onclick = () => {
      if (b.dataset.oppTab !== tab) open(b.dataset.oppTab);
    });
    const onAlert = () => {
      const el = container.querySelector("#won-badge");
      if (!el) {
        window.removeEventListener("agora:won-alert", onAlert);
        return;
      }
      el.innerHTML = badge();
    };
    window.addEventListener("agora:won-alert", onAlert);
    open(tab);
  }

  // agora/announce.js
  var esc11 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  function renderBody(text) {
    const bullet = /^\s*[-•]\s+/;
    return String(text || "").split(/\n{2,}/).map((block) => {
      const out = [];
      let list = [], lines2 = [];
      const flushList = () => {
        if (list.length) {
          out.push(`<ul>${list.map((x) => `<li>${esc11(x)}</li>`).join("")}</ul>`);
          list = [];
        }
      };
      const flushText = () => {
        if (lines2.length) {
          out.push(`<p>${lines2.map(esc11).join("<br>")}</p>`);
          lines2 = [];
        }
      };
      for (const line of block.split("\n")) {
        if (bullet.test(line)) {
          flushText();
          list.push(line.replace(bullet, ""));
        } else {
          flushList();
          lines2.push(line);
        }
      }
      flushList();
      flushText();
      return out.join("");
    }).join("");
  }
  function windowMarkup(item, { preview = false } = {}) {
    const link = item.linkLabel && item.linkUrl ? `<a class="announce-link primary" href="${esc11(item.linkUrl)}"${item.linkUrl.startsWith("https://") ? ' target="_blank" rel="noopener noreferrer"' : ""} data-announce-link>${esc11(item.linkLabel)}</a>` : "";
    return `<span class="eyebrow">Novedades${preview ? " · vista previa" : ""}</span><h2 class="announce-title">${esc11(item.title)}</h2>
   <div class="announce-body">${renderBody(item.body)}</div>
   <div class="dialog-actions announce-actions">${link}<button id="announce-ok" class="${link ? "link-button" : "primary"}" type="button">${preview ? "Cerrar" : "Entendido"}</button></div>`;
  }

  // agora/integrations.js
  var esc12 = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var accessPanel = (items, channel2) => `<section class="settings-notice access-panel"><h3>Canal de acceso del equipo</h3><p>Ágora entrega los códigos temporales de acceso usando el correo de una de tus cuentas conectadas. Elige cuál se encarga. Tu acceso de administrador con contraseña funciona siempre, incluso sin canal.</p><label>Cuenta encargada<select id="access-channel-select"><option value="">Sin asignar</option>${items.map((i) => `<option value="${i.id}"${Number(channel2.connectionId) === Number(i.id) ? " selected" : ""}${i.status === "connected" ? "" : " disabled"}>${esc12(i.name)}${i.status === "connected" ? "" : " · comprueba la conexión primero"}</option>`).join("")}</select></label><p class="access-state">${channel2.connectionId ? channel2.ready ? "Listo para entregar códigos de acceso." : "La cuenta elegida necesita una comprobación correcta antes de entregar códigos." : "Sin canal asignado: los integrantes del equipo no podrán recibir códigos."}</p></section>`;
  var statusNames = { untested: "Pendiente de comprobar", connected: "Conexión comprobada", error: "Revisar conexión" };
  var csrf = "";
  async function api2(path, method = "GET", data) {
    const r = await fetch((window.AGORA_API || "/api/") + path, { method, cache: "no-store", headers: { "Content-Type": "application/json", ...method === "GET" ? {} : { "X-CSRF-Token": csrf } }, ...data ? { body: JSON.stringify(data) } : {} });
    let b;
    try {
      b = await r.json();
    } catch {
      throw Error("El backend no está disponible.");
    }
    if (!r.ok) {
      const e = Error(b.error || "No se ha podido completar la operación.");
      e.status = r.status;
      e.code = b.code;
      e.reference = b.reference;
      throw e;
    }
    return b;
  }
  var lastTestResult = "";
  var freshCron = null;
  var askCronPassword = false;
  async function devicePanel(container) {
    const panel2 = container.querySelector("#device-panel");
    if (!panel2) return;
    let data;
    try {
      data = await api2("devices");
    } catch {
      panel2.innerHTML = "";
      return;
    }
    const names = { web: "Navegador o aplicación instalada", android: "Aplicación Android" };
    const when2 = (value) => {
      if (!value) return null;
      const d = new Date(String(value).includes("T") ? value : String(value).replace(" ", "T") + "Z");
      return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" });
    };
    const ago = (value) => {
      if (!value) return null;
      const d = new Date(value);
      const s = Math.round((Date.now() - d.getTime()) / 1e3);
      return Number.isNaN(s) ? null : s < 90 ? "hace un momento" : s < 3600 ? `hace ${Math.round(s / 60)} min` : `hace ${Math.round(s / 3600)} h`;
    };
    const ready = [data.browser ? "navegador" : null, data.android ? "Android" : null].filter(Boolean).join(" y ");
    const links = [];
    const discovered = data.discovery?.at;
    const recent = (at) => at && Date.now() - new Date(at).getTime() < 5 * 6e4;
    const via = data.discovery?.via === "url" ? " (desde la dirección de revisión)" : data.discovery?.via === "cron" ? " (desde el servidor)" : "";
    links.push(recent(discovered) ? ["ok", `Revisión de mensajes nuevos: activa, ${ago(discovered)}${via}.`] : ["bad", discovered ? `Revisión de mensajes nuevos: la última fue ${ago(discovered)}. El cron de revisión ha dejado de ejecutarse en el servidor.` : "Revisión de mensajes nuevos: el cron de revisión no se está ejecutando en el servidor. Sin él no hay avisos con la app cerrada."]);
    const delivered = data.delivery;
    if (delivered?.configured === false) links.push(["bad", "Entrega de avisos: no encuentra las claves de avisos. Revisa la línea de configuración y que la carpeta privada sea legible por el cron."]);
    else if (delivered?.error) links.push(["bad", `Entrega de avisos: la última pasada falló (${delivered.error}).`]);
    else links.push(recent(delivered?.at) ? ["ok", `Entrega de avisos: activa, ${ago(delivered.at)}${delivered.sent ? ` · ${delivered.sent} enviados en la última pasada` : ""}.`] : ["bad", delivered?.at ? `Entrega de avisos: la última fue ${ago(delivered.at)}. La hace el cron de revisión: revisa que siga ejecutándose.` : "Entrega de avisos: todavía no ha corrido. La hace el cron de revisión, cada minuto."]);
    const q = data.queue || {};
    links.push([q.failed ? "bad" : "ok", `Últimos 7 días: ${Number(q.sent) || 0} avisos entregados, ${Number(q.pending) || 0} pendientes, ${Number(q.failed) || 0} fallidos.${q.lastError ? ` Último error: ${q.lastError}.` : ""}`]);
    panel2.innerHTML = `<div class="section-label">Avisos en dispositivos</div><p class="settings-notice">${ready ? `Preparado para avisar por ${esc12(ready)}. Cada persona activa los avisos desde su propio dispositivo.` : "Todavía no hay avisos preparados en el servidor. Revisa la configuración privada antes de activarlos en un dispositivo."}</p>
  <ul class="push-chain">${links.map(([kind, text]) => `<li class="${kind}">${esc12(text)}</li>`).join("")}</ul>
  ${externalCheck(data, recent(discovered))}
  <button id="push-test" class="primary">Enviar un aviso de prueba a mis dispositivos</button>
  <p id="push-test-result" class="dialog-copy" role="status">${esc12(lastTestResult)}</p>
  <div class="device-list">${(data.items || []).map((d) => `<article class="card"><h3>${esc12(d.label || names[d.platform] || "Dispositivo")}</h3><small>${esc12(names[d.platform] || d.platform)}<br>Registrado: ${esc12(when2(d.created_at) || "—")}<br>Visto: ${esc12(when2(d.last_seen_at) || "—")}<br>Último aviso enviado: ${esc12(when2(d.last_sent_at) || "Ninguno todavía")}</small></article>`).join("") || '<p class="empty">Ningún dispositivo ha activado los avisos todavía.</p>'}</div>`;
    bindExternalCheck(container, panel2);
    const RESULT = { rejected: "el servicio de avisos rechazó el envío; el dispositivo sigue en la lista y se volverá a intentar", sent: "enviado", unregistered: "el servicio ya no reconoce este dispositivo y se ha quitado de la lista; vuelve a activar los avisos en él", unavailable: "el servicio de avisos no respondió; vuelve a probar en un momento", unconfigured: "faltan las claves de avisos en el servidor", invalid_credentials: "las claves de avisos del servidor no se pueden leer", unexpected: "error inesperado en el servidor" };
    panel2.querySelector("#push-test").onclick = async (event) => {
      const button = event.currentTarget, out = panel2.querySelector("#push-test-result");
      button.disabled = true;
      out.textContent = "Enviando…";
      try {
        const { results = [], error } = await api2("devices/test", "POST");
        if (error) {
          lastTestResult = error;
          return;
        }
        lastTestResult = results.length ? results.map((r) => `${r.label || names[r.platform] || "Dispositivo"}: ${RESULT[r.result] || r.result}`).join(" · ") + (results.some((r) => r.result === "sent") ? ". Si un dispositivo dice «enviado» y no muestra nada, el aviso salió de aquí y el teléfono lo retuvo: revisa los ajustes de notificaciones del sistema para Ágora y el ahorro de batería." : "") : "Este usuario no tiene ningún dispositivo con los avisos activados. Actívalos primero en el teléfono, con el mismo usuario.";
      } catch (error) {
        lastTestResult = friendly(error);
      } finally {
        button.disabled = false;
        out.textContent = lastTestResult;
        devicePanel(container);
      }
    };
  }
  function externalCheck(data, running) {
    const created = data.externalCheck;
    const copyRow = (id, label, value) => `<label class="external-check-label">${label}</label><div class="external-check-url"><input id="${id}" readonly value="${esc12(value)}" aria-label="${label}"><button type="button" data-copy="${id}">Copiar</button></div>`;
    if (freshCron) return `<div class="external-check"><h3>Clave de revisión creada</h3>
   <p>Cópiala ahora: <strong>no se volverá a mostrar</strong>. Si la pierdes, crea otra y la anterior dejará de funcionar.</p>
   ${copyRow("cron-endpoint", "Dirección", freshCron.endpoint)}
   ${copyRow("cron-header", "Nombre de la cabecera", freshCron.header)}
   ${copyRow("cron-key", "Valor de la cabecera (la clave)", freshCron.key)}
   <ol><li>Entra en <strong>cron-job.org</strong> (es gratis) y crea una tarea nueva con la <strong>dirección</strong> de arriba, <strong>cada minuto</strong>.</li>
   <li>En la pestaña <strong>Avanzado</strong>, en <strong>Cabeceras</strong>, añade una con el nombre <code>${esc12(freshCron.header)}</code> y la clave como valor.</li>
   <li>Guarda. En un par de minutos la revisión saldrá aquí en verde.</li></ol>
   <p class="muted">Así la clave viaja dentro de la petición y no queda escrita en la dirección, ni en registros ni en historiales.</p>
   <details><summary>Mi servicio de cron no permite cabeceras</summary><p class="muted">Usa esta dirección, que lleva la clave dentro. Funciona igual, pero la clave puede quedar en registros de servidores intermedios.</p>${copyRow("cron-url", "Dirección con la clave", freshCron.url)}</details>
   <button id="cron-done" type="button">Hecho</button></div>`;
    const ask = askCronPassword ? `<form id="cron-confirm" class="dialog-form cron-confirm"><label>Para crear la clave, confirma tu contraseña<input type="password" name="password" autocomplete="current-password" required></label><button class="primary">Crear clave</button> <button type="button" id="cron-cancel" class="link-button">Cancelar</button><p id="cron-confirm-result" class="dialog-copy" role="status"></p></form>` : "";
    if (created) {
      const use = data.externalCheckUse;
      const used = use?.at ? `Último uso: ${esc12(new Date(use.at).toLocaleString("es-ES"))}${use.how === "address" ? " · con la clave en la dirección" : ""}.` : "Todavía no se ha usado.";
      return `<div class="external-check"><p>La revisión desde fuera está activada desde el ${esc12(new Date(created).toLocaleDateString("es-ES"))}. ${used}</p>
   ${ask || '<button id="cron-new" type="button">Cambiar la clave</button> <button id="cron-off" type="button" class="danger">Desactivar</button>'}</div>`;
    }
    if (running && !ask) return "";
    return `<div class="external-check"><h3>La revisión no está corriendo en el servidor</h3>
   <p>Sin ella los avisos sólo salen cuando alguien tiene Ágora abierta. Si el cron del servidor no se puede poner o no funciona, un servicio de cron externo puede hacer la revisión llamando cada minuto a Ágora con una clave.</p>
   ${ask || '<button id="cron-new" class="primary" type="button">Crear clave de revisión</button>'}</div>`;
  }
  function bindExternalCheck(container, panel2) {
    const create = panel2.querySelector("#cron-new");
    if (create) create.onclick = () => {
      if (document.querySelector("#cron-off") && !confirm("La clave actual dejará de funcionar. ¿Crear una nueva?")) return;
      askCronPassword = true;
      devicePanel(container);
    };
    const form = panel2.querySelector("#cron-confirm");
    if (form) {
      form.elements.password.focus();
      form.onsubmit = async (e) => {
        e.preventDefault();
        const button = form.querySelector("button.primary");
        button.disabled = true;
        try {
          freshCron = await api2("admin/cron-url", "POST", { password: form.elements.password.value });
          askCronPassword = false;
          devicePanel(container);
        } catch (error) {
          form.querySelector("#cron-confirm-result").textContent = friendly(error);
          button.disabled = false;
        }
      };
      panel2.querySelector("#cron-cancel").onclick = () => {
        askCronPassword = false;
        devicePanel(container);
      };
    }
    const off = panel2.querySelector("#cron-off");
    if (off) off.onclick = async () => {
      if (!confirm("La revisión desde fuera dejará de funcionar. ¿Desactivarla?")) return;
      off.disabled = true;
      try {
        await api2("admin/cron-url", "DELETE");
      } catch (error) {
        alert(friendly(error));
      }
      devicePanel(container);
    };
    panel2.querySelectorAll("[data-copy]").forEach((copy) => copy.onclick = async () => {
      const input = panel2.querySelector("#" + copy.dataset.copy);
      try {
        await navigator.clipboard.writeText(input.value);
        copy.textContent = "Copiado";
      } catch {
        input.select();
        copy.textContent = "Selecciona y copia";
      }
    });
    const done = panel2.querySelector("#cron-done");
    if (done) done.onclick = () => {
      freshCron = null;
      devicePanel(container);
    };
  }
  function backupNotice(b) {
    const day = 864e5;
    if (!b) return "";
    const when2 = new Date(b.at);
    const old = Date.now() - when2.getTime() > 2 * day;
    if (!b.ok) return `<p class="settings-notice backup-notice warn"><b>Copias de seguridad:</b> la última, el ${esc12(when2.toLocaleString("es-ES"))}, falló${b.error === "passphrase_short" ? ": la frase de cifrado necesita al menos 12 caracteres" : ". Revisa los permisos de la carpeta de copias"}.</p>`;
    return `<p class="settings-notice backup-notice${old || !b.encrypted ? " warn" : ""}"><b>Copias de seguridad:</b> la última, el ${esc12(when2.toLocaleString("es-ES"))}${old ? " (hace más de dos días: revisa la tarea diaria)" : ""}. ${b.encrypted ? "Cifrada, con la base de datos y las claves." : "Sólo la base de datos: añade una frase de cifrado para que incluya también las claves."}</p>`;
  }
  async function renderIntegrations(container) {
    const instance = /* @__PURE__ */ Symbol();
    container.agoraIntegrationsInstance = instance;
    const active = () => container.agoraIntegrationsInstance === instance && container.dataset.view === "settings";
    container.innerHTML = '<p class="empty">Comprobando tu sesión…</p>';
    let user;
    try {
      const me = await api2("me");
      user = me.user;
      csrf = me.csrf;
      if (!active()) return;
    } catch (e) {
      if (!active()) return;
      container.innerHTML = `<h2>Conexiones de Ágora</h2><p class="settings-notice">${e.status === 401 ? "Inicia sesión con tu usuario administrador para configurar las subcuentas." : "No se ha podido conectar con el backend. Comprueba su estado."}</p><button id="settings-login" class="primary">Iniciar sesión</button>`;
      container.querySelector("#settings-login").onclick = () => window.dispatchEvent(new Event("agora:logout"));
      return;
    }
    if (user.role !== "administrator") {
      container.innerHTML = '<h2>Acceso restringido</h2><p class="settings-notice">Sólo el administrador puede gestionar las integraciones. Esta configuración está reservada al administrador.</p>';
      return;
    }
    try {
      const installation = await api2("admin/diagnostics");
      if (!active()) return;
      if (!installation.ready) {
        renderSetup(container, installation);
        return;
      }
      const { items, accessChannel = { connectionId: null, ready: false }, backup = null } = await api2("admin/integrations");
      if (!active()) return;
      container.innerHTML = `<div class="integration-heading"><div><span class="eyebrow">Administración</span><h2 style="margin-top:8px">Cuentas conectadas</h2></div><div><button id="test-access-channel"${accessChannel.ready ? "" : " disabled"}>Probar canal de acceso</button> <button id="add-integration" class="primary">+ Añadir subcuenta</button></div></div><p class="settings-notice">Tu cuenta es la única administración propia de Ágora. El equipo se importa desde cada cuenta conectada con sus permisos y asignaciones; no se crean contraseñas locales para empleados.</p>${accessPanel(items, accessChannel)}<div id="integration-cards">${items.map((i) => `<article class="card integration-card"><span class="integration-status">${statusNames[i.status] || "Pendiente"}</span><h3>${esc12(i.name)}</h3><p>Identificador: ${esc12(i.location_id)}<br>Clave protegida · intervalo: ${i.sync_interval_seconds} s<br>Última comprobación: ${esc12(i.last_checked_at || "Sin comprobar")}<br>Consultas programadas: ${Number(i.sync_enabled) ? "activadas" : "desactivadas"}<br>Última lectura: ${esc12(i.last_success_at || "Sin sincronizar")}<br>Equipo importado: ${Number(i.externalUsers) || 0} · ${esc12(i.users_last_success_at || "Sin sincronizar")}${i.accessChannel ? "<br>Canal de acceso del equipo" : ""}</p><footer><button data-edit="${i.id}">Configurar conexión</button><button class="secondary" data-fields-check="${i.id}">Carpetas de campos</button><button data-commission="${i.id}">Comisión</button><button data-test="${i.id}">Comprobar conexión</button><button data-users="${i.id}">Equipo y permisos</button><button data-schedule="${i.id}" data-enabled="${Number(i.sync_enabled) || 0}">${Number(i.sync_enabled) ? "Pausar consultas" : "Activar consultas"}</button><button data-remove="${i.id}" class="danger">Eliminar</button></footer></article>`).join("") || '<p class="empty">Todavía no tienes cuentas conectadas.<br>Añade una cuenta para empezar.</p>'}</div><p id="integration-feedback" class="dialog-copy" role="status"></p>${backupNotice(backup)}<section id="announce-panel"></section><section id="device-panel"></section>`;
      devicePanel(container);
      announcePanel(container);
      container.querySelector("#add-integration").onclick = () => edit(null, container);
      container.querySelector("#test-access-channel").onclick = async (e) => {
        const boton = e.currentTarget; boton.disabled = true;
        const feedback = container.querySelector("#integration-feedback");
        feedback.textContent = "Enviando prueba…";
        try {
          await api2("admin/access-channel/test", "POST");
          feedback.textContent = "Prueba entregada al correo del administrador. Revisa la bandeja y la carpeta de spam.";
        } catch (error) {
          feedback.textContent = friendly(error);
        } finally {
          boton.disabled = false;
        }
      };
      const channelSelect = container.querySelector("#access-channel-select");
      if (channelSelect) channelSelect.onchange = async () => {
        channelSelect.disabled = true;
        const feedback = container.querySelector("#integration-feedback");
        try {
          await api2("admin/access-channel", "PUT", { connectionId: channelSelect.value ? Number(channelSelect.value) : null });
          await renderIntegrations(container);
          container.querySelector("#integration-feedback").textContent = channelSelect.value ? "Canal de acceso guardado." : "Canal de acceso sin asignar. El equipo no podrá recibir códigos.";
        } catch (error) {
          feedback.textContent = friendly(error);
          channelSelect.disabled = false;
        }
      };
      container.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => edit(items.find((i) => String(i.id) === b.dataset.edit), container));
      container.querySelectorAll("[data-test]").forEach((b) => b.onclick = async () => {
        b.disabled = true;
        try {
          const r = await api2(`admin/integrations/${b.dataset.test}/test`, "POST");
          await renderIntegrations(container);
          container.querySelector("#integration-feedback").textContent = r.message;
        } catch (e) {
          container.querySelector("#integration-feedback").textContent = friendly(e);
        } finally {
          b.disabled = false;
        }
      });
      container.querySelectorAll("[data-commission]").forEach((b) => b.onclick = () => commissionDialog(items.find((i) => String(i.id) === b.dataset.commission)));
      container.querySelectorAll("[data-fields-check]").forEach((b) => b.onclick = () => fieldsCheck(items.find((i) => String(i.id) === b.dataset.fieldsCheck)));
      container.querySelectorAll("[data-whatsapp]").forEach((b) => b.onclick = () => whatsappNumber(items.find((i) => String(i.id) === b.dataset.whatsapp), container));
      container.querySelectorAll("[data-users]").forEach((b) => b.onclick = () => team(b.dataset.users, items.find((i) => String(i.id) === b.dataset.users), container));
      container.querySelectorAll("[data-schedule]").forEach((b) => b.onclick = async () => {
        b.disabled = true;
        try {
          await api2(`admin/integrations/${b.dataset.schedule}/schedule`, "POST", { enabled: !Number(b.dataset.enabled) });
          await renderIntegrations(container);
          container.querySelector("#integration-feedback").textContent = "Preferencia guardada. La actualización automática requiere que el servicio de sincronización esté activo.";
        } catch (e) {
          container.querySelector("#integration-feedback").textContent = friendly(e);
        } finally {
          b.disabled = false;
        }
      });
      container.querySelectorAll("[data-remove]").forEach((b) => b.onclick = () => remove(b.dataset.remove, container));
    } catch (e) {
      if (!active()) return;
      container.innerHTML = `<h2>Integraciones</h2><p class="settings-notice">${esc12(friendly(e))}</p>`;
    }
  }
  async function announcePanel(container) {
    const panel2 = container.querySelector("#announce-panel");
    if (!panel2) return;
    let items = [];
    try {
      items = (await api2("admin/announcements")).items;
    } catch (error) {
      panel2.innerHTML = "";
      return;
    }
    const when2 = (value) => {
      try {
        return new Intl.DateTimeFormat("es", { dateStyle: "medium" }).format(new Date(value));
      } catch {
        return "";
      }
    };
    panel2.innerHTML = `<article class="card announce-card"><h3>Novedades para el equipo</h3>
  <p class="dialog-copy">Escribe aquí lo que quieres contar (una versión nueva, un cambio en cómo se trabaja…). Cada persona lo ve <b>una sola vez</b>, en una ventana, la próxima vez que entra en Ágora.</p>
  <form id="announce-form" class="dialog-form">
   <label>Título<input name="title" maxlength="120" required placeholder="Ej.: Nueva versión de Ágora"></label>
   <label>Texto<textarea name="body" rows="5" maxlength="2000" required placeholder="Incluye:&#10;- Primera novedad&#10;- Segunda novedad"></textarea></label>
   <p class="muted announce-hint">Las líneas que empiezan por «- » salen como lista. Una línea en blanco separa párrafos.</p>
   <div class="announce-grid">
    <label>Texto del botón (opcional)<input name="linkLabel" maxlength="40" placeholder="Ver el tablero"></label>
    <label>Dirección del botón<input name="linkUrl" maxlength="280" placeholder="/tablero o https://…"></label>
   </div>
   <label>Cuánto tiempo se muestra<select name="days"><option value="">Hasta que se retire</option><option value="7">7 días</option><option value="30">30 días</option></select></label>
   <div class="dialog-actions"><button class="primary">Publicar</button><button type="button" id="announce-preview" class="secondary">Vista previa</button></div>
   <p id="announce-result" class="dialog-copy" role="status"></p>
  </form>
  ${items.length ? `<h4>Publicadas</h4><ul class="security-list">${items.map((i) => `<li><span><b>${esc12(i.title)}</b><small>${esc12(when2(i.at))} · la han visto ${i.seen} persona${i.seen === 1 ? "" : "s"}${i.expiresAt ? " · caduca el " + esc12(when2(i.expiresAt)) : ""}</small></span><button class="link-button" data-announce-remove="${i.id}">Retirar</button></li>`).join("")}</ul>` : ""}
 </article>`;
    const form = panel2.querySelector("#announce-form"), result = panel2.querySelector("#announce-result");
    const read = () => Object.fromEntries(["title", "body", "linkLabel", "linkUrl", "days"].map((k) => [k, form.elements[k].value]));
    panel2.querySelector("#announce-preview").onclick = () => {
      const item = read();
      if (!item.title.trim() || !item.body.trim()) {
        result.textContent = "Escribe el título y el texto para ver cómo queda.";
        return;
      }
      const dialog2 = document.querySelector("#action-dialog");
      document.querySelector("#dialog-content").innerHTML = windowMarkup(item, { preview: true });
      dialog2.showModal();
      document.querySelector("#announce-ok").onclick = () => dialog2.close();
    };
    form.onsubmit = async (e) => {
      e.preventDefault();
      const button = form.querySelector("button.primary");
      button.disabled = true;
      result.textContent = "Publicando…";
      try {
        await api2("admin/announcements", "POST", read());
        await announcePanel(container);
        panel2.querySelector("#announce-result").textContent = "Publicada. Cada persona la verá al entrar.";
      } catch (error) {
        result.textContent = friendly(error);
        button.disabled = false;
      }
    };
    panel2.querySelectorAll("[data-announce-remove]").forEach((b) => b.onclick = async () => {
      if (!confirm("¿Retirar esta novedad? La dejarán de ver quienes aún no la han visto.")) return;
      b.disabled = true;
      try {
        await api2(`admin/announcements/${b.dataset.announceRemove}`, "DELETE");
        await announcePanel(container);
      } catch (error) {
        result.textContent = friendly(error);
        b.disabled = false;
      }
    });
  }
  var monthLabel = (value) => {
    try {
      return new Intl.DateTimeFormat("es", { month: "long", year: "numeric" }).format(/* @__PURE__ */ new Date(value + "-15"));
    } catch {
      return value;
    }
  };
  var ruleText = (r) => r.kind === "per_closing" ? `${new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(r.amount)} por cada cierre` : `${new Intl.NumberFormat("es-ES").format(r.amount)} % de la venta`;
  async function commissionDialog(item) {
    const dialog2 = document.querySelector("#action-dialog"), content = document.querySelector("#dialog-content");
    content.innerHTML = `<h2>Comisión de ${esc12(item.name)}</h2><p class="dialog-copy">Cargando…</p>`;
    if (!dialog2.open) dialog2.showModal();
    let data;
    try {
      data = await api2(`admin/integrations/${item.id}/commission`);
    } catch (error) {
      content.innerHTML = `<h2>Comisión</h2><p class="dialog-copy">${esc12(friendly(error))}</p>`;
      return;
    }
    const paint = (data2) => {
      const c = data2.current;
      content.innerHTML = `<h2>Comisión, moneda y avisos de ${esc12(item.name)}</h2>
   <form id="currency-form" class="dialog-form currency-form"><label>Moneda de esta subcuenta<select name="currency"><option value="USD"${item.currency !== "EUR" ? " selected" : ""}>Dólares ($)</option><option value="EUR"${item.currency === "EUR" ? " selected" : ""}>Euros (€)</option></select></label><p id="currency-result" class="dialog-copy" role="status"></p></form>
   <form id="reminder-form" class="dialog-form currency-form"><label>Recordar un mensaje sin leer a los (minutos)<input name="minutes" type="number" inputmode="numeric" min="0" max="1440" step="1" value="${esc12(String(item.unread_reminder_minutes ?? 10))}"></label><p class="dialog-copy">Si un mensaje sigue sin leerse pasado ese tiempo, se avisa otra vez a quien tiene asignada la conversación (a los administradores si no tiene a nadie). 0 desactiva el recordatorio.</p><div class="dialog-actions"><button class="secondary">Guardar recordatorio</button></div><p id="reminder-result" class="dialog-copy" role="status"></p></form>
   <form id="won-form" class="dialog-form currency-form"><label>Alerta de ventas sin monto: días hasta que no se pueda cerrar<input name="days" type="number" inputmode="numeric" min="0" max="90" step="1" value="${esc12(String(item.won_alert_days ?? 7))}"></label><p class="dialog-copy">Quien tiene ventas ganadas sin monto (vacío o cero) ve una alerta al entrar. Si una lleva estos días o más, la ventana ya no se puede cerrar hasta completarlas. 0 = nunca bloquea.</p><div class="dialog-actions"><button class="secondary">Guardar</button></div><p id="won-result" class="dialog-copy" role="status"></p></form>
   <p class="dialog-copy">Así se calculan las comisiones del tablero de esta subcuenta. <b>Sólo tú puedes cambiarla</b>. Vale desde este mes (${esc12(monthLabel((/* @__PURE__ */ new Date()).toISOString().slice(0, 7)))}); los meses anteriores conservan la regla con la que se calcularon.</p>
   <form id="commission-form" class="dialog-form">
    <label>Cómo se paga<select name="kind"><option value="percent"${c.kind === "percent" ? " selected" : ""}>Porcentaje de la venta</option><option value="per_closing"${c.kind === "per_closing" ? " selected" : ""}>Monto fijo por cada cierre</option></select></label>
    <label><span id="commission-unit">${c.kind === "percent" ? "Porcentaje (%)" : "Monto por cierre"}</span><input name="amount" type="number" inputmode="decimal" min="0" step="0.01" required value="${esc12(String(c.amount))}"></label>
    <div class="dialog-actions"><button class="primary">Guardar</button></div>
    <p id="commission-result" class="dialog-copy" role="status"></p>
   </form>
   <p class="dialog-copy"><b>Ahora:</b> ${esc12(ruleText(c))}${c.since ? ` · desde ${esc12(monthLabel(c.since))}` : " · la de siempre"}.</p>
   ${data2.history.length ? `<details><summary>Cambios anteriores</summary><ul class="security-list">${data2.history.map((h) => `<li><span><b>${esc12(ruleText(h))}</b><small>Desde ${esc12(monthLabel(h.since))}</small></span></li>`).join("")}</ul></details>` : ""}`;
      const wonForm = content.querySelector("#won-form");
      wonForm.onsubmit = async (e) => {
        e.preventDefault();
        const out = content.querySelector("#won-result");
        out.textContent = "Guardando…";
        try {
          const r = await api2(`admin/integrations/${item.id}/won-alert`, "PUT", { days: Number(wonForm.elements.days.value) });
          item.won_alert_days = r.days;
          out.textContent = r.days ? `Guardado. La alerta se vuelve urgente a los ${r.days} días.` : "Guardado. La alerta nunca bloqueará.";
        } catch (error) {
          out.textContent = friendly(error);
        }
      };
      const reminder = content.querySelector("#reminder-form");
      reminder.onsubmit = async (e) => {
        e.preventDefault();
        const out = content.querySelector("#reminder-result");
        out.textContent = "Guardando…";
        try {
          const r = await api2(`admin/integrations/${item.id}/reminder`, "PUT", { minutes: Number(reminder.elements.minutes.value) });
          item.unread_reminder_minutes = r.minutes;
          out.textContent = r.minutes ? `Guardado. Se recordará a los ${r.minutes} minutos.` : "Guardado. No se recordarán mensajes sin leer.";
        } catch (error) {
          out.textContent = friendly(error);
        }
      };
      const money3 = content.querySelector("#currency-form"), moneyResult = content.querySelector("#currency-result");
      money3.elements.currency.onchange = async () => {
        moneyResult.textContent = "Guardando…";
        try {
          const r = await api2(`admin/integrations/${item.id}/currency`, "PUT", { currency: money3.elements.currency.value });
          item.currency = r.currency;
          moneyResult.textContent = "Guardado. Las cifras de esta subcuenta se muestran en " + (r.currency === "EUR" ? "euros" : "dólares") + ".";
        } catch (error) {
          moneyResult.textContent = friendly(error);
        }
      };
      const form = content.querySelector("#commission-form"), result = content.querySelector("#commission-result");
      form.elements.kind.onchange = () => {
        content.querySelector("#commission-unit").textContent = form.elements.kind.value === "percent" ? "Porcentaje (%)" : "Monto por cierre";
        form.elements.amount.max = form.elements.kind.value === "percent" ? "100" : "";
      };
      form.onsubmit = async (e) => {
        e.preventDefault();
        const button = form.querySelector("button.primary");
        button.disabled = true;
        result.textContent = "Guardando…";
        try {
          paint(await api2(`admin/integrations/${item.id}/commission`, "PUT", { kind: form.elements.kind.value, amount: form.elements.amount.value }));
          content.querySelector("#commission-result").textContent = "Guardado. Vale desde este mes.";
        } catch (error) {
          result.textContent = friendly(error);
          button.disabled = false;
        }
      };
    };
    paint(data);
  }
  var DROP_REASONS = { name: "sin nombre válido", language: "sin idioma reconocible", status_pending: "en revisión de Meta", status_in_appeal: "en apelación", status_rejected: "rechazadas", status_paused: "pausadas", status_disabled: "desactivadas", status_deleted: "eliminadas", unknown: "sin motivo claro" };
  async function fieldsCheck(item) {
    const dialog2 = document.querySelector("#action-dialog"), content = document.querySelector("#dialog-content");
    content.innerHTML = `<h2>Carpetas de campos</h2><p class="dialog-copy">Leyendo los campos de <b>${esc12(item.name)}</b>…</p>`;
    if (!dialog2.open) dialog2.showModal();
    try {
      const { items } = await api2(`admin/integrations/${item.id}/fields/folders`);
      if (!items.length) {
        content.innerHTML = `<h2>Carpetas de campos</h2><p class="dialog-copy">Los campos de esta cuenta no están en carpetas.</p><div class="dialog-actions"><button class="secondary" data-close-dialog>Cerrar</button></div>`;
        content.querySelector("[data-close-dialog]").onclick = () => dialog2.close();
        return;
      }
      content.innerHTML = `<h2>Carpetas de campos</h2>
   <p class="dialog-copy">La cuenta indica en qué carpeta está cada campo, pero no siempre da su nombre. Reconócelas por los campos de muestra y ponles el nombre que tienen en la cuenta; así la ficha las muestra en ese orden.</p>
   <form id="folders-form" class="folders-form">${items.map((f, i) => `<label><span class="folder-samples">${esc12(f.samples.join(", "))}${f.count > f.samples.length ? ` y ${f.count - f.samples.length} más` : ""}</span><input name="${esc12(f.id)}" value="${esc12(f.byAdmin || f.named ? f.name : "")}" maxlength="80" placeholder="Carpeta ${i + 1}"></label>`).join("")}
    <p id="folders-result" role="status"></p><div class="dialog-actions"><button class="primary">Guardar nombres</button><button type="button" class="secondary" data-close-dialog>Cerrar</button></div></form>`;
      content.querySelector("[data-close-dialog]").onclick = () => dialog2.close();
      content.querySelector("#folders-form").onsubmit = async (event) => {
        event.preventDefault();
        const button = event.target.querySelector("button.primary"), result = content.querySelector("#folders-result");
        button.disabled = true;
        result.textContent = "Guardando…";
        const names = Object.fromEntries([...event.target.querySelectorAll("input")].map((i) => [i.name, i.value.trim()]));
        try {
          await api2(`admin/integrations/${item.id}/fields/folders`, "PUT", { names });
          result.textContent = "Guardado. La ficha usará estos nombres.";
        } catch (error) {
          result.textContent = friendly(error);
        } finally {
          button.disabled = false;
        }
      };
    } catch (error) {
      content.innerHTML = `<h2>Carpetas de campos</h2><p class="dialog-copy">${esc12(friendly(error))}</p>`;
    }
  }
  function diagnosisMarkup(d) {
    if (!d) return "";
    const dropped = Object.entries(d.dropped || {}).map(([why, n]) => `${n} ${DROP_REASONS[why] || why.replace(/^status_/, "con estado ")}`).join(", ");
    const via = d.origin === "account" ? "la cuenta de WhatsApp Business" : "el número";
    const lines2 = d.received === 0 ? `<p><b>La cuenta no devolvió ninguna plantilla</b> al pedirlas con ${via}. Si en la cuenta sí hay plantillas aprobadas, prueba a indicar el identificador de la cuenta de WhatsApp Business (WABA) en el segundo campo y vuelve a comprobar.</p>` : `<p>La cuenta devolvió <b>${d.received}</b> plantilla${d.received === 1 ? "" : "s"}; se muestran <b>${d.shown}</b> en el chat.${dropped ? ` Fuera: ${esc12(dropped)}.` : ""}</p>${(d.names || []).length ? `<p class="muted">${(d.names || []).map(esc12).join(" · ")}</p>` : ""}`;
    const fields = d.fields || {};
    return `<div class="wa-diagnosis">${lines2}<details><summary>Detalle para soporte</summary><p class="muted">Campos de la respuesta: ${esc12((fields.top || []).join(", ") || "ninguno")}<br>Campos de cada plantilla: ${esc12((fields.item || []).join(", ") || "—")}${(fields.template || []).length ? `<br>Dentro de «template»: ${esc12(fields.template.join(", "))}` : ""}<br>Comprobado: ${esc12(d.at || "")}</p></details></div>`;
  }
  function whatsappNumber(item, container) {
    const dialog2 = document.querySelector("#action-dialog");
    document.querySelector("#dialog-content").innerHTML = `<h2>Plantillas de WhatsApp</h2><p class="dialog-copy">Para escribir a un contacto pasadas 24 horas desde su último mensaje, WhatsApp exige una plantilla aprobada. Indica los identificadores que Meta asigna a <b>${esc12(item.name)}</b>; aparecen en la configuración de WhatsApp de la cuenta.</p><form id="whatsapp-form" class="dialog-form"><label>Identificador del número («Phone number ID»)<input name="numberId" inputmode="numeric" pattern="[0-9]{6,30}" value="${esc12(item.whatsapp_number_id || "")}" placeholder="Ej.: 920050454518509"></label><label>Identificador de la cuenta de WhatsApp Business («WABA ID»), opcional<input name="accountId" inputmode="numeric" pattern="[0-9]{6,30}" value="${esc12(item.whatsapp_account_id || "")}" placeholder="Sólo si las plantillas no aparecen con el número"></label><div class="dialog-actions"><button class="primary">Guardar</button><button type="button" id="whatsapp-check" class="secondary"${item.whatsapp_number_id ? "" : " disabled"}>Comprobar plantillas</button></div><p id="whatsapp-result" class="dialog-copy" role="status"></p></form><div id="whatsapp-diagnosis"></div><p class="dialog-copy">Deja el número vacío para no usar plantillas en esta cuenta.</p>`;
    if (!dialog2.open) dialog2.showModal();
    const result = document.querySelector("#whatsapp-result");
    const check3 = async () => {
      const button = document.querySelector("#whatsapp-check");
      button.disabled = true;
      result.textContent = "Pidiendo las plantillas a la cuenta…";
      try {
        const { diagnosis } = await api2(`admin/integrations/${item.id}/whatsapp/check`, "POST");
        result.textContent = "";
        document.querySelector("#whatsapp-diagnosis").innerHTML = diagnosisMarkup(diagnosis);
      } catch (error) {
        result.textContent = friendly(error);
      } finally {
        button.disabled = false;
      }
    };
    document.querySelector("#whatsapp-check").onclick = check3;
    document.querySelector("#whatsapp-form").onsubmit = async (e) => {
      e.preventDefault();
      const button = e.target.querySelector("button.primary");
      button.disabled = true;
      try {
        const value = e.target.elements.numberId.value.trim(), account = e.target.elements.accountId.value.trim();
        await api2(`admin/integrations/${item.id}/whatsapp`, "PUT", { numberId: value || null, accountId: account || null });
        item.whatsapp_number_id = value || null;
        item.whatsapp_account_id = value ? account || null : null;
        result.textContent = value ? "Guardado." : "Plantillas desactivadas en esta cuenta.";
        document.querySelector("#whatsapp-check").disabled = !value;
        if (value) await check3();
      } catch (error) {
        result.textContent = friendly(error);
      } finally {
        button.disabled = false;
      }
    };
    dialog2.addEventListener("close", () => renderIntegrations(container), { once: true });
  }
  async function team(id, item, container) {
    const dialog2 = document.querySelector("#action-dialog");
    document.querySelector("#dialog-content").innerHTML = '<h2>Equipo y permisos</h2><p class="dialog-copy">Cargando usuarios importados…</p>';
    dialog2.showModal();
    async function show2(message = "") {
      try {
        const data = await api2(`admin/integrations/${id}/users`);
        if (!dialog2.open) return;
        document.querySelector("#dialog-content").innerHTML = `<span class="eyebrow">${esc12(item.name)}</span><h2 style="margin-top:12px">Equipo y permisos</h2><p class="dialog-copy">Estos usuarios proceden de la cuenta conectada. Ágora no guarda sus contraseñas. ${data.authenticationConfigured ? "El canal de acceso está listo para entregar códigos." : "Falta elegir la cuenta encargada del canal de acceso."}</p><button id="sync-team" class="primary">Sincronizar equipo</button><p id="team-feedback" class="dialog-copy" role="status">${esc12(message)}</p><div class="team-list">${data.items.map((u) => `<article class="card"><h3>${esc12(u.display_name)}</h3><p>${esc12(u.email || "Sin email")}<br>Rol: ${esc12(u.role_name || u.role_type || "Sin rol")} · ${Number(u.assigned_data_only) ? "Sólo datos asignados" : "Acceso según permisos"}<br>${u.active ? "Activo" : "Ya no aparece en la cuenta"} · ${u.identityLinked ? "Identidad vinculada" : "Acceso aún no utilizado"}</p><small>${Object.entries(u.capabilities).filter(([, v]) => v === true).map(([k]) => esc12(k)).join(" · ") || "Sin módulos habilitados"}</small></article>`).join("") || '<p class="empty">Aún no hay usuarios importados.</p>'}</div>`;
        document.querySelector("#sync-team").onclick = async (e) => {
          e.currentTarget.disabled = true;
          try {
            const r = await api2(`admin/integrations/${id}/users/sync`, "POST");
            await show2(`${r.synced.count} usuarios actualizados.`);
            await renderIntegrations(container);
          } catch (error) {
            document.querySelector("#team-feedback").textContent = friendly(error) + (error.code ? " Código: " + error.code : "");
          } finally {
            const button = document.querySelector("#sync-team");
            if (button) button.disabled = false;
          }
        };
      } catch (error) {
        document.querySelector("#dialog-content").innerHTML = `<h2>Equipo y permisos</h2><p class="dialog-copy">${esc12(friendly(error))}</p>`;
      }
    }
    await show2();
  }
  function edit(item, container) {
    const dialog2 = document.querySelector("#action-dialog");
    document.querySelector("#dialog-content").innerHTML = `<span class="eyebrow">Conexión segura</span><h2 style="margin-top:12px">${item ? "Configurar subcuenta" : "Añadir subcuenta"}</h2><p class="dialog-copy">Introduce el identificador y la clave de la cuenta. La clave se guarda protegida y no se vuelve a mostrar.</p><form id="integration-form" class="dialog-form"><label>Nombre de referencia<input name="name" required maxlength="160" value="${esc12(item?.name || "")}" autocomplete="off"></label><label>Identificador de cuenta<input name="locationId" required maxlength="80" pattern="[A-Za-z0-9_-]+" value="${esc12(item?.location_id || "")}" ${item ? "readonly" : ""} autocomplete="off"></label><label>Clave de conexión ${item ? "(dejar vacío para conservar)" : ""}<input name="token" type="password" ${item ? "" : "required"} maxlength="1024" autocomplete="new-password" spellcheck="false" autocapitalize="off"></label><label>Intervalo de sincronización<select name="syncIntervalSeconds">${[60, 120, 300, 900, 3600].map((n) => `<option value="${n}" ${n === (Number(item?.sync_interval_seconds) || 120) ? "selected" : ""}>${n < 3600 ? n / 60 + " minutos" : "1 hora"}</option>`).join("")}</select></label><p id="save-feedback" class="dialog-copy" role="status"></p><button type="submit" class="primary">Guardar en el servidor</button></form>`;
    dialog2.showModal();
    const form = document.querySelector("#integration-form");
    const clearToken = () => {
      const field = form.elements.namedItem("token");
      if (field) field.value = "";
    };
    dialog2.addEventListener("close", clearToken, { once: true });
    form.onsubmit = async (e) => {
      e.preventDefault();
      const b = form.querySelector('button[type="submit"]');
      b.disabled = true;
      const data = Object.fromEntries(new FormData(form));
      data.syncIntervalSeconds = Number(data.syncIntervalSeconds);
      try {
        await api2("admin/integrations" + (item ? "/" + item.id : ""), item ? "PUT" : "POST", data);
        clearToken();
        dialog2.close();
        await renderIntegrations(container);
      } catch (e2) {
        clearToken();
        document.querySelector("#save-feedback").textContent = friendly(e2) + (e2.code ? " Código: " + e2.code + "." : " Comprueba el estado de las conexiones antes de repetir la operación.");
      } finally {
        data.token = "";
        b.disabled = false;
      }
    };
  }
  function remove(id, container) {
    const d = document.querySelector("#action-dialog");
    document.querySelector("#dialog-content").innerHTML = '<h2>Eliminar la conexión</h2><p class="dialog-copy">Se eliminará la configuración guardada de esta cuenta. Podrás volver a conectarla cuando lo necesites.</p><button id="confirm-remove" class="primary">Eliminar conexión</button><p id="remove-error" class="dialog-copy" role="status"></p>';
    d.showModal();
    document.querySelector("#confirm-remove").onclick = async () => {
      try {
        await api2(`admin/integrations/${id}`, "DELETE");
        d.close();
        await renderIntegrations(container);
      } catch (e) {
        document.querySelector("#remove-error").textContent = friendly(e);
      }
    };
  }
  window.addEventListener("agora:login", () => {
    const c = document.querySelector("#view");
    if (document.querySelector('[data-view="settings"]').classList.contains("active")) renderIntegrations(c);
  });
  function renderSetup(container, installation) {
    const labels = { runtime: "Entorno de la aplicación", origin: "Dominio seguro", encryption: "Protección de conexiones", schema: "Base de datos" };
    const canPrepare = (installation.checks || []).some((c) => c.code === "encryption_key_missing") && (installation.checks || []).every((c) => c.name === "encryption" || c.ready);
    container.innerHTML = `<div class="integration-heading"><h2>Preparación de las conexiones</h2><span class="integration-status">Ágora ${esc12(installation.version || "")}</span></div><p class="settings-notice">Hay un paso de instalación pendiente. Resuélvelo antes de introducir la clave de tu cuenta. Las actualizaciones de la base de datos se aplican solas al entrar.</p>${(installation.checks || []).map((c) => `<article class="card integration-card"><h3>${esc12(labels[c.name] || "Comprobación")}</h3><p>${c.ready ? "Correcto" : esc12(c.message)}</p>${c.code ? `<small class="danger">Código: ${esc12(c.code)}</small>` : ""}</article>`).join("")}${canPrepare ? '<button id="prepare-encryption" class="primary">Preparar protección inicial</button> ' : ""}<button id="recheck-setup" class="primary">Comprobar de nuevo</button> <button id="copy-setup" class="primary">Copiar resultado</button><p id="setup-feedback" class="dialog-copy" role="status"></p>`;
    container.querySelector("#recheck-setup").onclick = () => renderIntegrations(container);
    const prepare = container.querySelector("#prepare-encryption");
    if (prepare) prepare.onclick = async () => {
      prepare.disabled = true;
      try {
        await api2("admin/installation/encryption", "POST");
        await renderIntegrations(container);
      } catch (e) {
        container.querySelector("#setup-feedback").textContent = friendly(e);
      } finally {
        prepare.disabled = false;
      }
    };
    container.querySelector("#copy-setup").onclick = async () => {
      const summary = "Ágora " + installation.version + "\n" + (installation.checks || []).map((c) => `${c.name}: ${c.ready ? "OK" : c.code}`).join("\n");
      try {
        await navigator.clipboard.writeText(summary);
        container.querySelector("#setup-feedback").textContent = "Resultado copiado. Puedes compartirlo con soporte; no contiene claves.";
      } catch {
        container.querySelector("#setup-feedback").textContent = summary;
      }
    };
  }

  // agora/help.js
  var esc13 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var BASE = window.AGORA_ASSETS || "/assets/";
  var MANUAL_PDF = window.AGORA_MANUAL_PDF || "/assets/manual-vendedores.pdf";
  async function renderHelp(container) {
    const instance = /* @__PURE__ */ Symbol();
    container.agoraViewInstance = instance;
    container.innerHTML = '<div class="manual-wrap"><p class="empty">Abriendo el manual…</p></div>';
    try {
      const r = await fetch(BASE + "manual/erp.html", { cache: "no-cache" }); // Agora New App 2.25.0: el manual del ERP (lo genera tools/make-manual.py)
      if (!r.ok) throw new Error("missing");
      const html = await r.text();
      if (container.agoraViewInstance !== instance) return;
      const version = (document.querySelector("#app-version")?.textContent.match(/v(\d+\.\d+\.\d+)/) || [])[1] || "";
      container.innerHTML = `<div class="manual-wrap"><article class="manual" id="manual">${html.replace(/\{\{version\}\}/g, esc13(version)).replace(/(src=")\/assets\//g, "$1" + BASE)}</article></div>`;
      container.querySelector("[data-ayuda-tutorial]")?.addEventListener("click", () => container.querySelector("#tutoriales")?.scrollIntoView({ behavior: "smooth", block: "start" }));
      container.querySelectorAll('.manual a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
        e.preventDefault();
        container.querySelector(a.getAttribute("href"))?.scrollIntoView({ behavior: "smooth", block: "start" });
      }));
    } catch {
      if (container.agoraViewInstance === instance) container.innerHTML = '<div class="manual-wrap"><p class="empty">No se pudo abrir el manual ahora. Prueba de nuevo en un momento.</p></div>';
    }
  }

  // agora/maintenance.js
  var nativeFetch = window.fetch.bind(window);
  var base = () => window.AGORA_API || "/api/";
  var shown = false;
  var lastDetail = null;
  var checking = false;
  var timer2 = null;
  var isApi = (url) => String(url).includes(base());
  var isProbe = (url) => /(?:status|health)(?:\?|$)/.test(String(url));
  async function probe() {
    // 2.46.1 · Si /status falla pero /health responde bien, el servidor está arriba: se quita la pantalla.
    try { const h = await nativeFetch(base() + "health?t=" + Date.now(), { cache: "no-store" }); if (h.ok) { const d = await h.json().catch(() => null); if (d && d.status === "ok") { lastDetail = null; return "ok"; } } } catch {}
    try {
      const r = await nativeFetch(base() + "status?t=" + Date.now(), { cache: "no-store" });
      if (!r.ok) {
        try { const d = await r.clone().json(); lastDetail = d && d.problema ? d : null; } catch { lastDetail = { problema: "El servidor respondió " + r.status + " en /api/status.", paso: r.status === 404 ? "La API no está enrutada: revisa que public_html/.htaccess esté subido y reinicia OpenLiteSpeed (systemctl restart lsws)." : "" }; }
        return "down";
      }
      lastDetail = null;
      const data = await r.json();
      return data.maintenance ? "paused" : "ok";
    } catch {
      return "down";
    }
  }
  function show() {
    if (shown) return;
    shown = true;
    const box = document.createElement("div");
    box.id = "maintenance";
    box.setAttribute("role", "alertdialog");
    box.setAttribute("aria-labelledby", "maintenance-title");
    box.innerHTML = `<div class="maintenance-card"><img class="maintenance-logo" src="${window.AGORA_ASSETS || "/assets/"}agora-logo.png" alt="Ágora">
    <h1 id="maintenance-title">Oops! Algo ocurre.</h1>
    <p>El servidor puede estar tomando una siesta o dándose un masaje de mantenimiento.</p>
    <p>Contacta a Ágora para más información.</p>${lastDetail ? `<details class="maintenance-detail" open><summary>Detalle para quien administra el servidor</summary><p><b>${esc13(lastDetail.problema)}</b></p>${lastDetail.paso ? `<p>${esc13(lastDetail.paso)}</p>` : ""}</details>` : ""}
    <button type="button" class="primary" id="maintenance-retry">Reintentar</button></div>`;
    document.body.append(box);
    document.body.classList.add("in-maintenance");
    document.querySelectorAll("dialog[open]").forEach((d) => {
      try {
        d.close();
      } catch {
      }
    });
    box.querySelector("#maintenance-retry").onclick = async (e) => {
      e.target.disabled = true;
      await recover();
      e.target.disabled = false;
    };
    timer2 = setInterval(recover, 15e3);
  }
  async function recover() {
    if (await probe() === "ok") location.reload();
  }
  async function check2() {
    if (shown || checking) return;
    checking = true;
    try {
      if (await probe() !== "ok") show();
    } finally {
      checking = false;
    }
  }
  function installMaintenance() {
    const maintenanceFetch = async function(input, init) {
      const url = typeof input === "string" ? input : input && input.url || "";
      if (!isApi(url) || isProbe(url)) return nativeFetch(input, init);
      let response;
      try {
        response = await nativeFetch(input, init);
      } catch (error) {
        if (navigator.onLine !== false) check2();
        throw error;
      }
      if (response.status === 502 || response.status === 504) check2();
      else if (response.status === 503) {
        response.clone().json().then((data) => {
          if (data && data.code === "maintenance") show();
          else check2();
        }).catch(() => check2());
      }
      return response;
    };
    try { window.fetch = maintenanceFetch; } catch(e) { try { Object.defineProperty(window, 'fetch', { configurable: true, enumerable: true, writable: true, value: maintenanceFetch }); } catch(err) {} }
  }
  var maintenanceShown = () => shown;

  // entry.js
  window.Agora = {
    workspace,
    friendly,
    buscarEnVivo,
    skeleton,
    number,
    money,
    symbol,
    currencyCode,
    renderDashboard,
    periodOf,
    renderLiveInbox,
    renderContacts,
    renderBoard,
    renderWon,
    renderIntegrations,
    renderHelp,
    MANUAL_PDF,
    startWonAlert,
    wonAlertState,
    windowMarkup,
    installMaintenance,
    maintenanceShown
  };
})();
