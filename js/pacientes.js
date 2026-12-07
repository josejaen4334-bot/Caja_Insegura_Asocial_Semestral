<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
/* pacientes.js: página de inicio del portal de pacientes (Pacientes/pacientes.html).
 * La API exige sesión, así que cada botón lleva al portal si ya hay sesión de paciente
 * o al inicio de sesión si no la hay. */
document.addEventListener("DOMContentLoaded", function () {
  "use strict";
  var APP = window.APP;
  var sesion = APP && APP.obtenerSesion ? APP.obtenerSesion() : null;
  if (!sesion) { try { sesion = { rol: localStorage.getItem("rol") }; } catch (e) { sesion = null; } }
  var destino = sesion && sesion.rol === "Paciente" ? "Paciente.html" : "../index.html";
  document.querySelectorAll("[data-open-mode]").forEach(function (b) {
    b.addEventListener("click", function () { window.location.href = destino; });
  });
<<<<<<< HEAD
=======
=======
/* pacientes.js: página pública del portal de pacientes (Pacientes/pacientes.html).
 * Envía las solicitudes a la API en C# (misma API que usan el escritorio y el resto de la web):
 *   - Cita nueva           -> POST /citas      { paciente, medico, fecha, hora, motivo, estado: "Pendiente" }
 *   - Consulta, cambio o cancelación -> POST /consultas { paciente, motivo, fecha, estado: "En espera" }
 * Si la API exige iniciar sesión (401/403), se le indica al paciente que entre a su portal. */
const API_BASE = "/api";

const TITLES = {
  appointment: 'Solicitar una cita',
  question: 'Enviar una consulta',
  manage: 'Gestionar una cita'
};

const dialog = document.getElementById('request-dialog');
const titleEl = document.getElementById('request-title');
const resultEl = document.getElementById('request-result');
const formEl = document.getElementById('request-form');
const fieldsetEl = document.getElementById('request-fieldset');
const errorEl = document.getElementById('request-error');
const submitBtn = document.getElementById('submit-btn');
const closeBtn = document.getElementById('close-btn');

const managementField = document.getElementById('field-management');
const managementSelect = document.getElementById('management-select');
const previousRefField = document.getElementById('field-previous-ref');
const previousRefInput = document.getElementById('previous-ref-input');
const preferredDateField = document.getElementById('field-preferred-date');
const preferredDateInput = document.getElementById('preferred-date-input');
const messageField = document.getElementById('field-message');
const messageInput = document.getElementById('message-input');

let mode = 'appointment';
let pending = false;

const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const getKind = () => (mode === 'manage' ? managementSelect.value : mode);

function updateFields() {
  const kind = getKind();
  const isManage = mode === 'manage';
  const needsDate = kind === 'appointment' || kind === 'change';
  const needsMessage = kind === 'question';

  managementField.classList.toggle('hidden', !isManage);
  previousRefField.classList.toggle('hidden', !isManage);
  previousRefInput.required = isManage;

  preferredDateField.classList.toggle('hidden', !needsDate);
  preferredDateInput.required = needsDate;
  if (needsDate) preferredDateInput.min = today();

  messageField.classList.toggle('hidden', !needsMessage);
  messageInput.required = needsMessage;
  messageInput.minLength = needsMessage ? 5 : 0;
}

function setPending(state) {
  pending = state;
  fieldsetEl.disabled = state;
  submitBtn.disabled = state;
  closeBtn.disabled = state;
  submitBtn.textContent = state ? 'Enviando…' : 'Enviar solicitud';
}

function openDialog(selectedMode) {
  mode = selectedMode;
  managementSelect.value = 'change';
  titleEl.textContent = TITLES[mode] || TITLES.appointment;
  formEl.reset();
  formEl.classList.remove('hidden');
  resultEl.textContent = '';
  errorEl.classList.add('hidden');
  closeBtn.textContent = 'Volver';
  updateFields();
  dialog.showModal();
}

async function post(ruta, cuerpo) {
  let res;
  try {
    res = await fetch(API_BASE + ruta, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(cuerpo)
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.');
  }
  const texto = await res.text();
  let data = null;
  try { data = texto ? JSON.parse(texto) : null; } catch { data = null; }
  if (res.status === 401 || res.status === 403) {
    throw new Error('Para enviar solicitudes, primero inicia sesión en tu portal de pacientes.');
  }
  if (!res.ok) {
    throw new Error((data && (data.mensaje || data.message || data.title)) || `El servidor respondió con el error ${res.status}.`);
  }
  return data || {};
}

async function submitRequest(p) {
  const nombre = String(p.name || '').trim();
  const correo = String(p.email || '').trim();
  let data;

  if (p.kind === 'appointment') {
    data = await post('/citas', {
      paciente: nombre,
      medico: 'Por asignar',
      fecha: p.preferredDate,
      hora: '09:00',
      motivo: `Solicitud desde el portal web · contacto: ${correo}`,
      estado: 'Pendiente'
    });
  } else {
    let motivo;
    if (p.kind === 'question') motivo = `${String(p.message).trim()} · contacto: ${correo}`;
    else if (p.kind === 'change') motivo = `Solicitud de cambio de fecha (ref. ${p.previousReference}) a ${p.preferredDate} · contacto: ${correo}`;
    else motivo = `Solicitud de cancelación (ref. ${p.previousReference}) · contacto: ${correo}`;
    data = await post('/consultas', { paciente: nombre, motivo, fecha: today(), estado: 'En espera' });
  }
  // La referencia solo se muestra si la API la devolvió; no se inventa ninguna.
  const id = data.id ?? data.numero ?? data.numeroExpediente;
  return { ok: true, reference: id != null ? `CIA-${id}` : null };
}

function showSuccess(res) {
  resultEl.textContent = '';
  const box = document.createElement('div');
  box.className = 'success-box';
  const t = document.createElement('p');
  const st = document.createElement('strong');
  st.textContent = 'Solicitud recibida';
  t.appendChild(st);
  box.appendChild(t);
  if (res.reference) {
    const r = document.createElement('p');
    r.append('Referencia: ');
    const sr = document.createElement('strong');
    sr.textContent = res.reference;
    r.appendChild(sr);
    box.appendChild(r);
  }
  const n = document.createElement('p');
  n.textContent = 'Tu solicitud está pendiente de revisión. La clínica se comunicará contigo al correo indicado.';
  box.appendChild(n);
  resultEl.appendChild(box);
}

document.querySelectorAll('[data-open-mode]').forEach((btn) => {
  btn.addEventListener('click', () => openDialog(btn.dataset.openMode));
});

managementSelect.addEventListener('change', updateFields);
dialog.addEventListener('cancel', (e) => { if (pending) e.preventDefault(); });
closeBtn.addEventListener('click', () => { if (!pending) dialog.close(); });

formEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (pending) return;

  const payload = Object.fromEntries(new FormData(formEl).entries());
  payload.kind = getKind();

  errorEl.classList.add('hidden');
  setPending(true);

  try {
    const res = await submitRequest(payload);
    formEl.classList.add('hidden');
    closeBtn.textContent = 'Cerrar';
    showSuccess(res);
  } catch (err) {
    errorEl.textContent = err.message || 'No se pudo enviar la solicitud. Inténtalo de nuevo.';
    errorEl.classList.remove('hidden');
  } finally {
    setPending(false);
  }
>>>>>>> 84d08aa923067abfa0dec6e387e150438164f16d
>>>>>>> ab1f1370390e9a5c34081f9d805ada5634d9dbd6
});
