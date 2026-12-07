/* pacientesPortal.js: portal del paciente con sesión (Pacientes/pacientesPortal.html).
 * guard.js (en el <head>) exige rol Paciente y expone window.APP.
 * Datos reales de la API: GET /citas y GET /consultas, filtrados por el nombre del paciente.
 * Crear: POST /citas o /consultas · Cancelar una cita: PUT /citas/{id} con estado "Cancelada". */
(function () {
  "use strict";

  const APP = window.APP;
  if (!APP) return;
  const sesion = APP.session();
  if (!sesion || sesion.rol !== "Paciente") return;

  const nombre = sesion.nombre || sesion.usuario || "";

  const state = { section: "inicio", filter: "todos", items: [], load: "cargando", error: "" };

  const $ = (id) => document.getElementById(id);
  const tbody = $("activity-tbody");
  const filterSelect = $("status-filter");
  const detailDialog = $("detail-dialog");
  const detailContent = $("detail-content");
  const cancelItemBtn = $("cancel-item-btn");
  const newRequestDialog = $("new-request-dialog");
  const newRequestForm = $("new-request-form");
  const newRequestError = $("new-request-error");
  const requestDateInput = $("request-date");

  const norm = (t) => String(t == null ? "" : t).trim().toLowerCase();
  const pad = (n) => String(n).padStart(2, "0");
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const lista = (r) => (Array.isArray(r) ? r : r && typeof r === "object" ? r.items || r.data || r.resultados || [] : []);
  const fmtFecha = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || "")); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(v || ""); };

  const el = (tag, props = {}, hijos = []) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === "text") n.textContent = v;
      else if (k === "class") n.className = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    hijos.forEach((c) => c != null && n.append(c));
    return n;
  };

  const badgeClass = (status) => {
    const s = norm(status);
    if (/^(confirmad|programad)/.test(s)) return "badge-confirmada";
    if (/^(pendient|en espera|en curso)/.test(s)) return "badge-pendiente";
    if (/^(cancelad|anulad)/.test(s)) return "badge-cancelada";
    return "badge-completado";
  };

  // Una cita cae en: citas (programada/confirmada), solicitudes (pendiente) o historial (cerrada).
  function categoriaCita(estado) {
    const s = norm(estado || "Programada");
    if (/^pendient/.test(s)) return "solicitudes";
    if (/^(finaliz|completad|cancelad|anulad)/.test(s)) return "historial";
    return "citas";
  }

  function mapCita(c) {
    const estado = c.estado || "Programada";
    return {
      key: `cita-${c.id}`, raw: c, kind: "cita", id: c.id,
      ref: c.id != null ? `CIA-${c.id}` : "—",
      sort: `${String(c.fecha || "").slice(0, 10)} ${String(c.hora || "").slice(0, 5)}`,
      date: `${fmtFecha(c.fecha)} ${String(c.hora || "").slice(0, 5)}`.trim(),
      type: "Cita Médica", category: categoriaCita(estado),
      details: `${c.motivo || "Consulta"}${c.medico ? " - " + c.medico : ""}`,
      status: estado, notes: c.motivo || ""
    };
  }

  function mapConsulta(c) {
    return {
      key: `cons-${c.id}`, raw: c, kind: "consulta", id: c.id,
      ref: c.id != null ? `CON-${c.id}` : "—",
      sort: `${String(c.fecha || "").slice(0, 10)} ${String(c.hora || "").slice(0, 5)}`,
      date: `${fmtFecha(c.fecha)} ${String(c.hora || "").slice(0, 5)}`.trim(),
      type: "Consulta", category: /^(finaliz|completad)/i.test(c.estado || "") ? "historial" : "mensajes",
      details: c.motivo || "Consulta", status: c.estado || "En espera", notes: c.motivo || ""
    };
  }

  async function cargar() {
    state.load = "cargando";
    renderTable();
    try {
      const [citas, consultas] = await Promise.all([APP.api("/citas"), APP.api("/consultas")]);
      // Solo se muestran los registros de este paciente.
      const mios = (x) => norm(x.paciente) === norm(nombre);
      state.items = lista(citas).filter(mios).map(mapCita)
        .concat(lista(consultas).filter(mios).map(mapConsulta))
        .sort((a, b) => b.sort.localeCompare(a.sort));
      state.load = "ok";
    } catch (err) {
      state.load = "error";
      state.error = err.message || "No se pudo cargar la información.";
    }
    renderStats();
    renderFilter();
    renderTable();
  }

  function renderStats() {
    $("patient-greeting").textContent = nombre ? `¡Hola, ${nombre}!` : "¡Hola!";
    $("patient-badge").textContent = nombre ? `Hola, ${nombre}` : "Hola";
    const n = (cat) => state.items.filter((i) => i.category === cat).length;
    $("count-solicitudes").textContent = n("solicitudes");
    $("count-citas").textContent = n("citas");
    $("count-mensajes").textContent = n("mensajes");
  }

  function renderFilter() {
    const estados = [...new Set(state.items.map((i) => i.status))].sort();
    filterSelect.textContent = "";
    filterSelect.append(el("option", { value: "todos", text: "Todos los estados" }));
    estados.forEach((e) => filterSelect.append(el("option", { value: e, text: e })));
    if (!estados.includes(state.filter)) state.filter = "todos";
    filterSelect.value = state.filter;
  }

  function mensajeFila(contenido) {
    tbody.textContent = "";
    tbody.append(el("tr", {}, [el("td", { colspan: "6", class: "state-msg" }, contenido)]));
  }

  function renderTable() {
    if (state.load === "cargando") return mensajeFila(["Cargando..."]);
    if (state.load === "error") {
      return mensajeFila([el("p", { text: state.error }), el("button", { type: "button", class: "btn btn-dark", text: "Reintentar", onclick: cargar })]);
    }
    const rows = state.items.filter((i) => (state.section === "inicio" || i.category === state.section) && (state.filter === "todos" || i.status === state.filter));
    if (!rows.length) return mensajeFila(["Sin registros."]);
    tbody.textContent = "";
    rows.forEach((i) => {
      tbody.append(el("tr", {}, [
        el("td", { text: i.date }),
        el("td", { text: i.type }),
        el("td", { text: i.details }),
        el("td", { text: i.ref }),
        el("td", {}, [el("span", { class: `badge ${badgeClass(i.status)}`, text: i.status })]),
        el("td", {}, [el("button", { type: "button", class: "btn btn-dark", text: "Ver detalles", "data-key": i.key })])
      ]));
    });
  }

  function setSection(section) {
    state.section = section;
    document.querySelectorAll("[data-section]").forEach((b) => b.classList.toggle("is-active", b.dataset.section === section));
    renderTable();
  }

  document.querySelectorAll("[data-section]").forEach((b) => b.addEventListener("click", () => setSection(b.dataset.section)));
  document.querySelectorAll("[data-jump]").forEach((b) => b.addEventListener("click", () => setSection(b.dataset.jump)));
  filterSelect.addEventListener("change", (e) => { state.filter = e.target.value; renderTable(); });

  let abierto = null;
  tbody.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-key]");
    if (!btn) return;
    const item = state.items.find((i) => i.key === btn.dataset.key);
    if (!item) return;
    abierto = item;
    detailContent.textContent = "";
    [["Referencia", item.ref], ["Fecha", item.date], ["Tipo", item.type], ["Detalle", item.details], ["Estado", item.status]].forEach(([k, v]) => {
      detailContent.append(el("p", {}, [el("strong", { text: `${k}: ` }), v]));
    });
    const cancelable = item.kind === "cita" && item.id != null && !/^(finaliz|completad|cancelad|anulad)/i.test(item.status);
    cancelItemBtn.classList.toggle("hidden", !cancelable);
    cancelItemBtn.textContent = /^pendient/i.test(item.status) ? "Cancelar esta solicitud" : "Cancelar esta cita";
    detailDialog.showModal();
  });

  $("close-detail-btn").addEventListener("click", () => detailDialog.close());

  cancelItemBtn.addEventListener("click", async () => {
    if (!abierto) return;
    const item = abierto;
    detailDialog.close();
    const si = await APP.confirmar("Cancelar cita", "¿Seguro que quieres cancelar? La clínica será notificada del cambio.", "Sí, cancelar");
    if (!si) return;
    try {
      await APP.api(`/citas/${encodeURIComponent(item.id)}`, { method: "PUT", body: { ...item.raw, estado: "Cancelada" } });
      APP.toast("Cita cancelada.");
      cargar();
    } catch (err) {
      APP.toast(err.message || "No se pudo cancelar.", true);
    }
  });

  $("new-request-btn").addEventListener("click", () => {
    newRequestForm.reset();
    newRequestError.classList.add("hidden");
    requestDateInput.min = today();
    newRequestDialog.showModal();
  });

  $("cancel-request-btn").addEventListener("click", () => newRequestDialog.close());

  newRequestForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(newRequestForm);
    const type = String(data.get("type") || "Solicitud");
    const details = String(data.get("details") || "").trim();
    const fecha = String(data.get("date") || "");
    newRequestError.classList.add("hidden");

    if (details.length < 3) { newRequestError.textContent = "Describe tu solicitud (mínimo 3 caracteres)."; newRequestError.classList.remove("hidden"); return; }
    if (fecha < today()) { newRequestError.textContent = "La fecha preferida no puede ser pasada."; newRequestError.classList.remove("hidden"); return; }

    const boton = newRequestForm.querySelector("[type=submit]");
    boton.disabled = true;
    boton.textContent = "Guardando...";
    try {
      if (type === "Cita Médica") {
        await APP.api("/citas", { method: "POST", body: { paciente: nombre, medico: "Por asignar", fecha, hora: "09:00", motivo: details, estado: "Pendiente" } });
      } else {
        await APP.api("/consultas", { method: "POST", body: { paciente: nombre, motivo: `${details} (fecha preferida: ${fecha})`, fecha: today(), estado: "En espera" } });
      }
      newRequestDialog.close();
      APP.toast("Solicitud enviada. Queda pendiente de revisión.");
      cargar();
    } catch (err) {
      newRequestError.textContent = err.message || "No se pudo guardar la solicitud.";
      newRequestError.classList.remove("hidden");
    } finally {
      boton.disabled = false;
      boton.textContent = "Guardar solicitud";
    }
  });

  $("logout-btn").addEventListener("click", () => APP.logout());

  renderStats();
  cargar();
})();
